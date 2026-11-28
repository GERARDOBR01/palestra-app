// API del laboratorio en Cloudflare. Misma forma que evals/src/lab-app/server.ts y mismas reglas (core.ts);
// lo que cambia es el oído (Whisper large-v3-turbo de Workers AI, el de producción), los cerebros y dónde se guardan
// los audios (KV).
// Recibe la IA y el KV como interfaces mínimas para poder probarlo sin red.
import { GymLog } from '@palestra/catalog';
import { toBase64, type GymParser } from '@palestra/parser';

import {
  audioExt,
  brainInfo,
  CASE_TEXT,
  configPayload,
  brainOrder,
  HttpError,
  interpret,
  MAX_AUDIO_BYTES,
  parseRequest,
  resolveAgainst,
  rescore,
  resolvePrompt,
  scoreAttempt,
  validateExpected,
  validateSave,
} from '../../src/lab-app/core';

export const WHISPER_MODEL = '@cf/openai/whisper-large-v3-turbo';
const EAR = { id: 'cf:whisper-large-v3-turbo', label: 'Whisper large-v3-turbo (Cloudflare, el de producción)' };
const TMP_TTL_S = 3600;

export interface AiLike {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface KvLike {
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>;
  getWithMetadata<M>(key: string, type: 'arrayBuffer'): Promise<{ value: ArrayBuffer | null; metadata: M | null }>;
  put(key: string, value: ArrayBuffer, opts?: { expirationTtl?: number; metadata?: unknown }): Promise<void>;
  list<M>(opts: { prefix: string; cursor?: string }): Promise<{
    keys: { name: string; metadata?: M }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}

export interface Deps {
  ai: AiLike;
  kv: KvLike;
  /** Cerebros disponibles (texto a registro). Los arma worker.ts según lo que haya configurado. */
  brains: GymParser[];
  /** Clave que debe mandar la página en x-lab-key. */
  labKey: string;
}

export interface SavedMeta {
  mime: string;
  ext: string;
  reference: string | null;
  savedAt: string;
}

interface TmpMeta {
  mime: string;
  ext: string;
}

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

/** Comparación en tiempo constante, para no filtrar la clave por tiempos de respuesta. */
function sameKey(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, 'El cuerpo no es JSON válido');
  }
}

async function savedList(kv: KvLike): Promise<{ name: string; metadata?: SavedMeta }[]> {
  const out: { name: string; metadata?: SavedMeta }[] = [];
  let cursor: string | undefined;
  do {
    const page = await kv.list<SavedMeta>({ prefix: 'audio:', cursor });
    out.push(...page.keys);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out;
}

// El registro correcto de un audio libre va en su propia clave: los metadatos de KV solo aguantan 1 KB.
async function savedExpected(kv: KvLike, target: string): Promise<GymLog | null> {
  const buf = await kv.get(`expected:${target}`, 'arrayBuffer');
  if (!buf) return null;
  const parsed = GymLog.safeParse(JSON.parse(new TextDecoder().decode(buf)));
  return parsed.success ? parsed.data : null;
}

function tmpKey(audioId: unknown): string {
  if (typeof audioId !== 'string' || !/^[0-9a-f-]{36}$/.test(audioId)) throw new HttpError(400, 'audioId inválido');
  return `tmp:${audioId}`;
}

async function route(req: Request, deps: Deps): Promise<Response> {
  const url = new URL(req.url);
  if (!sameKey(req.headers.get('x-lab-key') ?? '', deps.labKey)) throw new HttpError(401, 'Falta la clave del laboratorio o no es correcta');

  if (req.method === 'GET' && url.pathname === '/api/config') {
    const saved = await savedList(deps.kv);
    const byTarget = Object.fromEntries(saved.map((k) => [k.name.slice('audio:'.length), `${k.name.slice('audio:'.length)}${k.metadata?.ext ?? ''}`]));
    const refs = Object.fromEntries(saved.map((k) => [k.name.slice('audio:'.length), k.metadata?.reference ?? null]));
    const libres = saved.map((k) => k.name.slice('audio:'.length)).filter((t) => t.startsWith('libre-'));
    const expected = Object.fromEntries(await Promise.all(libres.map(async (t) => [t, await savedExpected(deps.kv, t)] as const)));
    return json(200, {
      ...configPayload([EAR], brainInfo(deps.brains), byTarget, (t) => CASE_TEXT.get(t) ?? refs[t] ?? null, (t) => expected[t] ?? null),
      needsKey: true,
    });
  }

  // Lo guardado, para bajarlo al repo con `npm run lab:pull`.
  if (req.method === 'GET' && url.pathname === '/api/saved') {
    const saved = await savedList(deps.kv);
    return json(200, {
      saved: await Promise.all(
        saved.map(async (k) => {
          const target = k.name.slice('audio:'.length);
          return { target, ...k.metadata, expected: await savedExpected(deps.kv, target) };
        }),
      ),
    });
  }
  if (req.method === 'GET' && url.pathname.startsWith('/api/saved/')) {
    const target = url.pathname.slice('/api/saved/'.length);
    if (!/^(gym|libre)-\d{3}$/.test(target)) throw new HttpError(400, 'El nombre debe ser gym-XXX o libre-XXX');
    const audio = await deps.kv.getWithMetadata<SavedMeta>(`audio:${target}`, 'arrayBuffer');
    if (!audio.value) throw new HttpError(404, `No hay ningún audio guardado como ${target}`);
    return new Response(audio.value, { headers: { 'content-type': audio.metadata?.mime ?? 'application/octet-stream', 'cache-control': 'no-store' } });
  }

  // El cerebro: de un texto (lo que entendió el oído, o el texto correcto) al registro.
  if (req.method === 'POST' && url.pathname === '/api/parse') {
    const r = await readJson<{ text?: string; brain?: string; target?: string; against?: unknown }>(req);
    const text = parseRequest(r);
    return json(200, await interpret(brainOrder(deps.brains, r.brain), text, resolveAgainst(r.target, r.against)));
  }

  if (req.method === 'POST' && url.pathname === '/api/audio') {
    const mime = (req.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
    const ext = audioExt(mime);
    const declared = Number(req.headers.get('content-length') ?? 0);
    if (declared > MAX_AUDIO_BYTES) throw new HttpError(413, 'El audio pesa más de 25 MB');
    const data = await req.arrayBuffer();
    if (data.byteLength > MAX_AUDIO_BYTES) throw new HttpError(413, 'El audio pesa más de 25 MB');
    if (data.byteLength === 0) throw new HttpError(400, 'El audio llegó vacío');
    const audioId = crypto.randomUUID();
    await deps.kv.put(tmpKey(audioId), data, { expirationTtl: TMP_TTL_S, metadata: { mime, ext } satisfies TmpMeta });
    return json(200, { audioId, bytes: data.byteLength });
  }

  if (req.method === 'POST' && url.pathname === '/api/run') {
    const r = await readJson<{ audioId: string; ear: string; variant: string; prompt?: string; reference?: string }>(req);
    if (r.ear !== EAR.id) throw new HttpError(400, `Oído desconocido: ${r.ear}`);
    const prompt = resolvePrompt(r.variant, r.prompt);
    const audio = await deps.kv.get(tmpKey(r.audioId), 'arrayBuffer');
    if (!audio) throw new HttpError(404, 'Ese audio ya no está en el servidor (dura 1 hora): vuelve a subirlo');

    const started = Date.now();
    // Mismos parámetros que packages/parser/src/stt/cloudflare-whisper.ts, para medir el oído de producción.
    const out = (await deps.ai.run(WHISPER_MODEL, {
      audio: toBase64(new Uint8Array(audio)),
      language: 'es',
      vad_filter: true,
      ...(prompt ? { initial_prompt: prompt } : {}),
    })) as { text?: string; transcription_info?: { duration?: number } };
    const text = (out.text ?? '').trim();
    return json(200, {
      ear: EAR.id,
      variant: r.variant,
      text,
      timing: { audio_s: out.transcription_info?.duration ?? 0, seconds: (Date.now() - started) / 1000, load_s: 0 },
      score: scoreAttempt(r.reference, text),
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/score') {
    return json(200, rescore(await readJson<{ target?: string; against?: unknown; log?: unknown }>(req)));
  }

  if (req.method === 'POST' && url.pathname === '/api/save') {
    const r = await readJson<{ audioId: string; target: string; reference?: string; expected?: unknown; overwrite?: boolean }>(req);
    const tmp = await deps.kv.getWithMetadata<TmpMeta>(tmpKey(r.audioId), 'arrayBuffer');
    if (!tmp.value || !tmp.metadata) throw new HttpError(404, 'Ese audio ya no está en el servidor (dura 1 hora): vuelve a subirlo');
    const existing = (await savedList(deps.kv)).find((k) => k.name === `audio:${r.target}`);
    const libreText = validateSave(r.target, r.reference, existing ? r.target : null, r.overwrite);
    const meta: SavedMeta = { mime: tmp.metadata.mime, ext: tmp.metadata.ext, reference: libreText, savedAt: new Date().toISOString() };
    const expected = validateExpected(r.target, r.expected);
    await deps.kv.put(`audio:${r.target}`, tmp.value, { metadata: meta });
    if (expected) await deps.kv.put(`expected:${r.target}`, new TextEncoder().encode(JSON.stringify(expected)).buffer as ArrayBuffer);
    return json(200, {
      saved: `Cloudflare KV: ${r.target}${meta.ext}${expected ? ' con su registro correcto' : ''} (npm run lab:pull lo baja al repo)`,
    });
  }

  throw new HttpError(404, 'No existe');
}

export async function handle(req: Request, deps: Deps): Promise<Response> {
  try {
    return await route(req, deps);
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.message });
    // Errores de Workers AI (cuota agotada, audio que no pudo decodificar) llegan tal cual.
    console.error(e);
    return json(502, { error: `Falló el oído: ${e instanceof Error ? e.message : String(e)}` });
  }
}
