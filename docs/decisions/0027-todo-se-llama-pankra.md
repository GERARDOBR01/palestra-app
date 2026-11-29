# 0027. Todo se llama Pankra

**Fecha:** 2026-11-28. **Estado:** aceptada. Corrige la lista de «No cambian» de la [decisión 0026](0026-el-nombre-pankra.md).

**Contexto.**
- La 0026 cambió solo lo que ve la persona y dejó con el nombre viejo el paquete, el esquema, el `slug` y los repos,
  para no romper la instalación encima.
- El dueño pidió cambiarlo todo «para evitar luego problemas». La app no está en Google Play y solo él la tiene
  instalada: es el momento más barato. Ya publicada, el paquete no se puede cambiar nunca y sale en el enlace de la
  tienda (`play.google.com/store/apps/details?id=…`).

**Decisión.**
- Paquete `com.gerardobr01.pankra`, esquema `pankra://` y `slug` `pankra`. Se quitó el `projectId` de EAS, que era del
  proyecto `palestra`; si algún día se usa EAS, `eas init` crea el de Pankra.
- Repo `GERARDOBR01/pankra-app` (GitHub redirige el nombre viejo). Las páginas legales se mudan a la página de la
  marca: `https://gerardobr01.github.io/pankra/legal/`. `palestra-legal` queda solo para redirigir los enlaces viejos.
- Los paquetes del monorepo pasan a `@pankra/*`, la base local a `pankra.db` y el bundle de las funciones a
  `_shared/pankra.js`. El APK se llama `pankra.apk` y el borrador, «Pankra para Android».
- Los secretos de la llave de Google Play pasan a `PANKRA_UPLOAD_*`. El alias dentro de la llave sigue siendo
  `palestra-upload`: es parte del archivo de la llave y no se ve fuera.
- La nota de la pantalla de entrar explica el pancracio, no la palestra.

**Lo que no cambia.**
- El prompt del parser de voz («…de Palestra»): cambiarlo obliga a medirlo en el Lab, y la persona no lo ve.
- El `project_id` local de Supabase, el Lab (`palestra-lab`) y el respaldo privado `GERARDOBR01/Palestra`.
- El correo palestra.dev@gmail.com, hasta que haya uno de Pankra.
- La historia de `docs/decisions` y `docs/research`: dice Palestra porque así se llamaba.

**Consecuencias.**
- En el teléfono, la app nueva no se instala encima de la de Palestra: se quita la vieja y se vuelve a entrar. Lo que
  está en la nube sigue ahí; se pierden la foto, el nombre del perfil y las preferencias guardadas en el teléfono.
- En Supabase > Authentication > URL Configuration: Site URL a la página nueva de «confirmada» y, en Redirect URLs,
  `pankra://**` y `https://gerardobr01.github.io/pankra/**`. Mientras, el correo de confirmar cae en la página vieja,
  que redirige, y el de «Olvidé mi contraseña» cae en la página de «confirmada», que lo pasa a la app.
- Las plantillas de correo y el nombre del remitente en Supabase dicen Palestra hasta cambiarlos a mano.
- Los secretos de la llave se suben otra vez, ahora a `pankra-app`, con `Documents\Palestra-Play\subir-secretos.sh`.
