# Clase 06 — Arbitraje triangular

**Duración objetivo:** 12 min · **Módulo 2 — Arbitraje**
**Imágenes:** `20261126-004235_BTC-USD_15m_Clase-06-Triangular-BTC.png`,
`20261126-004236_ETH-USD_15m_Clase-06-Triangular-ETH.png` y
`20261126-004237_SOL-USD_15m_Clase-06-Triangular-SOL.png`
**Material propio:** diagrama del ciclo (`materiales/triangular.svg` + `.png`) y planilla de cálculo (`materiales/triangular.md`)

## Objetivos

1. Entender el ciclo de tres patas y cómo se calcula su resultado.
2. Distinguir el arbitraje dentro de un exchange del arbitraje con transferencia.
3. Ver por qué una pata que no se ejecuta convierte una ganancia en una posición abierta.

## Guion

### 0:00 — Cold open

*(Tres gráficos de 15 minutos, uno por activo.)*

**Narración:**
"En el arbitraje entre exchanges movés capital entre dos lugares. En el triangular no movés capital:
movés **moneda**. Comprás BTC con dólares, cambiás BTC por ETH, ETH por SOL y SOL de vuelta a
BTC. Si al final tenés más BTC que al principio, ganaste. Si tenés menos, aprendiste cuánto cuestan
las tres comisiones."

### 0:50 — Bloque 1: el ciclo

**Narración:**
"El arbitraje triangular existe porque los pares no están perfectamente alineados. El precio de
BTC/ETH debería ser exactamente el cociente entre BTC/USD y ETH/USD. Cuando no lo es, aparece una
brecha.

El ciclo estándar es: USD → BTC → ETH → SOL → BTC → USD, o cualquier permutación de tres monedas
que tenga pares líquidos. En la práctica se hace **dentro de un mismo exchange**, para no pagar
retiros ni esperar transferencias. Las tres patas son órdenes spot contra el libro de ese venue.

La ganancia del ciclo se calcula multiplicando los tres tipos de cambio y comparando con 1. Si el
resultado es mayor que 1, el ciclo cierra con más unidades de la moneda inicial. Después se
descuentan las comisiones y el slippage de las tres patas."

**[EN PANTALLA]** Ciclo: USD → BTC → ETH → SOL → BTC → USD.

### 2:20 — Bloque 2: las tres patas

**[IMAGEN 01 — BTC-USD 15m]** `20261126-004235_BTC-USD_15m_Clase-06-Triangular-BTC.png`

**Narración:**
"Bitcoin, en velas de quince minutos, cotiza a 60.729,75, +1,64 %, capturado el 26 de noviembre a
las 00:42. La SMA 50 de 15m vale 60.003 y el precio está arriba: el intradía viene de un piso de
57.300 el 25 y rebotó.

**[IMAGEN 02 — ETH-USD 15m]** `20261126-004236_ETH-USD_15m_Clase-06-Triangular-ETH.png`

Ethereum, a la misma hora, cotiza a 1.696,52, +1,12 %. Su SMA 50 de 15m vale 1.683: también está
apenas arriba, después del rango 1.608–1.730 del 25.

**[IMAGEN 03 — SOL-USD 15m]** `20261126-004237_SOL-USD_15m_Clase-06-Triangular-SOL.png`

Y Solana, 71,07, +2,06 %, con SMA 50 de 15m en 70,08 y un rebote desde 65,84.

Las tres capturas son del mismo minuto, y eso es clave: un ciclo triangular se calcula con precios
simultáneos. Si las patas se capturan en momentos distintos, el resultado no significa nada. Esta
es la primera trampa del arbitraje: los precios que ves en un gráfico no son los que tu orden va a
conseguir."

**[EN PANTALLA]** Tres patas, un mismo minuto. Sin simultaneidad no hay cálculo.

### 5:00 — Bloque 3: el cálculo con números

**Narración:**
"Usemos los precios de las capturas. Un BTC vale 60.729,75 dólares; un ETH, 1.696,52; un SOL,
71,07.

La tasa implícita BTC/ETH es 60.729,75 dividido 1.696,52: **35,797 ETH por BTC**. La tasa
implícita ETH/SOL es 1.696,52 dividido 71,07: **23,871 SOL por ETH**. Y SOL/BTC es 71,07 dividido
60.729,75: **0,0011702 BTC por SOL**.

Si multiplicás 35,797 por 23,871 por 0,0011702, te da 1,000. Claro: salió de los mismos precios. El
ciclo no gana nada por construcción.

Ahora supongamos que en el exchange el par BTC/ETH cotiza a **36,10** en vez de 35,797 —un desvío
de 0,85 %—. El ciclo da 1,00846: 0,85 % bruto. Restale 0,10 % de comisión por cada una de las tres
patas —0,30 %— y 0,05 % de slippage por pata —0,15 %—: el neto queda alrededor de **+0,39 %**.

En `materiales/triangular.md` está la planilla para cambiar los números: tres tasas, tres
comisiones, un resultado. Nada más. El diagrama del ciclo, con las tres flechas y las tasas, está
en `materiales/triangular.svg`."

**[EN PANTALLA]** 35,797 × 23,871 × 0,0011702 = 1,000 → con desvío: 1,00846.
**[EDICIÓN]** Mostrar el diagrama del ciclo con las tres tasas y el resultado.

### 7:40 — Bloque 4: costos y realidad

**Narración:**
"Tres cosas que cambian el resultado y no están en la fórmula.

**Comisiones por nivel.** Los exchanges cobran menos si operás más, pero también cobran más si
sos taker. Un ciclo triangular es taker en las tres patas: pagás el spread completo.

**Slippage acumulado.** Cada pata mueve el libro. Si las tres órdenes son grandes, el slippage no
es 0,05 % por pata: puede ser 0,2 %. Ahí el ciclo se da vuelta.

**La tasa no es tu tasa.** El par BTC/ETH que ves en el libro tiene su propio spread; la tasa
implícita que calculaste con los precios en USD es un promedio, no una orden ejecutable. La
diferencia entre ambas es, otra vez, el costo."

### 9:20 — Bloque 5: el riesgo de la pata abierta

**Narración:**
"El peor escenario del triangular no es perder el 0,39 %: es quedar con una pata abierta.

Supongamos que ejecutás la pata 1 y la 2, pero la 3 no se llena porque el libro se movió. Ahora
tenés SOL en lugar de BTC, con el precio moviéndose. El bot tiene que decidir en milisegundos:
insistir, cruzar el spread o cerrar la posición a pérdida. Si no tiene esa regla escrita, la
posición queda viva y el riesgo deja de ser de arbitraje.

Por eso los bots serios usan órdenes **fill-or-kill** o **immediate-or-cancel** en cada pata, y
tienen un límite de exposición por moneda. El ciclo perfecto no existe; existe el ciclo que se
cancela a tiempo."

### 11:00 — Cierre

**Narración:**
"Resumen: el triangular mueve moneda, no capital; se calcula multiplicando tres tasas y comparando
con 1; el desvío bruto de 0,85 % se convierte en 0,39 % neto con fees y slippage; y el riesgo
principal es la pata abierta.

En la próxima clase dejamos el arbitraje y miramos lo que puede romper cualquier estrategia:
volatilidad, mechas y huecos. Con Solana y Dogecoin como casos."

**[EN PANTALLA]** Próxima clase: "Volatilidad, mechas y huecos".

---

## Datos citados

| Imagen | Precio | Variación | Fecha/hora | SMA 50 15m | Rango de la ventana |
|---|---|---|---|---|---|
| `..._BTC-USD_15m_Clase-06-Triangular-BTC.png` | 60.729,75 | +1,64 % | 26/11/2026 00:42 | 60.003 | 57.300–61.622 |
| `..._ETH-USD_15m_Clase-06-Triangular-ETH.png` | 1.696,52 | +1,12 % | 26/11/2026 00:42 | 1.683 | 1.608–1.730 |
| `..._SOL-USD_15m_Clase-06-Triangular-SOL.png` | 71,07 | +2,06 % | 26/11/2026 00:42 | 70,08 | 65,84–72,50 |

Tasas implícitas: 35,797 ETH/BTC · 23,871 SOL/ETH · 0,0011702 BTC/SOL.

## Notas de producción

- La cotización de 36,10 en el par BTC/ETH es un supuesto didáctico: aclararlo en pantalla.
- LinkCharts no muestra pares cruzados ni libros: el ciclo se explica con el diagrama y la planilla.
- No presentar el +0,39 % como ganancia asegurada: es un cálculo con supuestos.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
