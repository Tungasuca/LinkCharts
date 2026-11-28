# Capturas — archivo → clase → momento del guion

Todas las imágenes están en `data/capturas/`. Los datos de esta tabla salen de la cabecera
(precio y variación) y del pie (título y fecha/hora) de cada PNG. Si se vuelve a capturar una
imagen, cambian el nombre, el precio y la fecha: hay que actualizar esta tabla y el guion.

Las capturas se hicieron en dos tandas: la clase 01 el 25/11/2026 a las 23:19 y el resto el
26/11/2026 entre las 00:42 y las 00:43 (hora de Buenos Aires). Por eso los precios de BTC y ETH
no coinciden entre clases: cada guion cita el precio de su propia captura.

| Archivo | Clase | Momento del guion | Precio | Variación | Fecha/hora | Indicadores |
|---|---|---|---|---|---|---|
| `20261125-231924_BTC-USD_1d_Clase-01-Mercado-de-referencia.png` | 01 | Bloque 2 — el mercado de fondo | 60.953,35 | +2,02 % | 25/11/2026 23:19 | SMA 50 |
| `20261125-231900_BTC-USD_15m_Clase-01-Ejecucion-intradia.png` | 01 | Bloque 4 — la escala de ejecución | 60.953,62 | +2,02 % | 25/11/2026 23:19 | SMA 50 |
| `20261126-004259_GSPC_1d_Clase-02-Tendencia-de-fondo.png` | 02 | Bloque 3 — filtro de tendencia | 7.182,78 | −0,25 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004225_GSPC_15m_Clase-02-Gatillo-intradia.png` | 02 | Bloque 5 — gatillo y confirmación | 7.182,78 | −0,25 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004229_ETH-USD_60m_Clase-03-Contexto-de-ejecucion.png` | 03 | Bloque 2 — contexto horario | 1.696,52 | +1,12 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004230_ETH-USD_15m_Clase-03-Ventana-de-entrada.png` | 03 | Bloque 4 — ventana de entrada | 1.696,52 | +1,12 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004303_EURUSD-X_60m_Clase-04-Spread-y-horario.png` | 04 | Bloque 2 — spread en forex | 1,09613 | −0,01 % | 26/11/2026 00:43 | SMA 50 |
| `20261126-004232_GC-F_1d_Clase-04-Futuros-y-gaps.png` | 04 | Bloque 4 — gaps en futuros | 3.605,40 | +1,97 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004233_BTC-USD_1d_Clase-05-BTC-de-referencia.png` | 05 | Bloque 2 — primer venue | 60.727,01 | +1,64 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004301_ETH-USD_1d_Clase-05-ETH-de-referencia.png` | 05 | Bloque 3 — segundo venue | 1.696,52 | +1,12 % | 26/11/2026 00:43 | SMA 50 |
| `20261126-004235_BTC-USD_15m_Clase-06-Triangular-BTC.png` | 06 | Bloque 3 — pata BTC | 60.729,75 | +1,64 % | 26/11/2026 00:42 | SMA 50 (60.003) |
| `20261126-004236_ETH-USD_15m_Clase-06-Triangular-ETH.png` | 06 | Bloque 3 — pata ETH | 1.696,52 | +1,12 % | 26/11/2026 00:42 | SMA 50 (1.683) |
| `20261126-004237_SOL-USD_15m_Clase-06-Triangular-SOL.png` | 06 | Bloque 3 — pata SOL | 71,07 | +2,06 % | 26/11/2026 00:42 | SMA 50 (70,08) |
| `20261126-004238_SOL-USD_1d_Clase-07-Volatilidad-alta.png` | 07 | Bloque 2 — volatilidad alta | 71,07 | +2,06 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004240_DOGE-USD_1d_Clase-07-Micro-caps-y-ruido.png` | 07 | Bloque 3 — micro caps y ruido | 0,0568 | +2,86 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004241_BTC-USD_1d_Clase-08-Cripto-sin-cierre.png` | 08 | Bloque 2 — cripto sin cierre | 60.727,01 | +1,64 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004300_AAPL_1d_Clase-08-Accion-con-horario.png` | 08 | Bloque 3 — acción con horario | 355,58 | +0,43 % | 26/11/2026 00:43 | SMA 50 |
| `20261126-004243_SPY_1d_Clase-09-Serie-para-backtest.png` | 09 | Bloque 2 — serie para backtest | 716,70 | −0,29 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004244_IXIC_1d_Clase-09-Indice-tecnologico.png` | 09 | Bloque 4 — índice tecnológico | 23.585,80 | −0,62 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004246_NSEI_1d_Clase-10-Mercado-emergente.png` | 10 | Bloque 2 — mercado emergente | 25.873,20 | +0,21 % | 26/11/2026 00:42 | SMA 50 |
| `20261126-004250_BTC-USD_1wk_Clase-10-Vision-semanal.png` | 10 | Bloque 4 — visión semanal | 60.715,98 | +1,62 % | 26/11/2026 00:42 | SMA 50 |

## Notas de lectura de las capturas

- **BTC-USD 1d (60.953,35):** máximo de 87.395 a fines de septiembre, caída hasta 55.130 el
  20/11 y rebote a 60.953. La SMA 50 quedó en 74.784, muy por encima del precio: tendencia de
  fondo bajista. Es el ejemplo de la clase 01.
- **BTC-USD 15m (60.953,62):** en la misma jornada el intradía hizo un piso cerca de 57.300 y
  recuperó; la SMA 50 de 15m quedó debajo del precio. Sirve para mostrar que la escala cambia la
  lectura sin cambiar el activo.
- **^GSPC 1d (7.182,78, −0,25 %):** el S&P 500 viene de un máximo de 7.844 el 6/10 y perdió la
  SMA 50, que está en 7.602. Filtro de tendencia para la clase 02.
- **^GSPC 15m (7.182,78, −0,25 %):** rango corto entre 6.882 (20/11) y 7.477 (16/11); el precio
  quedó por encima de la SMA 50 de 15m (7.140). Es el "gatillo" dentro de una tendencia mayor
  bajista: la clase 02 explica por qué eso se opera con cuidado.
- **ETH-USD 60m (1.696,52, +1,12 %):** rebote desde 1.538 (21/11) hasta 1.845 (23/11) y
  consolidación; SMA 50 horaria en 1.676. Contexto para la clase 03.
- **ETH-USD 15m (1.696,52, +1,12 %):** rango de 1.608 a 1.730 el 25/11; precio apenas arriba de
  su SMA 50 de 15m (1.683). Ventana de entrada de la clase 03.
- **EURUSD=X 1h (1,09613, −0,01 %):** dos semanas de sesiones entre 1,0885 y 1,1033, con el
  precio prácticamente sobre su SMA 50 horaria (1,0956). Ejemplo de spread ajustado y horarios.
- **GC=F 1d (3.605,40, +1,97 %):** el futuro de oro (Gold Dec 26, COMEX) viene de 5.132 en marzo
  y tocó 3.425 el 25/11; rebotó a 3.605 pero sigue debajo de la SMA 50 (4.048). Muestra huecos y
  continuidad entre sesiones.
- **BTC-USD 1d (60.727,01, +1,64 %):** misma estructura que la captura de la clase 01, tomada 83
  minutos después. Primer activo de referencia del arbitraje.
- **ETH-USD 1d (1.696,52, +1,12 %):** máximo de 2.807 el 20/9, caída sostenida y SMA 50 en 2.170.
  Segundo activo de referencia del arbitraje.
- **BTC/ETH/SOL 15m (60.729,75 / 1.696,52 / 71,07):** las tres patas del triángulo, capturadas
  en el mismo minuto. Las tres están por encima de su SMA 50 de 15m, con rebotes desde los
  mínimos del 25/11 (BTC 57.300, SOL 65,84).
- **SOL-USD 1d (71,07, +2,06 %):** máximo de 124,95 el 26/9, mínimo de 60,13 el 5/6 y SMA 50 en
  91,39. Volatilidad alta y mechas largas.
- **DOGE-USD 1d (0,0568, +2,86 %):** de 0,11 en junio a 0,05 en noviembre, con SMA 50 en 0,0719.
  Mucho ruido y mechas: el ejemplo de liquidez fina.
- **BTC-USD 1d (60.727,01):** la misma serie de la clase 05; acá se usa para mostrar que el
  gráfico no tiene "cierre" de sesión, a diferencia de una acción.
- **AAPL 1d (355,58, +0,43 %):** Apple cotiza con horario de Nasdaq; la captura es de un momento
  con el mercado cerrado (el último cierre es la referencia). Máximo de 360,83 el 13/11 y SMA 50
  en 343,05: tendencia alcista.
- **SPY 1d (716,70, −0,29 %):** ETF del S&P 500, máximo de 781,62 el 6/10 y SMA 50 en 757,89.
  Serie limpia y líquida para enseñar backtesting.
- **^IXIC 1d (23.585,80, −0,62 %):** máximo de 27.722 el 6/10, SMA 50 en 25.978. Índice
  tecnológico con caída más profunda que el S&P.
- **^NSEI 1d (25.873,20, +0,21 %):** NIFTY 50 cerca de su máximo (25.992 el 23/11) y 9,5 % arriba
  de la SMA 50 (23.615): tendencia alcista, útil para el cierre del curso.
- **BTC-USD 1wk (60.715,98, +1,62 %):** histórico semanal: de 19.549 en marzo de 2023 a 126.199
  en octubre de 2025 y de vuelta a 60.716, debajo de la SMA 50 semanal (73.903). Visión de largo
  plazo.
