import { describe, expect, it } from 'vitest';

import type { Activity } from './activity';
import { sessionCard, steleLine, yearStele } from './stele';

const gym = (at: string): Activity => ({
  type: 'gym',
  at,
  minutes: 60,
  rpe: 8,
  exercises: [{ exercise_id: 'bench_press', sets: [8, 8, 8, 8].map((reps) => ({ reps, weight: 85, unit: 'kg' as const })) }],
});
const bjj = (at: string): Activity => ({ type: 'bjj', at, kind: 'sparring', minutes: 90, rpe: 8 });
const TODAY = '2026-11-17';

describe('yearStele', () => {
  const s = yearStele([gym('2026-03-03T15:00:00'), bjj('2026-03-03T20:00:00'), gym('2026-11-16T15:00:00'), bjj('2025-12-30T20:00:00')], 2026, TODAY);

  it('pinta cada día según lo que hubo', () => {
    expect(s.months).toHaveLength(12);
    expect(s.months[2]![2]).toBe('both');
    expect(s.months[10]![15]).toBe('gym');
    expect(s.months[10]![14]).toBe('rest');
  });

  it('los días que no existen o no han llegado quedan fuera', () => {
    expect(s.months[1]![29]).toBe('off'); // 30 de febrero
    expect(s.months[10]![16]).toBe('rest'); // hoy
    expect(s.months[10]![17]).toBe('off'); // mañana
    expect(s.months[11]![0]).toBe('off');
  });

  it('cuenta días y sesiones, solo del año', () => {
    expect([s.days, s.gym, s.bjj]).toEqual([2, 2, 1]);
    expect(s.since).toBe('3 de marzo');
    expect(steleLine(s)).toBe('2 días entrenados: 2 de gym y 1 de jiu jitsu.');
    expect(steleLine(yearStele([], 2026, TODAY))).toBe('Nada anotado en 2026 todavía.');
  });
});

describe('sessionCard', () => {
  it('una sesión de gym, ejercicio por ejercicio', () => {
    const c = sessionCard(gym('2026-11-17T10:00:00'), TODAY);
    expect(c.title).toBeTruthy();
    expect(c.lines).toEqual([{ name: 'Press banca', sets: '4 de 8 con 85 kg' }]);
    expect(c.footer).toBe('60 min · esfuerzo 8');
    expect(c.date).toMatch(/17 de noviembre/);
  });

  it('jiu jitsu, sin líneas', () => {
    const c = sessionCard(bjj('2026-11-15T20:00:00'), TODAY);
    expect(c.title).toBe('Jiu jitsu · rolas');
    expect(c.lines).toEqual([]);
  });
});
