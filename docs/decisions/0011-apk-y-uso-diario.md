# 0011. Lista para el uso diario: APK desde GitHub, lo básico de una app de gym y el lugar

**Fecha:** 2026-11-16. **Estado:** aceptada.

**Contexto.**
- Con la etapa 3 (función) Palestra ya decía qué entrenar, pero no estaba instalada. El dueño del proyecto no tenía la PC a la mano.
- El token de Expo guardado era de un robot de otra organización (`gerardobrs-team`) y el proyecto de EAS es de la cuenta personal: EAS no compilaba.
- Frente a apps como Strong o Hevy faltaban piezas que se esperan de cualquier app de gym: temporizador de descanso, cuándo subir peso, progreso y récords, más ejercicios, ejercicios propios, borrar una sesión y recuperar la contraseña.
- La app seguía viéndose como la plantilla: ícono de Expo y el tema provisional mármol/noche.

**Decisión.**
- **El APK se compila en GitHub Actions** (`.github/workflows/apk.yml`), no en EAS:
  - genera el proyecto nativo con `expo prebuild`, compila con Gradle solo para arm64 y publica `palestra.apk` en el release `apk` (enlace fijo);
  - en `main` corre con cada cambio de la app; en otras ramas, solo si el commit dice `[apk]`; a mano, con «Run workflow»;
  - lee la URL y la publishable key de Supabase de variables de Actions. Sin ellas compila, pero no publica;
  - se firma con la llave de depuración de la plantilla, que es fija: cada versión se instala encima de la anterior. Sirve para uso propio; para una tienda hará falta una llave real (o volver a EAS) y reinstalar una vez. Los datos están en la nube y no se pierden.
  - Es gratis: el repo es privado y tiene 2000 minutos al mes. Una compilación tarda unos 15.
- **`web.output` pasa a `single`:** con `server`, el empaquetado de Android también exportaba un servidor web y fallaba en Node. La app no tiene rutas de API.
- **Lo básico de una app de gym**, con la lógica en `packages/core` y tests:
  - `training.ts`: descanso por ejercicio y doble progresión (subir el peso cuando llegas a lo alto del rango en todas las series). Palestra sugiere; nunca cambia el peso sola.
  - `records.ts`: mejor serie, 1RM estimado (Epley), tendencia y sesiones por semana. Son derivados: se recalculan siempre.
  - `own.ts`: ejercicios propios (`u_*`) con su nombre y las zonas que cargan. **Ahora sí suman a la fatiga**, porque al crearlos se dice qué trabajan (esto cambia lo dicho en la 0010).
  - El catálogo pasa a 99 ejercicios (`CATALOG_VERSION = 3`). Solo los 42 de antes (`common`) entran en la pista del oído, que así sigue siendo la que se midió con tu voz.
  - Borrar una sesión va por el buzón como todo lo demás. En una de voz, el parse queda `rejected` y el audio no se toca.
  - El temporizador avisa con una notificación local (programada en el teléfono, sin servidor). Las preferencias (kilos o libras, descanso) viven en el teléfono.
- **El lugar** (lo que pedía la 0010): un solo modo oscuro con vidrio translúcido sobre una escultura de dominio público, oscurecida y desenfocada de antemano. Ícono y pantalla de inicio propios.

**Consecuencias.**
- No hubo cambios de esquema ni de Edge Function: todo usa tablas y permisos que ya existían (`user_exercises`, borrar por RLS).
- El cerebro de la voz conocerá los 57 ejercicios nuevos cuando se vuelva a desplegar `parse-recording` (`npm run fn:deploy`). El prompt crece unas 57 líneas: medir antes con `eval:text` que no empeora ni gasta de más.
- «Olvidé mi contraseña» necesita que Supabase permita `palestra://**` como dirección de vuelta (Authentication > URL Configuration).
- Cambiar la escultura es cambiar `assets/images/fondo.jpg` y su crédito en `components/Backdrop.tsx` y `docs/ESENCIA.md`.
