// El libro: lo que la app sabe de cada ejercicio, dicho con sus palabras; cómo hojearlo; y cómo va tu semana contra
// lo que el libro recomienda. Los datos viven en packages/catalog (y, para consultarlos con SQL, en la base: ver
// docs/base-de-datos.md). Aquí solo se nombran y se cuentan.
import {
  EXERCISES,
  normalizeTerm,
  PRINCIPLES,
  type Equipment,
  type Exercise,
  type Level,
  type Muscle,
  type Pattern,
  type Principle,
} from '@palestra/catalog';

import { dateOf, type Activity } from './activity';
import { catalogItem, MUSCLE_NAME } from './body';
import { addDays, capitalize } from './dates';

export const EQUIPMENT_NAME: Record<Equipment, string> = {
  barbell: 'Barra',
  dumbbell: 'Mancuernas',
  machine: 'Máquina',
  cable: 'Polea',
  bodyweight: 'Peso corporal',
  kettlebell: 'Pesa rusa',
  smith: 'Smith',
  band: 'Liga',
  medicine_ball: 'Balón medicinal',
  other: 'Otro equipo',
};

export const PATTERN_NAME: Record<Pattern, string> = {
  squat: 'Sentadilla',
  hinge: 'Bisagra de cadera',
  lunge: 'Desplante',
  push_horizontal: 'Empuje al frente',
  push_vertical: 'Empuje arriba',
  pull_horizontal: 'Remo',
  pull_vertical: 'Jalón',
  carry: 'Cargar y sostener',
  core: 'Tronco',
  isolation: 'Aislado',
  power: 'Potencia',
};

export const EXERCISE_LEVEL_NAME: Record<Level, string> = {
  beginner: 'Fácil de aprender',
  intermediate: 'Pide algo de técnica',
  advanced: 'Pide mucha técnica',
};

// ============ LA FICHA ============

export interface ExerciseSheet {
  id: string;
  name: string;
  /** «Cuádriceps». */
  muscle: string;
  /** Los otros grupos que trabaja: «glúteo», «femoral». */
  also: string[];
  equipment: string;
  pattern: string;
  level: string;
  /** Un lado a la vez. */
  perSide: boolean;
  /** Se anota por tiempo, no por repeticiones. */
  timed: boolean;
  /** Cómo se hace. */
  cues: string[];
  /** Qué evitar. */
  avoid: string[];
}

/** Lo que el libro dice de un ejercicio, listo para mostrar. Null si es propio (u_*) o no existe. */
export function exerciseSheet(id: string): ExerciseSheet | null {
  const e = catalogItem(id);
  if (!e) return null;
  return {
    id: e.id,
    name: e.names.es,
    muscle: capitalize(MUSCLE_NAME[e.muscle]),
    also: e.secondary.map((m) => MUSCLE_NAME[m]),
    equipment: EQUIPMENT_NAME[e.equipment],
    pattern: PATTERN_NAME[e.pattern],
    level: EXERCISE_LEVEL_NAME[e.level],
    perSide: e.unilateral,
    timed: e.tracking === 'time',
    cues: e.cues,
    avoid: e.avoid,
  };
}

// ============ HOJEAR ============

const LEVEL_RANK: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };

export interface ExerciseFilter {
  /** Parte del nombre o de cómo se dice. */
  query?: string;
  muscle?: Muscle;
  /** El equipo que tienes: solo salen los que se hacen con algo de esto. */
  equipment?: Equipment[];
  /** Hasta qué nivel de técnica. */
  level?: Level;
  pattern?: Pattern;
}

/**
 * Los ejercicios del libro que cumplen todo lo pedido. Con texto, primero los que empiezan así; sin texto, en el
 * orden del libro (básicos conocidos primero).
 */
export function browseExercises(filter: ExerciseFilter = {}): Exercise[] {
  const q = normalizeTerm(filter.query ?? '');
  const out: { e: Exercise; score: number; i: number }[] = [];
  EXERCISES.forEach((e, i) => {
    if (filter.muscle && e.muscle !== filter.muscle) return;
    if (filter.equipment && !filter.equipment.includes(e.equipment)) return;
    if (filter.level && LEVEL_RANK[e.level] > LEVEL_RANK[filter.level]) return;
    if (filter.pattern && e.pattern !== filter.pattern) return;
    let score = 0;
    if (q) {
      const terms = [e.names.es, e.names.en, ...e.aliases].map(normalizeTerm);
      score = terms.some((t) => t.startsWith(q)) ? 2 : terms.some((t) => t.includes(q)) ? 1 : 0;
      if (!score) return;
    }
    out.push({ e, score, i });
  });
  return out.sort((a, b) => b.score - a.score || a.i - b.i).map(({ e }) => e);
}

/** Cuántos ejercicios hay por grupo, para el índice del libro. */
export function exercisesByMuscle(): { muscle: Muscle; name: string; count: number }[] {
  const counts = new Map<Muscle, number>();
  for (const e of EXERCISES) counts.set(e.muscle, (counts.get(e.muscle) ?? 0) + 1);
  return [...counts].map(([muscle, count]) => ({ muscle, name: capitalize(MUSCLE_NAME[muscle]), count }));
}

export const principle = (id: string): Principle | null => PRINCIPLES.find((p) => p.id === id) ?? null;

// ============ TU SEMANA CONTRA EL LIBRO ============

/** Series duras por grupo a la semana con las que la mayoría avanza (principio `weekly_volume`). */
export const WEEKLY_SETS = { min: 10, max: 20 };
/** Un grupo secundario recibe la mitad del trabajo de la serie. */
const SECONDARY_SHARE = 0.5;

export type VolumeState = 'none' | 'low' | 'in_range' | 'high';

export interface MuscleVolume {
  muscle: Muscle;
  name: string;
  /** Series de los últimos siete días: las directas valen 1 y las indirectas, la mitad. */
  sets: number;
  /** Cuántas de esas fueron directas. */
  direct: number;
  state: VolumeState;
}

/**
 * Cuántas series le diste a cada grupo en los últimos siete días (contando hoy), de más a menos. Las series de
 * calentamiento no cuentan; un ejercicio anotado sin series tampoco. Los ejercicios propios (u_*) no dicen qué
 * trabajan y por ahora no suman. Es una guía, no una meta: con jiu jitsu en la semana, menos es normal.
 */
export function weeklyVolume(activities: Activity[], today: string): MuscleVolume[] {
  const from = addDays(today, -6);
  const sets = new Map<Muscle, number>();
  const direct = new Map<Muscle, number>();
  for (const a of activities) {
    if (a.type !== 'gym') continue;
    const day = dateOf(a);
    if (day < from || day > today) continue;
    for (const entry of a.exercises) {
      const e = catalogItem(entry.exercise_id);
      if (!e) continue;
      const n = entry.sets.filter((s) => s.set_type !== 'warmup').length;
      if (!n) continue;
      sets.set(e.muscle, (sets.get(e.muscle) ?? 0) + n);
      direct.set(e.muscle, (direct.get(e.muscle) ?? 0) + n);
      for (const m of e.secondary) sets.set(m, (sets.get(m) ?? 0) + n * SECONDARY_SHARE);
    }
  }
  return [...sets]
    .map(([muscle, n]) => ({
      muscle,
      name: capitalize(MUSCLE_NAME[muscle]),
      sets: n,
      direct: direct.get(muscle) ?? 0,
      state: volumeState(n),
    }))
    .sort((a, b) => b.sets - a.sets);
}

export function volumeState(sets: number): VolumeState {
  if (sets <= 0) return 'none';
  if (sets < WEEKLY_SETS.min) return 'low';
  return sets > WEEKLY_SETS.max ? 'high' : 'in_range';
}
