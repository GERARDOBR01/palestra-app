-- Confirmar un registro en una sola transacción: marca el parse como confirmado, rehace lo derivado (gym_*) y guarda
-- los alias que se aprendieron. Si algo falla, no queda nada a medias.
-- Reconfirmar el mismo parse reemplaza su sesión: lo derivado se recalcula, nunca se acumula (decisión 0003).
-- La app valida el registro antes con prepareConfirmation (packages/core); aquí se revisa lo mínimo.

-- Una sesión por parse.
create unique index gym_sessions_parse_idx on public.gym_sessions (parse_id) where parse_id is not null;

create function public.confirm_parse(p_parse_id uuid, p_log jsonb, p_aliases jsonb default '[]'::jsonb)
returns uuid
language plpgsql
-- Corre con los permisos del usuario: RLS decide qué puede leer y escribir.
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_recording uuid;
  v_performed timestamptz;
  v_session uuid;
  v_entry uuid;
  ex record;
  st record;
  al record;
begin
  if v_user is null then
    raise exception 'no autenticado';
  end if;

  select p.recording_id into v_recording from public.parses p where p.id = p_parse_id and p.user_id = v_user;
  if not found then
    raise exception 'no existe ese procesamiento o no es tuyo';
  end if;
  if jsonb_typeof(p_log -> 'exercises') is distinct from 'array' or jsonb_array_length(p_log -> 'exercises') = 0 then
    raise exception 'el registro no tiene ejercicios';
  end if;

  update public.parses set status = 'confirmed', confirmed_json = p_log, confirmed_at = now() where id = p_parse_id;

  delete from public.gym_sessions where parse_id = p_parse_id;

  select r.recorded_at into v_performed from public.recordings r where r.id = v_recording;
  insert into public.gym_sessions (user_id, parse_id, performed_at, duration_min, session_rpe)
  values (v_user, p_parse_id, coalesce(v_performed, now()), (p_log ->> 'duration_min')::numeric, (p_log ->> 'session_rpe')::numeric)
  returning id into v_session;

  for ex in select value, ordinality from jsonb_array_elements(p_log -> 'exercises') with ordinality loop
    insert into public.gym_exercises (session_id, user_id, position, exercise_id, superset_group)
    values (v_session, v_user, ex.ordinality, ex.value ->> 'exercise_id', (ex.value ->> 'superset_group')::integer)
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

  -- Lo que la persona dijo y luego aclaró: alias personal y un voto para el alias global.
  for al in select value from jsonb_array_elements(coalesce(p_aliases, '[]'::jsonb)) loop
    insert into public.user_aliases (user_id, term, exercise_id)
    values (v_user, lower(btrim(al.value ->> 'term')), al.value ->> 'exercise_id')
    on conflict (user_id, term) do update set exercise_id = excluded.exercise_id;
    -- Los ejercicios propios (u_*) no se proponen para el catálogo global.
    if (al.value ->> 'exercise_id') not like 'u\_%' then
      perform public.suggest_alias(al.value ->> 'term', al.value ->> 'exercise_id');
    end if;
  end loop;

  return v_session;
end;
$$;

revoke execute on function public.confirm_parse(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.confirm_parse(uuid, jsonb, jsonb) to authenticated;
