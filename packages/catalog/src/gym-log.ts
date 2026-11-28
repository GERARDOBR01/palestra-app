import { z } from 'zod';

// Lo que el parser devuelve a partir de una transcripción de gym. Solo guarda lo que se dijo:
// nada de conversiones ni cálculos, eso lo hace el código después.

export const SetType = z.enum(['warmup', 'working', 'top', 'backoff', 'drop', 'amrap', 'myo', 'cluster']);
export type SetType = z.infer<typeof SetType>;

export const GymSet = z
  .object({
    reps: z.number().int().positive().optional(),
    weight: z.number().nonnegative().optional(),
    unit: z.enum(['kg', 'lb']).optional(),
    // El peso dicho es por mancuerna, por mano o por lado.
    per_side: z.boolean().optional(),
    // Series por tiempo (plancha, etc.).
    duration_s: z.number().positive().optional(),
    to_failure: z.boolean().optional(),
    rir: z.number().int().min(0).max(5).optional(),
    // Esfuerzo percibido de esta serie, si se dijo (acepta medios: 8.5).
    rpe: z.number().min(1).max(10).optional(),
    // Solo si se dijo explícitamente ("de calentamiento", "top set", "back-off", "AMRAP"...).
    set_type: SetType.optional(),
    // Tal como se dijo, p. ej. "3-1-1" o "31X0". Solo dígitos y X: así un modelo no puede meter aquí otra cosa.
    tempo: z
      .string()
      .regex(/^([0-9xX]+(-[0-9xX]+){1,3}|[0-9xX]{3,4})$/, 'tempo con forma de 3-1-1')
      .optional(),
  })
  .strict()
  .refine((s) => s.weight === undefined || s.unit !== undefined, { message: 'peso sin unidad' });
export type GymSet = z.infer<typeof GymSet>;

export const GymExerciseEntry = z
  .object({
    exercise_id: z.string(),
    // Vacío si el ejercicio se mencionó sin detalles.
    sets: z.array(GymSet),
    // Los ejercicios con el mismo número se hicieron en superserie.
    superset_group: z.number().int().positive().optional(),
    // "doubtful" cuando el parser dedujo el ejercicio sin estar seguro: la app lo pregunta al confirmar.
    confidence: z.enum(['sure', 'doubtful']).optional(),
  })
  .strict();
export type GymExerciseEntry = z.infer<typeof GymExerciseEntry>;

export const UnknownMention = z
  .object({
    // Lo que se dijo, tal cual.
    text: z.string(),
    // Lo que el parser cree que es, en palabras, para ayudar a crearlo como ejercicio propio.
    guess: z.string().optional(),
  })
  .strict();
export type UnknownMention = z.infer<typeof UnknownMention>;

export const GymLog = z
  .object({
    exercises: z.array(GymExerciseEntry),
    session_rpe: z.number().min(1).max(10).optional(),
    duration_min: z.number().positive().optional(),
    // Cosas que se mencionaron pero no están en el catálogo. Nunca se inventa un id.
    unknown: z.array(UnknownMention).default([]),
  })
  .strict();
export type GymLog = z.infer<typeof GymLog>;
