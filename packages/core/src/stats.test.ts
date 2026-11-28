import { describe, expect, it } from 'vitest';

import { kgLabel, profileStats, sessionKg, yearStats } from './stats';
import { bjj, gym, sets, TODAY } from './test-helpers';

// TODAY es jueves 12 de noviembre de 2026.
describe('tus números', () => {
  it('kilos movidos: peso por repeticiones, sin calentamientos', () => {
    const s = gym(0, [['bench_press', [{ reps: 10, weight: 40, unit: 'kg', set_type: 'warmup' }, ...sets(3, 8, 80)]]]);
    expect(sessionKg(s)).toBe(3 * 8 * 80);
  });

  it('la tarjeta del perfil: entrenos, clases, racha, kilos, minutos, récords y desde cuándo', () => {
    const all = [gym(10, [['bench_press', sets(3, 8, 80)]]), gym(3, [['bench_press', sets(3, 8, 85)]]), bjj(2, 'sparring', 7, 90), bjj(1, 'technique', 5, 60)];
    const p = profileStats(all, TODAY);
    expect(p).toMatchObject({ workouts: 2, mats: 2, totalKg: 3 * 8 * 80 + 3 * 8 * 85, minutes: 150, records: 1 });
    expect(p.since).toBe('2026-11-02');
    expect(p.bestStreak).toBeGreaterThanOrEqual(1);
    expect(profileStats([], TODAY)).toMatchObject({ workouts: 0, mats: 0, totalKg: 0, since: null });
  });

  it('los kilos de toda la vida en toneladas', () => {
    expect(kgLabel(950)).toBe('950 kg');
    expect(kgLabel(12_400)).toBe('12.4 t');
    expect(kgLabel(250_000)).toBe('250 t');
  });

  it('tu año: mes por mes y tu ejercicio favorito', () => {
    const all = [
      gym(40, [['back_squat', sets(3, 5, 100)]]),
      gym(10, [['bench_press', sets(3, 8, 80)], ['back_squat', sets(3, 5, 100)]]),
      gym(3, [['bench_press', sets(3, 8, 85)]]),
      bjj(2, 'sparring'),
    ];
    const y = yearStats(all, 2026);
    expect(y.workouts).toBe(3);
    expect(y.mats).toBe(1);
    expect(y.months[10]).toMatchObject({ month: 11, workouts: 2, mats: 1 });
    expect(y.months[9]).toMatchObject({ month: 10, workouts: 1 });
    expect(y.favorite?.sessions).toBe(2);
    expect(y.records).toBe(1);
    expect(yearStats(all, 2025).workouts).toBe(0);
  });
});
