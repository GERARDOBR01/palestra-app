import { describe, expect, it } from 'vitest';

import { canSplitLoad, loadLabel, loadMode, setKg, totalLine } from './weight';

describe('loadMode', () => {
  it('sale del catálogo; lo propio y lo que no lo dice es el total', () => {
    expect(loadMode('bench_press')).toBe('total');
    expect(loadMode('dumbbell_curl')).toBe('per_hand');
    expect(loadMode('dumbbell_row')).toBe('per_side');
    expect(loadMode('goblet_squat')).toBe('total');
    expect(loadMode('u_remo_landmine')).toBe('total');
    expect(loadMode(undefined)).toBe('total');
  });
});

describe('canSplitLoad', () => {
  it('solo en la barra, las máquinas y lo propio', () => {
    expect(['back_squat', 'leg_press', 'u_remo_landmine'].map(canSplitLoad)).toEqual([true, true, true]);
    expect(['pull_up', 'triceps_pushdown', 'dumbbell_curl', 'dumbbell_row'].map(canSplitLoad)).toEqual([false, false, false, false]);
  });
});

describe('loadLabel', () => {
  it('dice por mano o por lado según el ejercicio, aunque no se haya dicho', () => {
    expect(loadLabel({ reps: 10, weight: 20, unit: 'kg' }, 'dumbbell_curl')).toBe('por mano');
    expect(loadLabel({ reps: 10, weight: 30, unit: 'kg' }, 'dumbbell_row')).toBe('por lado');
    expect(loadLabel({ reps: 5, weight: 100, unit: 'kg' }, 'back_squat')).toBe('');
    expect(loadLabel({ reps: 5, weight: 40, unit: 'kg', per_side: true }, 'back_squat')).toBe('por lado');
  });
});

describe('setKg', () => {
  it('en lo que se cuenta en total, lo de un lado es el doble más la barra', () => {
    expect(setKg({ reps: 5, weight: 40, unit: 'kg', per_side: true }, 'back_squat')).toBe(100);
    expect(setKg({ reps: 5, weight: 100, unit: 'kg' }, 'back_squat')).toBe(100);
    // En la prensa no hay barra: solo el doble.
    expect(setKg({ reps: 10, weight: 60, unit: 'kg', per_side: true }, 'leg_press')).toBe(120);
  });

  it('con mancuernas o a una mano, el número tal cual: se compara con lo de otra vez', () => {
    expect(setKg({ reps: 10, weight: 20, unit: 'kg', per_side: true }, 'dumbbell_curl')).toBe(20);
    expect(setKg({ reps: 10, weight: 20, unit: 'kg' }, 'dumbbell_curl')).toBe(20);
  });

  it('en libras se pasa a kilos, y sin peso es 0', () => {
    expect(setKg({ reps: 5, weight: 45, unit: 'lb', per_side: true }, 'bench_press')).toBeCloseTo(135 * 0.45359237);
    expect(setKg({ reps: 10 }, 'pull_up')).toBe(0);
  });
});

describe('totalLine', () => {
  it('dice el total solo si se dijeron los discos de un lado', () => {
    expect(totalLine({ reps: 5, weight: 40, unit: 'kg', per_side: true }, 'back_squat')).toBe('100 kg en total');
    expect(totalLine({ reps: 5, weight: 45, unit: 'lb', per_side: true }, 'bench_press')).toBe('135 lb en total');
    expect(totalLine({ reps: 5, weight: 100, unit: 'kg' }, 'back_squat')).toBe('');
    expect(totalLine({ reps: 10, weight: 20, unit: 'kg', per_side: true }, 'dumbbell_curl')).toBe('');
  });
});
