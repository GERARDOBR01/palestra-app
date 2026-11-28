import { describe, expect, it } from 'vitest';

import { looksDegenerate, parseModelJson } from './json';
import { ProviderError } from './types';

describe('parseModelJson', () => {
  it('acepta el objeto ya parseado y el texto JSON', () => {
    expect(parseModelJson({ exercises: [] })).toEqual({ exercises: [] });
    expect(parseModelJson('{"exercises":[]}')).toEqual({ exercises: [] });
  });

  it('rescata el JSON que viene después del razonamiento', () => {
    const out = 'analysis: el usuario dice {banca} 4 de 8... assistantfinal{"exercises":[{"exercise_id":"bench_press","sets":[]}]}';
    expect(parseModelJson(out)).toEqual({ exercises: [{ exercise_id: 'bench_press', sets: [] }] });
  });

  it('respeta las llaves dentro de las comillas', () => {
    const out = 'texto {"exercises":[],"unknown":[{"text":"la de } rara"}]}';
    expect(parseModelJson(out)).toEqual({ exercises: [], unknown: [{ text: 'la de } rara' }] });
  });

  it('sin JSON usable lanza un error de proveedor, y dice si el modelo se trabó', () => {
    expect(() => parseModelJson('')).toThrow(ProviderError);
    expect(() => parseModelJson('analysis: no sé')).toThrow(/no devolvió JSON/);
    expect(() => parseModelJson(`analysis: ${'hack '.repeat(40)}`)).toThrow(/se trabó/);
  });
});

describe('looksDegenerate', () => {
  it('detecta bucles cortos y deja pasar texto normal', () => {
    expect(looksDegenerate('!'.repeat(300))).toBe(true);
    expect(looksDegenerate('Incl '.repeat(30))).toBe(true);
    expect(looksDegenerate('banca 4 de 8 con 80, sentadilla 5 de 5 con 120, 10 10 10 10')).toBe(false);
  });
});
