import { describe, expect, it } from 'vitest';

import { PICTOS } from './pictos';
import { figureShapes, HEAD_R } from './shapes';

const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe('figureShapes', () => {
  it('da formas cerradas, con números finitos y dentro de la caja, para cada pose', () => {
    for (const [pose, p] of Object.entries(PICTOS)) {
      const f = figureShapes(p);
      const all = [...(f.other ?? []), ...f.back, ...f.front];
      expect(all.length, pose).toBeGreaterThan(0);
      for (const d of all) {
        expect(d.startsWith('M'), pose).toBe(true);
        expect(d.endsWith('Z'), pose).toBe(true);
        for (const v of numbers(d)) {
          expect(Number.isFinite(v), pose).toBe(true);
          expect(v, pose).toBeGreaterThan(-20);
          expect(v, pose).toBeLessThan(220);
        }
      }
    }
  });

  it('pinta la cabeza con el cuerpo de enfrente, y la de la otra persona con la suya', () => {
    const f = figureShapes(PICTOS.bjj);
    const head = (d: string) => d.includes(`A${HEAD_R} ${HEAD_R}`);
    expect(f.front.filter(head)).toHaveLength(1);
    expect(f.other?.filter(head)).toHaveLength(1);
    expect(f.back.filter(head)).toHaveLength(0);
  });

  it('en jiu jitsu, las cabezas quedan separadas (no frente a frente pegadas)', () => {
    const { head, other } = PICTOS.bjj;
    const gap = Math.hypot(head[0] - other!.head[0], head[1] - other!.head[1]) - 2 * HEAD_R;
    expect(gap).toBeGreaterThan(8);
  });

  it('calcula cada pose una sola vez', () => {
    expect(figureShapes(PICTOS.legs)).toBe(figureShapes(PICTOS.legs));
  });
});
