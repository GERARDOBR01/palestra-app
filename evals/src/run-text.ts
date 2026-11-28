// Corre los casos de gym (texto) contra cada cerebro, como lo haría producción: reintento, respaldo y anclaje al texto.
// Uso: npm run eval:text -- [cerebro,cerebro] [--reps 3] [--fallback cerebro] [--only gym-001,gym-009] [--heard]
//   --reps N       repite cada caso N veces: el mismo texto puede salir bien una vez y roto la siguiente.
//   --fallback X   cerebro de respaldo para cada uno (si el principal falla dos veces).
//   --heard        en vez del texto del caso, usa lo que el oído oyó de tus audios (evals/audio/gym/heard.json).
// Ojo con la cuota: GPT-OSS 120B gasta unos 150 de los 10 000 neurons diarios de Workers AI por llamada.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CATALOG_VERSION } from '@palestra/catalog';
import {
  cloudflareParser,
  geminiParser,
  groundLog,
  parseWithFallback,
  PARSER_VERSION,
  type CloudflareModelOptions,
  type GymParser,
} from '@palestra/parser';

import { GYM_CASES } from './cases';
import { extraQuestions, outcome, scoreCase, summarize, summarizeOutcomes, type CaseScore, type Outcome } from './score';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, '.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Falta ${k} en evals/.env.local`);
  return v;
};
const has = (k: string) => Boolean(process.env[k]);

const cf = (model: string, o: CloudflareModelOptions = {}) => ({
  make: () => cloudflareParser({ accountId: env('CLOUDFLARE_ACCOUNT_ID'), apiToken: env('CLOUDFLARE_API_TOKEN'), model, ...o }),
  gapMs: 500,
  needs: 'CLOUDFLARE_API_TOKEN',
});
const gemini = (model: string, gapMs: number) => ({
  make: () => geminiParser({ apiKey: env('GEMINI_API_KEY'), model }),
  gapMs,
  needs: 'GEMINI_API_KEY',
});

// Cada cerebro con la pausa mínima entre llamadas que permite su plan gratis. Todos son gratis.
const PROVIDERS: Record<string, { make: () => GymParser; gapMs: number; needs: string }> = {
  'gemini-3.8-flash': gemini('gemini-3.8-flash', 15000),
  'gemini-3.5-flash-lite': gemini('gemini-3.5-flash-lite', 5000),
  'gemma-4-31b': gemini('gemma-4-31b-it', 3000),
  'cf-gpt-oss-120b': cf('@cf/openai/gpt-oss-120b'),
  'cf-gpt-oss-120b-low': cf('@cf/openai/gpt-oss-120b', { reasoning: 'low' }),
  'cf-gpt-oss-20b-low': cf('@cf/openai/gpt-oss-20b', { reasoning: 'low' }),
  'cf-glm-4.7-flash': cf('@cf/zai-org/glm-4.7-flash', { thinking: false }),
  'cf-gemma-4-26b': cf('@cf/google/gemma-4-26b-a4b-it'),
  'cf-qwen3.8-27b': cf('@cf/qwen/qwen3.8-27b', { thinking: false }),
  'cf-mistral-small-3.1': cf('@cf/mistralai/mistral-small-3.1-24b-instruct'),
  'cf-llama-4-scout': cf('@cf/meta/llama-4-scout-17b-16e-instruct'),
  'cf-llama-3.3-70b': cf('@cf/meta/llama-3.3-70b-instruct-fp8-fast'),
};
// Sin nombres, corre estos (los que tengan su clave): el actual y los candidatos más prometedores.
const DEFAULT = ['cf-gpt-oss-120b-low', 'cf-gemma-4-26b', 'cf-mistral-small-3.1', 'cf-glm-4.7-flash', 'gemini-3.5-flash-lite'];

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const only = flag('--only') ? new Set(flag('--only')!.split(',')) : null;
const reps = Number(flag('--reps') ?? 1);
const fallbackName = flag('--fallback');
const useHeard = args.includes('--heard');
const positional = args.filter((a, i) => !a.startsWith('--') && !['--only', '--reps', '--fallback'].includes(args[i - 1] ?? ''));
const names = positional[0]?.split(',') ?? DEFAULT.filter((n) => has(PROVIDERS[n]!.needs));

// Texto a interpretar por caso: el del caso o lo que el oído oyó del audio real (se guarda una vez para no gastar
// cuota del oído en cada corrida; se regenera con eval:audio).
const heardFile = join(root, 'audio', 'gym', 'heard.json');
const heard: Record<string, string> = useHeard ? (JSON.parse(readFileSync(heardFile, 'utf8')) as { texts: Record<string, string> }).texts : {};
const cases = GYM_CASES.filter((c) => (!only || only.has(c.id)) && (!useHeard || heard[c.id] !== undefined)).map((c) => ({
  ...c,
  input: useHeard ? heard[c.id]! : c.transcript,
}));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function spec(name: string) {
  const s = PROVIDERS[name];
  if (!s) throw new Error(`Cerebro desconocido: ${name}. Opciones: ${Object.keys(PROVIDERS).join(', ')}`);
  return s;
}

interface CaseResult {
  id: string;
  rep: number;
  ms: number;
  brain?: string;
  fallback?: string | null;
  error?: string;
  /** Sin anclaje: lo que validó el cerebro solo. */
  rawScore: CaseScore;
  /** Con anclaje: lo que vería la persona. */
  score: CaseScore;
  outcome: Outcome;
  extra: number;
  notes: string[];
}

async function runProvider(name: string) {
  const primary = spec(name);
  const chain = [primary.make(), ...(fallbackName ? [spec(fallbackName).make()] : [])];
  const results: CaseResult[] = [];
  for (let rep = 1; rep <= reps; rep++) {
    for (const c of cases) {
      const start = Date.now();
      const r = await parseWithFallback(chain, c.input, { timeoutMs: 30_000 });
      const ms = Date.now() - start;
      const g = r.ok ? groundLog(r.log, c.input) : null;
      results.push({
        id: c.id,
        rep,
        ms,
        brain: r.ok ? r.brain : undefined,
        fallback: r.ok ? r.fallbackReason : undefined,
        error: r.ok ? undefined : r.reason,
        rawScore: scoreCase(c.expected, r.ok ? r.log : null),
        score: scoreCase(c.expected, g?.log ?? null),
        outcome: outcome(c.expected, g?.log ?? null),
        extra: extraQuestions(c.expected, g?.log ?? null),
        notes: g?.notes ?? [],
      });
      process.stdout.write({ perfect: '.', asks: '?', silent: 'x', broken: '!' }[results.at(-1)!.outcome]);
      await sleep(primary.gapMs);
    }
  }
  return { provider: chain.map((b) => b.name).join(' > '), results };
}

const runs = await Promise.all(names.map((n) => runProvider(n)));
console.log('\n\n. perfecto   ? lo pregunta   x error silencioso   ! roto\n');

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outDir = join(root, 'results');
mkdirSync(outDir, { recursive: true });

const pct = (x: number) => `${Math.round(x * 100)}%`;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
console.log('| Cerebro | Útil | Perfectos | Lo pregunta | Silenciosos | Rotos | Sin anclaje: perfectos | Respaldo usado | Preguntas de más | Tiempo (mediana / máx.) |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const { provider, results } of runs) {
  const o = summarizeOutcomes(results);
  const raw = summarize(results.map((r) => r.rawScore));
  const fallbacks = results.filter((r) => r.fallback).length;
  const ms = results.map((r) => r.ms);
  console.log(
    `| ${provider} | ${pct(o.useful)} | ${o.perfect}/${o.total} | ${o.asks} | ${o.silent} | ${o.broken} | ${raw.perfect}/${raw.cases} | ${fallbacks} | ${o.extraQuestions} | ${(median(ms) / 1000).toFixed(1)} / ${(Math.max(...ms) / 1000).toFixed(1)} s |`,
  );
  writeFileSync(
    join(outDir, `text-${stamp}-${provider.replace(/[:/> ]+/g, '_')}.json`),
    JSON.stringify({ provider, parserVersion: PARSER_VERSION, catalogVersion: CATALOG_VERSION, reps, heard: useHeard, outcomes: o, raw, results }, null, 2),
  );
}

for (const { provider, results } of runs) {
  const bad = results.filter((r) => r.outcome === 'silent' || r.outcome === 'broken');
  if (!bad.length) continue;
  console.log(`\n${provider}: silenciosos y rotos`);
  for (const r of bad) console.log(`  ${r.id}#${r.rep} ${r.outcome}: ${r.error ?? r.score.diffs.join(' · ')}`);
}
