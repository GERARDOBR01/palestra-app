# Brief: lo que dejó el primer entreno real

**Fecha:** 2026-11-19. **Estado:** ideas, sin decidir. Lo que se apruebe pasa a `NEXT.md` y, si cambia el rumbo, a una decisión en `docs/decisions/`.

## Lo que pasó ayer

Gerardo usó Palestra en el gym por primera vez. Cuatro cosas:

1. **Ver el celular todo el entreno no es su forma de entrenar.** Cambia de canción o checa la rutina, pero estar al pendiente del descanso,
   de meter cada peso y de mirar la pantalla estorba. Él entrena con una hoja a la antigua: «hombro y bíceps», las series, el peso medido
   y con cuánta intensidad ir en cada una. A otros sí les gusta la dinámica de la pantalla: no se quita, se vuelve una opción.
2. **Un formulario al empezar:** dolores, cuánto tiempo tienes para entrenar, y tu estilo (bodybuilding, mixto tipo atleta, jiu jitsu).
   MMA e Hyrox, después: son mucho catálogo nuevo. De momento, bodybuilding y jiu jitsu.
3. **Un reloj del entreno**, para saber cuánto duró. Sin que obligue a mirarlo.
4. **El peso está mal planteado.** Tiene que saber si es barra o mancuerna: en lo unilateral, cuánto llevas por lado; en lo uniforme, el total.

## Lo que ya existe y cambia la idea

- **«Por lado» ya está en el registro** (`per_side` en `packages/catalog/src/gym-log.ts`, en `gym_sets`, y la voz entiende «por lado» y «en cada mano»).
  Pero en la app **no se puede marcar** (solo se muestra, `components/LogEditor.tsx`) y **los récords lo ignoran** (`core/records.ts`):
  «20 kg por lado» cuenta como «20 kg». Es un error de datos, no solo de pantalla.
- Cada ejercicio del catálogo ya dice su equipo (`equipment`: barra, mancuerna, máquina, polea, peso corporal...), pero no si es unilateral
  ni cómo se cuenta el peso.
- **La duración ya se calcula sola** al terminar (`elapsedMinutes` en `core/guided.ts`); solo no se ve.
- Dolores, próximo jiu jitsu y «cómo llegas» ya están en Hoy, y el entrenador ya arma una rutina corta con poco tiempo.
  El formulario sería sobre todo **llenar eso de una vez** y sumar dos datos: tiempo habitual y estilo.
- El principio de Palestra es «hablas una vez al terminar» ([`ESENCIA.md`](../ESENCIA.md)). La hoja encaja con eso mejor que el guiado.

## Lo que hacen los mejores

Ver [`research/como-entrenan-los-mejores.md`](../research/como-entrenan-los-mejores.md). En corto: entrenan con **un plan sabido y pocas cosas duras**.
- **Chris Bumstead:** empuje, jalón, pierna, dos veces por semana; aproximación ligera y luego dos o tres series de trabajo al fallo. Su día cabe en una hoja.
- **Ilia Topuria:** técnica en la mañana, físico en la tarde; cada disciplina por separado. Prefiere que decida el coach.
- **Islam Makhachev:** hora y media y se acaba; básicos pesados en el gym.
- **Charles Oliveira:** dos turnos; sparring duro unas dos veces por semana y el resto técnica, con mucha repetición.

## 1. Dos maneras de entrenar

- **La hoja** (nueva): antes del gym, una pantalla como una hoja impresa.
  - Arriba, el día: «Hombro y bíceps».
  - Cada ejercicio en una línea: series × reps, peso e intensidad. «Press militar: aproximación, 2 de 8 con 40 kg al fallo.»
  - Sin descanso, sin avisos, sin pantalla de bloqueo. Se puede guardar como imagen (la tarjeta de `ShareCard`) o dejar fija, solo de lectura.
  - Al terminar, tres caminos: **«Salió como en la hoja»** (un toque guarda todo como estaba), tocar solo lo que cambió, o contarlo por voz.
- **El guiado** (lo de hoy): una serie a la vez, el descanso, el peso de cada serie. Se queda igual.
- Se elige en el formulario y se cambia en Tú. Las dos salen de la misma rutina (`buildRoutine`): cambia cómo se ve, no qué toca.
- **Falta en `core`: la intensidad de cada serie.** Hoy la rutina copia lo de la última vez. Debería decir qué tipo es cada serie
  (aproximación, trabajo, al fallo, descendente) y cuánto dejar en reserva, según si el día es fuerte o suave. Como Bumstead: pocas y duras.

## 2. El formulario de entrada

Una pregunta por pantalla, todas se pueden saltar y se cambian después en Tú.

1. **Cómo te gusta entrenar:** con la hoja o guiado.
2. **Tu estilo:** bodybuilding, mixto (atleta), gym y jiu jitsu, solo jiu jitsu. MMA e Hyrox: «pronto».
3. **Cuánto tiempo tienes** por sesión: 45, 60 o 90 minutos. Es un límite real, como la hora y media de Makhachev: la rutina cabe o se recorta.
4. **Qué días entrenas** y **qué días ruedas** (y cuáles son de sparring). Así el próximo jiu jitsu no se pregunta cada vez.
5. **Qué te duele:** la misma pantalla de Dolores.
6. **Kilos o libras** y tu barra.

Qué cambia por estilo en las reglas (`recommend.ts`, `routine.ts`):
- **Bodybuilding:** empuje, jalón, pierna; más series por grupo a la semana, pocas por día, al fallo.
- **Mixto:** pocos básicos pesados, menos aislados; el gym es complemento.
- **Con jiu jitsu:** lo de hoy (cuidar pierna y agarre antes de rolar), con los días fijos de sparring.

Al principio vive en las preferencias del teléfono (`lib/prefs.ts`). Pasa a `profiles` con una migración cuando la nube lo necesite (el entrenador lo usaría).

## 3. El reloj del entreno

- Una línea discreta arriba de Entreno o de la hoja: «Empezaste a las 7:10 · 42 min». Sin alarmas.
- La línea de cierre lo dice: «58 minutos».
- Ya se calcula; solo hay que mostrarlo.

## 4. El peso bien contado (va primero: hoy guarda mal)

- **Catálogo:** un campo por ejercicio que diga cómo se cuenta el peso:
  - **total:** barra, máquina, polea a dos manos;
  - **por mano:** mancuernas en pareja;
  - **por lado:** unilateral (búlgara, remo a una mano) o máquina con discos de cada lado.
  - Sube `CATALOG_VERSION`.
- **App:** junto al peso, la palabra («total», «por mano», «por lado») según el ejercicio. Se puede cambiar en una serie si la hiciste distinto.
- **Core:** una sola función pura que diga la carga real de una serie, con tests. La usan récords, 1RM, cuándo subir y la carga.
  Lo guardado no se toca: se recalcula, como pide la regla de lo derivado.
- **Voz:** ya entiende «por lado»; si no lo dices, toma lo del ejercicio.

## Lo que no hacemos

- Rachas, avisos para motivar ni puntos.
- MMA e Hyrox, por ahora.
- Quitar el guiado: la hoja es otra manera, no la única.

## Orden sugerido

1. El peso bien contado.
2. La hoja y «Salió como en la hoja».
3. El formulario de entrada.
4. La intensidad de cada serie.
5. El reloj visible.
6. Los estilos en las reglas.

## Lo que contestaste (2026-11-19)

- **La hoja:** antes del gym, y adentro da igual: basta con abrirla.
- **La intensidad:** en palabras: ligera, pesada, al fallo.
- **Jiu jitsu:** por ahora solo el sábado, técnica y sparring el mismo día.
- **Arrancar con el orden sugerido.**
