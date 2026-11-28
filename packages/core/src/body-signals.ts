// Lo que mide tu reloj o tu teléfono (Health Connect): tu sueño de anoche y tu pulso en reposo. Palestra es el cerebro:
// con eso llena «Cómo llegas» sola, si tú no lo dijiste. Lo que tú digas siempre manda (recommend usa tu respuesta).
// Las reglas, sencillas y prudentes:
// - Dormir menos de 6 horas baja el rendimiento y sube el riesgo de lesión: día suave.
// - El pulso en reposo 7 o más arriba de tu normal suele ser cansancio acumulado o algo que se viene: día suave.
// - 8 horas o más y el pulso en tu normal: con energía.
// Sin datos suficientes no se dice nada.
import type { Energy } from './recommend';

export interface BodySignals {
  /** Minutos dormidos anoche, o null si no hay registro. */
  sleepMinutes: number | null;
  /** Tu pulso en reposo de hoy (o el último), o null. */
  restingHr: number | null;
  /** Tus pulsos en reposo de los días anteriores, para saber cuál es tu normal. */
  pastRestingHr: number[];
}

export const SHORT_SLEEP_MIN = 6 * 60;
export const GOOD_SLEEP_MIN = 8 * 60;
/** Cuántos días anteriores hacen falta para saber tu pulso normal. */
export const BASELINE_DAYS = 5;
export const HR_ALARM = 7;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** «5 h 10» o «7 h». */
export function sleepLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

/** Cómo llegas según tu cuerpo, con la razón en una línea; null si no hay nada que decir. */
export function energyFromBody(s: BodySignals): { energy: Energy; reason: string } | null {
  const baseline = s.pastRestingHr.length >= BASELINE_DAYS ? median(s.pastRestingHr) : null;
  const hrUp = baseline !== null && s.restingHr !== null ? Math.round(s.restingHr - baseline) : null;
  if (s.sleepMinutes !== null && s.sleepMinutes > 0 && s.sleepMinutes < SHORT_SLEEP_MIN)
    return { energy: 'low', reason: `Dormiste ${sleepLabel(s.sleepMinutes)}: hoy, suave.` };
  if (hrUp !== null && hrUp >= HR_ALARM) return { energy: 'low', reason: `Tu pulso en reposo está ${hrUp} arriba de lo normal: hoy, suave.` };
  if (s.sleepMinutes !== null && s.sleepMinutes >= GOOD_SLEEP_MIN && (hrUp === null || hrUp <= 2))
    return { energy: 'high', reason: `Dormiste ${sleepLabel(s.sleepMinutes)}: llegas con energía.` };
  return null;
}
