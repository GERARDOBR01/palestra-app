// Boceto: el monito de Rolar, un solo esqueleto. Uso: node monito.mjs  → monito.html. No lo usa la app (todavía).
// El monito de Rolar: un solo esqueleto. Caja de 200, piso en 166.
import fs from 'node:fs';

// ── Reglas ──────────────────────────────────────────────────────────────────
// Unidad: la cabeza (radio 11.5, alto 23). Alto de pie: 6 cabezas.
const HEAD = 11.5, GAP = 3; // la cabeza va suelta: un corte de 3 sobre el cuello
const L = { torso: 44, upper: 25, fore: 23, thigh: 35, shin: 32, foot: 11 };
// Grosor (radio) al empezar y al acabar cada hueso: se adelgazan hacia la punta.
const W = { upper: [6.8, 5], fore: [5, 3.8], thigh: [9.6, 6.6], shin: [6.6, 4.2], foot: [4.4, 3.6] };
const TORSO = { side: [12.5, 8.8], front: { shoulder: 19, waist: 10.5 } };
const SNAP = 15; // ángulos en pasos de 15°

const rad = (a) => (a * Math.PI) / 180;
const dir = (a) => [Math.sin(rad(a)), Math.cos(rad(a))]; // 0 abajo, 90 derecha, 180 arriba
const add = (p, a, len) => { const [dx, dy] = dir(a); return [p[0] + dx * len, p[1] + dy * len]; };
const snap = (a) => Math.round(a / SNAP) * SNAP;

function build(p) {
  const t = snap(p.torso);
  const top = add(p.pelvis, t, L.torso);
  const sh = add(top, t + 180, 4);
  const head = add(top, snap(p.headA ?? t), GAP + HEAD + 1);
  const front = p.view === 'front';
  const side = (q, d) => add(q, t + 90, d);
  const chain = (root, segs) => { const pts = [root]; let q = root; for (const [a, len] of segs) { q = add(q, snap(a), len); pts.push(q); } return pts; };
  const arm = (s, a) => chain(front ? side(sh, s * 14) : sh, [[a[0], L.upper * (a[2] ?? 1)], [a[1], L.fore * (a[3] ?? 1)]]);
  const leg = (s, l) => chain(front ? side(p.pelvis, s * 7.5) : p.pelvis, [[l[0], L.thigh * (l[3] ?? 1)], [l[1], L.shin * (l[4] ?? 1)], [l[2], L.foot]]);
  return { view: p.view, t, pelvis: p.pelvis, top, sh, head, armB: arm(1, p.armB), armF: arm(-1, p.armF), legB: leg(1, p.legB), legF: leg(-1, p.legF) };
}

// ── Las poses ───────────────────────────────────────────────────────────────
const POSES = {
  stand: { view: 'front', pelvis: [100, 99], torso: 180, armF: [15, 0], armB: [-15, 0], legF: [0, 0, 90], legB: [0, 0, -90] },
  standSide: { view: 'side', pelvis: [100, 99], torso: 180, armF: [0, 15], armB: [0, -15], legF: [0, 0, 90], legB: [0, 0, 90] },
  push: {
    view: 'side', pelvis: [114, 121], torso: -90, headA: -90,
    armF: [180, 180], armB: [180, 180], legF: [60, 0, 90], legB: [45, -15, 90],
    props: { bench: [44, 131, 86, 7], benchLegs: [56, 118], barbellSide: true },
  },
  pull: {
    view: 'front', pelvis: [100, 110], torso: 180,
    armF: [135, 180], armB: [-135, -180], legF: [0, -15, 90, 1, 0.8], legB: [0, 15, -90, 1, 0.8],
    props: { bar: [36, 34, 164] },
  },
  legs: {
    view: 'front', pelvis: [100, 121], torso: 180,
    armF: [30, -165], armB: [-30, 165], legF: [60, -5, 90, 0.85], legB: [-60, 5, -90, 0.85],
    props: { barbell: 75 },
  },
  rest: {
    view: 'side', pelvis: [78, 130], torso: 165, headA: 150,
    armF: [15, 75], armB: [15, 90], legF: [90, 0, 90], legB: [90, -5, 90],
    props: { bench: [42, 137, 58, 7], benchLegs: [50, 92], faint: true },
  },
  bjj: {
    view: 'side', pelvis: [64, 104], torso: 165,
    armF: [120, 90], armB: [75, 105], legF: [20, -5, 90], legB: [-20, -5, 90],
    other: { view: 'side', pelvis: [136, 104], torso: -165, armF: [-75, -105], armB: [-120, -90], legF: [-20, 5, -90], legB: [20, 5, -90] },
    belt: true,
  },
};

// ── Cómo se pinta ───────────────────────────────────────────────────────────
const f = (n) => n.toFixed(1);
const P = (pts) => pts.map((q) => q.map(f).join(',')).join(' ');
function taper(a, b, r1, r2, c, grow = 0) {
  r1 += grow; r2 += grow;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
  const o = (p, r, k) => [p[0] + Math.cos(ang) * r * k, p[1] + Math.sin(ang) * r * k];
  return `<polygon points="${P([o(a, r1, 1), o(b, r2, 1), o(b, r2, -1), o(a, r1, -1)])}" fill="${c}"/><circle cx="${f(a[0])}" cy="${f(a[1])}" r="${r1}" fill="${c}"/><circle cx="${f(b[0])}" cy="${f(b[1])}" r="${r2}" fill="${c}"/>`;
}
const line = (a, b, w, c, op = 1) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-opacity="${op}"/>`;
const limb = (pts, c, grow = 0) => {
  const leg = pts.length === 4;
  const [w1, w2, w3] = leg ? [W.thigh, W.shin, W.foot] : [W.upper, W.fore];
  return taper(pts[0], pts[1], w1[0], w1[1], c, grow) + taper(pts[1], pts[2], w2[0], w2[1], c, grow) + (leg ? taper(pts[2], pts[3], w3[0], w3[1], c, grow) : '');
};
function torso(k, c, grow = 0) {
  if (k.view === 'front') {
    const s = TORSO.front;
    const q = (p, d) => add(p, k.t + 90, d);
    const sh = add(k.sh, k.t, 2);
    return `<polygon points="${P([q(sh, s.shoulder - 4), q(k.pelvis, s.waist - 4), q(k.pelvis, -s.waist + 4), q(sh, -s.shoulder + 4)])}" fill="${c}" stroke="${c}" stroke-width="${8 + grow * 2}" stroke-linejoin="round"/>`;
  }
  return taper(k.pelvis, add(k.sh, k.t, 1), TORSO.side[1], TORSO.side[0], c, grow);
}
const head = (k, c, grow = 0) => `<circle cx="${f(k.head[0])}" cy="${f(k.head[1])}" r="${HEAD + grow}" fill="${c}"/>`;

// Una persona: lo de atrás tenue; donde algo se encima, un corte fino del color `cut`.
function person(pose, c, back, cut) {
  const k = build(pose);
  const cutLimb = (pts) => (cut ? limb(pts, cut, 1.3) : '') + limb(pts, c);
  if (k.view === 'front') return limb(k.legB, c) + limb(k.legF, c) + torso(k, c) + head(k, c) + cutLimb(k.armB) + cutLimb(k.armF);
  return limb(k.legB, back) + limb(k.armB, back) + torso(k, c) + cutLimb(k.legF) + head(k, c) + cutLimb(k.armF);
}
function belt(pose, c) {
  const k = build(pose); const at = add(k.pelvis, k.t, 6);
  return line(add(at, k.t + 90, 10.5), add(at, k.t - 90, 10.5), 4.5, c) + line(add(at, k.t - 90, 3), add(add(at, k.t - 90, 3), k.t - 20, 11), 3.6, c);
}
function props(pose, c) {
  const p = pose.props ?? {}; let s = ''; const op = p.faint ? 0.6 : 1;
  if (p.bench) {
    const [x, y, w, h] = p.bench;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}" fill-opacity="${op}"/>`;
    for (const lx of p.benchLegs) s += `<rect x="${lx - 3}" y="${y + h}" width="6" height="${166 - y - h}" fill="${c}" fill-opacity="${op}"/>`;
  }
  if (p.bar) s += line([p.bar[0], p.bar[1]], [p.bar[2], p.bar[1]], 6, c);
  return s;
}
// La barra: de frente con sus dos discos; en la banca, en perspectiva (el disco lejano y el cercano).
function weights(pose, k, c, far, ring) {
  const p = pose.props ?? {}; let s = '';
  if (p.barbellSide) {
    const h = k.armF[2];
    const nearP = [h[0] + 15, h[1] + 7], farP = [h[0] - 15, h[1] - 7];
    s += `<ellipse cx="${f(farP[0])}" cy="${f(farP[1])}" rx="7" ry="16" fill="${far}"/>`;
    s += line(farP, nearP, 4, c);
    return { before: s, after: `<ellipse cx="${f(nearP[0])}" cy="${f(nearP[1])}" rx="8.5" ry="19" fill="${c}"/><ellipse cx="${f(nearP[0])}" cy="${f(nearP[1])}" rx="4.5" ry="11" fill="none" stroke="${ring}" stroke-opacity="0.75" stroke-width="1.6"/>` };
  }
  if (p.barbell) {
    const y = p.barbell;
    s += line([28, y], [172, y], 5, c);
    for (const x of [34, 156]) s += `<rect x="${x}" y="${y - 20}" width="10" height="40" rx="3" fill="${c}"/><rect x="${x + (x < 100 ? 10 : -6)}" y="${y - 13}" width="6" height="26" rx="2" fill="${c}"/>`;
  }
  return { before: s, after: '' };
}

// ── Escenas ─────────────────────────────────────────────────────────────────
const C = { sky: ['#3B2BD9', '#C43AA8', '#FF8F45'], sun: ['#FFE3A3', '#FF7A59'], stripe: '#C43AA8', night: '#14102B', nightSoft: '#2C2455', cut: '#3D3170', rim: '#FFD2A1', ember: '#FFB36B', white: '#FFFFFF', ink: '#1B1830' };
let uid = 0;
function figure(pose, c, back, cut, far, ring, otherC) {
  const k = build(pose); const w = weights(pose, k, c, far, ring);
  return (pose.other ? person(pose.other, otherC, otherC, null) : '') + props(pose, c) + w.before + person(pose, c, back, cut) + w.after;
}
function sunset(name, size) {
  const id = `u${uid++}`; const pose = POSES[name];
  const belts = pose.belt ? belt(pose, '#1F5FD0') + belt(pose.other, '#E8E6F2') : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200"><defs>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky[0]}"/><stop offset="0.55" stop-color="${C.sky[1]}"/><stop offset="1" stop-color="${C.sky[2]}"/></linearGradient>
<linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sun[0]}"/><stop offset="1" stop-color="${C.sun[1]}"/></linearGradient>
<radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="${C.ember}" stop-opacity=".3"/><stop offset="1" stop-color="${C.ember}" stop-opacity="0"/></radialGradient>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.16 0"/></filter>
<clipPath id="${id}c"><circle cx="100" cy="100" r="92"/></clipPath></defs>
<circle cx="100" cy="100" r="100" fill="url(#${id}h)"/>
<circle cx="100" cy="100" r="92" fill="url(#${id}s)"/><g clip-path="url(#${id}c)">
<circle cx="100" cy="122" r="50" fill="url(#${id}u)"/>
${[130, 138, 145, 151, 156, 160].map((y, k) => `<rect x="40" y="${y}" width="120" height="${2 + k * 0.7}" fill="${C.stripe}" fill-opacity="0.85"/>`).join('')}
<rect width="200" height="200" filter="url(#${id}n)"/>
<rect y="166" width="200" height="40" fill="${C.night}"/>
<g transform="translate(1.6 -1.6)">${figure(pose, C.rim, C.rim, null, C.rim, C.rim, C.rim)}</g>
${figure(pose, C.night, C.nightSoft, C.cut, C.nightSoft, C.ember, C.nightSoft)}
${belts}</g>
<circle cx="100" cy="100" r="92" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"/></svg>`;
}
const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
function emblem(name, size, tone) {
  const id = `u${uid++}`; const pose = POSES[name];
  const soft = mix('#FFFFFF', tone[1], 0.42);
  let g = figure(pose, C.white, soft, tone[1], soft, tone[1], C.ink);
  if (pose.belt) g += belt(pose, '#1F5FD0') + belt(pose.other, '#E8E6F2');
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200"><defs><linearGradient id="${id}" x1="0.35" y1="0" x2="0.65" y2="1"><stop offset="0" stop-color="${tone[0]}"/><stop offset="1" stop-color="${tone[1]}"/></linearGradient>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.1 0"/></filter><clipPath id="${id}c"><circle cx="100" cy="100" r="100"/></clipPath></defs>
<circle cx="100" cy="100" r="100" fill="url(#${id})"/><rect width="200" height="200" filter="url(#${id}n)" clip-path="url(#${id}c)"/>
${size > 60 ? `<circle cx="100" cy="100" r="86" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/><line x1="0" y1="166" x2="200" y2="166" stroke="#fff" stroke-opacity=".3" stroke-width="2" clip-path="url(#${id}c)"/>` : ''}
<g transform="translate(100 ${size > 60 ? 100 : 104}) scale(${size > 60 ? 1 : 1.1}) translate(-100 -100)">${g}</g></svg>`;
}

// El esqueleto: huesos, articulaciones y la medida en cabezas.
function skeleton(name, size) {
  const k = build(POSES[name]); const c = '#6B5CE7';
  const bones = [[k.pelvis, k.sh], ...[k.armF, k.armB, k.legF, k.legB].flatMap((pts) => pts.slice(1).map((q, i) => [pts[i], q]))];
  const ghost = person(POSES[name], '#E4E1F5', '#EEEBFA', null);
  const joints = [k.pelvis, k.sh, ...k.armF, ...k.armB, ...k.legF, ...k.legB];
  const ticks = [0, 1, 2, 3, 4, 5, 6].map((i) => { const y = 166 - i * 23 * (166 - (k.head[1] - HEAD)) / 138 * (138 / 138); return y; });
  const topY = k.head[1] - HEAD, u = (166 - topY) / 6;
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200">${ghost}
${bones.map(([a, b]) => line(a, b, 2, c)).join('')}<circle cx="${f(k.head[0])}" cy="${f(k.head[1])}" r="${HEAD}" fill="none" stroke="${c}" stroke-width="2"/>
${joints.map((q) => `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="2.6" fill="#fff" stroke="${c}" stroke-width="1.6"/>`).join('')}
${[0, 1, 2, 3, 4, 5, 6].map((i) => `<line x1="${name === 'stand' ? 166 : 160}" x2="${name === 'stand' ? 174 : 168}" y1="${f(166 - i * u)}" y2="${f(166 - i * u)}" stroke="#999" stroke-width="1"/>${i ? `<text x="${name === 'stand' ? 178 : 172}" y="${f(166 - i * u + 3)}" font-size="8" fill="#999" font-family="Inter,system-ui">${i}</text>` : ''}`).join('')}
<line x1="${name === 'stand' ? 170 : 164}" x2="${name === 'stand' ? 170 : 164}" y1="${f(topY)}" y2="166" stroke="#bbb" stroke-width="1"/>
<line x1="20" x2="${name === 'stand' ? 160 : 154}" y1="166" y2="166" stroke="#ccc" stroke-width="1"/></svg>`;
}

const order = [['push', 'Empuje'], ['pull', 'Jalón'], ['legs', 'Pierna'], ['rest', 'Descanso'], ['bjj', 'Jiu jitsu']];
const tones = [['#46A5FF', '#0F5BF2'], ['#8290FF', '#4A3DEB'], ['#B583FF', '#7427DE'], ['#79A6FF', '#3150EE'], ['#B583FF', '#7427DE']];
const rules = [
  ['6 cabezas', 'de alto, de pie. La cabeza (radio 11.5) es la unidad.'],
  ['9 huesos', 'tronco, brazo y antebrazo, muslo, pierna y pie. Largos fijos: ninguna pose los estira.'],
  ['15°', 'los ángulos van en pasos de 15°: las poses se ven de la misma familia.'],
  ['Se adelgazan', 'hacia la punta: muslo 19 a 13, brazo 14 a 10. Hombros anchos, cintura angosta.'],
  ['Cabeza suelta', 'un corte de 3 sobre el cuello: en 44 pt se sigue leyendo.'],
  ['Corte', 'fino donde un brazo o pierna pasa sobre el cuerpo, como papel recortado.'],
  ['Lo de atrás', 'más tenue: da fondo sin dibujar sombras.'],
  ['Sin cara ni manos', 'las puntas son redondas. No intenta ser humano.'],
];
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#F2F2F7;font-family:Inter,system-ui,sans-serif;color:#111;width:1180px}
section{padding:26px 34px;border-bottom:1px solid #e2e2e8}h1{margin:0;font-size:32px}h2{margin:0 0 12px;font-size:18px;color:#444}
.sub{color:#666;margin:6px 0 0;font-size:15px}.row{display:flex;gap:14px;align-items:flex-end}.cell{text-align:center;font-size:13px;color:#666}
.top{display:flex;gap:28px;align-items:center}.rules{display:grid;grid-template-columns:1fr 1fr;gap:10px 26px;font-size:14px;color:#444;flex:1}
.rules b{display:block;color:#111;font-size:15px}.dark{background:#000;color:#fff}.dark h2{color:#bbb}.dark .cell{color:#999}
</style>
<section><h1>El monito de Rolar</h1><p class="sub">Un solo esqueleto: el cuerpo atlético con las reglas secas del pictograma.</p></section>
<section><div class="top">${skeleton('stand', 270)}${skeleton('standSide', 270)}<div class="rules">${rules.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div></div></section>
<section><h2>Atardecer</h2><div class="row">${order.map(([p, n]) => `<div class="cell">${sunset(p, 210)}<div>${n}</div></div>`).join('')}</div></section>
<section><h2>Emblema</h2><div class="row">${order.map(([p, n], i) => `<div class="cell">${emblem(p, 210, tones[i])}<div>${n}</div></div>`).join('')}</div></section>
<section><h2>Sellos de la semana, 44 pt, y del mes, 36 pt</h2><div class="row" style="gap:10px;align-items:center">${order.map(([p], i) => emblem(p, 44, tones[i])).join('')}<span style="width:30px"></span>${order.map(([p], i) => emblem(p, 36, tones[i])).join('')}</div></section>
<section class="dark"><h2>En oscuro</h2><div class="row" style="align-items:center">${['legs', 'bjj'].map((p) => sunset(p, 150)).join('')}${['push', 'pull'].map((p, i) => emblem(p, 150, tones[i])).join('')}<span style="width:20px"></span>${order.map(([p], i) => emblem(p, 44, tones[i])).join('')}</div></section>`;
fs.writeFileSync('monito.html', html);
