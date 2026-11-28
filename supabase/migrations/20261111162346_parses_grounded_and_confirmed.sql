-- parses guarda todo el camino de una grabación y lo que el usuario confirmó. Ver docs/decisions/0008.
-- Sin esto no hay con qué comparar en el Lab: lo que dijo el modelo, lo que dejó el anclaje y lo que quedó de verdad.
-- La Edge Function parse-recording escribe estas columnas (packages/parser/src/pipeline.ts, toParseRow).

alter table public.parses
  -- Por qué no respondió el oído principal. Null si respondió.
  add column stt_fallback_reason text,
  -- El registro validado y anclado al texto: lo que se muestra al confirmar. Null si no salió ninguno.
  add column log_json jsonb,
  -- Lo que el anclaje quitó o dejó como pregunta, en palabras.
  add column ground_notes text[] not null default '{}',
  add column warnings text[] not null default '{}',
  -- Cada intento de cerebro: [{ brain, ms, error? }].
  add column attempts jsonb not null default '[]',
  -- Por qué no respondió el cerebro principal a la primera. Null si no hizo falta.
  add column fallback_reason text,
  add column duration_ms integer check (duration_ms >= 0),
  -- Lo que el usuario confirmó (con sus correcciones). Es la respuesta correcta para el Lab.
  add column confirmed_json jsonb,
  add column confirmed_at timestamptz,
  add constraint parses_confirmed_has_log check (status <> 'confirmed' or confirmed_json is not null);

comment on column public.parses.errors is 'Por qué no salió un registro (oído, cerebro o validación). Vacío si salió.';

-- Para el historial y para bajar al Lab los más recientes.
create index parses_user_created_idx on public.parses (user_id, created_at desc);

-- Lo que devolvieron el oído y el cerebro no lo cambia nadie: el usuario solo puede confirmar o rechazar.
-- La policy "parses: confirmar los propios" limita las filas; estos permisos limitan las columnas.
revoke update on public.parses from anon, authenticated;
grant update (status, confirmed_json, confirmed_at) on public.parses to authenticated;
