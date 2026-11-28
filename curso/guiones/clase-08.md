# Clase 08 — Cripto 24/7 vs. acciones con horario

**Duración objetivo:** 9 min · **Módulo 3 — Riesgo**
**Imágenes:** `20261126-004241_BTC-USD_1d_Clase-08-Cripto-sin-cierre.png` y
`20261126-004300_AAPL_1d_Clase-08-Accion-con-horario.png`
**Material propio:** calendario de sesiones (`materiales/calendario-sesiones.md`)

## Objetivos

1. Entender qué significa "mercado abierto" para un bot y para una vela diaria.
2. Ver cómo el calendario cambia el backtest, el stop y la liquidez.
3. Reconocer la diferencia entre un gap de calendario y un gap de liquidez.

## Guion

### 0:00 — Cold open

*(Dos gráficos diarios: BTC y AAPL.)*

**Narración:**
"Un bot de cripto puede operar un domingo a las cuatro de la mañana. Un bot de acciones no: cuando
la bolsa cierra, no hay mercado. Parece un detalle de calendario, pero cambia el backtest, el
stop y hasta el significado de una vela diaria. Vamos a verlo con dos capturas del mismo momento."

### 0:50 — Bloque 1: qué es un mercado abierto

**Narración:**
"Un mercado abierto es un lugar donde hay contraparte ahora. En cripto, el libro existe las 24
horas, los 7 días, aunque la profundidad cambie por franjas. En acciones, el libro existe en la
sesión de la bolsa: en Estados Unidos, de 9:30 a 16:00 hora del Este, con subasta de apertura y de
cierre.

Eso tiene tres consecuencias para el bot.

Primera: la **vela diaria** de una acción se cierra a las 16:00 y no se mueve hasta el día
siguiente. La de cripto nunca "cierra": el precio sigue y la vela de hoy todavía se está formando.

Segunda: el **stop** de una acción puede quedar activo durante la noche, pero no hay mercado para
ejecutarlo. Si el precio abre con un hueco, se ejecuta donde abra.

Tercera: la **liquidez** de cripto cambia por horas, aunque el mercado esté abierto. Un bot que
opera de madrugada tiene que asumir más slippage."

**[EN PANTALLA]** Cripto: 24/7 · Acciones: sesión + subastas.

### 2:20 — Bloque 2: cripto sin cierre

**[IMAGEN 01 — BTC-USD 1d]** `20261126-004241_BTC-USD_1d_Clase-08-Cripto-sin-cierre.png`

**Narración:**
"Bitcoin cotiza a 60.727,01, +1,64 %, en velas diarias, capturado el 26 de noviembre de 2026 a las
00:42. La SMA 50 vale 74.784: el precio está un 19 % debajo.

Fijate en el eje de tiempo: las velas diarias se suceden sin huecos, todos los días, incluidos
sábados y domingos. No hay "apertura" ni "cierre". El gráfico es una serie continua, y eso hace
que el backtest sea más simple: cada vela tiene su par, sin saltos de calendario.

Pero cuidado: continuidad no significa estabilidad. La misma captura muestra un máximo de 87.395 a
fines de septiembre y un mínimo de 55.130 el 20 de noviembre. El mercado no duerme, pero tampoco
se queda quieto."

### 3:50 — Bloque 3: la acción con horario

**[IMAGEN 02 — AAPL 1d]** `20261126-004300_AAPL_1d_Clase-08-Accion-con-horario.png`

**Narración:**
"Apple, en diario, cotiza a 355,58, +0,43 %, capturado a las 00:43. La SMA 50 vale 343,05 y el
precio está arriba: tendencia de fondo alcista, con máximo de 360,83 el 13 de noviembre.

A esa hora, en Nueva York eran las 22:43 del día anterior: la bolsa estaba cerrada. La vela diaria
de AAPL ya se había cerrado a las 16:00 y no cambia hasta la próxima sesión. La variación de
+0,43 % es la del día, no la del momento.

Ese detalle es el que confunde a los backtests: si tomás el precio de cierre de una acción y lo
usás para operar "en cualquier momento", estás operando con información del futuro. La vela de hoy
no existe hasta que cierra."

**[EN PANTALLA]** "AAPL 355,58 · +0,43 % · mercado cerrado · velas de sesión".

### 5:50 — Bloque 4: lo que cambia en el bot

**Narración:**
"Cuatro diferencias prácticas.

**Calendario.** El bot de acciones necesita un calendario de feriados y medias sesiones. Si no lo
tiene, calcula señales sobre velas vacías o manda órdenes a un mercado cerrado.

**Gaps.** El stop de una acción puede quedar del otro lado de un hueco. En cripto no hay gaps de
calendario, pero sí de liquidez: el libro se vacía y el precio salta.

**Datos.** Para cripto se usan velas continuas; para acciones, velas de sesión. Mezclar las dos en
una misma serie rompe el backtest.

**Funding y costos de mantener.** En acciones, mantener una posición tiene costo de financiamiento
si operás con margen. En cripto, los perpetuos pagan funding cada pocas horas. El bot tiene que
contabilizarlo."

**[EN PANTALLA]** `materiales/calendario-sesiones.md`: sesiones, feriados y cierres.

### 8:00 — Cierre

**Narración:**
"Resumen: cripto no cierra y su vela diaria sigue viva; la acción cierra a las 16:00 de Nueva York
y su vela diaria queda fija; el stop de una acción puede saltar por un hueco; y la liquidez cambia
aunque el mercado esté abierto.

En la próxima clase usamos todo esto para lo más importante antes de arriesgar dinero: el
backtest. Cómo se arma uno honesto y qué métricas mirar."

**[EN PANTALLA]** Próxima clase: "Backtesting y métricas".

---

## Datos citados

| Imagen | Precio | Variación | Fecha/hora | SMA 50 | Lectura |
|---|---|---|---|---|---|
| `..._BTC-USD_1d_Clase-08-Cripto-sin-cierre.png` | 60.727,01 | +1,64 % | 26/11/2026 00:42 | 74.784 | serie continua, 24/7 |
| `..._AAPL_1d_Clase-08-Accion-con-horario.png` | 355,58 | +0,43 % | 26/11/2026 00:43 | 343,05 | mercado cerrado (22:43 ET del 25/11) |

## Notas de producción

- La captura no imprime el estado "abierto/cerrado" en la cabecera; se explica con la hora y la
  variación. Si se quiere mostrar el estado, usar la tarjeta de `/precio` del chat como material
  aparte.
- No decir que el mercado de acciones "está quieto": el precio no cambia, pero el riesgo de apertura
  sí existe.
- Si se re-capturan las imágenes, actualizar precios y horas.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
