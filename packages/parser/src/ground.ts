// Anclaje al texto: lo que diga el modelo solo entra como seguro si sale de lo que la persona dijo.
// No inventa nada nuevo: quita campos que no se dijeron, marca como dudoso lo que no se puede comprobar y anota en
// `unknown` los ejercicios que se nombraron con números pero no quedaron en el registro. La app pregunta lo dudoso.
import { EXERCISES, normalizeTerm, VOICE_EXERCISES, type GymExerciseEntry, type GymLog, type GymSet } from '@palestra/catalog';

import type { UserAlias } from './types';

export interface GroundResult {
  log: GymLog;
  /** Qué se cambió y por qué, en palabras, para mostrarlo al confirmar. Vacío si todo cuadra con el texto. */
  notes: string[];
}

// ---------- palabras ----------

/**
 * Clave "de oído" de una palabra: minúsculas, sin acentos y con las letras que suenan igual unificadas, para que
 * «pres» encuentre «press» y «ombro» encuentre «hombro». También quita el plural.
 */
export function soundKey(word: string): string {
  let w = normalizeTerm(word)
    .replace(/ch/g, '#')
    .replace(/h/g, '')
    .replace(/#/g, 'ch')
    .replace(/ll/g, 'y')
    .replace(/v/g, 'b')
    .replace(/z/g, 's')
    .replace(/c([ei])/g, 's$1')
    .replace(/qu/g, 'k')
    .replace(/c(?!h)/g, 'k')
    .replace(/(.)\1+/g, '$1');
  if (w.length > 4 && /[lnrds]es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s')) w = w.slice(0, -1);
  return w;
}

interface Token {
  /** Tal como quedó tras normalizar (sin acentos, minúsculas). */
  text: string;
  key: string;
}

function tokenize(text: string): Token[] {
  return normalizeTerm(text)
    .replace(/(\d)\s*x\s*(\d)/g, '$1 x $2')
    .replace(/(\d)\s*%/g, '$1 %')
    .replace(/[^\p{L}\p{N}.,%\s-]/gu, ' ')
    .split(/[\s-]+|(?<!\d)[.,]|[.,](?!\d)/)
    .filter(Boolean)
    .map((t) => ({ text: t, key: soundKey(t) }));
}

// ---------- números ----------

const UNITS: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18,
  diecinueve: 19, veinte: 20, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50,
  sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  fifteen: 15, twenty: 20, thirty: 30,
};
/** Palabras que casi siempre son artículo y no cantidad: cuentan para comprobar, no para "sobra un número". */
const ARTICLES = new Set(['un', 'uno', 'una', 'one']);
const TIME_WORDS = new Set(['minuto', 'minutos', 'min', 'segundo', 'segundos', 'seg', 'hora', 'horas', 'minute', 'minutes', 'seconds']);
const CORRECTION = ['no espera', 'perdon', 'mejor dicho', 'bueno', 'fueron', 'digo', 'corrijo', 'me equivoque', 'no no'];

interface NumberToken {
  pos: number;
  /** Valores que puede representar: "3,200" puede ser 3, 200 o 3200 (el oído suele pegar números). */
  values: number[];
  article: boolean;
}

function numbersIn(tokens: Token[]): NumberToken[] {
  const out: NumberToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!.text;
    let values: number[] = [];
    if (/^\d+([.,]\d+)?$/.test(t)) {
      const [a, b] = t.split(/[.,]/);
      values = b === undefined ? [Number(a)] : [Number(`${a}.${b}`), Number(`${a}${b}`), Number(a), Number(b)];
    } else if (t in UNITS) {
      let v = UNITS[t]!;
      // "treinta y cinco", "ciento veinte"
      if (v >= 30 && v < 100 && tokens[i + 1]?.text === 'y' && (UNITS[tokens[i + 2]?.text ?? ''] ?? 99) < 10) {
        v += UNITS[tokens[i + 2]!.text]!;
        i += 2;
      } else if (v >= 100 && (UNITS[tokens[i + 1]?.text ?? ''] ?? 100) < 100) {
        v += UNITS[tokens[i + 1]!.text]!;
        i += 1;
      }
      values = [v];
    } else continue;
    // "82 y medio"
    if (tokens[i + 1]?.text === 'y' && tokens[i + 2]?.text === 'medio') values = [...values, ...values.map((v) => v + 0.5)];
    out.push({ pos: i, values, article: ARTICLES.has(t) });
  }
  return out;
}

/** Todos los valores que el texto sostiene: lo dicho, minutos en segundos, horas en minutos y porcentajes de un peso. */
function groundedValues(text: string, nums: NumberToken[]): Set<number> {
  const said = new Set(nums.flatMap((n) => n.values));
  const ok = new Set<number>(said);
  for (const v of said) {
    ok.add(v * 60);
    ok.add(v * 60 + 15);
    ok.add(v * 60 + 30);
  }
  const t = normalizeTerm(text);
  if (/media hora/.test(t)) ok.add(30);
  if (/(una|1) hora/.test(t)) ok.add(60);
  if (/hora y cuarto/.test(t)) ok.add(75);
  if (/hora y media/.test(t)) ok.add(90);
  if (/medio minuto/.test(t)) ok.add(30);
  if (/%|por ciento|porciento/.test(t)) {
    const pcts = [...said].filter((p) => p > 0 && p <= 100);
    for (const p of pcts) for (const w of said) for (const step of [0.5, 1, 2.5]) ok.add(Math.round((w * p) / 100 / step) * step);
  }
  return ok;
}

// ---------- ejercicios mencionados ----------

interface Mention {
  id: string;
  pos: number;
  len: number;
  text: string;
}

interface Term {
  id: string;
  term: string;
  keys: string[];
}

const toTerms = (pairs: { id: string; term: string }[]): Term[] =>
  pairs.map(({ id, term }) => ({ id, term, keys: tokenize(term).map((t) => t.key) })).filter((t) => t.keys.length > 0);
const longestFirst = (terms: Term[]) => terms.sort((a, b) => b.keys.length - a.keys.length);

const TERMS = longestFirst(toTerms(VOICE_EXERCISES.flatMap((e) => [e.names.es, e.names.en, ...e.aliases].map((term) => ({ id: e.id, term })))));

/**
 * Ejercicios nombrados en el texto, del nombre más largo al más corto y sin solaparse.
 * `aliases` son las formas de decir de quien habla: lo que nombra así también cuenta como nombrado.
 */
export function mentionedExercises(text: string, aliases: UserAlias[] = []): Mention[] {
  const terms = aliases.length ? longestFirst([...TERMS, ...toTerms(aliases.map((a) => ({ id: a.exercise_id, term: a.term })))]) : TERMS;
  const tokens = tokenize(text);
  const taken = new Array<boolean>(tokens.length).fill(false);
  const found: Mention[] = [];
  for (const { id, term, keys } of terms) {
    for (let i = 0; i + keys.length <= tokens.length; i++) {
      if (keys.some((k, j) => tokens[i + j]!.key !== k || taken[i + j])) continue;
      taken.fill(true, i, i + keys.length);
      found.push({ id, pos: i, len: keys.length, text: tokens.slice(i, i + keys.length).map((t) => t.text).join(' ') });
    }
    // El oído a veces pega las palabras: «hipthrust», «trasnuca».
    if (keys.length > 1) {
      const glued = soundKey(normalizeTerm(term).replace(/[^\p{L}\p{N}]/gu, ''));
      tokens.forEach((tk, i) => {
        if (!taken[i] && tk.key === glued) {
          taken[i] = true;
          found.push({ id, pos: i, len: 1, text: tk.text });
        }
      });
    }
  }
  return found.sort((a, b) => a.pos - b.pos);
}

// ---------- reglas de campos ----------

const has = (t: string, re: RegExp) => re.test(t);
const SET_TYPE_WORDS: Record<NonNullable<GymSet['set_type']>, RegExp> = {
  warmup: /calent|warm/,
  working: /\bworking\b|\befectiva/,
  top: /\btop\b/,
  backoff: /back ?-?off/,
  drop: /\bdrop/,
  amrap: /amrap/,
  myo: /\bmyo/,
  cluster: /cluster/,
};

const NAME = new Map(EXERCISES.map((e) => [e.id, e.names.es]));

// Zonas del cuerpo que no son el nombre de un ejercicio del catálogo. «Hice hombro y pecho» dice qué se entrenó,
// no qué ejercicios: no se registra nada y la app pregunta.
const ZONES = new Set(
  ['hombro', 'pecho', 'espalda', 'pierna', 'brazo', 'triceps', 'tricep', 'biceps', 'bicep', 'gluteo', 'abdomen', 'core',
    'cuadriceps', 'dorsal', 'lumbar', 'antebrazo', 'shoulder', 'chest', 'back', 'leg', 'arm'].map(soundKey),
);
const FILLER = new Set(['el', 'la', 'los', 'las', 'mi', 'mis', 'de', 'y', 'e', 'un', 'una', 'unos', 'unas', 'tambien', 'hice', 'mucho', 'poco'].map(soundKey));

/** True si el texto solo nombra zonas del cuerpo («los tríceps», «mi hombro»). */
export function onlyZones(text: string): boolean {
  const keys = tokenize(text).map((t) => t.key).filter((k) => !FILLER.has(k));
  return keys.length > 0 && keys.every((k) => ZONES.has(k));
}

/** `aliases`: las formas de decir de quien habla. Lo nombrado con una de ellas no queda como dudoso. */
export function groundLog(log: GymLog, transcript: string, aliases: UserAlias[] = []): GroundResult {
  const t = normalizeTerm(transcript).replace(/[^\p{L}\p{N}%\s-]/gu, ' ').replace(/\s+/g, ' ');
  const tokens = tokenize(transcript);
  const nums = numbersIn(tokens);
  const okValues = groundedValues(transcript, nums);
  const mentions = mentionedExercises(transcript, aliases);
  const notes: string[] = [];
  const doubts = new Map<number, string[]>();
  const doubt = (i: number, why: string) => doubts.set(i, [...(doubts.get(i) ?? []), why]);

  const said = {
    rpe: has(t, /\brpe\b/),
    rir: has(t, /\brir\b|en reserva|in reserve/),
    tempo: has(t, /\btempo\b/),
    fail: has(t, /fallo|fallar|failure/),
    perSide: has(t, /(por|cada|en cada) (lado|mano|brazo|pierna|mancuerna)|(per|each) (side|hand|arm|leg|dumbbell)/),
    lb: has(t, /libra|\blbs?\b|pound/),
  };

  const exercises: GymExerciseEntry[] = log.exercises.map((e, i) => {
    const name = NAME.get(e.exercise_id) ?? e.exercise_id;
    const strip = (field: string) => notes.push(`${name}: quité «${field}», no se dijo`);
    const sets = e.sets.map((s) => {
      const out: GymSet = { ...s };
      if (out.rpe !== undefined && !said.rpe) {
        delete out.rpe;
        strip('RPE');
      }
      if (out.rir !== undefined && !said.rir) {
        delete out.rir;
        strip('RIR');
      }
      if (out.tempo !== undefined && !said.tempo) {
        delete out.tempo;
        strip('tempo');
      }
      if (out.set_type !== undefined && !SET_TYPE_WORDS[out.set_type].test(t)) {
        delete out.set_type;
        strip('tipo de serie');
      }
      if (out.to_failure && !said.fail) {
        delete out.to_failure;
        strip('al fallo');
      }
      if (out.per_side && !said.perSide) {
        delete out.per_side;
        strip('por lado');
      }
      if (out.unit === 'lb' && !said.lb) {
        out.unit = 'kg';
        notes.push(`${name}: cambié libras por kilos, no se dijo la unidad`);
      }
      return out;
    });
    // Notas repetidas por cada serie no ayudan: se dejan una vez.
    if (!mentions.some((m) => m.id === e.exercise_id)) doubt(i, 'no se nombró tal cual');
    if (sets.some((s) => s.reps === undefined && s.duration_s === undefined && s.weight === undefined && !s.to_failure)) {
      doubt(i, 'tiene una serie sin datos');
    }
    for (const s of sets) {
      for (const [label, v] of [
        ['reps', s.reps],
        ['peso', s.weight],
        ['segundos', s.duration_s],
        ['RIR', s.rir],
        ['RPE', s.rpe],
      ] as const) {
        if (v !== undefined && !okValues.has(v)) doubt(i, `${label} ${v} no se dijo`);
      }
    }
    return { ...e, sets };
  });

  let sessionRpe = log.session_rpe;
  if (sessionRpe !== undefined && !okValues.has(sessionRpe)) {
    notes.push(`quité el esfuerzo de la sesión (${sessionRpe}): no se dijo ese número`);
    sessionRpe = undefined;
  }
  let durationMin = log.duration_min;
  if (durationMin !== undefined && !okValues.has(durationMin)) {
    notes.push(`quité la duración (${durationMin} min): no se dijo`);
    durationMin = undefined;
  }

  // Números dichos que no quedaron en ningún lado: algo se perdió o se puso en otro campo.
  const used = new Set<number>();
  const add = (v: number | undefined) => v !== undefined && used.add(v);
  add(sessionRpe);
  add(durationMin);
  for (const e of exercises) {
    used.add(e.sets.length);
    let run = 1;
    for (let k = 0; k < e.sets.length; k++) {
      const s = e.sets[k]!;
      [s.reps, s.weight, s.duration_s, s.rir, s.rpe].forEach(add);
      if (s.duration_s !== undefined) used.add(s.duration_s / 60);
      if (s.weight !== undefined) used.add(Math.floor(s.weight));
      if (k > 0 && JSON.stringify(s) === JSON.stringify(e.sets[k - 1])) run++;
      else run = 1;
      used.add(run);
    }
    // Series agrupadas por tipo: "dos back-offs".
    const byType = new Map<string, number>();
    for (const s of e.sets) if (s.set_type) byType.set(s.set_type, (byType.get(s.set_type) ?? 0) + 1);
    byType.forEach((n) => used.add(n));
    for (const s of e.sets) s.tempo?.split(/\D+/).forEach((d) => d && used.add(Number(d)));
  }
  if (durationMin !== undefined) [durationMin / 60, (durationMin - 15) / 60, (durationMin - 30) / 60].forEach((v) => used.add(v));
  const percent = /%|por ciento|porciento/.test(t);
  const unknownText = log.unknown.map((u) => normalizeTerm(u.text)).join(' ');
  for (const n of nums) {
    if (n.article || n.values.some((v) => used.has(v))) continue;
    const next = tokens[n.pos + 1]?.text ?? '';
    if (TIME_WORDS.has(next)) continue; // "20 minutos de caminadora": la actividad va a desconocidos
    if (percent && n.values.some((v) => v <= 100)) continue;
    const after = tokens.slice(n.pos + 1, n.pos + 7).map((x) => x.text).join(' ');
    if (CORRECTION.some((c) => after.includes(c))) continue; // "180, no espera, fueron 170"
    if (unknownText && n.values.some((v) => unknownText.includes(String(v)))) continue;
    const owner = [...mentions].reverse().find((m) => m.pos < n.pos);
    const i = owner ? exercises.findIndex((e) => e.exercise_id === owner.id) : exercises.length ? 0 : -1;
    const shown = tokens[n.pos]!.text;
    if (i >= 0) doubt(i, `el ${shown} que se dijo no quedó en el registro`);
    else notes.push(`el ${shown} que se dijo no quedó en el registro`);
  }

  for (const [i, whys] of doubts) {
    const e = exercises[i]!;
    if (e.confidence !== 'doubtful') exercises[i] = { ...e, confidence: 'doubtful' };
  }

  // Un ejercicio que no se nombró y no tiene ningún número es pura deducción (casi siempre de una zona): no se guarda.
  const dropped = new Set<number>();
  exercises.forEach((e, i) => {
    const hasData = e.sets.some((s) => s.reps !== undefined || s.duration_s !== undefined || s.weight !== undefined || s.to_failure);
    if (!hasData && !mentions.some((m) => m.id === e.exercise_id)) {
      dropped.add(i);
      notes.push(`${NAME.get(e.exercise_id) ?? e.exercise_id}: lo quité, no se nombró ni tiene números`);
    }
  });
  const kept = exercises.filter((_, i) => !dropped.has(i));
  for (const [i, whys] of doubts) {
    if (!dropped.has(i)) notes.push(`${NAME.get(exercises[i]!.exercise_id) ?? exercises[i]!.exercise_id}: dudoso, ${[...new Set(whys)].join('; ')}`);
  }

  const zones = log.unknown.filter((u) => onlyZones(u.text));
  if (zones.length) notes.push(`zonas sin ejercicio: ${zones.map((z) => z.text).join(', ')}`);

  // Ejercicios nombrados con números cerca que no quedaron en el registro ni en desconocidos.
  const unknown = log.unknown.filter((u) => !onlyZones(u.text));
  const inLog = new Set(kept.map((e) => e.exercise_id));
  const unknownKeys = unknown.map((u) => tokenize(u.text).map((x) => x.key).join(' '));
  for (const m of mentions) {
    if (inLog.has(m.id)) continue;
    const mKey = tokenize(m.text).map((x) => x.key).join(' ');
    if (unknownKeys.some((k) => k.includes(mKey))) continue;
    const nearNumber = nums.some((n) => n.pos >= m.pos + m.len && n.pos <= m.pos + m.len + 4);
    if (m.len === 1 && !nearNumber) continue; // "estoy muerto" no es peso muerto
    unknown.push({ text: m.text, guess: `${NAME.get(m.id)}: se dijo, pero no quedó en el registro` });
    notes.push(`«${m.text}» se dijo pero no quedó en el registro`);
  }

  const out: GymLog = { ...log, exercises: kept, unknown };
  if (sessionRpe === undefined) delete out.session_rpe;
  else out.session_rpe = sessionRpe;
  if (durationMin === undefined) delete out.duration_min;
  else out.duration_min = durationMin;
  return { log: out, notes: [...new Set(notes)] };
}
