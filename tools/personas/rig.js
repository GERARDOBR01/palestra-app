import * as THREE from 'three';
const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const v = (x, y, z) => new V3(x, y, z);
const rad = (a) => a * Math.PI / 180;
export async function loadBody(url) {
  const d = await (await fetch(url)).json();
  const N = d.v.length, bi = {};
  d.b.forEach((b, i) => { bi[b.n] = i; b.H = v(...b.h); b.T = v(...b.t); b.N = b.pn ? v(...b.pn) : null; });
  const rest = new Float32Array(N * 3); d.v.forEach((p, i) => rest.set(p, i * 3));
  const wi = new Int16Array(N * 6).fill(-1), ww = new Float32Array(N * 6);
  d.w.forEach((l, i) => l.forEach(([b, w], k) => { wi[i * 6 + k] = b; ww[i * 6 + k] = w; }));
  return { N, bi, bones: d.b, rest, wi, ww, faces: d.f };
}
const frame = (d, n) => { const x = d.clone().normalize(), z = n.clone().addScaledVector(x, -n.dot(x)).normalize(), y = new V3().crossVectors(z, x); return new M4().makeBasis(x, y, z); };
const mapFrame = (d0, n0, d1, n1) => new Q().setFromRotationMatrix(frame(d1, n1).multiply(frame(d0, n0).transpose()));
const eul = (x = 0, y = 0, z = 0) => new Q().setFromEuler(new THREE.Euler(rad(x), rad(y), rad(z), 'YXZ'));
export function pose(body, p) {
  const { bones, bi } = body, R = [], P = []; let done = [];
  const rel = {}, abs = {};
  const s = p.spine ?? [0, 0, 0], tw = p.twist ?? 0, sd = p.side ?? 0;
  const sp = { spine05: s[0] * .5, spine04: s[0] * .5, spine03: s[1] * .5, spine02: s[1] * .5, spine01: s[2] };
  for (const k in sp) rel[k] = eul(sp[k], tw / 5, sd / 5);
  const nk = p.neck ?? 0, hd = p.head ?? 0, ny = p.headYaw ?? 0, nz = p.headTilt ?? 0;
  for (const k of ['neck01', 'neck02', 'neck03']) rel[k] = eul(nk / 3, ny / 4, nz / 4);
  rel.head = eul(hd, ny / 4, nz / 4);
  const rootQ = p.rootQ ?? eul(...(p.rot ?? [0, 0, 0])), rootP = v(...(p.pos ?? [0, 0, 0])); if (p.hip) { const ry = bones[bi['upperleg01.L']].H, hc = v(0, ry.y, ry.z).sub(bones[0].H).applyQuaternion(rootQ); rootP.copy(v(...p.hip)).sub(hc).sub(bones[0].H); }
  const S = { L: p.L ?? {}, R: p.R ?? {} };
  const B = (n) => bones[bi[n]];
  for (const k of ['L', 'R']) {
    const m = k === 'L' ? 1 : -1, c = S[k].clav ?? [0, 0];
    rel['clavicle.' + k] = eul(0, -m * c[1], m * c[0]);
    if (S[k].scap) rel['shoulder01.' + k] = eul(S[k].scap[2] ?? 0, -m * S[k].scap[1], m * S[k].scap[0]);
  }
  const solve = (i) => {
    if (done[i]) return; const b = bones[i], k = b.n;
    if (b.p < 0) { R[i] = rootQ.clone(); P[i] = b.H.clone().add(rootP); done[i] = 1; return; }
    solve(b.p);
    P[i] = P[b.p].clone().add(b.H.clone().sub(bones[b.p].H).applyQuaternion(R[b.p]));
    R[i] = abs[k] ? abs[k].clone() : rel[k] ? R[b.p].clone().multiply(rel[k]) : R[b.p].clone();
    done[i] = 1;
  };
  for (const k of ['L', 'R']) { solve(bi['upperarm01.' + k]); solve(bi['upperleg01.' + k]); }
  const ik = (H, W, l1, l2, pole) => {
    let D = W.clone().sub(H), dl = D.length();
    if (dl > l1 + l2 - .03) { D.multiplyScalar((l1 + l2 - .03) / dl); dl = l1 + l2 - .03; W = H.clone().add(D); }
    const u = D.clone().normalize(), e = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
    const x = (l1 * l1 - l2 * l2 + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    return { mid: H.clone().addScaledVector(u, x).addScaledVector(e, h), end: W, u, e };
  };
  for (const k of ['L', 'R']) {
    const c = S[k], m = k === 'L' ? 1 : -1;
    if (c.ankle) {
      const H = P[bi['upperleg01.' + k]], rh = B('upperleg01.' + k).H, rk = B('lowerleg01.' + k).H, ra = B('foot.' + k).H;
      const s2 = ik(H, v(...c.ankle), rk.distanceTo(rh), ra.distanceTo(rk), v(...(c.knee ?? [0, 0, 1])));
      const n = new V3().crossVectors(s2.u, s2.e).normalize(), n0 = B('lowerleg01.' + k).N;
      const q1 = mapFrame(rk.clone().sub(rh), n0, s2.mid.clone().sub(H), n), q2 = mapFrame(ra.clone().sub(rk), n0, s2.end.clone().sub(s2.mid), n);
      abs['upperleg01.' + k] = q1; abs['upperleg02.' + k] = q1; abs['lowerleg01.' + k] = q2; abs['lowerleg02.' + k] = q2;
      abs['foot.' + k] = c.footQ ?? (c.foot ? eul(...c.foot) : q2.clone());
      if (c.toes) for (let t = 1; t <= 5; t++) rel['toe' + t + '-1.' + k] = eul(c.toes, 0, 0);
    }
    if (c.hand) {
      const H = P[bi['upperarm01.' + k]], rh = B('upperarm01.' + k).H, re = B('lowerarm01.' + k).H, rw = B('wrist.' + k).H;
      const s2 = ik(H, v(...c.hand), re.distanceTo(rh), rw.distanceTo(re), v(...(c.elbow ?? [m, 0, 0])));
      const n = new V3().crossVectors(s2.e, s2.u).normalize();
      const n0 = new V3().crossVectors(re.clone().sub(rh), rw.clone().sub(re)).normalize();
      const q1 = mapFrame(re.clone().sub(rh), n0, s2.mid.clone().sub(H), n), fd = s2.end.clone().sub(s2.mid).normalize();
      const q2 = mapFrame(rw.clone().sub(re), n0, fd, n), t = c.twist ?? 0, tq = (a) => new Q().setFromAxisAngle(fd, rad(a));
      abs['upperarm01.' + k] = q1; abs['upperarm02.' + k] = q1;
      abs['lowerarm01.' + k] = tq(t * .3).multiply(q2); abs['lowerarm02.' + k] = tq(t * .7).multiply(q2);
      let wq = tq(t).multiply(q2.clone());
      if (c.wrist) wq = wq.multiply(eul(...c.wrist));
      abs['wrist.' + k] = wq;
    }
    const cu = c.curl ?? 0;
    for (let f = 2; f <= 5; f++) for (let j = 1; j <= 3; j++) { const n = 'finger' + f + '-' + j + '.' + k, b = B(n); if (b && b.N) rel[n] = new Q().setFromAxisAngle(b.N, rad((c.curlSign ?? 1) * cu * (j === 1 ? .85 : 1))); }
    for (let j = 1; j <= 3; j++) { const n = 'finger1-' + j + '.' + k, b = B(n); if (b && b.N && c.thumb) rel[n] = new Q().setFromAxisAngle(b.N, rad((c.curlSign ?? 1) * c.thumb)); }
  }
  done = [];
  for (let i = 0; i < bones.length; i++) solve(i);
  for (const k of ['L', 'R']) { // glúteo: la pelvis acompaña un poco al muslo
    const a = bi['pelvis.' + k], b = bi['upperleg01.' + k], root = bones[a].p;
    const q = R[root].clone().slerp(R[b], p.glute ?? .34); R[a] = q; P[a] = P[b].clone().add(bones[a].H.clone().sub(bones[b].H).applyQuaternion(q));
    const s0 = bi['shoulder01.' + k], u1 = bi['upperarm01.' + k];
    const q2 = R[s0].clone().slerp(R[u1], p.delt ?? .12); const keep = P[u1].clone(); R[s0] = q2; P[s0] = keep.add(bones[s0].H.clone().sub(bones[u1].H).applyQuaternion(q2));
  }
  return { R, P, at: (n) => P[bi[n]] };
}
export function skin(body, pz, pos, src, out) {
  const { bones, wi, ww } = body, mats = bones.map((b, i) => { const m = new M4().makeRotationFromQuaternion(pz.R[i]); const h = b.H.clone().applyQuaternion(pz.R[i]); m.setPosition(pz.P[i].clone().sub(h)); return m.elements; });
  const n = pos.length / 3;
  for (let i = 0; i < n; i++) {
    const s = src ? src[i] : i, x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let a = 0, b = 0, c = 0;
    for (let k = 0; k < 6; k++) { const q = wi[s * 6 + k]; if (q < 0) break; const w = ww[s * 6 + k], e = mats[q]; a += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); b += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); c += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); }
    out[i * 3] = a; out[i * 3 + 1] = b; out[i * 3 + 2] = c;
  }
}
export { v, rad, V3, Q, eul };
