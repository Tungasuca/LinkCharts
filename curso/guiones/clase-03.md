# Clase 03 — Del backtest a la orden: ciclo de vida

**Duración objetivo:** 10 min · **Módulo 1 — Ejecución**
**Imágenes:** `20261126-004229_ETH-USD_60m_Clase-03-Contexto-de-ejecucion.png` y
`20261126-004230_ETH-USD_15m_Clase-03-Ventana-de-entrada.png`
**Material propio:** máquina de estados de una orden (`materiales/orden-estados.svg` + `.png`)

## Objetivos

1. Entender que una orden es un objeto con estados, no una llamada que "sale bien o mal".
2. Diseñar reintentos idempotentes y control de duplicados.
3. Elegir entre mercado, límite y stop sabiendo qué garantiza cada uno y qué no.

## Guion

### 0:00 — Cold open

*(Plano del gráfico de ETH en 15 minutos, sin narración.)*

**Narración:**
"El backtest dice 'comprar'. El bot aprieta el botón. Y ahí empieza la parte que casi nadie
muestra en los cursos: la orden. Qué pasa entre ese clic y la confirmación del exchange, cuántas
veces se puede reintentar, y por qué un reintento mal hecho puede comprar dos veces."

### 0:45 — Bloque 1: una orden no es una función

**Narración:**
"Cuando programás contra una API de exchange, mandar una orden es una llamada HTTP. Pero del otro
lado hay una cola, un matching engine y una respuesta que puede tardar. Entonces la orden no es un
booleano: es una entidad con estados.

Los estados mínimos son: **creada**, **enviada**, **aceptada**, **parcialmente ejecutada**,
**ejecutada**, **cancelada** y **rechazada**. Si tu código no distingue entre 'aceptada' y
'ejecutada', ya tenés un bug esperando.

Y hay un estado que no es un estado: **no sé**. La red se cortó después de mandar. La orden puede
estar viva. Ese es el caso más peligroso, y es el que resuelve la idempotencia."

**[EN PANTALLA]** Estados: creada → enviada → aceptada → parcial → ejecutada / cancelada / rechazada.

### 2:00 — Bloque 2: el contexto horario

**[IMAGEN 01 — ETH-USD 1h]** `20261126-004229_ETH-USD_60m_Clase-03-Contexto-de-ejecucion.png`

**Narración:**
"Miremos el activo que vamos a usar de ejemplo. Ethereum cotiza a 1.696,52 dólares, +1,12 %, en
velas de una hora, capturado el 26 de noviembre de 2026 a las 00:42. La cabecera te dice el
exchange —CCC— y el indicador: SMA 50.

El contexto: ETH rebotó desde 1.538 el 21 de noviembre, llegó a 1.845 el 23 y ahora consolida
alrededor de 1.696. La SMA 50 horaria vale 1.676, así que el precio está apenas por encima. Es un
contexto de rebote, no de tendencia fuerte.

Para la ejecución, lo importante es otra cosa: la hora. En cripto el mercado no cierra, pero la
liquidez sí cambia por franjas. Un bot que manda una orden de mercado a las tres de la mañana
puede encontrar menos profundidad que a las diez."

### 3:40 — Bloque 3: estados, reintentos e idempotencia

**Narración:**
"Mirá el diagrama de `materiales/orden-estados.svg`. La orden nace, se envía y espera
confirmación. Si el timeout salta, el bot **no** debe mandar otra orden a ciegas: primero consulta
por el identificador del cliente —el `clientOrderId`— y ve si la original existe.

Eso es idempotencia: el mismo pedido, con la misma clave, no puede ejecutarse dos veces. Si el
exchange la recibió, la consulta la encuentra; si no la recibió, el reintento es seguro.

Después vienen los estados parciales. Una orden límite puede ejecutar la mitad y quedar viva. El
bot tiene que decidir: ¿cancelo el resto o lo dejo? Esa decisión va escrita, no improvisada.

Y por último, el registro. Cada transición se escribe en un log con hora, estado anterior, estado
nuevo y motivo. Cuando algo falla a las tres de la mañana, ese log es lo único que te salva."

**[EN PANTALLA]** "Reintentar sin consultar = duplicar".
**[EDICIÓN]** Animar el recorrido de estados; marcar el lazo de reintento con la consulta previa.

### 5:30 — Bloque 4: la ventana de entrada

**[IMAGEN 02 — ETH-USD 15m]** `20261126-004230_ETH-USD_15m_Clase-03-Ventana-de-entrada.png`

**Narración:**
"Bajamos a quince minutos. El mismo ETH, 1.696,52, +1,12 %, el mismo momento. El rango del 25 de
noviembre fue de 1.608 a 1.730, y la SMA 50 de quince minutos vale 1.683: el precio está apenas
arriba.

Esta es la ventana donde el bot decide entrar. Y fijate en el detalle: la diferencia entre el
precio y la media es de menos de un 1 %. Si el bot exige que el precio esté un 0,5 % por encima
para confirmar, la señal se cae; si exige solo el cruce, entra en zona de ruido.

Ese número —el umbral de confirmación— es una decisión de diseño. No hay un valor correcto
universal: hay un valor que se prueba en el backtest y se respeta en vivo."

### 7:20 — Bloque 5: mercado, límite y stop

**Narración:**
"Tres tipos de orden y una verdad incómoda.

**Mercado:** garantiza la ejecución, no el precio. En un libro con poca profundidad, el precio de
ejecución se aleja del que viste en el gráfico.

**Límite:** garantiza el precio, no la ejecución. Podés quedar afuera justo cuando el mercado se
mueve.

**Stop:** se dispara cuando el precio toca un umbral, pero no garantiza ejecutarse en ese umbral.
En un hueco, el stop se ejecuta donde haya contraparte.

Por eso el bot necesita las tres cosas: un tipo de orden por defecto, un límite de slippage
aceptable y un registro de cuánto se alejó la ejecución del precio esperado. Ese último número es
el que te dice si el mercado te está cobrando más de lo que pensabas."

### 9:00 — Cierre

**Narración:**
"Resumen: la orden es un objeto con estados; el caso peligroso es 'no sé', y se resuelve con
idempotencia y consulta previa; los parciales necesitan una decisión escrita; y cada tipo de orden
garantiza una cosa distinta, nunca las dos.

En la próxima clase ponemos números a todo esto: comisiones, spread, latencia y slippage. Porque
una estrategia que gana un 0,5 % por operación y paga 0,4 % de costos no es una estrategia: es una
donación."

**[EN PANTALLA]** Próxima clase: "Costos, latencia y slippage".

---

## Datos citados

| Imagen | Precio | Variación | Fecha/hora | SMA 50 | Dato extra |
|---|---|---|---|---|---|
| `..._ETH-USD_60m_Clase-03-Contexto-de-ejecucion.png` | 1.696,52 | +1,12 % | 26/11/2026 00:42 | 1.676 | rebote desde 1.538 (21/11), máximo 1.845 (23/11) |
| `..._ETH-USD_15m_Clase-03-Ventana-de-entrada.png` | 1.696,52 | +1,12 % | 26/11/2026 00:42 | 1.683 | rango del 25/11: 1.608–1.730 |

## Notas de producción

- El diagrama de estados es propio: LinkCharts no muestra órdenes ni libros.
- No afirmar que el rebote "va a continuar"; la clase habla de ejecución, no de dirección.
- Si se re-capturan las imágenes, actualizar precios y horas.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
