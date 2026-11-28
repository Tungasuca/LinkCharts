# Dimensionamiento de posición y escenarios

Material de la clase 07. La regla es una sola: **primero se define cuánto se puede perder, después
cuántas unidades comprar**.

## 1. Fórmula

```
unidades   = riesgo_en_dólares ÷ |precio_entrada − precio_stop|
notional   = unidades × precio_entrada
riesgo_%   = riesgo_en_dólares ÷ capital
```

Ejemplo base: capital 10.000 USD, riesgo 1 % = **100 USD**.

| Activo | Entrada | Stop | Distancia | Unidades | Notional |
|---|---|---|---|---|---|
| SOL-USD | 71,07 | 8 % abajo (65,38) | 5,69 | 17,59 | 1.250 USD |
| DOGE-USD | 0,0568 | 20 % abajo (0,04544) | 0,01136 | 8.803 | 500 USD |
| BTC-USD | 60.727,01 | 5 % abajo (57.690,66) | 3.036,35 | 0,033 | 2.000 USD |

El riesgo en dólares es el mismo; el tamaño cambia porque la distancia al stop cambia.

## 2. Por qué el stop se define por volatilidad

Si el ATR diario de SOL ronda el 5,5 %, un stop del 3 % está dentro del ruido normal: cualquier
vela lo saca. Un stop de 1,5 × ATR ≈ 8,25 % deja respirar a la posición.

| Stop | Veces ATR (ATR 5,5 %) | Riesgo de que lo saque el ruido |
|---|---|---|
| 3 % | 0,55× | muy alto |
| 6 % | 1,1× | alto |
| 9 % | 1,6× | razonable |
| 15 % | 2,7× | bajo, pero posición muy chica |

No existe el stop perfecto: existe el stop que sobrevive al ruido y que el bot puede ejecutar.

## 3. Notional según distancia al stop (riesgo 100 USD)

| Stop | Unidades (entrada 71,07) | Notional | Apalancamiento implícito sobre 10.000 |
|---|---|---|---|
| 3 % | 46,9 | 3.333 USD | 0,33× |
| 5 % | 28,1 | 2.000 USD | 0,20× |
| 8 % | 17,6 | 1.250 USD | 0,13× |
| 12 % | 11,7 | 833 USD | 0,08× |
| 20 % | 7,0 | 500 USD | 0,05× |

Cuanto más cerca el stop, más grande la posición y más sensible al ruido. Por eso "stop ajustado"
no significa "menos riesgo": significa más unidades y más slippage.

## 4. Escenario de gap

Con SOL en 71,07, stop en 65,38 y 17,59 unidades:

| Escenario | Precio de salida | Pérdida | % del capital |
|---|---|---|---|
| Stop normal | 65,38 | 100,10 USD | 1,00 % |
| Gap moderado | 63,00 | 142,00 USD | 1,42 % |
| Gap severo | 60,00 | 194,70 USD | 1,95 % |

El gap no se puede evitar; se puede limitar el tamaño para que un gap severo no rompa la cuenta.

## 5. Checklist de riesgo por operación

- [ ] ¿El riesgo en dólares está definido antes de calcular unidades?
- [ ] ¿El stop está fuera del ruido normal (≥ 1,5 × ATR)?
- [ ] ¿El notional permite dormir si el activo hace un gap del 20 %?
- [ ] ¿Hay un límite de exposición total además del límite por operación?
- [ ] ¿El bot rechaza la operación si el stop calculado es demasiado ancho para el capital?
