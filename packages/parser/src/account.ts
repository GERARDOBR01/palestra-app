// Borrar tu cuenta (Google Play lo pide: desde la app y desde la web). Se borran tus audios del almacenamiento y luego tu
// usuario; todas tus tablas cuelgan de él con `on delete cascade`, así que con él se va todo lo tuyo: sesiones, series,
// jiu jitsu, dolores, cómo llegas, lo que oyó la voz, tus alias y lo que le dijiste al entrenador.
// La Edge Function `delete-account` solo conecta esto con Supabase; aquí está la lógica, probada con Vitest.

export interface DeleteAccountDeps {
  /** El usuario del token, o null si no es válido. */
  userFromToken(token: string): Promise<{ id: string } | null>;
  /** Las rutas de tus audios en el almacenamiento (`<tu id>/<archivo>`), en tandas. */
  listRecordings(userId: string, offset: number, limit: number): Promise<string[]>;
  removeRecordings(paths: string[]): Promise<void>;
  /** Borra el usuario: con él, en cascada, todas sus filas. */
  deleteUser(userId: string): Promise<void>;
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } });
const fail = (status: number, error: string) => json({ error }, status);
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Cuántos audios se listan y se borran por tanda. */
export const RECORDING_BATCH = 100;
/** Tope de tandas: nadie graba diez mil audios; si pasa, algo anda mal y mejor no seguir en bucle. */
const MAX_BATCHES = 100;

/**
 * POST con `Authorization: Bearer <token del usuario>` y el cuerpo `{ "confirm": "borrar" }` (que no se dispare por error).
 * Solo borra la cuenta del token: nunca una que venga en la petición. Responde 200 { deleted: true, recordings }.
 * Si algo falla a medias, se puede repetir: borrar lo que ya no está no es error.
 */
export async function handleDeleteAccount(req: Request, deps: DeleteAccountDeps | (() => DeleteAccountDeps)): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return fail(405, 'Solo POST.');
  try {
    const d = typeof deps === 'function' ? deps() : deps;
    const token = req.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return fail(401, 'Falta el token del usuario.');
    const user = await d.userFromToken(token);
    if (!user) return fail(401, 'El token no es válido o ya venció.');
    const body = (await req.json().catch(() => null)) as { confirm?: unknown } | null;
    if (body?.confirm !== 'borrar') return fail(400, 'Falta confirmar: { "confirm": "borrar" }.');

    // Primero los audios: si se borrara antes el usuario, nada los volvería a encontrar.
    let removed = 0;
    for (let k = 0; k < MAX_BATCHES; k++) {
      const paths = (await d.listRecordings(user.id, 0, RECORDING_BATCH)).filter((p) => p.startsWith(`${user.id}/`));
      if (!paths.length) break;
      await d.removeRecordings(paths);
      removed += paths.length;
      if (paths.length < RECORDING_BATCH) break;
    }
    await d.deleteUser(user.id);
    return json({ deleted: true, recordings: removed });
  } catch (e) {
    return fail(500, errText(e));
  }
}
