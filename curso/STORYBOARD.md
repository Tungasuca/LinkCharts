# Storyboard — Bots de trading y arbitraje

Mapa de cada clase a sus imágenes de mercado. Formato de pedido en LinkCharts:

`/imagen SIMBOLO INTERVALO Título breve` · `/lote SIMBOLO1,SIMBOLO2,... INTERVALO Título breve`

Títulos: empiezan con `Clase NN -`, menos de ~50 caracteres, sin `/`, sin comillas, sin emojis.
Los títulos llevan acentos; en el nombre del archivo se transliteran (`Ejecución` → `Ejecucion`).
`1h` se pide como `1h` pero el archivo se guarda con `60m`; `1w` se pide como `1w` y se guarda
como `1wk`.

Estado: ✅ capturada. Las 21 imágenes están en `data/capturas/`.

| # | Clase | Concepto | Símbolo | Intervalo | Título | Comando | Archivo |
|---|---|---|---|---|---|---|---|
| 01 | 01 | Mercado de referencia (contexto) | BTC-USD | 1d | Clase 01 - Mercado de referencia | `/imagen BTC-USD 1d Clase 01 - Mercado de referencia` | ✅ `20261125-231924_BTC-USD_1d_Clase-01-Mercado-de-referencia.png` |
| 02 | 01 | Ejecución intradía (detalle) | BTC-USD | 15m | Clase 01 - Ejecución intradía | `/imagen BTC-USD 15m Clase 01 - Ejecución intradía` | ✅ `20261125-231900_BTC-USD_15m_Clase-01-Ejecucion-intradia.png` |
| 03 | 02 | Tendencia de fondo con SMA 50 | ^GSPC | 1d | Clase 02 - Tendencia de fondo | `/imagen ^GSPC 1d Clase 02 - Tendencia de fondo` | ✅ `20261126-004259_GSPC_1d_Clase-02-Tendencia-de-fondo.png` |
| 04 | 02 | Gatillo intradía | ^GSPC | 15m | Clase 02 - Gatillo intradía | `/imagen ^GSPC 15m Clase 02 - Gatillo intradía` | ✅ `20261126-004225_GSPC_15m_Clase-02-Gatillo-intradia.png` |
| 05 | 03 | Contexto de ejecución | ETH-USD | 1h | Clase 03 - Contexto de ejecución | `/imagen ETH-USD 1h Clase 03 - Contexto de ejecución` | ✅ `20261126-004229_ETH-USD_60m_Clase-03-Contexto-de-ejecucion.png` |
| 06 | 03 | Ventana de entrada | ETH-USD | 15m | Clase 03 - Ventana de entrada | `/imagen ETH-USD 15m Clase 03 - Ventana de entrada` | ✅ `20261126-004230_ETH-USD_15m_Clase-03-Ventana-de-entrada.png` |
| 07 | 04 | Spread y horario | EURUSD=X | 1h | Clase 04 - Spread y horario | `/imagen EURUSD=X 1h Clase 04 - Spread y horario` | ✅ `20261126-004303_EURUSD-X_60m_Clase-04-Spread-y-horario.png` |
| 08 | 04 | Futuros y gaps | GC=F | 1d | Clase 04 - Futuros y gaps | `/imagen GC=F 1d Clase 04 - Futuros y gaps` | ✅ `20261126-004232_GC-F_1d_Clase-04-Futuros-y-gaps.png` |
| 09 | 05 | BTC de referencia | BTC-USD | 1d | Clase 05 - BTC de referencia | `/imagen BTC-USD 1d Clase 05 - BTC de referencia` | ✅ `20261126-004233_BTC-USD_1d_Clase-05-BTC-de-referencia.png` |
| 10 | 05 | ETH de referencia | ETH-USD | 1d | Clase 05 - ETH de referencia | `/imagen ETH-USD 1d Clase 05 - ETH de referencia` | ✅ `20261126-004301_ETH-USD_1d_Clase-05-ETH-de-referencia.png` |
| 11 | 06 | Triangular BTC | BTC-USD | 15m | Clase 06 - Triangular BTC | `/lote BTC-USD,ETH-USD,SOL-USD 15m Clase 06 - Triangular` | ✅ `20261126-004235_BTC-USD_15m_Clase-06-Triangular-BTC.png` |
| 12 | 06 | Triangular ETH | ETH-USD | 15m | Clase 06 - Triangular ETH | ídem lote | ✅ `20261126-004236_ETH-USD_15m_Clase-06-Triangular-ETH.png` |
| 13 | 06 | Triangular SOL | SOL-USD | 15m | Clase 06 - Triangular SOL | ídem lote | ✅ `20261126-004237_SOL-USD_15m_Clase-06-Triangular-SOL.png` |
| 14 | 07 | Volatilidad alta | SOL-USD | 1d | Clase 07 - Volatilidad alta | `/imagen SOL-USD 1d Clase 07 - Volatilidad alta` | ✅ `20261126-004238_SOL-USD_1d_Clase-07-Volatilidad-alta.png` |
| 15 | 07 | Micro caps y ruido | DOGE-USD | 1d | Clase 07 - Micro caps y ruido | `/imagen DOGE-USD 1d Clase 07 - Micro caps y ruido` | ✅ `20261126-004240_DOGE-USD_1d_Clase-07-Micro-caps-y-ruido.png` |
| 16 | 08 | Cripto sin cierre | BTC-USD | 1d | Clase 08 - Cripto sin cierre | `/imagen BTC-USD 1d Clase 08 - Cripto sin cierre` | ✅ `20261126-004241_BTC-USD_1d_Clase-08-Cripto-sin-cierre.png` |
| 17 | 08 | Acción con horario (mercado cerrado) | AAPL | 1d | Clase 08 - Acción con horario | `/imagen AAPL 1d Clase 08 - Acción con horario` | ✅ `20261126-004300_AAPL_1d_Clase-08-Accion-con-horario.png` |
| 18 | 09 | Serie para backtest | SPY | 1d | Clase 09 - Serie para backtest | `/imagen SPY 1d Clase 09 - Serie para backtest` | ✅ `20261126-004243_SPY_1d_Clase-09-Serie-para-backtest.png` |
| 19 | 09 | Índice tecnológico | ^IXIC | 1d | Clase 09 - Índice tecnológico | `/imagen ^IXIC 1d Clase 09 - Índice tecnológico` | ✅ `20261126-004244_IXIC_1d_Clase-09-Indice-tecnologico.png` |
| 20 | 10 | Mercado emergente | ^NSEI | 1d | Clase 10 - Mercado emergente | `/imagen ^NSEI 1d Clase 10 - Mercado emergente` | ✅ `20261126-004246_NSEI_1d_Clase-10-Mercado-emergente.png` |
| 21 | 10 | Visión semanal | BTC-USD | 1w | Clase 10 - Visión semanal | `/imagen BTC-USD 1w Clase 10 - Visión semanal` | ✅ `20261126-004250_BTC-USD_1wk_Clase-10-Vision-semanal.png` |

## Material propio (no se puede resolver con un gráfico)

| Clase | Pieza | Archivo |
|---|---|---|
| 01 | Diagrama del ciclo de vida de un bot | `materiales/ciclo-bot.svg` + `.png` |
| 02 | Pseudocódigo de la señal + tabla de parámetros | `materiales/senal-pseudocodigo.md` |
| 03 | Máquina de estados de una orden | `materiales/orden-estados.svg` + `.png` |
| 04 | Tabla de costos y slippage | `materiales/costos-slippage.md` |
| 05 | Tabla de spread neto entre exchanges | `materiales/spread-exchanges.md` |
| 06 | Diagrama del ciclo triangular + planilla | `materiales/triangular.svg` + `.png` · `triangular.md` |
| 07 | Dimensionamiento de posición y escenarios | `materiales/posicion-riesgo.md` |
| 08 | Calendario de sesiones | `materiales/calendario-sesiones.md` |
| 09 | Tabla de métricas y checklist anti-overfitting | `materiales/backtest-metricas.md` |
| 10 | Checklist final | `materiales/checklist-final.md` |

## Reglas de captura

- Tema oscuro (`midnight`) y velas: se ve mejor en video que una línea, y las mechas son parte del contenido de la clase 07.
- Un gráfico por idea. La tendencia va en diario; el gatillo, en 15m.
- La cabecera lista los indicadores activos: en estas capturas está puesto **SMA 50**. Si una clase
  necesita el gráfico limpio, quitarlo antes y volver a capturar.
- Cada captura imprime precio, variación y fecha/hora: el guion cita esos valores, no otros.
- Las capturas se hicieron en dos tandas: clase 01 el 25/11/2026 a las 23:19, el resto el
  26/11/2026 entre las 00:42 y las 00:43. Los precios de cada clase corresponden a su tanda.
