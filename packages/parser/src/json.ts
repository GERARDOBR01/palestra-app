import { ProviderError } from './types';

/** Una misma pieza (hasta 12 caracteres) repetida esta cantidad de veces seguidas: el modelo se trabó. */
const MAX_REPEATS = 25;

/** True si el texto trae una pieza corta repetida en bucle ("!!!!…", "hack hack hack…"). */
export function looksDegenerate(text: string): boolean {
  for (let len = 1; len <= 12; len++) {
    const re = new RegExp(`(.{${len}})\\1{${MAX_REPEATS - 1},}`, 's');
    if (re.test(text)) return true;
  }
  return false;
}

/** Los objetos `{…}` de primer nivel del texto, con llaves balanceadas y respetando las comillas. */
function topLevelObjects(text: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"' && depth > 0) inString = true;
    else if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}' && depth > 0) {
      depth--;
      if (depth === 0) found.push(text.slice(start, i + 1));
    }
  }
  return found;
}

/**
 * Lo que respondió el modelo, como objeto. Acepta el objeto ya parseado, el texto JSON, o texto con JSON adentro
 * (algunos modelos escriben su razonamiento antes): se queda con el último objeto que parsee y tenga `key`.
 * Si no hay nada usable, lanza un ProviderError (502) para que se reintente o se pase al respaldo.
 */
export function parseModelJson(out: unknown, key = 'exercises'): unknown {
  if (out === undefined || out === null || out === '') throw new ProviderError('El modelo no devolvió nada', 502);
  if (typeof out !== 'string') return out;
  try {
    return JSON.parse(out);
  } catch {
    // sigue abajo
  }
  const candidates = topLevelObjects(out).reverse();
  for (const c of candidates) {
    try {
      const v = JSON.parse(c) as unknown;
      if (v && typeof v === 'object' && key in v) return v;
    } catch {
      // probar el siguiente
    }
  }
  const why = looksDegenerate(out) ? 'se trabó repitiendo texto' : 'no devolvió JSON';
  throw new ProviderError(`El modelo ${why}: ${out.slice(0, 80)}…`, 502);
}
