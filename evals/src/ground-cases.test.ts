import { groundLog } from '@palestra/parser';
import { describe, expect, it } from 'vitest';

import { GYM_CASES } from './cases';
import { scoreCase } from './score';

// Si una regla del anclaje estropea un registro correcto, hay que corregir la regla, no el caso.
describe('el anclaje no estropea ningún registro correcto', () => {
  for (const c of GYM_CASES) {
    it(c.id, () => {
      const g = groundLog(c.expected, c.transcript);
      expect(scoreCase(c.expected, g.log).perfect).toBe(true);
      // Lo único que puede hacer con un registro correcto es preguntar por un ejercicio descrito sin su nombre.
      for (const n of g.notes) expect(n).toMatch(/dudoso, no se nombró tal cual$/);
    });
  }
});
