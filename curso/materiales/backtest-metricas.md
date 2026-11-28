# Backtesting: métricas y checklist

Material de la clase 09. El ejemplo es **hipotético** y sirve para aprender las fórmulas, no como
resultado de una estrategia real.

## 1. Fórmulas

| Métrica | Fórmula | Qué responde |
|---|---|---|
| Win rate | operaciones ganadoras ÷ total | ¿con qué frecuencia acierta? |
| Ganancia media | suma de ganancias ÷ n.º de ganadoras | ¿cuánto gana cuando gana? |
| Pérdida media | suma de pérdidas ÷ n.º de perdedoras | ¿cuánto pierde cuando pierde? |
| Expectativa | (win rate × ganancia media) − (tasa de pérdida × pérdida media) | ¿cuánto espera por operación? |
| Profit factor | ganancia bruta ÷ pérdida bruta | ¿cuánto gana por cada dólar perdido? |
| Drawdown máximo | peor caída desde un máximo de equity | ¿cuánto duele en el peor momento? |
| Sharpe | (retorno − tasa libre de riesgo) ÷ volatilidad | ¿cuánto retorno por unidad de riesgo? |

## 2. Ejemplo con 12 operaciones

| # | Resultado | Equity acumulada |
|---|---|---|
| 1 | −1,5 % | −1,5 % |
| 2 | −1,8 % | −3,3 % |
| 3 | −1,6 % | −4,9 % |
| 4 | −1,9 % | −6,8 % |
| 5 | +3,2 % | −3,6 % |
| 6 | +2,8 % | −0,8 % |
| 7 | −1,7 % | −2,5 % |
| 8 | −1,6 % | −4,1 % |
| 9 | +3,5 % | −0,6 % |
| 10 | +4,0 % | +3,4 % |
| 11 | −1,8 % | +1,6 % |
| 12 | +2,5 % | +4,1 % |

### Cálculos

- Ganadoras: 5 · Perdedoras: 7 · **Win rate = 41,7 %**
- Ganancia bruta: 3,2 + 2,8 + 3,5 + 4,0 + 2,5 = **16,0 %**
- Pérdida bruta: 1,5 + 1,8 + 1,6 + 1,9 + 1,7 + 1,6 + 1,8 = **11,9 %**
- Ganancia media: 16,0 ÷ 5 = **3,2 %** · Pérdida media: 11,9 ÷ 7 = **1,7 %**
- **Expectativa = (0,4167 × 3,2) − (0,5833 × 1,7) = 1,333 − 0,992 = +0,34 % por operación**
- **Profit factor = 16,0 ÷ 11,9 = 1,34**
- **Drawdown máximo = −6,8 %** (de 0 a −6,8 % en las primeras cuatro operaciones)
- Sharpe anualizado ≈ 0,9 (supuesto: 36 operaciones por año)

Lectura: el sistema gana con menos de la mitad de las operaciones porque la ganancia media casi
duplica la pérdida media. Eso es una estrategia de tendencia típica, no una máquina de acertar.

## 3. Qué mirar antes del retorno

1. **Drawdown**: si no podés tolerar la peor caída, el retorno es irrelevante.
2. **Expectativa**: es lo que se multiplica por el número de operaciones.
3. **Profit factor**: por debajo de 1,2, el sistema es frágil.
4. **Cantidad de operaciones**: con 12 operaciones, cualquier métrica es ruido. Se necesitan
   cientos para tener confianza.
5. **Consistencia entre activos**: si funciona solo en un activo, puede ser casualidad.

## 4. Checklist anti-overfitting

- [ ] ¿La estrategia tiene menos de 5 parámetros?
- [ ] ¿Validaste en un período que no usaste para diseñar?
- [ ] ¿Probaste en más de un activo o mercado?
- [ ] ¿El resultado se derrumba si cambiás un parámetro en ±10 %?
- [ ] ¿Incluiste comisiones, spread y slippage?
- [ ] ¿Evitaste usar el cierre de la vela en curso?
- [ ] ¿Hiciste paper trading antes de arriesgar dinero?
- [ ] ¿La cantidad de operaciones es suficiente para las métricas que reportás?

## 5. Errores que inflan un backtest

| Error | Efecto |
|---|---|
| Look-ahead | usa información que no existía en el momento |
| Sesgo de supervivencia | solo prueba activos que siguen existiendo |
| Costos en cero | ignora fees, spread y slippage |
| Sobreajuste | parámetros que describen el pasado y nada más |
| Muestra corta | pocas operaciones, métricas inestables |
| Ignorar el régimen | funciona en tendencia y falla en rango |

## 6. Del backtest al vivo

El backtest responde "¿la idea tiene sentido?". El paper trading responde "¿la implementación
funciona?". Y el vivo, con capital limitado, responde "¿el mercado sigue siendo el mismo?". Son
tres preguntas distintas y ninguna se saltea.
