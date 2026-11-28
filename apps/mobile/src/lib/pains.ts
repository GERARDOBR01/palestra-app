// Anotar o quitar un dolor: lo mismo desde Hoy («Me duele»), Dolores, la bienvenida y el menú de un ejercicio.
// Un dolor queda abierto hasta que lo quitas, así Palestra sabe desde cuándo dura (y luego, tu historial).
import type { Joint } from '@palestra/catalog';
import type { PainLevel } from '@palestra/core';
import { randomUUID } from 'expo-crypto';

import type { OutboxState } from './outbox';
import type { PainRow } from './rows';

/**
 * Pone una articulación en un nivel (0 = ya no duele) y lo manda al buzón. Devuelve cómo queda: la fila abierta, o null.
 * «Duele» (2) y «Fuerte» (3) apartan de la rutina lo que carga esa articulación; una molestia (1) solo se anota.
 */
export function putPain(put: OutboxState['put'], open: PainRow | undefined, joint: Joint, level: PainLevel | 0, today: string): PainRow | null {
  if (level === 0) {
    // Si empezó «mañana» (una fecha mal puesta), se cierra el mismo día en que empezó.
    if (open) put('pain', `pain:${open.id}`, rowOf(open, { ended_on: open.started_on > today ? open.started_on : today }));
    return null;
  }
  const row: PainRow = open ? rowOf(open, { level }) : { id: randomUUID(), joint, level, started_on: today, ended_on: null };
  put('pain', `pain:${row.id}`, row);
  return row;
}

/** Solo las columnas de la tabla: lo que se calcula en la app (cuántos días, si sigue abierto) no sube a la nube. */
const rowOf = (p: PainRow, patch: Partial<PainRow>): PainRow => ({
  id: p.id,
  joint: p.joint,
  level: p.level,
  started_on: p.started_on,
  ended_on: p.ended_on,
  ...patch,
});
