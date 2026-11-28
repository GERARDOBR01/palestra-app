// El tipo de una serie, como se elige en el entreno: normal, calentamiento, al fallo o descendente.
// En el registro vive en dos campos (`set_type` y `to_failure`); aquí se leen y se escriben juntos.
import type { GymSet } from '@palestra/catalog';

export type SetKind = 'normal' | 'warmup' | 'failure' | 'drop';

export const SET_KINDS: SetKind[] = ['normal', 'warmup', 'failure', 'drop'];
export const SET_KIND_NAME: Record<SetKind, string> = { normal: 'normal', warmup: 'calentamiento', failure: 'al fallo', drop: 'descendente' };
/** La letra que va en el círculo de la serie; la normal lleva su número. */
export const SET_KIND_MARK: Record<SetKind, string | null> = { normal: null, warmup: 'C', failure: 'F', drop: 'D' };

export function setKind(s: GymSet): SetKind {
  if (s.set_type === 'warmup') return 'warmup';
  if (s.set_type === 'drop') return 'drop';
  return s.to_failure ? 'failure' : 'normal';
}

/** La misma serie con otro tipo. Los tipos que no se eligen aquí (top, backoff…) se pierden al cambiarla: es lo que se pidió. */
export function withSetKind(s: GymSet, kind: SetKind): GymSet {
  const { set_type: _type, to_failure: _fail, ...rest } = s;
  if (kind === 'warmup') return { ...rest, set_type: 'warmup' };
  if (kind === 'drop') return { ...rest, set_type: 'drop' };
  if (kind === 'failure') return { ...rest, to_failure: true };
  return rest;
}

/** Lo mismo como parche para `updateSet`: lo que va en `undefined` se borra de la serie. */
export function setKindPatch(kind: SetKind): Pick<GymSet, 'set_type' | 'to_failure'> | { set_type: undefined; to_failure: undefined | true } {
  return { set_type: kind === 'warmup' ? 'warmup' : kind === 'drop' ? 'drop' : undefined, to_failure: kind === 'failure' ? true : undefined } as never;
}

/** El tipo que sigue al mantener presionada la serie: normal → calentamiento → al fallo → descendente → normal. */
export const nextSetKind = (kind: SetKind): SetKind => SET_KINDS[(SET_KINDS.indexOf(kind) + 1) % SET_KINDS.length]!;

/**
 * Con cuánta intensidad ir, en palabras de hoja de gym: el calentamiento es ligera, la normal pesada,
 * y la que va al fallo, al fallo. Singular y plural, para «2 pesadas».
 */
export const EFFORT_WORD: Record<SetKind, [string, string]> = {
  warmup: ['ligera', 'ligeras'],
  normal: ['pesada', 'pesadas'],
  failure: ['al fallo', 'al fallo'],
  drop: ['descendente', 'descendentes'],
};

/** Las series que cuentan como trabajo: todo menos el calentamiento. */
export const isWork = (s: GymSet): boolean => s.set_type !== 'warmup';
