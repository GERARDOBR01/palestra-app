// La línea de cierre después de guardar: «Tercera sesión de la semana. Press banca: 5 kg más que la última vez.»
// Una línea, no un reporte (docs/ESENCIA.md). Solo dice lo que mejoró; si nada mejoró, no dice nada de eso.
import type { GymSet } from '@palestra/catalog';

import { exerciseName } from './confirm';
import { sameWeek } from './dates';
import { isWeightRecord, type ExerciseSession } from './records';
import { LB_TO_KG, loadLabel, loadMode, setKg } from './weight';

export interface LoggedSession {
  /** Fecha local, YYYY-MM-DD. */
  date: string;
  exercises: { exercise_id: string; sets: GymSet[] }[];
  /** Cuánto duró, si se sabe. */
  minutes?: number;
}

const ORDINALS = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima'];
/** Medios kilos o medias libras: lo que de verdad se puede cargar. */
const roundHalf = (n: number) => Math.round(n * 2) / 2;
const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
const reps = (n: number) => `${n} ${n === 1 ? 'rep' : 'reps'}`;

type Best =
  | { kind: 'weight'; value: number; unit: 'kg' | 'lb'; kg: number; perSide: boolean; label: string; reps?: number }
  | { kind: 'reps'; reps: number }
  | { kind: 'duration'; seconds: number };

/** La mejor serie: la de más peso (y sus reps), o la de más reps sin peso, o la más larga por tiempo. El peso, en la cuenta del ejercicio. */
function best(sets: GymSet[], exerciseId?: string): Best | null {
  const weighted = sets.filter((s): s is GymSet & { weight: number; unit: 'kg' | 'lb' } => s.weight !== undefined && s.unit !== undefined);
  if (weighted.length) {
    const kgOf = (s: GymSet) => setKg(s, exerciseId);
    const top = weighted.reduce((a, b) => (kgOf(b) > kgOf(a) ? b : a));
    const kg = kgOf(top);
    const topReps = Math.max(0, ...weighted.filter((s) => kgOf(s) === kg).map((s) => s.reps ?? 0));
    const label = loadLabel(top, exerciseId);
    return { kind: 'weight', value: top.weight, unit: top.unit, kg, perSide: !!top.per_side, label, ...(topReps ? { reps: topReps } : {}) };
  }
  const maxReps = Math.max(0, ...sets.map((s) => s.reps ?? 0));
  if (maxReps) return { kind: 'reps', reps: maxReps };
  const maxSeconds = Math.max(0, ...sets.map((s) => s.duration_s ?? 0));
  if (maxSeconds) return { kind: 'duration', seconds: maxSeconds };
  return null;
}

/**
 * Qué mejoró un ejercicio respecto de la vez anterior, en palabras. Null si nada mejoró o no se pueden comparar.
 * Con el ejercicio, el peso se compara en su cuenta: «20 por lado» en sentadilla son 60 en total.
 */
export function improvement(current: GymSet[], previous: GymSet[], exerciseId?: string): string | null {
  const a = best(current, exerciseId);
  const b = best(previous, exerciseId);
  if (!a || !b) return null;
  if (a.kind === 'weight' && b.kind === 'weight') {
    // Sin saber el ejercicio, por lado contra total no se compara: el número no significa lo mismo.
    if (!exerciseId && a.perSide !== b.perSide) return null;
    const diffKg = a.kg - b.kg;
    const diff = roundHalf(a.unit === 'kg' ? diffKg : diffKg / LB_TO_KG);
    // Por mano o por lado, la diferencia también: «2 kg más por mano».
    const per = loadMode(exerciseId) === 'total' ? '' : ` ${a.label}`;
    if (diff >= 0.5) return `${num(diff)} ${a.unit} más${per} que la última vez`;
    if (diff === 0 && a.reps && b.reps && a.reps > b.reps) return `${reps(a.reps - b.reps)} más con el mismo peso`;
    return null;
  }
  if (a.kind === 'reps' && b.kind === 'reps' && a.reps > b.reps) return `${reps(a.reps - b.reps)} más que la última vez`;
  if (a.kind === 'duration' && b.kind === 'duration' && a.seconds > b.seconds) return `${num(a.seconds - b.seconds)} s más que la última vez`;
  return null;
}

/** Las series de cada ejercicio de una sesión, juntando si se registró dos veces. En el orden en que se dijo. */
function setsById(session: LoggedSession): Map<string, GymSet[]> {
  const out = new Map<string, GymSet[]>();
  for (const e of session.exercises) out.set(e.exercise_id, [...(out.get(e.exercise_id) ?? []), ...e.sets]);
  return out;
}

/** Cuánto duró, en palabras cortas: «58 minutos», «1 h 10 min», «2 horas». */
export function durationWords(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m} ${m === 1 ? 'minuto' : 'minutos'}`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} ${h === 1 ? 'hora' : 'horas'}`;
}

/** «Tercera sesión de la semana»: cuenta las sesiones de esa semana hasta esta, incluida. */
export function weekOrdinal(n: number): string {
  return `${ORDINALS[n - 1] ?? `${n}.ª`} sesión de la semana`;
}

/**
 * La línea de cierre de la sesión más reciente. `sessions` va de la más reciente a la más antigua.
 * Dice qué número de sesión de la semana fue y la primera mejora respecto de la vez anterior de cada ejercicio.
 */
export function closingLine(sessions: LoggedSession[]): string | null {
  const [latest, ...earlier] = sessions;
  if (!latest) return null;
  const nth = 1 + earlier.filter((s) => sameWeek(s.date, latest.date)).length;
  let progress: string | null = null;
  // Un récord de peso va antes que cualquier otra mejora. Con una sola vez anterior, «5 kg más» ya lo dice mejor.
  for (const [id, sets] of setsById(latest)) {
    const history: ExerciseSession[] = [latest, ...earlier].flatMap((s, k) => {
      const these = k === 0 ? sets : (setsById(s).get(id) ?? []);
      return these.length ? [{ at: s.date, date: s.date, sets: these }] : [];
    });
    const top = history.length >= 3 && isWeightRecord(history.map((h) => ({ ...h, exercise_id: id }))) ? best(sets, id) : null;
    if (top?.kind === 'weight') {
      progress = `${exerciseName(id)}: récord, ${num(top.value)} ${top.unit}${top.label ? ` ${top.label}` : ''}.`;
      break;
    }
  }
  for (const [id, sets] of progress ? [] : setsById(latest)) {
    const before = earlier.find((s) => s.exercises.some((e) => e.exercise_id === id));
    const better = before && improvement(sets, setsById(before).get(id) ?? [], id);
    if (better) {
      progress = `${exerciseName(id)}: ${better}.`;
      break;
    }
  }
  // Cuánto duró va pegado a la sesión: «Segunda sesión de la semana, 58 minutos.»
  const head = latest.minutes ? `${weekOrdinal(nth)}, ${durationWords(latest.minutes)}` : weekOrdinal(nth);
  return progress ? `${head}. ${progress}` : `${head}.`;
}

/** «Press banca, Remo con barra y Sentadilla con barra», o «Press banca, Remo con barra y 3 más». */
export function exerciseList(ids: string[], max = 3): string {
  const names = [...new Set(ids)].map(exerciseName);
  if (names.length === 0) return '';
  if (names.length <= max) return names.length === 1 ? names[0]! : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
  const shown = names.slice(0, max - 1);
  return `${shown.join(', ')} y ${names.length - shown.length} más`;
}
