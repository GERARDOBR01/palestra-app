import { describe, expect, it } from 'vitest';

import { isMatDay, isPlannedMat, matDays, monthStamps, nearness, shiftMonth, weekStamps, type MatPlan } from './mat';
import { bjj, daysAgo, LEG_DAY, PUSH_DAY, TODAY } from './test-helpers';

// TODAY es jueves 12 de noviembre de 2026.
const NONE: MatPlan = { nextBjj: null, schedule: null };
const FIXED: MatPlan = { nextBjj: null, schedule: { days: [3, 6], kind: 'sparring' } }; // miércoles y sábado

describe('qué tan cerca está el tapete', () => {
  it('baja con la distancia, igual antes que después', () => {
    expect(nearness('2026-11-11', ['2026-11-11'])).toBe(1);
    expect(nearness('2026-11-12', ['2026-11-11'])).toBe(0.62);
    expect(nearness('2026-11-10', ['2026-11-11'])).toBe(0.62);
    expect(nearness('2026-11-09', ['2026-11-11'])).toBe(0.3);
    expect(nearness('2026-11-08', ['2026-11-11'])).toBe(0);
  });

  it('cuenta el más cercano, y sin jiu jitsu no hay nada', () => {
    expect(nearness('2026-11-13', ['2026-11-04', '2026-11-14'])).toBe(0.62);
    expect(nearness('2026-11-13', [])).toBe(0);
  });

  it('cruza de mes', () => {
    expect(nearness('2026-12-01', ['2026-11-30'])).toBe(0.62);
  });
});

describe('los días de jiu jitsu', () => {
  it('los anotados valen siempre; los fijos, solo de hoy en adelante', () => {
    expect(matDays([bjj(1, 'sparring')], FIXED, TODAY, '2026-11-02', '2026-11-15')).toEqual([daysAgo(1), '2026-11-14']);
  });

  it('el que marcaste a mano también cuenta', () => {
    const plan: MatPlan = { nextBjj: { date: '2026-11-13', kind: 'technique' }, schedule: null };
    expect(matDays([], plan, TODAY, TODAY, '2026-11-15')).toEqual(['2026-11-13']);
    expect(isPlannedMat('2026-11-13', TODAY, plan)).toBe(true);
  });

  it('un día fijo que ya pasó sin anotarse no cuenta', () => {
    expect(isPlannedMat('2026-11-11', TODAY, FIXED)).toBe(false);
  });
});

describe('la semana en sellos', () => {
  const week = weekStamps([LEG_DAY(3), bjj(1, 'sparring'), PUSH_DAY(0)], FIXED, TODAY);

  it('va de lunes a domingo', () => {
    expect(week.map((d) => d.letter).join('')).toBe('LMMJVSD');
    expect(week.map((d) => d.day)).toEqual([9, 10, 11, 12, 13, 14, 15]);
    expect(week.findIndex((d) => d.today)).toBe(3);
    expect(week.filter((d) => d.future)).toHaveLength(3);
  });

  it('dice qué hiciste y qué viene', () => {
    expect(week.map((d) => d.done)).toEqual(['gym', null, 'bjj', 'gym', null, null, null]);
    expect(week.map((d) => d.focus)).toEqual(['legs', null, null, 'push', null, null, null]);
    expect(week.map((d) => d.planned)).toEqual([false, false, false, false, false, true, false]);
  });

  it('cada día lleva su cercanía', () => {
    expect(week.map((d) => d.near)).toEqual([0.3, 0.62, 1, 0.62, 0.62, 1, 0.62]);
  });

  it('con gym y jiu jitsu el mismo día, manda el tapete', () => {
    const [, , , thursday] = weekStamps([PUSH_DAY(0), bjj(0, 'technique')], NONE, TODAY);
    expect(thursday).toMatchObject({ done: 'bjj', focus: null, near: 1 });
  });

  it('el jiu jitsu de hoy deja de estar pendiente al anotarlo', () => {
    const plan: MatPlan = { nextBjj: { date: TODAY, kind: 'sparring' }, schedule: null };
    expect(weekStamps([], plan, TODAY)[3]!.planned).toBe(true);
    expect(weekStamps([bjj(0, 'sparring')], plan, TODAY)[3]!.planned).toBe(false);
  });
});

describe('el mes en sellos', () => {
  it('empieza en lunes y trae todos sus días', () => {
    // Noviembre de 2026 empieza en domingo: seis huecos.
    const nov = monthStamps([], NONE, TODAY, '2026-11');
    expect(nov.slice(0, 6).every((d) => d === null)).toBe(true);
    expect(nov).toHaveLength(6 + 30);
    expect(nov.at(-1)!.date).toBe('2026-11-30');
  });

  it('febrero y diciembre', () => {
    expect(monthStamps([], NONE, TODAY, '2028-02').filter(Boolean)).toHaveLength(29);
    expect(monthStamps([], NONE, TODAY, '2026-12').filter(Boolean)).toHaveLength(31);
  });

  it('se pasa de mes sin perder el año', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
    expect(shiftMonth('2026-11', 1)).toBe('2026-12');
  });
});

describe('hoy es día de jiu jitsu', () => {
  it('hasta que lo anotas', () => {
    const next = { date: TODAY, kind: 'sparring' as const };
    expect(isMatDay(next, [], TODAY)).toBe(true);
    expect(isMatDay(next, [bjj(0, 'sparring')], TODAY)).toBe(false);
    expect(isMatDay({ ...next, date: '2026-11-13' }, [], TODAY)).toBe(false);
    expect(isMatDay(null, [], TODAY)).toBe(false);
  });
});
