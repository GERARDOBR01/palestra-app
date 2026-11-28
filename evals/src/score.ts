import type { GymExerciseEntry, GymLog, GymSet } from '@palestra/catalog';

export interface CaseScore {
  /** Todo coincide: ejercicios, series, superseries, RPE, duración y cantidad de desconocidos. */
  perfect: boolean;
  exercisesExpected: number;
  exercisesFound: number;
  /** Ejercicios esperados que aparecen en la respuesta. */
  exercisesMatched: number;
  /** De los ejercicios encontrados, cuántos tienen exactamente las series esperadas. */
  setsCorrect: number;
  /** Diferencias legibles, para revisar a mano en qué se equivocó. */
  diffs: string[];
}

// false y "no dicho" significan lo mismo: se comparan igual.
function canonicalSet(s: GymSet): string {
  const entries = Object.entries(s).filter(([, v]) => v !== undefined && v !== false);
  return JSON.stringify(Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b))));
}

function canonicalSets(e: GymExerciseEntry): string {
  return e.sets.map(canonicalSet).join(' ');
}

// Para leer una diferencia de un vistazo: "4 × 8 reps 80 kg" en vez del JSON de cada serie.
function describeSet(s: GymSet): string {
  const parts = [
    s.reps !== undefined ? `${s.reps} reps` : '',
    s.duration_s !== undefined ? `${s.duration_s} s` : '',
    s.weight !== undefined ? `${s.weight} ${s.unit}${s.per_side ? ' por lado' : ''}` : '',
    s.set_type ?? '',
    s.to_failure ? 'al fallo' : '',
    s.rir !== undefined ? `RIR ${s.rir}` : '',
    s.rpe !== undefined ? `RPE ${s.rpe}` : '',
    s.tempo ? `tempo ${s.tempo}` : '',
  ];
  return parts.filter(Boolean).join(' ') || 'sin datos';
}

export function describeSets(e: GymExerciseEntry): string {
  const groups: { label: string; n: number }[] = [];
  for (const s of e.sets) {
    const label = describeSet(s);
    const last = groups.at(-1);
    if (last?.label === label) last.n++;
    else groups.push({ label, n: 1 });
  }
  return groups.map((g) => `${g.n} × ${g.label}`).join(', ') || 'sin series';
}

// Superseries como conjuntos de ids, sin importar qué número de grupo eligió cada uno.
function supersets(log: GymLog): string {
  const groups = new Map<number, string[]>();
  for (const e of log.exercises) {
    if (e.superset_group) groups.set(e.superset_group, [...(groups.get(e.superset_group) ?? []), e.exercise_id]);
  }
  return [...groups.values()].map((ids) => ids.sort().join('+')).sort().join(' | ');
}

export function scoreCase(expected: GymLog, actual: GymLog | null): CaseScore {
  const exercisesExpected = expected.exercises.length;
  if (!actual) {
    return { perfect: false, exercisesExpected, exercisesFound: 0, exercisesMatched: 0, setsCorrect: 0, diffs: ['respuesta inválida'] };
  }

  const diffs: string[] = [];
  const remaining = [...actual.exercises];
  let matched = 0;
  let setsCorrect = 0;

  for (const exp of expected.exercises) {
    const i = remaining.findIndex((a) => a.exercise_id === exp.exercise_id);
    if (i === -1) {
      diffs.push(`falta ${exp.exercise_id}`);
      continue;
    }
    const [act] = remaining.splice(i, 1);
    matched++;
    if (canonicalSets(exp) === canonicalSets(act!)) setsCorrect++;
    else diffs.push(`${exp.exercise_id}: esperaba [${describeSets(exp)}] y recibió [${describeSets(act!)}]`);
    // Una deducción dudosa que se presenta como segura se guardaría sin preguntar: es un error.
    if (exp.confidence === 'doubtful' && act!.confidence !== 'doubtful') {
      diffs.push(`${exp.exercise_id}: debía marcarse como dudoso`);
    }
  }
  for (const extra of remaining) diffs.push(`sobra ${extra.exercise_id}`);

  if (supersets(expected) !== supersets(actual)) {
    diffs.push(`superseries: esperaba "${supersets(expected)}" y recibió "${supersets(actual)}"`);
  }
  if (expected.session_rpe !== actual.session_rpe) {
    diffs.push(`session_rpe: esperaba ${expected.session_rpe} y recibió ${actual.session_rpe}`);
  }
  if (expected.duration_min !== actual.duration_min) {
    diffs.push(`duration_min: esperaba ${expected.duration_min} y recibió ${actual.duration_min}`);
  }
  // El texto exacto de lo desconocido varía; importa cuántas cosas se detectaron.
  if (expected.unknown.length !== actual.unknown.length) {
    diffs.push(`unknown: esperaba ${JSON.stringify(expected.unknown)} y recibió ${JSON.stringify(actual.unknown)}`);
  }

  return {
    perfect: diffs.length === 0,
    exercisesExpected,
    exercisesFound: actual.exercises.length,
    exercisesMatched: matched,
    setsCorrect,
    diffs,
  };
}

export interface Summary {
  cases: number;
  perfect: number;
  invalid: number;
  /** De los ejercicios esperados, cuántos encontró. */
  recall: number;
  /** De los ejercicios que devolvió, cuántos eran correctos. */
  precision: number;
  /** De los ejercicios encontrados, cuántos con las series exactas. */
  setsAccuracy: number;
}

export function summarize(scores: CaseScore[]): Summary {
  const sum = (f: (s: CaseScore) => number) => scores.reduce((t, s) => t + f(s), 0);
  const ratio = (a: number, b: number) => (b === 0 ? 1 : a / b);
  return {
    cases: scores.length,
    perfect: sum((s) => (s.perfect ? 1 : 0)),
    invalid: sum((s) => (s.diffs[0] === 'respuesta inválida' ? 1 : 0)),
    recall: ratio(sum((s) => s.exercisesMatched), sum((s) => s.exercisesExpected)),
    precision: ratio(sum((s) => s.exercisesMatched), sum((s) => s.exercisesFound)),
    setsAccuracy: ratio(sum((s) => s.setsCorrect), sum((s) => s.exercisesMatched)),
  };
}

/**
 * Qué le pasa a la persona con este resultado:
 * - perfect: todo bien, no hay nada que corregir;
 * - asks: algo está mal o falta, pero quedó marcado como dudoso o desconocido, así que la app lo pregunta;
 * - silent: algo mal se guardaría como seguro, sin preguntar (lo que hay que llevar a cero);
 * - broken: no hubo registro válido.
 */
export type Outcome = 'perfect' | 'asks' | 'silent' | 'broken';

export function outcome(expected: GymLog, actual: GymLog | null): Outcome {
  if (!actual) return 'broken';
  if (scoreCase(expected, actual).perfect) return 'perfect';
  const flagged = actual.exercises.some((e) => e.confidence === 'doubtful') || actual.unknown.length > expected.unknown.length;
  const remaining = [...expected.exercises];
  for (const act of actual.exercises) {
    const i = remaining.findIndex((e) => e.exercise_id === act.exercise_id);
    const exp = i >= 0 ? remaining.splice(i, 1)[0] : undefined;
    if (act.confidence === 'doubtful') continue;
    if (!exp || canonicalSets(exp) !== canonicalSets(act)) return 'silent';
  }
  if (actual.unknown.length < expected.unknown.length) return 'silent';
  // Falta un ejercicio, o difieren la superserie, el RPE o la duración: solo se salva si algo invita a revisar.
  return flagged ? 'asks' : 'silent';
}

/** Ejercicios marcados como dudosos sin necesidad en un resultado perfecto: preguntas de más. */
export function extraQuestions(expected: GymLog, actual: GymLog | null): number {
  if (!actual) return 0;
  const doubtfulExpected = new Set(expected.exercises.filter((e) => e.confidence === 'doubtful').map((e) => e.exercise_id));
  return actual.exercises.filter((e) => e.confidence === 'doubtful' && !doubtfulExpected.has(e.exercise_id)).length;
}

export interface OutcomeSummary {
  total: number;
  perfect: number;
  asks: number;
  silent: number;
  broken: number;
  /** perfect + asks: no se guarda nada mal sin que la persona lo vea. La meta es 85% o más. */
  useful: number;
  extraQuestions: number;
}

export function summarizeOutcomes(rows: { outcome: Outcome; extra?: number }[]): OutcomeSummary {
  const n = (o: Outcome) => rows.filter((r) => r.outcome === o).length;
  return {
    total: rows.length,
    perfect: n('perfect'),
    asks: n('asks'),
    silent: n('silent'),
    broken: n('broken'),
    useful: rows.length ? (n('perfect') + n('asks')) / rows.length : 0,
    extraQuestions: rows.reduce((s, r) => s + (r.extra ?? 0), 0),
  };
}
