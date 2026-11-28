// Variantes de vocabulario (initial_prompt) del laboratorio. Las usan lab-vocab.ts y la app del laboratorio.
//
//   A  sin vocabulario.
//   B  lista completa: gymVocabulary().join(', ').slice(0, 900). Fue la de producción hasta el parser gym-3.
//   C  lista corta (máx. 40) con los términos que SÍ aparecen en los casos.
//      Ojo: C sale de los mismos casos que se evalúan. Es un techo optimista ("si adivináramos
//      bien qué vas a decir"), no una lista que podamos usar tal cual en producción.
//   D  la de producción desde gym-3 (speechPrompt de @palestra/parser): no mira los casos. Un nombre por ejercicio
//      y al final los términos de gym. Cabe entera en lo que Whisper usa. Con tu voz: 92% contra 90% de B.
//   E  experimento: los mismos nombres de D, pero dentro de frases como las que se dicen en el gym
//      ("banca 4 de 8 con 80, sentadilla 3 de 12…"). Whisper imita el estilo de la pista, no solo sus palabras.
//      Sale del catálogo, sin mirar los casos. Si le gana a D con tus audios, pasa a producción.
import { VOICE_EXERCISES as EXERCISES } from '@palestra/catalog';
import { gymVocabulary, SPEECH_PROMPT_CHARS, speechPrompt } from '@palestra/parser';

import { GYM_CASES } from './cases';
import { termsIn } from './lab';

// B se corta igual que lo hacía producción antes de gym-3, para poder seguir comparando contra ella.
export const MAX_PROMPT_CHARS = 900;
const MAX_SHORT = 40;

// Formas de decir series que se van alternando entre ejercicios. Inventadas, no copiadas de ningún caso.
const SCHEMES = ['4 de 8 con 80 kilos', '3 de 12', '4x10 con 60', '3 series al fallo', '5 de 5 con 100, RIR 2', '3 de 15 con 10 en cada mano', 'top set a RPE 8', 'en superserie 3 de 12', 'y un dropset'];

function sentenceVariant(): string {
  const spoken = EXERCISES.map((e) => [e.names.es, ...e.aliases].reduce((a, b) => (b.length < a.length ? b : a)));
  const parts = spoken.map((name, i) => (i % 3 === 0 ? `${name} ${SCHEMES[(i / 3) % SCHEMES.length]}` : name));
  while (parts.length > 1 && `Hoy hice ${parts.join(', ')}.`.length > SPEECH_PROMPT_CHARS) parts.shift();
  return `Hoy hice ${parts.join(', ')}.`;
}

export interface Variant {
  id: string;
  label: string;
  prompt: string;
}

export function vocabVariants(): { variants: Variant[]; termsInCases: number } {
  const vocabulary = gymVocabulary();
  const freq = new Map<string, number>();
  for (const c of GYM_CASES) for (const t of termsIn(c.transcript, vocabulary)) freq.set(t, (freq.get(t) ?? 0) + 1);
  const short = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
  return {
    variants: [
      { id: 'A', label: 'A · sin vocabulario', prompt: '' },
      { id: 'B', label: 'B · lista completa (cortada a 900)', prompt: vocabulary.join(', ').slice(0, MAX_PROMPT_CHARS) },
      { id: 'C', label: 'C · corta de los casos (techo)', prompt: short.slice(0, MAX_SHORT).join(', ') },
      { id: 'D', label: 'D · producción (corta, cabe entera)', prompt: speechPrompt() },
      { id: 'E', label: 'E · frases de gym (experimento)', prompt: sentenceVariant() },
    ],
    termsInCases: short.length,
  };
}
