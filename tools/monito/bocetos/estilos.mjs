// Boceto: la pantalla Hoy en cinco estilos (actual, paisaje, horizonte, mascota, póster). Uso: node estilos.mjs → estilos.html (copia antes tools/marca/hoy.png como actual.png). No lo usa la app.
import fs from 'node:fs';
import { body } from './cuerpo.mjs';
const FONT = new URL('../../../node_modules/@expo-google-fonts/inter', import.meta.url).pathname;
const ff = (w, p) => `@font-face{font-family:Inter;font-weight:${w};src:url("file://${FONT}/${p}")}`;
const fonts = ff(400, '400Regular/Inter_400Regular.ttf') + ff(500, '500Medium/Inter_500Medium.ttf') + ff(600, '600SemiBold/Inter_600SemiBold.ttf') + ff(700, '700Bold/Inter_700Bold.ttf') + ff(800, '800ExtraBold/Inter_800ExtraBold.ttf') + ff(900, '900Black/Inter_900Black.ttf');

const T = { date: 'Lunes 30 de noviembre', toca: 'Hoy toca', dia: 'Día A · Empuje', why: 'Ayer rodaste fuerte. Hoy pecho y hombro, sin llegar al fallo.', manana: 'Salir de la montada.', btn: 'Empezar entreno' };
const week = [['L', 'done', 0.2], ['M', 'done', 0.5], ['M', 'rest'], ['J', 'done', 1], ['V', 'done', 0.6], ['S', 'today', 0.4], ['D', 'plan', 1]];
const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
const tone = (u) => (u <= 0.5 ? mix('#0F62F5', '#4E46EA', u * 2) : mix('#4E46EA', '#7A32E0', (u - 0.5) * 2));
let uid = 0;

const status = (c) => `<div style="height:47px;display:flex;justify-content:space-between;align-items:center;padding:0 26px;font-weight:600;font-size:15px;color:${c}"><span>9:41</span><span style="letter-spacing:2px">▂▄▆ ◉ ▭</span></div>`;
const tabbar = (bg, fg, acc, border = 'transparent') => `<div style="position:absolute;left:16px;right:16px;bottom:22px;display:flex;gap:10px;align-items:center">
<div style="flex:1;height:62px;border-radius:31px;background:${bg};border:1px solid ${border};box-shadow:0 6px 20px rgba(0,0,0,.12);display:flex;justify-content:space-around;align-items:center;font-size:11px;font-weight:600;color:${fg}">
<span style="color:${acc}">● Hoy</span><span>▦ Diario</span><span>◍ Tú</span></div>
<div style="width:62px;height:62px;border-radius:31px;background:${bg};border:1px solid ${border};box-shadow:0 6px 20px rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;font-size:30px;color:${fg}">+</div></div>`;
const phone = (inner, bg) => `<div class="phone" style="background:${bg}">${inner}</div>`;

// Sellos simples: un punto por día con el color de la cercanía.
const dots = (fg, muted, ring) => `<div style="display:flex;justify-content:space-between;margin:14px 0 0">${week.map(([d, s, n]) => `<div style="text-align:center;font-size:12px;font-weight:600;color:${s === 'today' ? tone(n) : muted}">${d}<div style="margin-top:6px;width:36px;height:36px;border-radius:18px;${s === 'done' ? `background:linear-gradient(160deg,${mix(tone(n), '#ffffff', 0.25)},${tone(n)})` : s === 'today' ? `border:2.5px solid ${tone(n)};box-sizing:border-box` : s === 'plan' ? `border:2px solid ${mix(tone(n), ring, 0.5)};box-sizing:border-box` : `background:${ring}`}"></div></div>`).join('')}</div>`;

// ── A · Paisaje ─────────────────────────────────────────────────────────────
function paisaje() {
  const id = `p${uid++}`;
  const sky = ['#2B1E6E', '#7A3BB5', '#F0789A', '#FFC48A'];
  const layers = ['#B5578F', '#8A3F86', '#5E2C74', '#341C55'];
  const ridge = (y, amp, seed, col) => { let d = `M0,${y}`; for (let x = 0; x <= 390; x += 26) d += `L${x},${(y - amp * (0.5 + 0.5 * Math.sin(x * 0.021 + seed) * Math.cos(x * 0.013 + seed * 2))).toFixed(1)}`; return `<path d="${d}L390,420L0,420Z" fill="${col}"/>`; };
  const walker = body({ view: 'side', facing: 1, root: [100, 93], spine: [178, 180, 182], neckA: 182, armF: [-24, -14], armB: [26, 34], legF: [-20, -4, 90], legB: [22, 6, 90] }, { main: '#170F2E', back: '#170F2E' });
  const svg = `<svg width="390" height="420" viewBox="0 0 390 420"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">${sky.map((c, i) => `<stop offset="${[0, 0.4, 0.72, 0.9][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.13 0"/></filter>
<radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE7B0" stop-opacity=".9"/><stop offset="1" stop-color="#FFE7B0" stop-opacity="0"/></radialGradient></defs>
<rect width="390" height="420" fill="url(#${id}s)"/><circle cx="250" cy="250" r="120" fill="url(#${id}g)"/><circle cx="250" cy="250" r="40" fill="#FFE9BE"/>
${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${40 + i * 61 % 330}" cy="${70 + (i * 37) % 90}" r="1.2" fill="#fff" opacity=".7"/>`).join('')}
${ridge(275, 60, 1, layers[0])}${ridge(305, 50, 3, layers[1])}${ridge(340, 42, 5, layers[2])}
<path d="M0,372 C90,350 200,352 270,338 C320,330 360,334 390,340 L390,420 L0,420Z" fill="${layers[3]}"/>
<g transform="translate(286 296)" fill="#170F2E"><rect x="0" y="16" width="56" height="30"/><path d="M-6,18 L28,0 L62,18Z"/><rect x="24" y="30" width="9" height="16" fill="#FFB36B" opacity=".9"/><rect x="8" y="24" width="8" height="6" fill="#FFB36B" opacity=".7"/><rect x="41" y="24" width="8" height="6" fill="#FFB36B" opacity=".7"/></g>
<g transform="translate(196 300) scale(0.3) translate(-100 -100)">${walker}</g>
<path d="M120,120 q5,-4 10,0 q5,-4 10,0" stroke="#2B1E4E" stroke-width="1.6" fill="none"/><path d="M150,100 q4,-3 8,0 q4,-3 8,0" stroke="#2B1E4E" stroke-width="1.4" fill="none"/>
<rect width="390" height="420" filter="url(#${id}n)"/></svg>`;
  return phone(`<div style="position:absolute;inset:0 0 auto 0;height:420px">${svg}</div>
<div style="position:relative;color:#fff">${status('#fff')}<div style="padding:6px 22px"><div style="font-size:15px;font-weight:600;opacity:.85">${T.date}</div><div style="font-size:36px;font-weight:800;letter-spacing:-.5px">Hoy</div></div></div>
<div style="position:absolute;top:388px;left:0;right:0;bottom:0;background:#fff;border-radius:28px 28px 0 0;padding:6px 22px">
${dots('#111', '#8E8E93', '#ECECF1')}
<div style="margin-top:22px;color:#5B3FD9;font-weight:600;font-size:15px">${T.toca}</div><div style="font-size:30px;font-weight:800;letter-spacing:-.4px;margin-top:2px">${T.dia}</div>
<div style="color:#6B6B72;font-size:16px;line-height:1.35;margin-top:6px">${T.why}</div>
<div style="margin-top:18px;height:52px;border-radius:26px;background:#5B3FD9;color:#fff;font-weight:700;font-size:17px;display:flex;align-items:center;justify-content:center">${T.btn}</div></div>
${tabbar('#fff', '#111', '#5B3FD9')}`, '#fff');
}

// ── B · Horizonte ───────────────────────────────────────────────────────────
function horizonte() {
  const id = `h${uid++}`;
  const fig = body({ view: 'side', facing: 1, root: [100, 93], spine: [178, 180, 182], neckA: 182, armF: [-6, 4], armB: [6, 12], legF: [-3, 0], legB: [4, 2] }, { main: '#05040C', back: '#05040C' });
  const svg = `<svg width="390" height="330" viewBox="0 0 390 330"><defs>
<radialGradient id="${id}a" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#B583FF" stop-opacity=".95"/><stop offset=".45" stop-color="#7A32E0" stop-opacity=".6"/><stop offset="1" stop-color="#0B0A14" stop-opacity="0"/></radialGradient>
<linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A1730"/><stop offset="1" stop-color="#0B0A14"/></linearGradient>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.08 0"/></filter></defs>
<rect width="390" height="330" fill="#0B0A14"/>
${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 97) % 390}" cy="${(i * 53) % 150 + 8}" r="${i % 3 ? 0.8 : 1.3}" fill="#fff" opacity="${0.25 + (i % 4) * 0.15}"/>`).join('')}
<ellipse cx="195" cy="262" rx="300" ry="120" fill="url(#${id}a)"/>
<ellipse cx="195" cy="600" rx="420" ry="338" fill="url(#${id}p)"/><ellipse cx="195" cy="600" rx="420" ry="338" fill="none" stroke="#E2C9FF" stroke-opacity=".85" stroke-width="1.6"/>
<g transform="translate(292 265.5) scale(0.17) translate(-100 -166)">${fig}</g>
<rect width="390" height="330" filter="url(#${id}n)"/></svg>`;
  return phone(`<div style="position:absolute;top:0;left:0;right:0">${svg}</div><div style="position:relative;color:#fff">${status('#fff')}
<div style="padding:4px 22px"><div style="font-size:15px;color:#9B98B5;font-weight:500">${T.date}</div><div style="font-size:34px;font-weight:700">Hoy</div></div>
<div style="text-align:center;margin-top:70px"><div style="font-size:12px;letter-spacing:2.5px;color:#C9A2FF;font-weight:600">MAÑANA RUEDAS</div><div style="font-size:52px;font-weight:300;letter-spacing:-1px;margin-top:2px">Día A</div><div style="font-size:15px;color:#B9B6D3">Empuje · 45 min · suave</div></div></div>
<div style="position:absolute;top:338px;left:16px;right:16px">
<div style="background:#16141F;border-radius:22px;padding:4px 16px 16px">${dots('#fff', '#77738F', '#24212F')}</div>
<div style="background:#16141F;border-radius:22px;padding:16px;margin-top:10px;color:#D8D6E8;font-size:15px;line-height:1.4">${T.why}<div style="margin-top:10px;font-size:12px;letter-spacing:1.5px;color:#C9A2FF;font-weight:600">MAÑANA EN EL TAPETE</div><div style="color:#fff">${T.manana}</div></div>
<div style="margin-top:14px;height:52px;border-radius:26px;background:#F1EEFF;color:#0B0A14;font-weight:700;font-size:17px;display:flex;align-items:center;justify-content:center">${T.btn}</div></div>
${tabbar('#1C1A27', '#E6E4F2', '#C9A2FF', '#2A2738')}`, '#0B0A14');
}

// ── C · Mascota: el disco ───────────────────────────────────────────────────
function mascota() {
  const id = `m${uid++}`; const INK = '#17142B';
  const svg = `<svg width="346" height="300" viewBox="0 0 346 300"><defs><linearGradient id="${id}d" x1=".3" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#9C8CFF"/><stop offset="1" stop-color="#4E46EA"/></linearGradient></defs>
<ellipse cx="173" cy="272" rx="78" ry="9" fill="#000" opacity=".08"/>
<path d="M150,214 C146,236 140,250 132,262" stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M196,214 C200,236 208,250 216,262" stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"/>
<path d="M150,214 C146,236 140,250 132,262" stroke="#4E46EA" stroke-width="7.5" stroke-linecap="round" fill="none"/><path d="M196,214 C200,236 208,250 216,262" stroke="#4E46EA" stroke-width="7.5" stroke-linecap="round" fill="none"/>
<ellipse cx="124" cy="266" rx="17" ry="9" fill="#fff" stroke="${INK}" stroke-width="3"/><ellipse cx="224" cy="266" rx="17" ry="9" fill="#fff" stroke="${INK}" stroke-width="3"/>
<path d="M104,150 C80,150 70,120 76,96" stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M104,150 C80,150 70,120 76,96" stroke="#4E46EA" stroke-width="7.5" stroke-linecap="round" fill="none"/>
<rect x="52" y="78" width="48" height="8" rx="4" fill="${INK}"/><rect x="46" y="66" width="12" height="32" rx="4" fill="${INK}"/><rect x="94" y="66" width="12" height="32" rx="4" fill="${INK}"/><circle cx="76" cy="90" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/>
<path d="M242,152 C262,160 270,176 266,192" stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M242,152 C262,160 270,176 266,192" stroke="#4E46EA" stroke-width="7.5" stroke-linecap="round" fill="none"/><circle cx="265" cy="196" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/>
<circle cx="173" cy="142" r="78" fill="url(#${id}d)" stroke="${INK}" stroke-width="4"/><circle cx="173" cy="142" r="60" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="5"/>
<circle cx="173" cy="142" r="16" fill="#3A33B8" stroke="${INK}" stroke-width="3"/>
<ellipse cx="150" cy="120" rx="9" ry="12" fill="#fff" stroke="${INK}" stroke-width="2.5"/><ellipse cx="196" cy="120" rx="9" ry="12" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="152" cy="123" r="4.5" fill="${INK}"/><circle cx="198" cy="123" r="4.5" fill="${INK}"/>
<path d="M138,103 L160,108" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><path d="M208,103 L186,108" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
<path d="M163,172 Q173,180 183,172" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" fill="none"/></svg>`;
  return phone(`${status('#111')}<div style="padding:4px 22px"><div style="font-size:15px;color:#8E8E93;font-weight:600">${T.date}</div><div style="font-size:34px;font-weight:800">Hoy</div>
${dots('#111', '#8E8E93', '#ECECF1')}
<div style="margin:8px -2px 0;display:flex;justify-content:center">${svg}</div>
<div style="background:#F4F2FF;border-radius:20px;padding:14px 16px;margin-top:-6px"><div style="color:#4E46EA;font-weight:700;font-size:14px">${T.toca}</div><div style="font-size:26px;font-weight:800;margin-top:2px">${T.dia}</div><div style="color:#6B6B72;font-size:15px;line-height:1.35;margin-top:4px">${T.why}</div></div>
<div style="margin-top:14px;height:52px;border-radius:26px;background:#4E46EA;color:#fff;font-weight:700;font-size:17px;display:flex;align-items:center;justify-content:center">${T.btn}</div></div>
${tabbar('#fff', '#111', '#4E46EA')}`, '#fff');
}

// ── D · Póster ──────────────────────────────────────────────────────────────
function poster() {
  const id = `q${uid++}`; const P = '#4B2FD1', O = '#FF5A36', PAPER = '#F2EADB';
  const pose = { view: 'front', root: [100, 98], torso: 180, armF: [164, 180], armB: [-164, -180], grip: true, legF: [8, 0, 0], legB: [-8, 0, 0] };
  const fig = (c) => body(pose, { main: c, back: c });
  const bar = (c) => `<rect x="30" y="16" width="140" height="5" rx="2" fill="${c}"/><rect x="34" y="2" width="11" height="33" rx="2" fill="${c}"/><rect x="155" y="2" width="11" height="33" rx="2" fill="${c}"/>`;
  const svg = `<svg width="346" height="400" viewBox="0 0 346 400"><defs>
<pattern id="${id}h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="3" cy="3" r="1.6" fill="${O}"/></pattern>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0.22 0"/></filter></defs>
<rect width="346" height="400" rx="6" fill="${PAPER}"/>
<circle cx="236" cy="132" r="100" fill="url(#${id}h)"/>
<g style="mix-blend-mode:multiply"><g transform="translate(168 40) scale(1.42) translate(-100 -20)">${bar(O)}${fig(O)}</g></g>
<g style="mix-blend-mode:multiply"><g transform="translate(164 37) scale(1.42) translate(-100 -20)">${bar(P)}${fig(P)}</g></g>
<text x="18" y="330" font-family="Inter" font-weight="900" font-size="76" fill="${P}" letter-spacing="-3">DÍA A</text>
<text x="21" y="362" font-family="Inter" font-weight="700" font-size="17" fill="${O}" letter-spacing="5">EMPUJE · 45 MIN · SUAVE</text>
<text x="21" y="388" font-family="Inter" font-weight="600" font-size="12" fill="${P}" letter-spacing="2" opacity=".7">LUNES 30 · NOVIEMBRE · ROLAR</text>
<rect width="346" height="400" rx="6" filter="url(#${id}n)"/></svg>`;
  const stamp = (n, s) => `<div style="width:36px;height:36px;border-radius:18px;${s === 'done' ? `background:${n > 0.7 ? P : O}` : s === 'today' ? `border:2.5px solid ${P};box-sizing:border-box` : s === 'plan' ? `border:2px dashed ${P};box-sizing:border-box` : `background:#E3D9C6`}"></div>`;
  return phone(`${status('#2A1E5C')}<div style="padding:0 22px">
<div style="display:flex;justify-content:space-between;align-items:baseline"><div style="font-size:34px;font-weight:900;color:#2A1E5C;letter-spacing:-1px">Hoy</div><div style="font-size:13px;font-weight:600;color:#2A1E5C;opacity:.6">${T.date}</div></div>
<div style="display:flex;justify-content:space-between;margin:10px 0 14px">${week.map(([d, s, n]) => `<div style="text-align:center;font-size:11px;font-weight:700;color:#2A1E5C">${d}<div style="margin-top:5px">${stamp(n, s)}</div></div>`).join('')}</div>
<div style="box-shadow:0 10px 24px rgba(42,30,92,.18);border-radius:6px">${svg}</div>
<div style="margin-top:14px;color:#2A1E5C;font-size:15px;line-height:1.35">${T.why}</div>
<div style="margin-top:12px;height:52px;border-radius:26px;background:${P};color:${PAPER};font-weight:800;font-size:17px;display:flex;align-items:center;justify-content:center;letter-spacing:.3px">${T.btn.toUpperCase()}</div></div>
${tabbar(PAPER, '#2A1E5C', O, '#DCCFB8')}`, PAPER);
}

const actual = phone(`<img src="actual.png" style="width:390px;height:844px;object-fit:cover;object-position:top">`, '#fff');
const items = [['Actual', 'Cómo se ve hoy', actual], ['A · Paisaje', 'Como Alto: escena de capas, monito chiquito', paisaje()], ['B · Horizonte', 'Como Oura: oscura, el horizonte brilla', horizonte()], ['C · Mascota', 'Como Gentler: el disco con cara', mascota()], ['D · Póster', 'Cartel de pelea: papel, dos tintas', poster()]];
const css = `${fonts}*{box-sizing:border-box}body{margin:0;background:#D9D9E0;font-family:Inter,sans-serif}.phone{position:relative;width:390px;height:844px;border-radius:46px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.25);border:10px solid #111;box-sizing:content-box}
.cap{text-align:center;margin-top:16px}.cap b{display:block;font-size:22px}.cap span{color:#555;font-size:15px}`;
fs.writeFileSync('estilos.html', `<!doctype html><meta charset="utf-8"><style>${css}</style><body><div style="display:flex;gap:34px;padding:36px;width:max-content">${items.map(([a, b, p]) => `<div>${p}<div class="cap"><b>${a}</b><span>${b}</span></div></div>`).join('')}</div></body>`);
items.slice(1).forEach(([a, , p], i) => fs.writeFileSync(`solo-${i + 1}.html`, `<!doctype html><meta charset="utf-8"><style>${css}body{background:#fff}</style><body><div style="padding:20px;width:max-content">${p}</div></body>`));
