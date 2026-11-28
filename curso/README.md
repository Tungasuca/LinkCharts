# Curso — Bots de trading y arbitraje

Materiales del curso en video (YouTube, español) sobre bots de trading y arbitraje. Las imágenes
de mercado salen de **LinkCharts** (LinkBot), la app local de gráficos; los diagramas, tablas y
pseudocódigo son propios.

## Índice

| Archivo | Qué es |
|---|---|
| [`PROGRAMA.md`](PROGRAMA.md) | programa completo: 10 clases en 5 módulos, objetivos y entregables |
| [`STORYBOARD.md`](STORYBOARD.md) | mapa clase → concepto → símbolo/intervalo → título → comando → archivo |
| [`CAPTURAS.md`](CAPTURAS.md) | archivo de captura → clase → momento del guion, con precio y fecha |
| [`YOUTUBE.md`](YOUTUBE.md) | títulos, descripción, capítulos, miniaturas y checklist de publicación |
| `guiones/clase-01.md` … `clase-10.md` | un guion por clase: narración, timecodes y datos verificados |
| `materiales/` | diagramas, tablas y checklists que no se pueden resolver con un gráfico |
| `data/capturas/` | 21 PNGs de LinkCharts + `index.jsonl` (fuera de `curso/`, carpeta por defecto de la app) |

## Estado

- **Programa y storyboard:** completos.
- **Capturas:** 21 de 21 (clases 01 a 10).
- **Guiones:** 10 de 10.
- **Materiales propios:** 10 piezas (una por clase): diagramas, planillas, tablas y checklists.

## Contenido de cada clase

| Clase | Tema | Imágenes | Material propio |
|---|---|---|---|
| 01 | Qué es (y qué no es) un bot | BTC 1d + BTC 15m | ciclo de vida del bot |
| 02 | Anatomía de una señal | ^GSPC 1d + 15m | pseudocódigo y parámetros |
| 03 | Del backtest a la orden | ETH 1h + 15m | máquina de estados de una orden |
| 04 | Costos, latencia y slippage | EURUSD 1h + GC=F 1d | tabla de costos y slippage |
| 05 | Arbitraje entre exchanges | BTC 1d + ETH 1d | spread neto entre venues |
| 06 | Arbitraje triangular | BTC + ETH + SOL 15m | diagrama y planilla del ciclo |
| 07 | Volatilidad, mechas y huecos | SOL 1d + DOGE 1d | dimensionamiento y escenarios |
| 08 | Cripto 24/7 vs. acciones | BTC 1d + AAPL 1d | calendario de sesiones |
| 09 | Backtesting y métricas | SPY 1d + ^IXIC 1d | métricas y anti-overfitting |
| 10 | Producción y ética | ^NSEI 1d + BTC 1w | checklist final |

## Cómo se generaron las imágenes

### Camino A — pegando en LinkBot

Abrí LinkCharts, botón 🤖 (o `Alt+B`), pegá el bloque y esperá:

```
=== PEGAR EN LINKBOT ===
/estado
/imagen BTC-USD 1d Clase 01 - Mercado de referencia
/imagen BTC-USD 15m Clase 01 - Ejecución intradía
/imagen ^GSPC 1d Clase 02 - Tendencia de fondo
/imagen AAPL 1d Clase 08 - Acción con horario
/imagen ETH-USD 1d Clase 05 - ETH de referencia
/imagen EURUSD=X 1h Clase 04 - Spread y horario
=== FIN ===
```

Los archivos quedan en `data/capturas/` con nombre `AAAAMMDD-HHMMSS_SIMBOLO_INTERVALO_Titulo.png`
y se anotan en `index.jsonl`.

### Camino B — automatizado (Chrome headless + CDP)

LinkBot es `window.LinkBot.ask` en la página, así que se puede manejar sin tocar la ventana del
usuario:

1. Servidor de LinkCharts en `http://127.0.0.1:5174`.
2. Chrome headless con `--remote-debugging-port=9222` y `--window-size=1500,940`.
3. Un script CDP abre cada símbolo/intervalo, espera las velas, llama a `LinkBot.capture(title)` y
   guarda el PNG en `data/capturas/` con el naming del servidor, anotando `index.jsonl`.

> **Nota operativa:** el proceso que estaba escuchando en `5174` respondía la página y la API de
> datos, pero no los endpoints `/api/bot/*` (versión anterior del servidor en memoria). Por eso
> `/estado` mostraba "Guardado en disco: no activo" y las capturas se guardaron desde el navegador.
> Al reiniciar LinkCharts (`Ctrl+C` y `npm start`) el guardado del bot queda activo.

### Ajustes de estilo usados

- Tema **midnight**, velas (no línea) y SMA 50 visible: la cabecera lista los indicadores activos.
- Ventana 1500×940 → PNG de 2292×1268 px, suficiente para 1080p con margen para zooms.
- Un gráfico por idea; contexto en diario y detalle en 15m.
- Dos tandas de captura: clase 01 el 25/11/2026 23:19; el resto el 26/11/2026 00:42–00:43 (hora de
  Buenos Aires). Cada guion cita el precio y la fecha de su propia captura.

## Cómo se usan los guiones

Cada guion trae bloques con timecode, narración literal y marcas `[IMAGEN NN]` / `[EN PANTALLA]` /
`[EDICIÓN]`. Las cifras citadas salen de la captura indicada; si se re-captura, se actualizan.
Al final de cada guion hay una tabla de datos verificados y notas de producción.

Las duraciones son objetivos de edición: 8–12 minutos por clase. El texto está en voseo
rioplatense y se puede leer tal cual o usar como guía para locución.

## Verificación

- Los precios y variaciones de cada guion se contrastaron con el `index.jsonl` y con la cabecera de
  cada PNG.
- Las SMA citadas se recalcularon sobre las series de `/api/chart` (últimas 50 velas).
- Los máximos, mínimos y rangos citados salen de la misma serie y coinciden con el gráfico.

## Límites de LinkCharts que el curso resuelve con material propio

| Lo que no muestra | Clase | Recurso |
|---|---|---|
| Libro de órdenes / profundidad | 03, 04, 07 | diagramas y tablas |
| Funding y basis de perpetuos | 04, 08 | tablas propias |
| Dos exchanges al mismo tiempo | 05 | tabla de spread neto |
| Pares cruzados (BTC/ETH, etc.) | 06 | planilla del ciclo |
| Anotaciones y flechas | todas | se agregan en edición |

## Aviso

Contenido educativo. No es asesoramiento financiero ni recomendación de inversión. Los bots
descritos pueden perder dinero; el arbitraje puede ser rentable en el papel y no serlo después de
comisiones, latencia y riesgo de ejecución.
