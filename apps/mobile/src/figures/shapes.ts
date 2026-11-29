// Las siluetas de los pictogramas: cada trazo de pictos.ts se vuelve una forma con músculo en vez de una línea de
// grosor parejo. Las poses no cambian; cambia cómo se rellena cada hueso. El grosor del trazo dice qué parte es
// (tronco 24, muslo 17, pierna 14, brazo 12, antebrazo 11, pie 10) y cada parte tiene su perfil: hombros anchos y cintura
// angosta, cuádriceps al frente, pantorrilla atrás, deltoide, puño. Del lado de adentro de cada articulación va el
// músculo que se dobla (isquios y pantorrilla atrás de la rodilla, bíceps adentro del codo).
// Es puro (sin React) para que lo usen la app (Persona.tsx) y la marca (tools/marca).
import type { Picto, Seg } from './pictos';

/** Radio de la cabeza. Un poco menor que el grosor del tronco: el cuerpo se ve más grande. */
export const HEAD_R = 9;

type Pt = [number, number];
/** Un perfil: [t a lo largo del hueso (0 a 1), medio grosor del lado de adentro, medio grosor del lado de afuera]. */
type Profile = [number, number, number][];

const TORSO: Profile = [
  [0, 9.2, 9.2],
  [0.3, 8.3, 8.3],
  [0.72, 12.8, 12.8],
  [0.9, 13.6, 13.6],
  [1, 12, 12],
];
const THIGH: Profile = [
  [0, 8.4, 8.4],
  [0.38, 7.6, 9.8],
  [0.8, 6.4, 7],
  [1, 6, 6],
];
const SHIN: Profile = [
  [0, 6, 6],
  [0.3, 7.8, 5.6],
  [0.72, 4.6, 4.3],
  [1, 3.8, 3.8],
];
const ARM: Profile = [
  [0, 7.6, 7.6],
  [0.16, 8.3, 8.3],
  [0.58, 6.8, 6],
  [1, 4.8, 4.8],
];
const FOREARM: Profile = [
  [0, 4.8, 4.8],
  [0.28, 5.9, 5.9],
  [1, 3.6, 3.6],
];
const FOOT: Profile = [
  [0, 4.2, 4.2],
  [1, 3.2, 3.2],
];
const NECK: Profile = [
  [0, 9.5, 9.5],
  [0.5, 6.4, 6.4],
  [1, 6, 6],
];

const PROFILES: Record<number, Profile> = { 24: TORSO, 17: THIGH, 14: SHIN, 12: ARM, 11: FOREARM, 10: FOOT };
const FIST_R = 4.6;

const near = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** De qué lado del hueso (+1 o -1, según su normal) cae un punto. */
function sideOf([x1, y1, x2, y2]: Seg, [px, py]: Pt): 1 | -1 {
  const cross = (x2 - x1) * (py - y1) - (y2 - y1) * (px - x1);
  return cross >= 0 ? 1 : -1;
}

/**
 * El lado de adentro de cada parte, mirando la articulación que la sigue o la precede:
 * - muslo: hacia el tobillo (los isquios); el cuádriceps queda afuera;
 * - pierna: hacia la cadera (la pantorrilla);
 * - brazo: hacia la muñeca (el bíceps).
 */
function insideOf(seg: Seg, all: Seg[]): 1 | -1 {
  const [x1, y1, x2, y2, w] = seg;
  const start: Pt = [x1, y1];
  const end: Pt = [x2, y2];
  const next = (width: number) => all.find((s) => s[4] === width && near([s[0], s[1]], end));
  const prev = (width: number) => all.find((s) => s[4] === width && near([s[2], s[3]], start));
  if (w === 17) {
    const shin = next(14);
    if (shin) return sideOf(seg, [shin[2], shin[3]]);
  }
  if (w === 14) {
    const thigh = prev(17);
    if (thigh) return sideOf(seg, [thigh[0], thigh[1]]);
  }
  if (w === 12) {
    const fore = next(11);
    if (fore) return sideOf(seg, [fore[2], fore[3]]);
  }
  return 1;
}

/** El medio grosor en t, suave entre los renglones del perfil (sin picos ni escalones). */
function halfAt(profile: Profile, t: number, col: 1 | 2): number {
  if (t <= profile[0][0]) return profile[0][col];
  for (let k = 1; k < profile.length; k++) {
    const a = profile[k - 1];
    const b = profile[k];
    if (t <= b[0]) {
      const u = (t - a[0]) / (b[0] - a[0] || 1);
      const e = u * u * (3 - 2 * u);
      return a[col] + (b[col] - a[col]) * e;
    }
  }
  return profile[profile.length - 1][col];
}

const STEPS = 24;

/**
 * La forma de un hueso con su perfil: un lado muestreado fino, la punta como arco, el otro lado y la otra punta. Con
 * muestras densas y arcos de verdad, el borde queda limpio a cualquier tamaño.
 */
function limb([x1, y1, x2, y2]: Seg, profile: Profile, inside: 1 | -1): string {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const d: Pt = [(x2 - x1) / len, (y2 - y1) / len];
  const n: Pt = [-d[1], d[0]];
  const plusCol = inside === 1 ? 1 : 2;
  const minusCol = inside === 1 ? 2 : 1;
  const ts = Array.from({ length: STEPS + 1 }, (_, k) => k / STEPS);
  const at = (t: number, side: 1 | -1): Pt => {
    const h = halfAt(profile, t, side === 1 ? plusCol : minusCol) * side;
    return [x1 + (x2 - x1) * t + n[0] * h, y1 + (y2 - y1) * t + n[1] * h];
  };
  const plus = ts.map((t) => at(t, 1));
  const minus = ts.map((t) => at(t, -1)).reverse();
  const rEnd = (halfAt(profile, 1, 1) + halfAt(profile, 1, 2)) / 2;
  const rStart = (halfAt(profile, 0, 1) + halfAt(profile, 0, 2)) / 2;
  const pts = (list: Pt[]) => list.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join('');
  // El arco va por fuera del hueso: del lado +n al -n pasando por la punta.
  return (
    `M${r1(plus[0][0])} ${r1(plus[0][1])}${pts(plus.slice(1))}` +
    `A${r1(rEnd)} ${r1(rEnd)} 0 0 0 ${r1(minus[0][0])} ${r1(minus[0][1])}${pts(minus.slice(1))}` +
    `A${r1(rStart)} ${r1(rStart)} 0 0 0 ${r1(plus[0][0])} ${r1(plus[0][1])}Z`
  );
}

const circle = ([cx, cy]: Pt, r: number) =>
  `M${r1(cx - r)} ${r1(cy)}A${r} ${r} 0 1 0 ${r1(cx + r)} ${r1(cy)}A${r} ${r} 0 1 0 ${r1(cx - r)} ${r1(cy)}Z`;

/**
 * Las formas de una persona, en el orden en que se pintan: tronco, cuello, cabeza y luego piernas, pies y brazos, cada
 * antebrazo con su puño. Cada forma lleva su propia luz de borde, así que donde una parte pasa sobre otra (el brazo sobre
 * el tronco, el muslo sobre la cadera) queda una línea de luz: eso define el músculo.
 */
function body(segs: Seg[], head: Pt | null, all: Seg[]): string[] {
  const out: string[] = [];
  const torso = segs.find((s) => s[4] === 24);
  if (torso) {
    out.push(limb(torso, TORSO, 1));
    if (head) {
      out.push(limb([torso[2], torso[3], head[0], head[1], 0], NECK, 1));
      out.push(circle(head, HEAD_R));
    }
  }
  for (const s of segs) {
    if (s === torso) continue;
    const profile = PROFILES[s[4]];
    if (!profile) {
      out.push(limb(s, [[0, s[4] / 2, s[4] / 2], [1, s[4] / 2, s[4] / 2]], 1));
      continue;
    }
    out.push(limb(s, profile, insideOf(s, all)));
    if (s[4] === 11) {
      const len = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1;
      out.push(circle([s[2] + ((s[2] - s[0]) / len) * 1.5, s[3] + ((s[3] - s[1]) / len) * 1.5], FIST_R));
    }
  }
  return out;
}

export interface FigureShapes {
  /** La otra persona, en jiu jitsu: va atrás de todo. */
  other?: string[];
  /** Lo lejano de la persona (la pierna o el brazo de atrás): más tenue. */
  back: string[];
  /** La persona de enfrente, con cuello y cabeza. */
  front: string[];
}

const made = new WeakMap<Picto, FigureShapes>();

/** Las formas de un pictograma, en su caja de 200, en el orden en que se pintan: other, back y front. Se calculan una vez. */
export function figureShapes(p: Picto): FigureShapes {
  const done = made.get(p);
  if (done) return done;
  const shapes = make(p);
  made.set(p, shapes);
  return shapes;
}

function make(p: Picto): FigureShapes {
  const mine = [...p.back, ...p.front];
  return {
    ...(p.other ? { other: body(p.other.segs, p.other.head, p.other.segs) } : {}),
    back: body(p.back, null, mine),
    front: body(p.front, p.head, mine),
  };
}
