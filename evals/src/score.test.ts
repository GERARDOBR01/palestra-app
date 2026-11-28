import { GymLog } from '@palestra/catalog';
import { describe, expect, it } from 'vitest';

import { extraQuestions, outcome, scoreCase, summarize, summarizeOutcomes } from './score';

const log = (raw: unknown) => GymLog.parse(raw);
const bench = { exercise_id: 'bench_press', sets: [{ reps: 8, weight: 80, unit: 'kg' }] };

describe('scoreCase', () => {
  it('es perfecto si todo coincide, aunque false aparezca como campo', () => {
    const actual = log({ exercises: [{ ...bench, sets: [{ reps: 8, weight: 80, unit: 'kg', to_failure: false }] }] });
    expect(scoreCase(log({ exercises: [bench] }), actual).perfect).toBe(true);
  });

  it('marca series distintas sin perder el ejercicio', () => {
    const actual = log({ exercises: [{ ...bench, sets: [{ reps: 8, weight: 70, unit: 'kg' }] }] });
    const s = scoreCase(log({ exercises: [bench] }), actual);
    expect(s).toMatchObject({ perfect: false, exercisesMatched: 1, setsCorrect: 0 });
    expect(s.diffs).toEqual(['bench_press: esperaba [1 × 8 reps 80 kg] y recibió [1 × 8 reps 70 kg]']);
  });

  it('cuenta ejercicios que faltan y que sobran', () => {
    const actual = log({ exercises: [{ exercise_id: 'deadlift', sets: [] }] });
    const s = scoreCase(log({ exercises: [bench] }), actual);
    expect(s.diffs).toEqual(['falta bench_press', 'sobra deadlift']);
  });

  it('compara superseries sin importar el número de grupo', () => {
    const exp = log({ exercises: [
      { exercise_id: 'leg_extension', sets: [], superset_group: 1 },
      { exercise_id: 'leg_curl', sets: [], superset_group: 1 },
    ] });
    const act = log({ exercises: [
      { exercise_id: 'leg_extension', sets: [], superset_group: 2 },
      { exercise_id: 'leg_curl', sets: [], superset_group: 2 },
    ] });
    expect(scoreCase(exp, act).perfect).toBe(true);
  });

  it('exige marcar como dudoso lo que se esperaba dudoso', () => {
    const exp = log({ exercises: [{ ...bench, confidence: 'doubtful' }] });
    expect(scoreCase(exp, log({ exercises: [bench] })).diffs).toEqual(['bench_press: debía marcarse como dudoso']);
    expect(scoreCase(exp, exp).perfect).toBe(true);
  });

  it('una respuesta inválida no encuentra nada', () => {
    expect(scoreCase(log({ exercises: [bench] }), null)).toMatchObject({ perfect: false, exercisesMatched: 0 });
  });
});

describe('summarize', () => {
  it('calcula proporciones', () => {
    const exp = log({ exercises: [bench] });
    const s = summarize([scoreCase(exp, exp), scoreCase(exp, null)]);
    expect(s).toMatchObject({ cases: 2, perfect: 1, invalid: 1, recall: 0.5, precision: 1, setsAccuracy: 1 });
  });
});

describe('outcome', () => {
  const exp = log({ exercises: [bench] });
  const wrong = { exercise_id: 'bench_press', sets: [{ reps: 8, weight: 18, unit: 'kg' }] };

  it('perfecto, roto y error silencioso', () => {
    expect(outcome(exp, log({ exercises: [bench] }))).toBe('perfect');
    expect(outcome(exp, null)).toBe('broken');
    expect(outcome(exp, log({ exercises: [wrong] }))).toBe('silent');
  });

  it('un error marcado como dudoso se pregunta', () => {
    expect(outcome(exp, log({ exercises: [{ ...wrong, confidence: 'doubtful' }] }))).toBe('asks');
  });

  it('un ejercicio que falta se salva solo si algo invita a revisar', () => {
    expect(outcome(exp, log({ exercises: [] }))).toBe('silent');
    expect(outcome(exp, log({ exercises: [], unknown: [{ text: 'calón 4 de 12' }] }))).toBe('asks');
  });

  it('un ejercicio de más dicho como seguro es silencioso, aunque otro esté dudoso', () => {
    const extra = { exercise_id: 'deadlift', sets: [{ reps: 5 }] };
    expect(outcome(exp, log({ exercises: [{ ...bench, confidence: 'doubtful' }, extra] }))).toBe('silent');
  });

  it('cuenta las preguntas de más y resume', () => {
    expect(extraQuestions(exp, log({ exercises: [{ ...bench, confidence: 'doubtful' }] }))).toBe(1);
    const s = summarizeOutcomes([{ outcome: 'perfect' }, { outcome: 'asks', extra: 1 }, { outcome: 'silent' }, { outcome: 'broken' }]);
    expect(s).toMatchObject({ total: 4, useful: 0.5, silent: 1, broken: 1, extraQuestions: 1 });
  });
});
