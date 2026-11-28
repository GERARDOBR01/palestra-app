import { GymLog } from '@palestra/catalog';
import { z } from 'zod';

import gymCasesData from '../gym/cases.json';

export const GymCase = z
  .object({
    id: z.string().regex(/^gym-\d{3}$/),
    // synthetic: inventado para arrancar. real: salió de un registro real del usuario.
    source: z.enum(['synthetic', 'real']),
    tags: z.array(z.string()),
    transcript: z.string().min(1),
    expected: GymLog,
  })
  .strict();
export type GymCase = z.infer<typeof GymCase>;

export const GYM_CASES: GymCase[] = z.array(GymCase).parse(gymCasesData);
