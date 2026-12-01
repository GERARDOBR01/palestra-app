// Los lugares de Rolar (decisión 0029): escenas impresas a dos tintas sobre papel. La morada es de Rolar y va en todas;
// la segunda cambia con el lugar. Cada escena es un SVG de 390 × 400 sin personaje: el monito lo pone la app encima,
// parado en `ground`, centrado en `x`. Japón, Brasil y California son de jiu jitsu; playa, Miami y azotea, de gym;
// lago y hamaca, de descanso. Arriba a la izquierda queda aire para la fecha y el «Hoy».
export const W = 390;
export const H = 400;
export const PAPER = '#F2EADB';
export const INK = '#4B2FD1';
export const DEEP = '#2A1E5C';

const f = (n) => (+n).toFixed(1);

// ── Piezas de imprenta ──────────────────────────────────────────────────────
/** Trama de puntos que crece hacia abajo, como el cielo de un cartel impreso. */
function halftone(y0, y1, ink, dens = 1, pow = 1.6, step = 6.5, w = W) {
  let d = '';
  for (let y = y0 + step / 2; y < y1; y += step) {
    for (let x = (Math.round(y / step) % 2) * (step / 2); x < w; x += step) {
      const r = step * 0.44 * Math.pow((y - y0) / (y1 - y0), pow) * dens;
      if (r > 0.3) d += `<circle cx="${f(x)}" cy="${f(y)}" r="${r.toFixed(2)}"/>`;
    }
  }
  return `<g fill="${ink}">${d}</g>`;
}
const ridge = (y, amp, seed, attrs, freq = 8, w = W, h = H) => {
  let d = `M0,${y}`;
  for (let x = 0; x <= w + 13; x += 13) d += `L${x},${f(y - amp * (0.5 + 0.5 * Math.sin((x / w) * freq + seed) * Math.cos((x / w) * 5 + seed * 2)))}`;
  return `<path d="${d}L${w},${h}L0,${h}Z" ${attrs}/>`;
};
const ground = (y, attrs) => `<path d="M0,${y} C100,${y - 10} 220,${y - 6} 300,${y - 14} C340,${y - 18} 370,${y - 14} ${W},${y - 12} L${W},${H} L0,${H}Z" ${attrs}/>`;
/** Las tintas se enciman como en la imprenta: multiplicar. */
const ink = (s) => `<g style="mix-blend-mode:multiply">${s}</g>`;
function palm(x, y, h, c, lean = 0.12) {
  const top = [x + h * lean, y - h];
  let s = `<path d="M${x - 3},${y} Q${x + h * lean * 0.3},${y - h * 0.5} ${top[0] - 1.5},${top[1]} L${top[0] + 1.5},${top[1]} Q${x + h * lean * 0.3 + 4},${y - h * 0.5} ${x + 3},${y}Z" fill="${c}"/>`;
  for (const [a, l] of [[-160, 1], [-120, 0.9], [-70, 0.95], [-20, 1], [20, 0.9], [60, 0.85], [160, 0.7], [110, 0.75]]) {
    const r = (a * Math.PI) / 180, L = h * 0.42 * l;
    const ex = top[0] + Math.cos(r) * L, ey = top[1] + Math.sin(r) * L * 0.55 + L * 0.35;
    const mx = top[0] + Math.cos(r) * L * 0.5, my = top[1] + Math.sin(r) * L * 0.4 - 4;
    s += `<path d="M${f(top[0])},${f(top[1])} Q${f(mx)},${f(my - 5)} ${f(ex)},${f(ey)} Q${f(mx)},${f(my + 2)} ${f(top[0])},${f(top[1] + 2)}Z" fill="${c}"/>`;
  }
  return s;
}
function pine(x, y, h, c) {
  let s = `<rect x="${x - 2}" y="${y - h * 0.2}" width="4" height="${h * 0.2}" fill="${c}"/>`;
  for (let k = 0; k < 3; k++) {
    const top = y - h + k * h * 0.25, bw = h * (0.22 + k * 0.1);
    s += `<path d="M${x},${top} L${x + bw},${top + h * 0.42} L${x - bw},${top + h * 0.42}Z" fill="${c}"/>`;
  }
  return s;
}

// ── Los lugares ─────────────────────────────────────────────────────────────
export const SCENES = [
  {
    id: 'japon', kind: 'bjj', name: 'Japón', spot: '#E5352B', ground: 368, x: 196,
    draw(S) {
      let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(60, 330, S, 0.55, 1.8)}<circle cx="248" cy="150" r="62" fill="${S}"/>`;
      s += ink(
        `<path d="M40,300 L150,170 Q160,160 170,170 L290,300Z" fill="${INK}" fill-opacity=".35"/><path d="M128,196 L150,170 Q160,160 170,170 L192,196 L180,190 L170,200 L160,188 L150,201 L140,190Z" fill="${PAPER}"/>` +
          ridge(300, 30, 2, `fill="${INK}" fill-opacity=".5"`) + ground(352, `fill="${INK}"`) +
          `<g fill="${INK}"><rect x="62" y="232" width="9" height="90"/><rect x="128" y="232" width="9" height="90"/><path d="M44,226 Q100,216 156,226 L158,234 Q100,225 42,234Z"/><rect x="54" y="244" width="92" height="7"/></g>` +
          `<g fill="${INK}"><rect x="262" y="268" width="96" height="62"/><path d="M244,272 Q310,236 376,272 L364,272 Q310,250 256,272Z"/><path d="M258,256 Q310,228 362,256 L362,262 Q310,240 258,262Z"/><rect x="298" y="290" width="22" height="40" fill="${S}"/></g>`,
      );
      // La rama de cerezo, arriba a la derecha.
      s += `<g transform="translate(390 18) scale(-1 1)"><path d="M0,40 Q60,60 120,52 Q150,48 172,60" stroke="${DEEP}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M70,52 Q90,72 84,92" stroke="${DEEP}" stroke-width="3" fill="none"/>`;
      for (const [x, y] of [[20, 46], [40, 58], [64, 50], [88, 60], [110, 48], [132, 58], [156, 52], [82, 88], [96, 76], [50, 70], [168, 66]]) s += `<circle cx="${x}" cy="${y}" r="6" fill="${S}" opacity=".9"/><circle cx="${x}" cy="${y}" r="2" fill="${PAPER}"/>`;
      return s + '</g>';
    },
  },
  {
    id: 'brasil', kind: 'bjj', name: 'Brasil', spot: '#F2A900', ground: 368, x: 200,
    draw(S) {
      let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(40, 300, S, 0.7, 1.4)}<circle cx="300" cy="120" r="44" fill="${S}"/>`;
      const waves = (ys, stroke, sw, op = 1) => ys.map((y) => `<path d="M-10,${y} q20,-12 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0" stroke="${stroke}" stroke-opacity="${op}" stroke-width="${sw}" fill="none"/>`).join('');
      s += ink(
        `<path d="M-10,290 Q20,150 70,150 Q110,150 120,290Z" fill="${INK}" fill-opacity=".55"/><path d="M100,290 Q118,215 142,215 Q162,215 170,290Z" fill="${INK}" fill-opacity=".55"/>` +
          `<path d="M200,290 L268,178 Q276,168 284,178 L360,290Z" fill="${INK}" fill-opacity=".4"/><g fill="${INK}"><rect x="274.5" y="150" width="5" height="28"/><rect x="264" y="158" width="26" height="4.5" rx="2"/><circle cx="277" cy="147" r="3.4"/></g>` +
          `<rect y="288" width="${W}" height="30" fill="${INK}" fill-opacity=".25"/>` + waves([296, 304, 312], INK, 1.5, 0.5) +
          `<rect y="318" width="${W}" height="82" fill="${INK}"/>` + waves([326, 342, 358, 374, 390], PAPER, 5) +
          palm(36, 318, 120, INK, 0.18) + palm(358, 318, 140, INK, -0.12),
      );
      return s;
    },
  },
  {
    id: 'california', kind: 'bjj', name: 'California', spot: '#FF6A2B', ground: 366, x: 118,
    draw(S) {
      let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(50, 290, S, 0.8, 1.5)}<circle cx="110" cy="190" r="50" fill="${S}"/>`;
      s += ink(
        ridge(250, 40, 4, `fill="${INK}" fill-opacity=".3"`, 5) + ridge(275, 26, 1, `fill="${INK}" fill-opacity=".45"`, 6) +
          [60, 160, 330, 372].map((x, i) => palm(x, 300, 150 + (i % 2) * 30, INK, 0.05)).join('') +
          `<path d="M0,150 Q120,176 240,156 T${W},160" stroke="${DEEP}" stroke-width="1.2" fill="none"/><rect x="236" y="146" width="4" height="154" fill="${INK}"/><rect x="226" y="150" width="24" height="3" fill="${INK}"/>` +
          `<g fill="${INK}"><rect x="180" y="250" width="200" height="60"/><rect x="172" y="244" width="216" height="9"/></g>` +
          `<rect x="196" y="258" width="168" height="22" fill="${PAPER}"/><text x="280" y="275" text-anchor="middle" font-family="Inter" font-weight="900" font-size="16" letter-spacing="3" fill="${S}">JIU JITSU</text>` +
          `<rect x="200" y="286" width="40" height="24" fill="${S}"/><rect x="282" y="286" width="40" height="24" fill="${S}"/><rect x="332" y="286" width="40" height="24" fill="${S}"/>` +
          ground(350, `fill="${INK}"`) + `<g fill="${PAPER}" opacity=".7">${[30, 90, 150, 210, 270, 330].map((x) => `<rect x="${x}" y="372" width="28" height="3"/>`).join('')}</g>`,
      );
      return s;
    },
  },
  {
    id: 'playa', kind: 'gym', name: 'Playa', spot: '#FF5A7A', ground: 372, x: 200,
    draw(S) {
      let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(40, 230, S, 0.75, 1.5)}<path d="M150,230 A70,70 0 0 1 290,230Z" fill="${S}"/>`;
      s += ink(
        `<rect y="230" width="${W}" height="60" fill="${INK}" fill-opacity=".35"/>` + [242, 254, 266, 278].map((y, i) => `<rect x="${150 + i * 8}" y="${y}" width="${140 - i * 16}" height="3" fill="${S}"/>`).join('') +
          `<path d="M0,292 C120,282 260,286 ${W},280 L${W},${H} L0,${H}Z" fill="${INK}" fill-opacity=".2"/>` + halftone(300, 400, INK, 0.6, 0.8, 7) +
          `<g fill="${INK}"><rect x="22" y="196" width="6" height="140"/><rect x="104" y="196" width="6" height="140"/><rect x="16" y="196" width="100" height="6" rx="3"/><rect x="58" y="236" width="5" height="100"/><rect x="40" y="236" width="40" height="5"/>` +
          `<rect x="300" y="318" width="70" height="7" rx="3"/><rect x="306" y="324" width="5" height="16"/><rect x="360" y="324" width="5" height="16"/><rect x="290" y="276" width="5" height="60"/><rect x="375" y="276" width="5" height="60"/><rect x="282" y="282" width="106" height="4"/><rect x="284" y="268" width="9" height="30" rx="2"/><rect x="377" y="268" width="9" height="30" rx="2"/></g>` +
          `<g fill="${INK}"><rect x="318" y="150" width="34" height="22"/><path d="M312,150 L335,136 L358,150Z"/><rect x="320" y="172" width="4" height="60"/><rect x="346" y="172" width="4" height="60"/><path d="M320,200 L350,230 M350,200 L320,230" stroke="${INK}" stroke-width="3"/></g>` +
          palm(150, 300, 170, INK, 0.1) + palm(250, 300, 140, INK, -0.14),
      );
      return s;
    },
  },
  {
    id: 'miami', kind: 'gym', name: 'Miami', spot: '#FF3FA4', ground: 370, x: 214,
    draw(S) {
      let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(40, 240, S, 0.8, 1.3)}<circle cx="310" cy="96" r="40" fill="${S}"/>`;
      const deco = (x, w, h, base, steps, tint) => {
        let d = `<g fill="${INK}" fill-opacity="${tint}"><rect x="${x}" y="${base - h}" width="${w}" height="${h}"/>`;
        for (let i = 0; i < steps; i++) d += `<rect x="${x + w * 0.15 * (i + 1)}" y="${base - h - 10 * (i + 1)}" width="${w * (1 - 0.3 * (i + 1))}" height="10.5"/>`;
        d += '</g>';
        for (let y = base - h + 14; y < base - 8; y += 16) d += `<rect x="${x + 6}" y="${y}" width="${w - 12}" height="3" fill="${PAPER}" opacity=".85"/>`;
        return d;
      };
      s += ink(
        deco(150, 80, 110, 300, 2, 0.45) + deco(236, 70, 150, 300, 3, 0.6) + deco(310, 90, 90, 300, 1, 0.4) +
          `<path d="M150,300 L150,248 A40,40 0 0 1 190,208 L190,300Z" fill="${S}" opacity=".7"/>` +
          `<rect y="300" width="${W}" height="18" fill="${INK}" fill-opacity=".3"/><rect y="318" width="${W}" height="82" fill="${INK}"/>` +
          [330, 350, 370, 390].map((y) => `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${PAPER}" stroke-opacity=".25" stroke-width="1"/>`).join('') +
          `<g fill="${PAPER}" opacity=".9"><rect x="292" y="330" width="78" height="4"/><rect x="300" y="322" width="8" height="20" rx="2"/><rect x="354" y="322" width="8" height="20" rx="2"/></g>` +
          palm(40, 320, 200, INK, 0.16) + palm(120, 320, 150, INK, 0.08) + palm(360, 300, 120, INK, -0.1),
      );
      return s;
    },
  },
  {
    id: 'azotea', kind: 'gym', name: 'Azotea', spot: '#13A388', ground: 372, x: 196,
    draw(S) {
      let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(50, 300, S, 0.75, 1.5)}<circle cx="296" cy="150" r="54" fill="${S}"/>`;
      const tower = (x, y, k) => `<g fill="${INK}" fill-opacity="${k}"><path d="M${x},${y} L${x + 13},${y - 12} L${x + 26},${y}Z"/><rect x="${x + 1}" y="${y}" width="24" height="22"/><rect x="${x + 3}" y="${y + 22}" width="3" height="16"/><rect x="${x + 20}" y="${y + 22}" width="3" height="16"/></g>`;
      let back = '', front = '';
      for (const [x, w, h] of [[0, 52, 120], [56, 40, 160], [100, 62, 100], [166, 36, 140], [206, 58, 116], [268, 44, 170], [316, 74, 128]]) back += `<rect x="${x}" y="${300 - h}" width="${w}" height="${h}"/>`;
      for (const [x, w, h] of [[0, 70, 70], [74, 50, 92], [128, 80, 60], [212, 54, 84], [270, 120, 66]]) front += `<rect x="${x}" y="${300 - h}" width="${w}" height="${h}"/>`;
      let windows = '';
      for (const [x, w, h] of [[74, 50, 92], [212, 54, 84]]) for (let y = 300 - h + 10; y < 292; y += 14) for (let wx = x + 6; wx < x + w - 8; wx += 12) windows += `<rect x="${wx}" y="${y}" width="6" height="7" fill="${S}"/>`;
      s += ink(
        `<g fill="${INK}" fill-opacity=".28">${back}</g>` + tower(70, 128, 0.5) + tower(285, 118, 0.5) + `<g fill="${INK}" fill-opacity=".5">${front}</g>` + windows +
          `<rect y="300" width="${W}" height="16" fill="${INK}" fill-opacity=".75"/><rect y="316" width="${W}" height="84" fill="${INK}"/>` +
          `<path d="M0,316 L${W},316" stroke="${PAPER}" stroke-opacity=".35" stroke-width="2"/>` +
          // Lo del gym en la azotea: el rack con su barra, discos apilados y la banca.
          `<g fill="${PAPER}" opacity=".85"><rect x="24" y="262" width="5" height="70"/><rect x="92" y="262" width="5" height="70"/><rect x="18" y="262" width="85" height="5" rx="2"/><rect x="14" y="296" width="94" height="3"/><rect x="10" y="288" width="8" height="18" rx="2"/><rect x="104" y="288" width="8" height="18" rx="2"/></g>` +
          `<g fill="${PAPER}" opacity=".85"><rect x="300" y="340" width="68" height="6" rx="3"/><rect x="306" y="346" width="5" height="14"/><rect x="358" y="346" width="5" height="14"/><ellipse cx="274" cy="356" rx="14" ry="4"/><ellipse cx="274" cy="350" rx="12" ry="3.5"/><ellipse cx="274" cy="345" rx="10" ry="3"/></g>` +
          // Las luces colgadas
          `<path d="M0,214 Q100,236 200,222 T${W},226" stroke="${DEEP}" stroke-width="1.2" fill="none"/>` + [24, 62, 100, 138, 176, 214, 252, 290, 328, 366].map((x, i) => `<circle cx="${x}" cy="${222 + Math.sin(i) * 5 + (i < 5 ? 6 : 2)}" r="3.2" fill="${S}"/>`).join(''),
      );
      return s;
    },
  },
  {
    id: 'lago', kind: 'rest', name: 'Lago', spot: '#2F95D0', ground: 370, x: 160,
    draw(S) {
      let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(40, 260, S, 0.6, 1.7)}<circle cx="290" cy="186" r="40" fill="${S}"/>`;
      s += ink(
        `<path d="M-20,262 L80,170 L140,222 L210,150 L330,262Z" fill="${INK}" fill-opacity=".3"/><path d="M180,262 L300,186 L410,262Z" fill="${INK}" fill-opacity=".42"/>` +
          `<rect y="262" width="${W}" height="70" fill="${INK}" fill-opacity=".22"/>` + [270, 280, 290, 300, 310].map((y, i) => `<rect x="${250 + i * 6}" y="${y}" width="${80 - i * 12}" height="3" fill="${S}"/>`).join('') +
          [282, 296, 310].map((y) => `<rect x="${20 + (y % 3) * 30}" y="${y}" width="60" height="2" fill="${PAPER}" opacity=".6"/>`).join('') +
          `<g fill="${INK}"><rect x="40" y="304" width="110" height="6"/><rect x="58" y="310" width="4" height="20"/><rect x="130" y="310" width="4" height="20"/></g>` +
          pine(20, 340, 120, INK) + pine(60, 336, 90, INK) + pine(352, 336, 130, INK) +
          `<g fill="${INK}"><rect x="250" y="300" width="60" height="38"/><path d="M242,302 L280,276 L318,302Z"/><rect x="274" y="316" width="12" height="22" fill="${S}"/></g>` +
          ground(352, `fill="${INK}"`),
      );
      return s;
    },
  },
  {
    id: 'hamaca', kind: 'rest', name: 'Hamaca', spot: '#FF9A3C', ground: 372, x: 210,
    draw(S) {
      let s = `<rect width="${W}" height="${H}" fill="${PAPER}"/>${halftone(40, 240, S, 0.7, 1.5)}<path d="M200,240 A62,62 0 0 1 324,240Z" fill="${S}"/>`;
      s += ink(
        `<rect y="240" width="${W}" height="54" fill="${INK}" fill-opacity=".3"/>` + [250, 262, 274].map((y, i) => `<rect x="${206 + i * 10}" y="${y}" width="${112 - i * 20}" height="3" fill="${S}"/>`).join('') +
          `<path d="M0,296 C120,288 260,292 ${W},286 L${W},${H} L0,${H}Z" fill="${INK}" fill-opacity=".18"/>` + halftone(300, 400, INK, 0.55, 0.8, 7) +
          palm(40, 340, 210, INK, 0.12) + palm(160, 336, 190, INK, -0.06) +
          `<path d="M66,180 Q110,250 166,182" stroke="${INK}" stroke-width="2" fill="none"/><path d="M70,190 Q110,262 162,192 L160,198 Q110,272 72,198Z" fill="${INK}"/>` +
          `<g fill="${INK}"><rect x="300" y="300" width="4" height="56"/><path d="M262,304 Q302,272 342,304Z"/><rect x="286" y="340" width="34" height="18" rx="3"/></g>`,
      );
      return s;
    },
  },
];

/** El atardecer en un disco (para el estilo «Atardecer» y las pantallas que no son Hoy): cuadrado de 300. */
export const SUNSET = {
  id: 'atardecer', size: 300, spot: '#FF5A36', ground: 236, x: 150,
  draw(S) {
    const w = 300, h = 300;
    return `<rect width="${w}" height="${h}" fill="${PAPER}"/>${halftone(20, 210, S, 0.85, 1.4, 6, w)}<circle cx="190" cy="150" r="46" fill="${S}"/>` +
      ink(ridge(170, 26, 1, `fill="${INK}" fill-opacity=".22"`, 8, w, h) + ridge(190, 22, 3, `fill="${INK}" fill-opacity=".38"`, 8, w, h) + ridge(212, 16, 5, `fill="${INK}" fill-opacity=".6"`, 8, w, h) +
        `<rect y="232" width="${w}" height="${h - 232}" fill="${INK}"/>`);
  },
};
