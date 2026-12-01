// Boceto: Hoy con lugares por tipo de día (Japón, Brasil, California, playa, Miami). Uso: SPR=px node lugares.mjs → lugares-px.html. No lo usa la app.
import fs from 'node:fs';
import { body, build } from './cuerpo.mjs';
import { giGuard, gymFlex, gymBag, toSvg } from './sprites-boceto.mjs';
const FONT = new URL('../../../node_modules/@expo-google-fonts/inter', import.meta.url).pathname;
const ff = (w, p) => `@font-face{font-family:Inter;font-weight:${w};src:url("file://${FONT}/${p}")}`;
const fonts = ff(400, '400Regular/Inter_400Regular.ttf') + ff(600, '600SemiBold/Inter_600SemiBold.ttf') + ff(700, '700Bold/Inter_700Bold.ttf') + ff(800, '800ExtraBold/Inter_800ExtraBold.ttf') + ff(900, '900Black/Inter_900Black.ttf');
const P = '#4B2FD1', PAPER = '#F2EADB', DEEP = '#2A1E5C';
const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
const f = (n) => (+n).toFixed(1);
let uid = 0;
const W = 390, H = 400;

// ── Piezas de imprenta ──────────────────────────────────────────────────────
function halftone(y0, y1, ink, dens = 1, pow = 1.6, step = 6.5) {
  let d = '';
  for (let y = y0 + step / 2; y < y1; y += step) for (let x = (Math.round(y / step) % 2) * step / 2; x < W; x += step) {
    const r = step * 0.44 * Math.pow((y - y0) / (y1 - y0), pow) * dens; if (r > 0.3) d += `<circle cx="${f(x)}" cy="${f(y)}" r="${r.toFixed(2)}"/>`;
  }
  return `<g fill="${ink}">${d}</g>`;
}
const grain = () => { const id = `n${uid++}`; return `<defs><filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0.24 0"/></filter></defs><rect width="${W}" height="${H}" filter="url(#${id})"/>`; };
const ridge = (y, amp, seed, attrs, freq = 8) => { let d = `M0,${y}`; for (let x = 0; x <= W + 13; x += 13) d += `L${x},${f(y - amp * (0.5 + 0.5 * Math.sin(x / W * freq + seed) * Math.cos(x / W * 5 + seed * 2)))}`; return `<path d="${d}L${W},${H}L0,${H}Z" ${attrs}/>`; };
const ground = (y, attrs) => `<path d="M0,${y} C100,${y - 10} 220,${y - 6} 300,${y - 14} C340,${y - 18} 370,${y - 14} ${W},${y - 12} L${W},${H} L0,${H}Z" ${attrs}/>`;
const mul = (s) => `<g style="mix-blend-mode:multiply">${s}</g>`;
function palm(x, y, h, c, lean = 0.12) {
  const top = [x + h * lean, y - h];
  let s = `<path d="M${x - 3},${y} Q${x + h * lean * 0.3},${y - h * 0.5} ${top[0] - 1.5},${top[1]} L${top[0] + 1.5},${top[1]} Q${x + h * lean * 0.3 + 4},${y - h * 0.5} ${x + 3},${y}Z" fill="${c}"/>`;
  for (const [a, l] of [[-160, 1], [-120, 0.9], [-70, 0.95], [-20, 1], [20, 0.9], [60, 0.85], [160, 0.7], [110, 0.75]]) {
    const r = (a * Math.PI) / 180, L = h * 0.42 * l; const ex = top[0] + Math.cos(r) * L, ey = top[1] + Math.sin(r) * L * 0.55 + L * 0.35;
    const mx = top[0] + Math.cos(r) * L * 0.5, my = top[1] + Math.sin(r) * L * 0.4 - 4;
    s += `<path d="M${f(top[0])},${f(top[1])} Q${f(mx)},${f(my - 5)} ${f(ex)},${f(ey)} Q${f(mx)},${f(my + 2)} ${f(top[0])},${f(top[1] + 2)}Z" fill="${c}"/>`;
  }
  return s;
}

// ── Los personajes: el de kimono y el listo para el gym ─────────────────────
function dressed(pose, kind, S, x, feetY, s) {
  const skin = mix(S, PAPER, 0.3), k = build(pose);
  const gi = mix(P, PAPER, 0.8), gi2 = mix(P, PAPER, 0.6);
  const parts = kind === 'gi'
    ? { torso: gi, upper: gi, fore: gi, thigh: gi, shin: gi, hand: skin, head: skin, neck: skin, foot: skin }
    : { torso: P, upper: skin, fore: skin, hand: skin, thigh: mix(P, PAPER, 0.35), shin: skin, foot: DEEP, head: skin, neck: skin };
  const backParts = kind === 'gi' ? { ...parts, torso: gi2, upper: gi2, fore: gi2, thigh: gi2, shin: gi2, hand: mix(S, PAPER, 0.5), foot: mix(S, PAPER, 0.5) }
    : { ...parts, upper: mix(S, PAPER, 0.5), fore: mix(S, PAPER, 0.5), shin: mix(S, PAPER, 0.5), hand: mix(S, PAPER, 0.5), thigh: mix(P, PAPER, 0.5) };
  let g = body(pose, { main: DEEP, back: DEEP }, 1.5) + body(pose, { main: gi, back: gi2, parts, backParts });
  const a = pose.spine ? pose.spine[0] : pose.torso; const sd = k.s;
  const dirv = (ang) => [Math.sin((ang * Math.PI) / 180), Math.cos((ang * Math.PI) / 180)];
  const at = (p, ang, l) => [p[0] + dirv(ang)[0] * l, p[1] + dirv(ang)[1] * l];
  // pelo
  g += `<ellipse cx="${f(k.head[0] - (k.front ? 0 : sd * 1.6))}" cy="${f(k.head[1] - 4.2)}" rx="${k.front ? 8 : 8.6}" ry="6.2" fill="${DEEP}"/>`;
  if (kind === 'gi') {
    const b = at(k.root, a, 6); const w = k.front ? 13 : 11;
    // falda del saco, solapa y cinta
    const sk = [at(at(b, a + 90, w), a, 2), at(at(b, a - 90, w), a, 2), at(at(b, a - 90, w + 2), a, -13), at(at(b, a + 90, w + 2), a, -13)];
    g += `<path d="M${sk.map((p) => p.map(f).join(',')).join(' L')}Z" fill="${gi}" stroke="${DEEP}" stroke-width="1.4" stroke-linejoin="round"/>`;
    g += k.front ? `<path d="M${f(k.neck0[0] - 5)},${f(k.neck0[1] + 2)} L${f(b[0] + 3)},${f(b[1] - 2)} M${f(k.neck0[0] + 5)},${f(k.neck0[1] + 2)} L${f(b[0] - 1)},${f(b[1] - 8)}" stroke="${DEEP}" stroke-width="1.6" fill="none"/>`
      : `<path d="M${f(k.neck0[0] + sd * 3)},${f(k.neck0[1] + 1)} L${f(b[0] + sd * 8)},${f(b[1] - 1)}" stroke="${DEEP}" stroke-width="1.6" fill="none"/>`;
    g += `<line x1="${f(at(b, a + 90, w + 1)[0])}" y1="${f(at(b, a + 90, w + 1)[1])}" x2="${f(at(b, a - 90, w + 1)[0])}" y2="${f(at(b, a - 90, w + 1)[1])}" stroke="${P}" stroke-width="4.4" stroke-linecap="round"/>`;
    const kn = at(b, a + 90 * (k.front ? 0.2 : sd), k.front ? 0 : 6);
    g += `<path d="M${f(kn[0])},${f(kn[1])} l${-2},11 M${f(kn[0])},${f(kn[1])} l4,10" stroke="${P}" stroke-width="3.4" stroke-linecap="round"/>`;
  } else {
    // mochila de gym o cinturón
    if (pose.bag) { const h = k.armB[3] ?? k.armF[3]; g = `<rect x="${f(h[0] - 13)}" y="${f(h[1] + 2)}" width="26" height="14" rx="5" fill="${DEEP}"/><path d="M${f(h[0] - 7)},${f(h[1] + 3)} Q${f(h[0])},${f(h[1] - 5)} ${f(h[0] + 7)},${f(h[1] + 3)}" stroke="${DEEP}" stroke-width="2" fill="none"/>` + g; }
    const b = at(k.root, a, 8); const w = k.front ? 12.5 : 10.5;
    g += `<line x1="${f(at(b, a + 90, w)[0])}" y1="${f(at(b, a + 90, w)[1])}" x2="${f(at(b, a - 90, w)[0])}" y2="${f(at(b, a - 90, w)[1])}" stroke="${S}" stroke-width="5" stroke-linecap="round"/>`;
  }
  return `<g transform="translate(${f(x - 100 * s)} ${f(feetY - 166 * s)}) scale(${s})">${g}</g>`;
}
const SPR = process.env.SPR; // '16' o '8': los personajes como pixel art
export const SPRITES = {};
function fig(pose, kind, S, x, feetY, s) {
  if (!SPR) return dressed(POSE[pose], kind, S, x, feetY, s);
  if (SPR === 'px') {
    const spr = { giStand: giGuard, giWalk: giGuard, giFront: giGuard, flex: gymFlex, gymWalk: gymBag }[pose]();
    const k = Math.max(1, Math.round(s * 2.1));
    return toSvg(spr, Math.round(x - (spr.W * k) / 2), Math.round(feetY - 57 * k), k);
  }
  const name = `spr-${pose}-${kind}-${S.slice(1)}-${SPR}`;
  SPRITES[name] = { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="150" viewBox="0 0 160 150">${dressed(POSE[pose], kind, S, 80, 146, 1)}</svg>`, h: SPR === '8' ? 34 : 62 };
  const H2 = 150 * s, W2 = 160 * s;
  return `<image href="${name}.png" x="${f(x - W2 / 2)}" y="${f(feetY - 146 * s)}" width="${f(W2)}" height="${f(H2)}" preserveAspectRatio="none" style="image-rendering:pixelated"/>`;
}
const POSE = {
  giStand: { view: 'side', facing: 1, root: [100, 93], spine: [176, 180, 182], neckA: 182, armF: [-6, 6], armB: [8, 14], legF: [-6, 0, 90], legB: [8, 2, 90] },
  giWalk: { view: 'side', facing: 1, root: [100, 93], spine: [178, 180, 182], neckA: 182, armF: [-24, -12], armB: [26, 36], legF: [-20, -4, 90], legB: [22, 6, 90] },
  giFront: { view: 'front', root: [100, 93], torso: 180, armF: [14, 6], armB: [-14, -6], legF: [5, 0, 0], legB: [-5, 0, 0] },
  flex: { view: 'front', root: [100, 93], torso: 180, armF: [95, 175], armB: [-95, -175], grip: true, legF: [8, 0, 0], legB: [-8, 0, 0] },
  gymWalk: { view: 'side', facing: 1, root: [100, 93], spine: [178, 180, 182], neckA: 182, armF: [-20, -40], armB: [18, 8], legF: [-20, -4, 90], legB: [22, 6, 90], bag: true },
};

// ── Los lugares ─────────────────────────────────────────────────────────────
const SCENES = {
  japon: { S: '#E5352B', dia: 'tapete', name: 'Jiu jitsu · Japón', draw(S) {
    let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(60, 330, S, 0.55, 1.8)}<circle cx="248" cy="150" r="62" fill="${S}"/>`;
    s += mul(`<path d="M40,300 L150,170 Q160,160 170,170 L290,300Z" fill="${P}" fill-opacity=".35"/><path d="M128,196 L150,170 Q160,160 170,170 L192,196 L180,190 L170,200 L160,188 L150,201 L140,190Z" fill="${PAPER}"/>`
      + ridge(300, 30, 2, `fill="${P}" fill-opacity=".5"`) + ground(352, `fill="${P}"`)
      + `<g fill="${P}"><rect x="62" y="232" width="9" height="90"/><rect x="128" y="232" width="9" height="90"/><path d="M44,226 Q100,216 156,226 L158,234 Q100,225 42,234Z"/><rect x="54" y="244" width="92" height="7"/></g>`
      + `<g fill="${P}"><rect x="262" y="268" width="96" height="62"/><path d="M244,272 Q310,236 376,272 L364,272 Q310,250 256,272Z"/><path d="M258,256 Q310,228 362,256 L362,262 Q310,240 258,262Z"/><rect x="298" y="290" width="22" height="40" fill="${S}"/></g>`);
    s += `<g transform="translate(390 18) scale(-1 1)"><path d="M0,40 Q60,60 120,52 Q150,48 172,60" stroke="${DEEP}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M70,52 Q90,72 84,92" stroke="${DEEP}" stroke-width="3" fill="none"/>`;
    for (const [x, y] of [[20, 46], [40, 58], [64, 50], [88, 60], [110, 48], [132, 58], [156, 52], [82, 88], [96, 76], [50, 70], [168, 66]]) s += `<circle cx="${x}" cy="${y}" r="6" fill="${S}" opacity=".9"/><circle cx="${x}" cy="${y}" r="2" fill="${PAPER}"/>`;
    s += `</g>`;
    return s + fig('giStand', 'gi', S, 196, 368, 0.95);
  } },
  brasil: { S: '#F2A900', dia: 'tapete', name: 'Jiu jitsu · Brasil', draw(S) {
    let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(40, 300, S, 0.7, 1.4)}<circle cx="300" cy="120" r="44" fill="${S}"/>`;
    s += mul(`<path d="M-10,290 Q20,150 70,150 Q110,150 120,290Z" fill="${P}" fill-opacity=".55"/><path d="M100,290 Q118,215 142,215 Q162,215 170,290Z" fill="${P}" fill-opacity=".55"/>`
      + `<path d="M200,290 L268,178 Q276,168 284,178 L360,290Z" fill="${P}" fill-opacity=".4"/><g fill="${P}"><rect x="274.5" y="150" width="5" height="28"/><rect x="264" y="158" width="26" height="4.5" rx="2"/><circle cx="277" cy="147" r="3.4"/></g>`
      + `<rect y="288" width="${W}" height="30" fill="${P}" fill-opacity=".25"/>` + [296, 304, 312].map((y) => `<path d="M0,${y} q12,-4 24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0" stroke="${P}" stroke-opacity=".5" stroke-width="1.5" fill="none"/>`).join('')
      + `<rect y="318" width="${W}" height="82" fill="${P}"/>` + [326, 342, 358, 374, 390].map((y) => `<path d="M-10,${y} q20,-12 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0" stroke="${PAPER}" stroke-width="5" fill="none"/>`).join('')
      + palm(36, 318, 120, P, 0.18) + palm(358, 318, 140, P, -0.12));
    return s + fig('giWalk', 'gi', S, 200, 368, 0.95);
  } },
  eua: { S: '#FF6A2B', dia: 'tapete', name: 'Jiu jitsu · California', draw(S) {
    let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(50, 290, S, 0.8, 1.5)}<circle cx="110" cy="190" r="50" fill="${S}"/>`;
    s += mul(ridge(250, 40, 4, `fill="${P}" fill-opacity=".3"`, 5) + ridge(275, 26, 1, `fill="${P}" fill-opacity=".45"`, 6)
      + [60, 110, 160, 330, 372].map((x, i) => palm(x, 300, 150 + (i % 2) * 30, P, 0.05)).join('')
      + `<path d="M0,120 Q120,150 240,128 T${W},132" stroke="${DEEP}" stroke-width="1.2" fill="none"/><rect x="236" y="118" width="4" height="182" fill="${P}"/><rect x="226" y="122" width="24" height="3" fill="${P}"/>`
      + `<g fill="${P}"><rect x="180" y="250" width="200" height="60"/><rect x="172" y="244" width="216" height="9"/></g>`
      + `<rect x="196" y="258" width="168" height="22" fill="${PAPER}"/><text x="280" y="275" text-anchor="middle" font-family="Inter" font-weight="900" font-size="16" letter-spacing="3" fill="${S}">JIU JITSU</text>`
      + `<rect x="200" y="286" width="40" height="24" fill="${S}"/><rect x="250" y="286" width="22" height="24" fill="${PAPER}" opacity=".3"/><rect x="282" y="286" width="40" height="24" fill="${S}"/><rect x="332" y="286" width="40" height="24" fill="${S}"/>`
      + ground(350, `fill="${P}"`) + `<g fill="${PAPER}" opacity=".7">${[30, 90, 150, 210, 270, 330].map((x) => `<rect x="${x}" y="370" width="28" height="3"/>`).join('')}</g>`);
    return s + fig('giFront', 'gi', S, 118, 366, 0.92);
  } },
  playa: { S: '#FF5A7A', dia: 'gym', name: 'Gym · Playa', draw(S) {
    let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(40, 230, S, 0.75, 1.5)}<path d="M150,230 A70,70 0 0 1 290,230Z" fill="${S}"/>`;
    s += mul(`<rect y="230" width="${W}" height="60" fill="${P}" fill-opacity=".35"/>` + [242, 254, 266, 278].map((y, i) => `<rect x="${150 + i * 8}" y="${y}" width="${140 - i * 16}" height="3" fill="${S}"/>`).join('')
      + `<path d="M0,292 C120,282 260,286 ${W},280 L${W},${H} L0,${H}Z" fill="${P}" fill-opacity=".2"/>` + halftone(300, 400, P, 0.6, 0.8, 7)
      + `<g fill="${P}"><rect x="22" y="196" width="6" height="140"/><rect x="104" y="196" width="6" height="140"/><rect x="16" y="196" width="100" height="6" rx="3"/><rect x="58" y="236" width="5" height="100"/><rect x="40" y="236" width="40" height="5"/>`
      + `<rect x="300" y="318" width="70" height="7" rx="3"/><rect x="306" y="324" width="5" height="16"/><rect x="360" y="324" width="5" height="16"/><rect x="290" y="276" width="5" height="60"/><rect x="375" y="276" width="5" height="60"/><rect x="282" y="282" width="106" height="4"/><rect x="284" y="268" width="9" height="30" rx="2"/><rect x="377" y="268" width="9" height="30" rx="2"/></g>`
      + `<g fill="${P}"><rect x="318" y="150" width="34" height="22"/><path d="M312,150 L335,136 L358,150Z"/><rect x="320" y="172" width="4" height="60"/><rect x="346" y="172" width="4" height="60"/><path d="M320,200 L350,230 M350,200 L320,230" stroke="${P}" stroke-width="3"/></g>`
      + palm(150, 300, 170, P, 0.1) + palm(250, 300, 140, P, -0.14));
    return s + fig('flex', 'gym', S, 200, 372, 0.92);
  } },
  miami: { S: '#FF3FA4', dia: 'gym', name: 'Gym · Miami', draw(S) {
    let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(40, 240, S, 0.8, 1.3)}<circle cx="96" cy="120" r="42" fill="${S}"/>`;
    const deco = (x, w, h, base, steps, tint) => { let d = `<g fill="${P}" fill-opacity="${tint}"><rect x="${x}" y="${base - h}" width="${w}" height="${h}"/>`;
      for (let i = 0; i < steps; i++) d += `<rect x="${x + w * 0.15 * (i + 1)}" y="${base - h - 10 * (i + 1)}" width="${w * (1 - 0.3 * (i + 1))}" height="10.5"/>`;
      d += `</g>`; for (let y = base - h + 14; y < base - 8; y += 16) d += `<rect x="${x + 6}" y="${y}" width="${w - 12}" height="3" fill="${PAPER}" opacity=".85"/>`; return d; };
    s += mul(deco(150, 80, 110, 300, 2, 0.45) + deco(236, 70, 150, 300, 3, 0.6) + deco(310, 90, 90, 300, 1, 0.4)
      + `<path d="M150,300 L150,248 A40,40 0 0 1 190,208 L190,300Z" fill="${S}" opacity=".7"/>`
      + `<rect y="300" width="${W}" height="18" fill="${P}" fill-opacity=".3"/><rect y="318" width="${W}" height="82" fill="${P}"/>` + [330, 350, 370, 390].map((y) => `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${PAPER}" stroke-opacity=".25" stroke-width="1"/>`).join('')
      + `<g fill="${PAPER}" opacity=".9"><rect x="292" y="330" width="78" height="4"/><rect x="300" y="322" width="8" height="20" rx="2"/><rect x="354" y="322" width="8" height="20" rx="2"/></g>`
      + palm(40, 320, 200, P, 0.16) + palm(120, 320, 150, P, 0.08) + palm(360, 300, 120, P, -0.1));
    return s + fig('gymWalk', 'gym', S, 214, 370, 0.95);
  } },
};

// ── La pantalla ─────────────────────────────────────────────────────────────
const week = [['L', 'gym'], ['M', 'gym'], ['M', 'rest'], ['J', 'tapete'], ['V', 'gym'], ['S', 'today'], ['D', 'plan']];
const status = (c) => `<div style="height:47px;display:flex;justify-content:space-between;align-items:center;padding:0 26px;font-weight:600;font-size:15px;color:${c}"><span>9:41</span><span style="letter-spacing:2px">▂▄▆ ◉ ▭</span></div>`;
const tabbar = (S) => `<div style="position:absolute;left:16px;right:16px;bottom:22px;display:flex;gap:10px;align-items:center"><div style="flex:1;height:62px;border-radius:31px;background:${PAPER};border:1px solid #DCCFB8;box-shadow:0 6px 20px rgba(0,0,0,.1);display:flex;justify-content:space-around;align-items:center;font-size:11px;font-weight:700;color:${DEEP}"><span style="color:${S}">● Hoy</span><span>▦ Diario</span><span>◍ Tú</span></div><div style="width:62px;height:62px;border-radius:31px;background:${PAPER};border:1px solid #DCCFB8;display:flex;align-items:center;justify-content:center;font-size:30px;color:${DEEP}">+</div></div>`;
function screen(key) {
  const sc = SCENES[key], S = sc.S, bjj = sc.dia === 'tapete';
  const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${sc.draw(S)}${grain()}</svg>`;
  const stamp = (t) => `<div style="width:36px;height:36px;border-radius:18px;box-sizing:border-box;${t === 'gym' ? `background:${P}` : t === 'tapete' ? `background:${S};border:3px solid ${P}` : t === 'today' ? `border:3px solid ${S}` : t === 'plan' ? `border:2px dashed ${P}` : `background:#E3D9C6`}"></div>`;
  return `<div class="phone" style="background:${PAPER}"><div style="position:absolute;top:0;left:0">${svg}</div>
<div style="position:relative">${status(DEEP)}<div style="padding:2px 22px;color:${DEEP}"><div style="font-size:13px;font-weight:800;letter-spacing:2px;opacity:.75">LUNES 30 · NOVIEMBRE</div><div style="font-size:40px;font-weight:900;letter-spacing:-1.5px">Hoy</div></div></div>
<div style="position:absolute;top:${H}px;left:0;right:0;bottom:0;padding:14px 22px;color:${DEEP}">
<div style="display:flex;justify-content:space-between">${week.map(([d, t]) => `<div style="text-align:center;font-size:11px;font-weight:800">${d}<div style="margin-top:5px">${stamp(t)}</div></div>`).join('')}</div>
<div style="font-size:${bjj ? 56 : 64}px;font-weight:900;letter-spacing:-3px;color:${P};line-height:1;margin-top:16px">${bjj ? 'JIU JITSU' : 'DÍA A'}</div>
<div style="font-size:13px;font-weight:800;letter-spacing:3.5px;color:${S};margin-top:6px;filter:brightness(.85)">${bjj ? 'HOY RUEDAS · 19:00' : 'EMPUJE · 45 MIN · SUAVE'}</div>
<div style="margin-top:9px;font-size:15px;line-height:1.35">${bjj ? '<b>Para la próxima:</b> salir de la montada.' : 'Ayer rodaste fuerte. Hoy pecho y hombro, sin llegar al fallo.'}</div>
<div style="margin-top:12px;height:50px;border-radius:25px;background:${P};color:${PAPER};font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;letter-spacing:.5px">${bjj ? 'ANOTAR LA CLASE' : 'EMPEZAR ENTRENO'}</div></div>
${tabbar(S)}</div>`;
}
// Hoja de personajes
function cast() {
  const S = '#FF5A36';
  const one = (pose, kind) => `<svg width="190" height="230" viewBox="0 0 190 230">${fig(pose, kind, S, 95, 220, 1.3)}</svg>`;
  return `<div style="background:${PAPER};border-radius:28px;padding:22px 26px;display:flex;gap:10px;align-items:flex-end;color:${DEEP}">
<div><div style="font-weight:900;font-size:22px;letter-spacing:-.5px">El de kimono</div><div style="display:flex">${one('giFront', 'gi')}${SPR === 'px' ? '' : one('giStand', 'gi') + one('giWalk', 'gi')}</div></div>
<div style="width:60px"></div><div><div style="font-weight:900;font-size:22px;letter-spacing:-.5px">El listo para el gym</div><div style="display:flex">${one('flex', 'gym')}${one('gymWalk', 'gym')}</div></div></div>`;
}
const css = `${fonts}*{box-sizing:border-box}body{margin:0;background:#D9D9E0;font-family:Inter,sans-serif}.phone{position:relative;width:390px;height:844px;border-radius:46px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.25);border:10px solid #111;box-sizing:content-box}.cap{text-align:center;margin-top:14px;font-size:21px;font-weight:700}`;
const keys = Object.keys(SCENES);
const OUT = SPR ? `lugares-${SPR}` : 'lugares';
fs.writeFileSync(`${OUT}.html`, `<!doctype html><meta charset="utf-8"><style>${css}</style><body><div style="padding:36px;width:max-content"><div style="display:flex;gap:30px">${keys.map((k) => `<div>${screen(k)}<div class="cap">${SCENES[k].name}</div></div>`).join('')}</div><div style="margin-top:28px">${cast()}</div></div></body>`);

if (SPR) fs.writeFileSync(`sprites-${SPR}.json`, JSON.stringify(SPRITES));
