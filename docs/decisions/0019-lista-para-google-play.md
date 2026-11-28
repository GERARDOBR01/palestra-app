# 0019. Lista para Google Play: borrar tu cuenta, la llave de subida y solo los permisos que se usan

**Fecha:** 2026-11-27. **Estado:** aceptada (lo técnico); falta lo de la cuenta de Play Console y dónde vive la página de privacidad.

**Contexto.**
- El dueño del proyecto quiere publicar Palestra en Google Play: «le veo potencial».
- Lo que Play pide hoy (revisado el 27-nov-2026 en la ayuda de Play Console):
  - **Borrar la cuenta** desde la app y desde una página web, declarado en Data safety (respuesta 13327111).
  - **Apuntar a Android 16 (API 36)** las apps nuevas desde el 31-ago-2026 (respuesta 11926878). Expo 58 ya apunta a 36.
  - Un **AAB firmado con una llave de subida** (Play App Signing firma lo que llega a los teléfonos).
  - Las **cuentas personales creadas después del 13-nov-2023** necesitan una prueba cerrada con **12 testers durante
    14 días seguidos** antes de pedir producción (respuesta 14151465). Las de organización no.
- Hasta ahora el APK se firmaba con la llave de depuración de la plantilla y el manifiesto traía permisos que la app no usa.

**Decisión.**
- **Borrar tu cuenta** (Tú > Cuenta): la función `delete-account` borra tus audios y luego tu usuario; todas las tablas
  cuelgan de `auth.users` con `on delete cascade`, así que se va todo. Solo borra la cuenta del token y pide confirmar.
  La app olvida lo tuyo en el teléfono y cierra la sesión. Lógica en `packages/parser/src/account.ts`, con tests.
  **Nube** la despliega como al entrenador.
- **La llave de subida** vive fuera del repo (`Documents\Palestra-Play`, como la de Guardadito) y llega a GitHub como
  secretos. `plugins/with-upload-key.js` firma el `release` con ella solo si la compilación la trae; sin ella, todo
  sigue como antes. El flujo **«Paquete para Google Play»** (`play.yml`) arma el AAB con `versionCode` = 1000 + corrida.
- **Solo los permisos que se usan:** sin reproducción en segundo plano (`expo-audio`), y bloqueados dibujar sobre otras
  apps y leer o escribir el almacenamiento. Quedan internet, micrófono, ajustes de audio y vibración (más los que agreguen
  las notificaciones al compilar).
- **La política de privacidad y la página para borrar la cuenta sin la app** están en `web/legal/`, para publicarse en
  GitHub Pages desde un repo público aparte (`palestra-legal`). La de borrar entra con tu correo y contraseña y llama a la
  misma función que la app. Tú > Cuenta > Privacidad enlaza a la política.
- **Sin Gemini:** el plan gratis puede usar lo que se le manda, y aquí van voz y dolores. Las funciones solo lo usan con
  `GEMINI_PAID=true` (un plan de pago). La IA queda en Cloudflare Workers AI.
- **Crear cuenta para cualquiera:** el correo gratis de Supabase solo llega a los miembros del proyecto (desde
  sep-2024) y manda 2 por hora: con la confirmación de correo activa, nadie más podría entrar. Hace falta un **SMTP
  propio** gratis (Authentication > Emails > SMTP Settings). Mientras, la app ya dice los errores en español
  (`authErrorText` en `packages/core/src/auth-text.ts`) y ofrece «Mandar el correo otra vez». El enlace de confirmar
  lleva a `web/legal/confirmada.html` («Tu cuenta quedó confirmada»), que borra la sesión de la barra.
- **La llave de subida** se generó con OpenSSL (no hay Java en la PC): RSA 4096, 30 años, PKCS12 (`upload-key.p12`), en
  `Documents\Palestra-Play` con su `LEEME`. `subir-secretos.sh` la pasa a GitHub por entrada estándar.

**Pendiente (decide el dueño).**
- La cuenta de Play Console (la de Guardadito): si es personal y nueva, la prueba cerrada de 12 testers por 14 días.
- ~~El correo de contacto y el repo público `palestra-legal`~~: hecho el 27-nov. Contacto `palestra.dev@gmail.com`;
  páginas en https://gerardobr01.github.io/palestra-legal/ (copia de `web/legal/`: al cambiar una, cambiar la otra).
- El SMTP propio en Supabase (Gmail `palestra.dev@gmail.com` con contraseña de aplicación), y en Authentication > URL Configuration: Site URL
  `https://gerardobr01.github.io/palestra-legal/confirmada.html`, y como direcciones de vuelta `palestra://**` y
  `https://gerardobr01.github.io/palestra-legal/**`.
- ~~Correr `subir-secretos.sh`~~: hecho el 27-nov, los cuatro secretos están en GitHub.

**Consecuencias.**
- El APK de pruebas (llave de depuración) no se instala encima del de Play: hay que desinstalarlo antes.
- Las versiones de Play empiezan en 1001.
