-- El entrenador (decisión 0012): lo que le cuentas y lo que entendió, tal cual.
-- Es crudo e inmutable, como el audio y los parses: con esto se mide y se mejora la lectura, y se puede volver a leer
-- con un prompt nuevo. Lo que se aplicó (energía, dolores, jiu jitsu) vive en sus tablas de siempre.

create table public.coach_turns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- El día local del teléfono cuando lo dijiste: «mañana» se resolvió contra esta fecha.
  day date not null,
  said text not null check (char_length(said) between 1 and 600),
  -- Lo entendido, ya validado (CoachRead). Null si ningún cerebro respondió.
  read_json jsonb,
  -- Lo que devolvió el modelo, sin tocar.
  raw_json jsonb,
  brain text,
  version text not null,
  errors text
);

create index coach_turns_user_created on public.coach_turns (user_id, created_at desc);

-- Solo la función (service role) escribe. Tú puedes leer y borrar lo tuyo; nadie lo edita.
alter table public.coach_turns enable row level security;
create policy "coach_turns: leer los propios" on public.coach_turns
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "coach_turns: borrar los propios" on public.coach_turns
  for delete to authenticated using ((select auth.uid()) = user_id);
revoke insert, update on public.coach_turns from authenticated, anon;
