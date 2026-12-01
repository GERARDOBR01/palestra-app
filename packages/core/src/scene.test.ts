import { describe, expect, it } from 'vitest';

import { addDays } from './dates';
import { nextScene, sceneKind, sceneOfDay, type SceneTurn } from './scene';

describe('nextScene', () => {
  it('la primera vez empieza por la fecha', () => {
    expect(nextScene(null, '2026-12-01', 3)).toEqual({ date: '2026-12-01', index: sceneOfDay('2026-12-01', 3) });
  });

  it('es la misma todo el día', () => {
    const first = nextScene(null, '2026-12-01', 3);
    expect(nextScene(first, '2026-12-01', 3)).toEqual(first);
  });

  it('cada día que sale, la siguiente: lunes, miércoles, viernes y lunes nunca repiten la anterior', () => {
    let last: SceneTurn | null = null;
    const seen: number[] = [];
    for (const day of ['2026-11-30', '2026-12-02', '2026-12-04', '2026-12-07', '2026-12-09']) {
      last = nextScene(last, day, 3);
      seen.push(last.index);
    }
    for (let k = 1; k < seen.length; k++) expect(seen[k]).not.toBe(seen[k - 1]);
    // En tres días de gym se ven los tres lugares.
    expect([...new Set(seen.slice(0, 3))]).toHaveLength(3);
  });

  it('no importa cuántos días pasen en medio', () => {
    const last = { date: '2026-12-01', index: 1 };
    expect(nextScene(last, '2026-12-03', 3).index).toBe(2);
    expect(nextScene(last, '2027-02-01', 3).index).toBe(2);
  });

  it('da la vuelta al final de la lista', () => {
    expect(nextScene({ date: '2026-12-01', index: 2 }, '2026-12-02', 3).index).toBe(0);
  });

  it('si la lista se acorta (una escena menos), el índice guardado sigue cayendo dentro', () => {
    expect(nextScene({ date: '2026-12-01', index: 2 }, '2026-12-01', 2).index).toBe(0);
    expect(nextScene({ date: '2026-12-01', index: 2 }, '2026-12-02', 2).index).toBe(1);
  });

  it('sin escenas es un error del programa, no un día sin dibujo', () => {
    expect(() => nextScene(null, '2026-12-01', 0)).toThrow(RangeError);
    expect(() => sceneOfDay('2026-12-01', 1.5)).toThrow(RangeError);
  });
});

describe('sceneOfDay', () => {
  it('solo depende de la fecha y cae dentro de la lista, también antes del primer día de la cuenta', () => {
    for (let k = -5; k < 10; k++) {
      const i = sceneOfDay(addDays('2026-01-01', k), 3);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThan(3);
    }
    expect(sceneOfDay('2026-12-01', 1)).toBe(0);
  });
});

describe('sceneKind', () => {
  it('el tapete manda, aunque también toque gym', () => {
    expect(sceneKind({ mat: true, gym: true })).toBe('bjj');
  });
  it('gym si toca gym; si no, descanso', () => {
    expect(sceneKind({ mat: false, gym: true })).toBe('gym');
    expect(sceneKind({ mat: false, gym: false })).toBe('rest');
  });
});
