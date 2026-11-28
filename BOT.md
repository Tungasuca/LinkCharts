# LinkBot — un chat dentro de LinkCharts

Un panel de chat que vive dentro de la app y habla con la misma API local que usa LinkCharts.
Sirve para consultar precios, manejar la watchlist y **sacar capturas PNG del gráfico** listas
para el curso (cabecera con símbolo, precio, variación, indicadores y fecha).

Se abre con el botón **🤖** abajo a la derecha o con **Alt+B**.
No necesita cuenta, token ni conexión a servicios externos: todo corre en tu máquina contra
`http://localhost:5174`.

![Chat de LinkBot](docs/linkbot-chat.png)

## Comandos

| Comando | Qué hace |
|---|---|
| `/precio BTC-USD` | Precio, variación, máx/mín, cierre anterior, volumen y rango de 52 semanas |
| `/watch` | Tu watchlist activa con precios y variación |
| `/watch India` | Otra lista por nombre (`India`, `US`, `Crypto`, `Forex & commodities`, `World indices`) |
| `/watch + TCS.NS` | Agrega el símbolo a la lista activa (`/watch - TCS.NS` para quitarlo) |
| `/grafico AAPL 1h` | Abre el símbolo y el intervalo en el gráfico activo |
| `/imagen` | Captura el gráfico actual y la guarda en disco |
| `/imagen BTC-USD 1d Curso 3` | Abre el símbolo/intervalo, espera a que cargue y captura con título |
| `/lote BTC-USD,ETH-USD,AAPL 1d Curso 3` | Varias capturas seguidas (hasta 12) con el mismo título |
| `/estado` | Símbolo activo, tema, estado del guardado y carpeta de capturas |
| `/limpiar` | Vacía el chat |
| `/ayuda` | Lista de comandos |

También entiende frases normales:

- `precio de bitcoin` → BTC-USD
- `cómo va nifty` → ^NSEI
- `precio de apple` → AAPL (y muestra alternativas si hay varias coincidencias)
- `mi watchlist`
- `captura de apple 15m`
- `oro`, `plata`, `petróleo`, `dólar`, `euro`, `nasdaq`, `s&p 500`, `dax`, `nikkei`…

## Capturas para el curso

Cada captura se compone con **todos los canvas del gráfico activo** (precio + paneles de
indicadores) y se enmarca con una cabecera pensada para video:

```
AAPL
Apple Inc. · NasdaqGS · 15m · SMA 50            355.58
                                                +0.43 %
──────────────────────────────────────────────────────
[ gráfico ]
● LinkCharts                    Curso 3 · 25/11/2026, 22:58
```

![Captura generada](docs/linkbot-captura.png)

Se guardan en `data/capturas/` (esa carpeta está ignorada por git, igual que tus claves). El
nombre usa la **hora local**, así coincide con la fecha impresa en la imagen:

```
data/capturas/
  20261125-225832_AAPL_15m.png
  20261125-225830_NSEI_1d_Curso-3.png
  index.jsonl          ← una línea por captura (fecha, símbolo, intervalo, título, precio, bytes)
```

Para mandarlas a la carpeta del curso, arrancá la app con la variable `LINKCHARTS_CAPTURAS`:

```bash
LINKCHARTS_CAPTURAS="$HOME/curso-bot-trading/imagenes" npm start
```

Cada PNG se puede **descargar** también desde el propio chat, y el chat muestra la ruta exacta
en disco con un botón para copiarla.

## Automatizar (opcional)

El chat queda expuesto como API de página, útil para generar imágenes en serie desde la consola
del navegador o un script con Chrome:

```js
await LinkBot.ask("/watch Crypto");
await LinkBot.ask("/lote BTC-USD,ETH-USD,SOL-USD 1d Curso 4");
const saved = await LinkBot.ask("/imagen BTC-USD 1d Portada"); // { ok, file, path }
```

Endpoints nuevos del servidor local:

| Método | Ruta | Para qué |
|---|---|---|
| `GET` | `/api/bot/capturas` | Carpeta, cantidad y últimas 40 capturas |
| `POST` | `/api/bot/captura` | Guarda un PNG (`{ dataUrl, symbol, interval, title, price }`) |
| `GET` | `/api/bot/captura?file=…` | Devuelve el PNG guardado (para abrirlo en otra pestaña) |

## Cómo está hecho

| Archivo | Cambio |
|---|---|
| `src/bot.js` | Todo el chat: comandos, resolución de símbolos, tarjetas y composición de la imagen |
| `src/bot.css` | Estilos del panel, con las variables del tema (se ve nativo en Studio y en los temas oscuros) |
| `src/app.js` | Puente `window.LinkCharts` al final: expone símbolo activo, watchlists, canvas y meta |
| `src/boot.js` | Carga `bot.js` después de `app.js` |
| `index.html` | Un `<link>` a `bot.css` |
| `server.mjs` | Endpoints `/api/bot/*` y escritura de las capturas |

Nada de esto toca los datos, las claves ni el funcionamiento normal de la app: si el chat falla,
LinkCharts sigue igual.

## Reinicio necesario

Los endpoints de captura son del servidor, así que **una vez** hay que reiniciar la app:

```bash
Ctrl+C          # en la ventana donde corre LinkCharts
npm start       # o doble clic en Start LinkCharts
```

Sin ese reinicio el chat igual funciona (precios, watchlist, gráficos, imagen en pantalla), pero
las capturas se ofrecen como descarga en lugar de guardarse en `data/capturas`.

## Problemas comunes

| Síntoma | Causa / solución |
|---|---|
| «No encuentro el puente con la app» | La página quedó con JS viejo: recargá con `F5` |
| «No se guardó en el disco» | Falta reiniciar la app (ver arriba) |
| El precio no coincide con la leyenda | El chat muestra el último cierre del gráfico; los datos en vivo cambian entre la captura y la leyenda |
| La imagen sale incompleta | Se capturó mientras cargaba; probá de nuevo o esperá a que el gráfico termine |
| No aparece el acceso a la carpeta | Usá `LINKCHARTS_CAPTURAS` al arrancar, o mirá la ruta en `/estado` |

## Pedidos desde otro agente

Si otro agente o workspace arma el material (por ejemplo `bot-trading`), el instructivo listo para
pegarle está en [PROMPT-BOT-TRADING.md](PROMPT-BOT-TRADING.md): incluye cómo pedir los gráficos, el
formato de los comandos, la receta automatizada con Chrome y los límites de la herramienta.
