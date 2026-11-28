import { describe, expect, it } from 'vitest';

import { syncRoutines } from './routines-sync';
import type { Template } from './templates';

const t = (id: string): Template => ({ id, name: id, focus: null, exercises: [], saved_at: '2026-11-01T10:00:00.000Z' });

describe('syncRoutines', () => {
  it('lo que espera en el buzón no se toca', () => {
    expect(syncRoutines({ templates: [t('a')], updated_at: '2026-11-27T10:00:00.000Z' }, { templates: [t('b')], updated_at: '2026-11-28T10:00:00+00:00' }, true)).toEqual({ kind: 'keep' });
  });

  it('sin nada en la nube, sube lo del teléfono; si no hay nada, nada', () => {
    expect(syncRoutines({ templates: [t('a')], updated_at: null }, null, false)).toEqual({ kind: 'push' });
    expect(syncRoutines({ templates: [], updated_at: null }, null, false)).toEqual({ kind: 'keep' });
  });

  it('teléfono nuevo o reinstalado: toma las de la nube', () => {
    expect(syncRoutines({ templates: [], updated_at: null }, { templates: [t('a')], updated_at: '2026-11-27T10:00:00+00:00' }, false)).toEqual({
      kind: 'adopt',
      templates: [t('a')],
      push: false,
    });
  });

  it('rutinas de antes de la nube en los dos lados: se juntan sin repetir y se suben', () => {
    const step = syncRoutines({ templates: [t('a'), t('c')], updated_at: null }, { templates: [t('a'), t('b')], updated_at: '2026-11-27T10:00:00+00:00' }, false);
    expect(step).toEqual({ kind: 'adopt', templates: [t('a'), t('b'), t('c')], push: true });
  });

  it('gana la más reciente, aunque las fechas vengan escritas distinto', () => {
    const phone = { templates: [t('a')], updated_at: '2026-11-27T10:00:00.000Z' };
    expect(syncRoutines(phone, { templates: [t('b')], updated_at: '2026-11-27T09:00:00+00:00' }, false)).toEqual({ kind: 'push' });
    expect(syncRoutines(phone, { templates: [t('b')], updated_at: '2026-11-27T11:00:00+00:00' }, false)).toEqual({ kind: 'adopt', templates: [t('b')], push: false });
    expect(syncRoutines(phone, { templates: [t('a')], updated_at: '2026-11-27T10:00:00+00:00' }, false)).toEqual({ kind: 'keep' });
  });

  it('borrar todas también cuenta como cambio', () => {
    expect(syncRoutines({ templates: [], updated_at: '2026-11-27T12:00:00.000Z' }, { templates: [t('a')], updated_at: '2026-11-27T10:00:00+00:00' }, false)).toEqual({ kind: 'push' });
  });
});
