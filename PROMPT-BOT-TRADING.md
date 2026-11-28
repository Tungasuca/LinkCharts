# Contexto: curso en video sobre bots de trading y arbitraje

Vos sos el agente del workspace `bot-trading`. El objetivo es producir un curso en video (YouTube,
en español) sobre **bots de trading y arbitraje**: programa, guiones, storyboard y todos los
materiales.

Para las imágenes de mercado no hace falta buscar capturas en internet: en esta máquina está
**LinkCharts**, una app de gráficos con un chat interno (**LinkBot**) que abre símbolos y devuelve
**capturas PNG listas para el video**, con cabecera de símbolo, precio, variación, intervalo,
indicadores y fecha. Es local, gratis y no necesita cuenta ni API key.

## Qué te da LinkCharts

- Corre en `http://localhost:5174` (solo en esta máquina; no hay acceso desde el celular).
- Datos gratis: Yahoo Finance (acciones, índices, forex, futuros; puede venir con demora) y
  Binance (cripto en vivo).
- Cada captura incluye:
  - cabecera: símbolo, nombre, exchange, intervalo e indicadores activos;
  - precio del último cierre del gráfico y variación porcentual;
  - el gráfico completo, incluidos los paneles de indicadores;
  - pie: “LinkCharts” y el título que hayas pedido + fecha y hora de la captura.
- `/precio` te da la cotización del momento, para que no inventes cifras en el guion.

## Cómo se pide

Formato: `/imagen SIMBOLO INTERVALO Título breve`

```
/imagen BTC-USD 1d Clase 01 - Qué es un bot
/imagen ETH-USD 15m Clase 03 - Ejecución intradía
/lote BTC-USD,ETH-USD,SOL-USD 15m Clase 04 - Arbitraje triangular
/grafico AAPL 1h          (solo abre el gráfico, no captura)
/precio BTC-USD           (precio del momento)
/estado                   (carpeta de capturas y estado del guardado)
/lote                     (hasta 12 símbolos por pedido)
```

Símbolos:

| Mercado | Formato | Ejemplos |
|---|---|---|
| Cripto | `XXX-USD` | BTC-USD, ETH-USD, SOL-USD, DOGE-USD |
| India (NSE/BSE) | `.NS` / `.BO` | RELIANCE.NS, TCS.NS |
| EE.UU. | ticker | AAPL, MSFT, SPY |
| Índices | `^` | ^NSEI (NIFTY), ^GSPC (S&P 500), ^IXIC (NASDAQ) |
| Forex | `=X` | EURUSD=X, USDINR=X |
| Futuros / commodities | `=F` | GC=F (oro), CL=F (petróleo) |

Intervalos válidos: `1m`, `5m`, `15m`, `30m`, `1h`, `1d`, `1w`, `1mo`.
En el nombre del archivo, `1h` aparece como `60m`: es el mismo intervalo.

## Cómo se ejecuta el pedido

**Camino A — con el usuario (siempre funciona).** Devolvele un bloque listo para pegar en el chat
de LinkCharts (botón 🤖 abajo a la derecha, o Alt+B):

```
=== PEGAR EN LINKBOT ===
/estado
/imagen BTC-USD 1d Clase 01 - Qué es un bot
/lote ETH-USD,SOL-USD 15m Clase 02 - Arbitraje triangular
=== FIN ===
```

Pedile que te confirme la salida de `/estado` (te dice la carpeta) y, si puede, el listado de
archivos.

**Camino B — automatizado (si tenés terminal en esta máquina).** LinkBot es una API de la página
(`window.LinkBot.ask`), así que podés manejar un Chrome headless sin molestar la ventana del
usuario. Requiere que el servidor de LinkCharts esté corriendo (`npm start` en el proyecto):

```bash
google-chrome --headless=new --no-sandbox --disable-gpu --remote-debugging-port=9222 \
  --window-size=1500,940 --user-data-dir=/tmp/lc-bot http://127.0.0.1:5174 >/dev/null 2>&1 &
sleep 6

# Node 18+ (fetch y WebSocket nativos). /imagen devuelve { ok, file, path, dir, bytes }
# y /lote devuelve un array con uno de esos objetos por captura.
node -e '
const asks = process.argv.slice(1);
(async () => {
  const tabs = await (await fetch("http://127.0.0.1:9222/json/list")).json();
  const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  let id = 0; const wait = new Map();
  ws.addEventListener("message", e => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); wait.delete(m.id); });
  const send = (method, params = {}) => new Promise(res => { const i = ++id; wait.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  for (const ask of asks) {
    const r = await send("Runtime.evaluate", { expression: `LinkBot.ask(${JSON.stringify(ask)})`, awaitPromise: true, returnByValue: true });
    console.log(ask, "→", JSON.stringify(r.result?.result?.value));
  }
  ws.close();
})();
' "/imagen BTC-USD 1d Clase 01 - Qué es un bot" \
  "/lote ETH-USD,SOL-USD 15m Clase 02 - Arbitraje triangular"
```

Verificación rápida:

```bash
curl -s http://127.0.0.1:5174/api/bot/capturas | python3 -m json.tool | head -40
```

## Dónde quedan las imágenes

- Carpeta por defecto: `data/capturas/` dentro del proyecto
  (`/run/media/tunga/Contenidos/TradingViewClon/linkCharts/data/capturas`), o la que se haya
  configurado con la variable `LINKCHARTS_CAPTURAS`.
- Nombre: `AAAAMMDD-HHMMSS_SIMBOLO_INTERVALO_Titulo.png`, con hora local (coincide con la fecha
  impresa en la imagen).
- `index.jsonl`: una línea por captura con `at`, `file`, `symbol`, `interval`, `title`, `price` y
  `bytes`. Ese es tu índice para mapear archivo → clase.
- Los acentos del título se transliteran en el nombre del archivo (`é` → `e`), pero el pie de la
  imagen los conserva.

## Cómo escribir los títulos

- Empezá con la clase o el bloque: `Clase 07 - Arbitraje triangular`.
- Corto (menos de ~50 caracteres), sin `/`, sin comillas y sin emojis: se usan en el nombre del
  archivo y en el pie de la imagen.
- Un gráfico por idea. Si una idea necesita contexto y detalle (tendencia diaria + entrada
  intradía), pedí dos imágenes con títulos distintos.

## Límites: lo que LinkCharts no puede darte

- **No opera ni conecta brokers.** Es visualización: no ejecuta arbitraje, no hay órdenes,
  comisiones ni P&L real.
- **No hay order book, profundidad, funding ni basis de perpetuos.** Para esas clases el material
  tiene que ser propio (tablas, diagramas, capturas de código).
- **Una imagen = un gráfico.** Para comparar dos exchanges o dos activos, pedí dos capturas y
  composiciónalas en la edición; no hay captura de un layout con varios gráficos.
- **Sin anotaciones automáticas.** El bot no dibuja flechas ni cajas: se agregan en edición. (Las
  líneas que ya estén dibujadas a mano en el gráfico sí salen en la captura.)
- **Los indicadores son los que estén puestos en el gráfico.** Si una imagen tiene que salir
  limpia, pedile al usuario que quite los indicadores antes; la cabecera lista los que estén
  activos.
- **Datos gratis con posible demora** (Yahoo) y precios que cambian: la imagen refleja el momento
  de la captura. En el guion usá ese precio y esa fecha, no otro.
- **El tamaño de la imagen depende de la ventana** (en el Camino B, `--window-size=1500,940`). Si
  necesitás más resolución para el video, subí ese tamaño.
- Si `/estado` dice **“Guardado en disco: no activo”**, pedile al usuario que reinicie LinkCharts
  una vez (`Ctrl+C` y `npm start`); sin eso las capturas sólo se pueden descargar.

## Flujo de trabajo esperado

1. Armá el storyboard en una tabla: `clase | concepto | símbolo | intervalo | título | comando`.
2. Por cada tanda de imágenes, entregá el bloque `=== PEGAR EN LINKBOT ===` (o usá el Camino B) y
   decí qué necesitás que confirme el usuario.
3. Cuando estén las imágenes, verificá el `index.jsonl` y armá la tabla `archivo → clase / momento
   del guion`.
4. Cada vez que en el guion aparezca una imagen, citá el precio y la fecha que muestra la cabecera.
5. Si algo no se puede mostrar con un gráfico, decilo y proponé el recurso alternativo (diagrama,
   tabla, captura del código del bot).
6. Nada de recomendaciones de inversión: el curso es educativo.

## Punto de partida (sugerencias para tu programa)

- **Qué es un bot:** BTC-USD `1d` (contexto) + BTC-USD `15m` (ejecución).
- **Anatomía de una señal:** ^GSPC `1d` con SMA 50 (tendencia) y `15m` para el gatillo.
- **Arbitraje entre exchanges:** BTC-USD `1d` y ETH-USD `1d`; el spread se explica con dos capturas
  y una tabla propia.
- **Arbitraje triangular:** BTC-USD, ETH-USD y SOL-USD en `15m` (tres capturas).
- **Riesgos y volatilidad:** SOL-USD `1d` y DOGE-USD `1d` para mostrar huecos y mechas.
- **Cripto 24/7 vs. acciones con horario:** BTC-USD `1d` + AAPL `1d` (la cabecera indica mercado
  abierto o cerrado).

Para empezar, pedí primero `/estado` y un lote de 3 a 6 imágenes: así validamos carpeta, nombres y
estilo antes de encargar el resto.
