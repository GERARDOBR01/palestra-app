import { afterEach, describe, expect, it } from 'vitest';

import { exerciseName } from './confirm';
import { activityLoad } from './fatigue';
import { ownId, searchOwn, setOwnExercises } from './own';
import { gym, sets } from './test-helpers';

afterEach(() => setOwnExercises([]));

describe('ejercicios propios', () => {
  it('el id sale del nombre, sin acentos ni espacios, y nunca repite', () => {
    expect(ownId('Remo Landmine', new Set())).toBe('u_remo_landmine');
    expect(ownId('  Jalón en ñ! ', new Set())).toBe('u_jalon_en_n');
    expect(ownId('Remo landmine', new Set(['u_remo_landmine']))).toBe('u_remo_landmine_2');
    expect(ownId('¿?', new Set())).toBe('u_ejercicio');
    expect(ownId('a'.repeat(80), new Set())).toMatch(/^u_a{40}$/);
  });

  it('se nombran con el nombre que les pusiste y, sin registro, con su id legible', () => {
    expect(exerciseName('u_remo_landmine')).toBe('remo landmine');
    setOwnExercises([{ id: 'u_remo_landmine', name: 'Remo landmine', regions: ['pull'] }]);
    expect(exerciseName('u_remo_landmine')).toBe('Remo landmine');
  });

  it('suman a la fatiga de sus zonas', () => {
    const session = gym(0, [['u_remo_landmine', sets(3, 10, 40)]], 8);
    expect(activityLoad(session).pull).toBe(0);
    setOwnExercises([{ id: 'u_remo_landmine', name: 'Remo landmine', regions: ['pull', 'grip'] }]);
    expect(activityLoad(session).pull).toBeCloseTo(2.4);
    expect(activityLoad(session).grip).toBeCloseTo(1.2);
  });

  it('se buscan sin importar acentos', () => {
    const list = [{ id: 'u_jalon_raro', name: 'Jalón raro', regions: [] }];
    expect(searchOwn('jalon', list)).toHaveLength(1);
    expect(searchOwn('remo', list)).toHaveLength(0);
  });
});
