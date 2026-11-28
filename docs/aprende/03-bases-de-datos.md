# 3. Bases de datos en Palestra

Versión corta para leer junto al código. La larga, con más ejemplos y ejercicios, está en Notion
(«Bases de datos con Palestra: guía de estudio»).

## Dos bases, dos trabajos

| | En la nube | En el teléfono |
|---|---|---|
| Motor | PostgreSQL (Supabase) | SQLite (expo-sqlite) |
| Trabajo | La **verdad**: sobrevive si pierdes el teléfono | **Rapidez** y trabajar **sin señal** |
| Dónde | `supabase/migrations/*.sql` | `apps/mobile/src/lib/db.ts` |

## El modelo relacional con el gym

Un entreno son tres tablas, cada una **uno a muchos** con la siguiente:
`gym_sessions` → `gym_exercises` → `gym_sets` (`20261109031854_core_logging.sql`).

- **Llave primaria** (`id uuid primary key`): identifica la fila. Es UUID para poder crearla en el teléfono.
- **Llave foránea** (`references gym_sessions (id)`): la serie pertenece a un ejercicio que existe.
- **`on delete cascade`**: borrar el entreno borra sus ejercicios y series. Así funciona «Borrar tu cuenta».
- **Normalización:** las series son filas y no columnas (`serie1`, `serie2`...): **1FN**. El nombre del ejercicio no
  se guarda, solo su `exercise_id`: **3FN**, el nombre vive en el catálogo y nunca se desincroniza.
- **Desnormalización a propósito:** `user_id` se repite en las tres tablas para que la seguridad por filas no necesite
  `join`.

## Reglas dentro de la base

```sql
rir integer check (rir between 0 and 5),
check (weight is null or unit is not null),
create unique index pains_open_idx on public.pains (user_id, joint) where ended_on is null;
```

La última es un **índice único parcial**: solo un dolor abierto por articulación. Si la app intentara abrir otro, la
base respondería `23505` (*unique_violation*).

## Índices

`create index gym_sessions_user_date_idx on public.gym_sessions (user_id, performed_at desc);` acelera la consulta más
común: «mis entrenos, del más nuevo al más viejo». El orden de las columnas importa.

## Seguridad por filas (RLS)

La app habla directo con la base. Lo que impide leer lo de otro es una **política**:

```sql
create policy "user_routines: leer las propias" on public.user_routines
  for select to authenticated using ((select auth.uid()) = user_id);
```

Se probó contra la nube real el 27-nov: escribir la fila de otro da `42501` (*insufficient_privilege*).

## Transacciones

`save_gym_session` (`20261112050451_contexto_y_jiu_jitsu.sql`) guarda entreno, ejercicios y series **todo o nada**
(atomicidad). Corre con tus permisos (`security invoker`), así que RLS aplica también adentro. Como primero borra y
luego inserta con el mismo `id`, mandarlo dos veces deja un solo entreno (**idempotencia**).

## Migraciones

Cada cambio del esquema es un archivo con fecha. **Una migración aplicada nunca se edita**: se crea otra. Se aplican
con `npm run db:push`.

## El teléfono: memoria y buzón

```sql
create table if not exists cache (key text primary key, json text not null, saved_at integer not null);
create table if not exists outbox (id text not null, user_id text not null, kind text not null, payload text not null, ...,
  primary key (user_id, id));
```

- `cache`: lo último que se leyó de la nube, en JSON, para pintar al instante.
- `outbox`: lo que espera subir. Llave compuesta `(user_id, id)`.
- Las llaves de `cache` terminan en `:<tu id>` para que otra cuenta en el mismo teléfono nunca vea lo tuyo, y para
  borrarlo todo con un `like '%:<id>'` al borrar la cuenta (`src/lib/account.ts`).

## Sincronizar: gana el último

Tus rutinas viven en el teléfono y en `user_routines` (una fila con la lista en `jsonb`). Al abrir la app,
`syncRoutines` (`packages/core/src/routines-sync.ts`) decide con `updated_at` quién gana; si había rutinas en los dos
lados sin fecha, las junta. Las fechas se comparan como fechas, no como texto.

## Tabla o documento

El gym va en tablas porque se consulta por ejercicio y fecha (progreso, récords). Las rutinas van como documento
`jsonb` porque son pocas, se leen completas y así sincronizar es trivial. Elegir según cómo se **usa** el dato es la
decisión de modelado más importante.
