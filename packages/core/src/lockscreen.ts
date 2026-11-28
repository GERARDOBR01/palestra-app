// Lo que dice la notificación fija del entreno (la que se ve con el teléfono bloqueado): la serie que sigue y, si estás
// descansando, a qué hora termina. Función pura; la app la pinta y la actualiza con cada cambio.
import { exerciseName, summarizeSets } from './confirm';
import type { Draft } from './guided';
import { nextSetInOrder, partnersOf } from './supersets';

export interface LockScreen {
  title: string;
  body: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Null si ya no queda ninguna serie: la notificación se quita. */
export function lockScreen(d: Draft, restEndsAt: number | null, now: number): LockScreen | null {
  const at = nextSetInOrder(d);
  if (!at) return null;
  const [i, j] = at;
  const ex = d.log.exercises[i]!;
  const set = ex.sets[j]!;
  const title = `${exerciseName(ex.exercise_id)} · serie ${j + 1} de ${ex.sets.length}`;
  const what = summarizeSets([set], ex.exercise_id).replace(/^1 de /, '');
  const pair = partnersOf(d.log.exercises, i).length ? ' En superserie.' : '';
  if (restEndsAt !== null && restEndsAt > now) {
    const end = new Date(restEndsAt);
    return { title, body: `Descansa hasta las ${end.getHours()}:${pad(end.getMinutes())}. Luego: ${what}.${pair}` };
  }
  return { title, body: `Ahora: ${what}.${pair}` };
}
