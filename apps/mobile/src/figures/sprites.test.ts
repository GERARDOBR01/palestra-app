// Los monitos son datos generados (tools/monito/sprites.mjs): estas pruebas cuidan que la app los pueda pintar.
import { describe, expect, it, vi } from 'vitest';

import { SPRITES } from './sprites';

// theme.ts usa React Native para los estilos; aquí solo importan sus colores.
vi.mock('react-native', () => ({ StyleSheet: { create: (s: unknown) => s, hairlineWidth: 1 }, useColorScheme: () => 'light' }));
const { spritePalette } = await import('../theme');

const BELTS = ['white', 'blue', 'purple', 'brown', 'black'] as const;

describe('los monitos', () => {
  for (const [pose, s] of Object.entries(SPRITES)) {
    describe(pose, () => {
      it('es una cuadrícula pareja del tamaño que dice', () => {
        expect(s.rows).toHaveLength(s.h);
        for (const row of s.rows) expect(row).toHaveLength(s.w);
      });

      it('tiene aire alrededor, para que el contorno no quede cortado', () => {
        expect(s.rows[0]).toMatch(/^\.+$/);
        expect(s.rows[s.h - 1]).toMatch(/^\.+$/);
        for (const row of s.rows) expect(row[0] + row[s.w - 1]).toBe('..');
      });

      it('pisa donde dice: `ground` es la fila después de lo último pintado', () => {
        expect(s.rows[s.ground - 1]).toMatch(/[^.]/);
        for (const row of s.rows.slice(s.ground)) expect(row).toMatch(/^\.+$/);
      });

      it('cada letra tiene color, con cualquier cinta', () => {
        const letters = new Set(s.rows.join('').replace(/\./g, ''));
        for (const belt of BELTS) for (const c of letters) expect(spritePalette(belt)[c], `«${c}» con cinta ${belt}`).toMatch(/^#[0-9A-F]{6}$/i);
      });
    });
  }

  it('solo el de kimono lleva cinta', () => {
    const belt = /[eEd]/;
    expect(SPRITES.bjj.rows.join('')).toMatch(belt);
    for (const pose of ['push', 'pull', 'legs', 'rest'] as const) expect(SPRITES[pose].rows.join('')).not.toMatch(belt);
  });

  it('la cinta cambia con la tuya y lo demás no', () => {
    const blue = spritePalette('blue');
    const black = spritePalette('black');
    expect(blue.e).not.toBe(black.e);
    expect(blue.a).toBe(black.a);
  });
});
