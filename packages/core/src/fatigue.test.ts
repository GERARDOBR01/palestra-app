import { describe, expect, it } from 'vitest';

import { activityLoad, fatigueAt, zoneDetail, zoneState } from './fatigue';
import { at, bjj, gym, LEG_DAY, NOW, sets, TODAY } from './test-helpers';

describe('activityLoad', () => {
  it('una serie al 10 vale 1 en su zona principal y la mitad en las demás', () => {
    const load = activityLoad(gym(0, [['bench_press', sets(3, 8)], ['barbell_row', sets(2, 8)]], 10));
    expect(load.push).toBe(3);
    expect(load.pull).toBe(2);
    expect(load.grip).toBe(1);
    expect(load.legs).toBe(0);
  });

  it('sin esfuerzo dicho supone 7; sin series, tres', () => {
    expect(activityLoad(gym(0, [['lateral_raise', sets(2, 12)]])).push).toBeCloseTo(1.4);
    expect(activityLoad(gym(0, [['lateral_raise', []]], 10)).push).toBe(3);
  });

  it('el esfuerzo de una serie pesa más que el de la sesión; al fallo cuenta como 10', () => {
    const s = gym(0, [['bench_press', [{ reps: 5, rpe: 9 }, { reps: 5, to_failure: true }, { reps: 5, rir: 2 }]]], 5);
    expect(activityLoad(s).push).toBeCloseTo(0.9 + 1 + 0.8);
  });

  it('los ejercicios propios no suman: no se sabe qué cargan', () => {
    expect(Object.values(activityLoad(gym(0, [['u_remo_raro', sets(4, 8)]]))).every((v) => v === 0)).toBe(true);
  });

  it('rolar carga sobre todo agarre, espalda, abdomen y cuello; escala con minutos y esfuerzo', () => {
    const roll = activityLoad(bjj(0, 'sparring'));
    expect(roll.grip).toBe(12);
    expect(roll.grip).toBeGreaterThan(roll.legs);
    expect(roll.neck).toBeGreaterThan(roll.push);
    expect(activityLoad(bjj(0, 'sparring', 4, 45)).grip).toBe(3);
    expect(activityLoad(bjj(0, 'technique')).grip).toBeLessThan(roll.grip / 2);
  });
});

describe('fatigueAt', () => {
  it('se recupera la mitad en un día (pierna tarda más) y lo que no ha pasado no cuenta', () => {
    const now = Date.parse(at(TODAY, 19));
    const yesterday = gym(1, [['bench_press', sets(4, 8)], ['back_squat', sets(4, 8)]], 10);
    const f = fatigueAt([yesterday, { ...yesterday, at: at(TODAY, 21) }], now);
    expect(f.push).toBeCloseTo(2);
    expect(f.legs).toBeGreaterThan(2);
  });

  it('suma varias sesiones', () => {
    const f = fatigueAt([gym(0, [['bench_press', sets(3, 8)]], 10), gym(0, [['dips', sets(3, 8)]], 10)], NOW + 3 * 3_600_000);
    expect(f.push).toBeGreaterThan(5);
  });
});

describe('zoneState', () => {
  it('fresca, recuperándose o cargada', () => {
    expect([0, 2.9, 3, 5.9, 6, 20].map(zoneState)).toEqual(['fresh', 'fresh', 'recovering', 'recovering', 'loaded', 'loaded']);
  });
});

describe('zoneDetail', () => {
  it('dice qué cargó la zona y cuándo vuelve a estar fresca', () => {
    const acts = [LEG_DAY(1, 9), bjj(3, 'sparring'), gym(10, [['back_squat', sets(5, 5)]], 9)];
    const d = zoneDetail(acts, 'legs', NOW, TODAY);
    expect(d.sources[0]).toMatch(/, ayer$/);
    expect(d.sources.some((s) => s.startsWith('Jiu jitsu · rolas'))).toBe(true);
    // Lo de hace diez días ya no pesa.
    expect(d.sources).toHaveLength(2);
    expect(d.freshOn).toBe('el sábado');
  });

  it('una zona fresca no dice cuándo', () => {
    expect(zoneDetail([], 'neck', NOW, TODAY)).toEqual({ sources: [], freshOn: null });
  });
});
