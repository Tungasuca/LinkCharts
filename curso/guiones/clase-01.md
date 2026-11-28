# Clase 01 — Qué es (y qué no es) un bot de trading

**Duración objetivo:** 9 min · **Módulo 0 — Fundamentos**
**Imágenes:** `20261125-231924_BTC-USD_1d_Clase-01-Mercado-de-referencia.png` y
`20261125-231900_BTC-USD_15m_Clase-01-Ejecucion-intradia.png`
**Material propio:** diagrama del ciclo de vida del bot (`materiales/ciclo-bot.svg`)

## Objetivos

Al terminar la clase, quien mira debería poder:
1. Explicar la diferencia entre un bot, una alerta y un backtest.
2. Nombrar las cuatro capas de un bot: datos, señal, riesgo y ejecución.
3. Entender por qué la misma estrategia se lee distinto en diario y en 15 minutos.

## Guion

### 0:00 — Cold open

*(Plano del gráfico diario de Bitcoin, sin narración, dos segundos.)*

**Narración:**
"Este gráfico lo dibujó una persona… o un programa. La diferencia entre las dos cosas es más
chica de lo que parece, y también más grande. En los próximos nueve minutos vamos a ver qué hace
un bot de trading por dentro, sin humo y sin promesas. Y al final vas a poder decidir si lo que
tenés en la cabeza es un bot de verdad o una alerta con nombre fancy."

**[EN PANTALLA]** Título: "Clase 01 — Qué es (y qué no es) un bot de trading".

### 0:40 — Bloque 1: la definición incómoda

**Narración:**
"Empecemos por lo aburrido, que es lo que importa. Un bot de trading es un programa que toma
decisiones sobre comprar, vender o esperar, y las ejecuta contra un mercado, sin que haya una
persona apretando el botón cada vez.

Fijate en las tres partes: *decide*, *ejecuta* y *sin vos*. Si le falta una, no es un bot. Una
planilla que te dice cuándo entrar es una herramienta de análisis. Una alerta que te manda un
mensaje es una notificación. Un bot es otra cosa: hay un programa del otro lado que actúa.

Y ojo con la palabra 'trading'. Un bot también puede ser de arbitraje, de market making o de
gestión de riesgo, sin opinar nunca sobre si el precio va a subir o bajar. Eso también es
automatizar."

### 2:10 — Bloque 2: el mercado de fondo

**[IMAGEN 01 — BTC-USD 1d]** `20261125-231924_BTC-USD_1d_Clase-01-Mercado-de-referencia.png`

**Narración:**
"Miremos un mercado real, con datos de la captura que tenemos acá. Bitcoin cotiza a 60.953,35
dólares, con una variación de +2,02 %, en el gráfico diario del 25 de noviembre de 2026. La
cabecera te dice también el exchange —CCC—, el intervalo —un día— y el indicador que está puesto:
una media móvil de 50 ruedas.

Y lo que cuenta el gráfico es esto: veníamos de un máximo de 87.395 a fines de septiembre, el
precio llegó a 55.130 el 20 de noviembre y rebotó hasta los 60.953 de la captura. La SMA 50 quedó
arriba, alrededor de 75.000, y el precio la perforó a la baja. Para un bot que opera con
tendencia, esa pendiente para abajo es información: el contexto dejó de acompañar.

La captura no es decorativa: es la foto del mercado en un momento concreto. En este curso, cada
vez que digamos un número, va a salir de una imagen como esta, con su fecha y su hora."

**[EN PANTALLA]** "60.953,35 · +2,02 % · 25/11/2026 23:19 · SMA 50".
**[EDICIÓN]** Zoom suave a la SMA 50 y a la caída de octubre a noviembre. Sin flechas dibujadas
por el bot: las agregamos en edición.

### 3:40 — Bloque 3: las cuatro capas

**Narración:**
"Adentro del bot hay cuatro capas, y casi todos los problemas que vas a ver en producción viven
en los bordes entre una y otra.

**Datos.** El bot necesita precios, y necesita que esos precios estén ordenados, sin huecos y con
la hora correcta. Si la serie viene con demora, el bot decide sobre el pasado.

**Señal.** Es la regla que convierte datos en una decisión: 'si el precio cruza la media y el
volumen acompaña, entrá'. Puede ser simple o compleja; lo importante es que sea explícita.

**Riesgo.** Cuánto capital arriesgás, cuándo cortás, cuándo dejás de operar. Esta capa es la que
separa un experimento de una herramienta que podés dejar corriendo.

**Ejecución.** Mandar la orden, seguirla, reintentar si falla, registrar qué pasó. Acá se pierde
más plata por bugs que por malas señales.

Si querés un solo diagrama para llevarte: datos → señal → riesgo → orden → registro. En
`materiales/ciclo-bot.svg` está dibujado, con las vueltas de reintento."

**[EN PANTALLA]** Esquema de las cuatro capas, resaltando una por vez.

### 5:20 — Bloque 4: la misma estrategia, otra escala

**[IMAGEN 02 — BTC-USD 15m]** `20261125-231900_BTC-USD_15m_Clase-01-Ejecucion-intradia.png`

**Narración:**
"Ahora mirá el mismo Bitcoin, el mismo día, pero en velas de quince minutos. El precio es
60.953,62: prácticamente el mismo cierre, porque es el mismo momento del mercado.

Lo que cambia es la historia. En el diario veías una caída grande. En el intradía ves un piso
alrededor de 57.300 y una recuperación posterior; la SMA 50 de quince minutos quedó abajo del
precio y acompaña la suba. Dos lecturas opuestas del mismo activo, sin que el activo haya hecho
nada distinto.

Por eso un bot que mezcla escalas sin darse cuenta es peligroso: puede estar comprando en 15
minutos mientras la tendencia de fondo está vendiendo. La regla es simple: elegí la escala donde
vivís la tendencia y la escala donde gatillás, y que el bot sepa cuál es cuál."

**[EN PANTALLA]** "Mismo activo · misma hora · dos escalas".
**[EDICIÓN]** Partir la pantalla al final del bloque: diario a la izquierda, 15m a la derecha.

### 7:00 — Bloque 5: lo que un bot no hace

**Narración:**
"Tres cosas que un bot no es, aunque los videos de YouTube digan lo contrario.

No es una bola de cristal. Un bot no sabe para dónde va el precio; aplica una regla y gestiona el
riesgo. Si la regla es mala, el bot va a perder plata más rápido y más ordenado que vos.

No opera solo para siempre. Los mercados cambian, las APIs cambian, los exchanges cambian las
comisiones. Un bot sin monitoreo es una cuenta regresiva.

Y no reemplaza el criterio. El bot ejecuta una decisión que alguien tomó antes: qué operar,
cuándo, con cuánto y hasta cuándo. Esa decisión sigue siendo tuya."

### 8:10 — Cierre

**Narración:**
"Resumen: un bot decide, ejecuta y lo hace sin vos. Adentro tiene cuatro capas —datos, señal,
riesgo y ejecución— y la mayoría de los incidentes vive en los bordes. Y la misma estrategia se
lee distinto según la escala: 60.953 dólares en diario no es lo mismo que 60.953 en quince
minutos.

En la próxima clase vamos a abrir la capa dos: cómo se arma una señal, con el S&P 500 y una SMA
de 50 como ejemplo. Nos vemos ahí."

**[EN PANTALLA]** Próxima clase: "Anatomía de una señal" · Suscribite si el curso te sirve (CTA
breve, sin promesas).

---

## Datos citados (verificados contra las capturas)

| Imagen | Precio | Variación | Fecha/hora | Intervalo | Indicador |
|---|---|---|---|---|---|
| `..._BTC-USD_1d_Clase-01-Mercado-de-referencia.png` | 60.953,35 | +2,02 % | 25/11/2026 23:19 | 1d | SMA 50 |
| `..._BTC-USD_15m_Clase-01-Ejecucion-intradia.png` | 60.953,62 | +2,02 % | 25/11/2026 23:19 | 15m | SMA 50 |

## Notas de producción

- Las cifras de la narración están redondeadas a dos decimales; la cabecera de la imagen manda.
- No afirmar que la tendencia "va a seguir". La clase describe lo que muestra el gráfico, no
  pronostica.
- Si se re-capturan las imágenes, actualizar precios, variación, fecha y esta tabla.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
