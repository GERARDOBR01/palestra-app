// Boceto: tres direcciones del monito (redondo, olímpico, atlético) sobre un mismo esqueleto de largos fijos.
// Uso: node direcciones.mjs  → direcciones.html (ábrelo o captúralo con Playwright). No lo usa la app.
// Tres direcciones del monito sobre un mismo esqueleto. Caja de 200, piso en 166.
import fs from 'node:fs';

// ── El esqueleto: largos fijos ─────────────────────────────────────────────
const L = { torso: 44, upper: 25, fore: 23, thigh: 34, shin: 32, foot: 11 };
const dir = (a) => [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)]; // 0 abajo, 90 derecha, 180 arriba
const add = (p, a, len) => { const [dx, dy] = dir(a); return [p[0] + dx * len, p[1] + dy * len]; };

// Una pose: pelvis, ángulo del tronco y de cada hueso. view 'side' o 'front'. fs: escorzo (hueso que apunta a ti).
function build(p, snap = 0) {
  const s = (a) => (snap ? Math.round(a / snap) * snap : a);
  const t = s(p.torso);
  const neck = add(p.pelvis, t, L.torso);
  const head = add(neck, s(p.headA ?? t), 14);
  const sh = add(neck, t + 180, 5);
  const perp = (q, d) => add(q, t + 90, d);
  const front = p.view === 'front';
  const chain = (root, segs) => {
    const pts = [root]; let q = root;
    for (const [a, len] of segs) { q = add(q, s(a), len); pts.push(q); }
    return pts;
  };
  const arm = (side, a) => chain(front ? perp(sh, side * 15) : sh, [[a[0], L.upper * (a[2] ?? 1)], [a[1], L.fore * (a[3] ?? 1)]]);
  const leg = (side, l) => chain(front ? perp(p.pelvis, side * 8) : p.pelvis, [[l[0], L.thigh * (l[3] ?? 1)], [l[1], L.shin * (l[4] ?? 1)], [l[2], L.foot]]);
  return {
    view: p.view, t, pelvis: p.pelvis, neck, sh, head,
    arms: { back: arm(1, p.armB), front: arm(-1, p.armF) },
    legs: { back: leg(1, p.legB), front: leg(-1, p.legF) },
  };
}

// ── Las poses (los mismos números para las tres direcciones) ───────────────
const POSES = {
  push: {
    view: 'side', pelvis: [112, 122], torso: -90, headA: -90,
    armF: [180, 180], armB: [180, 180],
    legF: [62, -8, 90], legB: [52, -14, 90],
    props: { bench: [44, 131, 84, 8], benchLegs: [56, 116], plateSide: true },
  },
  pull: {
    view: 'front', pelvis: [100, 110], torso: 180,
    armF: [140, 185], armB: [-140, -185],
    legF: [2, -14, 90, 1, 0.8], legB: [-2, 14, -90, 1, 0.8],
    props: { bar: [36, 32, 164] },
  },
  legs: {
    view: 'front', pelvis: [100, 120], torso: 180,
    armF: [34, -170], armB: [-34, 170],
    legF: [62, -4, 90, 0.85], legB: [-62, 4, -90, 0.85],
    props: { barbell: 74 },
  },
  rest: {
    view: 'side', pelvis: [78, 131], torso: 162, headA: 156,
    armF: [12, 78], armB: [18, 84],
    legF: [90, 2, 90], legB: [84, -4, 90],
    props: { bench: [42, 138, 58, 8], benchLegs: [50, 92], faint: true },
  },
  bjj: {
    view: 'side', pelvis: [64, 104], torso: 162,
    armF: [118, 96], armB: [72, 98],
    legF: [22, -4, 90], legB: [-18, -6, 90],
    other: {
      view: 'side', pelvis: [136, 104], torso: -162,
      armF: [-76, -100], armB: [-116, -92],
      legF: [-22, 4, -90], legB: [18, 6, -90],
    },
    belt: true,
  },
};

// ── Cómo se pinta un hueso ──────────────────────────────────────────────────
const f = (n) => n.toFixed(1);
const line = (a, b, w, c, op = 1) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-opacity="${op}"/>`;
function taper(a, b, r1, r2, c) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
  const o = (p, r, k) => [p[0] + Math.cos(ang) * r * k, p[1] + Math.sin(ang) * r * k];
  const pts = [o(a, r1, 1), o(b, r2, 1), o(b, r2, -1), o(a, r1, -1)].map((p) => p.map(f).join(',')).join(' ');
  return `<polygon points="${pts}" fill="${c}"/><circle cx="${f(a[0])}" cy="${f(a[1])}" r="${r1}" fill="${c}"/><circle cx="${f(b[0])}" cy="${f(b[1])}" r="${r2}" fill="${c}"/>`;
}

// Cada dirección: cómo pinta tronco, cabeza y extremidades.
const STYLES = {
  redondo: {
    name: 'A · Redondo',
    note: 'Pocas formas, gruesas y redondeadas, como Duolingo. Cabeza grande pegada al tronco. Amable, se lee en cualquier tamaño.',
    snap: 0,
    body(k, c) {
      const top = add(k.neck, k.t + 180, 2);
      const torso = k.view === 'front' ? line(k.pelvis, add(k.neck, k.t + 180, 4), 34, c) : line(k.pelvis, top, 28, c);
      return { torso, head: `<circle cx="${f(k.head[0])}" cy="${f(add(k.head, k.t, 0)[1])}" r="14" fill="${c}"/>`,
        limb: (pts) => line(pts[0], pts[1], 15, c) + line(pts[1], pts[2], 14, c) + (pts[3] ? line(pts[2], pts[3], 11, c) : '') };
    },
    headPull: 2,
  },
  olimpico: {
    name: 'B · Olímpico',
    note: 'Como los pictogramas de Múnich 72: barras del mismo grueso, ángulos en pasos fijos de 15° y la cabeza suelta. Seco y exacto.',
    snap: 15,
    body(k, c) {
      const torso = k.view === 'front' ? line(k.pelvis, k.sh, 22, c) : line(k.pelvis, k.sh, 16, c);
      const h = add(k.head, k.t, -3);
      return { torso, head: `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="10.5" fill="${c}"/>`,
        limb: (pts) => line(pts[0], pts[1], 9, c) + line(pts[1], pts[2], 9, c) + (pts[3] ? line(pts[2], pts[3], 8, c) : '') };
    },
  },
  atletico: {
    name: 'C · Atlético',
    note: 'Recortes con volumen: hombros anchos, cintura, músculos que se adelgazan hacia la punta. Más de peleador.',
    snap: 0,
    body(k, c) {
      let torso;
      if (k.view === 'front') {
        const ang = k.t + 90;
        const p = (q, d) => add(q, ang, d);
        const s1 = p(k.sh, 19), s2 = p(k.sh, -19), w1 = p(k.pelvis, 10), w2 = p(k.pelvis, -10);
        torso = `<polygon points="${[s1, w1, w2, s2].map((q) => q.map(f).join(',')).join(' ')}" fill="${c}" stroke="${c}" stroke-width="8" stroke-linejoin="round"/>`;
      } else torso = taper(k.pelvis, add(k.sh, k.t, 2), 8.5, 12.5, c);
      const neck = line(k.sh, add(k.neck, k.t, 4), 8, c);
      return { torso: torso + neck, head: `<circle cx="${f(k.head[0])}" cy="${f(k.head[1])}" r="11" fill="${c}"/>`,
        limb: (pts) => (pts[3]
          ? taper(pts[0], pts[1], 9.5, 6.5, c) + taper(pts[1], pts[2], 6.5, 4, c) + taper(pts[2], pts[3], 4.5, 3.5, c)
          : taper(pts[0], pts[1], 6.5, 4.5, c) + taper(pts[1], pts[2], 4.5, 3.5, c)) };
    },
  },
};

// Una persona entera, de atrás hacia adelante.
function person(pose, style, cFront, cBack) {
  const k = build(pose, style.snap);
  const B = style.body(k, cFront), Bb = style.body(k, cBack);
  if (k.view === 'front')
    return B.limb(k.legs.back) + B.limb(k.legs.front) + B.torso + B.head + B.limb(k.arms.back) + B.limb(k.arms.front);
  return Bb.limb(k.legs.back) + Bb.limb(k.arms.back) + B.torso + B.limb(k.legs.front) + B.head + B.limb(k.arms.front);
}
function belt(pose, style, c) {
  const k = build(pose, style.snap);
  const at = add(k.pelvis, k.t, 7);
  const w = style === STYLES.atletico ? 11 : style === STYLES.olimpico ? 10 : 16;
  return line(add(at, k.t + 90, w), add(at, k.t - 90, w), 5, c, 0.95) + line(at, add(at, k.t - 30, 12), 4, c, 0.95);
}

// Banca, barra, disco.
function props(pose, style, c, plateC, plateRing) {
  const p = pose.props ?? {};
  let s = '';
  const op = p.faint ? 0.65 : 1;
  if (p.bench) {
    const [x, y, w, h] = p.bench;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}" fill-opacity="${op}"/>`;
    for (const lx of p.benchLegs) s += `<rect x="${lx - 3}" y="${y + h}" width="6" height="${166 - y - h}" fill="${c}" fill-opacity="${op}"/>`;
  }
  if (p.bar) s += line([p.bar[0], p.bar[1]], [p.bar[2], p.bar[1]], 6, c);
  return s;
}
function weights(pose, style, k, c, ring) {
  const p = pose.props ?? {};
  let s = '';
  if (p.plateSide) {
    const h = k.arms.front[2];
    s += `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="21" fill="${c}"/><circle cx="${f(h[0])}" cy="${f(h[1])}" r="14" fill="none" stroke="${ring}" stroke-opacity="0.7" stroke-width="2"/><circle cx="${f(h[0])}" cy="${f(h[1])}" r="3.5" fill="${ring}"/>`;
  }
  if (p.barbell) {
    const y = p.barbell;
    s += line([30, y], [170, y], 5, c);
    for (const x of [36, 154]) s += `<rect x="${x}" y="${y - 19}" width="10" height="38" rx="3" fill="${c}"/><rect x="${x + (x < 100 ? 10 : -6)}" y="${y - 13}" width="6" height="26" rx="2" fill="${c}"/>`;
    s += `<rect x="${x0 = 0}" y="0" width="0" height="0"/>`;
  }
  return s;
}
var x0;

// ── Las escenas ─────────────────────────────────────────────────────────────
const C = { sky: ['#3B2BD9', '#C43AA8', '#FF8F45'], sun: ['#FFE3A3', '#FF7A59'], stripe: '#C43AA8', night: '#14102B', nightSoft: '#2A2350', rim: '#FFD2A1', ember: '#FFB36B', white: '#FFFFFF', ink: '#1B1830' };
let uid = 0;
function sunset(poseName, style, size) {
  const id = `u${uid++}`; const pose = POSES[poseName];
  const fig = (cF, cB, other, dx = 0, dy = 0) => {
    const k = build(pose, style.snap);
    let g = props(pose, style, cF) + person(pose, style, cF, cB) + weights(pose, style, k, cF, C.ember);
    if (pose.other) g = person(pose.other, style, other, other) + g;
    return `<g transform="translate(${dx} ${dy})">${g}</g>`;
  };
  const beltSvg = pose.belt ? belt(pose, style, '#1F5FD0') + belt(pose.other, style, '#FBFBFD') : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200"><defs>
<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky[0]}"/><stop offset="0.55" stop-color="${C.sky[1]}"/><stop offset="1" stop-color="${C.sky[2]}"/></linearGradient>
<linearGradient id="${id}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sun[0]}"/><stop offset="1" stop-color="${C.sun[1]}"/></linearGradient>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.16 0"/></filter>
<clipPath id="${id}c"><circle cx="100" cy="100" r="96"/></clipPath></defs>
<circle cx="100" cy="100" r="96" fill="url(#${id}s)"/><g clip-path="url(#${id}c)">
<circle cx="100" cy="122" r="50" fill="url(#${id}u)"/>
${[130, 138, 145, 151, 156, 160].map((y, k) => `<rect x="40" y="${y}" width="120" height="${2 + k * 0.7}" fill="${C.stripe}" fill-opacity="0.85"/>`).join('')}
<rect width="200" height="200" filter="url(#${id}n)"/>
<rect y="166" width="200" height="40" fill="${C.night}"/>
${fig(C.rim, C.rim, C.rim, 1.6, -1.6)}
${fig(C.night, C.nightSoft, C.nightSoft)}
${beltSvg}
</g></svg>`;
}
function stamp(poseName, style, size, tone) {
  const id = `u${uid++}`; const pose = POSES[poseName];
  const k = build(pose, style.snap);
  let g = props(pose, style, C.white) + person(pose, style, C.white, 'rgba(255,255,255,0.6)') + weights(pose, style, k, C.white, tone[1]);
  if (pose.other) g = person(pose.other, style, C.ink, C.ink) + g + belt(pose, style, '#1F5FD0');
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200"><defs><linearGradient id="${id}" x1="0.35" y1="0" x2="0.65" y2="1"><stop offset="0" stop-color="${tone[0]}"/><stop offset="1" stop-color="${tone[1]}"/></linearGradient></defs>
<circle cx="100" cy="100" r="100" fill="url(#${id})"/><g transform="translate(100 104) scale(1.12) translate(-100 -100)">${g}</g></svg>`;
}

const order = [['push', 'Empuje'], ['pull', 'Jalón'], ['legs', 'Pierna'], ['rest', 'Descanso'], ['bjj', 'Jiu jitsu']];
const tones = [['#46A5FF', '#0F5BF2'], ['#8290FF', '#4A3DEB'], ['#B583FF', '#7427DE'], ['#6A9BFF', '#2A4CEF'], ['#B583FF', '#7427DE']];
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#F2F2F7;font-family:Inter,system-ui,sans-serif;color:#111;width:1160px}
.dir{padding:26px 32px 18px;border-bottom:1px solid #ddd}h2{margin:0;font-size:26px}p{margin:4px 0 12px;font-size:15px;color:#555}
.row{display:flex;gap:12px;align-items:flex-end}.cell{text-align:center;font-size:13px;color:#666}.stamps{display:flex;gap:10px;align-items:center;margin-top:10px}
.stamps span{font-size:13px;color:#888;margin-right:6px}
</style>${Object.values(STYLES).map((st) => `<div class="dir"><h2>${st.name}</h2><p>${st.note}</p>
<div class="row">${order.map(([p, n]) => `<div class="cell">${sunset(p, st, 212)}<div>${n}</div></div>`).join('')}</div>
<div class="stamps"><span>Sellos, 44 pt</span>${order.map(([p], i) => stamp(p, st, 44, tones[i])).join('')}<span style="margin-left:16px">y 80 pt</span>${order.map(([p], i) => stamp(p, st, 80, tones[i])).join('')}</div></div>`).join('')}`;
fs.writeFileSync('direcciones.html', html);
