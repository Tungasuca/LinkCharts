# Clase 09 — Backtesting y métricas

**Duración objetivo:** 12 min · **Módulo 3 — Riesgo**
**Imágenes:** `20261126-004243_SPY_1d_Clase-09-Serie-para-backtest.png` y
`20261126-004244_IXIC_1d_Clase-09-Indice-tecnologico.png`
**Material propio:** tabla de métricas y checklist anti-overfitting (`materiales/backtest-metricas.md`)

## Objetivos

1. Armar un backtest con datos, costos y supuestos explícitos.
2. Leer las métricas que importan: drawdown, expectativa, profit factor, Sharpe.
3. Detectar overfitting antes de poner un bot en vivo.

## Guion

### 0:00 — Cold open

*(Curva de precios del S&P 500 y del Nasdaq, una al lado de la otra.)*

**Narración:**
"Un backtest no es una bola de cristal: es una simulación con supuestos. Si los supuestos están
mal, el resultado es una ficción muy prolija. En esta clase vamos a ver cómo se arma uno honesto,
qué métricas mirar y cómo detectar el error más común: ajustar la estrategia hasta que el pasado
quede perfecto."

### 0:50 — Bloque 1: qué hace honesto a un backtest

**Narración:**
"Cuatro condiciones.

**Datos correctos.** La serie tiene que ser la misma que vas a usar en vivo: mismas velas, misma
zona horaria, mismos feriados. Si el backtest usa velas diarias y el bot opera en 15 minutos, no
estás midiendo lo mismo.

**Sin información del futuro.** La señal de la vela de hoy solo puede usar datos cerrados hasta
ayer. Este es el error más frecuente y el más difícil de ver: una línea de código que mira el
cierre de la vela que todavía no terminó.

**Costos incluidos.** Comisión, spread y slippage. Un backtest sin costos no es optimista: es
irreal.

**Fuera de muestra.** La estrategia se diseña con una parte de la historia y se prueba con otra que
nunca vio. Si solo funciona en la parte que usaste para diseñarla, no funciona."

**[EN PANTALLA]** Datos + sin look-ahead + costos + fuera de muestra.

### 2:20 — Bloque 2: la serie del backtest

**[IMAGEN 01 — SPY 1d]** `20261126-004243_SPY_1d_Clase-09-Serie-para-backtest.png`

**Narración:**
"Este es el SPY, el ETF del S&P 500, en velas diarias, capturado el 26 de noviembre de 2026 a las
00:42. Cotiza a 716,70, con una variación de −0,29 %. La SMA 50 vale 757,89.

El SPY es una buena serie para enseñar backtesting: es líquido, tiene historial largo y sus datos
son limpios. El gráfico muestra un máximo de 781,62 el 6 de octubre y una caída posterior; el
precio quedó un 5,4 % debajo de su media.

Una estrategia de seguimiento de tendencia con esta serie habría estado afuera o corta desde
octubre. Y eso es información valiosa: el backtest no tiene que ganar siempre; tiene que mostrar
cómo se comporta en distintos regímenes."

**[EN PANTALLA]** SPY 716,70 · −0,29 % · SMA 50 757,89 · máximo 781,62 (6/10).

### 3:50 — Bloque 3: las métricas que importan

**Narración:**
"Con los resultados en la mano, mirá estas cinco cosas.

**Retorno total** y **retorno anualizado**: cuánto ganó, y a qué ritmo. Un 30 % en diez años no es
lo mismo que un 30 % en un año.

**Drawdown máximo**: la peor caída desde un máximo. Es la métrica que te dice si podés dormir con
la estrategia. Un sistema con 20 % de retorno y 40 % de drawdown es difícil de sostener.

**Expectativa por operación**: (win rate × ganancia media) − (tasa de pérdida × pérdida media). Es
el número que se multiplica por la cantidad de operaciones.

**Profit factor**: ganancia bruta dividida por pérdida bruta. Por debajo de 1, el sistema pierde;
entre 1 y 1,5 es frágil; arriba de 1,5 empieza a ser interesante, siempre con muestra suficiente.

**Sharpe**: retorno ajustado por volatilidad. Sirve para comparar estrategias, no para decidir
solo.

En `materiales/backtest-metricas.md` hay un ejemplo con 12 operaciones hipotéticas y el cálculo de
cada métrica, paso a paso."

**[EN PANTALLA]** Ejemplo: 12 operaciones · win rate 41,7 % · expectativa +0,34 % · profit factor
1,34 · drawdown −6,8 %. *(Ejemplo didáctico, no resultado real.)*

### 5:50 — Bloque 4: el régimen manda

**[IMAGEN 02 — ^IXIC 1d]** `20261126-004244_IXIC_1d_Clase-09-Indice-tecnologico.png`

**Narración:**
"El Nasdaq Composite, a la misma hora, cotiza a 23.585,80, −0,62 %. La SMA 50 vale 25.978 y el
precio está un 9,2 % debajo. El máximo fue 27.722 el 6 de octubre: la misma fecha que el máximo del
S&P.

Eso no es casualidad: los índices comparten régimen. Si tu estrategia funciona en el SPY y en el
Nasdaq con los mismos parámetros, es una señal de robustez. Si funciona en uno y en el otro no,
puede ser una casualidad estadística.

Y hay una trampa clásica: probar la estrategia en muchos activos hasta encontrar uno donde funcione.
Eso es data snooping. La estrategia se diseña una vez y se valida en varios activos, no al revés."

### 7:40 — Bloque 5: overfitting, el enemigo silencioso

**Narración:**
"El overfitting es ajustar los parámetros hasta que el pasado quede perfecto. Siempre se puede:
con suficientes parámetros, cualquier serie tiene una curva que la explica. El problema es que esa
curva no se repite.

Tres señales de alarma. Una: el resultado mejora mucho con un parámetro muy específico —media de 47,
stop de 3,3 %— y se derrumba con 50 o 4 %. Dos: el backtest tiene cien operaciones y el sistema
tiene siete parámetros. Tres: el rendimiento en la muestra de validación es la mitad que en la de
diseño.

La salida es siempre la misma: menos parámetros, más datos, validación fuera de muestra y, antes de
arriesgar dinero, **paper trading** durante semanas. El backtest te dice si la idea tiene sentido;
el paper trading te dice si la implementación funciona."

### 9:40 — Cierre

**Narración:**
"Resumen: un backtest honesto usa datos correctos, no mira el futuro, incluye costos y se valida
fuera de muestra. Las métricas que importan son drawdown, expectativa y profit factor, no solo el
retorno. Y el overfitting se detecta con menos parámetros y más datos, no con más optimización.

En la próxima clase, la última: el checklist para poner un bot en producción y los límites éticos
del curso."

**[EN PANTALLA]** Próxima clase: "Checklist de producción y ética".

---

## Datos citados

| Imagen | Precio | Variación | Fecha/hora | SMA 50 | Máximo |
|---|---|---|---|---|---|
| `..._SPY_1d_Clase-09-Serie-para-backtest.png` | 716,70 | −0,29 % | 26/11/2026 00:42 | 757,89 | 781,62 (6/10) |
| `..._IXIC_1d_Clase-09-Indice-tecnologico.png` | 23.585,80 | −0,62 % | 26/11/2026 00:42 | 25.978 | 27.722,75 (6/10) |

## Notas de producción

- El ejemplo de métricas (12 operaciones, expectativa +0,34 %, profit factor 1,34) es hipotético y
  debe ir rotulado como tal en pantalla.
- No mostrar curvas de equity inventadas como si fueran resultados del curso.
- Si se re-capturan las imágenes, actualizar precios y horas.

*Contenido educativo. No es asesoramiento financiero ni recomendación de inversión.*
