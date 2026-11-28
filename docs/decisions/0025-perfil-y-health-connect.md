# 0025. Tu perfil y Health Connect

**Fecha:** 2026-11-28. **Estado:** aceptada.

**Contexto.**
- El dueño, al probar el APK: «que se vea la foto de perfil, tipo Hevy, con un perfil y unas estadísticas». De las
  opciones que se le dieron (tarjeta en Tú, foto en la nube, «Tu año», compartir) quedaron la tarjeta y «Tu año».
- Después eligió Health Connect: «ahí está el motor real del fitness; nosotros somos el intermediario y el cerebro».
- ESENCIA: nada de compararte con otras personas ni de pedir datos que no se usan.

**Decisión.**
- **Tu tarjeta en Tú** (`components/Profile.tsx`): foto, nombre, cinta, desde cuándo y cuatro números (entrenos,
  clases, mejor racha, kilos movidos). Tocar los números abre **«Tu año»** (`app/tu-ano.tsx`): mes por mes, tu
  ejercicio favorito y tus récords del año. Los números salen del historial (`core/stats.ts`), como las insignias.
- **La foto y el nombre se quedan en el teléfono** (`lib/avatar.ts`, prefs): sin tabla ni almacenamiento nuevos, y
  sin nada que otros vean. Borrar la cuenta borra también la foto. El selector de fotos de Android no pide permiso de
  archivos; la cámara queda bloqueada.
- **Health Connect, solo lectura** (`lib/health.ts`): sueño de anoche y pulso en reposo. `core/body-signals.ts`
  decide: menos de 6 h de sueño o el pulso 7 arriba de tu normal (mediana de 5+ días), día suave; 8 h o más con el
  pulso normal, con energía. Llena «Cómo llegas» solo si tú no lo dijiste, y Hoy dice por qué («Según Health
  Connect»). Se activa en Tú > Tu sueño y tu pulso. **No sale del teléfono.**
- minSdk 26 (lo pide Health Connect).

**Consecuencias.**
- Para Google Play: declarar el acceso a Health Connect en Play Console (aprobación de hasta 7 días y otros 5 a 7
  hábiles para que se active) y actualizar la política de privacidad y Data safety: datos de salud leídos en el
  teléfono, sin compartir ni subir.
- Lo siguiente con Health Connect: escribir tus entrenos de Palestra allá (permiso de escritura aparte).
- Health Connect no se puede probar en el emulador (no tiene datos): la regla tiene pruebas; la lectura se prueba en
  el teléfono.
