import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const G = -8.23, AN = .78;
const mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u), lerp = (a, b, u) => a + (b - a) * u;
const gray = (c, r = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const mesh = (g, m, part) => { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; x.userData.part = part ?? 'prop'; return x; };
function bar(y, z, x0, x1) { const g = new THREE.CylinderGeometry(.15, .15, x1 - x0, 24); g.rotateZ(Math.PI / 2); const k = mesh(g, gray(0x6e6e76, .35)); k.position.set((x0 + x1) / 2, y, z); return k; }
function rbox(w, h, d, x, y, z, r, c) { const k = mesh(new RoundedBoxGeometry(w, h, d, 5, r), gray(c, .75)); k.position.set(x, y, z); return k; }
const grip = (t = 0) => ({ curl: 70, curlSign: -1, thumb: 30, twist: t });
export const POSES = {
  stand: () => ({ people: [{ outfit: 'mapa', L: { hand: [3.1, .9, .7], elbow: [1, 0, -.4], curl: 18, curlSign: -1, twist: -35, clav: [-2, 0] }, R: { hand: [-3.1, .9, .7], elbow: [-1, 0, -.4], curl: 18, curlSign: -1, twist: 35, clav: [-2, 0] } }], cam: { at: [0, .42, 0], h: 18.2 }, sun: [-5, 12, 9] }),
  push: (t) => {
    const top = G + 4.3, hand = mix([0, top + 7.3, -4.5], [0, top + 2.8, -3.75], t);
    const arm = (m) => ({ hand: [m * lerp(3.5, 3.9, t), hand[1], hand[2]], elbow: [m * .9, -1, .45], clav: [2, -4], ...grip(m * -20) });
    const leg = (m) => ({ ankle: [m * 2.4, G + AN, 3.6], knee: [m * .3, 1, .6], foot: [0, m * 14, 0] });
    const by = hand[1] + .55, bz = hand[2] - .2;
    return {
      people: [{ rot: [-90, 0, 0], hip: [0, top + 1.15, 0], spine: [-10, -8, 10], neck: 12, head: 4, L: { ...arm(1), ...leg(1) }, R: { ...arm(-1), ...leg(-1) } }],
      props: [rbox(2.9, .8, 10.6, 0, top - .4, -4.35, .3, 0xc6c6cc), rbox(.7, 3.6, .7, 0, G + 1.75, -8, .15, 0xa4a4ab), rbox(.7, 3.6, .7, 0, G + 1.75, -.4, .15, 0xa4a4ab), bar(by, bz, -4.9, 8)],
      disc: [by, bz, 3.1], cam: { at: [0, .05, -1.9], h: 16.6 },
    };
  },
  pull: (t) => {
    const bx = [0, lerp(-4.2, -1.15, t), lerp(2.7, 1.5, t)], by = bx[1] - .5, bz = bx[2] + .35;
    const arm = (m) => ({ hand: [m * 2.5, bx[1], bx[2]], elbow: [m * .3, .8, -1], clav: [lerp(-4, 2, t), lerp(16, -10, t)], ...grip(m * -60) });
    const leg = (m) => ({ ankle: [m * 1.4, G + AN, .1], knee: [m * .15, 0, 1], foot: [0, m * 10, 0] });
    return {
      people: [{ rot: [60, 0, 0], hip: [0, .35, -2.5], spine: [2, 0, -4], neck: -22, head: -16, L: { ...arm(1), ...leg(1) }, R: { ...arm(-1), ...leg(-1) } }],
      props: [bar(by, bz, -4, 8)], disc: [by, bz, 3.1], cam: { at: [0, -.2, .6], h: 16.1 },
    };
  },
  legs: (t0) => {
    const t = .3 + .7 * t0;
    const hip = mix([0, 1.0, -.1], [0, -3.35, -2.75], t), lean = lerp(5, 46, t), a = lean * Math.PI / 180;
    const sz = hip[2] + Math.sin(a) * 4.9 - Math.cos(a) * 1.35, sy = hip[1] + Math.cos(a) * 4.9 + Math.sin(a) * 1.35;
    const arm = (m) => ({ hand: [m * 3.6, sy - .2, sz + .05], elbow: [m * .4, -1, -.45], clav: [4, -14], ...grip(m * 40) });
    const leg = (m) => ({ ankle: [m * 1.8, G + AN, .2], knee: [m * .45, 0, 1], foot: [0, m * 20, 0] });
    return {
      people: [{ rot: [lean, 0, 0], hip, spine: [-4, -4, -3], neck: -10, head: -6 - lean * .28, L: { ...arm(1), ...leg(1) }, R: { ...arm(-1), ...leg(-1) } }],
      props: [bar(sy, sz, -4.6, 8)], disc: [sy, sz, 3.1], cam: { at: [0, -.15, .1], h: 16.5 },
    };
  },
  rest: (t) => {
    const b = .07 * (1 - Math.cos(t * Math.PI * 2));
    const A = (m, z, y) => ({ ankle: [m * 1.5, G + AN, z], knee: [m * .35, 1, .5], foot: [0, m * 12, 0], hand: [m * .9, y + b, z - .4], elbow: [m * 1, -.3, .2], clav: [1 + b * 8, 12], curl: 22, curlSign: -1, twist: m * -30 });
    return { people: [{ rot: [-10 - b * 4, 0, 0], hip: [0, G + 1.15, -1.6], spine: [14, 14 - b * 14, 8 - b * 6], neck: 2, head: -2 + b * 8, L: A(1, 3.7, -3.95), R: A(-1, 2.6, -3.6) }], props: [], disc: [-3.6, .9, 4.6], cam: { at: [0, -2.4, .7], h: 11.7 } };
  },
  tie: (t, b0, p0, o = {}) => {
    const s = .16 * Math.sin(t * Math.PI * 2), q = .1 * Math.cos(t * Math.PI * 2), z = o.z ?? 4.45, lean = o.lean ?? 25;
    const A = { outfit: 'gi', colors: { jacket: 0x26262b, pants: 0x26262b, lapel: 0x3a3a41, belt: 0xffffff }, rot: [lean, 0, 0], hip: [.45, -.1 + q, -z + s], spine: [5, 5, 5], twist: -6, neck: -12, head: -14, headTilt: 10, headYaw: -14,
      L: { ankle: [1.9, G + AN, -1.9], knee: [.35, 0, 1], foot: [0, 20, 0], hand: [1.1, 4.2, 1.2 + s], elbow: [1, -.5, -.2], clav: [6, 18], curl: 55, curlSign: -1, twist: -50 },
      R: { ankle: [-1.5, G + AN, -5.6], knee: [-.35, 0, 1], foot: [8, -24, 0], hand: [-2.5, 2.5, .95 + s], elbow: [-.35, -1, -.25], clav: [0, 14], curl: 62, curlSign: -1, twist: 10 } };
    const B = { outfit: 'gi', colors: { skin: 0xd9a884, hair: 0x2b2320, belt: 0x232327 }, rot: [lean, 180, 0], hip: [-.45, -.15 - q, z + .2 + s], spine: [5, 5, 4], twist: -6, neck: -12, head: -14, headTilt: 10, headYaw: -14,
      L: { ankle: [-1.7, G + AN, 2.2], knee: [-.35, 0, -1], foot: [0, 200, 0], hand: [-1.15, 4.35, -1.75 + s], elbow: [-1, -.55, .2], clav: [6, 18], curl: 45, curlSign: -1, twist: -60 },
      R: { ankle: [1.6, G + AN, 5.8], knee: [.35, 0, -1], foot: [8, 156, 0], hand: [2.5, 2.5, -.9 + s], elbow: [.35, -1, .25], clav: [0, 14], curl: 62, curlSign: -1, twist: 10 } };
    return { people: [A, B], props: [], disc: [-.2, .1, 7.2], cam: { at: [0, -.15, .1], h: 16.9 } };
  },
};
