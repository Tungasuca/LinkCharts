# Planilla del ciclo triangular

Material de la clase 06. Sirve para cambiar los números y ver cuándo el ciclo deja de tener
sentido. Los precios base salen de las capturas del 26/11/2026 00:42.

## 1. Tasas implícitas

| Pata | Cálculo | Resultado |
|---|---|---|
| BTC → ETH | 60.729,75 ÷ 1.696,52 | **35,797 ETH por BTC** |
| ETH → SOL | 1.696,52 ÷ 71,07 | **23,871 SOL por ETH** |
| SOL → BTC | 71,07 ÷ 60.729,75 | **0,0011702 BTC por SOL** |

Producto: `35,797 × 23,871 × 0,0011702 = 1,000`. El ciclo es neutro por construcción: las tres
tasas salen de los mismos precios en USD.

## 2. Dónde aparece la ganancia

La ganancia aparece cuando una pata cotiza distinto de su tasa implícita. Ejemplo didáctico: el
par BTC/ETH cotiza a **36,10** en vez de 35,797 (un desvío de +0,85 %).

```
resultado_bruto = (36,10 / 35,797) = 1,00846  → +0,85 %
costo           = 0,10 % × 3 patas = 0,30 %
slippage        = 0,05 % × 3 patas = 0,15 %
resultado_neto  = 1,00846 × (1 − 0,003) × (1 − 0,0015) ≈ 1,0039 → +0,39 %
```

## 3. Sensibilidad al desvío del par BTC/ETH

| BTC/ETH cotizado | Factor del ciclo | Bruto | Neto (fees + slippage) |
|---|---|---|---|
| 35,80 | 1,0001 | +0,01 % | −0,44 % |
| 35,96 | 1,0046 | +0,46 % | +0,01 % |
| 36,10 | 1,0085 | +0,85 % | +0,39 % |
| 36,50 | 1,0196 | +1,96 % | +1,51 % |
| 37,00 | 1,0336 | +3,36 % | +2,90 % |

Punto de equilibrio: el desvío bruto tiene que superar **0,45 %** (0,30 % de fees + 0,15 % de
slippage). Por debajo de eso, el ciclo pierde.

## 4. Cómo usarla

1. Reemplazá los tres precios en USD por los del momento (misma hora para los tres).
2. Reemplazá la cotización del par cruzado por la que veas en el libro del exchange.
3. Ajustá fees y slippage según tu nivel y el tamaño de la orden.
4. Si el neto es menor a 0,20 %, el ciclo no compensa el riesgo de ejecución.

## 5. Advertencias

- El par cruzado tiene su propio spread: la tasa que ves no es la que conseguís.
- Las tres patas deben ser simultáneas; si el precio se mueve entre una y otra, el cálculo caduca.
- Una pata que no se llena deja una posición abierta: eso ya no es arbitraje, es exposición.
- LinkCharts no muestra pares cruzados ni libros; esta planilla es el material de la clase.
