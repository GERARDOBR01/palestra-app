import { describe, expect, it } from 'vitest';

import { badges, momentFor, newBadges, weekStreak, weightRecords } from './rewards';
import { bjj, daysAgo, gym, sets, TODAY } from './test-helpers';

// TODAY es jueves 12 de noviembre de 2026: su semana empieza el lunes 9 (hace 3 días).
const bench = (ago: number, kg: number) => gym(ago, [['bench_press', sets(3, 8, kg)]]);

describe('la racha de semanas', () => {
  it('sin nada, cero', () => {
    expect(weekStreak([], TODAY)).toEqual({ weeks: 0, thisWeek: false, daysThisWeek: 0, best: 0 });
  });

  it('cuenta las semanas con 2 días de entreno, gym o jiu jitsu; una semana con uno la corta', () => {
    const acts = [bench(1, 80), bjj(3, 'sparring'), bench(5, 80), bench(8, 80), bench(12, 80)];
    expect(weekStreak(acts, TODAY)).toEqual({ weeks: 2, thisWeek: true, daysThisWeek: 2, best: 2 });
  });

  it('esta semana todavía no cuenta, pero la racha sigue viva hasta el domingo', () => {
    const acts = [bench(1, 80), bench(5, 80), bench(8, 80)];
    const s = weekStreak(acts, TODAY);
    expect(s.weeks).toBe(1);
    expect(s.thisWeek).toBe(false);
    expect(s.daysThisWeek).toBe(1);
  });

  it('descansar entre semana no la rompe: dos días separados bastan', () => {
    const acts = [bench(3, 80), bench(1, 80), bench(10, 80), bench(7, 80), bench(17, 80), bench(14, 80)];
    expect(weekStreak(acts, TODAY).weeks).toBe(3);
  });

  it('recuerda la mejor aunque se haya cortado', () => {
    const acts = [bench(1, 80), bench(2, 80), ...[16, 17, 23, 24, 30, 31].map((d) => bench(d, 80))];
    const s = weekStreak(acts, TODAY);
    expect(s.weeks).toBe(1);
    expect(s.best).toBe(3);
  });
});

describe('los récords', () => {
  it('más peso que nunca en algo que ya hacías; la primera vez no cuenta', () => {
    const r = weightRecords([bench(10, 80), bench(5, 85), bench(2, 85), bench(1, 90)]);
    expect(r.map((x) => [x.kg, x.previous])).toEqual([
      [85, 80],
      [90, 85],
    ]);
  });

  it('el calentamiento no es récord', () => {
    const warm = gym(1, [['bench_press', [{ reps: 3, weight: 100, unit: 'kg', set_type: 'warmup' }, ...sets(3, 8, 80)]]]);
    expect(weightRecords([bench(5, 80), warm])).toEqual([]);
  });
});

describe('las insignias', () => {
  it('el primer entreno, el primer récord y la fecha de cada una', () => {
    const b = badges([bench(5, 80), bench(1, 85)], TODAY);
    expect(b.find((x) => x.id === 'gym-1')?.earnedOn).toBe(daysAgo(5));
    expect(b.find((x) => x.id === 'record-1')?.earnedOn).toBe(daysAgo(1));
    expect(b.find((x) => x.id === 'gym-10')?.earnedOn).toBeNull();
  });

  it('4 semanas seguidas, gym y tapete, y competencia', () => {
    const weeks = [1, 2, 8, 9, 15, 16, 22, 23].map((d) => bench(d, 80));
    const mat = [bjj(1, 'sparring'), bjj(3, 'competition')];
    const b = badges([...weeks, ...mat], TODAY);
    expect(b.find((x) => x.id === 'racha-4')?.earnedOn).not.toBeNull();
    expect(b.find((x) => x.id === 'racha-8')?.earnedOn).toBeNull();
    expect(b.find((x) => x.id === 'gym-y-tapete')?.earnedOn).toBe(daysAgo(1));
    expect(b.find((x) => x.id === 'competencia')?.earnedOn).toBe(daysAgo(3));
  });

  it('de vuelta: gym en las tres semanas después de que se quitó un dolor; lastimado no cuenta', () => {
    const pains = [{ started_on: daysAgo(20), ended_on: daysAgo(12) }];
    expect(badges([bench(5, 80)], TODAY, pains).find((x) => x.id === 'de-vuelta')?.earnedOn).toBe(daysAgo(5));
    // Entrenar mientras dolía no gana nada.
    expect(badges([bench(15, 80)], TODAY, pains).find((x) => x.id === 'de-vuelta')?.earnedOn).toBeNull();
    // Un dolor que sigue abierto tampoco.
    expect(badges([bench(5, 80)], TODAY, [{ started_on: daysAgo(20), ended_on: null }]).find((x) => x.id === 'de-vuelta')?.earnedOn).toBeNull();
  });

  it('nuevas: las que se ganaron con esta sesión', () => {
    const before = badges([bench(5, 80)], TODAY);
    const after = badges([bench(5, 80), bench(1, 85)], TODAY);
    expect(newBadges(before, after).map((b) => b.id)).toEqual(['record-1']);
  });
});

describe('el momento al terminar', () => {
  it('su número, sus récords, sus insignias nuevas y la racha', () => {
    const m = momentFor([bench(5, 80), bjj(3, 'technique')], bench(0, 85), TODAY);
    expect(m.number).toBe(2);
    expect(m.records).toHaveLength(1);
    expect(m.records[0]).toMatchObject({ exercise_id: 'bench_press', kg: 85, previous: 80 });
    expect(m.badges.map((b) => b.id)).toEqual(['record-1']);
    expect(m.streak.thisWeek).toBe(true);
  });

  it('el primer entreno de todos', () => {
    const m = momentFor([], bench(0, 60), TODAY);
    expect(m.number).toBe(1);
    expect(m.records).toEqual([]);
    expect(m.badges.map((b) => b.id)).toEqual(['gym-1']);
  });

  it('una clase de jiu jitsu cuenta clases, sin récords', () => {
    const m = momentFor([bench(2, 80), bjj(5, 'technique')], bjj(0, 'sparring'), TODAY);
    expect(m.number).toBe(2);
    expect(m.records).toEqual([]);
    // Gym y tapete en la misma semana.
    expect(m.streak.daysThisWeek).toBeGreaterThanOrEqual(1);
  });
});
