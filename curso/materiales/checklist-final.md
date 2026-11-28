# Checklist final antes de poner un bot en vivo

Material de la clase 10. Imprimible. Si una casilla queda vacía, el bot **no sale**.

## 1. Capital y límites

- [ ] Capital máximo asignado al bot, definido por escrito.
- [ ] Pérdida máxima diaria y semanal (ej.: 2 % y 5 % del capital).
- [ ] Pérdida máxima total que apaga el bot para siempre (ej.: 15 %).
- [ ] Exposición máxima por activo y por exchange.
- [ ] Tamaño máximo de orden y de posición.
- [ ] ¿Quién decide subir los límites? ¿Con qué criterio y cada cuánto?

## 2. Código y ejecución

- [ ] La señal no usa información del futuro (look-ahead).
- [ ] Idempotencia: el mismo `clientOrderId` no duplica órdenes.
- [ ] Reintentos con consulta previa, no a ciegas.
- [ ] Manejo de estados parciales y cancelaciones.
- [ ] Límite de slippage aceptable por orden.
- [ ] El bot arranca desde cero sin estado inconsistente (reconciliación al iniciar).
- [ ] Log de cada orden y de cada transición de estado, con hora y motivo.

## 3. Exchange y claves

- [ ] Claves de API con permiso de operar, **sin** permiso de retiro.
- [ ] IP whitelist activada si el venue la ofrece.
- [ ] Claves en variables de entorno, nunca en el repositorio.
- [ ] Límites de tasa (rate limits) respetados.
- [ ] Fondeo y retiros probados con montos chicos.
- [ ] Plan si el exchange bloquea retiros (¿cuánto capital está expuesto?).

## 4. Monitoreo y apagado

- [ ] Latido (heartbeat) cada minuto; alerta si falta.
- [ ] Alerta si el bot deja de operar cuando debería.
- [ ] Alerta de drawdown y de exposición.
- [ ] **Kill switch probado**: cancela todo, cierra posiciones y detiene el proceso.
- [ ] Procedimiento de apagado escrito y a mano (sin depender del bot).
- [ ] Dashboard con: equity, posiciones, últimas órdenes y errores.

## 5. Validación

- [ ] Backtest con costos, sin look-ahead y con muestra suficiente.
- [ ] Validación fuera de muestra.
- [ ] Paper trading de al menos dos semanas.
- [ ] Prueba en vivo con el capital mínimo del exchange.
- [ ] Revisión semanal de desvío entre backtest, paper y vivo.

## 6. Ética, legal y comunicación

- [ ] El material dice claramente "contenido educativo, no asesoramiento financiero".
- [ ] No se prometen retornos ni se muestran resultados como si fueran esperados.
- [ ] Se explican los riesgos (pérdida total, contraparte, regulación).
- [ ] Se respeta la normativa local sobre inversiones y publicidad.
- [ ] Si se enseña, se muestran los errores y los costos, no solo los aciertos.

## 7. Primer mes en vivo

| Semana | Capital | Qué se revisa |
|---|---|---|
| 1 | mínimo del exchange | ejecución, slippage, logs, alertas |
| 2 | 25 % del objetivo | desvío vs. paper trading |
| 3 | 50 % | drawdown y comportamiento en régimen distinto |
| 4 | 100 % del plan | revisión completa y decisión de continuar |

## 8. Frase para el final del video

"Un bot no elimina el riesgo: lo hace medible. Si no podés explicar cuánto podés perder en el peor
escenario, todavía no estás listo para ponerlo en vivo."
