// Semanas simuladas: cada día se sigue la primera recomendación y se entrena lo que propone la rutina.
// Cuida lo que un test de un solo día no ve: que con el tiempo se entrene todo y que lo que dice cuadre con lo que da.
import { describe, expect, it } from 'vitest';

import type { Activity, GymActivity } from './activity';
import type { Focus } from './body';
import { addDays } from './dates';
import { recommend, type DayOption, type Energy } from './recommend';
import { buildRoutine } from './routine';

const at = (date: string, h: number) => {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, h).toISOString();
};
const weekday = (date: string) => new Date(at(date, 12)).getDay();

/** Tres semanas desde un lunes. Devuelve lo que se recomendó cada día. */
function simulate(bjjDays: number[], energy: (i: number) => Energy | null = () => null): { today: string; option: DayOption }[] {
  const start = '2026-11-23';
  const acts: Activity[] = [];
  const out: { today: string; option: DayOption }[] = [];
  for (let i = 0; i < 21; i++) {
    const today = addDays(start, i);
    let next: { date: string; kind: 'mixed' } | null = null;
    for (let k = 0; k < 8 && !next; k++) if (bjjDays.includes(weekday(addDays(today, k)))) next = { date: addDays(today, k), kind: 'mixed' };
    const option = recommend({ now: Date.parse(at(today, 17)), today, activities: acts, nextBjj: next, energy: energy(i), pains: [] })[0]!;
    out.push({ today, option });
    if (bjjDays.includes(weekday(today))) acts.push({ type: 'bjj', at: at(today, 11), kind: 'mixed', minutes: 120, rpe: 8 });
    if (option.focus) {
      const r = buildRoutine({
        focus: option.focus,
        intensity: option.kind === 'light' ? 'light' : 'train',
        history: acts.filter((a): a is GymActivity => a.type === 'gym'),
        pains: [],
        today,
      });
      acts.push({ type: 'gym', at: at(today, 19), exercises: r.exercises.map((e) => ({ exercise_id: e.exercise_id, sets: e.sets })), rpe: 8, minutes: 60 });
    }
  }
  return out;
}

const foci = (days: { option: DayOption }[]) => days.map((d) => d.option.focus).filter((f): f is Focus => f !== null);

describe('semanas simuladas', () => {
  it('jiu jitsu el sábado: cada semana entra empuje, jalón y pierna; el sábado y el domingo, descanso', () => {
    const days = simulate([6]);
    for (let w = 0; w < 3; w++) {
      const week = days.slice(w * 7, w * 7 + 7);
      expect(new Set(foci(week))).toEqual(new Set(['push', 'pull', 'legs']));
      expect(week[5]!.option.kind).toBe('rest');
    }
  });

  it('jiu jitsu tres veces por semana: espalda y pierna también entran (antes solo salía empuje)', () => {
    const f = foci(simulate([2, 4, 6]));
    expect(f).toContain('pull');
    expect(f).toContain('legs');
  });

  it('lo que dice cuadra con lo que da: nunca «suave» en un día fuerte', () => {
    for (const bjj of [[6], [2, 4, 6], [1, 3, 5]]) {
      for (const { option } of simulate(bjj, (i) => (i % 5 === 0 ? 'low' : null))) {
        if (option.reasons.some((r) => /suave/.test(r))) expect(option.kind).not.toBe('train');
      }
    }
  });
});
