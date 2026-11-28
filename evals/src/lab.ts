// Métricas del laboratorio de oído local (evals/lab-stt). Funciones puras: el CLI está en score-lab.ts.
import { words, wer } from './wer';

export interface LabRow {
  id: string;
  model: string;
  variant: string;
  reference: string;
  hypothesis: string;
  audio_s: number;
  seconds: number;
}

export interface TermStats {
  /** Términos del vocabulario que aparecen en las referencias. */
  expected: number;
  /** De esos, cuántos aparecen igual en la hipótesis. */
  found: number;
  /** Términos esperados que no salieron, con cuántas veces faltaron. */
  missed: Record<string, number>;
}

export interface LabSummary {
  model: string;
  variant: string;
  clips: number;
  /** WER del corpus: ediciones totales entre palabras de referencia totales (la forma estándar de reportarlo). */
  corpusWer: number;
  /** Promedio del WER por clip: pesa igual un clip corto que uno largo. */
  meanWer: number;
  /** Tiempo de proceso entre duración del audio. Menos de 1 = más rápido que tiempo real. */
  rtf: number;
  terms: TermStats;
}

function indexOf(haystack: string[], needle: string[], from = 0): number {
  outer: for (let i = from; i + needle.length <= haystack.length; i++) {
    for (let j = 0; j < needle.length; j++) if (haystack[i + j] !== needle[j]) continue outer;
    return i;
  }
  return -1;
}

/**
 * Términos del vocabulario que aparecen en la referencia, sin solaparse.
 * Va del término más largo al más corto: en "press banca" cuenta "press banca", no además "press".
 */
export function termsIn(reference: string, vocabulary: string[]): string[] {
  const ref = words(reference);
  const taken = new Array<boolean>(ref.length).fill(false);
  const sorted = [...new Set(vocabulary)]
    .map((t) => ({ term: t, w: words(t) }))
    .filter((t) => t.w.length > 0)
    .sort((a, b) => b.w.length - a.w.length || a.term.localeCompare(b.term));
  const hits: string[] = [];
  for (const { term, w } of sorted) {
    let at = indexOf(ref, w);
    while (at >= 0) {
      if (!taken.slice(at, at + w.length).some(Boolean)) {
        taken.fill(true, at, at + w.length);
        hits.push(term);
      }
      at = indexOf(ref, w, at + 1);
    }
  }
  return hits;
}

/**
 * Cuántos términos de la referencia salen bien escritos en la hipótesis.
 * Cada aparición en la referencia necesita su propia aparición en la hipótesis.
 */
export function termStats(rows: Pick<LabRow, 'reference' | 'hypothesis'>[], vocabulary: string[]): TermStats {
  const stats: TermStats = { expected: 0, found: 0, missed: {} };
  for (const row of rows) {
    const hyp = words(row.hypothesis);
    const used = new Array<boolean>(hyp.length).fill(false);
    for (const term of termsIn(row.reference, vocabulary)) {
      stats.expected++;
      const w = words(term);
      let at = indexOf(hyp, w);
      while (at >= 0 && used.slice(at, at + w.length).some(Boolean)) at = indexOf(hyp, w, at + 1);
      if (at >= 0) {
        used.fill(true, at, at + w.length);
        stats.found++;
      } else {
        stats.missed[term] = (stats.missed[term] ?? 0) + 1;
      }
    }
  }
  return stats;
}

export function summarizeLab(rows: LabRow[], vocabulary: string[]): LabSummary[] {
  const groups = new Map<string, LabRow[]>();
  for (const r of rows) {
    const key = `${r.model}\u0000${r.variant}`;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups.values()].map((g) => {
    let edits = 0;
    let refWords = 0;
    for (const r of g) {
      const n = words(r.reference).length;
      edits += wer(r.reference, r.hypothesis) * n; // wer = ediciones / n, así que esto recupera las ediciones
      refWords += n;
    }
    return {
      model: g[0]!.model,
      variant: g[0]!.variant,
      clips: g.length,
      corpusWer: refWords === 0 ? 0 : edits / refWords,
      meanWer: g.reduce((s, r) => s + wer(r.reference, r.hypothesis), 0) / g.length,
      rtf: g.reduce((s, r) => s + r.seconds, 0) / g.reduce((s, r) => s + r.audio_s, 0),
      terms: termStats(g, vocabulary),
    };
  });
}

export type AlignOp =
  | { op: 'eq'; ref: string; hyp: string }
  | { op: 'sub'; ref: string; hyp: string }
  | { op: 'del'; ref: string }
  | { op: 'ins'; hyp: string };

function charDistance(x: string, y: string): number {
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (x[i - 1] === y[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[y.length]!;
}

/**
 * Alineación palabra por palabra, con la misma normalización que wer.ts.
 * Primero minimiza las ediciones (así suman exactamente lo mismo que el WER). Entre alineaciones con
 * las mismas ediciones, prefiere emparejar palabras parecidas: "banca" → "vanca" en vez de "banca" → "la".
 */
export function alignWords(reference: string, hypothesis: string): AlignOp[] {
  const a = words(reference);
  const b = words(hypothesis);
  // costo = ediciones * SCALE + desempate (0..1000 por operación); SCALE lo hace lexicográfico
  const SCALE = 1000 * (a.length + b.length + 1); // mayor que cualquier suma de desempates posible
  const sub = (x: string, y: string) =>
    x === y ? 0 : SCALE + Math.round((1000 * charDistance(x, y)) / Math.max(x.length, y.length));
  const gap = SCALE + 1000;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i + j) * gap * (i === 0 || j === 0 ? 1 : 0)),
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i]![j] = Math.min(d[i - 1]![j]! + gap, d[i]![j - 1]! + gap, d[i - 1]![j - 1]! + sub(a[i - 1]!, b[j - 1]!));
    }
  }
  const ops: AlignOp[] = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i]![j] === d[i - 1]![j - 1]! + sub(a[i - 1]!, b[j - 1]!)) {
      const [ref, hyp] = [a[i - 1]!, b[j - 1]!];
      ops.push(ref === hyp ? { op: 'eq', ref, hyp } : { op: 'sub', ref, hyp });
      i--;
      j--;
    } else if (i > 0 && d[i]![j] === d[i - 1]![j]! + gap) {
      ops.push({ op: 'del', ref: a[--i]! });
    } else {
      ops.push({ op: 'ins', hyp: b[--j]! });
    }
  }
  return ops.reverse();
}
