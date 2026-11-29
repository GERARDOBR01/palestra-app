// Los pictogramas de Rolar (decisión 0023): cada pose es una lista de trazos con puntas redondas, en una caja de
// 200 × 200 con el disco al centro (radio 92): tronco, muslos, piernas, brazos y una cabeza. Cada trazo se rellena con
// músculo según qué parte es (shapes.ts), así se leen de un vistazo y una pose nueva siguen siendo unos puntos.
// Los colores no van aquí: los pone Persona según el estilo (atardecer o emblema).
import type { Pose } from './index';

/** Un trazo: de [x1, y1] a [x2, y2], con su grosor. */
export type Seg = [number, number, number, number, number];

export interface Picto {
  /** Lo de atrás (la pierna o el brazo lejano): más tenue, da profundidad. */
  back: Seg[];
  front: Seg[];
  head: [number, number];
  /** La segunda persona, en jiu jitsu: el otro kimono. */
  other?: { segs: Seg[]; head: [number, number]; belt: Seg };
  /** La cinta de quien está al frente, en jiu jitsu. */
  belt?: Seg;
  /** El disco de pesas visto de lado: [x, y, radio]. */
  plate?: [number, number, number];
  /** Barra, banca: rectángulos [x, y, ancho, alto, esquina] y líneas. */
  rects?: [number, number, number, number, number][];
  bar?: Seg;
  /** La banca de descanso va tenue. */
  faintProps?: boolean;
}

// Grosores: tronco 24, muslo 17, pierna 14, brazo 12, antebrazo 11, pie 10.
export const PICTOS: Record<Pose, Picto> = {
  legs: {
    plate: [86, 80, 26],
    back: [
      [74, 122, 114, 128, 17],
      [114, 128, 94, 160, 14],
    ],
    front: [
      [74, 122, 96, 83, 24],
      [74, 122, 118, 124, 17],
      [118, 124, 96, 160, 14],
      [96, 160, 113, 162, 10],
      [96, 83, 80, 96, 12],
      [80, 96, 90, 83, 11],
    ],
    head: [106, 64],
  },
  push: {
    rects: [
      [38, 130, 96, 9, 4],
      [48, 138, 8, 26, 0],
      [118, 138, 8, 26, 0],
    ],
    plate: [70, 62, 26],
    back: [],
    front: [
      [112, 125, 64, 124, 24],
      [112, 125, 138, 136, 17],
      [138, 136, 144, 162, 14],
      [144, 162, 154, 163, 10],
      [64, 124, 67, 98, 12],
      [67, 98, 70, 66, 11],
    ],
    head: [46, 119],
  },
  pull: {
    bar: [44, 40, 156, 40, 7],
    back: [
      [100, 120, 108, 146, 17],
      [108, 146, 98, 162, 14],
      [100, 72, 126, 66, 12],
      [126, 66, 120, 40, 11],
    ],
    front: [
      [100, 120, 100, 72, 24],
      [100, 120, 94, 146, 17],
      [94, 146, 104, 160, 14],
      [104, 160, 110, 158, 10],
      [100, 72, 74, 66, 12],
      [74, 66, 80, 40, 11],
    ],
    head: [100, 52],
  },
  rest: {
    rects: [[54, 132, 60, 9, 4]],
    faintProps: true,
    back: [],
    front: [
      [80, 130, 98, 92, 24],
      [80, 130, 118, 128, 17],
      [118, 128, 122, 162, 14],
      [122, 162, 134, 163, 10],
      [98, 92, 116, 116, 12],
      [116, 116, 128, 124, 11],
    ],
    head: [110, 76],
  },
  // El agarre de pie, con distancia: uno toma el cuello y el otro la manga, y las cabezas no se juntan (antes, frente a
  // frente y a la misma altura, parecía que se besaban).
  bjj: {
    back: [
      [64, 122, 56, 142, 17],
      [56, 142, 44, 162, 14],
    ],
    front: [
      [64, 122, 80, 89, 24],
      [64, 122, 74, 144, 17],
      [74, 144, 62, 164, 14],
      [62, 164, 74, 166, 10],
      [80, 89, 97, 99, 12],
      [97, 99, 112, 86, 11],
    ],
    head: [85, 74],
    belt: [57.3, 110.6, 77.1, 120.2, 5],
    other: {
      segs: [
        [137, 122, 145, 142, 17],
        [145, 142, 157, 162, 14],
        [137, 122, 121, 89, 24],
        [137, 122, 127, 144, 17],
        [127, 144, 139, 164, 14],
        [139, 164, 127, 166, 10],
        [121, 89, 111, 106, 12],
        [111, 106, 98, 102, 11],
      ],
      head: [116, 74],
      belt: [123.9, 120.2, 143.7, 110.6, 5],
    },
  },
};

/** El piso de la escena, en la caja de 200. */
export const FLOOR = 166;
