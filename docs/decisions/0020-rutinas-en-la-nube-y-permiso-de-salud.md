# 0020. Tus rutinas en la nube y el permiso para tus datos de salud

**Fecha:** 2026-11-27. **Estado:** aceptada. Falta aplicar la migración en la nube (`npm run db:push` o **Nube**).

**Contexto.**
- Antes de repartir la app fuera de Play hay que firmarla con una llave propia, y cambiar de llave obliga a desinstalar.
  Tus rutinas vivían solo en el teléfono (decisión 0018): al reinstalar o cambiar de teléfono se perdían.
- Palestra guarda lo que te duele, cómo llegas y tus entrenos. Son datos de salud, y la ley de datos personales de
  México pide **consentimiento expreso** para los datos sensibles. La app no lo pedía.
- Al revisar cómo lo resuelve Hevy (el registro de gym mejor calificado, también hecho con Expo; ver
  [`docs/research/referencia-hevy.md`](../research/referencia-hevy.md)), su entrenador pide ese permiso con una casilla
  antes de usar lesiones y medidas.

**Decisión.**
- **Tus rutinas en la nube:** tabla `user_routines`, una fila por persona con la lista entera (`templates` en jsonb) y
  `updated_at`. RLS: cada quien lee y cambia la suya. Al borrar la cuenta se va en cascada.
  - El teléfono manda: cada cambio se guarda ahí al momento y el buzón sube la lista entera (una sola llave, así solo
    sube la última). Al abrir la app se lee la de la nube y gana la más reciente (`syncRoutines` en `core`, con tests).
  - Un teléfono con rutinas de antes de la nube no tiene fecha: se juntan las dos listas sin repetir, para no perder ninguna.
  - Sin señal o sin la tabla no pasa nada: se intenta la próxima vez que abras la app.
- **El permiso para tus datos de salud:** una casilla obligatoria al crear la cuenta, con el enlace a «Qué se guarda». A
  quien ya tenía cuenta se le pide una vez al entrar (`permiso.tsx`), y puede salir si no acepta. Se guarda en la cuenta
  (`user_metadata.health_consent_at` y `health_consent_version`): no hace falta tabla nueva. Si el texto cambia de
  fondo, sube `CONSENT_VERSION` en `lib/consent.ts`.

**Consecuencias.**
- La política de privacidad dice que tus rutinas también se guardan en la nube y que se pide tu permiso.
- La cuenta del revisor de Play verá «Antes de seguir» la primera vez: sus instrucciones lo dicen.
- Las preferencias, los ejercicios que no quieres y las notas de cada ejercicio siguen solo en el teléfono.
