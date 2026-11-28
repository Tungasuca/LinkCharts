# Clase 05 — Arbitraje entre exchanges

**Duración objetivo:** 12 min · **Módulo 2 — Arbitraje**
**Imágenes:** `20261126-004233_BTC-USD_1d_Clase-05-BTC-de-referencia.png` y
`20261126-004301_ETH-USD_1d_Clase-05-ETH-de-referencia.png`
**Material propio:** tabla de spread neto entre exchanges (`materiales/spread-exchanges.md`)

## Objetivos

1. Explicar por qué el mismo activo puede tener precios distintos en dos venues.
2. Calcular el spread neto después de comisiones, retiro y tiempo de transferencia.
3. Identificar los riesgos que no aparecen en la tabla: ejecución, contraparte y liquidez.

## Guion

### 0:00 — Cold open

*(Dos gráficos diarios, BTC y ETH, uno al lado del otro.)*

**Narración:**
"Bitcoin es el mismo activo en todos lados. Sin embargo, en dos exchanges distintos puede costar
diferente en el mismo segundo. Eso es el arbitraje: comprar donde está barato y vender donde está
caro. Suena simple. La parte difícil es que, casi siempre, el spread que ves no es la ganancia que
te queda."

### 0:50 — Bloque 1: por qué existe el spread

**Narración:**
"El precio de un activo en un venue es el resultado del libro de órdenes de ese venue: cuánta
gente quiere comprar, cuánta quiere vender y con qué urgencia. Si en el exchange A hay más
compradores que en el B, el precio de A sube primero. El spread aparece porque los mercados no
están sincronizados al milisegundo.

Hay tres causas típicas: **liquidez distinta**, **horarios y regiones distintas** y **fricciones**
—retiros lentos, límites, verificaciones—. Cuanto más difícil es mover el capital de un venue a
otro, más grande y más persistente es el spread.

Y ojo: un spread persistente no es una oportunidad gratis. Es el precio que el mercado pone a un
riesgo que alguien tiene que cargar."

### 2:20 — Bloque 2: el activo de referencia

**[IMAGEN 01 — BTC-USD 1d]** `20261126-004233_BTC-USD_1d_Clase-05-BTC-de-referencia.png`

**Narración:**
"Bitcoin cotiza a 60.727,01 dólares, +1,64 %, en velas diarias, capturado el 26 de noviembre de
2026 a las 00:42. La cabecera dice CCC y SMA 50, que vale 74.784: el precio está casi un 19 % por
debajo de su media.

El gráfico cuenta la historia del último semestre: máximo de 87.395 a fines de septiembre, caída
hasta 55.130 el 20 de noviembre y rebote a 60.727. Para el arbitraje, la dirección no importa. Lo
que importa es que BTC es el activo más líquido del mercado cripto y el que menos spread tiene
entre venues grandes.

Por eso el arbitraje de BTC suele ser de márgenes chicos y volúmenes grandes: la ganancia está en
la infraestructura, no en la señal."

**[EN PANTALLA]** "60.727,01 · +1,64 % · SMA 50 74.784 · 19 % debajo".

### 4:00 — Bloque 3: un segundo activo

**[IMAGEN 02 — ETH-USD 1d]** `20261126-004301_ETH-USD_1d_Clase-05-ETH-de-referencia.png`

**Narración:**
"Ethereum, en el mismo formato, cotiza a 1.696,52, +1,12 %, capturado a las 00:43. La SMA 50 vale
2.170 y el precio viene de un máximo de 2.807 el 20 de septiembre: está un 22 % debajo de la media.

ETH tiene menos liquidez que BTC y suele tener spreads más amplios entre exchanges. Eso significa
más oportunidad aparente y más costo real. Un spread de 0,40 % en ETH puede parecer mejor que uno
de 0,10 % en BTC, hasta que mirás el libro: la profundidad es menor y tu propia orden mueve el
precio."

### 5:20 — Bloque 4: el ejemplo con números

**Narración:**
"Supongamos que el exchange A muestra BTC a 60.727,01 —el precio de nuestra captura— y el exchange
B lo muestra a 60.897. Parece un 0,28 % de ganancia.

Comprás 1 BTC en A: pagás 60.727,01 más 0,10 % de comisión, 60,73. Vendés en B a 60.897 menos
0,10 %, 60,90. El bruto es 169,99; las comisiones, 121,63; te quedan 48,36.

Ahora movés el BTC de A a B —o al revés, según dónde tengas el inventario—. Un retiro de 0,0005 BTC
son unos 30 dólares. Te quedan 18,36. El 0,28 % se convirtió en 0,03 %.

Y todavía falta el tiempo: la transferencia puede tardar veinte minutos. Si el precio se mueve un
0,5 % en ese lapso, perdiste más de lo que ganaste. Por eso el arbitraje serio se hace con
inventario **prefondeado** en los dos venues: comprás en A y vendés en B al mismo tiempo, y después
rebalanceás con calma. El riesgo no desaparece: se traslada al rebalanceo."

**[EN PANTALLA]** Bruto 0,28 % → neto 0,03 % · "el spread no es la ganancia".
**[EDICIÓN]** Mostrar la tabla de `materiales/spread-exchanges.md` con las columnas: precio A,
precio B, spread bruto, fees, retiro, neto, tiempo.

### 7:40 — Bloque 5: lo que la tabla no muestra

**Narración:**
"El spread neto es necesario, pero no alcanza. Faltan cuatro cosas.

**Riesgo de ejecución:** si vendés en B y la orden se llena a medias, te queda una posición abierta
sin cobertura.

**Riesgo de contraparte:** tu capital está en dos exchanges. Si uno bloquea retiros —o quiebra— el
arbitraje se convierte en una pérdida total.

**Riesgo operativo:** límites de retiro, verificaciones, mantenimiento, API caída. Cada uno puede
convertir una operación de minutos en una de días.

**Riesgo regulatorio y fiscal:** comisiones, impuestos y restricciones por jurisdicción cambian el
resultado y no están en el gráfico.

LinkCharts no muestra dos exchanges al mismo tiempo: muestra un precio por activo. Para esta clase,
la comparación real se hace con una tabla propia, no con una imagen."

### 10:00 — Bloque 6: cuándo el arbitraje tiene sentido

**Narración:**
"El arbitraje entre exchanges tiene sentido cuando el spread supera todos los costos y cuando el
capital ya está donde tiene que estar. No es una estrategia para empezar con 500 dólares: los
mínimos de retiro, las comisiones fijas y los tiempos la hacen inviable.

Y no es libre de riesgo. Es una estrategia de **riesgo bajo y controlado** si está bien
implementada, y de **riesgo alto** si el bot no controla inventario, límites y contraparte."

### 11:00 — Cierre

**Narración:**
"Resumen: el mismo activo puede tener precios distintos; el spread existe por liquidez, horarios y
fricciones; el neto se calcula restando fees, retiro y tiempo; y el riesgo real es la ejecución y
la contraparte. Con BTC a 60.727 y ETH a 1.696, el margen es chico: la ventaja está en la
infraestructura.

En la próxima clase subimos la apuesta: en vez de dos venues, tres monedas y un ciclo. Arbitraje
triangular."

**[EN PANTALLA]** Próxima clase: "Arbitraje triangular".

---

## Datos citados

| Imagen | Precio | Variación | Fecha/hora | SMA 50 | Distancia a la media |
|---|---|---|---|---|---|
| `..._BTC-USD_1d_Clase-05-BTC-de-referencia.png` | 60.727,01 | +1,64 % | 26/11/2026 00:42 | 74.784 | −18,8 % |
| `..._ETH-USD_1d_Clase-05-ETH-de-referencia.png` | 1.696,52 | +1,12 % | 26/11/2026 00:43 | 2.170 | −21,8 % |

## Notas de producción

- El precio de 60.897 en el exchange B es un supuesto didáctico: aclararlo en pantalla.
- No prometer rentabilidad: el ejemplo muestra un neto de 0,03 %, no una oportunidad.
- La tabla de spread neto se arma a mano porque LinkCharts no muestra dos venues.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
