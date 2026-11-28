// La estela del año y la tarjeta de una sesión: lo que se comparte. Sobrio y sin ranking: qué hiciste, no contra quién.
// Funciones puras; la app las dibuja.
import { activityTitle, dateOf, type Activity } from './activity';
import { summarizeSets, exerciseName } from './confirm';
import { daysBetween, longDate } from './dates';

/** Un día de la estela: nada, gym, jiu jitsu o los dos. 'off' es un día que no existe o aún no llega. */
export type SteleDay = 'rest' | 'gym' | 'bjj' | 'both' | 'off';

export interface Stele {
  year: number;
  /** Doce filas (enero a diciembre), de 31 días cada una. */
  months: SteleDay[][];
  /** Días con algo entrenado. */
  days: number;
  gym: number;
  bjj: number;
  /** «Desde el 3 de marzo» si el primer registro es de este año, o null. */
  since: string | null;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function yearStele(activities: Activity[], year: number, today: string): Stele {
  const byDay = new Map<string, { gym: boolean; bjj: boolean }>();
  let gym = 0;
  let bjj = 0;
  for (const a of activities) {
    const d = dateOf(a);
    if (!d.startsWith(`${year}-`)) continue;
    const day = byDay.get(d) ?? { gym: false, bjj: false };
    day[a.type] = true;
    byDay.set(d, day);
    if (a.type === 'gym') gym++;
    else bjj++;
  }
  const months = Array.from({ length: 12 }, (_, m) => {
    const inMonth = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    return Array.from({ length: 31 }, (_, k): SteleDay => {
      const date = `${year}-${pad(m + 1)}-${pad(k + 1)}`;
      if (k >= inMonth || daysBetween(date, today) < 0) return 'off';
      const day = byDay.get(date);
      if (!day) return 'rest';
      return day.gym && day.bjj ? 'both' : day.gym ? 'gym' : 'bjj';
    });
  });
  const first = [...byDay.keys()].sort()[0];
  return { year, months, days: byDay.size, gym, bjj, since: first ? longDate(first, today).replace(/^\S+ /, '') : null };
}

/** «142 días: 98 de gym y 61 de jiu jitsu.» */
export function steleLine(s: Stele): string {
  if (s.days === 0) return `Nada anotado en ${s.year} todavía.`;
  const parts = [s.gym && `${s.gym} de gym`, s.bjj && `${s.bjj} de jiu jitsu`].filter(Boolean) as string[];
  const what = parts.length ? `: ${parts.join(' y ')}` : '';
  return `${s.days} ${s.days === 1 ? 'día' : 'días'} entrenados${what}.`;
}

export interface SessionCard {
  /** «Espalda y bíceps» o «Jiu jitsu · rolas». */
  title: string;
  /** «martes 17 de noviembre». */
  date: string;
  /** Una por ejercicio: «Press banca», «4 de 8 con 85 kg». */
  lines: { name: string; sets: string }[];
  /** «62 min · esfuerzo 8», o null. */
  footer: string | null;
}

/** Lo que dice la tarjeta de una sesión. */
export function sessionCard(a: Activity, today: string): SessionCard {
  const lines =
    a.type === 'gym'
      ? a.exercises.filter((e) => e.sets.length).map((e) => ({ name: exerciseName(e.exercise_id), sets: summarizeSets(e.sets, e.exercise_id) }))
      : [];
  const footer = [a.minutes && `${a.minutes} min`, a.rpe && `esfuerzo ${a.rpe}`].filter(Boolean).join(' · ');
  return { title: activityTitle(a), date: longDate(dateOf(a), today), lines, footer: footer || null };
}
