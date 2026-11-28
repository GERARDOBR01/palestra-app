import { normalizeTerm } from '@palestra/catalog';

// "cuatro" y "4" son lo mismo para el registro: no se cuentan como error de transcripción.
const NUMBER_WORDS: Record<string, string> = {
  un: '1', uno: '1', una: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8',
  nueve: '9', diez: '10', once: '11', doce: '12', trece: '13', catorce: '14', quince: '15', veinte: '20',
  treinta: '30', cuarenta: '40', cincuenta: '50', sesenta: '60', setenta: '70', ochenta: '80', noventa: '90',
  cien: '100', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', eight: '8', ten: '10', twelve: '12',
};

export function words(text: string): string[] {
  return normalizeTerm(text)
    .replace(/(\d)x(\d)/g, '$1 x $2')
    .replace(/[^\p{L}\p{N}.\s-]/gu, ' ')
    .split(/[\s-]+/)
    .map((w) => w.replace(/\.$/, ''))
    .filter(Boolean)
    .map((w) => NUMBER_WORDS[w] ?? w);
}

/** Tasa de error por palabra: ediciones mínimas (cambiar, quitar, agregar) entre el número de palabras esperadas. */
export function wer(expected: string, actual: string): number {
  const a = words(expected);
  const b = words(actual);
  if (a.length === 0) return b.length === 0 ? 0 : 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length]! / a.length;
}
