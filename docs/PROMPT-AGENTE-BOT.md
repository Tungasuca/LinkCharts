# TAREA: Integrar el bot de trading con la API de LinkCharts

## Contexto
LinkCharts corre localmente y expone una API REST de gestión de riesgo y ejecución en paper trading.
Tu trabajo es implementar, en ESTE proyecto de bot, el cliente HTTP, la capa de decisión, los límites
de riesgo propios y la capa de ejecución que consumen esa API. NO modifiques LinkCharts: tratalo como
una dependencia externa con contrato versionado.

- Base URL por defecto: http://127.0.0.1:5174 (configurable con `LINKCHARTS_URL`).
- LinkCharts solo escucha en 127.0.0.1 (misma máquina).
- Hoy no exige autenticación; el cliente debe poder enviar `Authorization: Bearer <token>` si se habilita.
- Errores: JSON `{ "error": "mensaje" }` con status HTTP (400/404/422/502…).
- El estado (cuenta, órdenes, posiciones, historial) vive en LinkCharts, no en el bot.
- Contrato de API: `CONTRACT_VERSION = 1`. Ver Apéndice A y sección 10.

## 0. Verificación previa (obligatoria)
Con LinkCharts corriendo (`npm start` en su carpeta), ejecutá desde LinkCharts:
```
node tools/api-check.mjs --base http://127.0.0.1:5174
```
Debe pasar 17/17. Eso valida LinkCharts, **no valida tu bot**: es recién el punto de partida.
Para probar ejecución real en paper, usá siempre una instancia de prueba descartable (sección 8),
nunca la cuenta real:
```
node tools/api-check.mjs --trade --base http://127.0.0.1:<PUERTO_TEST>
```
Si falla la conectividad o el contrato, no avances: resolvé eso primero.

## 1. Cliente HTTP
Usá como base `tools/linkcharts-client.mjs` (cero dependencias, Node 18+). Requisitos:
- `AbortController` + timeout configurable.
- Parseo JSON y error tipado con `status` (null si es error de red).
- Reintentos con backoff SOLO para red / 502 / 503 / 504. Nunca reintentar un 400.
- Logging sin secretos. Base URL y token desde variables de entorno.
- Un método por endpoint; no armes URLs a mano en el resto del bot.
- Enviar header `X-LinkCharts-Contract: 1` (el servidor actual lo ignora; sirve para futuro).
- Implementar `assertContract()` (sección 10) y ejecutarlo al arrancar.

## 2. Arquitectura: señal → validación → ejecución (separar siempre)
La estrategia NO llama al cliente HTTP. Produce una decisión; la ejecución la valida y la ejecuta.

Interfaz de decisión (salida de la capa de señales):
```js
{
  symbol: "BTC-USD",          // debe estar en el universo configurado
  side: "buy" | "sell",       // long / short
  slMultiplier: 1.5,          // ATR * multiplicador para el stop
  tpRR: 2,                    // take profit = R:R veces la distancia al stop
  motivo: "ruptura de máximos de 20 barras con volumen > media",
  timeframe: "1d",            // opcional; informativo
  at: 1795667774              // timestamp de la decisión
}
```
- Configuración explícita de la estrategia en `src/strategy/config`: universo de símbolos,
  timeframe, reglas de entrada/salida, `slMultiplier` y `tpRR` por defecto. Documentala.
- La capa de decisión debe poder reemplazarse sin tocar el cliente ni la ejecución.
- **Log de decisiones**: cada decisión se persiste con timestamp, datos de entrada usados,
  `motivo`, y resultado final (`aceptada` / `rechazada` + motivo de rechazo +订单 ID si aplica).
  Formato sugerido: JSONL local `decisions.jsonl`.
- La capa de ejecución valida toda decisión antes de enviarla (sección 3, 4, 6, 7 y 10) y
  rechaza con motivo explícito; el rechazo también se loguea.

## 3. Límites de riesgo propios del bot (RiskGuard)
La API no modela margen ni impone这些 límites: el bot debe hacerlo. Constantes configurables con defaults:

| Límite | Default | Acción |
|---|---|---|
| `MAX_OPEN_POSITIONS` | 3 | rechazar nueva decisión |
| `MAX_EXPOSURE_PCT` | 25 | suma de nocionales / equity; rechazar |
| `MAX_NOTIONAL_PCT` | 10 | nocional por posición / equity; rechazar o recortar tamaño |
| `MIN_STOP_DISTANCE_PCT` | 0.5 | stops más cortos se rechazan (ver abajo) |
| `MAX_DAILY_LOSS_PCT` | 3 | kill switch |
| `MAX_DRAWDOWN_PCT` | 5 | kill switch (desde equity pico) |
| `ALLOW_SHORT` | true | si false, rechazar `side: "sell"` sin posición |
| `NO_FLIP_SAME_SYMBOL` | true | nunca long y short del mismo símbolo a la vez |

- Nocional = `quantity * entryPrice`. Equity = balance de la moneda correspondiente
  (`/api/trading/state` → `account[ccy].balance`). Sumar nocionales en la misma moneda.
- **Tope por nocional**: con stops muy cortos, `1 %` de riesgo puede pedir un tamaño cuyo
  nocional supera el saldo y la API responde `400`. Antes de enviar:
  `qty = min(qtySizing, MAX_NOTIONAL_PCT/100 * equity / entryPrice)`, y rechazar si
  `stopDistancePct < MIN_STOP_DISTANCE_PCT`. Nunca aumentar el tamaño para "cumplir" el riesgo.
- **Kill switch**: si pérdida diaria o drawdown superan el umbral, dejar de abrir órdenes,
  emitir alerta y (según config `KILL_CLOSE_POSITIONS`) cerrar posiciones con market opuesto.
  Requiere reset manual/revisión; no se activa solo al reiniciar.
- Usar `/api/account/metrics` (`currentDrawdownPercent`, `currentBalance`, `startingBalance`)
  más un control local diario persistido para el reset de "pérdida del día".
- Prohibido invertir una posición directamente: para pasar de long a short, primero cerrar
  con orden opuesta y esperar a que `state.positions[symbol].qty === 0`.

## 4. Dependencia crítica del tick: watchdog y reconcilación
LinkCharts **no vigila precios**: si el bot cae o el feed falla, los SL/TP no se ejecutan.

- Mantener `lastTickAt[symbol]` y `lastQuoteAt[symbol]`.
- `TICKS_FRESH_MS` = 2 * intervalo de tick. Si no hay tick fresco para un símbolo:
  no abrir órdenes nuevas en ese símbolo y emitir alerta (log + opcional webhook).
- Watchdog global: si **ningún** símbolo recibe precio fresco durante `STALE_ALERT_MS`
  (default 30000), marcar `feedStale = true`, bloquear TODA apertura, alertar.
  Si además supera `STALE_FLATTEN_MS` (default 60000) y `STALE_FLATTEN = true`, cerrar
  posiciones con market al último precio conocido para no quedar sin protective stops.
- Cada tick enviar `high`/`low` del período desde el tick anterior (no solo `price`),
  para que los stops por mecha se disparen. Ver Apéndice A · 2.5.
- **Al reiniciar, antes de operar**:
  1. `GET /api/trading/state` y `GET /api/account/metrics`.
  2. Registrar en el ticker todas las posiciones y órdenes `status === "open"` (OCO).
  3. Verificar que no haya long+short simultáneo ni límites excedidos; si hay, alertar y no operar.
  4. Esperar al menos un tick fresco por símbolo antes de enviar cualquier orden.
  5. No reconstruir el estado desde cero: LinkCharts es la fuente de verdad.

## 5. Idempotencia concreta (y test)
El servidor no tiene `clientOrderId`. No reintentar POST a ciegas.

- Dedupe local: clave `${symbol}|${side}|${qty}|${round(entryPrice, 5)}|${minuto}` persistida.
- Ante timeout/error de red: **releer inmediatamente** `/api/trading/state` y buscar orden o fill
  que coincida con la clave en `orders` y `fills`. Si existe, marcar como enviada; NUNCA reenviar.
- `fills` solo conserva los últimos 200: reconciliar apenas ocurre el error y guardar snapshot
  local; no confiar en una reconciliación diferida.
- Test obligatorio: simular que el servidor procesó la orden pero el cliente recibe timeout;
  tras releer estado, verificar que **se envió una sola orden**. Ver sección 8.

## 6. Realismo del dimensionamiento
El cálculo de la API no incluye comisión ni slippage, y el SL se ejecuta con slippage en contra:
la pérdida real supera el `1 %` nominal. El bot debe compensarlo explícitamente.

- Presupuesto de riesgo efectivo:
  `riskBudgetPct = max(MIN_RISK_PCT, riskPercent - (2 * commissionPercent + slippagePercent))`
  (entrada + salida de comisión, más slippage de la salida stop). Default `MIN_RISK_PCT = 0.1`.
  Documentar la fórmula elegida y testearla.
- Alternativa aceptable: mantener `riskPercent` pero agrandar el stop para absorber el slippage;
  no mezclar ambas sin documentarlo.
- Redondeo de cantidad: `floor` al step del activo (cripto 8 decimales, acciones según lote).
  Nunca redondear hacia arriba por encima del límite de riesgo/nocional.
- Moneda: respetar `currency` de la config; `.NS/.BO` y `^NSE/^BSE/^CNX` => INR, resto USD.
  Las métricas y límites se evaluan en la misma moneda.
- Acciones: consultar `marketOpen` en `/api/quotes`; con `ALLOW_CLOSED_MARKET=false` (default)
  no operar si el mercado está cerrado.
- Un `400` por saldo insuficiente es un rechazo, no un error a reintentar: loguear con motivo.

## 7. Solo órdenes market
Las órdenes `limit` se llenan de inmediato a `entryPrice` (no hay order book server-side).
Regla dura: **el bot siempre envía `type: "market"`**. Cualquier decisión o configuración que
pida `limit` se rechaza con motivo y se loguea. Cubrirlo con test unitario.

## 8. Pruebas y aislamiento
El 17/17 de `tools/api-check.mjs` valida LinkCharts, **no tu bot**. Requisitos:

- Unitarios (sin servidor): compensación de fees/slippage en sizing, stop ATR long/short,
  validación de decisiones, RiskGuard (exposición, nocional, kill switch), dedupe/idempotencia,
  y rechazo de `limit`.
- Integración automatizada: levantar una instancia **descartable** de LinkCharts con su propio
  `LINKCHARTS_DATA=/tmp/lc-test-$$` y puerto propio (`LINKCHARTS_PORT=52xx`), esperar readiness,
  correr el flujo decision→orden→tick→cierre, y matar/borrar el directorio al final.
  `--trade` ensucia el estado y no hay endpoint de reset: **nunca contra la cuenta real**.
- Test de timeout sin duplicación (sección 5) dentro de integración: stub del transporte que
  simula timeout post-procesamiento, releer estado, assert una sola orden/fill.
- Script único `npm test` que corra todo y limpie recursos.

## 9. Validación antes de confiar (régimen paper)
No pasar a operación real hasta cumplir un período mínimo en paper y umbrales medibles con
`/api/account/metrics`:

- Mínimo: 14 días consecutivos y al menos 30 trades cerrados.
- `maxDrawdownPercent <= 5`, `profitFactor >= 1.3` (o `null` solo con 100 % de aciertos),
  `winRate >= 40`, pérdida diaria máxima <= 3 %.
- Generar un reporte diario de métricas y mantener flag `PAPER_OK`. Mientras sea `false`,
  el bot corre solo en paper (que ya es lo único que expone la API actualmente).
- Registrar el resultado de esta validación en el log de decisiones.

## 10. Validación del contrato al arrancar (fail fast)
El prompt asume un contrato fijo, pero LinkCharts fue modificado. Agregar:

- Constante local `CONTRACT_VERSION = 1` en el cliente (documentar qué cambia entre versiones).
- `assertContract()` al arrancar: llama a los endpoints y verifica presencia y tipo de los campos
  listados en el Apéndice A; si falta o cambia un campo, termina con mensaje claro:
  `LinkCharts API contract mismatch: GET /api/trading/state → falta 'positions' (esperado v1)`.
- También ejecutarlo antes de cada operación crítica si el bot corre mucho tiempo (opcional).
- Si el servidor agrega endpoints, no romper; si quita o renombra campos usados, fallar.

## 11. Estructura sugerida en el proyecto del bot
```
src/
  linkcharts/
    client.(js|py)      # HTTP + errores + reintentos + assertContract
    config.(js|py)      # baseUrl, token, timeouts, CONTRACT_VERSION
  strategy/
    config.(js|py)      # universo, timeframe, reglas, slMultiplier, tpRR
    signals.(js|py)     # produce Decision[] (nunca llama a la API)
  risk/
    guard.(js|py)       # RiskGuard: límites, kill switch, no-flip
    sizing.(js|py)      # ATR -> stop, compensación fees/slippage, redondeo
  execution/
    executor.(js|py)    # valida Decision, solo market, idempotencia
    ticker.(js|py)      # watchdog, ticks y reconciliación
  monitoring/
    decisions.(js|py)   # JSONL de decisiones y motivos
    metrics.(js|py)     #纸 paper gate
tests/
  unit/
  integration/
```

---

# Apéndice A: Contrato de la API (v1)

## A.1 Configuración de riesgo
`GET /api/risk/config`
```json
{ "defaultRiskPercent": 1, "commissionPercent": 0.1, "slippagePercent": 0.05,
  "accountBalance": { "USD": 100000 } }
```
`PUT /api/risk/config` (parcial, validado; devuelve la config fusionada)
- `defaultRiskPercent`: número en `(0,100]`.
- `commissionPercent`: número en `[0,100]`.
- `slippagePercent`: número en `[0,100]`.
- `accountBalance`: objeto `{ "USD": 100000, "INR": 1000000 }` (moneda `^[A-Z]{3,5}$`, monto >= 0).
- Campos desconocidos => HTTP 400.
IMPORTANTE: son porcentajes. `0.1` = 0.1 %, NO 0.001.

## A.2 Cálculo de tamaño de posición
`POST /api/risk/calculate-position`
```json
{ "symbol": "BTC-USD", "entryPrice": 60000, "stopLossPrice": 59000,
  "riskPercent": 1, "accountBalance": 100000 }
```
`riskPercent` y `accountBalance` son opcionales (usa defaults de la config / saldo de la moneda).
Respuesta:
```json
{ "symbol": "BTC-USD", "positionSize": 0.1, "riskAmount": 1000,
  "priceDistance": 1000, "recommendedStopLoss": 59000,
  "riskPercent": 1, "accountBalance": 100000, "currency": "USD" }
```
Reglas: precios > 0, `entryPrice !== stopLossPrice`, campos desconocidos => 400.
Recordar sección 6: compensar fees/slippage antes de usar `positionSize`.

## A.3 ATR (para el stop)
`GET /api/indicators/atr?symbol=BTC-USD&interval=1d&period=14`
```json
{ "symbol": "BTC-USD", "interval": "1d", "period": 14, "atr": 2934.81878798,
  "lastClose": 61021.32, "time": 1795651200, "bars": 1000, "source": "binance" }
```
`period` opcional (1..500, default 14). `interval` válidos (verificado en el servidor):
`1m,5m,15m,30m,60m,1d,1wk,1mo`. `1h` y `1w` NO son válidos (400).
Stop: long `entryPrice - ATR * slMultiplier`; short `entryPrice + ATR * slMultiplier`.

## A.4 Enviar orden
`POST /api/trading/order`
```json
{ "symbol": "BTC-USD", "side": "buy", "type": "market", "quantity": 0.1,
  "entryPrice": 60000, "stopLossPrice": 59000, "takeProfitPrice": 63000 }
```
- `side`: `buy` | `sell`; `type`: SIEMPRE `market` (regla del bot, sección 7).
- `quantity` > 0; `entryPrice` > 0 (referencia).
- `stopLossPrice` / `takeProfitPrice` opcionales; generan OCO interno (SL=stop, TP=limit).
- Dirección validada: buy => SL < entry < TP; sell => TP < entry < SL.
- `tpRR` se traduce a: `takeProfitPrice = entry + (entry - stop) * tpRR` (long), simétrico short.
- Market aplica `slippagePercent` en contra del trade. Comisión en cada fill.
- Buy sin saldo suficiente => 400.
Respuesta:
```json
{ "ok": true,
  "order": { "id": "...", "symbol": "BTC-USD", "side": "buy", "type": "market",
             "qty": 0.1, "price": null, "refPrice": 60000, "sl": 59000, "tp": 63000,
             "status": "filled", "created": 1795667774, "ccy": "USD", "source": "api",
             "fillPrice": 60030, "filled": 1795667774, "commission": 6.003,
             "slippagePct": 0.05, "oco": "GRUPO" },
  "oco": [
    { "id": "...", "symbol": "BTC-USD", "side": "sell", "type": "stop", "qty": 0.1,
      "price": 59000, "status": "open", "tag": "SL", "parent": "...", "oco": "GRUPO", "ccy": "USD" },
    { "id": "...", "symbol": "BTC-USD", "side": "sell", "type": "limit", "qty": 0.1,
      "price": 63000, "status": "open", "tag": "TP", "parent": "...", "oco": "GRUPO", "ccy": "USD" }
  ],
  "fill": { "id": "...", "orderId": "...", "symbol": "BTC-USD", "side": "buy", "qty": 0.1,
            "price": 60030, "commission": 6.003, "slippagePct": 0.05, "time": 1795667774,
            "ccy": "USD", "realized": 0, "balanceAfter": 93990.997 },
  "account": { "currency": "USD", "balance": 93990.997, "realized": 0 } }
```
Guardá `order.id` y los `oco[].id`: son tu trazabilidad y la clave de reconciliación.

## A.5 Tick de precio (CRÍTICO para TP/SL)
`POST /api/trading/tick`
```json
{ "symbol": "BTC-USD", "price": 63000, "high": 63100, "low": 62900 }
```
- `price` > 0. `high`/`low` opcionales (default = price).
- Stops (SL) se ejecutan con slippage en contra; limits (TP) a su precio.
- Devuelve `{ ok, symbol, price, filled: [fills], state: {...} }`.
- `filled` contiene los fills producidos (incluye `realized` y `balanceAfter`).

## A.6 Estado completo
`GET /api/trading/state`
```json
{ "riskConfig": {...},
  "account": { "USD": { "balance": 93990.997, "realized": 0, "startBalance": 100000 } },
  "positions": { "BTC-USD": { "qty": 0.1, "avg": 60090.03, "avgRaw": 60030,
                              "ccy": "USD", "side": "buy", "opened": 1795667774,
                              "sl": 59000, "tp": 63000 } },
  "orders": [ ... ],
  "fills": [ ... ],          // últimos 200
  "tradeHistory": [ ... ] }
```
- `positions[sym].qty` > 0 = long, < 0 = short. `avg` incluye fees; `avgRaw` es la entrada real.
- `orders[].status`: `open` (solo salidas OCO), `filled`, `cancelled`.
- `fills[]`: `{ id, orderId, symbol, side, qty, price, commission, slippagePct, time, ccy, realized, balanceAfter }`.
- `tradeHistory[]`: `{ date, time, symbol, side, entryPrice, exitPrice, quantity, pnlNeto,
  commission, balanceAfter, currency, reason }` (`reason`: `TP` | `SL` | `manual`).

## A.7 Métricas
`GET /api/account/metrics?currency=USD`
```json
{ "currency": "USD", "startingBalance": 100000, "currentBalance": 100097.3995,
  "balanceHistory": [100000, 100097.3995], "totalPnl": 97.3995,
  "maxDrawdownPercent": 0, "currentDrawdownPercent": 0,
  "winRate": 100, "profitFactor": null,
  "trades": { "total": 1, "wins": 1, "losses": 0, "breakeven": 0 } }
```
`profitFactor` puede ser `null` si no hay pérdidas y hay ganancias. `winRate` es 0..100.

## A.8 Datos de mercado (opcional, para señales/precios)
- `GET /api/quotes?symbols=BTC-USD,AAPL` → array de meta con `price`, `prevClose`, `currency`, `market`, `marketOpen`.
- `GET /api/chart?symbol=BTC-USD&interval=1d` → `{ meta, candles: [{time,open,high,low,close,volume}], source }`.
- `GET /api/search?q=apple` → array de resultados.
- `GET /api/providers` → fuentes y mercados disponibles.

## A.9 Errores
- 400: validación o regla de negocio. Loguear, NO reintentar.
- 404/422: símbolo/datos/ATR insuficiente. Saltar el símbolo.
- 502: fallo del proveedor de datos. Reintentar con backoff.
- Red/timeout: reintentar con backoff y verificar estado antes de reenviar órdenes (sección 5).

## A.10 Flujo recomendado (resumen)
1. Arranque: `assertContract()`, `GET /api/risk/config`, `GET /api/trading/state`, reconciliar (sección 4).
2. Señal → `Decision` → validar (RiskGuard, tick fresco, contrato, solo market) → ATR → stop → sizing compensado → orden.
3. Loguear decisión y motivo.
4. Loop de ticks con watchdog; actualizar estado desde `response.state`.
5. Cierre anticipado: market opuesto por `abs(qty)`; al quedar en 0 se cancelan las OCO.
6. Monitoreo diario de métricas y gate `PAPER_OK` (sección 9).

---

# Criterios de aceptación

- [ ] `node tools/api-check.mjs` da 17/17 contra LinkCharts local y `assertContract()` pasa al arrancar.
- [ ] Existe una interfaz de señal separada de la ejecución; cada decisión se registra con su motivo y resultado.
- [ ] Límites de exposición, nocional, pérdida diaria y drawdown, con kill switch probado.
- [ ] Sin ticks frescos, no se abren órdenes y se emite alerta; hay watchdog y heartbeat.
- [ ] Al reiniciar, el bot reconcilia posiciones y OCO antes de operar.
- [ ] Test de timeout sin duplicación de órdenes (releer estado, una sola orden/fill).
- [ ] Solo órdenes `market`; rechazo explícito de `limit`.
- [ ] Sizing compensa comisión/slippage, redondea cantidad, respeta moneda y `marketOpen`.
- [ ] Tests unitarios de sizing, stop-ATR, decisiones, RiskGuard e idempotencia.
- [ ] Test de integración automatizado contra LinkCharts descartable (`LINKCHARTS_DATA` propio).
- [ ] N días en paper con métricas dentro de umbrales definidos antes de `PAPER_OK`.
- [ ] Contrato versionado; cambio de campos usados produce error claro de arranque.
- [ ] Logs claros de cada decisión, orden, fill y estado de la cuenta; sin secretos.
