import { describe, expect, it } from 'vitest';

import type { Activity } from './activity';
import { composeBjjNote, matHomework, matReminder, parseBjjNote } from './bjjlog';

describe('la nota del jiu jitsu', () => {
  it('se arma en el orden de la lista y se vuelve a separar', () => {
    const note = composeBjjNote({ topics: ['raspados', 'guardia cerrada'], partners: ' Ana,  Luis ,', text: ' Me costó salir de la montada. ', next: '' });
    expect(note).toBe('Se trabajó: guardia cerrada, raspados.\nCon: Ana, Luis.\nMe costó salir de la montada.');
    expect(parseBjjNote(note)).toEqual({ topics: ['guardia cerrada', 'raspados'], partners: 'Ana, Luis', text: 'Me costó salir de la montada.', next: '' });
  });

  it('vacía no se guarda', () => {
    expect(composeBjjNote({ topics: [], partners: ' ', text: '', next: '  ' })).toBeNull();
    expect(parseBjjNote(null)).toEqual({ topics: [], partners: '', text: '', next: '' });
  });

  it('una nota escrita a mano queda como texto', () => {
    expect(parseBjjNote('Se trabajó: de todo un poco.\nBuena clase')).toEqual({
      topics: [],
      partners: '',
      text: 'Se trabajó: de todo un poco.\nBuena clase',
      next: '',
    });
  });

  it('lo de la próxima va al final, en una línea, y se vuelve a separar', () => {
    const note = composeBjjNote({ topics: [], partners: '', text: 'Buena clase.', next: ' salir de la montada\ncon el puente ' });
    expect(note).toBe('Buena clase.\nPara la próxima: salir de la montada con el puente.');
    expect(parseBjjNote(note).next).toBe('salir de la montada con el puente');
    expect(parseBjjNote(note).text).toBe('Buena clase.');
    // Sin punto doble si ya trae el suyo.
    expect(composeBjjNote({ topics: [], partners: '', text: '', next: '¿Por qué pierdo la guardia?' })).toBe(
      'Para la próxima: ¿Por qué pierdo la guardia?',
    );
  });
});

describe('lo que te falta mejorar', () => {
  const TODAY = '2026-11-27';
  const mat = (date: string, note?: string): Activity => ({ type: 'bjj', at: `${date}T20:00:00`, kind: 'mixed', ...(note ? { note } : {}) });

  it('sale de tu última clase que lo diga', () => {
    const a = [mat('2026-11-20', 'Para la próxima: guardia.'), mat('2026-11-25', 'Para la próxima: salir de la montada.')];
    expect(matHomework(a, TODAY)).toEqual({ text: 'salir de la montada', date: '2026-11-25' });
  });

  it('una clase sin «Para la próxima» no lo borra', () => {
    const a = [mat('2026-11-20', 'Para la próxima: guardia.'), mat('2026-11-25', 'Buena clase.'), mat('2026-11-26')];
    expect(matHomework(a, TODAY)?.text).toBe('guardia');
  });

  it('después de seis semanas ya no cuenta, y lo de mañana tampoco', () => {
    expect(matHomework([mat('2026-10-01', 'Para la próxima: guardia.')], TODAY)).toBeNull();
    expect(matHomework([mat('2026-11-28', 'Para la próxima: guardia.')], TODAY)).toBeNull();
    expect(matHomework([], TODAY)).toBeNull();
  });
});

describe('lo de la próxima en Hoy', () => {
  const TODAY = '2026-11-27'; // viernes
  const went = (date: string, note: string): Activity => ({ type: 'bjj', at: `${date}T20:00:00`, kind: 'mixed', note });
  const before = [went('2026-11-25', 'Para la próxima: salir de la montada.')];
  const none = { nextBjj: null, schedule: null };

  it('el día de la clase, mientras no la anotas', () => {
    const plan = { nextBjj: { date: TODAY, kind: 'sparring' as const }, schedule: null };
    expect(matReminder(before, plan, TODAY)).toEqual({ when: 'today', text: 'salir de la montada' });
    expect(matReminder([...before, went(TODAY, 'Buena clase.')], plan, TODAY)).toBeNull();
  });

  it('el día antes, también con tus días fijos', () => {
    expect(matReminder(before, { nextBjj: null, schedule: { days: [6], kind: 'mixed' as const } }, TODAY)).toEqual({ when: 'tomorrow', text: 'salir de la montada' });
  });

  it('otros días, o sin nada pendiente, no sale', () => {
    expect(matReminder(before, none, TODAY)).toBeNull();
    expect(matReminder([], { nextBjj: { date: TODAY, kind: 'sparring' }, schedule: null }, TODAY)).toBeNull();
  });
});
