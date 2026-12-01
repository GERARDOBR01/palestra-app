# 0029. Lugares impresos y monitos en pixel art

**Fecha:** 2026-12-01. **Estado:** aceptada. Reemplaza a las personas de la decisión 0023 (los sellos siguen con sus
pictogramas).

**Contexto.**
- Los pictogramas de la 0023 se veían «raritos»: la banca no se entendía y la sentadilla se encorvaba. Se probaron, en
  bocetos (`tools/monito/bocetos/`, `docs/diseno/`), un esqueleto fijo, un cuerpo con siluetas suaves, tres sabores de
  caricatura y cinco estilos para Hoy. La investigación está en [`docs/research/dibujos.md`](../research/dibujos.md).
- Al dueño le gustaron el **paisaje** (como Alto's Odyssey), el **póster** («tiene vibras a Rolar») y no le disgustaba lo
  de antes. De la mezcla salió el «paisaje impreso»; los monitos, en pixel art, «tipo 80, 90».
- Pidió que los días de jiu jitsu tuvieran sus lugares (Japón, Brasil, Estados Unidos) y los de gym los suyos (la playa,
  Miami), con un personaje de kimono y otro listo para el gym, y que el de kimono llevara su cinta.

**Decisión.**
- **Lugares** (`tools/escenas/lugares.mjs` → `apps/mobile/assets/escenas/*.webp`): escenas impresas a dos tintas sobre
  papel, con trama de puntos y grano. La morada es de Rolar y va en todas; la segunda cambia con el lugar.
  - Jiu jitsu: Japón, Brasil y California. Gym: playa (un gym al aire libre, homenaje sin marca), Miami y una azotea.
    Descanso: lago y hamaca.
  - Cuál sale lo decide `nextScene` (`packages/core/src/scene.ts`) con lo que recuerda el teléfono
    (`apps/mobile/src/lib/scenes.ts`): cada día que sale un tipo de lugar, el siguiente de ese tipo, en vuelta. Así dos días
    de gym seguidos nunca repiten, aunque en medio haya jiu jitsu o descanso. Contar por días del calendario (la primera
    versión) repetía el lugar de viernes a lunes; lo encontró el recorrido del emulador. Es el mismo todo el día y en cada
    pantalla.
  - Son imágenes (WebP, de 115 a 183 KB) y no SVG en vivo: la trama y el grano costarían mucho en Android.
- **Monitos en pixel art** (`tools/monito/sprites.mjs` → `apps/mobile/src/figures/sprites.ts`): uno por tipo de día, de
  frente, con proporciones de juego de peleas. Empuje: press con mancuernas; jalón: colgado de la barra; pierna:
  sentadilla; descanso: toalla y botella; jiu jitsu: kimono en guardia **con tu cinta**.
  - Son datos: cuadrículas de letras (material y tono). Los colores, en `theme.ts` (`spritePalette`); la cinta se pinta
    con la tuya. Cada pixel del dibujo mide pixeles enteros del teléfono, para que se vea nítido.
  - Se dibujan con formas sobre la cuadrícula (`tools/monito/pixel.mjs`): luz de arriba a la izquierda, una sombra, un
    brillo y contorno de un pixel. Reducir el cuerpo vectorial a pixeles salía manchado; se descartó.
- **Hoy, en Lugares:** la escena a todo lo ancho, con la fecha y el «Hoy» en tinta encima; deslizar cambia el monito por
  el de la otra opción y la escena se queda. El título, en letra de póster (Inter Black, mayúsculas) con el color del
  tapete; su tamaño depende del largo para no cortarse. La hora y la batería van oscuras sobre el papel.
- **Tres estilos** en Tú > Cómo se ve (`prefs.look`): **Lugares** (por defecto), **Atardecer** (el monito en un disco con
  el sol impreso) y **Emblema** (en el disco con el color del tapete). La preferencia se llamaba `art`; con el nombre
  nuevo, todos empiezan en Lugares.
- **La app es de papel** en modo claro: los grises de iOS pasan a cálidos (`theme.ts`). En oscuro no cambia, y las escenas
  se ven igual en los dos modos.
- **El color** sigue siendo la cercanía al tapete en el botón, los sellos y ahora el título de Hoy. La segunda tinta de
  cada escena es del lugar y vive solo en la imagen.

**Cómo se prueba.**
- Vitest: la regla de los lugares (`scene.test.ts`, también con lunes-miércoles-viernes) y que cada monito se pueda pintar con cualquier cinta
  (`sprites.test.ts`).
- Una Supabase de mentira (`apps/mobile/dobles/`, solo con `ROLAR_DOBLES=1`) para ver la app sin datos reales: en el
  navegador (que vuelve a funcionar) y en el **recorrido del emulador** (`tools/prueba/recorrido.sh`, workflow
  «Recorrido»): cambia la fecha del teléfono para pasar por días de jiu jitsu, gym y descanso, hace un entreno de punta a
  punta, cambia de estilo y de modo, y fotografía cada pantalla. Corre en cada pull request que toque la app.

**Consecuencias.**
- Un lugar nuevo es una función en `lugares.mjs` y correr `node tools/escenas/build.mjs`; un monito nuevo, unas formas en
  `sprites.mjs`. Ninguno se edita a mano en la app.
- La app pesa ~1.2 MB más por las escenas.
- Para después (actualizaciones siguientes): los sellos de la semana en pixel art, una pose por ejercicio, una
  animación de dos cuadros (respirar en guardia), escoger tu academia (Japón, Brasil o EUA) y el tono de piel del monito.
