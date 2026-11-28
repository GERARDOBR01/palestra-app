import { describe, expect, it } from 'vitest';

import { gymLogJsonSchema, gymSystemPrompt } from './prompt';
import { validateGymLog } from './validate';

describe('validateGymLog', () => {
  it('acepta un registro válido y rellena unknown', () => {
    const r = validateGymLog({ exercises: [{ exercise_id: 'bench_press', sets: [{ reps: 8, weight: 80, unit: 'kg' }] }] });
    expect(r).toEqual({
      ok: true,
      log: { exercises: [{ exercise_id: 'bench_press', sets: [{ reps: 8, weight: 80, unit: 'kg' }] }], unknown: [] },
      warnings: [],
    });
  });

  it('un id inventado pasa a desconocidos sin tirar el resto del registro', () => {
    const r = validateGymLog({
      exercises: [
        { exercise_id: 'bench_press', sets: [{ reps: 8 }] },
        { exercise_id: 'press_banca', sets: [{ reps: 5 }, { reps: 5 }] },
      ],
      session_rpe: 7,
    });
    expect(r).toEqual({
      ok: true,
      log: {
        exercises: [{ exercise_id: 'bench_press', sets: [{ reps: 8 }] }],
        session_rpe: 7,
        unknown: [{ text: 'press_banca', guess: 'id que el modelo inventó' }],
      },
      warnings: ['id inexistente: press_banca (pasó a desconocidos, con 2 series)'],
    });
  });

  it('rechaza peso sin unidad y campos inventados', () => {
    expect(validateGymLog({ exercises: [{ exercise_id: 'bench_press', sets: [{ weight: 80 }] }] }).ok).toBe(false);
    expect(validateGymLog({ exercises: [], mood: 'feliz' }).ok).toBe(false);
  });
});

describe('prompt', () => {
  it('incluye todo el catálogo', () => {
    expect(gymSystemPrompt()).toContain('bench_press | Press banca');
    expect(gymSystemPrompt()).toContain('serrucho');
  });

  it('genera un esquema JSON sin $schema', () => {
    const schema = gymLogJsonSchema();
    expect(schema.type).toBe('object');
    expect(schema).not.toHaveProperty('$schema');
  });
});
