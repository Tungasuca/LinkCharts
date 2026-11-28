# Clase 07 — Volatilidad, mechas y huecos

**Duración objetivo:** 11 min · **Módulo 3 — Riesgo**
**Imágenes:** `20261126-004238_SOL-USD_1d_Clase-07-Volatilidad-alta.png` y
`20261126-004240_DOGE-USD_1d_Clase-07-Micro-caps-y-ruido.png`
**Material propio:** dimensionamiento de posición y escenarios (`materiales/posicion-riesgo.md`)

## Objetivos

1. Distinguir volatilidad de dirección y usarla para dimensionar la posición.
2. Leer mechas y huecos como información sobre liquidez, no como ruido.
3. Calcular el tamaño de una posición a partir del riesgo en dólares y la distancia del stop.

## Guion

### 0:00 — Cold open

*(Gráfico diario de Solana con mechas largas.)*

**Narración:**
"Una moneda que sube y baja un 8 % por día no es más peligrosa que una que se mueve un 1 %. Es
peligrosa si tu posición está dimensionada como si se moviera un 1 %. En esta clase vemos cómo se
mide la volatilidad, cómo se lee en las mechas y cómo se traduce en un número de unidades para
comprar."

### 0:50 — Bloque 1: volatilidad no es dirección

**Narración:**
"Volatilidad es cuánto se mueve el precio, no para dónde. Dos activos pueden tener la misma
tendencia y volatilidades muy distintas. Y la misma moneda puede tener volatilidad distinta según
la escala: un 2 % diario es normal en cripto; un 2 % en una hora es un evento.

Para el bot hay tres usos de la volatilidad. Uno: **dimensionar** la posición. Dos: **definir el
stop**, para que no lo saque el ruido normal. Tres: **decidir si vale la pena operar**, porque un
mercado demasiado volátil hace que el slippage se coma la señal.

La volatilidad realizada se mide con la desviación estándar de los retornos, o con el ATR, que
promedia el rango verdadero de las últimas velas. El ATR es más fácil de leer: te dice cuántos
puntos se mueve el precio, en promedio, en una vela."

**[EN PANTALLA]** Volatilidad = magnitud del movimiento, no dirección.

### 2:20 — Bloque 2: Solana, el caso de volatilidad alta

**[IMAGEN 01 — SOL-USD 1d]** `20261126-004238_SOL-USD_1d_Clase-07-Volatilidad-alta.png`

**Narración:**
"Solana cotiza a 71,07 dólares, +2,06 %, en velas diarias, capturado el 26 de noviembre de 2026 a
las 00:42. La SMA 50 vale 91,39: el precio está un 22 % debajo de su media.

Mirá el recorrido: máximo de 124,95 el 26 de septiembre, mínimo de 60,13 el 5 de junio. En menos de
seis meses se movió casi el 100 % entre esos dos extremos. Y las velas tienen mechas largas: el
precio perfora niveles y vuelve, todos los días.

Un stop del 3 % en este activo no es un stop: es una donación. El ruido normal lo saca. Si el ATR
diario ronda el 5–6 %, un stop razonable necesita al menos 1,5 veces eso, es decir un 8–9 %."

**[EN PANTALLA]** SOL 71,07 · SMA 50 91,39 · máximo 124,95 · mínimo 60,13.

### 4:20 — Bloque 3: Dogecoin, el caso de liquidez fina

**[IMAGEN 02 — DOGE-USD 1d]** `20261126-004240_DOGE-USD_1d_Clase-07-Micro-caps-y-ruido.png`

**Narración:**
"Dogecoin, 0,0568 dólares, +2,86 %, en diario, a la misma hora. La SMA 50 vale 0,0719 y el precio
viene de 0,1059 el 21 de septiembre: un 46 % abajo.

Acá el problema no es solo la volatilidad: es la liquidez. Un activo con menos profundidad tiene
más mechas, más saltos y más slippage. Fijate que hay velas que parecen no tener continuidad:
abren lejos del cierre anterior y el cuerpo es enorme.

Para un bot, eso significa que el precio que ve en el gráfico y el que consigue en el libro pueden
diferir mucho. Y que el tamaño de la posición tiene que ser menor, aunque el riesgo en dólares sea
el mismo."

### 6:20 — Bloque 4: cuántas unidades comprar

**Narración:**
"Acá está la cuenta que separa a un bot de una apuesta. Definís primero cuánto estás dispuesto a
perder en la operación: por ejemplo, el 1 % de un capital de 10.000 dólares, o sea 100 dólares.

Después medís la distancia al stop. En SOL, si el stop va un 8 % debajo de la entrada de 71,07,
está en 65,38. La distancia por unidad es 5,69 dólares. Dividís 100 por 5,69 y te da 17,6
unidades; el notional es 1.249 dólares.

En DOGE, con un stop del 20 %, la distancia es 0,01136 dólares. Dividís 100 por 0,01136 y te da
8.803 unidades; el notional es 500 dólares.

Mismo riesgo en dólares, posiciones de tamaño muy distinto. Eso es dimensionar por volatilidad. La
planilla de `materiales/posicion-riesgo.md` hace la cuenta con capital, riesgo, entrada y stop."

**[EN PANTALLA]** Unidades = (capital × riesgo %) ÷ |entrada − stop|.

### 8:40 — Bloque 5: mechas, stops y huecos

**Narración:**
"Las mechas cuentan una historia: alguien empujó el precio hasta ahí y no encontró contraparte.
Para el bot son dos cosas a la vez: una advertencia de liquidez y un riesgo de stop.

En cripto no hay cierre de sesión, así que no hay gaps de fin de semana como en acciones. Pero sí
hay **gaps de liquidez**: momentos en que el libro se vacía y el precio salta varios niveles. En
futuros y acciones, el gap es de calendario; en cripto, de profundidad. El efecto es el mismo: tu
stop se ejecuta lejos.

La regla práctica: el stop se define por estructura y volatilidad, no por lo que "duele" perder.
Si el stop tiene que estar al 9 %, la posición se achica para que el riesgo siga siendo 1 %. Nunca
al revés."

### 10:20 — Cierre

**Narración:**
"Resumen: volatilidad es magnitud, no dirección; SOL y DOGE muestran dos caras —volatilidad alta y
liquidez fina—; el tamaño de la posición sale de dividir el riesgo en dólares por la distancia al
stop; y las mechas son información, no ruido.

En la próxima clase cambiamos de mercado: cripto no cierra nunca, las acciones sí. Y eso cambia
todo, desde el backtest hasta el stop."

**[EN PANTALLA]** Próxima clase: "Cripto 24/7 vs. acciones con horario".

---

## Datos citados

| Imagen | Precio | Variación | Fecha/hora | SMA 50 | Extremos |
|---|---|---|---|---|---|
| `..._SOL-USD_1d_Clase-07-Volatilidad-alta.png` | 71,07 | +2,06 % | 26/11/2026 00:42 | 91,39 | máx. 124,95 (26/9) · mín. 60,13 (5/6) |
| `..._DOGE-USD_1d_Clase-07-Micro-caps-y-ruido.png` | 0,0568 | +2,86 % | 26/11/2026 00:42 | 0,0719 | máx. 0,1059 (21/9) · mín. 0,0508 (20/11) |

Ejemplos de dimensionamiento (capital 10.000, riesgo 1 % = 100 USD): SOL stop 8 % → 17,6 unidades
(1.249 USD); DOGE stop 20 % → 8.803 unidades (500 USD).

## Notas de producción

- El ATR de 5–6 % es una estimación didáctica; si se quiere precisión, calcularlo sobre la serie y
  decirlo.
- No describir SOL ni DOGE como "oportunidad": son casos de volatilidad y liquidez.
- Si se re-capturan las imágenes, actualizar precios y extremos.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
