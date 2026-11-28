import { describe, expect, it } from 'vitest';

import {
  Catalog,
  CATALOG_VERSION,
  EXERCISES,
  isExerciseId,
  Muscle,
  normalizeTerm,
  PRINCIPLES,
  PROGRAMS,
  VOICE_CATALOG_VERSION,
  VOICE_EXERCISES,
} from './index';

describe('EXERCISES', () => {
  it('carga el catálogo de gym, todos con zonas, grupo, articulaciones y equipo', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(40);
    for (const e of EXERCISES) {
      expect(e.kind).toBe('exercise');
      expect(e.regions?.length, e.id).toBeGreaterThan(0);
      expect(e.muscle, e.id).toBeDefined();
      expect(e.joints?.length, e.id).toBeGreaterThan(0);
      expect(e.equipment, e.id).toBeDefined();
    }
  });

  it('las mancuernas dicen cómo se cuenta su peso: una en cada mano no es lo mismo que una con las dos', () => {
    for (const e of EXERCISES.filter((x) => x.equipment === 'dumbbell')) expect(e.load, e.id).toBeDefined();
    expect(EXERCISES.find((e) => e.id === 'dumbbell_bench_press')?.load).toBe('per_hand');
    expect(EXERCISES.find((e) => e.id === 'dumbbell_row')?.load).toBe('per_side');
    expect(EXERCISES.find((e) => e.id === 'goblet_squat')?.load).toBe('total');
    expect(EXERCISES.find((e) => e.id === 'bench_press')?.load).toBeUndefined();
  });

  it('reconoce ids existentes', () => {
    expect(isExerciseId('bench_press')).toBe(true);
    expect(isExerciseId('press_banca')).toBe(false);
  });
});

describe('normalizeTerm', () => {
  it('ignora mayúsculas y acentos', () => {
    expect(normalizeTerm(' Búlgaras ')).toBe('bulgaras');
  });
});

describe('Catalog', () => {
  it('rechaza un alias que apunta a dos ítems', () => {
    const a = { id: 'a', kind: 'exercise', names: { es: 'A', en: 'A' }, aliases: ['remo'] };
    const b = { id: 'b', kind: 'exercise', names: { es: 'B', en: 'B' }, aliases: ['Remo'] };
    expect(() => Catalog.parse([a, b])).toThrow(/repetido/);
  });

  const guard = { id: 'closed_guard', kind: 'position', names: { es: 'Guardia cerrada', en: 'Closed guard' } };

  it('acepta un ítem válido y rellena aliases', () => {
    expect(Catalog.parse([guard])[0]?.aliases).toEqual([]);
  });

  it('rechaza ids duplicados', () => {
    expect(() => Catalog.parse([guard, guard])).toThrow(/duplicado/);
  });

  it('rechaza ids con mayúsculas o espacios', () => {
    expect(() => Catalog.parse([{ ...guard, id: 'Closed Guard' }])).toThrow();
  });
});

// El tono de la app (docs/ESENCIA.md): frases cortas, de tú, sin signos de admiración.
const wellWritten = (text: string, max: number) => text.length <= max && /[.?)]$/.test(text) && !/[!¡]/.test(text) && text === text.trim();

describe('el libro: ejercicios', () => {
  it('son 150 o más y ninguno entró en una versión que todavía no existe', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(150);
    for (const e of EXERCISES) expect(e.since, e.id).toBeLessThanOrEqual(CATALOG_VERSION);
  });

  it('cada uno dice cómo se hace y qué evitar, en frases cortas', () => {
    for (const e of EXERCISES) {
      expect(e.cues.length, e.id).toBeGreaterThanOrEqual(2);
      expect(e.cues.length, e.id).toBeLessThanOrEqual(5);
      expect(e.avoid.length, e.id).toBeGreaterThanOrEqual(1);
      expect(e.avoid.length, e.id).toBeLessThanOrEqual(3);
      for (const line of [...e.cues, ...e.avoid]) expect(wellWritten(line, 140), `${e.id}: ${line}`).toBe(true);
    }
  });

  it('los grupos secundarios no repiten el principal ni se repiten entre sí', () => {
    for (const e of EXERCISES) {
      expect(e.secondary, e.id).not.toContain(e.muscle);
      expect(new Set(e.secondary).size, e.id).toBe(e.secondary.length);
    }
  });

  it('lo aislado no es de potencia, y lo que va por tiempo no se anota por lado con peso', () => {
    for (const e of EXERCISES) {
      if (e.pattern === 'isolation') expect(e.mechanic, e.id).toBe('isolation');
      if (e.pattern === 'power') expect(e.mechanic, e.id).toBe('compound');
    }
  });

  it('cada grupo tiene ejercicios, y los grandes tienen de dónde escoger', () => {
    const count = (m: string) => EXERCISES.filter((e) => e.muscle === m).length;
    for (const m of Muscle.options) expect(count(m), m).toBeGreaterThanOrEqual(1);
    for (const m of ['quads', 'hamstrings', 'glutes', 'chest', 'back', 'shoulders', 'triceps', 'biceps', 'abs']) expect(count(m), m).toBeGreaterThanOrEqual(7);
  });

  it('cada grupo grande se puede entrenar sin equipo', () => {
    const home = (m: string) => EXERCISES.filter((e) => e.muscle === m && e.equipment === 'bodyweight').length;
    for (const m of ['quads', 'hamstrings', 'glutes', 'chest', 'back', 'shoulders', 'triceps', 'abs']) expect(home(m), m).toBeGreaterThanOrEqual(1);
  });
});

describe('la voz', () => {
  it('conoce los 99 ejercicios con los que se midió, en su orden, y los nuevos van después', () => {
    expect(VOICE_CATALOG_VERSION).toBe(3);
    expect(VOICE_EXERCISES).toHaveLength(99);
    expect(VOICE_EXERCISES[0]!.id).toBe('back_squat');
    expect(EXERCISES.slice(0, 99).map((e) => e.id)).toEqual(VOICE_EXERCISES.map((e) => e.id));
  });
});

describe('el libro: programas', () => {
  it('ids sin repetir, y dentro de cada uno los días tampoco', () => {
    expect(new Set(PROGRAMS.map((p) => p.id)).size).toBe(PROGRAMS.length);
    for (const p of PROGRAMS) expect(new Set(p.plan.days.map((d) => d.id)).size, p.id).toBe(p.plan.days.length);
  });

  it('solo usan ejercicios del catálogo: segundos en los que van por tiempo y repeticiones en los demás', () => {
    const byId = new Map(EXERCISES.map((e) => [e.id, e]));
    for (const p of PROGRAMS) {
      for (const d of p.plan.days) {
        if (d.type !== 'gym') continue;
        expect(d.exercises.length, `${p.id}/${d.id}`).toBeLessThanOrEqual(8);
        expect(new Set(d.exercises.map((e) => e.exercise_id)).size, `${p.id}/${d.id}`).toBe(d.exercises.length);
        for (const e of d.exercises) {
          const where = `${p.id}/${d.id}/${e.exercise_id}`;
          expect(isExerciseId(e.exercise_id), where).toBe(true);
          const timed = byId.get(e.exercise_id)!.tracking === 'time';
          expect(e.seconds !== undefined, where).toBe(timed);
          expect(e.reps !== undefined, where).toBe(!timed);
        }
      }
    }
  });

  it('lo que prometen por semana cabe en sus días, y un programa para empezar no trae nada avanzado', () => {
    const byId = new Map(EXERCISES.map((e) => [e.id, e]));
    for (const p of PROGRAMS) {
      const gymDays = p.plan.days.filter((d) => d.type === 'gym');
      const combat = p.plan.days.length - gymDays.length;
      expect(gymDays.length, p.id).toBeGreaterThanOrEqual(1);
      expect(p.plan.perWeek.gym, p.id).toBeGreaterThanOrEqual(1);
      expect(p.plan.perWeek.combat > 0, p.id).toBe(combat > 0);
      expect(p.goal === 'combat', p.id).toBe(combat > 0);
      if (p.level === 'beginner') {
        for (const d of gymDays) for (const e of d.exercises) expect(byId.get(e.exercise_id)!.level, `${p.id}/${e.exercise_id}`).not.toBe('advanced');
      }
    }
  });

  it('cada uno dice para quién es, por qué y cómo se avanza', () => {
    for (const p of PROGRAMS) {
      expect(wellWritten(p.blurb, 120), p.id).toBe(true);
      expect(wellWritten(p.why, 260), p.id).toBe(true);
      expect(wellWritten(p.progression, 260), p.id).toBe(true);
    }
  });

  it('hay para cada meta, cada nivel y cada equipo', () => {
    for (const goal of ['muscle', 'strength', 'general', 'combat']) expect(PROGRAMS.some((p) => p.goal === goal), goal).toBe(true);
    for (const level of ['beginner', 'intermediate', 'advanced']) expect(PROGRAMS.some((p) => p.level === level), level).toBe(true);
    for (const eq of ['gym', 'dumbbells', 'kettlebell', 'bodyweight']) expect(PROGRAMS.some((p) => p.equipment === eq), eq).toBe(true);
  });
});

describe('el libro: principios', () => {
  it('ids sin repetir y textos cortos', () => {
    expect(new Set(PRINCIPLES.map((p) => p.id)).size).toBe(PRINCIPLES.length);
    for (const p of PRINCIPLES) expect(wellWritten(p.body, 280), p.id).toBe(true);
  });
});
