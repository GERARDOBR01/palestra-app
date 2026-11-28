// Para los tests: sesiones de ejemplo con fechas locales, para que den igual en cualquier zona horaria.
import type { GymSet } from '@palestra/catalog';

import type { BjjActivity, BjjKind, GymActivity } from './activity';
import { addDays } from './dates';

export const TODAY = '2026-11-12';

/** La hora local de un día como ISO 8601. */
export function at(date: string, hour = 19): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, hour).toISOString();
}

/** Hoy a las 5 de la tarde: antes de entrenar. */
export const NOW = Date.parse(at(TODAY, 17));

export const daysAgo = (n: number) => addDays(TODAY, -n);

export const sets = (n: number, reps: number, weight?: number): GymSet[] =>
  Array.from({ length: n }, () => ({ reps, ...(weight !== undefined ? { weight, unit: 'kg' as const } : {}) }));

export function gym(ago: number, exercises: [string, GymSet[]][], rpe?: number): GymActivity {
  return {
    type: 'gym',
    at: at(daysAgo(ago)),
    exercises: exercises.map(([exercise_id, s]) => ({ exercise_id, sets: s })),
    ...(rpe !== undefined ? { rpe } : {}),
  };
}

export function bjj(ago: number, kind: BjjKind, rpe?: number, minutes?: number): BjjActivity {
  return {
    type: 'bjj',
    at: at(daysAgo(ago), 20),
    kind,
    ...(rpe !== undefined ? { rpe } : {}),
    ...(minutes !== undefined ? { minutes } : {}),
  };
}

export const PUSH_DAY = (ago: number, rpe?: number) =>
  gym(ago, [['bench_press', sets(4, 8, 80)], ['overhead_press', sets(3, 8, 45)], ['triceps_pushdown', sets(3, 12, 30)]], rpe);

/** Espalda y antebrazo, como lo cuentas tú. */
export const PULL_DAY = (ago: number, rpe?: number) =>
  gym(ago, [['pull_up', sets(4, 8)], ['barbell_row', sets(4, 8, 60)], ['hammer_curl', sets(4, 12, 14)]], rpe);

export const LEG_DAY = (ago: number, rpe?: number) =>
  gym(ago, [['back_squat', sets(4, 6, 100)], ['romanian_deadlift', sets(3, 8, 80)], ['leg_curl', sets(3, 12, 40)]], rpe);
