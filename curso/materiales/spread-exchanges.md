# Spread neto entre exchanges

Material de la clase 05. Los precios del venue B son **supuestos didácticos**: LinkCharts muestra
un precio por activo, no dos exchanges al mismo tiempo. La tabla sirve para aprender a calcular,
no para operar.

## 1. El cálculo

```
spread_bruto_% = (precio_B − precio_A) / precio_A × 100
costo_%        = fee_compra + fee_venta + retiro + slippage
spread_neto_%  = spread_bruto_% − costo_%
```

Con BTC a **60.727,01** (captura del 26/11/2026 00:42) y un venue B a 60.897:

```
spread_bruto = (60.897 − 60.727,01) / 60.727,01 × 100 = 0,280 %
fee_compra   = 0,10 %
fee_venta    = 0,10 %
retiro       = 0,0005 BTC ≈ 0,05 %
slippage     = 0,10 %
costo_total  = 0,35 %
spread_neto  = 0,280 % − 0,35 % = −0,07 %   → operación perdedora
```

Sin slippage (libro profundo), el neto sería **+0,03 %**: 18 USD por BTC. Ese es el margen real
del arbitraje entre venues grandes.

## 2. Tabla de escenarios (sobre 10.000 USD de notional)

| Spread bruto | Costo total | Neto % | Neto USD |
|---|---|---|---|
| 0,10 % | 0,35 % | −0,25 % | −25,00 |
| 0,28 % | 0,35 % | −0,07 % | −7,00 |
| 0,60 % | 0,35 % | +0,25 % | +25,00 |
| 1,20 % | 0,35 % | +0,85 % | +85,00 |

El spread tiene que superar el costo **y** el riesgo de que el precio se mueva mientras ejecutás.

## 3. Con transferencia vs. con inventario prefondeado

| Estrategia | Capital necesario | Tiempo de exposición | Riesgo principal |
|---|---|---|---|
| Comprar en A, retirar y vender en B | 1× el tamaño | 20–60 min | el precio se mueve durante la transferencia |
| Prefondeado: comprar en A y vender en B a la vez | 2× el tamaño (inventario en ambos) | segundos | rebalanceo posterior y contraparte |

El arbitraje profesional casi siempre es prefondeado. El capital extra es el precio de eliminar el
riesgo de precio.

## 4. Riesgos que no están en la tabla

| Riesgo | Qué puede pasar | Mitigación |
|---|---|---|
| Ejecución parcial | queda una pata abierta | órdenes IOC/FOK, límite de exposición |
| Contraparte | el venue bloquea retiros o quiebra | límites por venue, retiros periódicos |
| Operativo | API caída, mantenimiento, límites | monitoreo, alertas, plan B |
| Regulatorio/fiscal | restricciones, impuestos, KYC | asesoramiento local, registro de operaciones |
| Liquidez | el libro se vacía justo cuando operás | tamaño máximo por orden, medir slippage |

## 5. Checklist

- [ ] ¿El spread supera fees + retiro + slippage?
- [ ] ¿Tenés inventario en los dos venues o asumís el tiempo de transferencia?
- [ ] ¿Medís el slippage real de cada pata?
- [ ] ¿Hay un límite de exposición por exchange?
- [ ] ¿Registrás cada operación para impuestos y auditoría?
