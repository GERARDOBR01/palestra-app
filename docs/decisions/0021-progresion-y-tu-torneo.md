# 0021. Una progresión más lista y el gym que sabe de tu torneo

**Fecha:** 2026-11-27. **Estado:** aceptada. Falta aplicar la migración `tu_proximo_torneo` en la nube.

**Contexto.**
- El dueño pidió refinar lo básico del gym: «progresión inteligente» y «que el gym sepa más de tu tapete: torneos y
  semanas de campamento, descarga antes de competir, más fuerza lejos del torneo».
- Palestra ya hacía doble progresión (sube al llegar al tope del rango), semanas de descarga tras varias fuertes y
  puesta a punto si tu próximo jiu jitsu era una competencia. Pero:
  - subía 2.5 kg en todo: poco para una sentadilla, mucho para una mancuerna de hombro;
  - si te estancabas, no decía nada;
  - un torneo en 5 semanas no cabía en «tu próximo jiu jitsu», que es la clase que sigue: no había campamento ni
    recuperación.
- La investigación está en [`docs/research/fuerza-para-competir.md`](../research/fuerza-para-competir.md).

**Decisión.**
- **Cuánto subir por ejercicio** (`weightStep`): pierna con barra o máquina 5 kg (10 lb), mancuerna 2 kg (5 lb), lo
  demás 2.5 kg (5 lb).
- **Estancado** (`stallFor`): las últimas tres veces con el mismo peso y sin una rep más que la primera de ellas →
  «Tres veces igual con 80 kg: baja a 72.5 kg y vuelve a subir desde ahí». Baja 10% redondeado al paso, y al menos un
  paso. El botón dice «Bajar» (`progressionVerb`). Solo en días normales y si no duele lo que carga.
- **Tu próximo torneo** (Tú > Tu plan, una fecha de las de fin de semana que vienen, o «Ninguno»). Va en
  `profiles.tournament_on` y sube por el buzón (`tournament`). `camp.ts` da la fase y Hoy la usa:
  construir (+6 semanas, sin cambios), campamento (suave), puesta a punto (suave, 14 a 3 días), torneo (descanso los
  2 días antes y el día) y recuperar (suave la semana después).

**Consecuencias.**
- Sin la columna en la nube, leer el perfil falla y Hoy no se actualiza: **la migración va antes del merge**.
- La puesta a punto todavía quita una serie, no la mitad: queda pendiente en la investigación.
