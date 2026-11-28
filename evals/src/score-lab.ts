// Tabla de resultados del laboratorio de oído local (evals/lab-stt).
// Uso: npm run lab:score -w @palestra/evals -- results/lab-fleurs-<stamp>.json [--errors 5]
import { readFileSync } from 'node:fs';

import { gymVocabulary } from '@palestra/parser';

import { summarizeLab, type LabRow } from './lab';
import { wer } from './wer';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
if (!file) throw new Error('Falta el archivo de resultados: results/lab-*.json');
const errorsArg = args.indexOf('--errors');
const showErrors = errorsArg >= 0 ? Number(args[errorsArg + 1] ?? 5) : 0;

const data = JSON.parse(readFileSync(file, 'utf-8')) as { settings: Record<string, unknown>; rows: LabRow[] };
const vocabulary = gymVocabulary();
const pct = (x: number) => `${(x * 100).toFixed(1)} %`;

console.log(`Ajustes: ${JSON.stringify(data.settings)}\n`);
console.log('| Modelo | Variante | Clips | WER corpus | WER promedio | RTF | Términos bien |');
console.log('|---|---|---|---|---|---|---|');
for (const s of summarizeLab(data.rows, vocabulary)) {
  const terms = s.terms.expected === 0 ? '—' : `${s.terms.found}/${s.terms.expected} (${pct(s.terms.found / s.terms.expected)})`;
  console.log(
    `| ${s.model} | ${s.variant} | ${s.clips} | ${pct(s.corpusWer)} | ${pct(s.meanWer)} | ${s.rtf.toFixed(3)} | ${terms} |`,
  );
  const missed = Object.entries(s.terms.missed).sort((a, b) => b[1] - a[1]);
  if (missed.length > 0) console.log(`|  | faltaron: ${missed.map(([t, n]) => `${t}×${n}`).join(', ')} | | | | | |`);
}

if (showErrors > 0) {
  console.log(`\nLos ${showErrors} peores clips por modelo/variante:`);
  const groups = new Map<string, LabRow[]>();
  for (const r of data.rows) groups.set(`${r.model} / ${r.variant}`, [...(groups.get(`${r.model} / ${r.variant}`) ?? []), r]);
  for (const [key, rows] of groups) {
    console.log(`\n### ${key}`);
    for (const r of [...rows].sort((a, b) => wer(b.reference, b.hypothesis) - wer(a.reference, a.hypothesis)).slice(0, showErrors)) {
      console.log(`- ${r.id} (${pct(wer(r.reference, r.hypothesis))})\n  ref: ${r.reference}\n  hyp: ${r.hypothesis}`);
    }
  }
}
