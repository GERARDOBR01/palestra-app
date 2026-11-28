import { z } from 'zod';

export const Joint = z.enum(['neck', 'shoulder', 'elbow', 'wrist', 'hand', 'lower_back', 'hip', 'knee', 'ankle']);
export type Joint = z.infer<typeof Joint>;
