import { describe, expect, it } from 'vitest';

import { acuteChronicRatio, sessionLoad } from './load';

describe('sessionLoad', () => {
  it('multiplica minutos por RPE', () => {
    expect(sessionLoad(60, 7)).toBe(420);
  });

  it('rechaza RPE fuera de rango', () => {
    expect(() => sessionLoad(60, 11)).toThrow(RangeError);
    expect(() => sessionLoad(60, 0)).toThrow(RangeError);
  });
});

describe('acuteChronicRatio', () => {
  const day = (offset: number) => new Date(Date.UTC(2026, 10, 28) - offset * 86_400_000).toISOString().slice(0, 10);

  it('da 1 cuando la carga es constante los 28 días', () => {
    const days = Array.from({ length: 28 }, (_, i) => ({ date: day(i), load: 300 }));
    expect(acuteChronicRatio(days, day(0))).toBeCloseTo(1);
  });

  it('sube cuando la última semana es más dura', () => {
    const days = Array.from({ length: 28 }, (_, i) => ({ date: day(i), load: i < 7 ? 600 : 300 }));
    expect(acuteChronicRatio(days, day(0))).toBeGreaterThan(1.5);
  });

  it('devuelve null sin historial', () => {
    expect(acuteChronicRatio([], day(0))).toBeNull();
  });
});
