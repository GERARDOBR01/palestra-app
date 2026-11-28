import { describe, expect, it } from 'vitest';

import { bjj, gym, sets, TODAY } from './test-helpers';
import { e1rm, exerciseHistory, isWeightRecord, markOf, recordsOf, trendOf, weeklyCounts } from './records';

describe('récords por ejercicio', () => {
  const history = exerciseHistory(
    [
      gym(1, [['bench_press', sets(3, 5, 90)]]),
      gym(4, [['bench_press', sets(3, 8, 80)], ['pull_up', sets(3, 10)]]),
      gym(8, [['bench_press', [{ reps: 10, weight: 160, unit: 'lb' }]]]),
    ],
    'bench_press',
  );

  it('las veces que lo hiciste, de la más reciente a la más antigua', () => {
    expect(history.map((h) => h.sets.length)).toEqual([3, 3, 1]);
  });

  it('1RM estimado: Epley en kilos, y nada con más de 12 reps o sin peso', () => {
    expect(e1rm({ reps: 1, weight: 100, unit: 'kg' })).toBe(100);
    expect(e1rm({ reps: 10, weight: 60, unit: 'kg' })).toBeCloseTo(80);
    expect(e1rm({ reps: 15, weight: 60, unit: 'kg' })).toBeNull();
    expect(e1rm({ reps: 10 })).toBeNull();
  });

  it('la serie más pesada compara kilos con libras, y el mejor 1RM', () => {
    const r = recordsOf(history);
    expect(r.heaviest).toEqual({ reps: 5, weight: 90, unit: 'kg' });
    expect(r.best1rm).toBe(105);
    expect(r.sessions).toBe(3);
  });

  it('la mejor marca en pocas palabras', () => {
    expect(markOf(recordsOf(history))).toBe('90 kg × 5');
    expect(markOf(recordsOf(exerciseHistory([gym(1, [['plank', [{ duration_s: 60 }]]])], 'plank')))).toBe('60 s');
    expect(markOf(recordsOf([]))).toBe('');
  });

  it('sin peso: máximas reps', () => {
    const r = recordsOf(exerciseHistory([gym(4, [['pull_up', [{ reps: 10 }, { reps: 12 }]]])], 'pull_up'));
    expect(r).toMatchObject({ heaviest: null, best1rm: null, maxReps: 12 });
  });

  it('la tendencia va de lo más antiguo a hoy', () => {
    expect(trendOf(history).map((t) => t.value)).toEqual([97, 101.5, 105]);
  });

  it('récord de peso solo si superó lo de antes', () => {
    expect(isWeightRecord(history)).toBe(true);
    // 80 kg contra 160 lb (72.6 kg): también.
    expect(isWeightRecord(history.slice(1))).toBe(true);
    const lighter = exerciseHistory([gym(1, [['bench_press', sets(3, 10, 70)]]), gym(4, [['bench_press', sets(3, 8, 80)]])], 'bench_press');
    expect(isWeightRecord(lighter)).toBe(false);
    expect(isWeightRecord(history.slice(0, 1))).toBe(false);
  });
});

describe('el peso en la cuenta de cada ejercicio', () => {
  it('en sentadilla, 40 por lado (100 con la barra) le gana a 90 en total', () => {
    const h = exerciseHistory(
      [gym(1, [['back_squat', [{ reps: 5, weight: 40, unit: 'kg', per_side: true }]]]), gym(4, [['back_squat', sets(1, 5, 90)]])],
      'back_squat',
    );
    expect(recordsOf(h).heaviest).toEqual({ reps: 5, weight: 40, unit: 'kg', per_side: true });
    expect(isWeightRecord(h)).toBe(true);
    expect(markOf(recordsOf(h))).toBe('40 kg por lado × 5');
  });

  it('con mancuernas la marca dice por mano, aunque no se haya dicho', () => {
    const h = exerciseHistory([gym(1, [['dumbbell_curl', sets(3, 10, 16)]])], 'dumbbell_curl');
    expect(markOf(recordsOf(h))).toBe('16 kg por mano × 10');
    expect(recordsOf(h).best1rm).toBe(21.5);
  });
});

describe('sesiones por semana', () => {
  it('cuenta gym y jiu jitsu por semana, de la más antigua a esta', () => {
    const w = weeklyCounts([gym(0, []), gym(1, []), bjj(2, 'sparring'), gym(9, [])], TODAY, 3);
    expect(w).toHaveLength(3);
    expect(w.at(-1)).toMatchObject({ gym: 2, bjj: 1 });
    expect(w.reduce((n, c) => n + c.gym, 0)).toBe(3);
  });
});
