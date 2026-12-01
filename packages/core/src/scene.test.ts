import { describe, expect, it } from 'vitest';

import { addDays } from './dates';
import { sceneKind, sceneOfDay } from './scene';

describe('sceneOfDay', () => {
  it('cambia de escena cada día, sin repetir la de ayer', () => {
    let day = '2026-11-20';
    for (let k = 0; k < 30; k++) {
      const next = addDays(day, 1);
      expect(sceneOfDay(next, 3)).not.toBe(sceneOfDay(day, 3));
      day = next;
    }
  });

  it('da la vuelta: en tantos días como escenas, sale cada una una vez', () => {
    const seen = [0, 1, 2].map((k) => sceneOfDay(addDays('2026-12-01', k), 3));
    expect([...seen].sort()).toEqual([0, 1, 2]);
    expect(sceneOfDay(addDays('2026-12-01', 3), 3)).toBe(seen[0]);
  });

  it('es la misma todo el día y en cualquier teléfono: solo depende de la fecha', () => {
    expect(sceneOfDay('2026-12-01', 2)).toBe(sceneOfDay('2026-12-01', 2));
  });

  it('funciona con fechas anteriores al primer día de la cuenta', () => {
    const before = sceneOfDay('2025-12-30', 3);
    expect(before).toBeGreaterThanOrEqual(0);
    expect(before).toBeLessThan(3);
    expect(sceneOfDay('2025-12-31', 3)).not.toBe(before);
  });

  it('con una sola escena, siempre esa', () => {
    expect(sceneOfDay('2026-12-01', 1)).toBe(0);
    expect(sceneOfDay('2027-03-15', 1)).toBe(0);
  });

  it('sin escenas es un error del programa, no un día sin dibujo', () => {
    expect(() => sceneOfDay('2026-12-01', 0)).toThrow(RangeError);
    expect(() => sceneOfDay('2026-12-01', 1.5)).toThrow(RangeError);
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
