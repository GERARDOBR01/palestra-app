// Cuánto pesa de verdad una serie. El número que dices depende del ejercicio (catálogo, `load`):
// en la barra es el total; con una mancuerna en cada mano, lo de cada una; en el remo a una mano, lo de un lado.
// Para comparar series (récords, 1RM, «5 kg más») todo se lleva a la misma cuenta del ejercicio.
// Lo guardado no se toca: esto se calcula cada vez (decisión 0003).
import type { GymSet, LoadMode } from '@palestra/catalog';

import { catalogItem } from './body';
import { BAR } from './plates';

export const LB_TO_KG = 0.45359237;

const toKg = (weight: number, unit: 'kg' | 'lb') => (unit === 'lb' ? weight * LB_TO_KG : weight);

/** Cómo se cuenta el peso de un ejercicio. Los propios y los que no lo dicen: el total. */
export function loadMode(exerciseId: string | undefined): LoadMode {
  return (exerciseId && catalogItem(exerciseId)?.load) || 'total';
}

export const LOAD_NAME: Record<LoadMode, string> = { total: 'total', per_hand: 'por mano', per_side: 'por lado' };

/**
 * Si tiene sentido decir lo de un lado: en la barra y las máquinas de discos se cuentan los discos de un lado.
 * En lo propio también, porque no se sabe con qué se hace. En poleas, peso corporal o mancuernas, no.
 */
export function canSplitLoad(exerciseId: string): boolean {
  if (loadMode(exerciseId) !== 'total') return false;
  const item = catalogItem(exerciseId);
  return !item || item.equipment === 'barbell' || item.equipment === 'machine' || item.equipment === 'smith';
}

/**
 * Lo que va junto al peso: «por mano», «por lado» o nada si es el total.
 * En un ejercicio que se cuenta en total, «por lado» es que dijiste los discos de un lado.
 */
export function loadLabel(s: GymSet, exerciseId?: string): string {
  const mode = loadMode(exerciseId);
  if (mode !== 'total') return LOAD_NAME[mode];
  return s.per_side ? LOAD_NAME.per_side : '';
}

/**
 * El peso de la serie en kilos, en la cuenta del ejercicio. 0 sin peso.
 * - Por mano o por lado: el número tal cual (es lo que se compara con otra vez).
 * - Total: si dijiste lo de un lado, el doble, y en la barra, más la barra.
 */
export function setKg(s: GymSet, exerciseId?: string): number {
  if (s.weight === undefined || !s.unit) return 0;
  const w = toKg(s.weight, s.unit);
  if (loadMode(exerciseId) !== 'total' || !s.per_side) return w;
  const bar = exerciseId && catalogItem(exerciseId)?.equipment === 'barbell' ? toKg(BAR[s.unit], s.unit) : 0;
  return 2 * w + bar;
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));

/** Si dijiste los discos de un lado de algo que se cuenta en total: «60 kg en total». Vacío si no hace falta. */
export function totalLine(s: GymSet, exerciseId?: string): string {
  if (!s.per_side || s.weight === undefined || !s.unit || loadMode(exerciseId) !== 'total') return '';
  const kg = setKg(s, exerciseId);
  return `${fmt(s.unit === 'lb' ? kg / LB_TO_KG : kg)} ${s.unit} en total`;
}
