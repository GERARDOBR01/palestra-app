-- Perfil de cada usuario. Primera tabla: sirve también para probar que el flujo de migraciones y RLS funciona.
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  -- Idioma principal al hablar: ayuda al reconocimiento de voz y al parser.
  locale text not null default 'es' check (locale in ('es', 'en', 'pt')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: leer el propio" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "profiles: crear el propio" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "profiles: editar el propio" on public.profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Crea el perfil automáticamente al registrarse.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
