# 0028. El nombre es Rolar

**Fecha:** 2026-11-28. **Estado:** aceptada. Reemplaza el nombre de las decisiones [0026](0026-el-nombre-pankra.md) y
[0027](0027-todo-se-llama-pankra.md); el «cómo» del cambio es el mismo de la 0027.

**Contexto.**
- Pankra no le terminó de gustar al dueño: suena a palabra inventada y hay que explicarla. Pidió algo que no suene raro
  al decirlo.
- Se buscaron nombres del tapete y del gym, y se revisó cada uno en el IMPI (MARCia, clases 9 y 41), en las tiendas de
  apps y en Instagram. Se cayeron Templa, Ocelo, Recio y Agon (ya registradas), Jala, Rolla y Kumi (ya hay apps con
  ese nombre), Fierro (`@fierro.app` es otra app de gym) y Guardia (muy concurrida en el IMPI).
- Quedaron limpias Tapete y Rolar. El dueño eligió **Rolar**.

**Decisión.**
- La marca es **Rolar**: así se le dice en el tapete al sparring, probar lo que entrenas contra alguien que no se deja.
  Es el momento de la verdad del jiu jitsu, y la app existe para llegar bien ahí. Se dice igual que se escribe y quien
  entrena lo entiende a la primera.
- Todo se llama Rolar, igual que en la 0027:
  - el paquete `com.gerardobr01.rolar`, el esquema `rolar://` y el `slug` `rolar`;
  - los repos `GERARDOBR01/rolar-app` (el código) y `GERARDOBR01/rolar` (la página, con las legales en
    `https://gerardobr01.github.io/rolar/legal/`);
  - los paquetes `@rolar/*`, la base `rolar.db` y el bundle `_shared/rolar.js`;
  - el APK `rolar.apk` («Rolar para Android») y los secretos `ROLAR_UPLOAD_*`;
  - en Instagram, `@rolar.app`.
- El nombre `GERARDOBR01/pankra` lo toma un repo nuevo que solo redirige a la página de Rolar, sin perder lo que va
  después de `#`. Así siguen sirviendo los enlaces de los correos ya mandados. `palestra-legal` redirige directo a
  Rolar, sin pasar por Pankra.
- La nota de la pantalla de entrar explica qué es rolar.

**Lo que no cambia.**
- Lo mismo que en la 0027: el prompt del parser de voz, el `project_id` local de Supabase, el Lab (`palestra-lab`), el
  respaldo privado `GERARDOBR01/Palestra`, el alias `palestra-upload` dentro de la llave y el correo
  palestra.dev@gmail.com.
- La historia de `docs/decisions` y `docs/research`.

**Riesgos.**
- Es una palabra común. Como marca se registra mejor mixta (la palabra con el logo) que solo la palabra.
- En México, «rolar» también es pasar algo de mano en mano o dar una vuelta. Junto a «jiu jitsu y gym» no se confunde.

**Consecuencias.**
- El paquete cambia otra vez: la app nueva no se instala encima de Pankra. Se quita Pankra, se instala `rolar.apk` y
  se vuelve a entrar. Lo de la nube sigue, y desde el #3 también cómo entrenas, así que la bienvenida ya no sale.
- En Supabase (a mano): Site URL a `https://gerardobr01.github.io/rolar/legal/confirmada.html`; en Redirect URLs,
  `rolar://**` y `https://gerardobr01.github.io/rolar/**`; el remitente y las plantillas de correo, a Rolar.
- Los secretos de la llave de Play se suben a `rolar-app` con `Documents\Palestra-Play\subir-secretos.sh`.
