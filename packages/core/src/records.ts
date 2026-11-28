// Récords y progreso: derivados de tus sesiones, se recalculan siempre (nada se guarda aparte).
// Por ejercicio: la mejor serie, el 1RM estimado, las máximas reps sin peso y la serie más larga por tiempo.
// Por semana: cuántas sesiones de gym y de jiu jitsu. Los números viven un nivel adentro (docs/ESENCIA.md).
import type { GymSet } from '@palestra/catalog';

import type { Activity, GymActivity } from './activity';
import { addDays, localDate, weekStart } from './dates';
import type { ZoneState } from './fatigue';
import { loadLabel, setKg } from './weight';

const weighted = (s: GymSet) => s.weight !== undefined && s.weight > 0 && !!s.unit;

/**
 * 1RM estimado con la fórmula de Epley, en kilos y en la cuenta del ejercicio (por mano en mancuernas).
 * Solo con peso y de 1 a 12 reps: más allá deja de servir.
 */
export function e1rm(s: GymSet, exerciseId?: string): number | null {
  if (!weighted(s) || !s.reps || s.reps > 12) return null;
  const kg = setKg(s, exerciseId);
  return s.reps === 1 ? kg : kg * (1 + s.reps / 30);
}

export interface ExerciseSession {
  /** Con qué ejercicio: dice cómo se cuenta el peso. Sin él, el peso es el total. */
  exercise_id?: string;
  /** ISO 8601. */
  at: string;
  /** YYYY-MM-DD local. */
  date: string;
  sets: GymSet[];
}

/** Las veces que hiciste un ejercicio, de la más reciente a la más antigua, con todas sus series de ese día. */
export function exerciseHistory(sessions: GymActivity[], exerciseId: string): ExerciseSession[] {
  return sessions
    .map((s) => ({ exercise_id: exerciseId, at: s.at, date: localDate(new Date(s.at)), sets: s.exercises.filter((e) => e.exercise_id === exerciseId).flatMap((e) => e.sets) }))
    .filter((s) => s.sets.length > 0)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export interface Records {
  /** La serie de más peso (con más reps si empatan). */
  heaviest: GymSet | null;
  /** El mejor 1RM estimado, en kilos, redondeado a medio kilo. */
  best1rm: number | null;
  /** Máximas reps en una serie sin peso. */
  maxReps: number | null;
  /** La serie más larga por tiempo, en segundos. */
  maxSeconds: number | null;
  sessions: number;
  /** El ejercicio, si se sabe: para decir «por mano» junto a la marca. */
  exercise_id?: string;
}

const roundHalf = (n: number) => Math.round(n * 2) / 2;

export function recordsOf(history: ExerciseSession[]): Records {
  const id = history.find((h) => h.exercise_id)?.exercise_id;
  const kg = (s: GymSet) => setKg(s, id);
  // Un calentamiento no es una marca.
  const sets = history.flatMap((h) => h.sets).filter((s) => s.set_type !== 'warmup');
  let heaviest: GymSet | null = null;
  for (const s of sets.filter(weighted)) {
    if (!heaviest || kg(s) > kg(heaviest) || (kg(s) === kg(heaviest) && (s.reps ?? 0) > (heaviest.reps ?? 0))) heaviest = s;
  }
  const rms = sets.map((s) => e1rm(s, id)).filter((n): n is number => n !== null);
  const reps = sets.filter((s) => !weighted(s) && s.reps !== undefined).map((s) => s.reps!);
  const secs = sets.filter((s) => s.duration_s !== undefined).map((s) => s.duration_s!);
  return {
    heaviest,
    best1rm: rms.length ? roundHalf(Math.max(...rms)) : null,
    maxReps: reps.length ? Math.max(...reps) : null,
    maxSeconds: secs.length ? Math.max(...secs) : null,
    sessions: history.length,
    ...(id ? { exercise_id: id } : {}),
  };
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));

/** La mejor marca en pocas palabras: «90 kg × 5», «20 kg por mano × 10», «12 reps», «60 s». Vacío si no hay ninguna. */
export function markOf(r: Records): string {
  const h = r.heaviest;
  if (h) {
    const label = loadLabel(h, r.exercise_id);
    return `${fmt(h.weight!)} ${h.unit}${label ? ` ${label}` : ''}${h.reps ? ` × ${h.reps}` : ''}`;
  }
  if (r.maxReps !== null) return `${r.maxReps} reps`;
  if (r.maxSeconds !== null) return `${fmt(r.maxSeconds)} s`;
  return '';
}

/** Lo mejor de cada sesión, de la más antigua a la más reciente: el 1RM estimado si hay peso; si no, reps o segundos. */
export function trendOf(history: ExerciseSession[]): { date: string; value: number }[] {
  return [...history].reverse().flatMap((h) => {
    const r = recordsOf([h]);
    const value = r.best1rm ?? r.maxReps ?? r.maxSeconds;
    return value === null ? [] : [{ date: h.date, value }];
  });
}

/** ¿La sesión más reciente batió el peso más alto de antes? Solo cuenta si había con qué comparar. */
export function isWeightRecord(history: ExerciseSession[]): boolean {
  const [latest, ...earlier] = history;
  if (!latest || !earlier.length) return false;
  const id = history.find((h) => h.exercise_id)?.exercise_id;
  const before = recordsOf(earlier).heaviest;
  const now = recordsOf([latest]).heaviest;
  return !!before && !!now && setKg(now, id) > setKg(before, id) + 0.01;
}

export interface WeekCount {
  /** El lunes de esa semana. */
  week: string;
  gym: number;
  bjj: number;
}

/** Sesiones por semana, de la más antigua a esta. */
export function weeklyCounts(activities: Activity[], today: string, weeks = 8): WeekCount[] {
  const current = weekStart(today);
  const out: WeekCount[] = Array.from({ length: weeks }, (_, k) => ({ week: addDays(current, -7 * (weeks - 1 - k)), gym: 0, bjj: 0 }));
  for (const a of activities) {
    const w = out.find((c) => c.week === weekStart(localDate(new Date(a.at))));
    if (w) w[a.type]++;
  }
  return out;
}

/** Cómo está una zona, en palabras que sirven para cualquiera: «pierna: necesita descanso». */
export const ZONE_STATE_NAME: Record<ZoneState, string> = {
  fresh: 'Para entrenar',
  recovering: 'Recuperándose',
  loaded: 'Necesita descanso',
};
