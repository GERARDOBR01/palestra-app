import { describe, expect, it } from 'vitest';

import { draftFromRoutine } from './guided';
import { applySpoken, nextSet, numberTokens, parseSpokenSet } from './spoken';

const set = (text: string) => {
  const s = parseSpokenSet(text);
  return s?.kind === 'set' ? s.patch : s;
};

describe('numberTokens', () => {
  it('convierte palabras de número', () => {
    expect(numberTokens('ochenta y cinco')).toEqual([85]);
    expect(numberTokens('ciento veinte')).toEqual([120]);
    expect(numberTokens('ciento dos y medio')).toEqual([102.5]);
    expect(numberTokens('veintidós punto cinco')).toEqual([22.5]);
    expect(numberTokens('8 con 82,5kg')).toEqual([8, 'con', 82.5, 'kg']);
    expect(numberTokens('ocho y ocho')).toEqual([8, 'y', 8]);
  });
});

describe('parseSpokenSet', () => {
  it('reps con peso y peso por reps', () => {
    expect(set('ocho con ochenta')).toEqual({ reps: 8, weight: 80 });
    expect(set('ochenta y cinco por ocho')).toEqual({ reps: 8, weight: 85 });
    expect(set('8 x 100')).toEqual({ reps: 100, weight: 8 });
    expect(set('100 x 8')).toEqual({ reps: 8, weight: 100 });
  });
  it('las unidades dichas mandan sobre el orden', () => {
    expect(set('ochenta kilos ocho')).toEqual({ weight: 80, unit: 'kg', reps: 8 });
    expect(set('diez repeticiones con cuarenta y cinco libras')).toEqual({ reps: 10, weight: 45, unit: 'lb' });
    expect(set('ocho reps')).toEqual({ reps: 8 });
  });
  it('un número suelto son las reps', () => {
    expect(set('doce')).toEqual({ reps: 12 });
    expect(set('Fueron 10.')).toEqual({ reps: 10 });
  });
  it('tiempo, fallo y esfuerzo', () => {
    expect(set('cuarenta y cinco segundos')).toEqual({ duration_s: 45 });
    expect(set('un minuto')).toEqual({ duration_s: 60 });
    expect(set('seis al fallo')).toEqual({ reps: 6, to_failure: true });
    expect(set('ocho con cien esfuerzo nueve')).toEqual({ reps: 8, weight: 100, rpe: 9 });
  });
  it('«igual» marca la serie como estaba; saltar y deshacer son órdenes', () => {
    expect(set('igual')).toEqual({});
    expect(set('lista')).toEqual({});
    expect(parseSpokenSet('saltar')).toEqual({ kind: 'skip' });
    expect(parseSpokenSet('borra esa')).toEqual({ kind: 'undo' });
  });
  it('lo que no entiende con seguridad no toca nada', () => {
    expect(parseSpokenSet('')).toBeNull();
    expect(parseSpokenSet('qué calor hace')).toBeNull();
    expect(parseSpokenSet('tres de ocho con ochenta')).toBeNull();
    expect(parseSpokenSet('ocho con mil')).toBeNull();
    expect(parseSpokenSet('uno dos tres')).toBeNull();
  });
});

describe('applySpoken', () => {
  const draft = () =>
    draftFromRoutine(
      {
        focus: 'push',
        intensity: 'train',
        exercises: [
          { exercise_id: 'bench_press', sets: [{ reps: 8, weight: 80, unit: 'kg' }, { reps: 8, weight: 80, unit: 'kg' }], last: null, progression: null },
          { exercise_id: 'plank', sets: [{ duration_s: 30 }], last: null, progression: null },
        ],
      },
      'id',
      '2026-11-17T18:00:00.000Z',
    );

  it('marca la próxima serie con lo dicho y hereda la unidad', () => {
    const one = applySpoken(draft(), { kind: 'set', patch: { reps: 7, weight: 82.5 } });
    expect(one.marked).toEqual([0, 0]);
    expect(one.draft.log.exercises[0]!.sets[0]).toEqual({ reps: 7, weight: 82.5, unit: 'kg' });
    expect(one.draft.done[0]).toEqual([true, false]);
    const two = applySpoken(one.draft, { kind: 'set', patch: {} });
    expect(two.draft.done[0]).toEqual([true, true]);
    expect(nextSet(two.draft)).toEqual([1, 0]);
  });
  it('deshacer desmarca la última', () => {
    const one = applySpoken(draft(), { kind: 'set', patch: {} });
    const back = applySpoken(one.draft, { kind: 'undo' });
    expect(back.draft.done[0]).toEqual([false, false]);
    expect(back.marked).toBeNull();
  });
  it('sin series pendientes no hace nada', () => {
    let d = draft();
    for (let k = 0; k < 3; k++) d = applySpoken(d, { kind: 'set', patch: {} }).draft;
    expect(nextSet(d)).toBeNull();
    expect(applySpoken(d, { kind: 'set', patch: { reps: 5 } }).draft).toBe(d);
  });
});
