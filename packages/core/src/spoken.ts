// Dictar una serie entre respiros: «ocho con ochenta», «85 por 8», «doce», «igual», «treinta segundos», «al fallo».
// El teléfono oye (reconocimiento del sistema, sin nube ni cuota) y esto lo vuelve una serie. Es gramática, no IA:
// lo que no entiende con seguridad devuelve null y no toca nada.
//
// Convención del gym en español: «reps CON peso» y «peso POR reps». Las unidades dichas mandan sobre el orden.
import type { GymSet } from '@palestra/catalog';

import { plain } from './coach';
import { draftUpdateSet, toggleDone, type Draft } from './guided';
import { nextSetInOrder } from './supersets';

const UNITS: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26,
  veintisiete: 27, veintiocho: 28, veintinueve: 29,
};
const TENS: Record<string, number> = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const HUNDREDS: Record<string, number> = { cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500 };

type Token = number | string;

/** Las palabras de número se vuelven números: «ciento veinte y medio» → 120.5, «ochenta y cinco» → 85, «2.5» → 2.5. */
export function numberTokens(text: string): Token[] {
  const words = plain(text)
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[x×*]/g, ' por ')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .split(/[^a-z0-9.]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter(Boolean);
  const out: Token[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const next = words[i + 1];
    const last = out.at(-1);
    if (/^\d+(\.\d+)?$/.test(w)) out.push(Number(w));
    else if (w in HUNDREDS) out.push(HUNDREDS[w]!);
    else if (w in TENS) typeof last === 'number' && last % 100 === 0 && last >= 100 ? (out[out.length - 1] = last + TENS[w]!) : out.push(TENS[w]!);
    else if (w in UNITS) {
      // «ciento cinco»: se suma a la centena. «ochenta y cinco» se resuelve en la «y».
      if (typeof last === 'number' && last >= 100 && last % 100 === 0) out[out.length - 1] = last + UNITS[w]!;
      else out.push(UNITS[w]!);
    } else if (w === 'y' && typeof last === 'number' && next) {
      if (next === 'medio' || next === 'media') {
        out[out.length - 1] = last + 0.5;
        i++;
      } else if (next in UNITS && UNITS[next]! < 10 && last % 10 === 0 && last >= 30) {
        out[out.length - 1] = last + UNITS[next]!;
        i++;
      } else out.push(w);
    } else if ((w === 'punto' || w === 'coma') && typeof last === 'number' && next && (next in UNITS || /^\d$/.test(next))) {
      out[out.length - 1] = last + (next in UNITS ? UNITS[next]! : Number(next)) / 10;
      i++;
    } else out.push(w);
  }
  return out;
}

export type Spoken =
  /** Una serie hecha, con lo que cambió respecto de lo planeado. Vacío: «igual», tal como estaba. */
  | { kind: 'set'; patch: Partial<GymSet> }
  /** Saltar el descanso. */
  | { kind: 'skip' }
  /** Desmarcar la última serie. */
  | { kind: 'undo' };

const SAME = new Set(['igual', 'mismo', 'misma', 'lista', 'listo', 'hecha', 'hecho', 'ya', 'va', 'siguiente']);
const SKIP = new Set(['saltar', 'salta', 'saltalo', 'sigue', 'vamos']);
const UNDO = new Set(['deshacer', 'deshaz', 'borra', 'borrar', 'corrige', 'quita']);
const KG = new Set(['kg', 'kilo', 'kilos', 'kilogramos']);
const LB = new Set(['lb', 'lbs', 'libra', 'libras']);
const REPS = new Set(['rep', 'reps', 'repeticion', 'repeticiones', 'veces']);
const SECONDS = new Set(['s', 'seg', 'segundo', 'segundos']);
const MINUTES = new Set(['min', 'minuto', 'minutos']);

const okReps = (n: number) => Number.isInteger(n) && n >= 1 && n <= 100;
const okWeight = (n: number) => n >= 0 && n <= 600;

/** Lo dicho como serie u orden, o null si no se entendió con seguridad. */
export function parseSpokenSet(text: string): Spoken | null {
  const tokens = numberTokens(text);
  if (!tokens.length || tokens.length > 12) return null;
  const words = tokens.filter((t): t is string => typeof t === 'string');
  if (!tokens.some((t) => typeof t === 'number')) {
    if (words.some((w) => UNDO.has(w))) return { kind: 'undo' };
    if (words.some((w) => SKIP.has(w))) return { kind: 'skip' };
    if (words.some((w) => SAME.has(w))) return { kind: 'set', patch: words.includes('fallo') ? { to_failure: true } : {} };
    return words.includes('fallo') ? { kind: 'set', patch: { to_failure: true } } : null;
  }

  const patch: Partial<GymSet> = {};
  /** Los números que nadie etiquetó, con la palabra que los une al anterior. */
  const bare: { n: number; link: string | null }[] = [];
  let link: string | null = null;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (typeof t === 'string') {
      if (t === 'fallo') patch.to_failure = true;
      else if (t === 'con' || t === 'por' || t === 'de' || t === 'a') link = t;
      continue;
    }
    const prev = tokens[i - 1];
    const next = tokens[i + 1];
    if (typeof prev === 'string' && (prev === 'rpe' || prev === 'esfuerzo')) {
      if (t < 1 || t > 10) return null;
      patch.rpe = t;
    } else if (typeof next === 'string' && KG.has(next)) Object.assign(patch, { weight: t, unit: 'kg' });
    else if (typeof next === 'string' && LB.has(next)) Object.assign(patch, { weight: t, unit: 'lb' });
    else if (typeof next === 'string' && REPS.has(next)) patch.reps = t;
    else if (typeof next === 'string' && SECONDS.has(next)) patch.duration_s = t;
    else if (typeof next === 'string' && MINUTES.has(next)) patch.duration_s = t * 60;
    else bare.push({ n: t, link });
    link = null;
  }
  // «ocho con mil»: quedó un «con» sin su número. Mejor no adivinar.
  if (link !== null) return null;
  // «3 de 8» son series de reps, no una serie: aquí se dicta de una en una.
  if (bare.some((b) => b.link === 'de')) return null;
  if (bare.length > 2) return null;

  const [a, b] = bare;
  if (a && b) {
    if (patch.reps !== undefined || patch.weight !== undefined) return null;
    const repsFirst = b.link === 'con' || (b.link !== 'por' && okReps(a.n) && a.n <= 30);
    const [reps, weight] = repsFirst ? [a.n, b.n] : [b.n, a.n];
    Object.assign(patch, { reps, weight });
  } else if (a) {
    // Un número suelto es lo que falta: las reps, o el peso si las reps ya se dijeron.
    if (patch.reps === undefined && patch.duration_s === undefined) patch.reps = a.n;
    else if (patch.weight === undefined && patch.duration_s === undefined) patch.weight = a.n;
    else return null;
  }
  if (patch.reps !== undefined && !okReps(patch.reps)) return null;
  if (patch.weight !== undefined && !okWeight(patch.weight)) return null;
  if (patch.duration_s !== undefined && (patch.duration_s <= 0 || patch.duration_s > 3600)) return null;
  return { kind: 'set', patch };
}

/** La próxima serie sin marcar: [ejercicio, serie], o null si ya no queda. */
export function nextSet(d: Draft): [number, number] | null {
  return nextSetInOrder(d);
}

/** La última serie marcada, para deshacer. */
function lastDone(d: Draft): [number, number] | null {
  for (let i = d.done.length - 1; i >= 0; i--) {
    const j = d.done[i]!.lastIndexOf(true);
    if (j !== -1) return [i, j];
  }
  return null;
}

/**
 * Aplica lo dicho al entreno: marca la próxima serie con lo que cambió, o desmarca la última.
 * `marked` dice qué serie se marcó (para arrancar el descanso). Si no hay nada que hacer, devuelve el mismo borrador.
 */
export function applySpoken(d: Draft, s: Spoken): { draft: Draft; marked: [number, number] | null } {
  if (s.kind === 'skip') return { draft: d, marked: null };
  if (s.kind === 'undo') {
    const at = lastDone(d);
    return { draft: at ? toggleDone(d, at[0], at[1]) : d, marked: null };
  }
  const at = nextSet(d);
  if (!at) return { draft: d, marked: null };
  const [i, j] = at;
  const current = d.log.exercises[i]!.sets[j]!;
  const patch = { ...s.patch };
  // Un peso sin unidad hereda la de la serie (o la del ejercicio); sin ninguna, kilos.
  if (patch.weight !== undefined && !patch.unit) patch.unit = current.unit ?? d.log.exercises[i]!.sets.find((x) => x.unit)?.unit ?? 'kg';
  const updated = Object.keys(patch).length ? draftUpdateSet(d, i, j, patch) : d;
  return { draft: toggleDone(updated, i, j), marked: at };
}
