import { describe, expect, it } from 'vitest';

import { catalogItem } from './body';
import { dislike, EMPTY_EXERCISE_PREFS, excludedIds, jointsOf, replacementFor, undislike } from './exercise-prefs';
import { draftFromRoutine, draftReplaceWithPlan } from './guided';
import { buildRoutine, planWith, similarExercises } from './routine';
import { routineFromTemplate, type Template } from './templates';
import { gym, sets, TODAY } from './test-helpers';

const ids = (r: { exercises: { exercise_id: string }[] }) => r.exercises.map((e) => e.exercise_id);

describe('No me gusta', () => {
  it('se guarda una vez, lo más reciente primero, y se deshace', () => {
    let p = dislike(EMPTY_EXERCISE_PREFS, 'lateral_raise');
    p = dislike(p, 'triceps_pushdown');
    p = dislike(p, 'lateral_raise');
    expect(p.disliked).toEqual(['lateral_raise', 'triceps_pushdown']);
    expect(undislike(p, 'lateral_raise').disliked).toEqual(['triceps_pushdown']);
    expect(excludedIds(p)).toEqual(new Set(['lateral_raise', 'triceps_pushdown']));
  });

  it('la rutina del día no lo propone, aunque sea de los que más haces', () => {
    const mine = gym(2, [['bench_press', sets(3, 8, 80)], ['lateral_raise', sets(3, 12, 10)]]);
    const base = buildRoutine({ focus: 'push', intensity: 'train', history: [mine], pains: [], today: TODAY });
    expect(ids(base)).toContain('lateral_raise');
    const r = buildRoutine({ focus: 'push', intensity: 'train', history: [mine], pains: [], today: TODAY, exclude: new Set(['lateral_raise']) });
    expect(ids(r)).not.toContain('lateral_raise');
    expect(ids(r)).toHaveLength(base.exercises.length);
    // Otro de hombro toma su lugar.
    expect(ids(r).some((id) => catalogItem(id)?.muscle === 'shoulders')).toBe(true);
  });

  it('tampoco sale entre los parecidos', () => {
    const all = similarExercises('bench_press').map((e) => e.id);
    const first = all[0]!;
    expect(similarExercises('bench_press', new Set(), 6, new Set([first])).map((e) => e.id)).not.toContain(first);
  });

  it('en una rutina guardada se cambia por su parecido, sin repetir lo que ya está; si no hay, se quita', () => {
    const template: Template = {
      id: 't',
      name: 'Pecho',
      focus: 'push',
      saved_at: '2026-11-10T10:00:00Z',
      exercises: [
        { exercise_id: 'bench_press', sets: sets(3, 8, 80) },
        { exercise_id: 'incline_dumbbell_press', sets: sets(3, 10, 30) },
      ],
    };
    const r = routineFromTemplate({ template, intensity: 'train', history: [], pains: [], today: TODAY, exclude: new Set(['bench_press']) });
    expect(r.exercises).toHaveLength(2);
    expect(r.exercises[0]!.exercise_id).not.toBe('bench_press');
    expect(catalogItem(r.exercises[0]!.exercise_id)?.muscle).toBe('chest');
    expect(r.exercises[0]!.exercise_id).not.toBe('incline_dumbbell_press');
    // Las series guardadas eran del press de banca: el cambio arranca con las suyas.
    expect(r.exercises[0]!.sets.some((s) => s.weight === 80)).toBe(false);

    const chest = new Set(similarExercises('bench_press', new Set(), 50).map((e) => e.id));
    const none = routineFromTemplate({ template, intensity: 'train', history: [], pains: [], today: TODAY, exclude: new Set(['bench_press', ...chest]) });
    expect(ids(none)).toEqual([]);
  });
});

describe('Cambiar se aprende solo', () => {
  it('lo que cambiaste hoy sale primero la próxima vez', () => {
    // Siempre hacías press de banca; las dos últimas veces lo cambiaste por mancuernas.
    const before = [gym(20, [['bench_press', sets(3, 8, 80)]]), gym(14, [['bench_press', sets(3, 8, 80)]])];
    const changed = [gym(7, [['dumbbell_bench_press', sets(3, 10, 30)]]), gym(3, [['dumbbell_bench_press', sets(3, 10, 30)]]), gym(1, [['dumbbell_bench_press', sets(3, 10, 30)]])];
    const r = buildRoutine({ focus: 'push', intensity: 'train', history: [...before, ...changed], pains: [], today: TODAY, size: 3 });
    const chest = ids(r).filter((id) => catalogItem(id)?.muscle === 'chest');
    expect(chest[0]).toBe('dumbbell_bench_press');
  });
});

describe('el cambio trae sus propias series', () => {
  it('draftReplaceWithPlan pone las series, la última vez y la sugerencia del que llega; conserva la superserie', () => {
    const r = buildRoutine({ focus: 'push', intensity: 'train', history: [gym(2, [['lateral_raise', sets(2, 15, 10)]])], pains: [], today: TODAY });
    const d0 = draftFromRoutine(r, 'd', '2026-11-12T17:00:00Z');
    const i = d0.log.exercises.findIndex((e) => e.exercise_id === 'lateral_raise');
    const d = { ...d0, log: { ...d0.log, exercises: d0.log.exercises.map((e, k) => (k === i ? { ...e, superset_group: 1 } : e)) } };
    const plan = planWith({ history: [gym(5, [['dumbbell_shoulder_press', sets(3, 10, 20)]])], intensity: 'train', pains: [], today: TODAY });
    const next = draftReplaceWithPlan(d, i, plan('dumbbell_shoulder_press'));
    const ex = next.log.exercises[i]!;
    expect(ex.exercise_id).toBe('dumbbell_shoulder_press');
    expect(ex.superset_group).toBe(1);
    expect(ex.sets.every((s) => s.weight === 20 && s.reps === 10)).toBe(true);
    expect(next.done[i]).toEqual(ex.sets.map(() => false));
    expect(next.last[i]).toContain('20 kg');
    // Los demás no cambian.
    expect(next.log.exercises.filter((_, k) => k !== i)).toEqual(d.log.exercises.filter((_, k) => k !== i));
  });
});

describe('Me duele', () => {
  it('pregunta por las articulaciones que carga el ejercicio', () => {
    expect(jointsOf('bench_press').length).toBeGreaterThan(0);
    expect(jointsOf('no_existe')).toEqual([]);
  });

  it('el reemplazo no carga lo que duele, no es de lo que no te gusta y no está ya en la rutina', () => {
    const joint = jointsOf('bench_press')[0]!;
    const r = replacementFor('bench_press', { avoid: new Set([joint]), inRoutine: ['bench_press'] });
    if (r) {
      expect(catalogItem(r)?.joints ?? []).not.toContain(joint);
      expect(r).not.toBe('bench_press');
    }
    const first = replacementFor('bench_press')!;
    expect(replacementFor('bench_press', { exclude: new Set([first]) })).not.toBe(first);
    expect(replacementFor('bench_press', { inRoutine: [first] })).not.toBe(first);
  });
});
