-- Tope de tamaño para lo que se escribe a mano. RLS ya impide tocar lo ajeno; esto evita que una sola cuenta llene la
-- base gratuita (500 MB, compartida por todos) con textos gigantes. Los topes son holgados para el uso normal.
-- `not valid`: no revisa lo que ya está guardado (nada se rompe); sí aplica a todo lo nuevo o editado.

alter table public.bjj_sessions
  add constraint bjj_sessions_note_size check (note is null or char_length(note) <= 4000) not valid;

alter table public.profiles
  add constraint profiles_display_name_size check (display_name is null or char_length(display_name) <= 80) not valid;

alter table public.gym_exercises
  add constraint gym_exercises_exercise_id_size check (char_length(exercise_id) <= 80) not valid;

alter table public.gym_sets
  add constraint gym_sets_tempo_size check (tempo is null or char_length(tempo) <= 20) not valid;

alter table public.user_exercises
  add constraint user_exercises_id_size check (char_length(id) <= 80) not valid,
  add constraint user_exercises_names_size check (pg_column_size(names) <= 4000) not valid,
  add constraint user_exercises_equipment_size check (equipment is null or char_length(equipment) <= 60) not valid,
  add constraint user_exercises_regions_size check (cardinality(regions) <= 12) not valid;

alter table public.user_aliases
  add constraint user_aliases_term_size check (char_length(term) <= 80) not valid,
  add constraint user_aliases_exercise_id_size check (char_length(exercise_id) <= 80) not valid;
