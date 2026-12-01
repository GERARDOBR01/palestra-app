// Boceto: el cuerpo de siluetas suaves (15 huesos), con ropa por parte. Lo usan estilos.mjs, mezclas.mjs y lugares.mjs. No lo usa la app.
// El cuerpo de Rolar: esqueleto de 15 huesos y siluetas suaves. Caja de 200, piso en 166.
import fs from 'node:fs';

// ── Huesos (largos fijos) ───────────────────────────────────────────────────
export const B = { pelvis: 12, abs: 14, chest: 14, neck: 7, thigh: 36, shin: 34, ankle: 4, upper: 26, fore: 23, hand: 8 };
const rad = (a) => (a * Math.PI) / 180;
const dir = (a) => [Math.sin(rad(a)), Math.cos(rad(a))]; // 0 abajo, 90 derecha, 180 arriba
const add = (p, a, l) => { const [x, y] = dir(a); return [p[0] + x * l, p[1] + y * l]; };
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// ── Perfiles: medio ancho [t, al frente, atrás] a lo largo de cada hueso ────
const PROF = {
  torsoSide: [[0, 6.5, 8.5], [0.1, 9.2, 12.6], [0.24, 8.8, 11], [0.38, 8.4, 8.4], [0.6, 11.6, 9.8], [0.76, 12.8, 10.4], [0.9, 9.4, 9.4], [1, 4.8, 5.4]],
  torsoFront: [[0, 8, 8], [0.13, 12.8, 12.8], [0.4, 10.6, 10.6], [0.6, 12.6, 12.6], [0.78, 15.6, 15.6], [0.88, 15, 15], [0.95, 10.5, 10.5], [1, 5.4, 5.4]],
  neck: [[0, 4.6, 4.6], [1, 4.2, 4.2]],
  thigh: [[0, 9, 9.6], [0.3, 9.2, 8.4], [0.75, 7, 6.6], [1, 5.7, 5.9]],
  shin: [[0, 5.7, 5.9], [0.25, 5, 7.2], [0.5, 4.4, 6], [0.85, 3.4, 3.6], [1, 3.2, 3.2]],
  upper: [[0, 6.4, 6.4], [0.25, 5.8, 6], [0.55, 5.4, 5.2], [1, 4, 4]],
  fore: [[0, 4, 4], [0.25, 4.6, 4.4], [0.7, 3.4, 3.4], [1, 2.8, 2.8]],
  hand: [[0, 2.8, 2.8], [0.45, 3.5, 3.5], [1, 2.6, 2.6]],
};
const ease = (s) => (1 - Math.cos(Math.PI * s)) / 2;
function at(prof, t, k) {
  for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) {
    const [t0, ...a] = prof[i - 1], [t1, ...b] = prof[i];
    return a[k] + (b[k] - a[k]) * ease((t - t0) / (t1 - t0));
  }
  return prof[prof.length - 1][k + 1];
}

// Curva suave cerrada por los puntos (Catmull-Rom a Bézier).
function smooth(pts) {
  const n = pts.length; const f = (v) => v.toFixed(2);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return d + 'Z';
}

// Una silueta a lo largo de una línea (uno o varios huesos), con su perfil. `ant`: hacia dónde queda el frente (+1/-1).
function along(line, prof, ant, grow = 0, caps = [true, true]) {
  // Densifica y suaviza la línea central.
  let c = [];
  for (let i = 0; i < line.length - 1; i++) for (let s = 0; s < 1; s += 0.08) c.push(lerp(line[i], line[i + 1], s));
  c.push(line[line.length - 1]);
  if (line.length > 2) c = c.map((p, i) => { const w = c.slice(Math.max(0, i - 5), i + 6); return i === 0 || i === c.length - 1 ? p : [w.reduce((s, q) => s + q[0], 0) / w.length, w.reduce((s, q) => s + q[1], 0) / w.length]; });
  const len = [0]; for (let i = 1; i < c.length; i++) len.push(len[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  const T = len[len.length - 1];
  const L = [], R = [];
  const N = 14;
  for (let j = 0; j <= N; j++) {
    const target = (T * j) / N; let i = 0; while (i < c.length - 2 && len[i + 1] < target) i++;
    const s = (target - len[i]) / (len[i + 1] - len[i] || 1); const p = lerp(c[i], c[i + 1], s);
    const dx = c[i + 1][0] - c[i][0], dy = c[i + 1][1] - c[i][1], m = Math.hypot(dx, dy) || 1;
    const n = [-dy / m, dx / m]; // normal
    const t = j / N; const front = at(prof, t, 0) + grow, back = at(prof, t, 1) + grow;
    // el frente queda del lado -n*ant
    const wl = ant > 0 ? back : front, wr = ant > 0 ? front : back;
    L.push([p[0] + n[0] * wl, p[1] + n[1] * wl]); R.push([p[0] - n[0] * wr, p[1] - n[1] * wr]);
  }
  // Puntas redondas: medio círculo de verdad entre los dos lados.
  const cap = (a, b, out) => {
    const m = lerp(a, b, 0.5); const r = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
    const v = [(a[0] - m[0]) / r, (a[1] - m[1]) / r]; const res = [];
    for (const th of [0.5, 1, 1.5].map((x) => (x * Math.PI) / 4 * 1)) {
      const k = [Math.cos(th * 1), Math.sin(th * 1)];
      res.push([m[0] + (v[0] * Math.cos(th * 2 / 1) + out[0] * Math.sin(th * 2 / 1)) * r, m[1] + (v[1] * Math.cos(th * 2 / 1) + out[1] * Math.sin(th * 2 / 1)) * r]);
    }
    return res;
  };
  const u0 = (() => { const dx = c[1][0] - c[0][0], dy = c[1][1] - c[0][1], m = Math.hypot(dx, dy); return [-dx / m, -dy / m]; })();
  const u1 = (() => { const k = c.length - 1; const dx = c[k][0] - c[k - 1][0], dy = c[k][1] - c[k - 1][1], m = Math.hypot(dx, dy); return [dx / m, dy / m]; })();
  const Rr = [...R].reverse();
  const pts = [...L, ...(caps[1] ? cap(L[N], R[N], u1) : []), ...Rr, ...(caps[0] ? cap(R[0], L[0], u0) : [])];
  return smooth(pts);
}

// ── El esqueleto puesto en pose ─────────────────────────────────────────────
export function build(p) {
  const s = p.facing ?? 1, front = p.view === 'front';
  const [a1, a2, a3] = p.spine ?? [p.torso, p.torso, p.torso];
  const root = p.root, waist = add(root, a1, B.pelvis), mid = add(waist, a2, B.abs), neck0 = add(mid, a3, B.chest);
  const nA = p.neckA ?? a3, hA = p.headA ?? nA;
  const neck1 = add(neck0, nA, B.neck);
  const head = add(add(neck1, hA, 8.5), hA - 90 * s, front ? 0 : 1.6);
  const sh = add(neck0, a3 + 180, front ? 8 : 6);
  const nrm = (q, d) => add(q, a3 + 90, d);
  const hipN = (q, d) => add(q, a1 + 90, d);
  const arm = (side, a) => { const r = front ? nrm(sh, side * 15.5) : sh; const e = add(r, a[0], B.upper), w = add(e, a[1], B.fore), h = add(w, a[2] ?? a[1], B.hand); return [r, e, w, h]; };
  const leg = (side, l) => { const r = front ? hipN(root, side * 6.8) : root; const k = add(r, l[0], B.thigh * (l[3] ?? 1)), an = add(k, l[1], B.shin * (l[4] ?? 1)); return [r, k, an, l[2] ?? 90 * s]; };
  return { p, s, front, root, waist, mid, neck0, neck1, head, hA, a3, armF: arm(-1, p.armF), armB: arm(1, p.armB), legF: leg(-1, p.legF), legB: leg(1, p.legB) };
}

// ── Pintar ───────────────────────────────────────────────────────────────────
const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
function foot(an, fa, s, c, g = 0) {
  // del tobillo: el talón atrás, la punta al frente, la planta plana.
  const fw = dir(fa); const up = [fw[1] * s, -fw[0] * s]; // perpendicular hacia arriba del pie
  const P = (fwd, upd) => [an[0] + fw[0] * fwd + up[0] * upd, an[1] + fw[1] * fwd + up[1] * upd];
  const pts = [P(-3.5 - g, 2), P(-4.2 - g, -2.6 - g), P(2, -4 - g), P(10.5 + g, -4 - g), P(12.6 + g, -2.2), P(11.5 + g, 0.4 + g), P(5, 1.6 + g), P(1.5, 4.5 + g)];
  return path(smooth(pts), c);
}
const grip = (h, c, g = 0) => `<circle cx="${h[0].toFixed(2)}" cy="${h[1].toFixed(2)}" r="${4.1 + g}" fill="${c}"/>`;
// Ropa: un color por parte del cuerpo (col.parts), si se pide. Si no, todo del mismo color.
let CUR = null;
const pc = (part, c) => (CUR && CUR[part]) || c;
function armShape(a, k, c, g = 0) {
  const ant = k.s;
  return path(along([a[0], a[1]], PROF.upper, ant, g), pc('upper', c)) + path(along([a[1], a[2]], PROF.fore, ant, g), pc('fore', c)) +
    (k.p.grip ? grip(lerp(a[2], a[3], 0.5), pc('hand', c), g) : path(along([a[2], a[3]], PROF.hand, ant, g), pc('hand', c)));
}
function footFront(an, side, c, g = 0) {
  const x = an[0] + side * 1.2, y = an[1] + 1.6;
  return path(smooth([[x - 4 - g, y + 2.6 + g], [x - 4.2 - g, y - 1.5], [x - 2, y - 4 - g], [x + 2, y - 4 - g], [x + 4.2 + g, y - 1.5], [x + 4 + g, y + 2.6 + g]]), c);
}
function legShape(l, k, c, g = 0, side = 0) {
  const ant = k.s;
  const ft = k.front && !k.p.sideFeet ? footFront(l[2], side, pc('foot', c), g) : foot(l[2], l[3], k.s, pc('foot', c), g);
  return path(along([l[0], l[1]], PROF.thigh, ant, g), pc('thigh', c)) + path(along([l[1], l[2]], PROF.shin, ant, g), pc('shin', c)) + ft;
}
function headShape(k, c, g = 0) {
  const [x, y] = k.head; const rot = -(k.hA - 180);
  return `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${(k.front ? 7.6 : 8.2) + g}" ry="${9.6 + g}" transform="rotate(${rot.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})" fill="${pc('head', c)}"/>`;
}
export function body(pose, col, g = 0) {
  const k = build(pose); const { main, back, cut } = col;
  CUR = col.parts ?? null;
  const torso = path(along([add(k.root, k.p.spine?.[0] ?? k.p.torso, -4), k.waist, k.mid, k.neck0], k.front ? PROF.torsoFront : PROF.torsoSide, -k.s, g), pc('torso', main));
  const neck = path(along([add(k.neck0, k.a3 + 180, 3), k.neck1], PROF.neck, -k.s, g), pc('neck', main));
  const useCut = cut && !g && k.p.cut;
  const fArm = (useCut ? armShape(k.armF, k, cut, 1.3) : '') + armShape(k.armF, k, main, g);
  if (k.front) {
    const bArm = (useCut ? armShape(k.armB, k, cut, 1.3) : '') + armShape(k.armB, k, main, g);
    const out = legShape(k.legB, k, main, g, 1) + legShape(k.legF, k, main, g, -1) + torso + neck + headShape(k, main, g) + bArm + fArm;
    CUR = null;
    return out;
  }
  CUR = col.backParts ?? col.parts ?? null;
  const backs = armShape(k.armB, k, back, g) + legShape(k.legB, k, back, g);
  CUR = col.parts ?? null;
  const out = backs + torso + neck + headShape(k, main, g) + legShape(k.legF, k, main, g) + armShape(k.armF, k, main, g);
  CUR = null;
  return out;
}

export const POSES = {
  stand: { view: 'front', root: [100, 93], torso: 180, armF: [12, 4], armB: [-12, -4], legF: [2, 0, -90], legB: [-2, 0, 90] },
  standSide: { view: 'side', facing: 1, root: [100, 93], spine: [176, 180, 184], neckA: 186, headA: 180, armF: [-4, 6], armB: [6, 14], legF: [-2, 0], legB: [3, 2] },
};

if ((process.argv[1] ?? '').endsWith('cuerpo.mjs')) {
  const col = { main: '#14102B', back: '#4A3F7A', cut: '#F2F2F7' };
  const svg = (name) => `<svg width="840" height="840" viewBox="0 0 200 200"><line x1="0" x2="200" y1="166" y2="166" stroke="#ccc"/>${body(POSES[name], col)}</svg>`;
  fs.writeFileSync('cuerpo.html', `<!doctype html><body style="margin:0;background:#F2F2F7;display:flex">${svg('stand')}${svg('standSide')}</body>`);
}
