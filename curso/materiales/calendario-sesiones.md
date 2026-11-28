# Calendario de sesiones

Material de la clase 08. El calendario no es un detalle: cambia el backtest, la liquidez y el
significado de una vela diaria.

## 1. Sesiones por mercado

| Mercado | Horario (hora local del mercado) | Equivalente en Buenos Aires (aprox.) | ¿Cierra? |
|---|---|---|---|
| Cripto (spot y perpetuos) | 24 h × 7 días, referencia UTC | 24 h | no |
| Acciones EE.UU. (NYSE/Nasdaq) | 09:30–16:00 ET | 11:30–18:00 | sí, + subastas |
| Pre-market / after-hours EE.UU. | 04:00–09:30 y 16:00–20:00 ET | 06:00–11:30 y 18:00–22:00 | liquidez reducida |
| Acciones Europa (Xetra) | 09:00–17:30 CET | 05:00–13:30 | sí |
| Acciones Reino Unido (LSE) | 08:00–16:30 GMT | 05:00–13:30 | sí |
| Acciones India (NSE/BSE) | 09:15–15:30 IST | 00:45–07:00 | sí |
| Futuros CME | 18:00–17:00 ET del día siguiente, pausa 17:00–18:00 | casi 24 h | pausa diaria |
| Forex | domingo 17:00 ET a viernes 17:00 ET | 24 h de lunes a viernes | fin de semana |

Las conversiones a Buenos Aires son aproximadas y cambian con el horario de verano.

## 2. Horario de verano

| Zona | Invierno | Verano | Cambia |
|---|---|---|---|
| Nueva York (ET) | UTC−5 | UTC−4 | marzo y noviembre |
| Europa central (CET) | UTC+1 | UTC+2 | marzo y octubre |
| India (IST) | UTC+5:30 | UTC+5:30 | no cambia |
| Buenos Aires (ART) | UTC−3 | UTC−3 | no cambia |

Si el bot no maneja el cambio de horario, la sesión de Nueva York se le corre una hora dos veces
por año. En un backtest de varios años, eso son muchas velas mal alineadas.

## 3. Qué mirar en las capturas

- **BTC-USD 1d**, 26/11/2026 00:42 ART = 03:42 UTC: la vela del día sigue abierta; hay actividad
  de madrugada.
- **AAPL 1d**, 26/11/2026 00:43 ART = 22:43 ET del 25/11: el mercado cerró a las 16:00 ET; el
  precio es el último cierre y no cambia hasta la sesión siguiente.
- **^NSEI 1d**, 26/11/2026 00:42 ART = 09:12 IST: la bolsa india abre a las 09:15 IST; la captura
  es del pre-apertura.

## 4. Implicancias para el bot

1. **Calendario explícito**: feriados, medias sesiones y cambios de horario.
2. **No operar con el mercado cerrado**: una orden límite puede quedar viva hasta la apertura y
   ejecutarse con un gap.
3. **Velas alineadas a la sesión**: la vela diaria de una acción se cierra a las 16:00; la de
   cripto, a las 00:00 UTC.
4. **Liquidez por franja**: en cripto, la profundidad de madrugada es menor; el slippage sube.
5. **Funding**: en perpetuos se paga cada 8 horas (00:00, 08:00 y 16:00 UTC en la mayoría de los
   venues).

## 5. Checklist de calendario

- [ ] ¿El bot conoce los feriados del mercado donde opera?
- [ ] ¿Sabe si el mercado está abierto antes de mandar una orden?
- [ ] ¿Maneja el cambio de horario de verano?
- [ ] ¿El backtest usa velas de sesión y no velas continuas mezcladas?
- [ ] ¿El stop contempla el riesgo de gap de apertura?
