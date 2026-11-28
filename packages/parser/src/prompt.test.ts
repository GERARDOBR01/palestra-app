import { describe, expect, it } from 'vitest';

import { gymSystemPrompt, MAX_PROMPT_ALIASES, promptAliases, SPEECH_PROMPT_CHARS, speechPrompt } from './prompt';

describe('speechPrompt', () => {
  it('cabe en lo que usa Whisper y trae nombres cortos y términos de gym', () => {
    const p = speechPrompt();
    expect(p.length).toBeLessThanOrEqual(SPEECH_PROMPT_CHARS);
    expect(p).toContain('banca');
    expect(p).toContain('RIR');
  });

  it('con más ejercicios en el catálogo, la pista es la misma que se midió (solo los comunes)', () => {
    const p = speechPrompt();
    expect(p.startsWith('squat, frontal, goblet, hack, prensa')).toBe(true);
    expect(p).not.toContain('pájaro');
    expect(p).not.toContain('sumo');
  });

  it('los alias personales quedan al final y, si no cabe todo, se pierde el principio', () => {
    const p = speechPrompt(['el pec deck nuevo', 'jalón de Gera']);
    expect(p.endsWith('el pec deck nuevo, jalón de Gera')).toBe(true);
    expect(p.length).toBeLessThanOrEqual(SPEECH_PROMPT_CHARS);
    expect(speechPrompt().startsWith(p.split(', ')[0]!)).toBe(false);
  });
});

describe('gymSystemPrompt con alias personales', () => {
  it('sin alias no agrega nada', () => {
    expect(gymSystemPrompt([])).toBe(gymSystemPrompt());
    expect(gymSystemPrompt()).not.toContain('CÓMO DICE ESTA PERSONA');
  });

  it('agrega al final cómo dice esta persona algunos ejercicios', () => {
    const p = gymSystemPrompt([{ term: 'la maquina de gerardo', exercise_id: 'lat_pulldown' }]);
    expect(p).toContain('CÓMO DICE ESTA PERSONA');
    expect(p.endsWith('"la maquina de gerardo" → lat_pulldown')).toBe(true);
  });

  it('solo usa alias del catálogo, sin repetir y con tope', () => {
    const usable = promptAliases([
      { term: 'la de gerardo', exercise_id: 'lat_pulldown' },
      { term: 'la de gerardo', exercise_id: 'chest_fly' },
      { term: 'mi curl raro', exercise_id: 'u_curl_raro' },
      { term: '  ', exercise_id: 'bench_press' },
    ]);
    expect(usable).toEqual([{ term: 'la de gerardo', exercise_id: 'lat_pulldown' }]);
    const many = Array.from({ length: MAX_PROMPT_ALIASES + 5 }, (_, i) => ({ term: `alias ${i}`, exercise_id: 'bench_press' }));
    expect(promptAliases(many)).toHaveLength(MAX_PROMPT_ALIASES);
  });
});
