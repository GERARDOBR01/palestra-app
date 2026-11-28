# 0016. El libro en la app: 154 ejercicios con cómo se hace, programas y principios

**Fecha:** 2026-11-26. **Estado:** aceptada. Trae a main el libro de la rama `libro` (commit abc909f, del 13 y 14 de noviembre),
que chocaba con la 0012 de main y nunca se había mezclado.

**Contexto.**
- El dueño del proyecto quiere terminar Palestra: «muy buena en lo básico y en lo que la define». Para eso le falta información:
  99 ejercicios sin explicar cómo se hacen, y un «Cambiar» o «Me duele» que solo sabía buscar otro del mismo músculo.
- La rama `libro` tenía 150 ejercicios con ficha (cómo se hace, qué evitar, patrón, nivel, cómo se anota), 18 programas y
  13 principios. Pero salía de la rama `plan`, no de main: 91 ejercicios en común, 8 solo en main y 59 solo en el libro.
- Los ids son permanentes: los registros guardan ids. El libro nunca llegó a la nube, así que sus ids nuevos no están en ningún registro.

**Decisión.**
- **Un solo catálogo, versión 5** (`packages/catalog/data/exercises.json`), armado con un script de una vez:
  - de main salen ids, nombres, zonas de fatiga (`regions`), cómo se cuenta el peso (`load`) y `common`;
  - del libro, lo que main no tenía: grupos secundarios, patrón, básico o aislado, nivel, cómo se anota, si va por lado,
    **cómo se hace y qué evitar**;
  - los alias se suman; las articulaciones también (más vale apartar de más con un dolor);
  - el libro nombra mejor tres grupos: **cuello**, **espalda baja** y **aductor**; y tres equipos: Smith, liga y balón medicinal.
- **Cuatro del libro ya existían con otro id** y se quedan con el de main: `bench_dip` → `bench_dips`,
  `close_grip_lat_pulldown` → `close_grip_pulldown`, `farmer_carry` → `farmer_walk`, `gi_pull_up` → `towel_pull_up`.
  Los cinco que solo estaban en main recibieron su ficha a mano. Total: 99 de antes y 55 nuevos.
- **La voz se queda con sus 99** (`VOICE_CATALOG_VERSION = 3`, `VOICE_EXERCISES`): el prompt, la pista del oído, el anclaje y el
  entrenador no crecen. Ganan los alias del libro, así que el parser pasa a `gym-5`: **medirlo en el Lab antes de desplegarlo**.
- **Los días de gym:** el cuello entra con la espalda (antes sus ejercicios eran de trapecio); la espalda baja y el aductor, con la pierna.
- **El libro se usa:**
  - «Cambiar» y «Me duele» buscan primero el **mismo movimiento** (un press por otro press) y dejan al final lo que pide más técnica
    (`similarExercises`).
  - La rutina automática no mete solos saltos, cargadas ni burpees: solo si ya los haces.
  - La pantalla de cada ejercicio dice **cómo se hace y qué evitar**, y el menú de la hoja abre esa ficha («Cómo se hace»).
  - `core/book.ts`: la ficha, el buscador con filtros (para la biblioteca) y las series por grupo de la semana.
- **Programas y principios** entran como datos validados (`PROGRAMS`, `PRINCIPLES`). Los usa la bienvenida nueva para armar tu plan.

**Lo que no se trajo.**
- La copia del libro en Postgres (`book:sql`, tablas `exercises`, `programs`, vista `my_weekly_sets`) y su base local: la app lleva
  el libro dentro y no lo necesita para funcionar. Se puede hacer después si hace falta consultarlo con SQL.
- `plan.ts` (la rama `plan`): la bienvenida nueva decide cómo se usan los programas.

**Consecuencias.**
- Lo anotado antes sigue igual: ningún id cambió.
- Sube `CATALOG_VERSION` a 5 y `PARSER_VERSION` a `gym-5`. La voz desplegada no cambia hasta `npm run fn:deploy`.
