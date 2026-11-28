# Clase 10 — Checklist de producción y ética

**Duración objetivo:** 8 min · **Módulo 4 — Cierre**
**Imágenes:** `20261126-004246_NSEI_1d_Clase-10-Mercado-emergente.png` y
`20261126-004250_BTC-USD_1wk_Clase-10-Vision-semanal.png`
**Material propio:** checklist final imprimible (`materiales/checklist-final.md`)

## Objetivos

1. Repasar el checklist mínimo antes de poner un bot en vivo.
2. Entender el riesgo operativo: claves, permisos, logs, monitoreo y apagado.
3. Fijar los límites éticos y legales de lo que un curso puede afirmar.

## Guion

### 0:00 — Cold open

*(Plano del gráfico semanal de Bitcoin, muy abierto.)*

**Narración:**
"Ya sabés qué es un bot, cómo se arma una señal, cómo se ejecuta, cómo se calcula un arbitraje y
cómo se mide el riesgo. Falta lo que separa un proyecto de un experimento: el checklist de
producción. Y una conversación incómoda sobre lo que este curso no puede prometerte."

### 0:50 — Bloque 1: antes de poner un dólar

**Narración:**
"Diez preguntas. Si alguna queda sin respuesta, el bot no sale.

Uno: ¿cuál es el capital máximo que puede perder y quién lo definió? Dos: ¿cuál es el límite de
pérdida diaria, semanal y total? Tres: ¿existe un **kill switch** —un botón que cancela todo y
detiene el bot— y probaste que funciona? Cuatro: ¿el bot tiene límite de exposición por activo?
Cinco: ¿el stop está en el exchange o en el bot? Si está solo en el bot y el bot se cae, no hay
stop.

Seis: ¿las claves de API tienen permisos mínimos y retiro deshabilitado? Siete: ¿los logs guardan
cada orden y cada transición de estado? Ocho: ¿hay alertas si el bot deja de mandar latidos? Nueve:
¿probaste el bot en paper trading durante al menos dos semanas? Diez: ¿sabés cómo apagarlo y cómo
cerrar las posiciones abiertas?"

**[EN PANTALLA]** Diez preguntas · si falta una, no sale.

### 2:20 — Bloque 2: un mercado que abre antes

**[IMAGEN 01 — ^NSEI 1d]** `20261126-004246_NSEI_1d_Clase-10-Mercado-emergente.png`

**Narración:**
"El NIFTY 50, el índice de la India, cotiza a 25.873,20, +0,21 %, en velas diarias, capturado el
26 de noviembre a las 00:42. La SMA 50 vale 23.615 y el precio está un 9,6 % arriba: tendencia
alcista, cerca de su máximo de 25.992 del 23 de noviembre.

Lo traigo por dos razones. La primera: es un mercado que abre antes que Nueva York y cierra antes
que Europa; si tu bot opera varios mercados, el calendario se vuelve un rompecabezas. La segunda:
muestra que el mismo diseño —tendencia, media, stop— se aplica en mercados distintos, pero con
liquidez y horarios distintos. El bot tiene que saber en qué mercado está."

### 3:40 — Bloque 3: riesgo operativo

**Narración:**
"El riesgo operativo no aparece en el backtest y es el que más cuentas rompe.

**Claves.** Permiso de operar, no de retirar. IP whitelist si el exchange la ofrece. Rotación
periódica. Nunca en el código: en variables de entorno.

**Procesos.** El bot tiene que poder reiniciarse sin duplicar órdenes. Eso es idempotencia otra
vez. Y tiene que escribir un latido cada minuto; si el latido falta, salta una alerta.

**Monitoreo.** No alcanza con mirar el dashboard: tiene que haber una alerta que te despierte. Un
bot sin monitoreo es una cuenta regresiva.

**Apagado.** El kill switch se prueba antes de necesitarlo. Cancelar todo, cerrar posiciones y
detener el proceso. Si no lo probaste, no existe."

### 4:40 — Bloque 4: la visión larga

**[IMAGEN 02 — BTC-USD 1wk]** `20261126-004250_BTC-USD_1wk_Clase-10-Vision-semanal.png`

**Narración:**
"Bitcoin en velas semanales: 60.715,98, +1,62 %, capturado a las 00:42. La SMA 50 semanal vale
73.903. El recorrido largo es elocuente: de 19.549 en marzo de 2023 a 126.199 en octubre de 2025,
y de vuelta a 60.716. Un 52 % debajo del máximo histórico del período.

Esta imagen cierra el curso por una razón: cualquier estrategia que hayas visto en las clases
anteriores tiene que sobrevivir a un drawdown como ese. El bot no elimina el riesgo de mercado; lo
hace más ordenado, más medible y más fácil de apagar. Nada más que eso.

Y eso ya es mucho: la mayoría de las pérdidas grandes no vienen de una mala señal, sino de una
posición sin límite, un stop que no existía o un bot que nadie estaba mirando."

**[EN PANTALLA]** "De 19.549 (mar-2023) a 126.199 (oct-2025) y de vuelta a 60.716".
**[EDICIÓN]** Zoom out al período completo; marcar el máximo y el nivel actual.

### 6:00 — Bloque 5: ética y límites

**Narración:**
"Tres cosas que este curso no hace.

No promete rentabilidad. Cualquier número que hayas visto es un ejemplo didáctico o una captura
con fecha, no un resultado esperado.

No da señales. No dice qué comprar ni cuándo. Enseña cómo se construye y se valida un sistema, que
es distinto.

No reemplaza el asesoramiento profesional. Si vas a invertir dinero real, hablá con alguien
habilitado y entendé el marco legal de tu país. Los bots y el arbitraje tienen implicancias
impositivas y regulatorias que dependen de dónde estés.

Y si algún día enseñás esto, aplicá la misma regla: mostrar el riesgo, no esconderlo."

### 7:20 — Cierre del curso

**Narración:**
"Repaso final. Un bot decide, ejecuta y registra. La señal se arma con contexto, gatillo y salida.
La ejecución es un objeto con estados, no un botón. El arbitraje existe, pero el spread visible no
es la ganancia. La volatilidad se mide para dimensionar, no para adivinar. El backtest se valida
fuera de muestra. Y la producción empieza por un checklist, no por una corazonada.

Gracias por llegar hasta acá. Si el curso te sirvió, suscribite; si encontraste un error, decilo en
los comentarios, que también se aprende."

**[EN PANTALLA]** "Contenido educativo. No es asesoramiento financiero." · CTA de suscripción.

---

## Datos citados

| Imagen | Precio | Variación | Fecha/hora | SMA 50 | Lectura |
|---|---|---|---|---|---|
| `..._NSEI_1d_Clase-10-Mercado-emergente.png` | 25.873,20 | +0,21 % | 26/11/2026 00:42 | 23.615 | +9,6 % sobre la media, cerca del máximo 25.992 (23/11) |
| `..._BTC-USD_1wk_Clase-10-Vision-semanal.png` | 60.715,98 | +1,62 % | 26/11/2026 00:42 | 73.903 | de 19.549 (mar-2023) a 126.199 (oct-2025), −52 % desde el máximo |

## Notas de producción

- El máximo de 126.199 y el mínimo de 19.549 son de la serie semanal; el precio actual, 60.716.
- No cerrar con "esto es todo lo que necesitás para ganar": el cierre es de método, no de resultado.
- Si se re-capturan las imágenes, actualizar precios y fechas.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
