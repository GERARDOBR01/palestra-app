import { describe, expect, it } from 'vitest';

import { energyFromBody, sleepLabel } from './body-signals';

const normal = [58, 60, 59, 61, 60];

describe('cómo llegas según tu cuerpo', () => {
  it('dormir menos de 6 horas: suave', () => {
    expect(energyFromBody({ sleepMinutes: 310, restingHr: null, pastRestingHr: [] })).toEqual({ energy: 'low', reason: 'Dormiste 5 h 10: hoy, suave.' });
  });

  it('el pulso en reposo 7 o más arriba de tu normal: suave', () => {
    expect(energyFromBody({ sleepMinutes: 450, restingHr: 68, pastRestingHr: normal })).toEqual({
      energy: 'low',
      reason: 'Tu pulso en reposo está 8 arriba de lo normal: hoy, suave.',
    });
  });

  it('sin cinco días de pulso no se sabe tu normal', () => {
    expect(energyFromBody({ sleepMinutes: 450, restingHr: 75, pastRestingHr: [60, 61] })).toBeNull();
  });

  it('8 horas o más y el pulso en tu normal: con energía', () => {
    expect(energyFromBody({ sleepMinutes: 495, restingHr: 60, pastRestingHr: normal })).toEqual({ energy: 'high', reason: 'Dormiste 8 h 15: llegas con energía.' });
    expect(energyFromBody({ sleepMinutes: 480, restingHr: null, pastRestingHr: [] })?.energy).toBe('high');
  });

  it('lo de en medio o sin datos: no se dice nada', () => {
    expect(energyFromBody({ sleepMinutes: 420, restingHr: 61, pastRestingHr: normal })).toBeNull();
    expect(energyFromBody({ sleepMinutes: null, restingHr: null, pastRestingHr: [] })).toBeNull();
    expect(energyFromBody({ sleepMinutes: 0, restingHr: null, pastRestingHr: [] })).toBeNull();
  });

  it('las horas en palabras', () => {
    expect(sleepLabel(420)).toBe('7 h');
    expect(sleepLabel(365)).toBe('6 h 05');
  });
});
