# 6. Recompensas y «Para la próxima»: todo sale del historial

Esta guía sigue dos cosas nuevas: el momento «Hecho» al guardar (racha, insignias, récords) y lo que anotas «Para la
próxima» en jiu jitsu. Las dos usan la misma idea de diseño, que vale la pena aprender: **no guardar lo que se puede
calcular**.

## La idea: datos derivados

Palestra no tiene una tabla `badges` ni una columna `streak`. Las insignias, la racha y los récords se **calculan** cada
vez a partir de lo que entrenaste (`packages/core/src/rewards.ts`). ¿Por qué?

- **No se desincroniza.** Si borras una sesión, la racha y las insignias que dependían de ella se corrigen solas. Con una
  tabla aparte tendrías que acordarte de actualizarla en cada borrado, en cada teléfono y en la nube.
- **Funciona sin señal.** El cálculo corre en el teléfono con lo que ya tiene en su copia local.
- **Se puede cambiar la regla.** Si mañana la racha cuenta 3 días en vez de 2 (`WEEK_DAYS`), todo el historial se
  reinterpreta con la regla nueva, sin migrar datos.

El costo: recalcular. Con cientos de sesiones son milisegundos, así que no importa. Esto mismo se llama **estado
derivado** en React (no guardes en `useState` lo que puedes calcular de otro estado) y **normalización** en bases de
datos (no guardes dos veces el mismo hecho).

## El momento al guardar: `momentFor`

```ts
export function momentFor(history: Activity[], session: Activity, today: string, pains: PastPain[] = []): Moment {
  const all = [...history, session];
  const records = session.type === 'gym' ? weightRecords(all).filter((r) => r.at === session.at) : [];
  return {
    number: all.filter((a) => a.type === session.type).length,
    records,
    badges: newBadges(badges(history, today, pains), badges(all, today, pains)),
    streak: weekStreak(all, today),
  };
}
```

Léela así:
- `all` es tu historial **con** la sesión nueva.
- **Insignias nuevas** = las que tienes con la sesión menos las que tenías sin ella (`newBadges(antes, después)`). Es una
  resta de conjuntos: no hace falta saber «cuál se acaba de ganar», sale sola.
- `session: Activity` acepta gym o jiu jitsu. TypeScript sabe que `Activity` es `GymActivity | BjjActivity` (una **unión
  discriminada** por `type`), por eso dentro del `if (session.type === 'gym')` puedes usar lo de gym sin errores.

¿Y la pantalla? `apps/mobile/src/app/hecho.tsx` solo busca la sesión por su hora (`at`), llama a `momentFor` y pinta. No
calcula nada: la regla del proyecto es que **la lógica vive en `core`** y las pantallas solo muestran.

## «Para la próxima»: guardar en un campo que ya existe

Lo que te falta mejorar se guarda en la **misma nota** de la sesión de jiu jitsu (`bjj_sessions.note`), como una línea:

```
Se trabajó: guardia cerrada, raspados.
Con: Ana, Luis.
Me costó salir de la montada.
Para la próxima: salir de la montada con el puente.
```

`composeBjjNote` arma ese texto y `parseBjjNote` lo vuelve a separar. ¿Por qué no una columna nueva `next`?

- **Sin migración:** la columna `note` ya existe en la nube. Agregar una columna pide cambiar la base, desplegar y
  esperar a que todos los teléfonos se actualicen.
- **Se lee tal cual** en la base o en Diario: es texto para personas.
- El costo: hay que parsear. Por eso hay pruebas que arman, separan y vuelven a armar (un **ida y vuelta** o
  *round-trip*): si `parse(compose(x))` no da `x`, algo se perdió.

## Buscar hacia atrás: `matHomework`

```ts
export function matHomework(activities: Activity[], today: string) {
  for (const a of newestFirst(activities)) {
    if (a.type !== 'bjj') continue;          // solo clases de jiu jitsu
    const date = dateOf(a);
    if (date > today) continue;              // lo del futuro no cuenta
    if (daysBetween(date, today) > HOMEWORK_DAYS) return null;  // muy viejo: ya no es «la próxima»
    const next = parseBjjNote(a.note).next;
    if (next) return { text: next, date };   // la primera que lo diga, de la más nueva a la más vieja
  }
  return null;
}
```

Es un **recorrido con salida temprana**: ordena de la más nueva a la más vieja y se detiene en la primera que sirve, o
cuando ya todo es demasiado viejo. Como las sesiones están ordenadas, no hace falta revisar las demás.

`matReminder` decide **cuándo** se ve: el día de tu clase (si no la has anotado) o el día antes. Usa `isPlannedMat`, la
misma función que pinta de morado los días de jiu jitsu en la semana. Reutilizar la misma regla es lo que hace que la
app sea coherente: si un día sale morado, ese mismo día aparece «Hoy en el tapete».

## Para practicar

1. En `packages/core/src/bjjlog.test.ts`, cambia `HOMEWORK_DAYS` a 7 y corre `npm test`: ¿qué prueba se rompe y por qué?
2. Escribe una prueba nueva: una clase de hoy con «Para la próxima» y la clase siguiente mañana. ¿Qué devuelve
   `matReminder`? (Pista: `when: 'tomorrow'`).
3. Lee `weekStreak` en `rewards.ts` y explica con tus palabras por qué la semana actual «no rompe» la racha hasta el
   domingo.
