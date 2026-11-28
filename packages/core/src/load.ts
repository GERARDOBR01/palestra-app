export interface DailyLoad {
  /** Fecha local en formato YYYY-MM-DD. */
  date: string;
  /** Suma del sRPE de las sesiones de ese día. */
  load: number;
}

/** Carga de una sesión según sRPE: minutos × esfuerzo percibido (RPE de 1 a 10). */
export function sessionLoad(minutes: number, rpe: number): number {
  if (!Number.isFinite(minutes) || minutes < 0) throw new RangeError(`minutos inválidos: ${minutes}`);
  if (!Number.isFinite(rpe) || rpe < 1 || rpe > 10) throw new RangeError(`RPE fuera de 1-10: ${rpe}`);
  return minutes * rpe;
}

/**
 * Ratio carga aguda:crónica. Compara la media diaria de los últimos 7 días con la de los últimos 28,
 * ambos terminando en `today`. Los días sin entrenar cuentan como 0.
 * Devuelve null si no hay carga crónica con la que comparar.
 */
export function acuteChronicRatio(days: DailyLoad[], today: string): number | null {
  const byDate = new Map<string, number>();
  for (const d of days) byDate.set(d.date, (byDate.get(d.date) ?? 0) + d.load);

  const end = Date.parse(`${today}T00:00:00Z`);
  const sumLast = (n: number) => {
    let total = 0;
    for (let i = 0; i < n; i++) {
      const date = new Date(end - i * 86_400_000).toISOString().slice(0, 10);
      total += byDate.get(date) ?? 0;
    }
    return total;
  };

  const chronic = sumLast(28) / 28;
  if (chronic === 0) return null;
  return sumLast(7) / 7 / chronic;
}
