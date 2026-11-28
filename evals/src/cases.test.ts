import { isExerciseId } from '@palestra/catalog';
import { describe, expect, it } from 'vitest';

import { GYM_CASES } from './cases';

describe('casos de gym', () => {
  it('tienen ids únicos', () => {
    const ids = GYM_CASES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(GYM_CASES.map((c) => [c.id, c] as const))('%s solo usa ejercicios del catálogo', (_, c) => {
    for (const entry of c.expected.exercises) {
      expect(isExerciseId(entry.exercise_id), entry.exercise_id).toBe(true);
    }
  });

  it.each(GYM_CASES.map((c) => [c.id, c] as const))('%s tiene superseries de al menos dos ejercicios', (_, c) => {
    const groups = new Map<number, number>();
    for (const entry of c.expected.exercises) {
      if (entry.superset_group) groups.set(entry.superset_group, (groups.get(entry.superset_group) ?? 0) + 1);
    }
    for (const count of groups.values()) expect(count).toBeGreaterThanOrEqual(2);
  });
});
