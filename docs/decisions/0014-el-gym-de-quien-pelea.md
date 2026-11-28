# 0014. Una idea clara: el gym de quien pelea

**Fecha:** 2026-11-21. **Estado:** aceptada.

**Contexto.**
- Del #11 al #20 Palestra fue sumando lo mejor de Hevy, Strong y Fitbod: dos modos de entreno, bienvenida, entrenador, voz,
  estatua de fatiga, estela, carta del domingo, tarjeta para compartir, bitácora de jiu jitsu y pantalla de bloqueo.
  Todo funciona, pero la app ya no decía **qué es, para quién es ni por qué existe**.
- El dueño del proyecto entrenó con ella. Le invadía tener que marcar los descansos y mirar la pantalla. Él entrena con una hoja:
  sabe qué hacer y cómo hacerlo, con el control de su entreno ([brief del 19-nov](../ideas/2026-11-19-primer-entreno.md)).
- Hoy tenía ocho bloques. La voz ocupaba el centro de la barra aunque, con «Salió como en la hoja», ya es lo que menos se usa.
- **Lo que hacen otros** (investigación del 21-nov):
  - **Fitbod:** recuperación por músculo, lo de fuera de la app (Health Connect) cuenta, y cada ejercicio se puede marcar
    como «recomendar más, menos o no recomendar».
  - **JuggernautAI:** preguntas antes de cada sesión (sueño, energía, agujetas, si te recuperas de una lesión) y cambios
    a media sesión según el RPE.
  - **RP Hypertrophy:** al terminar cada ejercicio pregunta por bombeo, agujetas y carga, y ajusta la semana siguiente.
  - **Para jiu jitsu:** JuggernautBJJ, Bulletproof for BJJ, Combat Essence y GrappleKit traen programas fijos, una bitácora
    o una calificación de carga. Ninguno acomoda el gym alrededor de tus días de sparring.

**Decisión.**
- **Para quién:** quien levanta y además pelea (jiu jitsu hoy, MMA después).
  **Por qué existe:** tu gym, acomodado a tu tapete. La app sabe cuándo ruedas, cómo llegas y qué te duele, y decide qué toca hoy.
- **La app es tu coach.** No es una plataforma para coaches humanos. Las reglas deciden (`packages/core`) y la IA solo lee lo que dices (decisión 0012).
- **Hoy tiene una sola cosa: lo que toca, con un botón.** Arriba la semana, lo pendiente solo si hay algo, la tarjeta del día y tus rutinas.
  - El aviso de salud va dentro de la tarjeta del día, como una razón más.
  - **«Hoy es distinto»** abre el entrenador: cansado, poco tiempo, algo duele. «Cómo llegas» (un toque) vive ahí.
  - Dolores y próximo jiu jitsu pasan a **Tú** («Tu cuerpo y tu tapete»), junto a tus días fijos.
  - «Anotar jiu jitsu», «Escribir sesión» y contarlo con la voz pasan a **Historial > Anotar**.
- **Dos maneras de entrenar, a elección de cada quien.** La **hoja** es la normal (`DEFAULT_PREFS.mode = 'sheet'`) y el guiado se elige.
  En el guiado, **el descanso arranca solo o cuando lo pidas** (`prefs.restStart`); con «Cuando lo pida» marcar una serie no arranca nada
  y queda «Descansar» a un toque. El descanso y la pantalla de bloqueo solo aparecen en Tú si entrenas en guiado.
- **La voz pasa a segundo plano.** Sale del centro de la barra (Hoy · Progreso · Historial · Tú). Sigue en «Contarlo con la voz»
  al terminar la hoja, en Historial > Anotar y al dictar series.
- **Se esconden** (el código se queda en `components/` y `core/`, solo deja de montarse):
  - la estatua de fatiga y la estela del año (Progreso se queda con las zonas en palabras);
  - la carta de la semana y su aviso del domingo (Progreso cancela el aviso que ya estuviera programado);
  - la tarjeta para compartir.
- **Cómo aprende de ti:** nada se pregunta solo. Al tocar un ejercicio salen **Cambiar · Me duele · No me gusta · Quitar hoy**,
  como el «no recomendar» de Fitbod, y lo que eliges cambia tus siguientes rutinas:
  - **Cambiar** no se guarda aparte: la rutina prefiere lo que más repites, así que el cambio pesa solo.
  - **Me duele** anota «Duele» en la articulación que elijas (como en Dolores) y desde ahí la rutina aparta lo que la carga.
  - **No me gusta** queda en el teléfono (`lib/exercise-prefs.ts`) y se deshace en Tú.
  - No se pregunta por cada ejercicio al terminar (como RP) ni antes de empezar (como JuggernautAI): estorbaría el entreno.
- **El nombre se queda Palestra** y el diseño (bronce o la tinta B/N de la rama `vidrio`) se decide después.

**Consecuencias.**
- Quien ya tenía la app conserva el modo que eligió: el cambio de valor por defecto solo toca a quien no ha elegido.
- `prefs.letter` sigue en el tipo para no romper lo guardado, pero ya no se usa.
- `weekLetter`, `yearStele`, `Statue`, `SteleView` y `ShareCard` siguen con sus tests. Volver a mostrarlos es montarlos de nuevo.
- Lo que sigue: tocar el ejercicio (etapa 2) y llevar el libro a main (etapa 3, rama `libro`). El plan propio (`plan.ts`, rama `plan`) va después.
