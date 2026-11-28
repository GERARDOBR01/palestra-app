-- Núcleo del registro por voz. Ver docs/ARCHITECTURE.md y docs/decisions/0003.
--   CRUDO (inmutable): el audio en Storage y su fila en recordings.
--   PROCESAMIENTO: parses, una fila cada vez que un oído/cerebro procesa una grabación.
--   DERIVADO (recalculable): gym_sessions, gym_exercises, gym_sets.
--   APRENDIZAJE: user_exercises, user_aliases, alias_suggestion_votes.
-- Las Edge Functions escriben con la service role (sin RLS). Los usuarios solo ven y tocan lo suyo.

-- ============ CRUDO ============

-- Audio original. Nunca se edita: si hace falta otra versión, se procesa de nuevo (parses).
create table public.recordings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Ruta en el bucket "recordings": siempre <user_id>/<archivo>.
  storage_path text not null unique,
  mime text not null,
  duration_s numeric check (duration_s > 0),
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.recordings enable row level security;
create policy "recordings: leer las propias" on public.recordings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "recordings: crear las propias" on public.recordings
  for insert to authenticated with check ((select auth.uid()) = user_id);
-- Sin policy de update: es inmutable. Borrar sí, porque los datos son del usuario.
create policy "recordings: borrar las propias" on public.recordings
  for delete to authenticated using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public) values ('recordings', 'recordings', false);

create policy "audio: leer el propio" on storage.objects
  for select to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "audio: subir el propio" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "audio: borrar el propio" on storage.objects
  for delete to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ============ PROCESAMIENTO ============

-- Cada vez que se procesa una grabación. Reprocesar con un parser nuevo = otra fila; la vieja se queda.
create table public.parses (
  id uuid primary key default gen_random_uuid(),
  recording_id uuid not null references public.recordings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Null cuando el cerebro recibió el audio directo, sin transcripción intermedia.
  stt_provider text,
  transcript text,
  parser_name text not null,
  parser_version text not null,
  catalog_version integer not null,
  -- Tal como lo devolvió el modelo, antes de validar.
  raw_json jsonb,
  -- Errores de validación, si los hubo.
  errors text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  created_at timestamptz not null default now()
);
create index parses_recording_idx on public.parses (recording_id);

alter table public.parses enable row level security;
create policy "parses: leer los propios" on public.parses
  for select to authenticated using ((select auth.uid()) = user_id);
-- El usuario solo cambia el estado al confirmar o rechazar; los crea la Edge Function.
create policy "parses: confirmar los propios" on public.parses
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ============ DERIVADO ============
-- Lo que el usuario confirmó. user_id se repite en cada nivel para que RLS sea simple y rápido.

create table public.gym_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- De qué procesamiento salió. Null si se capturó a mano.
  parse_id uuid references public.parses (id) on delete set null,
  performed_at timestamptz not null default now(),
  duration_min numeric check (duration_min > 0),
  session_rpe numeric check (session_rpe between 1 and 10),
  created_at timestamptz not null default now()
);
create index gym_sessions_user_date_idx on public.gym_sessions (user_id, performed_at desc);

create table public.gym_exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.gym_sessions (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position integer not null,
  -- Id del catálogo (packages/catalog) o de user_exercises (u_*). Nunca un nombre.
  exercise_id text not null,
  superset_group integer check (superset_group > 0),
  unique (session_id, position)
);

create table public.gym_sets (
  id uuid primary key default gen_random_uuid(),
  exercise_entry_id uuid not null references public.gym_exercises (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  position integer not null,
  reps integer check (reps > 0),
  weight numeric check (weight >= 0),
  unit text check (unit in ('kg', 'lb')),
  per_side boolean not null default false,
  duration_s numeric check (duration_s > 0),
  to_failure boolean not null default false,
  rir integer check (rir between 0 and 5),
  rpe numeric check (rpe between 1 and 10),
  set_type text check (set_type in ('warmup', 'working', 'top', 'backoff', 'drop', 'amrap', 'myo', 'cluster')),
  tempo text,
  check (weight is null or unit is not null),
  unique (exercise_entry_id, position)
);

alter table public.gym_sessions enable row level security;
alter table public.gym_exercises enable row level security;
alter table public.gym_sets enable row level security;

create policy "gym_sessions: todo sobre las propias" on public.gym_sessions
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "gym_exercises: todo sobre los propios" on public.gym_exercises
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "gym_sets: todo sobre las propias" on public.gym_sets
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ============ APRENDIZAJE ============

-- Ejercicios que no están en el catálogo. El prefijo u_ evita choques con ids del catálogo para siempre.
create table public.user_exercises (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^u_[a-z0-9_]+$'),
  names jsonb not null,
  regions text[] not null default '{}',
  equipment text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Cómo dice este usuario cada ejercicio. Se aprende de sus correcciones y se agrega a su prompt y vocabulario.
create table public.user_aliases (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Normalizado: minúsculas y sin espacios sobrantes (la app quita también los acentos).
  term text not null check (term = lower(btrim(term)) and term <> ''),
  exercise_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, term)
);

alter table public.user_exercises enable row level security;
alter table public.user_aliases enable row level security;
create policy "user_exercises: todo sobre los propios" on public.user_exercises
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_aliases: todo sobre los propios" on public.user_aliases
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Votos para alias globales: un voto por usuario, así nadie infla un alias repitiendo la corrección.
-- Sin policies: nadie la lee ni la escribe directo. Solo suggest_alias() escribe; la revisión se hace desde el panel.
create table public.alias_suggestion_votes (
  term text not null check (term = lower(btrim(term)) and term <> ''),
  exercise_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (term, exercise_id, user_id)
);
alter table public.alias_suggestion_votes enable row level security;

create function public.suggest_alias(p_term text, p_exercise_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'no autenticado';
  end if;
  insert into public.alias_suggestion_votes (term, exercise_id, user_id)
  values (lower(btrim(p_term)), p_exercise_id, (select auth.uid()))
  on conflict do nothing;
end;
$$;

revoke execute on function public.suggest_alias(text, text) from public, anon;
grant execute on function public.suggest_alias(text, text) to authenticated;
