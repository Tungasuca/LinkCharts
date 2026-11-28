# Clase 02 — Anatomía de una señal

**Duración objetivo:** 11 min · **Módulo 0 — Fundamentos**
**Imágenes:** `20261126-004259_GSPC_1d_Clase-02-Tendencia-de-fondo.png` y
`20261126-004225_GSPC_15m_Clase-02-Gatillo-intradia.png`
**Material propio:** pseudocódigo de la señal y tabla de parámetros (`materiales/senal-pseudocodigo.md`)

## Objetivos

1. Separar la señal en dos capas: filtro de tendencia y gatillo de entrada.
2. Escribir una regla explícita, sin ambigüedades, que un programa pueda ejecutar.
3. Reconocer señales que se contradicen entre escalas y saber qué hacer con ellas.

## Guion

### 0:00 — Cold open

*(El gráfico diario del S&P 500, con la SMA 50 visible.)*

**Narración:**
"Una señal no es una corazonada con nombre técnico. Es una regla que, dada la misma serie de
precios, siempre produce la misma decisión. En esta clase vamos a construir una de cero, con el
S&P 500 como ejemplo, y vas a ver por qué la misma regla puede decir 'entrá' en quince minutos y
'no entres' en diario."

### 0:50 — Bloque 1: qué es una señal

**Narración:**
"Una señal es una función: entran datos, sale una decisión entre tres opciones: comprar, vender o
esperar. Nada más. Todo lo que agregues después —cuánto comprar, dónde poner el stop, cuándo
salir— ya no es la señal: es la capa de riesgo.

Hay dos familias de señales. Las de **seguimiento de tendencia** asumen que lo que viene subiendo
sigue subiendo un rato. Las de **reversión** asumen lo contrario: que un exceso vuelve a la media.
Ninguna es mejor en abstracto; cada una funciona en regímenes distintos y falla en los otros.

Lo importante para programar es que la regla sea **explícita**: nada de 'cuando parece que se da
vuelta'. Si no lo podés escribir en tres líneas de código, no es una señal: es una idea."

**[EN PANTALLA]** Señal = f(datos) → {comprar, vender, esperar}.

### 2:20 — Bloque 2: dos escalas, dos preguntas

**Narración:**
"Acá aparece la decisión más importante del diseño: en qué escala vivís la tendencia y en qué
escala gatillás. La tendencia de fondo se lee en gráficos lentos —diario o semanal—; el gatillo se
lee en gráficos rápidos —una hora o quince minutos—.

La lógica es simple: el gráfico lento te dice **si** vale la pena operar; el rápido te dice
**cuándo**. Si invertís los papeles, el bot va a operar todo el día y va a pagar comisiones sin
dirección."

### 3:40 — Bloque 3: el filtro de tendencia

**[IMAGEN 01 — ^GSPC 1d]** `20261126-004259_GSPC_1d_Clase-02-Tendencia-de-fondo.png`

**Narración:**
"Este es el S&P 500 en diario, capturado el 26 de noviembre de 2026 a las 00:42. Cotiza a
7.182,78, con una variación de −0,25 %. La cabecera te dice el exchange —SNP—, el intervalo y el
indicador: SMA 50.

El máximo del período fue 7.844, el 6 de octubre. Desde ahí el índice perdió la media y hoy está
un 5,5 % por debajo: la SMA 50 vale 7.602 y el precio, 7.182. Para nuestro filtro, eso es
'tendencia de fondo bajista'.

Entonces la primera condición de la señal queda así: **solo operar largo si el precio está por
encima de la SMA 50 diaria**. Hoy no se cumple. El bot no entra, por más bonito que se vea el
gráfico de quince minutos."

**[EN PANTALLA]** "Precio 7.182,78 < SMA 50 (7.602) → filtro bajista".
**[EDICIÓN]** Marcar la distancia entre la SMA y el precio; sin flechas del bot, se agregan acá.

### 5:40 — Bloque 4: condiciones y parámetros

**Narración:**
"Una señal completa tiene tres partes: **condición de contexto**, **condición de gatillo** y
**condición de salida**. La de contexto ya la tenemos. La de gatillo la vemos en un minuto. La de
salida puede ser simétrica —cruzar la media al revés— o asimétrica —un objetivo de riesgo-beneficio
y un stop—.

Los parámetros hay que elegirlos antes, no después de ver los resultados. Si tenés 50 en la media,
el 50 queda escrito en el código y en el backtest. Cambiarlo cuando la estrategia pierde es
overfitting, y de eso hablamos en la clase 09.

En `materiales/senal-pseudocodigo.md` está la regla completa, con los parámetros en una tabla:
media lenta, media rápida, umbral de pendiente y filtro de volatilidad. Tres líneas de lógica y
cuatro números."

### 7:20 — Bloque 5: el gatillo

**[IMAGEN 02 — ^GSPC 15m]** `20261126-004225_GSPC_15m_Clase-02-Gatillo-intradia.png`

**Narración:**
"Acá está el mismo S&P 500, en velas de quince minutos, a la misma hora. El precio es el mismo,
7.182,78, porque el mercado está cerrado y el último cierre no cambió. Lo que cambia es la
estructura: en el corto plazo el índice rebotó desde 6.882 el 20 de noviembre, hizo un máximo de
7.477 el 16 y ahora está en el medio, apenas por encima de su SMA 50 de quince minutos, que vale
7.140.

Si el gatillo fuera 'precio arriba de la media rápida', hoy diría que sí. Pero el contexto dice que
no. Y ahí está la lección: **el gatillo no puede anular el filtro**. La señal se cumple solo si las
dos condiciones son verdaderas al mismo tiempo.

Esto es lo que hace que un bot sea aburrido y, a la vez, consistente: no opina, verifica."

**[EN PANTALLA]** Gatillo ✓ + Contexto ✗ = sin operación.
**[EDICIÓN]** Partir pantalla con el diario a la izquierda y el 15m a la derecha; resaltar que el
precio es idéntico y la lectura no.

### 9:30 — Bloque 6: señales contradictorias y falsos positivos

**Narración:**
"Tres cosas que vas a ver en la práctica.

Primera: señales que se contradicen. No son un error del bot; son información. Si el diario dice
bajista y el intradía dice alcista, la decisión conservadora es no operar. El bot puede tener una
regla explícita para eso: si los filtros no coinciden, esperar.

Segunda: falsos positivos. Toda señal va a fallar. La SMA 50 no predice: describe. Cuando el precio
la cruza y vuelve, el bot pierde un poco, y eso es parte del costo de operar. Lo que no puede pasar
es que el bot no tenga stop.

Tercera: parámetros que funcionan en un mercado y no en otro. La misma media de 50 que sirve en un
índice líquido puede ser ruido en una altcoin. Por eso la clase 07 insiste con la volatilidad: la
señal no se cambia, se ajusta el tamaño."

### 10:30 — Cierre

**Narración:**
"Resumen: una señal es una función explícita; se arma con contexto, gatillo y salida; el contexto
manda y el gatillo solo confirma. Con el S&P 500 en 7.182,78 y su SMA 50 en 7.602, nuestro filtro
hoy diría que no. Y eso también es una decisión de la estrategia.

En la próxima clase pasamos de la decisión a la orden: qué pasa desde que el bot dice 'comprar'
hasta que el exchange confirma la ejecución."

**[EN PANTALLA]** Próxima clase: "Del backtest a la orden".

---

## Datos citados

| Imagen | Precio | Variación | Fecha/hora | SMA 50 | Lectura |
|---|---|---|---|---|---|
| `..._GSPC_1d_Clase-02-Tendencia-de-fondo.png` | 7.182,78 | −0,25 % | 26/11/2026 00:42 | 7.602 | precio 5,5 % debajo |
| `..._GSPC_15m_Clase-02-Gatillo-intradia.png` | 7.182,78 | −0,25 % | 26/11/2026 00:42 | 7.140 | precio apenas arriba |

## Notas de producción

- El S&P 500 estaba cerrado al momento de la captura: el precio no se mueve entre las dos
  imágenes y eso refuerza el punto (misma foto, dos escalas).
- No decir "la tendencia va a seguir bajando". La clase describe la posición relativa a la media.
- Si se re-captura, actualizar los valores de la tabla y del guion.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
