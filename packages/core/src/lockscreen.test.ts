import { describe, expect, it } from 'vitest';

import { draftFromSession, toggleDone, type Draft } from './guided';
import { lockScreen } from './lockscreen';

const draft = (): Draft => {
  const d = draftFromSession({
    id: 's',
    performed_at: '2026-11-17T10:00:00Z',
    source: 'guided',
    log: { exercises: [{ exercise_id: 'bench_press', sets: [{ reps: 8, weight: 80, unit: 'kg' }, { reps: 8, weight: 80, unit: 'kg' }] }], unknown: [] },
  });
  return { ...d, editing: false, done: [[false, false]] };
};

describe('lockScreen', () => {
  const now = new Date(2026, 10, 17, 10, 40, 0).getTime();

  it('dice la serie que sigue', () => {
    expect(lockScreen(draft(), null, now)).toEqual({ title: 'Press banca · serie 1 de 2', body: 'Ahora: 8 con 80 kg.' });
  });

  it('en el descanso, a qué hora termina', () => {
    const d = toggleDone(draft(), 0, 0);
    expect(lockScreen(d, now + 90_000, now)).toEqual({
      title: 'Press banca · serie 2 de 2',
      body: 'Descansa hasta las 10:41. Luego: 8 con 80 kg.',
    });
    // Un descanso que ya pasó no se menciona.
    expect(lockScreen(d, now - 1000, now)!.body).toBe('Ahora: 8 con 80 kg.');
  });

  it('sin series por hacer no hay notificación', () => {
    expect(lockScreen(toggleDone(toggleDone(draft(), 0, 0), 0, 1), null, now)).toBeNull();
  });
});
