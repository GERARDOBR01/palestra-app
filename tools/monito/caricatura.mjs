// Boceto: tres sabores de caricatura (chibi, manguera, deportiva). Uso: node caricatura.mjs  → cartoon.html. No lo usa la app.
// Tres sabores de caricatura. Caja de 200, piso en 166.
import fs from 'node:fs';
const INK = '#1B1830', OL = 2.6;
const COL = { skin: '#E8AE82', skin2: '#B9784F', hair: '#2A2133', tee: '#2E2A52', shorts: '#5B4BC4', shoe: '#F7F5FF', gi: '#F8F7FC', gi2: '#2F3E95', belt: '#1F5FD0', belt2: '#6F4426', bar: '#2A2540', plate: '#2A2540' };
const f = (n) => n.toFixed(1);
let uid = 0;

function smoothClosed(pts) {
  const n = pts.length; let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`; }
  return d + 'Z';
}
function smoothOpen(pts) {
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`; }
  return d;
}
const shape = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${OL}" stroke-linejoin="round"/>`;
const circle = (c, r, fill) => `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${OL}"/>`;
const ellipse = (c, rx, ry, rot, fill) => `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${f(c[0])} ${f(c[1])})" fill="${fill}" stroke="${INK}" stroke-width="${OL}"/>`;
// Un fideo: brazo o pierna. segs: [[puntos], ancho, color] — primero todos los contornos, luego los rellenos, así no se ven costuras.
function noodle(segs) {
  const out = segs.map(([p, w]) => `<path d="${smoothOpen(p)}" fill="none" stroke="${INK}" stroke-width="${w + OL * 2}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  return out + segs.map(([p, w, c]) => `<path d="${smoothOpen(p)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
}
// Tronco: un frijol entre la cadera y los hombros.
function torso(bot, top, wb, wt, fill) {
  const dx = top[0] - bot[0], dy = top[1] - bot[1], m = Math.hypot(dx, dy); const u = [dx / m, dy / m], n = [-u[1], u[0]];
  const P = (base, s, t) => [base[0] + n[0] * s + u[0] * t, base[1] + n[1] * s + u[1] * t];
  return shape(smoothClosed([P(bot, -wb, 0), P(bot, 0, -wb * 0.35), P(bot, wb, 0), P([(bot[0] + top[0]) / 2, (bot[1] + top[1]) / 2], (wb + wt) / 2 * 0.98, 0), P(top, wt, 0), P(top, wt * 0.55, wt * 0.32), P(top, -wt * 0.55, wt * 0.32), P(top, -wt, 0), P([(bot[0] + top[0]) / 2, (bot[1] + top[1]) / 2], -(wb + wt) / 2 * 0.98, 0)]), fill);
}
// La cabeza con pelo, oreja y cara. s: 0 de frente, 1/-1 de lado. expr: 'esfuerzo' | 'firme'
function head(c, r, s, expr, opts = {}) {
  const id = `h${uid++}`; const [x, y] = c; let g = '';
  const jaw = opts.jaw; // quijada cuadrada
  const d = jaw ? smoothClosed([[x - r, y - r * 0.2], [x - r * 0.75, y - r * 0.9], [x, y - r * 1.05], [x + r * 0.75, y - r * 0.9], [x + r, y - r * 0.2], [x + r * 1.02, y + r * 0.55], [x + r * 0.7, y + r * 1.05], [x - r * 0.7, y + r * 1.05], [x - r * 1.02, y + r * 0.55]].map(([px, py]) => [x + (px - x) + s * (py > y ? r * 0.12 : 0), py]))
    : `M${f(x - r)},${f(y)}a${r},${r} 0 1,0 ${f(2 * r)},0a${r},${r} 0 1,0 ${f(-2 * r)},0Z`;
  g += `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${COL.skin}"/>`;
  // pelo: un casco arriba, un poco hacia atrás
  g += `<g clip-path="url(#${id})"><ellipse cx="${f(x - s * r * 0.25)}" cy="${f(y - r * 0.95)}" rx="${r * 1.15}" ry="${r * 0.72}" fill="${COL.hair}"/></g>`;
  g += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${OL}"/>`;
  if (s) { const ex = x - s * r * 0.5, ey = y + r * 0.12; g += circle([ex, ey], r * 0.17, COL.skin) + `<path d="${smoothOpen([[ex - s * r * 0.04, ey - r * 0.07], [ex + s * r * 0.05, ey], [ex - s * r * 0.03, ey + r * 0.07]])}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`; }
  const eye = (ex, ey) => `<ellipse cx="${f(ex)}" cy="${f(ey)}" rx="${f(r * 0.085)}" ry="${f(r * 0.13)}" fill="${INK}"/>`;
  const brow = (a, b) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${INK}" stroke-width="${f(r * 0.1)}" stroke-linecap="round"/>`;
  if (!s) {
    for (const k of [-1, 1]) g += eye(x + k * r * 0.33, y + r * 0.08) + brow([x + k * r * 0.52, y - r * 0.16], [x + k * r * 0.16, y - r * 0.06]);
    g += expr === 'esfuerzo'
      ? `<rect x="${f(x - r * 0.22)}" y="${f(y + r * 0.38)}" width="${f(r * 0.44)}" height="${f(r * 0.17)}" rx="${f(r * 0.06)}" fill="#fff" stroke="${INK}" stroke-width="1.4"/><line x1="${f(x - r * 0.2)}" x2="${f(x + r * 0.2)}" y1="${f(y + r * 0.465)}" y2="${f(y + r * 0.465)}" stroke="${INK}" stroke-width="1"/>`
      : `<path d="${smoothOpen([[x - r * 0.14, y + r * 0.46], [x, y + r * 0.5], [x + r * 0.14, y + r * 0.45]])}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
  } else {
    g += eye(x + s * r * 0.45, y + r * 0.06) + brow([x + s * r * 0.26, y - r * 0.2], [x + s * r * 0.62, y - r * 0.08]);
    g += expr === 'esfuerzo'
      ? `<path d="${smoothOpen([[x + s * r * 0.48, y + r * 0.5], [x + s * r * 0.64, y + r * 0.46], [x + s * r * 0.8, y + r * 0.47]])}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`
      : `<path d="${smoothOpen([[x + s * r * 0.55, y + r * 0.48], [x + s * r * 0.72, y + r * 0.5]])}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  return g;
}
const shoe = (c, s, w, h) => ellipse([c[0] + s * w * 0.25, c[1]], w, h, 0, COL.shoe) + `<line x1="${f(c[0] - w * 0.65 + s * w * 0.25)}" x2="${f(c[0] + w * 0.9 + s * w * 0.25)}" y1="${f(c[1] + h * 0.55)}" y2="${f(c[1] + h * 0.55)}" stroke="${INK}" stroke-width="1.4"/>`;
const glove = (c, r) => circle(c, r, '#FFFFFF');
const fist = (c, r) => circle(c, r, COL.skin);
const belt = (a, b, c, tail) => noodle([[[a, b], 4.2, c]]) + (tail ? noodle([[tail, 3.4, c]]) : '');

function barbell(y, x0, x1, ph, pw) {
  return `<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="${INK}" stroke-width="${4 + OL * 2}" stroke-linecap="round"/><line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" stroke="#8E89A8" stroke-width="4" stroke-linecap="round"/>`
    + [x0 + 6, x1 - 6 - pw].map((x) => `<rect x="${x}" y="${y - ph / 2}" width="${pw}" height="${ph}" rx="3" fill="${COL.plate}" stroke="${INK}" stroke-width="${OL}"/>`).join('');
}

// ── Las figuras ─────────────────────────────────────────────────────────────
const STYLES = {
  chibi: { name: 'A · Chibi', note: 'Cabeza grande, cuerpo de frijol, brazos y piernas cortos y redondos. Tierno pero serio: cejas de concentración.' },
  manguera: { name: 'B · Manguera', note: 'Brazos y piernas de fideo que se doblan en curva, guantes blancos y zapatos grandes. Caricatura clásica.' },
  deportiva: { name: 'C · Caricatura deportiva', note: 'Torso enorme, cintura chica, piernas flacas, quijada cuadrada. Exagera al que entrena.' },
};

function squat(st) {
  if (st === 'chibi') return barbell(103, 24, 176, 44, 11)
    + noodle([[[[88, 140], [68, 146], [70, 160]], 14, COL.skin]]) + noodle([[[[112, 140], [132, 146], [130, 160]], 14, COL.skin]])
    + shoe([66, 162], -1, 10, 5.5) + shoe([134, 162], 1, 10, 5.5)
    + torso([100, 140], [100, 106], 21, 22, COL.tee) + shape(smoothClosed([[78, 132], [100, 129], [122, 132], [125, 146], [104, 147], [100, 142], [96, 147], [75, 146]]), COL.shorts)
    + noodle([[[[80, 110], [66, 124], [72, 104]], 11, COL.skin]]) + noodle([[[[120, 110], [134, 124], [128, 104]], 11, COL.skin]])
    + fist([72, 103], 6.5) + fist([128, 103], 6.5) + head([100, 76], 27, 0, 'esfuerzo');
  if (st === 'manguera') return barbell(88, 22, 178, 42, 10)
    + noodle([[[[92, 134], [58, 132], [66, 160]], 7, COL.skin]]) + noodle([[[[108, 134], [142, 132], [134, 160]], 7, COL.skin]])
    + shoe([62, 162], -1, 13, 6) + shoe([138, 162], 1, 13, 6)
    + torso([100, 138], [100, 94], 19, 16, COL.tee) + shape(smoothClosed([[81, 126], [100, 123], [119, 126], [121, 140], [100, 143], [79, 140]]), COL.shorts)
    + noodle([[[[86, 98], [52, 112], [64, 88]], 7, COL.skin]]) + noodle([[[[114, 98], [148, 112], [136, 88]], 7, COL.skin]])
    + glove([64, 88], 8) + glove([136, 88], 8) + head([100, 64], 22, 0, 'esfuerzo');
  return barbell(84, 22, 178, 42, 10)
    + noodle([[[[92, 134], [66, 142]], 13, COL.skin], [[[66, 142], [70, 160]], 7, COL.skin]]) + noodle([[[[108, 134], [134, 142]], 13, COL.skin], [[[134, 142], [130, 160]], 7, COL.skin]])
    + shoe([68, 162], -1, 9, 5) + shoe([132, 162], 1, 9, 5)
    + shape(smoothClosed([[84, 136], [100, 138], [116, 136], [124, 116], [140, 90], [128, 80], [100, 84], [72, 80], [60, 90], [76, 116]]), COL.tee)
    + shape(smoothClosed([[84, 128], [100, 126], [116, 128], [118, 140], [100, 142], [82, 140]]), COL.shorts)
    + noodle([[[[66, 90], [52, 112]], 19, COL.skin], [[[52, 112], [62, 86]], 14, COL.skin]]) + noodle([[[[134, 90], [148, 112]], 19, COL.skin], [[[148, 112], [138, 86]], 14, COL.skin]])
    + fist([62, 85], 7.5) + fist([138, 85], 7.5) + head([100, 66], 14, 0, 'esfuerzo', { jaw: true });
}

function bjj(st) {
  // A a la izquierda (cinta azul, gi blanco), B a la derecha (gi azul, cinta café).
  const fig = (s, x0, gi, bc, sty) => {
    const X = (x) => 100 + s * (x - 100) * -1 + (x0 - 100) * 0; // espejo
    const m = (p) => [s > 0 ? p[0] : 200 - p[0], p[1]];
    if (sty === 'chibi') return {
      back: noodle([[[m([60, 112]), m([84, 124]), m([106, 116])], 10, gi]]) + fist(m([108, 115]), 5.5) + noodle([[[m([62, 142]), m([52, 152]), m([48, 160])], 12, gi]]) + circle(m([46, 163]), 5, COL.skin),
      body: torso(m([64, 146]), m([72, 108]), 19, 18, gi) + `<path d="${smoothOpen([m([64, 108]), m([70, 124]), m([82, 136])])}" fill="none" stroke="${INK}" stroke-width="1.6"/>`
        + belt(m([48, 138]), m([84, 140]), bc, [m([80, 140]), m([86, 150])]),
      front: noodle([[[m([74, 146]), m([86, 152]), m([88, 160])], 12, gi]]) + circle(m([90, 163]), 5, COL.skin) + head(m([76, 82]), 25, s, 'firme')
        + noodle([[[m([80, 114]), m([100, 124]), m([116, 108])], 10, gi]]) + fist(m([118, 106]), 5.5),
    };
    if (sty === 'manguera') return {
      back: noodle([[[m([66, 104]), m([96, 124]), m([112, 112])], 6.5, gi]]) + glove(m([113, 111]), 6.5) + noodle([[[m([64, 134]), m([44, 146]), m([46, 160])], 7, gi]]) + shoe(m([44, 162]), s, 10, 5),
      body: torso(m([66, 138]), m([74, 98]), 16, 14, gi) + `<path d="${smoothOpen([m([68, 100]), m([72, 116]), m([82, 128])])}" fill="none" stroke="${INK}" stroke-width="1.6"/>` + belt(m([52, 130]), m([82, 132]), bc, [m([78, 132]), m([84, 142])]),
      front: noodle([[[m([72, 136]), m([94, 146]), m([88, 160])], 7, gi]]) + shoe(m([90, 162]), s, 10, 5) + head(m([80, 72]), 21, s, 'firme')
        + noodle([[[m([80, 104]), m([100, 120]), m([118, 100])], 6.5, gi]]) + glove(m([119, 99]), 6.5),
    };
    return {
      back: noodle([[[m([62, 98]), m([88, 118])], 15, gi], [[m([88, 118]), m([110, 108])], 11, gi]]) + fist(m([112, 107]), 6.5) + noodle([[[m([64, 136]), m([54, 148])], 11, gi], [[m([54, 148]), m([50, 160])], 7, gi]]) + shoe(m([48, 162]), s, 8, 4.5),
      body: shape(smoothClosed([m([62, 140]), m([76, 140]), m([84, 120]), m([96, 98]), m([84, 86]), m([66, 86]), m([50, 92]), m([54, 112])]), gi) + `<path d="${smoothOpen([m([72, 88]), m([74, 106]), m([80, 124])])}" fill="none" stroke="${INK}" stroke-width="1.6"/>` + belt(m([56, 132]), m([82, 132]), bc, [m([78, 132]), m([84, 142])]),
      front: noodle([[[m([74, 138]), m([84, 150])], 11, gi], [[m([84, 150]), m([86, 160])], 7, gi]]) + shoe(m([88, 162]), s, 8, 4.5) + head(m([82, 72]), 13.5, s, 'firme', { jaw: true })
        + noodle([[[m([86, 96]), m([104, 112])], 16, gi], [[m([104, 112]), m([120, 98])], 12, gi]]) + fist(m([121, 97]), 6.5),
    };
  };
  const a = fig(1, 70, COL.gi, COL.belt, st), b = fig(-1, 130, COL.gi2, COL.belt2, st);
  return b.back + a.back + b.body + a.body + b.front + a.front;
}

function disc(inner, size, kind, tone) {
  const id = `d${uid++}`;
  const bg = kind === 'sunset'
    ? `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B2BD9"/><stop offset="0.55" stop-color="#C43AA8"/><stop offset="1" stop-color="#FF8F45"/></linearGradient><linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A3"/><stop offset="1" stop-color="#FF7A59"/></linearGradient><clipPath id="${id}c"><circle cx="100" cy="100" r="94"/></clipPath>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.14 0"/></filter></defs>
<circle cx="100" cy="100" r="94" fill="url(#${id}s)"/><g clip-path="url(#${id}c)"><circle cx="100" cy="118" r="54" fill="url(#${id}u)"/><rect width="200" height="200" filter="url(#${id}n)"/><rect y="166" width="200" height="40" fill="#14102B"/><ellipse cx="100" cy="166" rx="70" ry="5" fill="#000" fill-opacity=".25"/>`
    : `<defs><linearGradient id="${id}s" x1="0.35" y1="0" x2="0.65" y2="1"><stop offset="0" stop-color="${tone[0]}"/><stop offset="1" stop-color="${tone[1]}"/></linearGradient><clipPath id="${id}c"><circle cx="100" cy="100" r="100"/></clipPath></defs><circle cx="100" cy="100" r="100" fill="url(#${id}s)"/><g clip-path="url(#${id}c)"><ellipse cx="100" cy="166" rx="66" ry="5" fill="#000" fill-opacity=".18"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200">${bg}${inner}</g></svg>`;
}

const tones = { push: ['#46A5FF', '#0F5BF2'], bjj: ['#B583FF', '#7427DE'], legs: ['#8290FF', '#4A3DEB'] };
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#F2F2F7;font-family:Inter,system-ui,sans-serif;width:1180px}
section{padding:24px 32px;border-bottom:1px solid #e2e2e8}h2{margin:0;font-size:24px}p{margin:4px 0 12px;color:#555;font-size:15px}.row{display:flex;gap:16px;align-items:center}</style>
${Object.entries(STYLES).map(([k, st]) => `<section><h2>${st.name}</h2><p>${st.note}</p><div class="row">
${disc(squat(k), 250, 'sunset')}${disc(bjj(k), 250, 'sunset')}${disc(squat(k), 180, 'tone', tones.legs)}${disc(bjj(k), 180, 'tone', tones.bjj)}
<div style="display:flex;flex-direction:column;gap:10px;align-items:center;font-size:12px;color:#888">${disc(squat(k), 44, 'tone', tones.legs)}${disc(bjj(k), 44, 'tone', tones.bjj)}44 pt</div></div></section>`).join('')}`;
fs.writeFileSync('cartoon.html', html);
