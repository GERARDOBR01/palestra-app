import type { GymLog } from '@palestra/catalog';
import { describe, expect, it } from 'vitest';

import { draftFromSession, draftRemoveExercise, draftToLog, draftToggleSuperset, toggleDone, type Draft } from './guided';
import { groupOf, linkedToNext, nextSetInOrder, normalizeSupersets, partnersOf, restsAfter, toggleSuperset } from './supersets';

const IDS = ['back_squat', 'front_squat', 'goblet_squat', 'hack_squat', 'back_squat'];
const set = { reps: 10, weight: 20, unit: 'kg' as const };
const log = (n: number, groups: (number | undefined)[] = []): GymLog => ({
  exercises: Array.from({ length: n }, (_, i) => ({
    exercise_id: IDS[i]!,
    sets: [set, set, set],
    ...(groups[i] !== undefined ? { superset_group: groups[i] } : {}),
  })),
  unknown: [],
});
/** Un entreno guiado sin nada marcado. */
const guided = (l: GymLog): Draft => ({
  ...draftFromSession({ id: 's', performed_at: '2026-11-17T10:00:00Z', source: 'guided', log: l }),
  editing: false,
  done: l.exercises.map((e) => e.sets.map(() => false)),
});
const groups = (l: GymLog) => l.exercises.map((e) => e.superset_group);

describe('toggleSuperset', () => {
  it('une dos vecinos y los vuelve a separar', () => {
    const a = toggleSuperset(log(3), 0);
    expect(groups(a)).toEqual([1, 1, undefined]);
    expect(linkedToNext(a.exercises, 0)).toBe(true);
    expect(groups(toggleSuperset(a, 0))).toEqual([undefined, undefined, undefined]);
  });

  it('suma un tercero al grupo y al cortar en medio deja cada parte bien', () => {
    const three = toggleSuperset(toggleSuperset(log(4), 0), 1);
    expect(groups(three)).toEqual([1, 1, 1, undefined]);
    expect(groupOf(three.exercises, 2)).toEqual([0, 1, 2]);
    // Cortar entre el 0 y el 1: el 0 se queda solo y pierde la marca; 1 y 2 siguen juntos.
    expect(groups(toggleSuperset(three, 0))).toEqual([undefined, 1, 1, undefined]);
  });

  it('no hace nada con el último', () => {
    const l = log(2);
    expect(toggleSuperset(l, 1)).toBe(l);
  });
});

describe('normalizeSupersets', () => {
  it('quita la marca a los que quedaron solos y renumera de arriba abajo', () => {
    expect(normalizeSupersets(log(5, [4, undefined, 7, 7, 2]).exercises).map((e) => e.superset_group)).toEqual([
      undefined,
      undefined,
      1,
      1,
      undefined,
    ]);
  });

  it('borrar la pareja deja al otro sin superserie', () => {
    const d = draftRemoveExercise(guided(log(3, [1, 1])), 1);
    expect(groups(d.log)).toEqual([undefined, undefined]);
  });
});

describe('el orden en una superserie', () => {
  it('alterna A1, B1, A2, B2 y descansa al terminar cada vuelta', () => {
    let d = guided(toggleSuperset(log(3), 0));
    const seen: [number, number][] = [];
    const rests: boolean[] = [];
    for (let n = 0; n < 6; n++) {
      const at = nextSetInOrder(d)!;
      seen.push(at);
      d = toggleDone(d, at[0], at[1]);
      rests.push(restsAfter(d, at[0], at[1]));
    }
    expect(seen).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [0, 2],
      [1, 2],
    ]);
    expect(rests).toEqual([false, true, false, true, false, true]);
    // Luego el ejercicio que va solo.
    expect(nextSetInOrder(d)).toEqual([2, 0]);
    expect(restsAfter(d, 2, 0)).toBe(true);
  });

  it('si uno tiene más series, las que sobran van al final y descansan', () => {
    const l = toggleSuperset(log(2), 0);
    l.exercises[1]!.sets = [set];
    let d = guided(l);
    const seen: [number, number][] = [];
    for (let at = nextSetInOrder(d); at; at = nextSetInOrder(d)) {
      seen.push(at);
      d = toggleDone(d, at[0], at[1]);
    }
    expect(seen).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
      [0, 2],
    ]);
    expect(restsAfter(d, 0, 1)).toBe(true);
  });

  it('sin superseries es una serie tras otra', () => {
    const d = guided(log(2));
    expect(nextSetInOrder(d)).toEqual([0, 0]);
    expect(restsAfter(d, 0, 0)).toBe(true);
    expect(partnersOf(d.log.exercises, 0)).toEqual([]);
  });
});

describe('al guardar', () => {
  it('se queda la superserie si se hicieron los dos', () => {
    let d = draftToggleSuperset(guided(log(2)), 0);
    d = toggleDone(toggleDone(d, 0, 0), 1, 0);
    const r = draftToLog(d, Date.parse('2026-11-17T11:00:00Z'));
    expect(r.ok && groups(r.log)).toEqual([1, 1]);
  });

  it('si de la pareja solo se hizo uno, se guarda sin superserie', () => {
    let d = draftToggleSuperset(guided(log(2)), 0);
    d = toggleDone(d, 0, 0);
    const r = draftToLog(d, Date.parse('2026-11-17T11:00:00Z'));
    expect(r.ok && groups(r.log)).toEqual([undefined]);
  });
});
