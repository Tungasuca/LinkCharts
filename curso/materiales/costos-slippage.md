# Costos, latencia y slippage

Material de la clase 04. Todos los porcentajes son **supuestos didácticos**, no tarifas de un
exchange real.

## 1. La suma que define el punto de equilibrio

```
costo_total_% = fee_entrada + fee_salida + spread + slippage + funding
```

| Concepto | Supuesto | En una operación de 10.000 USD |
|---|---|---|
| Fee de entrada (taker) | 0,10 % | 10,00 USD |
| Fee de salida (taker) | 0,10 % | 10,00 USD |
| Spread (mitad al entrar, mitad al salir) | 0,02 % | 2,00 USD |
| Slippage estimado | 0,05 % | 5,00 USD |
| Funding (posición de 8 h) | 0,01 % | 1,00 USD |
| **Total** | **0,28 %** | **28,00 USD** |

Con ese costo, una estrategia necesita capturar **más de 0,28 %** por operación solo para empatar.

## 2. Cuánto pesa cada objetivo

| Movimiento bruto por operación | Costo | Resultado neto |
|---|---|---|
| 0,20 % | 0,28 % | **−0,08 %** |
| 0,40 % | 0,28 % | +0,12 % |
| 0,80 % | 0,28 % | +0,52 % |
| 1,00 % | 0,28 % | +0,72 % |

Moraleja: en escalas de minutos, el objetivo tiene que ser varias veces el costo; si no, el bot
trabaja para el exchange.

## 3. Slippage según tamaño de orden

El slippage no es una constante: depende de la orden frente a la profundidad del libro.

| Orden | Profundidad disponible | Slippage estimado | En USD |
|---|---|---|---|
| 1.000 USD | 500.000 USD | 0,01 % | 0,10 |
| 10.000 USD | 200.000 USD | 0,03 % | 3,00 |
| 100.000 USD | 150.000 USD | 0,15 % | 150,00 |
| 500.000 USD | 150.000 USD | 0,80 % | 4.000,00 |

Regla práctica: si tu orden es más del 5 % de la profundidad visible, el slippage deja de ser un
detalle. El bot tiene que medirlo en cada ejecución, no estimarlo una vez.

## 4. Latencia

```
precio_ejecutado ≈ precio_señal + deriva_por_latencia + slippage_de_profundidad
```

- 300 ms de latencia en un activo que se mueve 0,03 % por minuto → deriva de ~0,0002 %. Poco.
- 2 s de latencia en un activo que se mueve 0,5 % por minuto → deriva de ~0,017 %. Ya pesa.
- En un mercado en crisis, la latencia no solo mueve el precio: puede hacer que la orden llegue a
  un libro vacío.

## 5. Gap: cuando el stop no se ejecuta donde está

Ejemplo con el futuro de oro de la captura (clase 04): el precio venía de 5.132 en marzo y tocó
3.425 el 25 de noviembre. Un stop en 3.800 podía ejecutarse en 3.650 al abrir la sesión siguiente.

| Nivel del stop | Precio de ejecución | Pérdida extra |
|---|---|---|
| 3.800 | 3.650 | −3,95 % |
| 3.800 | 3.500 | −7,89 % |

Eso no es un error del bot: es el mercado. El bot solo puede limitar el tamaño para que un gap no
rompa la cuenta.

## 6. Checklist de costos antes de operar

- [ ] ¿Los fees del backtest son los mismos que vas a pagar en vivo?
- [ ] ¿Medís el slippage real de cada ejecución?
- [ ] ¿El objetivo por operación es al menos 3× el costo total?
- [ ] ¿El tamaño de la orden es menor al 5 % de la profundidad visible?
- [ ] ¿Tenés un límite de slippage aceptable por orden? ¿Qué hace el bot si lo supera?
