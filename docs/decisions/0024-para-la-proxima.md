# 0024. El tapete en Palestra: «Para la próxima» y el momento al guardar la clase

**Fecha:** 2026-11-27. **Estado:** aceptada.

**Contexto.**
- El dueño, sobre cómo quiere usarla: «mañana es jiu jitsu… me meto a Palestra y ahí pongo lo que hice, lo que me hace
  falta mejorar… que sea como esa conexión mental de mañana jiu jitsu, mañana también me meto a Palestra».
- La bitácora (`core/bjjlog.ts`) ya guardaba qué se trabajó, con quién y una nota, pero nada volvía a salir: lo escrito
  se quedaba en Diario.
- Al guardar un entreno de gym sale «Hecho» (decisión 0022); al guardar una clase, nada.

**Decisión.**
- **«Para la próxima»:** una línea más en la bitácora, lo que te falta mejorar. Va en la misma nota
  (`bjj_sessions.note`, «Para la próxima: …»), sin migración, y se vuelve a separar para corregirla.
- **Vuelve a salir** (`matHomework`, `matReminder`):
  - En Hoy, el día antes de tu clase («Mañana en el tapete») y ese día mientras no la anotas («Hoy en el tapete»).
    Cuenta tu próximo jiu jitsu marcado y tus días fijos.
  - Al anotar la clase siguiente, como nota: «La vez pasada: …».
  - Vale la última clase que lo diga, hasta seis semanas. Una clase sin «Para la próxima» no lo borra.
- **El momento al guardar una clase nueva:** «Hecho» con el número de clase, las insignias nuevas, la racha y lo de la
  próxima. `momentFor` acepta gym o jiu jitsu; en el tapete no hay récords.
- Corregir una clase desde Diario vuelve a Diario, sin momento.

**Consecuencias.**
- Lo escrito en el tapete trabaja para ti: es lo primero que ves antes de la clase.
- La nota de jiu jitsu tiene tope de 4000 letras (migración `limites_de_texto`) y la app limita cada campo.
