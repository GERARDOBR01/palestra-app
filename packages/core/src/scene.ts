// Los lugares de Hoy (decisión 0029): cada día sale una escena impresa según lo que toca. Jiu jitsu tiene las suyas
// (Japón, Brasil, California), el gym las suyas y el descanso las suyas. Avanzan una por día, en orden: así nunca se
// repite la de ayer y en unos días ves todas. Las escenas y sus imágenes viven en la app (apps/mobile/src/figures).

import { daysBetween } from './dates';

export type SceneKind = 'bjj' | 'gym' | 'rest';

/** El día desde el que se cuentan las vueltas. Cambiarlo cambia la escena de todos los días: no se toca. */
const FIRST_DAY = '2026-01-01';

/** Qué tipo de lugar le toca al día: tapete si hoy ruedas; gym si toca (o ya fuiste); si no, descanso. */
export function sceneKind(day: { mat: boolean; gym: boolean }): SceneKind {
  return day.mat ? 'bjj' : day.gym ? 'gym' : 'rest';
}

/** Cuál de las `count` escenas de un tipo sale en `date` (YYYY-MM-DD): la siguiente cada día, en vuelta. */
export function sceneOfDay(date: string, count: number): number {
  if (!Number.isInteger(count) || count < 1) throw new RangeError(`sceneOfDay: ${count} escenas no alcanzan para elegir una.`);
  const n = daysBetween(FIRST_DAY, date);
  return ((n % count) + count) % count;
}
