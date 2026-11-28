# Señal — pseudocódigo y parámetros

Material de la clase 02. La señal tiene tres partes: **contexto**, **gatillo** y **salida**. El
contexto manda: si el filtro lento no se cumple, el gatillo no habilita la operación.

## Parámetros (se definen antes del backtest y no se tocan después)

| Parámetro | Valor de ejemplo | Qué controla |
|---|---|---|
| `SMA_LENTA` | 50 velas diarias | filtro de tendencia de fondo |
| `SMA_RAPIDA` | 50 velas de 15m | gatillo de corto plazo |
| `PENDIENTE_MIN` | 0,02 % por vela | evita medias planas |
| `BUFFER` | 0,10 % | confirma el cruce, evita el ruido del borde |
| `RIESGO_POR_OP` | 1 % del capital | tamaño de posición |
| `STOP_ATR` | 1,5 × ATR(14) | distancia del stop |

## Pseudocódigo

```python
def señal(velas_d, velas_15m, posicion_actual):
    # 1) contexto: tendencia de fondo en diario
    sma_d = sma(velas_d.close, 50)
    precio_d = velas_d[-1].close
    tendencia_ok = precio_d > sma_d * (1 + BUFFER) and pendiente(sma_d) > PENDIENTE_MIN

    # 2) gatillo: cruce confirmado en 15m
    sma_15 = sma(velas_15m.close[-50:], 50)
    sma_15_prev = sma(velas_15m.close[-51:-1], 50)
    precio_15 = velas_15m[-1].close
    cruce_ok = velas_15m[-2].close <= sma_15_prev and precio_15 > sma_15 * (1 + BUFFER)

    # 3) decisión
    if posicion_actual == 0 and tendencia_ok and cruce_ok:
        return "comprar"
    if posicion_actual > 0 and (precio_15 < sma_15 or stop_tocado()):
        return "vender"
    return "esperar"
```

## Lectura con la captura de la clase 02

- S&P 500 diario: **7.182,78** contra una SMA 50 de **7.602**.
- El precio está 5,5 % debajo de la media y la pendiente es negativa.
- `tendencia_ok` es **falso**: la señal devuelve "esperar", aunque el gráfico de 15m esté por
  encima de su media (7.140).

Eso es exactamente lo que se busca: el gatillo no puede anular al contexto.

## Errores frecuentes

1. Usar el cierre de la vela en curso para calcular la señal (look-ahead).
2. Comparar una SMA diaria con un precio de 15m (escalas mezcladas).
3. Definir el stop como un porcentaje fijo sin mirar la volatilidad (clase 07).
4. Cambiar `BUFFER` después de ver el backtest (overfitting, clase 09).
