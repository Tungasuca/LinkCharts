Actúa como un Arquitecto de Software Senior y Desarrollador Experto en Sistemas de Trading Algorítmico. Tu tarea es mejorar el proyecto open-source "LinkCharts" (https://github.com/Mehal45/LinkCharts) para convertir su módulo de paper trading en un **Motor de Gestión de Riesgo y Ejecución vía API**, accesible para un bot de trading externo.

CONTEXTO DEL PROYECTO:
- Backend: Node.js (`server.mjs`), maneja rutas API, caché y guarda estado en `data/userdata.json`.
- Frontend: Vanilla JS (`src/trading.js`, `src/chart.js`, `src/indicators.js`).
- Estado actual: Tiene paper trading básico con OCO, pero NO modela comisiones, slippage, margen, cálculo de tamaño de posición por % de riesgo, ni métricas de drawdown.

OBJETIVO PRINCIPAL:
Crear una API RESTful robusta en `server.mjs` que permita a un bot externo enviar órdenes con parámetros de riesgo avanzados (incluyendo ATR como insumo), y que el servidor calcule el tamaño de posición, aplique fricción realista (fees/slippage) y registre métricas de rendimiento (drawdown).

REGLAS ESTRICTAS DE EJECUCIÓN (LOOP ITERATIVO):
1. NO generes todo el código de una vez. Trabaja en FASES.
2. Al final de cada fase, DETENTE y muestra un resumen de los cambios, los nuevos endpoints creados y la estructura de datos modificada.
3. Espera mi confirmación explícita ("Continuar a la Fase X") antes de escribir el código de la siguiente fase.
4. Mantén la compatibilidad con el formato actual de `data/userdata.json`. Si añades campos, hazlo de forma aditiva y segura.
5. Valida TODAS las entradas de la API con manejo de errores claro (HTTP 400 con mensaje descriptivo).

---

### FASE 1: Modelado de Datos y Endpoints API Base
Objetivo: Preparar el terreno en `server.mjs` y `data/userdata.json` para soportar la nueva lógica.
Tareas:
1. Extender el esquema de `userdata.json` para incluir una nueva sección `riskConfig`:
   - `defaultRiskPercent` (ej. 1.0)
   - `commissionPercent` (ej. 0.1)
   - `slippagePercent` (ej. 0.05)
   - `accountBalance` (por moneda, ej. USD: 100000)
2. Crear los siguientes endpoints en `server.mjs`:
   - `GET /api/risk/config`: Devuelve la configuración actual de riesgo y saldo.
   - `PUT /api/risk/config`: Actualiza la configuración de riesgo (protegido o con validación básica).
   - `GET /api/account/metrics`: Devuelve el historial de saldo, drawdown máximo actual, win rate y P&L total.
3. Asegurar que estos endpoints no rompan la carga inicial de `src/boot.js`.

Detente aquí. Espera mi confirmación.

---

### FASE 2: Lógica de Cálculo de Riesgo y Tamaño de Posición (API)
Objetivo: Implementar el cerebro matemático que el bot externo podrá consultar o invocar.
Tareas:
1. Crear un endpoint `POST /api/risk/calculate-position` que acepte:
   - `symbol` (string)
   - `entryPrice` (number)
   - `stopLossPrice` (number)
   - `riskPercent` (number, opcional, usa el default si no se provee)
   - `accountBalance` (number, opcional, usa el default si no se provee)
2. Lógica del endpoint:
   - Calcular `riskAmount = accountBalance * (riskPercent / 100)`.
   - Calcular `priceDistance = abs(entryPrice - stopLossPrice)`.
   - Calcular `positionSize = riskAmount / priceDistance`.
   - Devolver JSON: `{ positionSize, riskAmount, priceDistance, recommendedStopLoss }`.
3. Crear un endpoint auxiliar `GET /api/indicators/atr?symbol={symbol}&interval={interval}` que lea o calcule el último valor del ATR (puedes reutilizar la lógica de `src/indicators.js` o calcularlo en el backend a partir de los datos crudos de Yahoo/Binance) para que el bot pueda solicitar: `stopLossPrice = entryPrice - (ATR * multiplicador)`.

Detente aquí. Espera mi confirmación.

---

### FASE 3: Ejecución de Órdenes con Fricción Realista y OCO
Objetivo: Modificar la ejecución de trades para que simule el mundo real y maneje OCO correctamente desde la API.
Tareas:
1. Crear/Modificar el endpoint `POST /api/trading/order` para aceptar:
   - `symbol`, `side` (buy/sell), `type` (market/limit), `quantity`, `entryPrice`.
   - `stopLossPrice` y `takeProfitPrice` (para generar la orden OCO interna).
2. Lógica de ejecución en el backend:
   - Aplicar slippage simulado: si es market order, ajustar el `fillPrice` en un % aleatorio o fijo (definido en `riskConfig.slippagePercent`) en contra del trade.
   - Aplicar comisión: restar `fillPrice * quantity * (commissionPercent / 100)` del `accountBalance` inmediatamente.
   - Registrar la orden y las órdenes OCO hijas en el estado de `userdata.json`.
3. Asegurar que el frontend (`src/trading.js`) pueda leer este nuevo estado sin romperse, mostrando el P&L ya descontando comisiones.

Detente aquí. Espera mi confirmación.

---

### FASE 4: Métricas de Rendimiento y Drawdown en Tiempo Real
Objetivo: Que el bot y el usuario puedan evaluar la salud de la cuenta.
Tareas:
1. Cada vez que una orden OCO se cierra (TP o SL), actualizar un array `tradeHistory` en `userdata.json` con: `{ date, symbol, side, entryPrice, exitPrice, quantity, pnlNeto (con fees), balanceAfter }`.
2. Implementar la lógica en `GET /api/account/metrics` para calcular:
   - `maxDrawdownPercent`: La caída porcentual máxima desde el pico más alto de `balanceAfter` hasta el valle más bajo hasta la fecha.
   - `currentDrawdownPercent`: Caída desde el último pico hasta el saldo actual.
   - `winRate`: % de operaciones con `pnlNeto > 0`.
   - `profitFactor`: Suma de ganancias netas / Valor absoluto de la suma de pérdidas netas.

Detente aquí. Espera mi confirmación.

---

INSTRUCCIÓN FINAL PARA EL AGENTE:
Comienza AHORA MISMO con la FASE 1. Analiza los archivos `server.mjs` y la estructura de `userdata.json` del repositorio LinkCharts. Propón los cambios exactos de código para la Fase 1 y DETENTE. No avances a la Fase 2 hasta que yo te lo indique.
