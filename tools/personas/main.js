import * as THREE from 'three';
import { loadBody, pose, skin, v } from './rig.js';
import { buildCloth } from './cloth.js';
import { POSES } from './poses.js';
const body = await loadBody('/body.json'), cloth = buildCloth(body);
window.info = () => Object.fromEntries(Object.entries(cloth).filter(([, c]) => c && c.faces).map(([k, c]) => [k, c.faces]));
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const tri = (faces) => { const idx = []; for (const f of faces) { idx.push(f[0], f[1], f[2]); if (f.length > 3) idx.push(f[0], f[2], f[3]); } return idx; };
const OUTFIT = { gym: ['hair', 'tee', 'shorts', 'sock', 'shoe', 'sole'], gi: ['hair', 'pants', 'jacket', 'lapel'], nude: ['hair'], mapa: ['hair', 'tee', 'shorts'] };
const vis = Object.fromEntries(Object.entries(OUTFIT).map(([k, l]) => [k, tri(cloth.visible(l))]));
const allFaces = tri(body.faces.body);
const eyes = tri([...body.faces['helper-l-eye'], ...body.faces['helper-r-eye']]);
const geom = (pos, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
function follow(c, q, jd) { const n = c.src.length, d = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = jd.get(c.src[i]); if (x) d.set(x, i * 3); } for (let it = 0; it < 3; it++) { const o = d.slice(); for (let i = 4; i < n - 4; i++) for (let k = 0; k < 3; k++) d[i * 3 + k] = (o[i * 3 + k] * 2 + o[(i - 4) * 3 + k] + o[(i + 4) * 3 + k]) / 4; } for (let i = 0; i < n * 3; i++) q[i] += d[i]; }
function keepOut(c, q, bp, bn) { for (let i = 0; i < c.src.length; i++) { const s = c.src[i] * 3; let d = 0; for (let k = 0; k < 3; k++) d += (q[i * 3 + k] - bp[s + k]) * bn[s + k]; if (d < c.mn) for (let k = 0; k < 3; k++) q[i * 3 + k] += bn[s + k] * (c.mn - d); } }
function relax(c, out) { for (let it = 0; it < c.post; it++) { const q = out.slice(); for (let i = 0; i < c.nb.length; i++) { const l = c.nb[i]; if (c.edge[i]) continue; let a = 0, b = 0, d = 0; for (const x of l) { a += q[x * 3]; b += q[x * 3 + 1]; d += q[x * 3 + 2]; } const n = l.length; out[i * 3] += (a / n - q[i * 3]) * .5; out[i * 3 + 1] += (b / n - q[i * 3 + 1]) * .5; out[i * 3 + 2] += (d / n - q[i * 3 + 2]) * .5; } } }
export const THEMES = {
  piedra: { skin: 0xdcdce1, hair: 0x26262a, tee: 0x2b2b30, shorts: 0x1c1c1f, sock: 0xf0f0f3, shoe: 0x2a2a2e, sole: 0xececf0, jacket: 0xf6f6f8, pants: 0xefeff2, lapel: 0xe2e2e7, belt: 0x2f6bff },
  piel: { skin: 0xc08a66, hair: 0x221c1a, tee: 0x2b2b30, shorts: 0x1c1c1f, sock: 0xf0f0f3, shoe: 0x2a2a2e, sole: 0xececf0, jacket: 0xf6f6f8, pants: 0xefeff2, lapel: 0xe2e2e7, belt: 0x2f6bff },
  yeso: { skin: 0xe9e9ed, hair: 0xd2d2d8, tee: 0xf1f1f4, shorts: 0xdadadf, sock: 0xf4f4f6, shoe: 0xd2d2d8, sole: 0xf4f4f6, jacket: 0xf4f4f6, pants: 0xeeeef1, lapel: 0xe2e2e6, belt: 0xffffff },
  bronce: { skin: 0xb4b4bc, hair: 0x6c6c74, tee: 0xb4b4bc, shorts: 0x9c9ca4, sock: 0x77777e, shoe: 0x56565c, sole: 0x77777e, jacket: 0x77777e, pants: 0x77777e, lapel: 0x77777e, belt: 0x77777e },
  noche: { skin: 0xd8d8dd, hair: 0x3a3a40, tee: 0x4a4a51, shorts: 0x38383e, sock: 0xf0f0f3, shoe: 0x4a4a51, sole: 0xececf0, jacket: 0xf6f6f8, pants: 0xefeff2, lapel: 0xd8d8de, belt: 0x2f6bff },
  nochepiel: { skin: 0xb9835f, hair: 0x2c2522, tee: 0x4a4a51, shorts: 0x38383e, sock: 0xf0f0f3, shoe: 0x4a4a51, sole: 0xececf0, jacket: 0xf6f6f8, pants: 0xefeff2, lapel: 0xd8d8de, belt: 0x2f6bff },
};
function addBelt(scene, pz, C, p) {
  const c = cloth.belt, q = new Float32Array(c.pos.length); skin(body, pz, c.pos, c.src, q);
  const mat = new THREE.MeshStandardMaterial({ color: C.belt, roughness: .6, side: THREE.DoubleSide }), put = (g) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.part = 'belt'; m.userData.who = p.who ?? 0; scene.add(m); return m; };
  for (let it = 0; it < 10; it++) { const o = q.slice(); for (let r = 0; r < c.rows; r++) for (let a = 0; a < c.M; a++) for (let k = 0; k < 3; k++) q[(r * c.M + a) * 3 + k] = (o[(r * c.M + a) * 3 + k] * 2 + o[(r * c.M + (a + 1) % c.M) * 3 + k] + o[(r * c.M + (a + c.M - 1) % c.M) * 3 + k]) / 4; }
  put(geom(q, c.idx));
  const g3 = (i) => v(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]), a = g3(c.M), b = g3(2 * c.M), k = a.clone().add(b).multiplyScalar(.5), right = g3(c.M + 6).sub(g3(2 * c.M - 6)).normalize(), up = b.clone().sub(a).normalize(), fw = new THREE.Vector3().crossVectors(right, up).normalize();
  const kn = put(new THREE.SphereGeometry(.3, 24, 16)); kn.scale.set(1.15, 1, .6); kn.position.copy(k).addScaledVector(fw, .1); kn.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fw));
  for (const s of [1, -1]) {
    const pts = [], n = 8, len = p.tail ?? 2.3; for (let i = 0; i <= n; i++) { const u = i / n; pts.push(k.clone().addScaledVector(fw, .2 + .25 * Math.sin(u * 2.2)).addScaledVector(right, s * (.12 + .75 * u)).add(v(0, -len * u, 0)).addScaledVector(v(...(p.sway ?? [0, 0, 0])), u * u)); }
    const pos = [], idx = []; pts.forEach((x, i) => { const w = right.clone().multiplyScalar(.2); pos.push(...x.clone().sub(w).toArray(), ...x.clone().add(w).toArray()); if (i < n) { const o = i * 2; idx.push(o, o + 1, o + 3, o, o + 3, o + 2); } });
    put(geom(Float32Array.from(pos), idx));
  }
}
const ZONES = (() => {
  const { rest, N } = body, vg = cloth.vg, nb = Array.from({ length: N }, () => new Set()); for (const f of body.faces.body) for (let k = 0; k < f.length; k++) { const a = f[k], b = f[(k + 1) % f.length]; nb[a].add(b); nb[b].add(a); }
  const X = (i) => Math.abs(rest[i * 3]), Y = (i) => rest[i * 3 + 1], Z = (i) => rest[i * 3 + 2], nz = (i) => cloth.nor[i * 3 + 2];
  const D = {
    pierna: (i) => (vg[i] === 'thigh' || vg[i] === 'shin' || (vg[i] === 'pelvis' && Y(i) < (Z(i) < 0 ? 1.15 : .7))) && Y(i) > -7.0,
    empuje: (i) => (vg[i] === 'torso' && Z(i) > .2 && nz(i) > -.1 && Y(i) > 3.55 && Y(i) < 5.75) || (vg[i] === 'uarm' && (Y(i) > 4.6 ? nz(i) > -.2 : nz(i) < -.05)),
    espalda: (i) => (vg[i] === 'torso' && nz(i) < -.05 && Y(i) > 1.7 && Y(i) < 6.3) || (vg[i] === 'uarm' && Y(i) > 4.6 && nz(i) < -.2),
    agarre: (i) => vg[i] === 'farm' || vg[i] === 'hand',
    abdomen: (i) => (vg[i] === 'torso' || vg[i] === 'pelvis') && Z(i) > -.2 && nz(i) > -.2 && Y(i) > .75 && Y(i) < 3.45,
    cuello: (i) => vg[i] === 'head' && Y(i) < 7.25 && Y(i) > 6.1 && !(Y(i) > 6.85 && Z(i) > .75),
  }, out = {};
  for (const k in D) { let w = new Float32Array(N); for (let i = 0; i < N; i++) w[i] = D[k](i) ? 1 : 0; for (let it = 0; it < 5; it++) { const q = w.slice(); for (let i = 0; i < N; i++) { if (!nb[i].size) continue; let s = 0; for (const x of nb[i]) s += q[x]; w[i] = (q[i] + s / nb[i].size) / 2; } } out[k] = w; }
  return out;
})();
window.shot = (j) => {
  const W = j.w ?? 900, H = j.h ?? 785; renderer.setSize(W, H);
  const scene = new THREE.Scene(); if (j.bg) scene.background = new THREE.Color(j.bg);
  const S = POSES[j.pose](j.t ?? 0, body, pose), T = THEMES[j.theme ?? 'piedra'];
  S.people.forEach((p, i) => { p.who = i; });
  for (const p of S.people) {
    const pz = pose(body, p), fit = p.outfit ?? S.outfit ?? 'gym', out = new Float32Array(body.rest.length); skin(body, pz, body.rest, null, out);
    const pi = S.people.indexOf(p), add = (pos, idx, color, rough = .78, part = 'skin') => { const m = new THREE.Mesh(geom(pos, idx), new THREE.MeshStandardMaterial({ color, roughness: rough, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.part = part; m.userData.who = pi; scene.add(m); return m; };
    const C = { ...T, ...(p.colors ?? {}) };
    add(out, vis[fit].concat(eyes), C.skin, .7);
    const bn = geom(out, allFaces).attributes.normal.array;
    let jd = null; for (const k of OUTFIT[fit]) { const c = cloth[k], q = new Float32Array(c.pos.length); skin(body, pz, c.pos, c.src, q); const q0 = k === 'jacket' ? q.slice() : null; if (k === 'lapel' && jd) follow(c, q, jd); if (!c.rigid) { relax(c, q); keepOut(c, q, out, bn); } if (q0) { jd = new Map(); c.src.forEach((s, i) => jd.set(s, [q[i * 3] - q0[i * 3], q[i * 3 + 1] - q0[i * 3 + 1], q[i * 3 + 2] - q0[i * 3 + 2]])); } add(q, c.idx, C[k], .85, k); }
    if (fit === 'gi') addBelt(scene, pz, C, p);
  }
  for (const o of S.props ?? []) scene.add(o);
  const c = S.cam, asp = W / H, hh = c.h / 2, at = v(...c.at);
  const N = j.ids ? 1 : j.n ?? 40, L = { light: { key: 2.5, dome: 2.1, rim: 0 }, dark: { key: 2.0, dome: 1.0, rim: 2.2 } }[j.lit ?? 'light'];
  const yaw = (j.yaw ?? c.yaw ?? 0) * Math.PI / 180, pit = (j.pitch ?? c.pitch ?? 0) * Math.PI / 180, dir = v(-Math.cos(yaw) * Math.cos(pit), Math.sin(pit), Math.sin(yaw) * Math.cos(pit));
  const cam = new THREE.OrthographicCamera(-hh * asp, hh * asp, hh, -hh, .1, 200); cam.position.copy(at).addScaledVector(dir, 60); cam.lookAt(at);
  if (j.zone) scene.traverse((o) => { if (!o.isMesh) return; const pt = o.userData.part, n = o.geometry.attributes.position.count, src = pt === 'skin' ? null : cloth[pt]?.src, a = new Float32Array(n); for (let i = 0; i < n; i++) { const s = src ? src[i] : i; a[i] = pt === 'hair' ? 0 : pt === 'shorts' && j.zone === 'pierna' ? Math.max(ZONES.pierna[s], Math.min(1, Math.max(0, (1.25 - body.rest[s * 3 + 1]) / .2))) : pt === 'shorts' && j.zone !== 'espalda' ? 0 : ZONES[j.zone][s] ?? 0; } o.geometry.setAttribute('zw', new THREE.BufferAttribute(a, 1)); o.material = new THREE.ShaderMaterial({ vertexShader: 'attribute float zw; varying float w; void main(){w=zw; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float w; void main(){ float a=smoothstep(.25,.75,w); gl_FragColor=vec4(a,a,a,1.);}', side: THREE.DoubleSide }); });
  const IDS = ['bg', 'skin', 'hair', 'tee', 'shorts', 'sock', 'shoe', 'sole', 'jacket', 'pants', 'lapel', 'belt', 'prop', 'plate'];
  if (j.ids) scene.traverse((o) => { if (o.isMesh) { const k = IDS.indexOf(o.userData.part ?? 'prop'), id = (k < 0 ? 12 : k) + 16 * (o.userData.who ?? 0); o.material = new THREE.ShaderMaterial({ uniforms: { i: { value: id / 255 } }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float i; void main(){gl_FragColor=vec4(i,i,i,1.);}', side: THREE.DoubleSide }); } });
  if (j.white) scene.traverse((o) => { if (o.isMesh && o.material.color) o.material.color.set(0xffffff); });
  if (j.hide) scene.traverse((o) => { if (o.isMesh && j.hide.includes(o.userData.part ?? 'prop')) o.visible = false; });
  if (j.only) scene.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: o.userData.part === j.only ? 0xffffff : 0x000000, side: THREE.DoubleSide }); } });
  if (j.floor) { const f = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: j.floor })); f.rotation.x = -Math.PI / 2; f.position.y = -8.26; f.receiveShadow = true; scene.add(f); }
  const sun = new THREE.DirectionalLight(0xffffff, 1); scene.add(sun, sun.target); sun.target.position.copy(at); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 70 }); sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .05;
  const amb = new THREE.AmbientLight(0xffffff, .12); scene.add(amb);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: j.ids ? 0 : 4 }), acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, k: { value: 1 / N } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 u; void main(){ vec4 c=texture2D(t,u); gl_FragColor=vec4(c.rgb*k,c.a*k);}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true })), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad);
  renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(acc); renderer.clear(); renderer.autoClear = true;
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const key = v(...(j.sun ?? S.sun ?? [-8, 13, 7])).normalize(), rim = v(...(S.rim ?? [9, 9, -8])).normalize(), nk = Math.round(N * .4), nr = L.rim ? Math.round(N * .2) : 0, nd = N - nk - nr;
  for (let i = 0; i < N; i++) {
    const h1 = halton(i + 1, 2), h2 = halton(i + 1, 3), jx = halton(i + 1, 5) - .5, jy = halton(i + 1, 7) - .5;
    if (i < nk) { const d = key.clone().add(v(h1 - .5, h2 - .5, halton(i + 1, 5) - .5).multiplyScalar(.55)).normalize(); sun.position.copy(at).addScaledVector(d, 35); sun.intensity = L.key * N / nk; }
    else if (i < nk + nr) { const d = rim.clone().add(v(h1 - .5, h2 - .5, halton(i + 1, 5) - .5).multiplyScalar(.5)).normalize(); sun.position.copy(at).addScaledVector(d, 35); sun.intensity = L.rim * N / nr; }
    else { const ph = h1 * Math.PI * 2, y = .08 + .92 * h2, q = Math.sqrt(1 - y * y); const d = v(Math.cos(ph) * q, y, Math.sin(ph) * q); sun.position.copy(at).addScaledVector(d, 35); sun.intensity = L.dome * N / nd; }
    if (!j.ids) cam.setViewOffset(W, H, jx, jy, W, H);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
    renderer.autoClear = false; renderer.setRenderTarget(acc); renderer.render(qs, qc); renderer.autoClear = true;
    if (j.only) { sun.intensity = 0; }
  }
  const buf = new Float32Array(W * H * 4); renderer.readRenderTargetPixels(acc, 0, 0, W, H, buf);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H), s8 = (q) => Math.max(0, Math.min(255, Math.round(255 * (q <= .0031308 ? 12.92 * q : 1.055 * Math.pow(q, 1 / 2.4) - .055))));
  const tone = (q) => { const e = j.exp ?? 1; q *= e; return q < .8 ? q : .8 + .2 * (1 - Math.exp(-(q - .8) / .2)); };
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const p = ((H - 1 - y) * W + xx) * 4, q = (y * W + xx) * 4, al = buf[p + 3]; for (let k = 0; k < 3; k++) im.data[q + k] = j.ids ? Math.round(buf[p + k] * 255) : al > 1e-4 ? (j.white ? Math.max(0, Math.min(255, Math.round(buf[p + k] / al * 150))) : s8(tone(buf[p + k] / al))) : 0; im.data[q + 3] = Math.max(0, Math.min(255, Math.round((j.zone ? buf[p] : al) * 255))); if (j.zone) im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; }
  x.putImageData(im, 0, 0);
  if (j.bg) { const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const y = c2.getContext('2d'); y.fillStyle = j.bg; y.fillRect(0, 0, W, H); y.drawImage(cv, 0, 0); rt.dispose(); acc.dispose(); return c2.toDataURL('image/png'); }
  rt.dispose(); acc.dispose(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return cv.toDataURL('image/png');
};
window.meta = (pose0, t, W, H) => { const S = POSES[pose0](t, body, pose), c = S.cam, s = H / c.h, [y, z, r] = S.disc; return [W / 2 + (z - c.at[2]) * s, H / 2 - (y - c.at[1]) * s, r * s].map((x) => Math.round(x * 100) / 100); };
window.floorY = (pose0, H) => { const c = POSES[pose0](0, body, pose).cam; return Math.round((H / 2 - (-8.26 - c.at[1]) * H / c.h) * 10) / 10; };
window.ready = true; console.log(JSON.stringify(window.info()));
