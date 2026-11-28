// Reglas del laboratorio que comparten el servidor local (server.ts) y el Worker de Cloudflare (lab-web).
// Sin Node ni Cloudflare aquí: solo datos y funciones puras, para que las dos versiones midan y validen igual.
import { EXERCISES, GymLog } from '@palestra/catalog';
import { groundLog, gymVocabulary, parseWithFallback, validateGymLog, type GymParser } from '@palestra/parser';

import { GYM_CASES } from '../cases';
import { alignWords, termStats } from '../lab';
import { outcome, scoreCase } from '../score';
import { vocabVariants } from '../lab-variants';
import { wer } from '../wer';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

// Lo que pide grabar NEXT.md (paso 1). La página marca cuáles ya están guardados.
export const TARGETS = [
  ...['001', '004', '008', '009', '015', '017', '024', '026', '028', '029'].map((n) => `gym-${n}`),
  ...['001', '002', '003', '004', '005'].map((n) => `libre-${n}`),
];

export const MIME_EXT: Record<string, string> = {
  'audio/webm': '.webm',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/aac': '.aac',
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/flac': '.flac',
  'video/webm': '.webm', // algunos navegadores etiquetan así la grabación de solo audio
  'video/mp4': '.m4a',
};

export const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

const { variants } = vocabVariants();
const vocabulary = gymVocabulary();
export const CASE_TEXT = new Map(GYM_CASES.map((c) => [c.id, c.transcript]));
const CASE_EXPECTED = new Map(GYM_CASES.map((c) => [c.id, c.expected]));
export const VARIANTS = variants;

export interface EarInfo {
  id: string;
  label: string;
}

/** Extensión de archivo para un content-type de audio, o error 415. */
export function audioExt(contentType: string | null | undefined): string {
  const mime = (contentType ?? '').split(';')[0]!.trim().toLowerCase();
  const ext = MIME_EXT[mime];
  if (!ext) throw new HttpError(415, `Formato de audio no soportado: "${mime || 'sin tipo'}"`);
  return ext;
}

export interface BrainInfo {
  id: string;
  label: string;
}

export const brainInfo = (brains: GymParser[]): BrainInfo[] => brains.map((b) => ({ id: b.name, label: b.name }));

export function configPayload(
  ears: EarInfo[],
  brains: BrainInfo[],
  saved: Record<string, string>,
  referenceFor: (t: string) => string | null,
  /** El registro correcto que la persona guardó para un audio libre. */
  expectedFor: (t: string) => GymLog | null,
) {
  return {
    ears,
    brains,
    variants: VARIANTS,
    // Los alias van para que el buscador del editor encuentre "banca" o "jalón" aunque el nombre sea otro.
    exercises: EXERCISES.map((e) => ({ id: e.id, name: e.names.es, aliases: e.aliases })),
    cases: GYM_CASES.map((c) => ({ id: c.id, transcript: c.transcript, expected: c.expected })),
    // Los 15 de la lista y, después, los del día a día (libre-006 en adelante) que ya se guardaron.
    targets: [...TARGETS, ...Object.keys(saved).filter((id) => !TARGETS.includes(id)).sort()].map((id) => ({
      id,
      base: TARGETS.includes(id),
      saved: saved[id] ?? null,
      reference: referenceFor(id),
      expected: CASE_EXPECTED.get(id) ?? expectedFor(id),
    })),
    nextDaily: nextDaily(Object.keys(saved)),
  };
}

/** El siguiente nombre libre para una grabación del día a día: libre-006, libre-007… (los 5 primeros son de la lista). */
export function nextDaily(saved: string[]): string {
  const used = new Set(saved);
  for (let n = 6; n < 1000; n++) {
    const id = `libre-${String(n).padStart(3, '0')}`;
    if (!used.has(id)) return id;
  }
  throw new HttpError(409, 'Ya no quedan nombres libres');
}

/** El initial_prompt de una variante (A/B/C) o el texto que escribió la persona ("custom"). */
export function resolvePrompt(variant: string, custom: string | undefined): string {
  if (variant === 'custom') return custom ?? '';
  const v = VARIANTS.find((x) => x.id === variant);
  if (!v) throw new HttpError(400, `Variante desconocida: ${variant}`);
  return v.prompt;
}

export function scoreAttempt(reference: string | null | undefined, text: string) {
  const ref = reference?.trim();
  if (!ref) return null;
  return { wer: wer(ref, text), terms: termStats([{ reference: ref, hypothesis: text }], vocabulary), align: alignWords(ref, text) };
}

/** Valida un guardado; devuelve el texto correcto a guardar (null para casos gym, que ya lo tienen). */
export function validateSave(target: unknown, reference: unknown, existing: string | null, overwrite: unknown): string | null {
  if (typeof target !== 'string' || !/^(gym|libre)-\d{3}$/.test(target)) throw new HttpError(400, 'El nombre debe ser gym-XXX o libre-XXX');
  if (target.startsWith('gym-') && !CASE_TEXT.has(target)) throw new HttpError(400, `${target} no existe en cases.json`);
  const ref = typeof reference === 'string' ? reference.trim() : '';
  if (target.startsWith('libre-') && !ref) throw new HttpError(400, 'Un audio libre necesita el texto correcto: es lo que se compara');
  if (existing && overwrite !== true) throw new HttpError(409, `Ya existe ${existing}. Marca "reemplazar" si quieres cambiarlo`);
  return target.startsWith('libre-') ? ref : null;
}

/** Contra qué se compara lo que entendió el cerebro. */
export type AgainstSource =
  | 'case' // el registro esperado del caso gym-XXX
  | 'corrected' // el registro que la persona corrigió a mano
  | 'reference'; // lo que el mismo cerebro entiende del texto correcto: aísla el daño que hizo el oído

export interface Against {
  source: AgainstSource;
  log: GymLog;
}

/**
 * Decide contra qué comparar: el caso manda; si no hay caso, lo que mandó la página (ya corregido o sacado del
 * texto correcto). Lo que manda la página no se cree sin validar.
 */
export function resolveAgainst(target: unknown, sent: unknown): Against | null {
  const fromCase = typeof target === 'string' ? CASE_EXPECTED.get(target) : undefined;
  if (fromCase) return { source: 'case', log: fromCase };
  if (!sent || typeof sent !== 'object') return null;
  const { source, log } = sent as { source?: unknown; log?: unknown };
  if (source !== 'corrected' && source !== 'reference') throw new HttpError(400, 'against.source debe ser corrected o reference');
  const v = validateGymLog(log);
  if (!v.ok || v.warnings.length) throw new HttpError(400, `El registro de comparación no es válido: ${(v.ok ? v.warnings : v.errors).join('; ')}`);
  return { source, log: v.log };
}

/**
 * Pasa un texto por los cerebros como lo haría producción: el elegido primero (con un reintento) y los demás de
 * respaldo; valida, ancla el registro a lo que se dijo y, si hay contra qué, lo compara.
 */
export async function interpret(brains: GymParser[], text: string, against: Against | null, opts: { timeoutMs?: number } = {}) {
  const started = Date.now();
  const r = await parseWithFallback(brains, text, { timeoutMs: opts.timeoutMs ?? 20_000 });
  const grounded = r.ok ? groundLog(r.log, text) : null;
  const log = grounded?.log ?? null;
  return {
    brain: r.ok ? r.brain : (brains[0]?.name ?? null),
    text,
    seconds: (Date.now() - started) / 1000,
    raw: r.ok ? r.raw : null,
    log,
    errors: r.ok ? [] : [`Ningún cerebro dio un registro válido: ${r.reason}`],
    warnings: r.ok ? r.warnings : [],
    /** Lo que el anclaje cambió o dejó como pregunta. */
    notes: grounded?.notes ?? [],
    /** Por qué no respondió el primer cerebro a la primera. */
    fallback: r.ok ? r.fallbackReason : null,
    attempts: r.attempts,
    against: against?.source ?? null,
    score: against ? scoreCase(against.log, log) : null,
    outcome: against ? outcome(against.log, log) : null,
  };
}

/** Vuelve a comparar un registro ya interpretado, sin gastar otra llamada al cerebro (p. ej. tras corregir el correcto). */
export function rescore(r: { target?: unknown; against?: unknown; log?: unknown }) {
  const against = resolveAgainst(r.target, r.against);
  if (!against) throw new HttpError(400, 'No hay contra qué comparar');
  const parsed = r.log === null || r.log === undefined ? null : GymLog.safeParse(r.log);
  if (parsed && !parsed.success) throw new HttpError(400, 'log no es un registro válido');
  const log = parsed?.data ?? null;
  return { against: against.source, score: scoreCase(against.log, log), outcome: outcome(against.log, log) };
}

/** Los cerebros en el orden en que se prueban: el elegido primero y los demás de respaldo. */
export function brainOrder(brains: GymParser[], id: unknown): GymParser[] {
  if (!brains.length) throw new HttpError(400, 'Este laboratorio no tiene ningún cerebro configurado');
  if (id === undefined || id === null || id === '') return brains;
  const chosen = brains.find((b) => b.name === id);
  if (!chosen) throw new HttpError(400, `Cerebro desconocido: ${String(id)}`);
  return [chosen, ...brains.filter((b) => b !== chosen)];
}

export function parseRequest(r: { text?: unknown }): string {
  const text = typeof r.text === 'string' ? r.text.trim() : '';
  if (!text) throw new HttpError(400, 'No hay texto que interpretar');
  if (text.length > 8000) throw new HttpError(413, 'El texto es demasiado largo');
  return text;
}

/**
 * El registro correcto que acompaña a un audio libre al guardarlo (opcional). Los casos gym-XXX ya tienen el suyo.
 * Tiene que ser impecable: es contra lo que se va a medir.
 */
export function validateExpected(target: string, expected: unknown): GymLog | null {
  if (!target.startsWith('libre-') || expected === undefined || expected === null) return null;
  const v = validateGymLog(expected);
  if (!v.ok || v.warnings.length) throw new HttpError(400, `El registro correcto no es válido: ${(v.ok ? v.warnings : v.errors).join('; ')}`);
  return v.log;
}
