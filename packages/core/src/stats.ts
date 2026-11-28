// Tus números: la tarjeta de tu perfil en Tú y «Tu año». Todo sale del historial, como la racha y las insignias
// (decisión 0022): nada se guarda aparte, y si borras una sesión los números se corrigen solos.
// Sin comparar con nadie: son tuyos.
import { dateOf, type Activity, type GymActivity } from './activity';
import { weekStreak, weightRecords } from './rewards';
import { setKg } from './weight';

/** Kilos movidos en una sesión: peso × repeticiones de cada serie, sin calentamientos, en la cuenta de cada ejercicio. */
export function sessionKg(s: GymActivity): number {
  let kg = 0;
  for (const e of s.exercises)
    for (const set of e.sets) if (set.set_type !== 'warmup' && set.reps) kg += setKg(set, e.exercise_id) * set.reps;
  return kg;
}

export interface ProfileStats {
  /** Entrenos de gym. */
  workouts: number;
  /** Clases de jiu jitsu. */
  mats: number;
  /** Tu racha de semanas más larga. */
  bestStreak: number;
  /** Kilos movidos en total. */
  totalKg: number;
  /** Minutos entrenados, de lo que dijiste o se midió. */
  minutes: number;
  records: number;
  /** Tu primer día anotado. */
  since: string | null;
}

export function profileStats(activities: Activity[], today: string): ProfileStats {
  const gym = activities.filter((a): a is GymActivity => a.type === 'gym');
  const dates = activities.map(dateOf).sort();
  return {
    workouts: gym.length,
    mats: activities.length - gym.length,
    bestStreak: weekStreak(activities, today).best,
    totalKg: Math.round(gym.reduce((n, s) => n + sessionKg(s), 0)),
    minutes: activities.reduce((n, a) => n + (a.minutes ?? 0), 0),
    records: weightRecords(activities).length,
    since: dates[0] ?? null,
  };
}

/** «12,400 kg» o «1.2 t»: los kilos de toda la vida se leen mejor en toneladas. */
export function kgLabel(kg: number): string {
  if (kg >= 10_000) return `${(kg / 1000).toFixed(kg >= 100_000 ? 0 : 1)} t`;
  return `${kg.toLocaleString('es-MX')} kg`;
}

export interface MonthStats {
  /** 1 a 12. */
  month: number;
  workouts: number;
  mats: number;
  kg: number;
}

export interface YearStats {
  year: number;
  months: MonthStats[];
  workouts: number;
  mats: number;
  minutes: number;
  totalKg: number;
  records: number;
  /** El ejercicio que más hiciste (en más sesiones) y en cuántas. */
  favorite: { exercise_id: string; sessions: number } | null;
}

/** Tu año: mes por mes, tu ejercicio favorito y tus récords de ese año. */
export function yearStats(activities: Activity[], year: number): YearStats {
  const inYear = activities.filter((a) => dateOf(a).startsWith(`${year}-`));
  const months: MonthStats[] = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, workouts: 0, mats: 0, kg: 0 }));
  const uses = new Map<string, number>();
  for (const a of inYear) {
    const m = months[Number(dateOf(a).slice(5, 7)) - 1]!;
    if (a.type === 'bjj') {
      m.mats++;
      continue;
    }
    m.workouts++;
    m.kg += sessionKg(a);
    for (const id of new Set(a.exercises.map((e) => e.exercise_id))) uses.set(id, (uses.get(id) ?? 0) + 1);
  }
  for (const m of months) m.kg = Math.round(m.kg);
  let favorite: YearStats['favorite'] = null;
  for (const [exercise_id, sessions] of uses) if (!favorite || sessions > favorite.sessions) favorite = { exercise_id, sessions };
  return {
    year,
    months,
    workouts: months.reduce((n, m) => n + m.workouts, 0),
    mats: months.reduce((n, m) => n + m.mats, 0),
    minutes: inYear.reduce((n, a) => n + (a.minutes ?? 0), 0),
    totalKg: months.reduce((n, m) => n + m.kg, 0),
    // Récords contra toda tu historia, pero ganados ese año.
    records: weightRecords(activities).filter((r) => r.at.startsWith(`${year}-`)).length,
    favorite,
  };
}
