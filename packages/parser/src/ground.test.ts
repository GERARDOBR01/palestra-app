import type { GymLog } from '@palestra/catalog';
import { describe, expect, it } from 'vitest';

import { groundLog, mentionedExercises, onlyZones, soundKey } from './ground';

const log = (l: Partial<GymLog>): GymLog => ({ exercises: [], unknown: [], ...l });
const kg = (reps: number, weight: number) => ({ reps, weight, unit: 'kg' as const });

describe('soundKey y menciones', () => {
  it('une lo que suena igual', () => {
    expect(soundKey('press')).toBe(soundKey('pres'));
    expect(soundKey('ombro')).toBe(soundKey('hombro'));
    expect(soundKey('laterales')).toBe(soundKey('lateral'));
    expect(soundKey('Búlgaras')).toBe(soundKey('bulgara'));
  });

  it('encuentra ejercicios del más largo al más corto y nombres que el oído pegó', () => {
    expect(mentionedExercises('incline dumbbell press 3 de 10').map((m) => m.id)).toEqual(['incline_dumbbell_press']);
    expect(mentionedExercises('pres plano 3 de 10').map((m) => m.id)).toEqual(['bench_press']);
    expect(mentionedExercises('Hipthrust 4x10, Trasnuca').map((m) => m.id)).toEqual(['hip_thrust', 'overhead_triceps_extension']);
  });

  it('también encuentra lo que se nombra con un alias personal', () => {
    const aliases = [{ term: 'la maquina de gerardo', exercise_id: 'lat_pulldown' }];
    expect(mentionedExercises('la maquina de gerardo 3 de 10').map((m) => m.id)).toEqual([]);
    expect(mentionedExercises('la máquina de Gerardo 3 de 10', aliases).map((m) => m.id)).toEqual(['lat_pulldown']);
  });

  it('reconoce cuando solo se nombran zonas', () => {
    expect(onlyZones('los tríceps')).toBe(true);
    expect(onlyZones('ombro')).toBe(true);
    expect(onlyZones('caminadora')).toBe(false);
  });
});

describe('groundLog', () => {
  it('lo nombrado con un alias personal no queda como dudoso', () => {
    const l = log({ exercises: [{ exercise_id: 'lat_pulldown', sets: [kg(10, 50)] }] });
    const said = 'la maquina de gerardo 50 por 10';
    expect(groundLog(l, said).log.exercises[0]!.confidence).toBe('doubtful');
    expect(groundLog(l, said, [{ term: 'la maquina de gerardo', exercise_id: 'lat_pulldown' }])).toEqual({ log: l, notes: [] });
  });

  it('no toca un registro que cuadra con lo dicho', () => {
    const l = log({ exercises: [{ exercise_id: 'bench_press', sets: [kg(8, 80), kg(8, 80), kg(8, 80), kg(8, 80)] }] });
    expect(groundLog(l, 'hoy pecho, banca 4 de 8 con 80 kilos')).toEqual({ log: l, notes: [] });
  });

  it('«60 por 10» como RPE: quita el RPE que no se dijo y marca dudoso porque sobran números', () => {
    const l = log({ exercises: [{ exercise_id: 'bench_press', sets: [{ weight: 60, unit: 'kg', rpe: 10 }, { weight: 80, unit: 'kg', rpe: 8 }] }] });
    const g = groundLog(l, 'banca, 60 por 10, 80 por 8');
    expect(g.log.exercises[0]!.sets).toEqual([{ weight: 60, unit: 'kg' }, { weight: 80, unit: 'kg' }]);
    expect(g.log.exercises[0]!.confidence).toBe('doubtful');
    expect(g.notes.join(' ')).toContain('el 10 que se dijo no quedó');
  });

  it('un número que no se dijo vuelve dudoso el ejercicio', () => {
    const l = log({ exercises: [{ exercise_id: 'deadlift', sets: [kg(5, 180)] }] });
    expect(groundLog(l, 'peso muerto 1 de 5 con 170').log.exercises[0]!.confidence).toBe('doubtful');
  });

  it('una corrección no deja un número sobrante', () => {
    const l = log({ exercises: [{ exercise_id: 'deadlift', sets: [kg(5, 170), kg(5, 170), kg(5, 170)] }] });
    expect(groundLog(l, 'peso muerto 3 de 5 con 180, no espera, fueron 170').notes).toEqual([]);
  });

  it('un ejercicio que no se nombró queda dudoso; si además no tiene números, se quita', () => {
    const l = log({
      exercises: [
        { exercise_id: 'overhead_press', sets: [] },
        { exercise_id: 'calf_raise', sets: [kg(12, 55)] },
      ],
    });
    const g = groundLog(l, 'interno en mi hombro, calón 1 de 12 con 55');
    expect(g.log.exercises).toEqual([{ exercise_id: 'calf_raise', sets: [kg(12, 55)], confidence: 'doubtful' }]);
  });

  it('las zonas sueltas salen de desconocidos', () => {
    const l = log({ unknown: [{ text: 'hombro' }, { text: 'los tríceps' }, { text: 'priset' }] });
    expect(groundLog(l, 'hice hombro, los tríceps y 4 de priset').log.unknown).toEqual([{ text: 'priset' }]);
  });

  it('un ejercicio nombrado con números que no quedó en el registro pasa a desconocidos', () => {
    const l = log({ exercises: [{ exercise_id: 'bench_press', sets: [kg(8, 80)] }] });
    const g = groundLog(l, 'banca 1 de 8 con 80 y remo con barra 4 de 10');
    expect(g.log.unknown).toHaveLength(1);
    expect(g.log.unknown[0]!.text).toBe('remo con barra');
  });

  it('«estoy muerto» no es peso muerto', () => {
    expect(groundLog(log({}), 'hoy estoy muerto porque trabajé mucho').log.unknown).toEqual([]);
  });

  it('quita lo que no se dijo: tempo, tipo de serie, por lado, libras y el esfuerzo de la sesión', () => {
    const l = log({
      exercises: [{ exercise_id: 'dumbbell_row', sets: [{ reps: 10, weight: 32, unit: 'lb', per_side: true, set_type: 'top', tempo: '3-1-1' }] }],
      session_rpe: 7,
    });
    const g = groundLog(l, 'serrucho 1 de 10 con la de 32');
    expect(g.log.exercises[0]!.sets).toEqual([{ reps: 10, weight: 32, unit: 'kg' }]);
    expect(g.log.session_rpe).toBeUndefined();
  });

  it('acepta valores que salen de lo dicho: minutos, horas y porcentajes', () => {
    const l = log({
      exercises: [
        { exercise_id: 'plank', sets: [{ duration_s: 60 }] },
        { exercise_id: 'back_squat', sets: [kg(3, 160), kg(5, 144)] },
      ],
      duration_min: 75,
    });
    const g = groundLog(l, 'entrené hora y cuarto, plancha 1 de un minuto, sentadilla 3 con 160 y luego 5 al 90%');
    expect(g.notes).toEqual([]);
  });
});
