// Escribe las variantes de vocabulario del experimento 2 para transcribe.py (la definición está en lab-variants.ts).
// Uso: npm run lab:vocab -w @palestra/evals
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { vocabVariants } from './lab-variants';

const { variants, termsInCases } = vocabVariants();
const variantes = Object.fromEntries(variants.map((v) => [v.id, v.prompt]));

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'lab-stt', 'data', 'synth', 'vocab.json');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ variantes, terminosEnCasos: termsInCases }, null, 2));
console.log(`B: ${variantes.B!.length} caracteres, termina en "…${variantes.B!.slice(-20)}"`);
console.log(`C: ${variantes.C!.split(', ').length} de ${termsInCases} términos que aparecen en los casos`);
console.log(`→ ${out}`);
