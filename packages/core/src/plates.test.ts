import { describe, expect, it } from 'vitest';

import { platesFor, platesLine } from './plates';

describe('discos', () => {
  it('arma el peso con los discos más grandes primero', () => {
    expect(platesFor(100, 'kg')).toEqual({ side: [25, 15], left: 0 });
    expect(platesFor(82.5, 'kg')).toEqual({ side: [25, 5, 1.25], left: 0 });
    expect(platesFor(135, 'lb')).toEqual({ side: [45], left: 0 });
    expect(platesFor(225, 'lb')).toEqual({ side: [45, 45], left: 0 });
  });
  it('dice lo que no se puede armar', () => {
    expect(platesFor(81, 'kg')).toEqual({ side: [25, 5], left: 1 });
  });
  it('menos que la barra no aplica', () => {
    expect(platesFor(15, 'kg')).toBeNull();
    expect(platesLine(15, 'kg')).toBe('');
    expect(platesLine(undefined, 'kg')).toBe('');
  });
  it('lo dice en una línea', () => {
    expect(platesLine(20, 'kg')).toBe('Solo la barra.');
    expect(platesLine(82.5, 'kg')).toBe('Por lado: 25 + 5 + 1,25.');
    expect(platesLine(81, 'kg')).toBe('Por lado: 25 + 5. Sobran 1 kg que no se arman con discos.');
  });
});

describe('con tu barra y tus discos', () => {
  it('sin discos de 25 ni de 1,25', () => {
    expect(platesLine(100, 'kg', { plates: [20, 10, 5, 2.5] })).toBe('Por lado: 20 + 20.');
    // Sin discos de 1,25 por lado, 72,5 no se arma exacto: se dice cuánto falta.
    expect(platesLine(72.5, 'kg', { plates: [5, 20, 10, 2.5] })).toBe('Por lado: 20 + 5. Sobran 2,5 kg que no se arman con discos.');
  });
  it('con una barra de 15', () => {
    expect(platesLine(15, 'kg', { bar: 15 })).toBe('Solo la barra.');
    expect(platesLine(65, 'kg', { bar: 15 })).toBe('Por lado: 25.');
  });
});
