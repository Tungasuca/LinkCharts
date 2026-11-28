# Clase 04 — Costos, latencia y slippage

**Duración objetivo:** 10 min · **Módulo 1 — Ejecución**
**Imágenes:** `20261126-004303_EURUSD-X_60m_Clase-04-Spread-y-horario.png` y
`20261126-004232_GC-F_1d_Clase-04-Futuros-y-gaps.png`
**Material propio:** tabla de costos y simulador de slippage (`materiales/costos-slippage.md`)

## Objetivos

1. Sumar todos los costos de una operación: comisión, spread, funding y slippage.
2. Calcular el movimiento mínimo que necesita una estrategia para no perder por fricción.
3. Entender por qué un gap o una vela larga rompen la cuenta de un bot mal parametrizado.

## Guion

### 0:00 — Cold open

*(Gráfico horario del euro, con el precio casi pegado a la media.)*

**Narración:**
"Un bot puede tener la mejor señal del mundo y aun así perder plata. No por la dirección: por la
fricción. Comisión, spread, latencia y slippage son cuatro impuestos que se pagan en cada
operación, y en escalas cortas pueden comerse toda la ventaja. Vamos a ponerles números."

### 0:45 — Bloque 1: los cuatro costos

**Narración:**
"**Comisión:** lo que cobra el exchange o el bróker. Puede ser un porcentaje del volumen, un monto
fijo por contrato o un spread implícito. Ojo con comparar comisiones sin mirar el resto.

**Spread:** la diferencia entre el mejor precio de compra y el de venta. Si comprás a mercado, ya
pagás medio spread al entrar y medio al salir.

**Funding:** en perpetuos, el pago periódico entre longs y shorts. No es una comisión del exchange,
pero sale de tu cuenta igual.

**Slippage:** la diferencia entre el precio que esperabas y el que conseguiste. Aparece cuando la
orden es grande respecto de la profundidad, o cuando el mercado se mueve mientras tu orden viaja.

Ninguno de los cuatro se ve en un gráfico. Todos se ven en el resultado."

**[EN PANTALLA]** Costo total = comisión + spread + funding + slippage.

### 2:30 — Bloque 2: spread y horario en forex

**[IMAGEN 01 — EURUSD=X 1h]** `20261126-004303_EURUSD-X_60m_Clase-04-Spread-y-horario.png`

**Narración:**
"Este es el EUR/USD en velas de una hora, capturado el 26 de noviembre de 2026 a las 00:43.
Cotiza a 1,09613, con una variación de −0,01 %. La cabecera dice CCY, el intervalo y la SMA 50,
que vale 1,0956: el precio está prácticamente sobre la media.

Mirá el rango de las dos semanas: entre 1,0885 y 1,1033. Es un mercado que se mueve poco en
porcentaje, y por eso el spread pesa más. En un bróker minorista, un pip de spread sobre el euro
es aproximadamente un 0,01 % del precio. Sumale la comisión y el bot necesita capturar varias
veces eso solo para empatar.

Y el horario importa: el gráfico horario muestra saltos entre sesiones. La liquidez de la mañana
europea no es la de la madrugada americana. El mismo bot, con la misma señal, paga spreads
distintos según la hora."

**[EN PANTALLA]** "EUR/USD 1,09613 · SMA 50 1,0956 · rango 1,0885–1,1033".

### 4:20 — Bloque 3: latencia y slippage

**Narración:**
"Supongamos una orden de mercado de 10.000 dólares. La señal se calculó con el precio 1,09613.
Entre que el bot decide y el exchange ejecuta pasan, digamos, 300 milisegundos. En ese tiempo el
precio se movió un 0,03 %. No parece nada, pero es la mitad de un objetivo de ganancia de 0,05 %.

El slippage no es lineal: si tu orden es chica frente al libro, se nota poco; si es grande, come
niveles y el precio promedio se aleja. Por eso el bot necesita medir, en cada operación, la
diferencia entre el precio esperado y el ejecutado. Ese número es tu slippage real, no el que
supusiste en el backtest.

En `materiales/costos-slippage.md` hay una tabla con tres escenarios —orden chica, media y grande—
y la fórmula para convertir slippage en dólares por operación."

### 6:20 — Bloque 4: gaps en futuros

**[IMAGEN 02 — GC=F 1d]** `20261126-004232_GC-F_1d_Clase-04-Futuros-y-gaps.png`

**Narración:**
"Ahora un mercado con huecos. Este es el futuro de oro, Gold Dec 26, en COMEX, en velas diarias.
Cotiza a 3.605,40, +1,97 %, capturado el 26 de noviembre a las 00:42. La SMA 50 vale 4.048.

Lo que muestra el gráfico es fuerte: venía de 5.132 en marzo, cayó con huecos a la baja —fijate los
saltos entre velas, sin continuidad— y tocó 3.425 el 25 de noviembre. Después rebotó a 3.605.

Para un bot, un gap es una trampa. El stop que estaba en 3.800 no se ejecutó en 3.800: se ejecutó
donde abrió el mercado, varios puntos más abajo. Eso se llama **riesgo de gap**, y es la razón por
la que un stop no es una garantía. En futuros y en acciones, el precio puede abrir del otro lado de
tu nivel."

**[EN PANTALLA]** "Stop 3.800 → ejecución 3.650 (−4 % extra)".
**[EDICIÓN]** Marcar dos o tres gaps del gráfico y el tramo marzo–noviembre.

### 8:20 — Bloque 5: el número que importa

**Narración:**
"Juntemos todo. Si tu estrategia gana 0,40 % por operación y paga 0,10 % de comisión al entrar,
0,10 % al salir, 0,02 % de spread, 0,05 % de slippage y 0,01 % de funding, el costo ronda el
0,28 %. Te queda 0,12 % neto. Si el win rate es 55 %, la expectativa es positiva pero finita.

La cuenta cambia si operás más. Una estrategia que gana 0,10 % por operación y opera cien veces
por día necesita que el costo sea menor a 0,10 %; si no, el volumen la destruye. Por eso los bots
de alta frecuencia ganan por infraestructura, no por señales mágicas."

### 9:30 — Cierre

**Narración:**
"Resumen: comisión, spread, funding y slippage se suman; el spread pesa más en mercados de
movimiento chico como el forex; la latencia se convierte en slippage; y los gaps hacen que un stop
no sea sagrado.

En la próxima clase cambiamos de juego: arbitraje entre exchanges. Dos venues, el mismo activo, y
una pregunta incómoda: ¿el spread que ves es ganancia o es tu costo?"

**[EN PANTALLA]** Próxima clase: "Arbitraje entre exchanges".

---

## Datos citados

| Imagen | Precio | Variación | Fecha/hora | SMA 50 | Lectura |
|---|---|---|---|---|---|
| `..._EURUSD-X_60m_Clase-04-Spread-y-horario.png` | 1,09613 | −0,01 % | 26/11/2026 00:43 | 1,0956 | rango 1,0885–1,1033 |
| `..._GC-F_1d_Clase-04-Futuros-y-gaps.png` | 3.605,40 | +1,97 % | 26/11/2026 00:42 | 4.048 | de 5.132 (marzo) a 3.425 (25/11) |

## Notas de producción

- Los porcentajes de comisión y slippage son supuestos didácticos, no tarifas de un exchange real:
  decirlo en pantalla.
- No mostrar el oro como "oportunidad de compra"; es un ejemplo de gaps y tendencia.
- Si se re-capturan las imágenes, actualizar precios y horas.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
