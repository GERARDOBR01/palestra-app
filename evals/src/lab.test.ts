import { describe, expect, it } from 'vitest';

import { alignWords, summarizeLab, termsIn, termStats, type LabRow } from './lab';
import { wer, words } from './wer';

const row = (reference: string, hypothesis: string, extra: Partial<LabRow> = {}): LabRow => ({
  id: 'x',
  model: 'm',
  variant: 'A',
  reference,
  hypothesis,
  audio_s: 10,
  seconds: 2,
  ...extra,
});

describe('termsIn', () => {
  it('toma el término más largo y no cuenta el corto dentro de él', () => {
    expect(termsIn('press banca 4 de 8 y luego press militar', ['press', 'press banca', 'press militar'])).toEqual([
      'press banca',
      'press militar',
    ]);
  });

  it('normaliza igual que el WER: acentos y mayúsculas no importan', () => {
    expect(termsIn('Peso muerto rumano', ['peso muerto rumano'])).toEqual(['peso muerto rumano']);
    expect(termsIn('hip thrust', ['Hip Thrust'])).toEqual(['Hip Thrust']);
  });

  it('cuenta cada aparición', () => {
    expect(termsIn('RDL y otra vez RDL', ['RDL'])).toEqual(['RDL', 'RDL']);
  });
});

describe('termStats', () => {
  it('cuenta los términos que faltan en la hipótesis', () => {
    const s = termStats([row('RDL 3 de 10 y hip thrust', 'r de ele 3 de 10 y hip thrust')], ['RDL', 'hip thrust']);
    expect(s).toEqual({ expected: 2, found: 1, missed: { RDL: 1 } });
  });

  it('una aparición en la hipótesis no cubre dos de la referencia', () => {
    const s = termStats([row('RDL y RDL', 'RDL y erre de ele')], ['RDL']);
    expect(s.found).toBe(1);
    expect(s.missed).toEqual({ RDL: 1 });
  });
});

describe('summarizeLab', () => {
  it('calcula el WER del corpus pesando por palabras, no por clip', () => {
    // clip 1: 4 palabras, 1 error. clip 2: 1 palabra, 0 errores. Corpus: 1/5. Promedio: (0.25 + 0) / 2.
    const [s] = summarizeLab([row('banca 4 de 8', 'vanca 4 de 8'), row('sentadilla', 'sentadilla')], []);
    expect(s!.corpusWer).toBeCloseTo(0.2);
    expect(s!.meanWer).toBeCloseTo(0.125);
    expect(s!.rtf).toBeCloseTo(0.2);
  });

  it('separa por modelo y variante', () => {
    const out = summarizeLab([row('a', 'a'), row('a', 'b', { variant: 'B' }), row('a', 'a', { model: 'n' })], []);
    expect(out.map((s) => [s.model, s.variant, s.corpusWer])).toEqual([
      ['m', 'A', 0],
      ['m', 'B', 1],
      ['n', 'A', 0],
    ]);
  });
});

describe('alignWords', () => {
  it('marca cambios, faltantes y sobrantes', () => {
    expect(alignWords('banca 4 de 8', 'la vanca 4 8')).toEqual([
      { op: 'ins', hyp: 'la' },
      { op: 'sub', ref: 'banca', hyp: 'vanca' },
      { op: 'eq', ref: '4', hyp: '4' },
      { op: 'del', ref: 'de' },
      { op: 'eq', ref: '8', hyp: '8' },
    ]);
  });

  it('sus ediciones suman lo mismo que el WER', () => {
    const pairs: [string, string][] = [
      ['hoy pecho, banca 4 de 8 con 80 kilos', 'Hoy pecho banca cuatro de ocho con ochenta kilos'],
      ['RDL 3 de 10 y hip thrust', 'r de ele 3 de 10 y trust'],
      ['', 'algo'],
      ['sentadilla', ''],
    ];
    for (const [ref, hyp] of pairs) {
      const edits = alignWords(ref, hyp).filter((o) => o.op !== 'eq').length;
      const n = words(ref).length;
      expect(n === 0 ? (edits > 0 ? 1 : 0) : edits / n).toBeCloseTo(wer(ref, hyp));
    }
  });
});
