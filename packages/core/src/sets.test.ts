import { describe, expect, it } from 'vitest';

import { isWork, nextSetKind, setKind, withSetKind } from './sets';

describe('tipo de serie', () => {
  it('lee el tipo de los dos campos', () => {
    expect(setKind({ reps: 8 })).toBe('normal');
    expect(setKind({ reps: 8, set_type: 'warmup' })).toBe('warmup');
    expect(setKind({ reps: 8, to_failure: true })).toBe('failure');
    expect(setKind({ reps: 8, set_type: 'drop' })).toBe('drop');
    expect(setKind({ reps: 8, set_type: 'top' })).toBe('normal');
  });
  it('cambia el tipo sin tocar lo demás', () => {
    const s = { reps: 8, weight: 80, unit: 'kg' as const, to_failure: true };
    expect(withSetKind(s, 'warmup')).toEqual({ reps: 8, weight: 80, unit: 'kg', set_type: 'warmup' });
    expect(withSetKind(withSetKind(s, 'drop'), 'normal')).toEqual({ reps: 8, weight: 80, unit: 'kg' });
    expect(withSetKind({ reps: 5 }, 'failure')).toEqual({ reps: 5, to_failure: true });
  });
  it('da la vuelta completa', () => {
    expect(['normal', 'warmup', 'failure', 'drop'].map((k) => nextSetKind(k as never))).toEqual(['warmup', 'failure', 'drop', 'normal']);
  });
  it('el calentamiento no es trabajo', () => {
    expect(isWork({ reps: 10, set_type: 'warmup' })).toBe(false);
    expect(isWork({ reps: 10, set_type: 'drop' })).toBe(true);
  });
});
