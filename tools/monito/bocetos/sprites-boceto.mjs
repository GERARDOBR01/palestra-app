// Boceto: sprites de pixel art dibujados en la cuadrícula (kimono en guardia, doble bíceps, con maleta). No los usa la app.
// Sprites de pixel art dibujados en la cuadrícula: partes con material, luz de arriba a la izquierda,
// sombra de un tono, brillo y contorno de un pixel (afuera y entre partes que se enciman).
const MAT = {
  skin: ['#F2A27C', '#C9725A', '#FFC9A8'], hair: ['#2A1E5C', '#1C1240', '#4B3A8C'],
  gi: ['#FFFFFF', '#C8C0EA', '#FFFFFF'], belt: ['#1F5FD0', '#123D8F', '#4F86E8'],
  tank: ['#4B2FD1', '#33208F', '#6E56E8'], shorts: ['#2A1E5C', '#1A1240', '#41327E'],
  shoe: ['#FFFFFF', '#C8C0EA', '#FFFFFF'], bag: ['#FF5A36', '#C23E22', '#FF8A6A'], band: ['#FF5A36', '#C23E22', '#FF8A6A'],
};
const OUT = '#24173F';
const ell = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
const rect = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const seg = (a, b, w) => (x, y) => { const px = x + 0.5, py = y + 0.5, dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy) <= w / 2; };
const taper = (a, b, w1, w2) => (x, y) => { const px = x + 0.5, py = y + 0.5, dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy) <= (w1 + (w2 - w1) * t) / 2; };
const poly = (pts) => (x, y) => { const px = x + 0.5, py = y + 0.5; let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ins = !ins; } return ins; };
const and = (a, b) => (x, y) => a(x, y) && b(x, y);
const mirror = (W, fn) => (x, y) => fn(W - 1 - x, y);

function render(W, H, parts, marks = []) {
  const id = new Int16Array(W * H).fill(-1);
  parts.forEach((p, i) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (p.test(x, y)) id[y * W + x] = i; });
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : id[y * W + x]);
  const col = new Array(W * H).fill(null);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y);
    if (i < 0) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) >= 0)) col[y * W + x] = OUT; continue; }
    const p = parts[i], g = p.group ?? i;
    // contorno entre partes: si una parte de enfrente me toca, yo pongo la línea
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const j = at(x + dx, y + dy); return j > i && (parts[j].group ?? j) !== g && !parts[j].noLine; })) { col[y * W + x] = OUT; continue; }
    const [base, sh, hi] = MAT[p.mat];
    const same = (dx, dy) => { const j = at(x + dx, y + dy); return j >= 0 && (parts[j].group ?? j) === g; };
    let c = base;
    if (!same(2, 0) || !same(1, 2) || (p.shadeLeft && !same(-2, 0))) c = sh;
    else if ((!same(-1, 0) || !same(0, -1)) && !p.noHi) c = hi;
    col[y * W + x] = c;
  }
  for (const [x, y, c] of marks) col[y * W + x] = c;
  return { W, H, col };
}
export function toSvg(spr, x, y, s) {
  let r = '';
  for (let j = 0; j < spr.H; j++) { let i = 0; while (i < spr.W) { const c = spr.col[j * spr.W + i]; if (!c) { i++; continue; } let k = i; while (k + 1 < spr.W && spr.col[j * spr.W + k + 1] === c) k++; r += `<rect x="${i}" y="${j}" width="${k - i + 1}" height="1" fill="${c}"/>`; i = k + 1; } }
  return `<g transform="translate(${x} ${y}) scale(${s})" shape-rendering="crispEdges">${r}</g>`;
}

// ── El de kimono, en guardia ────────────────────────────────────────────────
export function giGuard() {
  const W = 40, H = 58, L = (fn) => fn, R = (fn) => mirror(W, fn);
  const face = [[17, 9, OUT], [17, 10, OUT], [22, 9, OUT], [22, 10, OUT], [16, 8, OUT], [17, 8, OUT], [22, 8, OUT], [23, 8, OUT], [19, 13, '#C9725A'], [20, 13, '#C9725A']];
  const parts = [
    // piernas de atrás hacia adelante: pantalón y pies
    { mat: 'skin', test: L(ell(9.5, 55, 4.5, 2.4)), group: 'fl' }, { mat: 'skin', test: R(ell(9.5, 55, 4.5, 2.4)), group: 'fr' },
    { mat: 'gi', test: L(taper([15, 38], [11, 46], 8.5, 7.5)), group: 'll' }, { mat: 'gi', test: L(taper([11, 46], [10, 53.5], 7.5, 6.5)), group: 'll' },
    { mat: 'gi', test: R(taper([15, 38], [11, 46], 8.5, 7.5)), group: 'lr' }, { mat: 'gi', test: R(taper([11, 46], [10, 53.5], 7.5, 6.5)), group: 'lr' },
    // saco: tronco y falda
    { mat: 'skin', test: rect(18, 13, 21, 18), group: 'neck' },
    { mat: 'gi', test: poly([[10, 18], [30, 18], [28, 31], [29, 40], [11, 40], [12, 31]]), group: 'torso' },
    { mat: 'skin', test: poly([[17.5, 18], [22.5, 18], [20, 25]]), group: 'chest', noLine: true },
    { mat: 'belt', test: rect(11, 31, 28, 33), group: 'belt' }, { mat: 'belt', test: seg([19, 33], [16.5, 39], 2.2), group: 'belt' }, { mat: 'belt', test: seg([21, 33], [23, 39], 2.2), group: 'belt' },
    // brazos en guardia: el codo abajo y afuera, la mano arriba y al centro
    { mat: 'gi', test: L(taper([11, 20], [7, 29], 7.5, 6.5)), group: 'al' }, { mat: 'gi', test: L(taper([7, 29], [12.5, 22], 6.5, 5.5)), group: 'al' },
    { mat: 'gi', test: R(taper([11, 20], [7, 29], 7.5, 6.5)), group: 'ar' }, { mat: 'gi', test: R(taper([7, 29], [12.5, 22], 6.5, 5.5)), group: 'ar' },
    { mat: 'skin', test: L(ell(13.5, 19.5, 3.3, 3.6)), group: 'hl' }, { mat: 'skin', test: R(ell(13.5, 19.5, 3.3, 3.6)), group: 'hr' },
    // cabeza y pelo
    { mat: 'skin', test: ell(20, 9.5, 5.8, 6.4), group: 'head' },
    { mat: 'hair', test: and(ell(20, 7.2, 6.6, 5.4), (x, y) => y <= 6 || x <= 14 || x >= 25 || (y <= 7 && (x === 15 || x === 24))), group: 'head', noHi: false },
  ];
  // la solapa: línea de sombra en V
  const lapel = []; for (let y = 18; y <= 30; y++) { lapel.push([Math.round(17 + (y - 18) * 0.25), y, '#C8C0EA']); lapel.push([Math.round(22 - (y - 18) * 0.25), y, '#C8C0EA']); }
  return render(W, H, parts, [...lapel.filter(([x, y]) => y > 24), ...face]);
}

// ── El listo para el gym: doble bíceps ──────────────────────────────────────
export function gymFlex() {
  const W = 48, H = 58, R = (fn) => mirror(W, fn);
  const cx = 24;
  const face = [[21, 9, OUT], [21, 10, OUT], [26, 9, OUT], [26, 10, OUT], [20, 8, OUT], [21, 8, OUT], [26, 8, OUT], [27, 8, OUT], [23, 13, '#C9725A'], [24, 13, '#C9725A'], [25, 13, '#C9725A']];
  const parts = [
    { mat: 'shoe', test: ell(16.5, 55, 4.8, 2.6), group: 'fl' }, { mat: 'shoe', test: R(ell(16.5, 55, 4.8, 2.6)), group: 'fr' },
    { mat: 'skin', test: taper([19, 41], [17, 53], 7.5, 5.5), group: 'll' }, { mat: 'skin', test: R(taper([19, 41], [17, 53], 7.5, 5.5)), group: 'lr' },
    { mat: 'shorts', test: poly([[14, 33], [34, 33], [35, 44], [25, 44], [24, 41], [23, 44], [13, 44]]), group: 'shorts' },
    { mat: 'skin', test: rect(21, 13, 26, 18), group: 'neck' },
    { mat: 'skin', test: poly([[12, 18], [36, 18], [31, 34], [17, 34]]), group: 'torso' },
    { mat: 'tank', test: poly([[17, 18], [21, 18], [24, 22], [27, 18], [31, 18], [30, 34], [18, 34]]), group: 'tank', noLine: true },
    { mat: 'band', test: rect(16, 32, 32, 34), group: 'band' },
    // brazos: hombro, codo afuera a la altura del hombro, puño arriba
    { mat: 'skin', test: taper([13, 20], [4.5, 21], 9, 7), group: 'al' }, { mat: 'skin', test: taper([4.5, 21], [6.5, 9], 7.5, 6.5), group: 'al' }, { mat: 'skin', test: ell(7.5, 8.5, 4.2, 4.2), group: 'al' },
    { mat: 'skin', test: R(taper([13, 20], [4.5, 21], 9, 7)), group: 'ar' }, { mat: 'skin', test: R(taper([4.5, 21], [6.5, 9], 7.5, 6.5)), group: 'ar' }, { mat: 'skin', test: R(ell(7.5, 8.5, 4.2, 4.2)), group: 'ar' },
    { mat: 'skin', test: ell(cx, 9.5, 5.8, 6.4), group: 'head' },
    { mat: 'hair', test: and(ell(cx, 6.8, 6.4, 4.6), (x, y) => y <= 5), group: 'head' },
    { mat: 'band', test: and(ell(cx, 9.5, 6.4, 7), (x, y) => y === 6 || y === 7), group: 'head' },
  ];
  // bíceps: un brillo; abdomen: unas líneas de sombra
  const abs = [[22, 26, '#C9725A'], [25, 26, '#C9725A'], [22, 29, '#C9725A'], [25, 29, '#C9725A']];
  return render(W, H, parts, [...face]);
}

// ── El listo para el gym, con su maleta ─────────────────────────────────────
export function gymBag() {
  const W = 40, H = 58, R = (fn) => mirror(W, fn);
  const face = [[17, 9, OUT], [17, 10, OUT], [22, 9, OUT], [22, 10, OUT], [16, 8, OUT], [17, 8, OUT], [22, 8, OUT], [23, 8, OUT], [19, 13, '#C9725A'], [20, 13, '#C9725A']];
  const parts = [
    { mat: 'shoe', test: ell(14.5, 55, 4.6, 2.6), group: 'fl' }, { mat: 'shoe', test: R(ell(14.5, 55, 4.6, 2.6)), group: 'fr' },
    { mat: 'skin', test: taper([16.5, 41], [15, 53], 7, 5.2), group: 'll' }, { mat: 'skin', test: R(taper([16.5, 41], [15, 53], 7, 5.2)), group: 'lr' },
    { mat: 'shorts', test: poly([[12, 32], [28, 32], [29, 44], [21, 44], [20, 41], [19, 44], [11, 44]]), group: 'shorts' },
    { mat: 'skin', test: rect(18, 13, 21, 18), group: 'neck' },
    { mat: 'skin', test: poly([[9, 18], [31, 18], [27, 33], [13, 33]]), group: 'torso' },
    { mat: 'tank', test: poly([[14, 18], [17, 18], [20, 22], [23, 18], [26, 18], [26, 33], [14, 33]]), group: 'tank', noLine: true },
    { mat: 'skin', test: taper([10, 20], [8, 30], 8, 6.5), group: 'al' }, { mat: 'skin', test: taper([8, 30], [9, 38], 6.5, 5.5), group: 'al' }, { mat: 'skin', test: ell(9.5, 39.5, 3.3, 3.3), group: 'al' },
    { mat: 'skin', test: R(taper([10, 20], [8, 30], 8, 6.5)), group: 'ar' }, { mat: 'skin', test: R(taper([8, 30], [9, 38], 6.5, 5.5)), group: 'ar' },
    { mat: 'hair', test: (x, y) => { const d = Math.hypot(x + 0.5 - 30.5, y + 0.5 - 42.5); return d <= 4.2 && d >= 2.6 && y <= 42; }, group: 'handle' },
    { mat: 'bag', test: poly([[23.5, 42], [37.5, 42], [38.5, 52], [22.5, 52]]), group: 'bag' },
    { mat: 'skin', test: R(ell(9.5, 40.5, 3.3, 3.3)), group: 'ar' },
    { mat: 'skin', test: ell(20, 9.5, 5.8, 6.4), group: 'head' },
    { mat: 'hair', test: and(ell(20, 6.8, 6.4, 4.6), (x, y) => y <= 5 || ((x <= 14 || x >= 25) && y <= 8)), group: 'head' },
  ];
  return render(W, H, parts, face);
}

if ((process.argv[1] ?? '').endsWith('sprites.mjs')) {
  const fs = await import('node:fs');
  const show = (spr, s) => `<svg width="${spr.W * s}" height="${spr.H * s}" viewBox="0 0 ${spr.W * s} ${spr.H * s}">${toSvg(spr, 0, 0, s)}</svg>`;
  const all = [giGuard(), gymFlex(), gymBag()];
  fs.writeFileSync('sprites.html', `<!doctype html><body style="margin:0;padding:24px;background:#F2EADB;display:flex;gap:40px;align-items:flex-end">${all.map((s) => show(s, 8)).join('')}${all.map((s) => show(s, 2)).join('')}</body>`);
}
