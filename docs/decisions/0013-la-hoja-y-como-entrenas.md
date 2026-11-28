# 0013. Dos maneras de entrenar, el peso en la cuenta de cada ejercicio y lo que sabes de ti desde el principio

**Fecha:** 2026-11-19. **Estado:** aceptada.

**Contexto.**
- El primer entreno real con Palestra ([brief](../ideas/2026-11-19-primer-entreno.md)): estar al pendiente del descanso, de meter cada peso y de mirar
  la pantalla no es la forma de entrenar del dueño del proyecto. Él entrena con una hoja: sabe qué va a hacer, con qué peso y con cuánta intensidad.
- Los mejores entrenan igual: un plan sabido y pocas cosas duras ([investigación](../research/como-entrenan-los-mejores.md)).
- `per_side` existía en el registro, pero la app no lo dejaba marcar y los récords lo ignoraban: «20 por lado» contaba como «20».
- La app no sabía nada de ti hasta que la usabas: ni tu estilo, ni tu tiempo, ni tus días de jiu jitsu.

**Decisión.**
- **Dos maneras de entrenar**, que se eligen en la bienvenida y en Tú (`prefs.mode`). La rutina es la misma (`buildRoutine`); cambia cómo se ve.
  - **La hoja** (`components/Sheet.tsx`, `core/sheet.ts`): el día entero, cada serie con su peso y su intensidad en palabras («ligera, pesada, al fallo»).
    Sin descanso, sin notificación fija y sin mantener la pantalla encendida.
    Al terminar: **«Salió como en la hoja»** guarda todo tal cual (`markAllDone`); **«Cambió algo»** abre la lista con todo hecho para corregir solo lo distinto;
    **«Contarlo con la voz»** va a grabar, como cualquier sesión.
  - **El guiado**: lo de antes, serie por serie con el descanso.
- **La intensidad de cada serie la decide la rutina** (`prescribe` en `core/routine.ts`): el calentamiento es ligero, las demás pesadas y, en un día fuerte
  de bodybuilding, la última al fallo. Nunca al fallo en un día suave, en lo que va por tiempo ni en lo que carga la espalda baja.
- **El peso se cuenta como el ejercicio** (catálogo 4, campo `load`): total en la barra y las máquinas, por mano con una mancuerna en cada mano,
  por lado en lo que se hace a una mano. En lo que va en total se puede decir lo de un lado (los discos): cuenta el doble, más la barra.
  Récords, 1RM, la línea de cierre y el entrenador comparan en esa cuenta (`core/weight.ts`). Lo guardado no cambia: se recalcula.
- **La bienvenida** (`app/bienvenida.tsx`): una pregunta por pantalla, todas se saltan y se cambian en Tú. Vive en el teléfono (`prefs`).
  - **Tiempo:** decide cuántos ejercicios (`sizeForMinutes`, de 3 a 6).
  - **Estilo** (`core/profile.ts`): bodybuilding (pocas series duras, al fallo), mixto tipo atleta (básicos primero, sin fallo),
    o «lo mío es el jiu jitsu» (gym corto de básicos). MMA e Hyrox, después.
  - **Días fijos de jiu jitsu** (`scheduledBjj`): cuentan como el próximo sin marcarlo; al otro día se pregunta «¿Fuiste ayer?» una sola vez.
    El que se marca a mano gana.
- **El reloj del entreno**: una línea arriba de la hoja y de la lista, «Empezaste a las 7:10 · 42 min», sin alarmas.

**Consecuencias.**
- El estilo, el tiempo y los días viven en el teléfono. Si el entrenador en la nube los necesita, pasan a `profiles` con una migración.
- La voz sigue igual: el prompt no cambió (solo usa ids, nombres y alias); el registro guarda `CATALOG_VERSION = 4` cuando se redespliegue.
- Pendiente probar en el teléfono: la hoja con la pantalla apagada, la bienvenida y «por lado» en la barra.
