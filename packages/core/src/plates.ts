// La calculadora de discos: qué poner de cada lado de la barra para llegar a un peso.
// Barra olímpica (20 kg o 45 lb) y los discos comunes de un gym. Si el peso no se arma exacto, se dice cuánto queda.
export type PlateUnit = 'kg' | 'lb';

export const BAR: Record<PlateUnit, number> = { kg: 20, lb: 45 };
export const PLATES: Record<PlateUnit, number[]> = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] };

export interface PlateLoad {
  /** Los discos de un lado, del más pesado al más ligero. */
  side: number[];
  /** Lo que falta para el peso pedido y no se puede armar con estos discos (0 si es exacto). */
  left: number;
}

/** Null si el peso no llega a la barra sola. */
export function platesFor(weight: number, unit: PlateUnit, bar = BAR[unit], plates = PLATES[unit]): PlateLoad | null {
  if (!Number.isFinite(weight) || weight < bar) return null;
  // En centésimas, para que 1.25 no arrastre errores de coma flotante.
  let rest = Math.round(((weight - bar) / 2) * 100);
  const side: number[] = [];
  for (const p of plates) {
    const c = Math.round(p * 100);
    while (rest >= c) {
      side.push(p);
      rest -= c;
    }
  }
  return { side, left: (rest * 2) / 100 };
}

const num = (n: number) => String(n).replace('.', ',');

/** Tu barra y tus discos (Tú), si no son los de siempre. */
export interface Gear {
  bar?: number;
  /** Los que hay en tu gym, en cualquier orden. */
  plates?: number[];
}

/** «Por lado: 20 + 10 + 2,5», «Solo la barra», o vacío si no aplica. */
export function platesLine(weight: number | undefined, unit: PlateUnit, gear: Gear = {}): string {
  if (weight === undefined) return '';
  const plates = gear.plates?.length ? [...gear.plates].sort((a, b) => b - a) : PLATES[unit];
  const load = platesFor(weight, unit, gear.bar ?? BAR[unit], plates);
  if (!load) return '';
  if (!load.side.length) return load.left ? '' : 'Solo la barra.';
  const base = `Por lado: ${load.side.map(num).join(' + ')}`;
  return load.left ? `${base}. Sobran ${num(load.left)} ${unit} que no se arman con discos.` : `${base}.`;
}
