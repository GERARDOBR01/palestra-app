// Juntar tus rutinas del teléfono con las de la nube (decisión 0020). La lista va entera; gana la más reciente.
// - Si algo espera subir en el buzón, eso es lo último que hiciste aquí: no se toca, ya va a subir.
// - Un teléfono que traía rutinas de antes de la nube no tiene fecha: se juntan las dos listas para no perder ninguna.
import type { Template } from './templates';

export interface RoutinesCopy {
  templates: Template[];
  /** Cuándo cambió por última vez (ISO 8601), o null si nunca se marcó (rutinas de antes de la nube). */
  updated_at: string | null;
}

export type RoutinesStep =
  /** Nada que hacer. */
  | { kind: 'keep' }
  /** Subir lo del teléfono tal cual. */
  | { kind: 'push' }
  /** Guardar esta lista en el teléfono; con `push`, subirla también (fue una mezcla). */
  | { kind: 'adopt'; templates: Template[]; push: boolean };

const time = (iso: string | null) => (iso ? Date.parse(iso) : NaN);

/** Qué hacer al leer la nube. `cloud` null: nunca se ha subido nada. */
export function syncRoutines(phone: RoutinesCopy, cloud: RoutinesCopy | null, waitingToUpload: boolean): RoutinesStep {
  if (waitingToUpload) return { kind: 'keep' };
  if (!cloud) return phone.templates.length > 0 ? { kind: 'push' } : { kind: 'keep' };
  if (phone.updated_at === null) {
    if (phone.templates.length === 0) return cloud.templates.length > 0 ? { kind: 'adopt', templates: cloud.templates, push: false } : { kind: 'keep' };
    if (cloud.templates.length === 0) return { kind: 'push' };
    const known = new Set(cloud.templates.map((t) => t.id));
    const extra = phone.templates.filter((t) => !known.has(t.id));
    return extra.length > 0 ? { kind: 'adopt', templates: [...cloud.templates, ...extra], push: true } : { kind: 'adopt', templates: cloud.templates, push: false };
  }
  const p = time(phone.updated_at);
  const c = time(cloud.updated_at);
  if (Number.isNaN(c) || p > c) return { kind: 'push' };
  if (c > p) return { kind: 'adopt', templates: cloud.templates, push: false };
  return { kind: 'keep' };
}
