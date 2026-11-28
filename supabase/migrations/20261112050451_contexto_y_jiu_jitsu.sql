-- Lo que hace falta para recomendar qué entrenar hoy (docs/decisions/0010): el jiu jitsu, cómo llegas, qué te duele y
-- cuándo es tu próximo jiu jitsu. Y las sesiones de gym que no vienen de una grabación (guiadas o escritas a mano).
-- Los ids de lo que se anota desde el teléfono los pone el teléfono: mandar dos veces lo mismo reemplaza, no duplica.

-- ============ JIU JITSU ============

create table public.bjj_sessions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  performed_at timestamptz not null,
  kind text not null check (kind in ('technique', 'sparring', 'mixed', 'competition')),
  duration_min numeric check (duration_min > 0),
  rpe numeric check (rpe between 1 and 10),
  note text,
  created_at timestamptz not null default now()
);
create index bjj_sessions_user_date_idx on public.bjj_sessions (user_id, performed_at desc);

alter table public.bjj_sessions enable row level security;
create policy "bjj_sessions: todo sobre las propias" on public.bjj_sessions
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ============ CÓMO LLEGAS ============

-- Una fila por día: cómo llegas de energía.
create table public.checkins (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  energy text check (energy in ('low', 'normal', 'high')),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.checkins enable row level security;
create policy "checkins: todo sobre los propios" on public.checkins
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Un dolor queda abierto hasta que lo quitas (ended_on): así se sabe desde cuándo dura. Uno abierto por articulación.
create table public.pains (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  joint text not null check (joint in ('neck', 'shoulder', 'elbow', 'wrist', 'hand', 'lower_back', 'hip', 'knee', 'ankle')),
  -- 1: molestia. 2: duele (no se carga). 3: fuerte.
  level smallint not null check (level between 1 and 3),
  started_on date not null,
  ended_on date check (ended_on is null or ended_on >= started_on),
  updated_at timestamptz not null default now()
);
create unique index pains_open_idx on public.pains (user_id, joint) where ended_on is null;

alter table public.pains enable row level security;
create policy "pains: todo sobre los propios" on public.pains
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ============ PRÓXIMO JIU JITSU ============

-- Cambia cada semana: lo marcas tú. Las dos columnas van juntas.
alter table public.profiles
  add column next_bjj_on date,
  add column next_bjj_kind text check (next_bjj_kind in ('technique', 'sparring', 'mixed', 'competition')),
  add constraint profiles_next_bjj_together check ((next_bjj_on is null) = (next_bjj_kind is null));

-- ============ GYM SIN GRABACIÓN ============

-- De dónde salió cada sesión. Las que ya existen vienen de la voz.
alter table public.gym_sessions
  add column source text not null default 'voice' check (source in ('voice', 'guided', 'manual'));

-- Guarda una sesión guiada o escrita a mano en una transacción. Repetirla con el mismo id la reemplaza.
-- Las de voz no pasan por aquí: se corrigen en Revisar (confirm_parse).
create function public.save_gym_session(p_id uuid, p_log jsonb, p_performed_at timestamptz, p_source text)
returns uuid
language plpgsql
-- Corre con los permisos del usuario: RLS decide qué puede leer y escribir.
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_entry uuid;
  ex record;
  st record;
begin
  if v_user is null then
    raise exception 'no autenticado';
  end if;
  -- Los errores de datos van con un código de la clase 22: el teléfono sabe que repetir no los arregla.
  if p_source is null or p_source not in ('guided', 'manual') then
    raise exception 'origen inválido: %', p_source using errcode = '22023';
  end if;
  if jsonb_typeof(p_log -> 'exercises') is distinct from 'array' or jsonb_array_length(p_log -> 'exercises') = 0 then
    raise exception 'el registro no tiene ejercicios' using errcode = '22023';
  end if;
  if exists (select 1 from public.gym_sessions s where s.id = p_id and s.parse_id is not null) then
    raise exception 'esa sesión viene de una grabación: se corrige en Revisar' using errcode = '22023';
  end if;

  delete from public.gym_sessions where id = p_id;
  insert into public.gym_sessions (id, user_id, parse_id, performed_at, duration_min, session_rpe, source)
  values (p_id, v_user, null, p_performed_at, (p_log ->> 'duration_min')::numeric, (p_log ->> 'session_rpe')::numeric, p_source);

  for ex in select value, ordinality from jsonb_array_elements(p_log -> 'exercises') with ordinality loop
    insert into public.gym_exercises (session_id, user_id, position, exercise_id, superset_group)
    values (p_id, v_user, ex.ordinality, ex.value ->> 'exercise_id', (ex.value ->> 'superset_group')::integer)
    returning id into v_entry;

    for st in select value, ordinality from jsonb_array_elements(coalesce(ex.value -> 'sets', '[]'::jsonb)) with ordinality loop
      insert into public.gym_sets (
        exercise_entry_id, user_id, position, reps, weight, unit, per_side, duration_s, to_failure, rir, rpe, set_type, tempo
      ) values (
        v_entry, v_user, st.ordinality,
        (st.value ->> 'reps')::integer,
        (st.value ->> 'weight')::numeric,
        st.value ->> 'unit',
        coalesce((st.value ->> 'per_side')::boolean, false),
        (st.value ->> 'duration_s')::numeric,
        coalesce((st.value ->> 'to_failure')::boolean, false),
        (st.value ->> 'rir')::integer,
        (st.value ->> 'rpe')::numeric,
        st.value ->> 'set_type',
        st.value ->> 'tempo'
      );
    end loop;
  end loop;

  return p_id;
end;
$$;

revoke execute on function public.save_gym_session(uuid, jsonb, timestamptz, text) from public, anon;
grant execute on function public.save_gym_session(uuid, jsonb, timestamptz, text) to authenticated;
