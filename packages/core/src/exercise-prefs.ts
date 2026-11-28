// Lo que aprende la app al tocar un ejercicio (decisión 0014): nada se pregunta solo; lo dices tú.
// - «No me gusta»: no vuelve a salir en ninguna rutina hasta que lo quites en Tú.
// - «Me duele»: se anota el dolor de esa articulación (como en Dolores) y la rutina aparta lo que la carga.
// - «Cambiar»: no hace falta guardarlo aparte. La rutina prefiere lo que más repites, así que el cambio pesa solo.
// Vive en el teléfono (apps/mobile/src/lib/exercise-prefs.ts); aquí solo las reglas, sin estado.
import type { Joint } from '@palestra/catalog';

import { catalogItem } from './body';
import type { Fit } from './profile';
import { similarExercises } from './routine';

export interface ExercisePrefs {
  /** Los ejercicios que no quieres que la app te proponga, del más reciente al más viejo. */
  disliked: string[];
}

export const EMPTY_EXERCISE_PREFS: ExercisePrefs = { disliked: [] };

/** «No me gusta»: lo pone primero; si ya estaba, no se repite. */
export function dislike(prefs: ExercisePrefs, exerciseId: string): ExercisePrefs {
  return { ...prefs, disliked: [exerciseId, ...prefs.disliked.filter((id) => id !== exerciseId)] };
}

/** Deshacer «No me gusta» (Tú > Ejercicios que no quieres). */
export function undislike(prefs: ExercisePrefs, exerciseId: string): ExercisePrefs {
  return { ...prefs, disliked: prefs.disliked.filter((id) => id !== exerciseId) };
}

/** Lo que la rutina no debe proponer. */
export const excludedIds = (prefs: ExercisePrefs): Set<string> => new Set(prefs.disliked);

/** Las articulaciones que carga un ejercicio, para preguntar en «Me duele» dónde. Vacío si no es del catálogo. */
export const jointsOf = (exerciseId: string): Joint[] => [...(catalogItem(exerciseId)?.joints ?? [])];

/**
 * El que entra hoy en lugar de otro: el parecido más común que no cargue lo que duele, que no esté excluido y que no
 * esté ya en la rutina. Null si no hay ninguno (entonces se quita).
 */
export function replacementFor(
  exerciseId: string,
  opts: { avoid?: Set<Joint>; exclude?: Set<string>; inRoutine?: string[]; fit?: Fit } = {},
): string | null {
  const taken = new Set(opts.inRoutine ?? []);
  const options = similarExercises(exerciseId, opts.avoid ?? new Set(), 20, opts.exclude ?? new Set(), opts.fit);
  return options.find((e) => !taken.has(e.id))?.id ?? null;
}
