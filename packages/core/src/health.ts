// Avisos mínimos de salud: uno a la vez, sin alarma ni culpa (docs/ESENCIA.md). Palestra no diagnostica: cuando algo
// dura o duele fuerte, sugiere que lo vea un profesional.
import type { Joint } from '@palestra/catalog';

import { dateOf, newestFirst, streakDays, type Activity } from './activity';
import { JOINT } from './body';
import { daysBetween } from './dates';
import { bjjDefaults, DEFAULT_GYM_RPE } from './fatigue';
import { acuteChronicRatio, sessionLoad } from './load';

/** 1: molestia. 2: duele (no se carga hoy). 3: dolor fuerte. */
export type PainLevel = 1 | 2 | 3;

export interface Pain {
  joint: Joint;
  level: PainLevel;
  /** Desde cuándo, YYYY-MM-DD. */
  since: string;
}

export const PAIN_LEVEL_NAME: Record<PainLevel, string> = { 1: 'Molestia', 2: 'Duele', 3: 'Fuerte' };

/** Las articulaciones que hoy no se cargan: las que duelen o duelen fuerte. Con una molestia se entrena igual. */
export const avoidedJoints = (pains: Pain[]) => new Set(pains.filter((p) => p.level >= 2).map((p) => p.joint));

/** El esfuerzo de una sesión: el que se dijo o, en jiu jitsu, el típico de su tipo. En gym, si no se dijo, no se supone. */
function effort(a: Activity): number | undefined {
  return a.rpe ?? (a.type === 'bjj' ? bjjDefaults(a.kind).rpe : undefined);
}

/** Días de historia que hacen falta para comparar una semana con las anteriores sin falsas alarmas al empezar. */
const MIN_HISTORY_DAYS = 21;
const GYM_MINUTES = 60;

/** La última semana cargó mucho más que el promedio de las cuatro anteriores (ratio agudo:crónico de 1.5 o más). */
export function loadSpike(activities: Activity[], today: string): boolean {
  if (!activities.some((a) => daysBetween(dateOf(a), today) >= MIN_HISTORY_DAYS)) return false;
  const days = activities.map((a) => {
    const d = a.type === 'bjj' ? bjjDefaults(a.kind) : { rpe: DEFAULT_GYM_RPE, minutes: GYM_MINUTES };
    return { date: dateOf(a), load: sessionLoad(a.minutes ?? d.minutes, a.rpe ?? d.rpe) };
  });
  const ratio = acuteChronicRatio(days, today);
  return ratio !== null && ratio >= 1.5;
}

/** Las dos últimas sesiones, en los últimos días, fueron al 9 o más. */
export function hardInARow(activities: Activity[], today: string): boolean {
  const [a, b] = newestFirst(activities);
  if (!a || !b || daysBetween(dateOf(b), today) > 3) return false;
  return (effort(a) ?? 0) >= 9 && (effort(b) ?? 0) >= 9;
}

/** Desde cuándo duele: el número de días, contando hoy. */
const painDays = (p: Pain, today: string) => daysBetween(p.since, today) + 1;

export interface HealthContext {
  activities: Activity[];
  pains: Pain[];
  today: string;
}

/** El aviso más importante de hoy, o null. Uno solo: el resto se dice otro día si sigue igual. */
export function healthNotice({ activities, pains, today }: HealthContext): string | null {
  const strong = pains.find((p) => p.level === 3);
  if (strong) {
    const j = JOINT[strong.joint];
    return `Dolor fuerte en ${j.the}: hoy nada que ${j.it} cargue. Si no mejora en unos días, que lo vea un profesional.`;
  }
  const lasting = pains.filter((p) => painDays(p, today) >= 7).sort((a, b) => a.since.localeCompare(b.since))[0];
  if (lasting) return `Llevas ${painDays(lasting, today)} días con ${JOINT[lasting.joint].the} así. Vale la pena que lo vea un profesional.`;
  if (loadSpike(activities, today)) return 'Esta semana cargaste bastante más que en las anteriores. Conviene una sesión suave.';
  if (hardInARow(activities, today)) return 'Tus dos últimas sesiones fueron al 9 o más. Hoy conviene bajar.';
  const streak = streakDays(activities, today);
  if (streak >= 6) return `${streak} días seguidos entrenando. El descanso también es parte del oficio.`;
  return null;
}
