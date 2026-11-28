// Ropa hecha de las mismas caras del cuerpo, separada y suavizada en reposo.
const D = (a, b, c) => Math.hypot(a, b, c);
export function buildCloth(body) {
  const { rest, N, wi, ww, bones } = body;
  const grp = (n) => /^head|^neck|jaw|eye|levator|oculi|oris|tongue|risorius|temporalis|special|orbicularis/.test(n) ? 'head' : /^spine|^breast|^clavicle|^shoulder/.test(n) ? 'torso' : /^upperarm/.test(n) ? 'uarm' : /^lowerarm/.test(n) ? 'farm' : /^wrist|^metacarpal|^finger/.test(n) ? 'hand' : /^root|^pelvis/.test(n) ? 'pelvis' : /^upperleg/.test(n) ? 'thigh' : /^lowerleg/.test(n) ? 'shin' : 'foot';
  const bg = bones.map((b) => grp(b.n)), vg = new Array(N), vs = new Int8Array(N);
  for (let i = 0; i < N; i++) { const a = {}; for (let k = 0; k < 6; k++) { const b = wi[i * 6 + k]; if (b < 0) break; a[bg[b]] = (a[bg[b]] ?? 0) + ww[i * 6 + k]; } vg[i] = Object.keys(a).sort((p, q) => a[q] - a[p])[0]; vs[i] = rest[i * 3] >= 0 ? 1 : -1; }
  const bf = body.faces.body, nor = new Float32Array(N * 3);
  for (const f of bf) {
    const [a, b, c] = f.length > 3 ? [f[0], f[1], f[2]] : f, d = f.length > 3 ? f[3] : f[2];
    const p = (i) => [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]], A = p(a), B = p(b), C = p(c), E = p(d);
    const u = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], w = [E[0] - B[0], E[1] - B[1], E[2] - B[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    for (const i of f) { nor[i * 3] += n[0]; nor[i * 3 + 1] += n[1]; nor[i * 3 + 2] += n[2]; }
  }
  for (let i = 0; i < N; i++) { const l = D(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; nor[i * 3] /= l; nor[i * 3 + 1] /= l; nor[i * 3 + 2] /= l; }
  const X = (i) => Math.abs(rest[i * 3]), Y = (i) => rest[i * 3 + 1], Z = (i) => rest[i * 3 + 2];
  const bn = Object.fromEntries(bones.map((b) => [b.n, b]));
  const along = (i, A, B) => { const m = vs[i], ax = A.H.x, bx = B.H.x, d = [bx - ax, B.H.y - A.H.y, B.H.z - A.H.z], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return ((X(i) - ax) * d[0] + (Y(i) - A.H.y) * d[1] + (Z(i) - A.H.z) * d[2]) / l2; };
  const uA = (i) => along(i, bn['upperarm01.L'], bn['lowerarm01.L']), fA = (i) => along(i, bn['lowerarm01.L'], bn['wrist.L']), tA = (i) => along(i, bn['upperleg01.L'], bn['lowerleg01.L']), sA = (i) => along(i, bn['lowerleg01.L'], bn['foot.L']);
  const radial = (i, A, B) => { const t = along(i, A, B), m = vs[i], cx = m * (A.H.x + (B.H.x - A.H.x) * t), cy = A.H.y + (B.H.y - A.H.y) * t, cz = A.H.z + (B.H.z - A.H.z) * t; const r = [rest[i * 3] - cx, rest[i * 3 + 1] - cy, rest[i * 3 + 2] - cz], l = D(...r) || 1; return [r[0] / l, r[1] / l, r[2] / l]; };
  function make(inside, opt) {
    const faces = bf.filter((f) => f.every(inside)), map = new Map(), src = [];
    for (const f of faces) for (const i of f) if (!map.has(i)) { map.set(i, src.length); src.push(i); }
    const n = src.length, pos = new Float32Array(n * 3), nb = Array.from({ length: n }, () => new Set()), cnt = new Map();
    for (const f of faces) for (let k = 0; k < f.length; k++) { const a = map.get(f[k]), b = map.get(f[(k + 1) % f.length]); nb[a].add(b); nb[b].add(a); const key = a < b ? a * 1e5 + b : b * 1e5 + a; cnt.set(key, (cnt.get(key) ?? 0) + 1); }
    const edge = new Uint8Array(n); for (const [k, c] of cnt) if (c === 1) { edge[Math.floor(k / 1e5)] = 1; edge[k % 1e5] = 1; }
    const ring = new Float32Array(n).fill(99); { let fr = []; for (let i = 0; i < n; i++) if (edge[i]) { ring[i] = 0; fr.push(i); } while (fr.length) { const nx = []; for (const i of fr) for (const k of nb[i]) if (ring[k] > ring[i] + 1) { ring[k] = ring[i] + 1; nx.push(k); } fr = nx; } }
    for (let i = 0; i < n; i++) { const s = src[i], o = opt.off(s, ring[i]); for (let k = 0; k < 3; k++) pos[i * 3 + k] = rest[s * 3 + k] + nor[s * 3 + k] * o; if (opt.extra) { const e = opt.extra(s); for (let k = 0; k < 3; k++) pos[i * 3 + k] += e[k]; } }
    for (let it = 0; it < (opt.smooth ?? 6); it++) {
      const q = pos.slice();
      for (let i = 0; i < n; i++) {
        const l = [...nb[i]].filter((x) => !edge[i] || edge[x]); if (!l.length) continue; const a = [0, 0, 0]; for (const x of l) for (let k = 0; k < 3; k++) a[k] += q[x * 3 + k] / l.length;
        for (let k = 0; k < 3; k++) pos[i * 3 + k] = q[i * 3 + k] + (a[k] - q[i * 3 + k]) * .5;
        const s = src[i], mn = opt.min ?? .05; let d = 0; for (let k = 0; k < 3; k++) d += (pos[i * 3 + k] - rest[s * 3 + k]) * nor[s * 3 + k]; if (d < mn) for (let k = 0; k < 3; k++) pos[i * 3 + k] += nor[s * 3 + k] * (mn - d);
      }
    }
    if (opt.inflate) {
      const cn = new Float32Array(n * 3); for (const f of faces) { const q = f.map((i) => map.get(i)), [a, b, c] = q, d = q[3] ?? c; const u = [0, 1, 2].map((k) => pos[c * 3 + k] - pos[a * 3 + k]), w = [0, 1, 2].map((k) => pos[d * 3 + k] - pos[b * 3 + k]); const nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const i of q) for (let k = 0; k < 3; k++) cn[i * 3 + k] += nn[k]; }
      for (let i = 0; i < n; i++) { const l = D(cn[i * 3], cn[i * 3 + 1], cn[i * 3 + 2]) || 1, e = opt.inflate(src[i]); for (let k = 0; k < 3; k++) pos[i * 3 + k] += cn[i * 3 + k] / l * e; }
    }
    const idx = []; for (const f of faces) { const q = f.map((i) => map.get(i)); idx.push(q[0], q[1], q[2]); if (q.length > 3) idx.push(q[0], q[2], q[3]); }
    return { pos, src: Int32Array.from(src), idx, faces: faces.length, post: opt.post ?? 0, nb: nb.map((s) => [...s]), edge, map };
  }
  // pelo corto
  const HL = [[-.7, 7.22], [0, 7.28], [.08, 7.55], [.52, 7.6], [.66, 7.78], [.82, 8.22], [1.05, 8.5], [1.3, 8.6], [1.8, 8.62]];
  const hy = (z) => { if (z <= HL[0][0]) return HL[0][1]; for (let k = 1; k < HL.length; k++) if (z <= HL[k][0]) { const [z0, y0] = HL[k - 1], [z1, y1] = HL[k]; return y0 + (y1 - y0) * (z - z0) / (z1 - z0); } return 9; };
  const ear = (i) => X(i) > .775 && Y(i) < 8.1 && Y(i) > 7.3 && Z(i) > -.02 && Z(i) < .62;
  const inHair = (i) => vg[i] === 'head' && Y(i) > hy(Z(i)) && !ear(i);
  const neckR = (i) => D(X(i), 0, (Z(i) - .05) * 1.05);
  const tee = (i) => (vg[i] === 'torso' && Y(i) > .95 && !(Y(i) > 5.95 && neckR(i) < 1.02)) || (vg[i] === 'uarm' && uA(i) < .62) || (vg[i] === 'pelvis' && Y(i) > .95);
  const shorts = (i) => (vg[i] === 'pelvis' && Y(i) < 1.75) || (vg[i] === 'torso' && Y(i) < 1.75) || (vg[i] === 'thigh' && tA(i) < .62);
  const shoe = (i) => vg[i] === 'foot' || (vg[i] === 'shin' && Y(i) < -7.42);
  const sock = (i) => (vg[i] === 'shin' && Y(i) < -6.7 && Y(i) > -7.6) || (vg[i] === 'foot' && Y(i) > -7.75);
  const jacket = (i) => { if (vg[i] === 'uarm') return true; if (vg[i] === 'farm') return fA(i) < .8; if (vg[i] === 'torso' || vg[i] === 'pelvis') { if (Y(i) < .2 && vg[i] === 'pelvis' && X(i) < .28 && Z(i) < .75 && Z(i) > -.9) return Y(i) > -.35; if (Y(i) > 5.9 && neckR(i) < 1.0) return false; if (Z(i) > .25 && Y(i) > 3.6 && X(i) < (Y(i) - 3.6) * .44) return false; return true; } if (vg[i] === 'thigh') return tA(i) < .3; return false; };
  const pants = (i) => (vg[i] === 'pelvis' && Y(i) < 1.6) || vg[i] === 'thigh' || (vg[i] === 'shin' && sA(i) < .84) || (vg[i] === 'torso' && Y(i) < 1.6);
  const L = (s) => s * s;
  const out = {
    hair: make(inHair, { off: (i, r) => .02 + Math.min(1, r / 3) * (.03 + .1 * Math.max(0, Math.min(1, (Y(i) - 8.2) / .6))), smooth: 3, min: .018 }),
    tee: make(tee, { off: (i) => vg[i] === 'uarm' ? .1 + .1 * Math.max(0, uA(i)) : Y(i) < 1.9 ? .04 : .09, smooth: 14, min: .05, post: 2 }),
    shorts: make(shorts, { off: (i) => vg[i] === 'thigh' ? .13 + .3 * Math.max(0, tA(i)) : .13, smooth: 14, min: .1, post: 5 }),
    sock: make(sock, { off: () => .045, smooth: 2, min: .03 }),
    jacket: make(jacket, { off: (i) => vg[i] === 'uarm' ? .3 + .14 * Math.max(0, uA(i)) : vg[i] === 'farm' ? .42 + .16 * fA(i) : vg[i] === 'thigh' || vg[i] === 'pelvis' ? .34 + .26 * Math.max(0, Math.min(1, (1.6 - Y(i)) / 2)) : .27, smooth: 60, min: .1, post: 8, inflate: (i) => vg[i] === 'uarm' ? .2 + .08 * Math.max(0, uA(i)) : vg[i] === 'farm' ? .28 + .14 * fA(i) : vg[i] === 'thigh' || vg[i] === 'pelvis' ? .26 + .22 * Math.max(0, Math.min(1, (1.6 - Y(i)) / 2)) : .2 }),
    pants: make(pants, { off: (i) => vg[i] === 'shin' ? .4 + .2 * sA(i) : vg[i] === 'thigh' ? .28 + .1 * tA(i) : .16, smooth: 50, min: .08, post: 7, inflate: (i) => vg[i] === 'shin' ? .24 + .16 * sA(i) : vg[i] === 'thigh' ? .16 + .08 * tA(i) : .06 }),
  };
  const MIN = { hair: .015, tee: .05, shorts: .09, sock: .03, jacket: .2, pants: .12 };
  for (const k in MIN) out[k].mn = MIN[k];
  const fv = { 1: -1, '-1': -1 }; for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) { const q = wi[i * 6 + k]; if (q < 0) break; if (/^foot/.test(bones[q].n) && ww[i * 6 + k] > .97 && fv[vs[i]] < 0) fv[vs[i]] = i; }
  const lin = (T, z) => { if (z <= T[0][0]) return T[0][1]; for (let k = 1; k < T.length; k++) if (z <= T[k][0]) { let u = (z - T[k - 1][0]) / (T[k][0] - T[k - 1][0]); u = u * u * (3 - 2 * u); return T[k - 1][1] + (T[k][1] - T[k - 1][1]) * u; } return T[T.length - 1][1]; };
  const CX = [[-.6, 1.99], [.4, 2.02], [1.2, 2.06], [2.3, 1.96]], HW = [[-.68, .05], [-.6, .24], [-.35, .39], [.3, .42], [.8, .46], [1.4, .56], [1.85, .53], [2.15, .38], [2.32, .18], [2.38, .05]];
  const TOP = [[-.68, -7.75], [-.58, -7.22], [-.35, -7.12], [.35, -7.12], [.6, -7.22], [1.0, -7.46], [1.5, -7.68], [1.95, -7.78], [2.25, -7.93], [2.38, -8.05]], BOT = [[-.68, -8.12], [-.4, -8.22], [1.5, -8.22], [2.1, -8.14], [2.38, -8.03]];
  const loft = (m, kind) => { const nz = 40, nv = 24, pos = [], idx = []; for (let a = 0; a <= nz; a++) { const u = a / nz, z = -.68 + 3.06 * (.5 - .5 * Math.cos(u * Math.PI)), g = kind === 'sole' ? .07 : 0, w = lin(HW, z) + g, cx = lin(CX, z), y0 = lin(BOT, z) - (kind === 'sole' ? .03 : 0), y1 = kind === 'sole' ? y0 + .3 : lin(TOP, z); const zz = z + (kind === 'sole' ? (z > 1.5 ? .07 : z < -.3 ? -.07 : 0) : 0); for (let c = 0; c < nv; c++) { const th = c / nv * Math.PI * 2, co = Math.cos(th), si = Math.sin(th), e = kind === 'sole' ? .35 : si > 0 ? .8 : .4, f = kind === 'sole' ? .35 : si > 0 ? .9 : .4; const x = Math.sign(co) * Math.abs(co) ** e * w, yc = kind === 'sole' ? (y0 + y1) / 2 : y0 + .22, hy2 = si > 0 ? y1 - yc : yc - y0; pos.push(m * (cx + x), yc + Math.sign(si) * Math.abs(si) ** f * hy2, zz); } } for (let a = 0; a < nz; a++) for (let c = 0; c < nv; c++) { const p = a * nv + c, q = a * nv + (c + 1) % nv; if (m > 0) idx.push(p, q, q + nv, p, q + nv, p + nv); else idx.push(p, q + nv, q, p, p + nv, q + nv); } return { pos, idx }; };
  for (const kind of ['shoe', 'sole']) { const A = loft(1, kind), B = loft(-1, kind), n = A.pos.length / 3; out[kind] = { pos: Float32Array.from([...A.pos, ...B.pos]), src: Int32Array.from([...Array(n).fill(fv[1]), ...Array(n).fill(fv[-1])]), idx: [...A.idx, ...B.idx.map((i) => i + n)], faces: n, post: 0, rigid: true }; }
  // solapa del kimono
  const lapel = { pos: [], src: [], idx: [] }, jp = out.jacket.pos, js = out.jacket.src, jn = js.length;
  const near = (x, y, z) => { let bi = 0, bd = 1e9; for (let i = 0; i < jn; i++) { const d = (jp[i * 3] - x) ** 2 + (jp[i * 3 + 1] - y) ** 2 + (jp[i * 3 + 2] - z) ** 2; if (d < bd) { bd = d; bi = i; } } return bi; };
  const surf = (x, y, hint) => { let sw = 0, sz = 0; for (let i = 0; i < jn; i++) { if (jp[i * 3 + 2] < hint) continue; const d = (jp[i * 3] - x) ** 2 + (jp[i * 3 + 1] - y) ** 2, w = Math.exp(-d / .06); sw += w; sz += w * jp[i * 3 + 2]; } return sw > 1e-6 ? sz / sw : null; };
  for (const m of [1, -1]) {
    const pts = []; for (const [x, y, z] of [[0, 6.5, -.55], [.38, 6.5, -.5], [.7, 6.42, -.25], [.86, 6.3, .12], [.86, 6.1, .5]]) pts.push([x, y, z]);
    for (let y = 5.8; y >= 3.3; y -= .25) { const x = y > 3.4 ? .12 + (y - 3.4) * .3 : .12 - (3.4 - y) * .22, zz = surf(Math.max(x, .05), y, .1); if (zz !== null) pts.push([x, y, zz + .07]); }
    const base = lapel.pos.length / 3; pts.forEach((p, k) => { const q0 = pts[Math.max(0, k - 1)], q1 = pts[Math.min(pts.length - 1, k + 1)], t = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]; let nn = k < 5 ? [p[0], .25, p[2] - .1] : [p[0] * .35, 0, 1]; let w = [t[1] * nn[2] - t[2] * nn[1], t[2] * nn[0] - t[0] * nn[2], t[0] * nn[1] - t[1] * nn[0]]; const l = D(...w) || 1; w = w.map((c) => c / l * .2); for (const e of [-1, -.8, .8, 1]) { const lift = Math.abs(e) < 1 ? .06 : 0, ln = D(...nn) || 1, P = [0, 1, 2].map((c) => p[c] + w[c] * e + nn[c] / ln * lift); lapel.pos.push(m * P[0], P[1], P[2]); lapel.src.push(js[near(m * P[0], P[1], P[2])]); } if (k < pts.length - 1) for (let e = 0; e < 3; e++) { const o = base + k * 4 + e; lapel.idx.push(o, o + 1, o + 5, o, o + 5, o + 4); } });
  }
  out.lapel = { pos: Float32Array.from(lapel.pos), src: Int32Array.from(lapel.src), idx: lapel.idx, faces: lapel.idx.length / 3, post: 0, rigid: true };
  // caras del cuerpo que sí se ven
  const deep = (c, k) => { const s = new Set(); if (k === 'shoe') { for (let i = 0; i < N; i++) if (vg[i] === 'foot') s.add(i); return s; } if (c.rigid) return s; c.src.forEach((x, i) => { if (!c.edge[i]) s.add(x); }); return s; };
  const visible = (names) => { const sets = names.map((n) => deep(out[n], n)); return bf.filter((f) => !sets.some((s) => f.every((i) => s.has(i)))); };
  const jk = out.jacket, pick = []; for (let i = 0; i < jk.src.length; i++) { const y = jk.pos[i * 3 + 1]; if (y > .4 && y < 3 && Math.abs(jk.pos[i * 3]) < 2.1) pick.push(i); }
  const M = 96, rows = [1.32, 1.5, 1.72, 1.9], bp = [], bs = [];
  let wv = 0, wb = -1; for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) { const q = wi[i * 6 + k]; if (q < 0) break; if (bones[q].n === 'spine05' && ww[i * 6 + k] > wb) { wb = ww[i * 6 + k]; wv = i; } }
  rows.forEach((y0, r) => { for (let a = 0; a < M; a++) {
    const th = a / M * Math.PI * 2, dx = Math.sin(th), dz = Math.cos(th); let sw = 0, rr = 0, bi = -1, bd = 1e9;
    for (const i of pick) { const x = jk.pos[i * 3], z = jk.pos[i * 3 + 2] + .1, y = jk.pos[i * 3 + 1], t = Math.atan2(x, z), da = Math.atan2(Math.sin(t - th), Math.cos(t - th)), d = (da * 1.9) ** 2 + (y - y0) ** 2, w = Math.exp(-d / .05); sw += w; rr += w * Math.hypot(x, z); if (d < bd) { bd = d; bi = i; } }
    const R = rr / (sw || 1) + (r === 0 || r === 3 ? .12 : .17); bp.push(dx * R, y0, dz * R - .1); bs.push(wv);
  } });
  const bidx = []; for (let r = 0; r < rows.length - 1; r++) for (let a = 0; a < M; a++) { const p = r * M + a, q = r * M + (a + 1) % M; bidx.push(p, q, q + M, p, q + M, p + M); }
  const belt = { pos: Float32Array.from(bp), src: Int32Array.from(bs), idx: bidx, M, rows: rows.length };
  return { ...out, belt, visible, vg, nor, waist: (y) => y };
}
