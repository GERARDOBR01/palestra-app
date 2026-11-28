# 2. «Me duele», de punta a punta

Sigamos un toque real: estás en Hoy, tocas **Me duele** y eliges **Hombro**. En un segundo, Hoy cambia y ya no te
propone press banca. Esto es todo lo que pasa, en orden, con el archivo de cada paso.

## Paso 1. La pantalla llama a una función compartida

`apps/mobile/src/app/dolores.tsx` (y la hoja de Hoy) llaman a `putPain`:

```ts
function set(joint: Joint, level: PainLevel | 0) {
  const row = putPain(outbox.put, pains.find((p) => p.joint === joint), joint, level, today);
  setMine((m) => ({ ...m, [joint]: row }));
}
```

`putPain` vive en `src/lib/pains.ts` porque lo usan **cuatro** lugares (Hoy, Dolores, la bienvenida y el menú de un
ejercicio). Escribirlo una vez evita que cada pantalla lo haga distinto: eso es **no repetirse** (*DRY*).

## Paso 2. Se arma la fila y va al buzón, no a la red

```ts
const row: PainRow = open ? rowOf(open, { level }) : { id: randomUUID(), joint, level, started_on: today, ended_on: null };
put('pain', `pain:${row.id}`, row);
```

- El `id` es un **UUID creado en el teléfono**. No hace falta preguntarle a la nube qué número sigue: por eso funciona
  sin señal.
- `put` no manda nada todavía: guarda en el **buzón** (`outbox`), una tabla de SQLite del teléfono (`src/lib/db.ts`).
- La llave `pain:<id>` hace que, si cambias el mismo dolor tres veces sin señal, solo quede **el último** cambio.

## Paso 3. La pantalla lo ve al instante

Hoy no espera a la nube. `withPending` (`src/lib/rows.ts`) toma lo último que se leyó de la nube y le pone **encima**
lo que espera en el buzón:

```ts
if (e.kind === 'pain') { /* reemplaza o agrega el dolor en la lista */ }
```

A esto se le llama **interfaz optimista**: se muestra como si ya hubiera salido bien, porque casi siempre sale bien.

## Paso 4. Las reglas deciden qué cambia (lógica pura)

Con el dolor en la lista, Hoy vuelve a calcular. Todo esto está en `packages/core`, sin pantallas:

```ts
// health.ts: solo «Duele» (2) o «Fuerte» (3) apartan; una molestia (1) solo se anota.
export const avoidedJoints = (pains: Pain[]) => new Set(pains.filter((p) => p.level >= 2).map((p) => p.joint));
```

```ts
// templates.ts: un ejercicio «carga» una articulación si el catálogo dice que la usa.
const loads = (id: string, avoid: Set<Joint>) => (catalogItem(id)?.joints ?? []).some((j) => avoid.has(j));
```

- En `recommend.ts`, `painPenalty` manda al final el día que se queda sin la mitad de sus ejercicios (hombro → empuje).
- En `routineFromTemplate`, lo que carga el hombro se cambia por uno parecido que no lo cargue, o sale hoy.

Fíjate que el catálogo (`packages/catalog`) dice qué articulaciones usa cada ejercicio: **el conocimiento es datos,
no código**. Agregar un ejercicio no cambia ninguna función.

## Paso 5. El buzón sube cuando hay señal

`src/lib/outbox.tsx` revisa el buzón cada vez que vuelves a la app y cada 15 segundos (`useQueueRunner`). Para un dolor:

```ts
case 'pain':
  return check((await supabase.from('pains').upsert({ ...p, user_id: userId, updated_at: now() })).error);
```

- `upsert` = insertar o, si ya existe ese `id`, actualizar. Mandarlo dos veces da lo mismo: es **idempotente**.
- Si falla por la red, reintenta con espera creciente. Si la base lo rechaza por datos malos, deja de intentar y te avisa.

## Paso 6. La base revisa y guarda

En la nube, la tabla `pains` (`supabase/migrations/20261112050451_contexto_y_jiu_jitsu.sql`) tiene sus propias reglas:

```sql
level smallint not null check (level between 1 and 3),
create unique index pains_open_idx on public.pains (user_id, joint) where ended_on is null;
create policy "pains: todo sobre los propios" on public.pains
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
```

- Un nivel 7 no entra, aunque la app tuviera un error.
- Solo un dolor **abierto** por articulación.
- Solo tú puedes leer o escribir los tuyos (RLS).

## Paso 7. Se cierra el ciclo

Cuando sube, el buzón borra el pendiente y escribe la versión confirmada en la memoria del teléfono
(`settleDelivered`). La próxima vez que abras la app sin señal, el dolor sigue ahí.

## Lo que deberías llevarte

| Idea | Dónde la viste |
|---|---|
| Separar lógica pura de la interfaz | `core` decide; la pantalla pinta |
| Trabajar sin señal con un buzón | `outbox` en SQLite + `withPending` |
| Ids creados en el cliente | `randomUUID()` |
| Idempotencia | `upsert` con la misma llave |
| Defensa en profundidad | La app valida, y la base vuelve a validar (check, unique, RLS) |
| Conocimiento como datos | Las articulaciones de cada ejercicio están en el catálogo |

**Ejercicio:** busca `putPain` con `Ctrl+Shift+F` y encuentra los cuatro lugares que lo usan. Luego cambia en
`health.ts` el `>= 2` por `>= 1` y corre `npm test`: mira qué pruebas se rompen y por qué. Regresa el cambio.
