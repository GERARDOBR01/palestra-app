import type { GymSet } from '@palestra/catalog';
import { describe, expect, it } from 'vitest';

import { closingLine, exerciseList, improvement, weekOrdinal, type LoggedSession } from './progress';

const kg = (weight: number, r = 8): GymSet => ({ reps: r, weight, unit: 'kg' });
const session = (date: string, exercises: [string, GymSet[]][]): LoggedSession => ({
  date,
  exercises: exercises.map(([exercise_id, sets]) => ({ exercise_id, sets })),
});

describe('improvement', () => {
  it('dice cuánto peso más, en la unidad de hoy', () => {
    expect(improvement([kg(80), kg(85, 5)], [kg(80)])).toBe('5 kg más que la última vez');
    expect(improvement([kg(82.5)], [kg(80)])).toBe('2.5 kg más que la última vez');
    expect(improvement([{ reps: 8, weight: 185, unit: 'lb' }], [{ reps: 8, weight: 80, unit: 'kg' }])).toBe('8.5 lb más que la última vez');
    expect(improvement([kg(85)], [{ reps: 8, weight: 185, unit: 'lb' }])).toBe('1 kg más que la última vez');
  });

  it('con el mismo peso, cuenta las reps de la serie más pesada', () => {
    expect(improvement([kg(80, 10), kg(60, 12)], [kg(80, 8)])).toBe('2 reps más con el mismo peso');
    expect(improvement([kg(80, 9)], [kg(80, 8)])).toBe('1 rep más con el mismo peso');
  });

  it('no dice nada si no mejoró o no se puede comparar', () => {
    expect(improvement([kg(75)], [kg(80)])).toBeNull();
    expect(improvement([kg(80, 8)], [kg(80, 8)])).toBeNull();
    expect(improvement([{ ...kg(30), per_side: true }], [kg(50)])).toBeNull();
    expect(improvement([kg(80)], [{ reps: 12 }])).toBeNull();
    expect(improvement([], [kg(80)])).toBeNull();
  });

  it('con el ejercicio, compara en su cuenta: lo de un lado contra el total, y por mano', () => {
    // 30 por lado en press banca son 80 con la barra.
    expect(improvement([{ ...kg(30), per_side: true }], [kg(70)], 'bench_press')).toBe('10 kg más que la última vez');
    expect(improvement([kg(20, 10)], [kg(18, 10)], 'dumbbell_curl')).toBe('2 kg más por mano que la última vez');
  });

  it('sin peso compara reps, y por tiempo compara segundos', () => {
    expect(improvement([{ reps: 12 }, { reps: 10 }], [{ reps: 10 }])).toBe('2 reps más que la última vez');
    expect(improvement([{ duration_s: 90 }], [{ duration_s: 60 }])).toBe('30 s más que la última vez');
  });
});

describe('closingLine', () => {
  it('cuenta la sesión dentro de su semana (de lunes a domingo)', () => {
    const line = closingLine([
      session('2026-11-11', [['plank', [{ duration_s: 60 }]]]),
      session('2026-11-10', []),
      session('2026-11-09', []),
      session('2026-11-08', []), // domingo: semana anterior
    ]);
    expect(line).toBe('Tercera sesión de la semana.');
    expect(closingLine([session('2026-11-11', [])])).toBe('Primera sesión de la semana.');
    expect(closingLine([])).toBeNull();
  });

  it('dice cuánto duró, si se sabe', () => {
    expect(closingLine([{ ...session('2026-11-11', []), minutes: 58 }])).toBe('Primera sesión de la semana, 58 minutos.');
    expect(closingLine([{ ...session('2026-11-11', [['bench_press', [kg(85)]]]), minutes: 70 }, session('2026-11-04', [['bench_press', [kg(80)]]])])).toBe(
      'Primera sesión de la semana, 1 h 10 min. Press banca: 5 kg más que la última vez.',
    );
    expect(closingLine([{ ...session('2026-11-11', []), minutes: 120 }])).toBe('Primera sesión de la semana, 2 horas.');
  });

  it('agrega la primera mejora, comparando con la última vez que se hizo cada ejercicio', () => {
    const line = closingLine([
      session('2026-11-11', [['barbell_row', [kg(60)]], ['bench_press', [kg(85)]]]),
      session('2026-11-10', [['back_squat', [kg(120)]]]),
      session('2026-11-06', [['bench_press', [kg(80)]], ['barbell_row', [kg(60)]]]),
      session('2026-11-02', [['bench_press', [kg(90)]]]),
    ]);
    expect(line).toBe('Segunda sesión de la semana. Press banca: 5 kg más que la última vez.');
  });

  it('junta las series si un ejercicio se registró dos veces', () => {
    const line = closingLine([
      session('2026-11-11', [['bench_press', [kg(80)]], ['bench_press', [kg(90, 3)]]]),
      session('2026-11-04', [['bench_press', [kg(85)]]]),
    ]);
    expect(line).toBe('Primera sesión de la semana. Press banca: 5 kg más que la última vez.');
  });

  it('un récord de peso va antes que otra mejora, si hay con qué comparar', () => {
    const line = closingLine([
      session('2026-11-11', [['squat_dummy', []], ['bench_press', [kg(92.5)]]]),
      session('2026-11-07', [['bench_press', [kg(90)]]]),
      session('2026-11-04', [['bench_press', [kg(85)]]]),
    ]);
    expect(line).toBe('Primera sesión de la semana. Press banca: récord, 92.5 kg.');
  });

  it('pasada la séptima, usa el número', () => {
    expect(weekOrdinal(7)).toBe('Séptima sesión de la semana');
    expect(weekOrdinal(9)).toBe('9.ª sesión de la semana');
  });
});

describe('exerciseList', () => {
  it('nombra hasta tres y resume el resto', () => {
    expect(exerciseList(['bench_press'])).toBe('Press banca');
    expect(exerciseList(['bench_press', 'barbell_row'])).toBe('Press banca y Remo con barra');
    expect(exerciseList(['bench_press', 'barbell_row', 'plank'])).toBe('Press banca, Remo con barra y Plancha');
    expect(exerciseList(['bench_press', 'barbell_row', 'plank', 'dips', 'bench_press'])).toBe('Press banca, Remo con barra y 2 más');
    expect(exerciseList([])).toBe('');
  });
});
