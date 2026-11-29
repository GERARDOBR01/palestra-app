// El jiu jitsu primero (decisión 0029): la temporada y la fuerza para el tapete.
// - La temporada es un tema técnico por un bloque de 4 a 8 semanas (escapes, guardia, pasajes, espalda, piernas,
//   derribos), como los «sistemas» con que se enseña hoy: uno a la vez, hasta que sale en las rolas. Se cuenta con lo
//   que anotas en «Qué se trabajó».
// - La fuerza para el tapete son uno o dos ejercicios al final de cada día de gym, elegidos por la temporada: agarre,
//   cuello, cadera y un abdomen que no gira. La fuerza sí importa en el jiu jitsu, pero la que suma es la que no te deja
//   muerto para rolar: el día de rolar y el anterior no entra nada de agarre, cuello ni pierna pesada.
import { EXERCISES, type CatalogItem, type Joint } from '@rolar/catalog';

import { dateOf, type Activity, type GymActivity } from './activity';
import { parseBjjNote } from './bjjlog';
import { addDays, daysBetween } from './dates';
import { avoidedJoints, type Pain } from './health';
import type { Fit } from './profile';
import { fits, planWith, type PlannedExercise, type Routine } from './routine';

export type SeasonId = 'escapes' | 'guardia' | 'pasajes' | 'espalda' | 'piernas' | 'derribos';

export interface SeasonInfo {
  name: string;
  /** Qué se trabaja, en una línea. */
  what: string;
  /** Lo que se cuenta de «Qué se trabajó» como clase de la temporada. */
  topics: readonly string[];
  /** Por qué esa fuerza: va junto a los ejercicios para el tapete. */
  why: string;
  /** Los ejercicios para el tapete, en orden de preferencia. */
  work: readonly string[];
}

export const SEASONS: Record<SeasonId, SeasonInfo> = {
  escapes: {
    name: 'Escapes',
    what: 'Salir de abajo: de la montada, del control lateral y de la espalda.',
    topics: ['escapes', 'montada', 'control lateral', 'espalda'],
    why: 'Salir de abajo es cadera y cuello: el puente y el camarón salen de ahí.',
    work: ['glute_bridge', 'neck_isometric', 'side_plank', 'hip_thrust', 'bear_crawl', 'dead_bug'],
  },
  guardia: {
    name: 'Guardia',
    what: 'Cerrada, abierta y media: atacar y raspar desde abajo.',
    topics: ['guardia cerrada', 'guardia abierta', 'media guardia', 'raspados'],
    why: 'La guardia es abdomen, aductores y agarre: jalar y cerrar sin soltar.',
    work: ['hanging_knee_raise', 'dead_hang', 'copenhagen_plank', 'hollow_hold', 'reverse_crunch', 'towel_pull_up'],
  },
  pasajes: {
    name: 'Pasajes',
    what: 'Pasar la guardia y quedarte arriba con presión.',
    topics: ['pasajes', 'control lateral', 'montada'],
    why: 'Pasar es presión: piernas y cadera que empujan, cuello que aguanta.',
    work: ['sled_push', 'neck_isometric', 'farmer_walk', 'bear_crawl', 'cossack_squat', 'zercher_carry'],
  },
  espalda: {
    name: 'Espalda',
    what: 'Tomar la espalda, quedarte y finalizar.',
    topics: ['espalda', 'sumisiones'],
    why: 'Tomar la espalda y no soltarla: agarre, jalón y un abdomen que no gira.',
    work: ['towel_pull_up', 'dead_hang', 'pallof_press', 'bear_hug_carry', 'hollow_hold', 'plate_pinch'],
  },
  piernas: {
    name: 'Piernas',
    what: 'Llaves de pierna: atacar y defenderlas.',
    topics: ['llaves de pierna', 'sumisiones'],
    why: 'Las llaves de pierna castigan rodilla y tobillo: aductores e isquios fuertes los cuidan.',
    work: ['copenhagen_plank', 'nordic_curl', 'single_leg_rdl', 'tibialis_raise', 'cossack_squat'],
  },
  derribos: {
    name: 'Derribos',
    what: 'De pie: agarres, entradas y derribos.',
    topics: ['derribos'],
    why: 'De pie se gana con piernas que explotan, un cuello firme y abrazar fuerte.',
    work: ['neck_isometric', 'box_jump', 'sled_drag', 'bear_hug_carry', 'walking_lunge'],
  },
};

export const SEASON_IDS = Object.keys(SEASONS) as SeasonId[];

/** Lo básico del jiu jitsu cuando no hay temporada: agarre, cuello, abdomen que no gira y cadera. */
export const BASE_WORK = ['dead_hang', 'neck_isometric', 'pallof_press', 'glute_bridge'] as const;
export const BASE_WHY = 'Lo que pide el tapete: agarre, cuello, un abdomen que no gira y cadera.';

/** Lo que se puede hacer cerca de rolar: no cansa agarre, cuello ni pierna. */
const NEAR_MAT_SAFE = ['dead_bug', 'pallof_press', 'side_plank', 'glute_bridge', 'bird_dog', 'hollow_hold'] as const;

export const SEASON_WEEKS = [4, 6, 8] as const;

export interface Season {
  id: SeasonId;
  /** El día en que empezó (YYYY-MM-DD). */
  start: string;
  weeks: number;
}

export interface SeasonStatus {
  info: SeasonInfo;
  /** La semana en que vas, de 1 a `weeks`. */
  week: number;
  weeks: number;
  /** Clases desde que empezó en que trabajaste algo de la temporada. */
  classes: number;
  /** Si ya pasaron sus semanas: toca elegir otra (o seguir). */
  over: boolean;
}

export function isSeason(s: unknown): s is Season {
  const x = s as Partial<Season> | null;
  return !!x && typeof x === 'object' && typeof x.id === 'string' && x.id in SEASONS && typeof x.start === 'string' && typeof x.weeks === 'number';
}

/** Cómo va tu temporada hoy. Null si no tienes o si todavía no empieza. */
export function seasonStatus(season: Season | null | undefined, activities: Activity[], today: string): SeasonStatus | null {
  if (!isSeason(season) || today < season.start) return null;
  const info = SEASONS[season.id];
  const elapsed = daysBetween(season.start, today);
  const week = Math.floor(elapsed / 7) + 1;
  const classes = activities.filter(
    (a) => a.type === 'bjj' && dateOf(a) >= season.start && dateOf(a) <= today && parseBjjNote(a.note).topics.some((t) => info.topics.includes(t)),
  ).length;
  return { info, week: Math.min(week, season.weeks), weeks: season.weeks, classes, over: week > season.weeks };
}

/** Una temporada nueva que empieza hoy. */
export const startSeason = (id: SeasonId, today: string, weeks = 6): Season => ({ id, start: today, weeks });

/** El día en que termina (el último de sus semanas). */
export const seasonEnd = (s: Season) => addDays(s.start, s.weeks * 7 - 1);

export interface MatWorkInput {
  season: Season | null | undefined;
  /** Qué tan cerca está el tapete hoy (`nearness`): 1 si ruedas hoy, 0.62 si mañana. */
  near: number;
  intensity: 'train' | 'light';
  pains: Pain[];
  /** Lo que no te gusta. */
  exclude?: ReadonlySet<string>;
  fit?: Fit;
  /** Lo que ya trae la rutina: no se repite. */
  taken: readonly string[];
  /** Cuántos, como máximo. */
  count: number;
}

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
const touches = (e: CatalogItem, avoid: Set<Joint>) => (e.joints ?? []).some((j) => avoid.has(j));

/**
 * Los ejercicios para el tapete de hoy, con su porqué. Ninguno en un día suave. El día de rolar y el anterior, solo
 * lo que no cansa agarre, cuello ni pierna. Nada que cargue lo que te duele, que no te guste o que no puedas hacer ahí.
 */
export function matWork({ season, near, intensity, pains, exclude, fit = {}, taken, count }: MatWorkInput): { ids: string[]; why: string } {
  if (intensity === 'light' || count <= 0) return { ids: [], why: '' };
  const info = isSeason(season) ? SEASONS[season.id] : null;
  const nearMat = near >= 0.62;
  const wanted: readonly string[] = nearMat ? NEAR_MAT_SAFE : (info?.work ?? BASE_WORK);
  const avoid = avoidedJoints(pains);
  const ids: string[] = [];
  const regionsUsed = new Set<string>();
  for (const id of wanted) {
    if (ids.length >= count) break;
    const e = byId.get(id);
    if (!e || taken.includes(id) || exclude?.has(id) || touches(e, avoid) || !fits(e, fit)) continue;
    // Dos de lo mismo (dos de agarre) no: mejor uno de cada cosa.
    const main = e.regions?.[0] ?? id;
    if (regionsUsed.has(main)) continue;
    regionsUsed.add(main);
    ids.push(id);
  }
  const why = nearMat ? 'Cerca de rolar: abdomen y cadera, sin cansar agarre, cuello ni pierna.' : (info?.why ?? BASE_WHY);
  return { ids, why };
}

/**
 * La rutina con su fuerza para el tapete al final. El renglón de «la última vez» de cada uno dice que es para el tapete,
 * así se ve en el entreno por qué está ahí.
 */
export function withMatWork(
  routine: Routine,
  ctx: Omit<MatWorkInput, 'taken' | 'intensity' | 'count'> & { history: GymActivity[]; today: string; count?: number },
): Routine {
  const count = ctx.count ?? (routine.exercises.length >= 5 ? 2 : 1);
  const { ids, why } = matWork({ ...ctx, intensity: routine.intensity, taken: routine.exercises.map((e) => e.exercise_id), count });
  if (!ids.length) return routine;
  const plan = planWith({ history: ctx.history, intensity: routine.intensity, pains: ctx.pains, today: ctx.today });
  const extra: PlannedExercise[] = ids.map((id) => {
    const p = plan(id);
    return { ...p, last: p.last ? `Para el tapete. ${capitalizeFirst(p.last)}` : `Para el tapete. ${why}` };
  });
  return { ...routine, exercises: [...routine.exercises, ...extra] };
}

const capitalizeFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
