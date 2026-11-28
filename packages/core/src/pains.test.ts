import { describe, expect, it } from 'vitest';

import { LONG_PAIN_DAYS, painHistory, painPatterns, patternLine } from './pains';

const TODAY = '2026-11-26';

describe('painHistory', () => {
  it('los abiertos primero, luego del más nuevo al más viejo, con sus días contando los dos extremos', () => {
    const h = painHistory(
      [
        { joint: 'knee', level: 2, started_on: '2026-11-03', ended_on: '2026-11-12' },
        { joint: 'shoulder', level: 3, started_on: '2026-11-24', ended_on: null },
        { joint: 'hand', level: 1, started_on: '2026-10-01', ended_on: '2026-10-01' },
      ],
      TODAY,
    );
    expect(h.map((p) => [p.joint, p.open, p.days])).toEqual([
      ['shoulder', true, 3],
      ['knee', false, 10],
      ['hand', false, 1],
    ]);
  });

  it('una fecha de fin antes del inicio (mal puesta) cuenta un día, no negativo', () => {
    expect(painHistory([{ joint: 'knee', level: 2, started_on: '2026-11-20', ended_on: '2026-11-19' }], TODAY)[0]!.days).toBe(1);
  });
});

describe('painPatterns', () => {
  const spans = [
    { joint: 'knee' as const, level: 2 as const, started_on: '2026-09-10', ended_on: '2026-09-14' },
    { joint: 'knee' as const, level: 2 as const, started_on: '2026-11-03', ended_on: '2026-11-12' },
    { joint: 'knee' as const, level: 2 as const, started_on: '2025-01-03', ended_on: '2025-01-05' },
    { joint: 'shoulder' as const, level: 2 as const, started_on: '2026-11-10', ended_on: null },
    { joint: 'hand' as const, level: 1 as const, started_on: '2026-11-25', ended_on: null },
  ];

  it('lo que se repite en 90 días y lo abierto de una semana o más; lo viejo y lo de un día, no', () => {
    const p = painPatterns(spans, TODAY);
    expect(p.map((g) => g.joint)).toEqual(['knee', 'shoulder']);
    expect(p[0]).toMatchObject({ times: 2, days: 15 });
    expect(p[1]!.open).toBe(true);
    expect(p[1]!.days).toBeGreaterThanOrEqual(LONG_PAIN_DAYS);
  });

  it('en palabras', () => {
    const [knee, shoulder] = painPatterns(spans, TODAY);
    expect(patternLine(knee!)).toBe('La rodilla, 2 veces en 90 días (15 días en total).');
    expect(patternLine(shoulder!)).toBe('El hombro lleva 17 días.');
  });
});
