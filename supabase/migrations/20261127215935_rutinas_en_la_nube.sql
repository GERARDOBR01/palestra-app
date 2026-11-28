-- Tus rutinas en la nube (decisión 0020): antes vivían solo en el teléfono y se perdían al cambiarlo o reinstalar.
-- Son pocas y chicas: se guarda la lista entera, una fila por persona, como la arma el teléfono (Template de
-- packages/core). Gana la más reciente (updated_at lo pone el teléfono que hizo el cambio).
create table public.user_routines (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  templates jsonb not null default '[]'::jsonb check (jsonb_typeof(templates) = 'array'),
  -- Tope generoso (unas 200 rutinas): que nadie use la tabla de almacén.
  check (pg_column_size(templates) < 512000),
  updated_at timestamptz not null default now()
);

alter table public.user_routines enable row level security;
create policy "user_routines: leer las propias" on public.user_routines
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_routines: crear las propias" on public.user_routines
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_routines: cambiar las propias" on public.user_routines
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_routines: borrar las propias" on public.user_routines
  for delete to authenticated using ((select auth.uid()) = user_id);
