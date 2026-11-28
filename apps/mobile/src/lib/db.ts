// La base del teléfono (SQLite): la cola de audios, el buzón de salida y la memoria de lo último que se leyó de la nube.
// Las tablas se crean al abrir; las columnas nuevas se agregan si faltan, para los teléfonos que ya tenían la app.
import { openDatabaseSync } from 'expo-sqlite';

export const db = openDatabaseSync('palestra.db');

db.execSync(`
  create table if not exists uploads (
    id text primary key,
    user_id text not null,
    file_uri text not null,
    mime text not null,
    duration_s real,
    recorded_at text not null,
    step text not null,
    parse_id text,
    attempts integer not null default 0,
    last_error text,
    next_try_at integer not null default 0,
    created_at integer not null
  );
  create table if not exists outbox (
    id text not null,
    user_id text not null,
    kind text not null,
    payload text not null,
    version integer not null,
    attempts integer not null default 0,
    last_error text,
    next_try_at integer not null default 0,
    failed_at integer,
    created_at integer not null,
    primary key (user_id, id)
  );
  create table if not exists cache (
    key text primary key,
    json text not null,
    saved_at integer not null
  );
`);

function addColumn(table: string, column: string, definition: string) {
  const cols = db.getAllSync<{ name: string }>(`pragma table_info(${table})`);
  if (!cols.some((c) => c.name === column)) db.execSync(`alter table ${table} add column ${column} ${definition}`);
}

addColumn('uploads', 'failed_at', 'integer');
