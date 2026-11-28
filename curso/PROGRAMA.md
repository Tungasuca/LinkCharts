# Curso: Bots de trading y arbitraje

**Formato:** curso en video para YouTube, en español rioplatense, 10 clases de 8 a 12 minutos.
**Público:** personas con interés en mercados y algo de programación (Python o JavaScript), sin
experiencia previa en trading algorítmico.
**Promesa:** entender qué hace un bot por dentro, cómo se diseña una señal, cómo funciona el
arbitraje (entre exchanges y triangular), qué riesgos y costos lo rompen, y cómo validar una
estrategia antes de arriesgar dinero.
**Tono:** educativo y honesto. Nada de promesas de rentabilidad, nada de recomendaciones de
inversión, nada de "hacete rico con un bot".

---

## Cómo se produce cada clase

| Pieza | Descripción |
|---|---|
| Guion | `curso/guiones/clase-NN.md`: narración bloque por bloque, con datos reales de las capturas |
| Imágenes de mercado | capturas PNG de LinkCharts en `data/capturas/` (precio, variación, intervalo, indicadores y fecha en la cabecera) |
| Material propio | diagramas y tablas en `curso/materiales/` para lo que un gráfico no puede mostrar (order book, funding, fees, pseudocódigo) |
| Storyboard | `curso/STORYBOARD.md`: mapa clase → concepto → símbolo/intervalo → título → archivo |

Regla de oro: **cada cifra que se dice en el guion sale de la captura citada** (precio de la
cabecera y fecha del pie). Si una idea necesita contexto y detalle, se usan dos capturas con
títulos distintos en vez de una sola imagen saturada.

---

## Programa

### Módulo 0 — Fundamentos (2 clases)

**Clase 01 · Qué es (y qué no es) un bot de trading** · ~9 min
- Diferencia entre bot, alerta y script de backtest.
- El ciclo mínimo: datos → señal → gestión de riesgo → orden → registro.
- Qué se puede automatizar y qué no (interpretación, noticias, contexto).
- Imágenes: BTC-USD `1d` (mercado de referencia) y BTC-USD `15m` (ejecución intradía).
- Material propio: diagrama del ciclo de vida del bot.

**Clase 02 · Anatomía de una señal** · ~11 min
- Tendencia de fondo vs. gatillo de entrada: por qué se separan.
- SMA 50 como filtro de tendencia; cruces, pendiente y distancia al precio.
- Condiciones de entrada/salida, confirmaciones y filtros de ruido.
- Imágenes: ^GSPC `1d` con SMA 50 (tendencia) y ^GSPC `15m` (gatillo).
- Material propio: pseudocódigo de la señal y tabla de parámetros.

### Módulo 1 — Ejecución (2 clases)

**Clase 03 · Del backtest a la orden: ciclo de vida** · ~10 min
- Estados de una orden: creada, enviada, parcial, cancelada, rechazada.
- Idempotencia, reintentos y control de duplicados.
- Qué cambia entre mercado, límite y stop; por qué el stop no siempre está donde uno cree.
- Imágenes: ETH-USD `1h` (contexto) y ETH-USD `15m` (ventana de entrada).
- Material propio: máquina de estados de una orden.

**Clase 04 · Costos, latencia y slippage** · ~10 min
- Spread, comisión del exchange, comisión del bróker, funding.
- Latencia: red, colas del exchange y velocidad de reacción del bot.
- Slippage: por qué el precio de la señal no es el precio de ejecución.
- Imágenes: EURUSD=X `1h` (spread y horario) y GC=F `1d` (futuros y gaps).
- Material propio: tabla de costos por operación y simulador de slippage.

### Módulo 2 — Arbitraje (2 clases)

**Clase 05 · Arbitraje entre exchanges** · ~12 min
- Qué es un spread entre venues y por qué existe (liquidez, horarios, retiros).
- El triángulo completo: comprar barato, vender caro, mover el capital.
- Por qué el spread visible casi nunca es ganancia neta: fees, transferencia, tiempo.
- Imágenes: BTC-USD `1d` y ETH-USD `1d` como referencias de mercado.
- Material propio: tabla de spread neto con fees y tiempos de transferencia.

**Clase 06 · Arbitraje triangular** · ~12 min
- Las tres patas: BTC→ETH→SOL y vuelta a BTC.
- Cómo se calcula la ganancia del ciclo y por qué se destruye con fees.
- Riesgo de ejecución parcial: quedarse con una pata abierta.
- Imágenes: BTC-USD, ETH-USD y SOL-USD en `15m` (tres capturas).
- Material propio: diagrama del ciclo triangular y planilla de cálculo.

### Módulo 3 — Riesgo (3 clases)

**Clase 07 · Volatilidad, mechas y huecos** · ~11 min
- Volatilidad realizada vs. percibida; tamaño de posición.
- Mechas y gaps: por qué un stop puede ejecutarse lejos.
- Liquidez fina en altcoins y su efecto en el slippage.
- Imágenes: SOL-USD `1d` (volatilidad alta) y DOGE-USD `1d` (micro caps y ruido).
- Material propio: tabla de dimensionamiento de posición y escenarios.

**Clase 08 · Cripto 24/7 vs. acciones con horario** · ~9 min
- Por qué un bot de acciones necesita calendario y uno de cripto no.
- Apertura, cierre, subastas, feriados y huecos de fin de semana.
- Qué implica para el backtest y para los stops.
- Imágenes: BTC-USD `1d` (cripto sin cierre) y AAPL `1d` (acción con horario; la cabecera indica mercado cerrado).
- Material propio: calendario de sesiones y checklist de validaciones.

**Clase 09 · Backtesting y métricas** · ~12 min
- Cómo se arma un backtest honesto: datos, supuestos, costos, sesgo de supervivencia.
- Métricas: retorno, drawdown, Sharpe, profit factor, win rate, expectativa.
- Overfitting, forward testing y paper trading.
- Imágenes: SPY `1d` (serie para backtest) y ^IXIC `1d` (índice tecnológico).
- Material propio: tabla de métricas de ejemplo y checklist anti-overfitting.

### Módulo 4 — Cierre (1 clase)

**Clase 10 · Checklist de producción y ética** · ~8 min
- Antes de poner un bot en vivo: capital, límites, monitoreo, plan de apagado.
- Riesgo operativo: API keys, permisos, logs, alertas.
- Ética y marco legal: qué se puede decir y qué no en un curso; diff con asesoramiento financiero.
- Imágenes: ^NSEI `1d` (mercado emergente) y BTC-USD `1w` (visión semanal).
- Material propio: checklist final imprimible.

---

## Entregables

```
curso/
  README.md            índice y cómo usar los materiales
  PROGRAMA.md          este documento
  STORYBOARD.md        tabla clase → imagen → archivo
  guiones/             un guion por clase
  materiales/          diagramas SVG/PNG, tablas y pseudocódigo
  CAPTURAS.md          mapeo archivo → clase / momento del guion
```

Las capturas viven en `data/capturas/` (carpeta por defecto de LinkCharts) y se referencian por
nombre de archivo en el storyboard y en los guiones.

---

## Aviso

Contenido educativo. No es asesoramiento financiero ni una recomendación de inversión. Los bots
descritos no operan por sí solos: cualquier estrategia puede perder dinero, y el arbitraje puede
parecer rentable en el papel y no serlo después de comisiones, latencia y riesgo de ejecución.
