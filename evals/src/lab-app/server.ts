// App del laboratorio de oído (versión local, con Whisper en tu máquina): grabas, eliges oído y vocabulario,
// ves qué entendió y qué falló, y guardas el audio con su texto correcto en evals/audio/gym.
// La versión en la nube (evals/lab-web) sirve la misma página con la misma API y las mismas reglas (core.ts).
// Uso: npm run lab:app [-- --host 0.0.0.0 --port 5174]
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { GymLog } from '@palestra/catalog';
import { cloudflareParser, geminiParser, type GymParser } from '@palestra/parser';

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
} from './core';
import { localWhisperEars } from './ears';
import { WhisperWorker } from './whisper';

const evalsDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const labDir = join(evalsDir, 'lab-stt');
const tmpDir = join(labDir, 'data', 'tmp');
const audioDir = join(evalsDir, 'audio', 'gym');
const runsLog = join(evalsDir, 'results', 'lab-app-runs.jsonl');
const pageFile = join(dirname(fileURLToPath(import.meta.url)), 'index.html');

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? (process.argv[i + 1] ?? fallback) : fallback;
};
const HOST = arg('host', '127.0.0.1');
const PORT = Number(arg('port', '5174'));
const AUDIO_EXTS = new Set(['.m4a', '.mp3', '.wav', '.ogg', '.flac', '.aac']);

mkdirSync(tmpDir, { recursive: true });
mkdirSync(dirname(runsLog), { recursive: true });

const worker = new WhisperWorker(labDir);
const ears = localWhisperEars(worker);

// Cerebros: los que tengan claves en evals/.env.local (las mismas del banco de pruebas). Sin claves, la app solo oye.
const envFile = join(evalsDir, '.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);
const { GEMINI_API_KEY, GEMINI_MODEL, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN } = process.env;
const brains: GymParser[] = [
  ...(GEMINI_API_KEY ? [geminiParser({ apiKey: GEMINI_API_KEY, model: GEMINI_MODEL ?? 'gemini-3.5-flash-lite' })] : []),
  ...(CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_API_TOKEN
    ? [cloudflareParser({ accountId: CLOUDFLARE_ACCOUNT_ID, apiToken: CLOUDFLARE_API_TOKEN, model: '@cf/openai/gpt-oss-120b' })]
    : []),
];

function savedTargets(): Record<string, string> {
  if (!existsSync(audioDir)) return {};
  const out: Record<string, string> = {};
  for (const f of readdirSync(audioDir)) if (AUDIO_EXTS.has(extname(f).toLowerCase())) out[f.slice(0, -extname(f).length)] = f;
  return out;
}

function referenceFor(target: string): string | null {
  if (CASE_TEXT.has(target)) return CASE_TEXT.get(target)!;
  const txt = join(audioDir, `${target}.txt`);
  return existsSync(txt) ? readFileSync(txt, 'utf-8').trim() : null;
}

function expectedFor(target: string): GymLog | null {
  const file = join(audioDir, `${target}.json`);
  if (!existsSync(file)) return null;
  const parsed = GymLog.safeParse(JSON.parse(readFileSync(file, 'utf-8')));
  return parsed.success ? parsed.data : null;
}

async function body(req: IncomingMessage, limit: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new HttpError(413, `El audio pesa más de ${limit / 1024 / 1024} MB`);
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

async function json<T>(req: IncomingMessage): Promise<T> {
  try {
    return JSON.parse((await body(req, 1024 * 1024)).toString('utf-8')) as T;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(400, 'El cuerpo no es JSON válido');
  }
}

function tmpAudio(audioId: unknown): string {
  if (typeof audioId !== 'string' || !/^[0-9a-f-]{36}\.[a-z0-9]{2,4}$/.test(audioId)) throw new HttpError(400, 'audioId inválido');
  const path = join(tmpDir, audioId);
  if (!existsSync(path)) throw new HttpError(404, 'Ese audio ya no está en el servidor: vuelve a subirlo');
  return path;
}

function send(res: ServerResponse, status: number, data: unknown, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data));
}

async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://x');

  if (req.method === 'GET' && url.pathname === '/') {
    return send(res, 200, readFileSync(pageFile), 'text/html; charset=utf-8');
  }

  if (req.method === 'GET' && url.pathname === '/api/config') {
    return send(res, 200, { ...configPayload(ears, brainInfo(brains), savedTargets(), referenceFor, expectedFor), needsKey: false });
  }

  // 1) Subir el audio una vez. 2) Correrlo con tantas combinaciones como quieras sin volver a subirlo.
  if (req.method === 'POST' && url.pathname === '/api/audio') {
    const ext = audioExt(req.headers['content-type']);
    const data = await body(req, MAX_AUDIO_BYTES);
    if (data.length === 0) throw new HttpError(400, 'El audio llegó vacío');
    const audioId = `${randomUUID()}${ext}`;
    writeFileSync(join(tmpDir, audioId), data);
    return send(res, 200, { audioId, bytes: data.length });
  }

  if (req.method === 'POST' && url.pathname === '/api/run') {
    const r = await json<{ audioId: string; ear: string; variant: string; prompt?: string; reference?: string }>(req);
    const path = tmpAudio(r.audioId);
    const ear = ears.find((e) => e.id === r.ear);
    if (!ear) throw new HttpError(400, `Oído desconocido: ${r.ear}`);
    const prompt = resolvePrompt(r.variant, r.prompt);

    const out = await ear.transcribe(path, prompt);
    const result = {
      ear: ear.id,
      variant: r.variant,
      text: out.text,
      timing: { audio_s: out.audio_s, seconds: out.seconds, load_s: out.load_s },
      score: scoreAttempt(r.reference, out.text),
    };
    // Cada intento queda anotado, para analizarlo después con calma.
    const reference = r.reference?.trim() || null;
    appendFileSync(runsLog, `${JSON.stringify({ at: new Date().toISOString(), audioId: r.audioId, reference, ...result, prompt })}\n`);
    return send(res, 200, result);
  }

  if (req.method === 'POST' && url.pathname === '/api/parse') {
    const r = await json<{ text?: string; brain?: string; target?: string; against?: unknown }>(req);
    const text = parseRequest(r);
    const result = await interpret(brainOrder(brains, r.brain), text, resolveAgainst(r.target, r.against));
    appendFileSync(runsLog, `${JSON.stringify({ at: new Date().toISOString(), kind: 'parse', target: r.target ?? null, ...result })}\n`);
    return send(res, 200, result);
  }

  if (req.method === 'POST' && url.pathname === '/api/score') {
    return send(res, 200, rescore(await json<{ target?: string; against?: unknown; log?: unknown }>(req)));
  }

  if (req.method === 'POST' && url.pathname === '/api/save') {
    const r = await json<{ audioId: string; target: string; reference?: string; expected?: unknown; overwrite?: boolean }>(req);
    const path = tmpAudio(r.audioId);
    const existing = savedTargets()[r.target] ?? null;
    const libreText = validateSave(r.target, r.reference, existing, r.overwrite);
    const expected = validateExpected(r.target, r.expected);

    mkdirSync(audioDir, { recursive: true });
    await worker.convert(path, join(audioDir, `${r.target}.ogg`));
    // Si había otro formato (gym-001.m4a), se borra: dos archivos con el mismo nombre serían dos clips en run-audio.ts.
    if (existing && existing !== `${r.target}.ogg`) unlinkSync(join(audioDir, existing));
    if (libreText) writeFileSync(join(audioDir, `${r.target}.txt`), `${libreText}\n`);
    if (expected) writeFileSync(join(audioDir, `${r.target}.json`), `${JSON.stringify(expected, null, 2)}\n`);
    return send(res, 200, { saved: `evals/audio/gym/${r.target}.ogg${expected ? ' con su registro correcto' : ''}` });
  }

  throw new HttpError(404, 'No existe');
}

const server = createServer((req, res) => {
  route(req, res).catch((e: unknown) => {
    const status = e instanceof HttpError ? e.status : 500;
    if (status === 500) console.error(e);
    send(res, status, { error: e instanceof Error ? e.message : String(e) });
  });
});

await worker.ready;
server.listen(PORT, HOST, () => {
  console.log(`Laboratorio de oído en http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  if (HOST === '0.0.0.0') console.log('Escuchando en toda la red local: cualquiera en tu wifi puede abrirlo.');
});
process.on('SIGINT', () => {
  worker.stop();
  process.exit(0);
});
