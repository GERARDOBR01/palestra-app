// Boceto: mezclas de la pantalla Hoy (paisaje impreso, disco con paisaje, disco impreso, las tres) y la escena por día. Uso: node mezclas.mjs → mezclas.html. No lo usa la app.
import fs from 'node:fs';
import { body } from './cuerpo.mjs';
const FONT = new URL('../../../node_modules/@expo-google-fonts/inter', import.meta.url).pathname;
const ff = (w, p) => `@font-face{font-family:Inter;font-weight:${w};src:url("file://${FONT}/${p}")}`;
const fonts = ff(400, '400Regular/Inter_400Regular.ttf') + ff(500, '500Medium/Inter_500Medium.ttf') + ff(600, '600SemiBold/Inter_600SemiBold.ttf') + ff(700, '700Bold/Inter_700Bold.ttf') + ff(800, '800ExtraBold/Inter_800ExtraBold.ttf') + ff(900, '900Black/Inter_900Black.ttf');
const T = { date: 'Lunes 30 de noviembre', toca: 'Hoy toca', why: 'Ayer rodaste fuerte. Hoy pecho y hombro, sin llegar al fallo.', manana: 'Salir de la montada.', btn: 'Empezar entreno' };
const P = '#4B2FD1', O = '#FF5A36', PAPER = '#F2EADB', DEEP = '#2A1E5C';
const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
const tone = (u) => (u <= 0.5 ? mix('#0F62F5', '#4E46EA', u * 2) : mix('#4E46EA', '#7A32E0', (u - 0.5) * 2));
let uid = 0;

// ── La escena: capas de horizonte, sol, gym o dojo, y el monito chiquito ───
const PAL = {
  lejos: { sky: ['#1E4FBF', '#4F8BEA', '#A9D0FF', '#EAF3FF'], layers: ['#7FAAF0', '#5683D6', '#3560B0', '#1B3576'], sun: '#FFF6DA', glow: '#FFFFFF', win: '#FFE7A8' },
  cerca: { sky: ['#1A1650', '#3B3496', '#8C7BE0', '#F3B8C8'], layers: ['#8A79D6', '#6253B5', '#41358F', '#231A5E'], sun: '#FFE3D0', glow: '#FFD6E0', win: '#FFC48A' },
  tapete: { sky: ['#2B1E6E', '#7A3BB5', '#F0789A', '#FFC48A'], layers: ['#B5578F', '#8A3F86', '#5E2C74', '#341C55'], sun: '#FFE9BE', glow: '#FFE7B0', win: '#FFB36B' },
};
const ridge = (w, h, y, amp, seed, attrs) => { let d = `M0,${y * h}`; for (let x = 0; x <= w + 13; x += 13) d += `L${x},${((y - amp * (0.5 + 0.5 * Math.sin(x / w * 8.2 + seed) * Math.cos(x / w * 5 + seed * 2))) * h).toFixed(1)}`; return `<path d="${d}L${w},${h}L0,${h}Z" ${attrs}/>`; };
const walker = (c) => body({ view: 'side', facing: 1, root: [100, 93], spine: [178, 180, 182], neckA: 182, armF: [-24, -14], armB: [26, 34], legF: [-20, -4, 90], legB: [22, 6, 90] }, { main: c, back: c });
const building = (x, y, s, c, win, kind) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}">${kind === 'dojo'
  ? `<rect x="4" y="18" width="48" height="26"/><path d="M-8,20 Q28,2 64,20 L56,20 Q28,8 0,20Z"/><path d="M2,12 Q28,-4 54,12 L54,16 Q28,2 2,16Z"/><rect x="22" y="28" width="12" height="16" fill="${win}"/>`
  : `<rect x="0" y="14" width="58" height="30"/><path d="M-4,16 L29,2 L62,16Z"/><rect x="24" y="28" width="10" height="16" fill="${win}"/><rect x="7" y="22" width="9" height="7" fill="${win}" opacity=".8"/><rect x="42" y="22" width="9" height="7" fill="${win}" opacity=".8"/>`}</g>`;

// El gym (o el dojo) y el monito, parados sobre la loma de enfrente.
function place(w, h, opts, col, win, kind) {
  const bs = w / 390 * (opts.big ? 1.5 : 1), ws = w / 390 * (opts.big ? 0.42 : 0.3);
  return building(w * 0.7, h * 0.838 - 44 * bs, bs, col, win, kind === 'tapete' ? 'dojo' : 'gym')
    + `<g transform="translate(${w * 0.46} ${h * 0.875 - 66 * ws}) scale(${ws}) translate(-100 -100)">${walker(col)}</g>`;
}
function sceneColor(w, h, kind, opts = {}) {
  const id = `s${uid++}`; const c = PAL[kind]; const sunX = w * 0.64, sunY = h * 0.6, sr = Math.min(w, h) * 0.1;
  return `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">${c.sky.map((col, i) => `<stop offset="${[0, 0.4, 0.74, 0.92][i]}" stop-color="${col}"/>`).join('')}</linearGradient>
<radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c.glow}" stop-opacity=".85"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.13 0"/></filter></defs>
<rect width="${w}" height="${h}" fill="url(#${id}s)"/><circle cx="${sunX}" cy="${sunY}" r="${sr * 3}" fill="url(#${id}g)"/><circle cx="${sunX}" cy="${sunY}" r="${sr}" fill="${c.sun}"/>
${kind !== 'lejos' ? Array.from({ length: 8 }, (_, i) => `<circle cx="${((i * 61) % 97) / 97 * w}" cy="${((i * 37) % 40) / 100 * h + 6}" r="1.1" fill="#fff" opacity=".7"/>`).join('') : ''}
${ridge(w, h, 0.66, 0.15, 1, `fill="${c.layers[0]}"`)}${ridge(w, h, 0.74, 0.12, 3, `fill="${c.layers[1]}"`)}${ridge(w, h, 0.83, 0.1, 5, `fill="${c.layers[2]}"`)}
<path d="M0,${h * 0.9} C${w * 0.25},${h * 0.85} ${w * 0.5},${h * 0.86} ${w * 0.7},${h * 0.82} C${w * 0.82},${h * 0.8} ${w * 0.92},${h * 0.81} ${w},${h * 0.83} L${w},${h} L0,${h}Z" fill="${c.layers[3]}"/>
${place(w, h, opts, c.layers[3], c.win, kind)}
<rect width="${w}" height="${h}" filter="url(#${id}n)"/>`;
}

// La misma escena impresa a dos tintas: papel, trama de puntos y capas de tinta morada.
function sceneInk(w, h, kind, opts = {}) {
  const id = `i${uid++}`; const sunX = w * 0.64, sunY = h * 0.6, sr = Math.min(w, h) * 0.11;
  const dens = { lejos: 0.45, cerca: 0.75, tapete: 1 }[kind];
  let dots = ''; const step = Math.max(5, w / 60);
  for (let y = step / 2; y < h * 0.85; y += step) for (let x = (Math.round(y / step) % 2) * step / 2; x < w; x += step) {
    const r = step * 0.42 * Math.pow(y / (h * 0.85), 1.6) * dens; if (r > 0.25) dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}"/>`;
  }
  const inkO = kind === 'lejos' ? '#FF8A5C' : O;
  return `<defs><filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0.22 0"/></filter></defs>
<rect width="${w}" height="${h}" fill="${PAPER}"/><g fill="${inkO}" opacity=".85">${dots}</g>
<circle cx="${sunX}" cy="${sunY}" r="${sr}" fill="${inkO}"/>
<g style="mix-blend-mode:multiply">${ridge(w, h, 0.66, 0.15, 1, `fill="${P}" fill-opacity=".22"`)}${ridge(w, h, 0.74, 0.12, 3, `fill="${P}" fill-opacity=".38"`)}${ridge(w, h, 0.83, 0.1, 5, `fill="${P}" fill-opacity=".6"`)}
<path d="M0,${h * 0.9} C${w * 0.25},${h * 0.85} ${w * 0.5},${h * 0.86} ${w * 0.7},${h * 0.82} C${w * 0.82},${h * 0.8} ${w * 0.92},${h * 0.81} ${w},${h * 0.83} L${w},${h} L0,${h}Z" fill="${P}"/>
${place(w, h, opts, P, inkO, kind)}</g>
<rect width="${w}" height="${h}" filter="url(#${id}n)"/>`;
}
const disc = (size, inner, ring = 'none') => { const id = `d${uid++}`; return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs><clipPath id="${id}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 1}"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 1.5}" fill="none" stroke="${ring}" stroke-width="2"/></svg>`; };

// Figura impresa con desfase, para el disco del póster.
function pressInk(size) {
  const id = `q${uid++}`; const pose = { view: 'front', root: [100, 98], torso: 180, armF: [164, 180], armB: [-164, -180], grip: true, legF: [8, 0, 0], legB: [-8, 0, 0] };
  const fig = (c) => body(pose, { main: c, back: c }) + `<rect x="30" y="16" width="140" height="5" rx="2" fill="${c}"/><rect x="34" y="2" width="11" height="33" rx="2" fill="${c}"/><rect x="155" y="2" width="11" height="33" rx="2" fill="${c}"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200"><defs><clipPath id="${id}c"><circle cx="100" cy="100" r="99"/></clipPath><pattern id="${id}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="2.5" cy="2.5" r="1.3" fill="${O}"/></pattern>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0.22 0"/></filter></defs>
<g clip-path="url(#${id}c)"><rect width="200" height="200" fill="${PAPER}"/><circle cx="128" cy="92" r="64" fill="url(#${id}h)"/>
<g style="mix-blend-mode:multiply"><g transform="translate(103 24) scale(.82) translate(-100 -20)">${fig(O)}</g><g transform="translate(100 21) scale(.82) translate(-100 -20)">${fig(P)}</g></g>
<rect y="166" width="200" height="40" fill="${P}" style="mix-blend-mode:multiply" opacity=".9"/><rect width="200" height="200" filter="url(#${id}n)"/></g>
<circle cx="100" cy="100" r="98.5" fill="none" stroke="${P}" stroke-width="3"/></svg>`;
}

// ── Piezas de la pantalla ───────────────────────────────────────────────────
const week = [['L', 'done', 0.1], ['M', 'done', 0.5], ['M', 'rest'], ['J', 'done', 1], ['V', 'done', 0.6], ['S', 'today', 0.4], ['D', 'plan', 1]];
const kindOf = (n) => (n >= 0.85 ? 'tapete' : n >= 0.45 ? 'cerca' : 'lejos');
const status = (c) => `<div style="height:47px;display:flex;justify-content:space-between;align-items:center;padding:0 26px;font-weight:600;font-size:15px;color:${c}"><span>9:41</span><span style="letter-spacing:2px">▂▄▆ ◉ ▭</span></div>`;
const tabbar = (bg, fg, acc, border = 'transparent') => `<div style="position:absolute;left:16px;right:16px;bottom:22px;display:flex;gap:10px;align-items:center"><div style="flex:1;height:62px;border-radius:31px;background:${bg};border:1px solid ${border};box-shadow:0 6px 20px rgba(0,0,0,.12);display:flex;justify-content:space-around;align-items:center;font-size:11px;font-weight:600;color:${fg}"><span style="color:${acc}">● Hoy</span><span>▦ Diario</span><span>◍ Tú</span></div><div style="width:62px;height:62px;border-radius:31px;background:${bg};border:1px solid ${border};box-shadow:0 6px 20px rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;font-size:30px;color:${fg}">+</div></div>`;
const phone = (inner, bg) => `<div class="phone" style="background:${bg}">${inner}</div>`;
const weekRow = (stamp, fg, muted, ring, bgRest) => `<div style="display:flex;justify-content:space-between">${week.map(([d, s, n]) => `<div style="text-align:center;font-size:12px;font-weight:700;color:${s === 'today' ? fg : muted}">${d}<div style="margin-top:6px;width:38px;height:38px">${s === 'done' ? stamp(n) : `<div style="width:38px;height:38px;border-radius:19px;box-sizing:border-box;${s === 'today' ? `border:2.5px solid ${ring}` : s === 'plan' ? `border:2px dashed ${ring}` : `background:${bgRest}`}"></div>`}</div></div>`).join('')}</div>`;
const stampColor = (n) => disc(38, sceneColor(38, 38, kindOf(n)));
const stampInk = (n) => disc(38, sceneInk(38, 38, kindOf(n)), P);

// 1 · Paisaje impreso (A + D)
function m1() {
  const svg = `<svg width="390" height="400" viewBox="0 0 390 400">${sceneInk(390, 400, 'cerca', { big: true })}</svg>`;
  return phone(`<div style="position:absolute;top:0;left:0">${svg}</div><div style="position:relative">${status(DEEP)}<div style="padding:4px 22px;color:${DEEP}"><div style="font-size:14px;font-weight:700;letter-spacing:2px;opacity:.7">LUNES 30 · NOVIEMBRE</div><div style="font-size:40px;font-weight:900;letter-spacing:-1.5px">Hoy</div></div></div>
<div style="position:absolute;top:400px;left:0;right:0;bottom:0;padding:16px 22px;background:${PAPER};color:${DEEP}">
${weekRow(stampInk, DEEP, mix(DEEP, PAPER, 0.45), P, '#E3D9C6')}
<div style="font-size:64px;font-weight:900;letter-spacing:-3px;color:${P};line-height:1;margin-top:18px">DÍA A</div>
<div style="font-size:14px;font-weight:700;letter-spacing:4px;color:${O};margin-top:6px">EMPUJE · 45 MIN · SUAVE</div>
<div style="margin-top:10px;font-size:15px;line-height:1.35">${T.why}</div>
<div style="margin-top:12px;height:50px;border-radius:25px;background:${P};color:${PAPER};font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;letter-spacing:.5px">EMPEZAR ENTRENO</div></div>
${tabbar(PAPER, DEEP, O, '#DCCFB8')}`, PAPER);
}
// 2 · Disco con paisaje (Actual + A)
function m2() {
  return phone(`${status('#111')}<div style="padding:4px 22px"><div style="font-size:15px;color:#8E8E93;font-weight:600">${T.date}</div><div style="font-size:34px;font-weight:800">Hoy</div>
<div style="margin-top:12px">${weekRow(stampColor, '#4E46EA', '#8E8E93', '#4E46EA', '#ECECF1')}</div>
<div style="display:flex;justify-content:center;margin-top:20px;filter:drop-shadow(0 10px 30px rgba(122,50,224,.35))">${disc(270, sceneColor(270, 270, 'cerca', { big: true }))}</div>
<div style="margin-top:22px;color:#4E46EA;font-weight:600;font-size:15px">${T.toca}, suave</div><div style="font-size:32px;font-weight:800;letter-spacing:-.4px">Día A · Empuje</div>
<div style="color:#6B6B72;font-size:15px;line-height:1.35;margin-top:4px">${T.why}</div>
<div style="margin-top:14px;height:52px;border-radius:26px;background:#4E46EA;color:#fff;font-weight:700;font-size:17px;display:flex;align-items:center;justify-content:center">${T.btn}</div></div>
${tabbar('#fff', '#111', '#4E46EA')}`, '#fff');
}
// 3 · Disco impreso (Actual + D)
function m3() {
  return phone(`${status('#111')}<div style="padding:4px 22px"><div style="font-size:15px;color:#8E8E93;font-weight:600">${T.date}</div><div style="font-size:34px;font-weight:800">Hoy</div>
<div style="margin-top:12px">${weekRow(stampInk, P, '#8E8E93', P, '#ECECF1')}</div>
<div style="display:flex;justify-content:center;margin-top:20px">${pressInk(270)}</div>
<div style="margin-top:20px;font-size:13px;font-weight:700;letter-spacing:3px;color:${O}">HOY TOCA · SUAVE</div><div style="font-size:44px;font-weight:900;letter-spacing:-2px;color:${P};line-height:1.05">DÍA A · EMPUJE</div>
<div style="color:#6B6B72;font-size:15px;line-height:1.35;margin-top:6px">${T.why}</div>
<div style="margin-top:14px;height:52px;border-radius:26px;background:${P};color:#fff;font-weight:800;font-size:17px;display:flex;align-items:center;justify-content:center">${T.btn}</div></div>
${tabbar('#fff', '#111', P)}`, '#fff');
}
// 4 · Las tres: papel, disco con paisaje impreso, letra de póster
function m4() {
  return phone(`${status(DEEP)}<div style="padding:4px 22px;color:${DEEP}"><div style="display:flex;justify-content:space-between;align-items:baseline"><div style="font-size:38px;font-weight:900;letter-spacing:-1.5px">Hoy</div><div style="font-size:13px;font-weight:700;letter-spacing:1.5px;opacity:.6">LUN 30 · NOV</div></div>
<div style="margin-top:12px">${weekRow(stampInk, DEEP, mix(DEEP, PAPER, 0.45), P, '#E3D9C6')}</div>
<div style="display:flex;justify-content:center;margin-top:20px;filter:drop-shadow(0 10px 22px rgba(42,30,92,.22))">${disc(270, sceneInk(270, 270, 'cerca', { big: true }), P)}</div>
<div style="margin-top:18px;font-size:13px;font-weight:700;letter-spacing:3px;color:${O}">HOY TOCA · SUAVE</div><div style="font-size:52px;font-weight:900;letter-spacing:-2.5px;color:${P};line-height:1">DÍA A</div>
<div style="font-size:15px;line-height:1.35;margin-top:6px">${T.why}</div>
<div style="margin-top:12px;height:52px;border-radius:26px;background:${P};color:${PAPER};font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;letter-spacing:.5px">EMPEZAR ENTRENO</div></div>
${tabbar(PAPER, DEEP, O, '#DCCFB8')}`, PAPER);
}

const strip = (title, f) => `<div style="background:#fff;border-radius:24px;padding:18px 22px;margin-top:18px"><div style="font-weight:700;font-size:17px;margin-bottom:12px">${title}</div><div style="display:flex;gap:22px;align-items:center">${[['lejos', 'Lejos del tapete'], ['cerca', 'A un día'], ['tapete', 'Día de jiu jitsu']].map(([k, n]) => `<div style="text-align:center;font-size:13px;color:#666">${f(k)}<div style="margin-top:6px">${n}</div></div>`).join('')}</div></div>`;
const items = [['1 · Paisaje impreso', 'A + D', m1()], ['2 · Disco con paisaje', 'Actual + A', m2()], ['3 · Disco impreso', 'Actual + D', m3()], ['4 · Las tres', 'Actual + A + D', m4()]];
const css = `${fonts}*{box-sizing:border-box}body{margin:0;background:#D9D9E0;font-family:Inter,sans-serif}.phone{position:relative;width:390px;height:844px;border-radius:46px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.25);border:10px solid #111;box-sizing:content-box}.cap{text-align:center;margin-top:16px}.cap b{display:block;font-size:22px}.cap span{color:#555;font-size:15px}`;
fs.writeFileSync('mezclas.html', `<!doctype html><meta charset="utf-8"><style>${css}</style><body><div style="padding:36px;width:max-content"><div style="display:flex;gap:34px">${items.map(([a, b, p]) => `<div>${p}<div class="cap"><b>${a}</b><span>${b}</span></div></div>`).join('')}</div>
<div style="display:flex;gap:18px">${strip('La escena cambia con el día: a color', (k) => disc(150, sceneColor(150, 150, k)))}${strip('La escena cambia con el día: impresa', (k) => disc(150, sceneInk(150, 150, k), P))}</div></div></body>`);
