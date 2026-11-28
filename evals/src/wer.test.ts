import { describe, expect, it } from 'vitest';

import { wer, words } from './wer';

describe('words', () => {
  it('normaliza acentos, puntuación y números en letra', () => {
    expect(words('Búlgaras, cuatro de ocho con 20.')).toEqual(['bulgaras', '4', 'de', '8', 'con', '20']);
  });

  it('separa la notación 4x8', () => {
    expect(words('banca 4x8')).toEqual(['banca', '4', 'x', '8']);
  });

  it('respeta decimales', () => {
    expect(words('con 82.5')).toEqual(['con', '82.5']);
  });
});

describe('wer', () => {
  it('es 0 si solo cambian mayúsculas, acentos o números en letra', () => {
    expect(wer('banca cuatro de ocho', 'Banca 4 de 8')).toBe(0);
  });

  it('cuenta una palabra cambiada', () => {
    expect(wer('banca 4 de 8', 'vanca 4 de 8')).toBe(0.25);
  });

  it('cuenta palabras que faltan y que sobran', () => {
    expect(wer('banca 4 de 8', 'banca 4 8')).toBe(0.25);
    expect(wer('banca 4 de 8', 'la banca 4 de 8')).toBe(0.25);
  });
});
