// El motor del pixel art: cada parte del cuerpo es una forma en la cuadrícula con su material. De ahí salen la luz
// (arriba a la izquierda), la sombra de un tono, el brillo y el contorno de un pixel, por fuera y entre partes que se
// enciman. El resultado es una cuadrícula de letras: cada material tiene tres (base, sombra y brillo) y `o` es el
// contorno. Los colores no van aquí: los pone la app (apps/mobile/src/theme.ts, `spritePalette`).

/** Las letras de cada material: base, sombra y brillo. */
export const MATERIALS = {
  skin: ['a', 'A', 'b'],
  hair: ['h', 'H', 'i'],
  gi: ['g', 'G', 'f'],
  belt: ['e', 'E', 'd'],
  tank: ['t', 'T', 'u'],
  shorts: ['s', 'S', 'r'],
  shoe: ['w', 'W', 'v'],
  band: ['n', 'N', 'm'],
  iron: ['p', 'P', 'q'],
};
export const OUTLINE = 'o';
export const EMPTY = '.';

// ── Formas: cada una dice si el centro de un pixel cae adentro ──────────────
export const ell = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
export const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
/** Un hueso que se adelgaza: de `a` (ancho `w1`) a `b` (ancho `w2`), con puntas redondas. */
export const bone = (a, b, w1, w2 = w1) => (x, y) => {
  const px = x + 0.5, py = y + 0.5, dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy) <= (w1 + (w2 - w1) * t) / 2;
};
export const poly = (pts) => (x, y) => {
  const px = x + 0.5, py = y + 0.5;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
export const and = (a, b) => (x, y) => a(x, y) && b(x, y);
/** La misma forma del otro lado (espejo sobre el centro de una cuadrícula de ancho `w`). */
export const mirror = (w, fn) => (x, y) => fn(w - 1 - x, y);

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Pinta las partes en orden (la última queda al frente) y devuelve las filas de letras.
 * Parte: { mat, test, group?, noLine?, noHi? }. Las partes del mismo `group` no se separan con contorno.
 * `marks`: pixeles puestos a mano al final ([x, y, letra]): ojos, cejas, boca.
 */
export function render(w, h, parts, marks = []) {
  const id = new Int16Array(w * h).fill(-1);
  parts.forEach((p, i) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p.test(x, y)) id[y * w + x] = i;
  });
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : id[y * w + x]);
  const groupOf = (i) => parts[i].group ?? `#${i}`;
  const out = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if (i < 0) {
        row += N4.some(([dx, dy]) => at(x + dx, y + dy) >= 0) ? OUTLINE : EMPTY;
        continue;
      }
      const g = groupOf(i);
      // Una parte de enfrente me toca: la línea va de mi lado, así la de enfrente se ve completa.
      if (N4.some(([dx, dy]) => { const j = at(x + dx, y + dy); return j > i && groupOf(j) !== g && !parts[j].noLine; })) {
        row += OUTLINE;
        continue;
      }
      const [base, shade, hi] = MATERIALS[parts[i].mat];
      const same = (dx, dy) => { const j = at(x + dx, y + dy); return j >= 0 && groupOf(j) === g; };
      if (!same(2, 0) || !same(1, 2)) row += shade;
      else if ((!same(-1, 0) || !same(0, -1)) && !parts[i].noHi) row += hi;
      else row += base;
    }
    out.push(row);
  }
  for (const [x, y, c] of marks) out[y] = out[y].slice(0, x) + c + out[y].slice(x + 1);
  // Si algo toca el borde, el contorno quedaría cortado: es un error del dibujo.
  const edges = { arriba: out[0], abajo: out[h - 1], izquierda: out.map((r) => r[0]).join(''), derecha: out.map((r) => r[w - 1]).join('') };
  const touched = Object.entries(edges).filter(([, line]) => line.replace(/\./g, '')).map(([name]) => name);
  if (touched.length) throw new Error(`El dibujo toca el borde de la cuadrícula (${touched.join(', ')}): agrándala o mueve las partes.`);
  return out;
}
