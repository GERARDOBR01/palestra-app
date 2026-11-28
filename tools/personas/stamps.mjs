// Sellos (siluetas simples para 40 puntos) e íconos del disco.
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import potrace from 'potrace';
const OUT = process.argv[2], IMG = process.argv[3];
const IDS = ['bg', 'skin', 'hair', 'tee', 'shorts', 'sock', 'shoe', 'sole', 'jacket', 'pants', 'lapel', 'belt', 'prop', 'plate'];
const trace = (png) => new Promise((res, rej) => potrace.trace(png, { turdSize: 60, optTolerance: 2.2, alphaMax: 1.25, threshold: 128 }, (e, svg) => e ? rej(e) : res(svg.match(/ d="([^"]*)"/)[1])));
const meta = JSON.parse(fs.readFileSync('meta.json', 'utf8')), idle = { push: 2, pull: 16, legs: 19, tie: 0, rest: 0 }, N = { push: 20, pull: 20, legs: 20, tie: 14, rest: 10 };
const S = {};
for (const p of Object.keys(idle)) {
  const { data, info } = await sharp(`fl/id-${p}-${String(idle[p]).padStart(2, '0')}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, k = 390 / W;
  const ids = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) ids[i] = data[i * 4 + 3] > 128 ? data[i * 4] : 0;
  const path1 = async (f) => { const b = Buffer.alloc(W * H); let n = 0; for (let i = 0; i < W * H; i++) { const on = f(ids[i]); b[i] = on ? 0 : 255; n += on ? 1 : 0; } if (!n) return ''; return trace(await sharp(b, { raw: { width: W, height: H, channels: 1 } }).blur(2.6).png().toBuffer()); };
  const name = (id) => IDS[id % 16], body = (id) => id && !['prop', 'plate'].includes(name(id)), tie = p === 'tie', gym = !tie && p !== 'rest';
  const raw = { prop: await path1((id) => id && name(id) === 'prop'), a: await path1((id) => body(id) && (!tie || id >> 4 === 0)), b: tie ? await path1((id) => body(id) && id >> 4 === 1) : '' };
  const loop = p === 'tie' || p === 'rest', u = (loop ? 0 : idle[p] / (N[p] - 1)) * 23, m = meta[p].all[Math.round(u)], disc = [m[0], m[1], m[2]];
  let bx = [1e9, 1e9, -1e9, -1e9]; for (const d of Object.values(raw)) { const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map((x) => Number(x) * k); for (let i = 0; i + 1 < n.length; i += 2) bx = [Math.min(bx[0], n[i]), Math.min(bx[1], n[i + 1]), Math.max(bx[2], n[i]), Math.max(bx[3], n[i + 1])]; }
  if (gym) bx = [Math.min(bx[0], disc[0] - disc[2]), Math.min(bx[1], disc[1] - disc[2]), Math.max(bx[2], disc[0] + disc[2]), Math.max(bx[3], disc[1] + disc[2])];
  const w = bx[2] - bx[0], h = bx[3] - bx[1], z = Math.min(85 / Math.hypot(w, h), 70 / Math.max(w, h)), cx = (bx[0] + bx[2]) / 2, cy = (bx[1] + bx[3]) / 2;
  // Todo en una caja de 1000 × 1000, con enteros.
  const T = (x, y) => [Math.round((500 + (x * k - cx) * z * 10)), Math.round((500 + (y * k - cy) * z * 10))];
  const pk = (d) => { const t = d.match(/[MLC]|-?\d+(?:\.\d+)?/g) ?? []; let o = '', i = 0, c = '', px = 0, py = 0; const pt = () => T(Number(t[i++]), Number(t[i++])); while (i < t.length) { if (/[MLC]/.test(t[i])) c = t[i++]; if (c === 'M') { const [x, y] = pt(); o += (o ? 'z' : '') + `M${x} ${y}`; px = x; py = y; c = 'L'; } else if (c === 'L') { const [x, y] = pt(); o += `l${x - px} ${y - py}`; px = x; py = y; } else { const a = [pt(), pt(), pt()]; o += 'c' + a.map(([x, y]) => `${x - px} ${y - py}`).join(' ').replace(/ -/g, '-'); [px, py] = a[2]; } } return o ? o + 'z' : ''; };
  S[p] = { prop: pk(raw.prop), a: pk(raw.a), b: pk(raw.b), disc: gym ? [...T(disc[0] / k, disc[1] / k), Math.round(disc[2] * z * 10)] : null };
}
fs.writeFileSync(path.join(OUT, 'stamps.json'), JSON.stringify(S)); console.log('stamps', JSON.stringify(S).length, Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.a.length + v.b.length])));
// íconos: el disco blanco con su aro, sobre índigo
const grad = '<linearGradient id="g" x1=".35" y1="0" x2=".65" y2="1"><stop offset="0" stop-color="#8290FF"/><stop offset="1" stop-color="#4A3DEB"/></linearGradient>';
const disc = (c, r, fill, ring) => `<circle cx="${c}" cy="${c}" r="${r}" fill="${fill}"/><circle cx="${c}" cy="${c}" r="${r * .6}" fill="none" stroke="${ring}" stroke-width="${r * .115}"/><circle cx="${c}" cy="${c}" r="${r * .155}" fill="${ring}"/>`;
const svg = (s, inner, bg) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><defs>${grad}</defs>${bg ? `<rect width="${s}" height="${s}" fill="${bg}"/>` : ''}${inner}</svg>`);
const png = (name, s, inner, bg, flat) => { let x = sharp(svg(s, inner, bg)); if (flat) x = x.flatten({ background: '#4A3DEB' }).removeAlpha(); return x.png({ compressionLevel: 9 }).toFile(path.join(IMG, name)); };
await png('icon.png', 1024, disc(512, 318, '#FFFFFF', '#5A4EF0'), 'url(#g)', true);
await png('android-icon-background.png', 512, '', 'url(#g)', true);
// El primer plano de Android se recorta: el disco va dentro del 61 % central.
await png('android-icon-foreground.png', 512, disc(256, 118, '#FFFFFF', '#5A4EF0'));
const mono = `<mask id="m"><rect width="432" height="432" fill="#fff"/><circle cx="216" cy="216" r="59.4" fill="none" stroke="#000" stroke-width="11.4"/><circle cx="216" cy="216" r="15.3" fill="#000"/></mask><circle cx="216" cy="216" r="99" fill="#fff" mask="url(#m)"/>`;
await png('android-icon-monochrome.png', 432, mono);
await png('favicon.png', 48, disc(24, 15.5, '#FFFFFF', '#5A4EF0'), 'url(#g)', true);
const brand = `<mask id="m"><rect width="512" height="512" fill="#fff"/><circle cx="256" cy="256" r="138" fill="none" stroke="#000" stroke-width="27"/><circle cx="256" cy="256" r="36" fill="#000"/></mask><circle cx="256" cy="256" r="230" fill="url(#g)" mask="url(#m)"/>`;
await png('splash-icon.png', 512, brand);
