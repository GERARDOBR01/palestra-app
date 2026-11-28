import { GymLog, isExerciseId } from '@palestra/catalog';

export type ValidationResult =
  | {
      ok: true;
      log: GymLog;
      /** Lo que se arregló para poder aceptar el registro. Vacío si el modelo lo hizo todo bien. */
      warnings: string[];
    }
  | { ok: false; errors: string[] };

/**
 * Segunda línea de defensa: lo que diga el modelo no se acepta hasta pasar por aquí.
 * Si la forma está mal, se rechaza entero. Si la forma está bien pero un ejercicio trae un id que no existe,
 * solo ese ejercicio pasa a `unknown` (la app lo pregunta) y el resto del registro se conserva.
 */
export function validateGymLog(raw: unknown): ValidationResult {
  const parsed = GymLog.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`) };
  }
  const invented = parsed.data.exercises.filter((e) => !isExerciseId(e.exercise_id));
  if (invented.length === 0) return { ok: true, log: parsed.data, warnings: [] };
  return {
    ok: true,
    log: {
      ...parsed.data,
      exercises: parsed.data.exercises.filter((e) => isExerciseId(e.exercise_id)),
      unknown: [...parsed.data.unknown, ...invented.map((e) => ({ text: e.exercise_id, guess: 'id que el modelo inventó' }))],
    },
    warnings: invented.map((e) => `id inexistente: ${e.exercise_id} (pasó a desconocidos, con ${e.sets.length} series)`),
  };
}
