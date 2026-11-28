// Los ejercicios propios (id u_*): lo que no está en el catálogo. Viven en user_exercises, con su nombre y las zonas
// que cargan. La app los registra aquí al abrir, para que se nombren bien y sumen a la fatiga de sus zonas.
// Es el único estado de packages/core: una lista que la app llena; las funciones siguen sin tocar nada más.
import { normalizeTerm, type BodyRegion } from '@palestra/catalog';

export interface OwnExercise {
  id: string;
  name: string;
  regions: BodyRegion[];
}

const OWN = new Map<string, OwnExercise>();

/** Reemplaza la lista de ejercicios propios. */
export function setOwnExercises(list: OwnExercise[]) {
  OWN.clear();
  for (const e of list) OWN.set(e.id, e);
}

export const ownExercise = (id: string): OwnExercise | null => OWN.get(id) ?? null;

/** El id de un ejercicio nuevo a partir de su nombre: «Remo landmine» → u_remo_landmine. Nunca repite uno que ya existe. */
export function ownId(name: string, taken: Set<string>): string {
  const slug =
    normalizeTerm(name)
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'ejercicio';
  let id = `u_${slug}`;
  for (let n = 2; taken.has(id); n++) id = `u_${slug}_${n}`;
  return id;
}

/** Los propios que coinciden con lo escrito, sin importar acentos. */
export function searchOwn(query: string, list: OwnExercise[] = [...OWN.values()]): OwnExercise[] {
  const q = normalizeTerm(query);
  return q ? list.filter((e) => normalizeTerm(e.name).includes(q)) : list;
}
