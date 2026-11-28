# 0017. La bienvenida que arma tu plan, y «Me duele» en Hoy

**Fecha:** 2026-11-26. **Estado:** aceptada. Sustituye el formulario de la [0013](0013-la-hoja-y-como-entrenas.md) y el «Tu gym»
de Tú.

**Contexto.**
- El dueño del proyecto quiere terminar Palestra «muy buena en lo básico y en lo que la define». El flujo que la define:
  llegar al gym, abrir la app, ver qué toca, decir «me duele la espalda» y que la rutina cambie sola; «me duele la rodilla»
  y que entienda que hoy no conviene pierna.
- El formulario de entrada estaba «raro»: preguntaba cosas de forma (hoja o guiado) y no lo que sirve. Pidió que fuera corto
  pero con preguntas objetivas: el descanso, los días que entrena, para qué entrena. Si no ayuda, la gente se va a otra app.
- La app no sabía tus días de gym: con jiu jitsu fijo, cualquier día podía proponer gym. Y con un dolor marcado,
  un día casi vacío (empuje con el hombro lastimado) podía seguir saliendo primero.

**Decisión.**
- **La bienvenida explica la app en una pantalla** («Tu coach de gym, acomodado a tu tapete») y hace **siete preguntas**,
  una por pantalla; cada una cambia algo de verdad:
  1. **Para qué entrenas** (rendir en el tapete, fuerza, músculo, cuidarte): decide el estilo (`styleFor`) y las
     repeticiones de partida (`GOAL_REPS`).
  2. **Tu semana:** cada día es gym, jiu jitsu o descanso (`WeekPlan`). Es la misma pantalla en Tú.
  3. **Cuánto llevas:** tope de técnica de lo que la app propone sola (`fitFor`).
  4. **Dónde entrenas:** solo salen ejercicios con tu equipo, también al cambiar uno.
  5. **Tiempo por sesión** (ahora desde 30 minutos).
  6. **Algo te duele:** se anota como «Duele» y lo que lo carga no entra.
  7. **Kilos o libras.**
  Las de una sola opción avanzan solas al tocarlas. Al final, **«Tu plan»** (`planSummary`): tu semana, qué toca cada día,
  cómo se entrena y qué se aparta, en pocas frases. Hoja o guiado y la cinta quedan en Tú.
- **La semana entra a las reglas** (`recommend`, `gymDays`):
  - si ya hiciste tus días de gym de la semana, descanso;
  - un día que no es de gym va a descanso primero, sin volver suave el gym si de todos modos quieres ir;
  - si te quedó un día pendiente, el gym va primero y lo dice.
- **«Me duele» en Hoy**, junto a «Cómo llegas»: tocas la zona y la recomendación se rehace al momento.
  «Hoy es distinto» (el entrenador) pasa a un enlace debajo. La lógica de anotar un dolor es una sola (`lib/pains.ts`).
- **El dolor pesa de verdad:** si deja menos de la mitad de los ejercicios de un día (rodilla y pierna, hombro y empuje),
  ese día va al final. La razón del dolor va primero («Sin ejercicios que carguen el hombro.»).
- **Lo que ya haces se queda** aunque no quepa en tu experiencia o tu equipo: si lo haces, lo puedes hacer.
- Básico o aislado lo dice el libro (`mechanic`), no cuántas articulaciones carga: al sumar las del libro, una patada de
  glúteo parecía básico y salía a 6 repeticiones.

**Consecuencias.**
- Todo se guarda en el teléfono (`prefs`), como antes; los dolores van por el buzón. No hay migración.
- Quien ya usaba la app conserva su estilo (`style`) hasta que conteste su meta; sin días de gym, cada día se decide solo,
  como antes.
