// Personas planas para la app: de las pasadas de identidad y sombra a trazos vectoriales enteros (décimas de punto).
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import potrace from 'potrace';
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const IDS = ['bg', 'skin', 'hair', 'tee', 'shorts', 'sock', 'shoe', 'sole', 'jacket', 'pants', 'lapel', 'belt', 'prop', 'plate'];
// El orden en que se pintan: lo de abajo primero.
const ORDER = ['prop', 'skin', 'sock', 'pants', 'shorts', 'jacket', 'tee', 'lapel', 'belt', 'hair', 'shoe', 'sole'];
const trace = (png, turd, tol) => new Promise((res, rej) => potrace.trace(png, { turdSize: turd, optTolerance: tol, alphaMax: 1.25, threshold: 128 }, (e, svg) => e ? rej(e) : res(svg.match(/ d="([^"]*)"/)[1])));
/** Trazo absoluto de potrace a relativo, en décimas enteras. */
function pack(d, k) {
  const t = d.match(/[MLCZ]|-?\d+(?:\.\d+)?/gi) ?? []; let out = '', cx = 0, cy = 0, sx = 0, sy = 0, i = 0, cmd = '';
  const q = () => Math.round(Number(t[i++]) * k * 10), n = (a) => a.join(' ').replace(/ -/g, '-');
  while (i < t.length) {
    if (/[A-Z]/i.test(t[i])) cmd = t[i++].toUpperCase();
    if (cmd === 'Z') { out += 'z'; cx = sx; cy = sy; continue; }
    if (cmd === 'M') { const x = q(), y = q(); out += 'M' + n([x, y]); cx = sx = x; cy = sy = y; cmd = 'L'; }
    else if (cmd === 'L') { const x = q(), y = q(); if (x !== cx || y !== cy) out += 'l' + n([x - cx, y - cy]); cx = x; cy = y; }
    else { const a = [q(), q(), q(), q(), q(), q()]; out += 'c' + n(a.map((v, j) => v - (j % 2 ? cy : cx))); cx = a[4]; cy = a[5]; }
  }
  return out;
}
function dilate(src, W, H, r) {
  const tmp = new Uint8Array(W * H), out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) { let last = -1e9; for (let x = 0; x < W; x++) { if (src[y * W + x]) last = x; if (x - last <= r) tmp[y * W + x] = 1; } last = 1e9; for (let x = W - 1; x >= 0; x--) { if (src[y * W + x]) last = x; if (last - x <= r) tmp[y * W + x] = 1; } }
  for (let x = 0; x < W; x++) { let last = -1e9; for (let y = 0; y < H; y++) { if (tmp[y * W + x]) last = y; if (y - last <= r) out[y * W + x] = 1; } last = 1e9; for (let y = H - 1; y >= 0; y--) { if (tmp[y * W + x]) last = y; if (last - y <= r) out[y * W + x] = 1; } }
  return out;
}
async function maskPath(b, W, H, k, { blur = 1.1, turd = 50, tol = 0.8 } = {}) {
  let any = false; const buf = Buffer.alloc(W * H); for (let i = 0; i < W * H; i++) { buf[i] = b[i] ? 0 : 255; if (b[i]) any = true; }
  if (!any) return '';
  const png = await sharp(buf, { raw: { width: W, height: H, channels: 1 } }).blur(blur).png().toBuffer();
  return pack(await trace(png, turd, tol), k);
}
async function frame(idPng, shPng, vw) {
  const { data, info } = await sharp(idPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, k = vw / W;
  const ids = new Uint8Array(W * H); const seen = new Set();
  for (let i = 0; i < W * H; i++) { ids[i] = data[i * 4 + 3] > 128 ? data[i * 4] : 0; if (ids[i]) seen.add(ids[i]); }
  const rank = (id) => (id >> 4) * 100 + ORDER.indexOf(IDS[id % 16]);
  const list = [...seen].filter((id) => ORDER.includes(IDS[id % 16])).sort((a, b) => rank(a) - rank(b)), out = [];
  for (let n = 0; n < list.length; n++) {
    const id = list[n], m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) m[i] = ids[i] === id ? 1 : 0;
    const later = new Set(list.slice(n + 1)); if (later.size) { const g = dilate(m, W, H, 4); for (let i = 0; i < W * H; i++) if (g[i] && later.has(ids[i])) m[i] = 1; }
    const d = await maskPath(m, W, H, k); if (d) out.push([IDS[id % 16] + (id >> 4 ? '2' : ''), d]);
  }
  const sh = await sharp(shPng).resize(W, H).ensureAlpha().raw().toBuffer(), s = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) s[i] = ids[i] && IDS[ids[i] % 16] !== 'prop' && sh[i * 4] < 0.5 * 255 ? 1 : 0;
  const d = await maskPath(s, W, H, k, { blur: 3, turd: 180, tol: 1.3 }); if (d) out.push(['shade', d]);
  return { layers: out, ids, W, H, k };
}
const meta = JSON.parse(fs.readFileSync('meta.json', 'utf8')), N = JSON.parse(fs.readFileSync('flat-n.json', 'utf8'));
const r1 = (x) => Math.round(x * 10) / 10;
const only = process.argv[3]?.split(',');
for (const p of Object.keys(N)) {
  if (only && !only.includes(p)) continue;
  const n = N[p], frames = []; for (let i = 0; i < n; i++) frames.push((await frame(`fl/id-${p}-${String(i).padStart(2, '0')}.png`, `fl/sh-${p}-${String(i).padStart(2, '0')}.png`, 390)).layers);
  const loop = p === 'tie' || p === 'rest', at = (i) => { const u = (loop ? 0 : i / (n - 1)) * 23, a = Math.floor(u), b = Math.min(23, a + 1), f = u - a, A = meta[p].all; return [r1(A[a][0] + (A[b][0] - A[a][0]) * f), r1(A[a][1] + (A[b][1] - A[a][1]) * f)]; };
  const o = { loop, r: r1(meta[p].a[2]), disc: frames.map((_, i) => at(i)), frames };
  fs.writeFileSync(path.join(OUT, p + '.json'), JSON.stringify(o)); console.log(p, n, Math.round(JSON.stringify(o).length / 1024) + 'KB', Math.round(JSON.stringify(frames[0]).length / 1024 * 10) / 10 + 'KB/cuadro');
}
if (!only || only.includes('body')) {
  const body = {};
  for (const vw of ['front', 'back']) {
    const f = await frame(`fl/id-body-${vw}.png`, `fl/sh-body-${vw}.png`, 190), all = new Uint8Array(f.W * f.H); for (let i = 0; i < all.length; i++) all[i] = f.ids[i] ? 1 : 0;
    const zones = {};
    for (const [es, z] of [['pierna', 'legs'], ['empuje', 'push'], ['espalda', 'pull'], ['agarre', 'grip'], ['abdomen', 'core'], ['cuello', 'neck']]) {
      const a = await sharp(`st/zone-${vw}-${es}.png`).resize(f.W, f.H).ensureAlpha().raw().toBuffer(), m = new Uint8Array(f.W * f.H); for (let i = 0; i < m.length; i++) m[i] = a[i * 4 + 3] > 128 ? 1 : 0;
      const d = await maskPath(m, f.W, f.H, f.k, { blur: 3, turd: 600, tol: 1.2 }); if (d) zones[z] = d;
    }
    const hair = f.layers.find((l) => l[0] === 'hair')?.[1] ?? '', shade = f.layers.find((l) => l[0] === 'shade')?.[1] ?? '';
    body[vw] = { sil: await maskPath(all, f.W, f.H, f.k), hair, shade, zones };
  }
  fs.writeFileSync(path.join(OUT, 'body.json'), JSON.stringify(body)); console.log('body', Math.round(JSON.stringify(body).length / 1024) + 'KB');
}
