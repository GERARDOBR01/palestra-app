import { EXERCISES } from '@palestra/catalog';
import { describe, expect, it } from 'vitest';

import { browseExercises, exerciseSheet, exercisesByMuscle, principle, volumeState, weeklyVolume, WEEKLY_SETS } from './book';
import { bjj, gym, LEG_DAY, PUSH_DAY, sets, TODAY } from './test-helpers';

describe('exerciseSheet', () => {
  it('dice de qué es, con qué se hace y cómo, en palabras de la app', () => {
    const s = exerciseSheet('back_squat')!;
    expect(s).toMatchObject({ name: 'Sentadilla con barra', muscle: 'Cuádriceps', equipment: 'Barra', pattern: 'Sentadilla', perSide: false, timed: false });
    expect(s.also).toEqual(['glúteo', 'femoral', 'espalda baja', 'abdomen']);
    expect(s.cues.length).toBeGreaterThanOrEqual(2);
    expect(s.avoid.length).toBeGreaterThanOrEqual(1);
  });

  it('marca lo que va por tiempo y lo que va por lado', () => {
    expect(exerciseSheet('plank')!.timed).toBe(true);
    expect(exerciseSheet('bulgarian_split_squat')!.perSide).toBe(true);
  });

  it('un ejercicio propio o inventado no tiene ficha', () => {
    expect(exerciseSheet('u_mi_curl')).toBeNull();
    expect(exerciseSheet('press_inventado')).toBeNull();
  });

  it('todos los del libro tienen ficha', () => {
    for (const e of EXERCISES) expect(exerciseSheet(e.id), e.id).not.toBeNull();
  });
});

describe('browseExercises', () => {
  it('sin filtros devuelve todo el libro, en su orden', () => {
    expect(browseExercises().map((e) => e.id)).toEqual(EXERCISES.map((e) => e.id));
  });

  it('por grupo y por el equipo que tienes', () => {
    const home = browseExercises({ muscle: 'chest', equipment: ['bodyweight', 'dumbbell'] });
    expect(home.length).toBeGreaterThanOrEqual(5);
    expect(home.every((e) => e.muscle === 'chest' && ['bodyweight', 'dumbbell'].includes(e.equipment))).toBe(true);
  });

  it('el nivel es un tope: para empezar no sale nada que pida mucha técnica', () => {
    const easy = browseExercises({ level: 'beginner' });
    expect(easy.every((e) => e.level === 'beginner')).toBe(true);
    expect(browseExercises({ level: 'intermediate' }).some((e) => e.level === 'beginner')).toBe(true);
  });

  it('con texto, primero los que empiezan así; sin acentos ni mayúsculas', () => {
    expect(browseExercises({ query: 'NORDICO' })[0]!.id).toBe('nordic_curl');
    const rows = browseExercises({ query: 'remo', pattern: 'pull_horizontal' }).map((e) => e.id);
    expect(rows).toContain('t_bar_row');
    expect(rows).toContain('inverted_row');
    expect(rows).not.toContain('upright_row');
  });

  it('lo que no existe no devuelve nada', () => {
    expect(browseExercises({ query: 'zzzz' })).toEqual([]);
  });
});

describe('el índice y los principios', () => {
  it('cuenta los ejercicios de cada grupo', () => {
    const index = exercisesByMuscle();
    expect(index.reduce((n, g) => n + g.count, 0)).toBe(EXERCISES.length);
    expect(index.find((g) => g.muscle === 'neck')!.name).toBe('Cuello');
  });

  it('encuentra un principio por su id', () => {
    expect(principle('weekly_volume')!.title).toBe('Cuántas series');
    expect(principle('no_existe')).toBeNull();
  });
});

describe('weeklyVolume', () => {
  it('cuenta las series directas enteras y las indirectas a la mitad', () => {
    const v = weeklyVolume([gym(1, [['bench_press', sets(4, 8, 80)]])], TODAY);
    expect(v.find((m) => m.muscle === 'chest')).toMatchObject({ sets: 4, direct: 4, name: 'Pecho' });
    // El press banca también trabaja tríceps y hombro.
    expect(v.find((m) => m.muscle === 'triceps')).toMatchObject({ sets: 2, direct: 0 });
    expect(v.find((m) => m.muscle === 'shoulders')).toMatchObject({ sets: 2, direct: 0 });
    expect(v[0]!.muscle).toBe('chest');
  });

  it('solo los últimos siete días, contando hoy', () => {
    const v = weeklyVolume([PUSH_DAY(0), PUSH_DAY(6), PUSH_DAY(7)], TODAY);
    expect(v.find((m) => m.muscle === 'chest')!.direct).toBe(8);
  });

  it('no cuenta el calentamiento, el jiu jitsu ni los ejercicios propios', () => {
    const warm = gym(1, [['back_squat', [{ reps: 10, weight: 40, unit: 'kg', set_type: 'warmup' }, ...sets(3, 5, 100)]], ['u_mi_curl', sets(3, 10)]]);
    const v = weeklyVolume([warm, bjj(2, 'sparring', 8)], TODAY);
    expect(v.find((m) => m.muscle === 'quads')!.direct).toBe(3);
    expect(v.some((m) => m.muscle === 'biceps')).toBe(false);
  });

  it('dice si un grupo va corto, en rango o pasado', () => {
    expect(volumeState(0)).toBe('none');
    expect(volumeState(WEEKLY_SETS.min - 1)).toBe('low');
    expect(volumeState(WEEKLY_SETS.min)).toBe('in_range');
    expect(volumeState(WEEKLY_SETS.max + 1)).toBe('high');
    const v = weeklyVolume([LEG_DAY(1), LEG_DAY(3), LEG_DAY(5)], TODAY);
    expect(v.find((m) => m.muscle === 'quads')!.state).toBe('in_range');
  });

  it('sin sesiones no hay nada que decir', () => {
    expect(weeklyVolume([], TODAY)).toEqual([]);
  });
});
