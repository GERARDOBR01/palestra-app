import { describe, expect, it } from 'vitest';

import { deliver, isDueItem, replaceItem, type OutboxDeps } from './outbox-steps';
import { PermanentError, TimeoutError } from './retry';
import { MAX_ATTEMPTS } from './upload-steps';

const NEW = { id: 'checkin:2026-11-12', user_id: 'user-1', kind: 'checkin' as const, payload: { energy: 'low' } };

function deps(send: OutboxDeps['send']) {
  return { send };
}

describe('replaceItem', () => {
  it('lo nuevo empieza en la versión 1 y listo para mandarse', () => {
    const item = replaceItem(null, NEW, 100);
    expect(item).toMatchObject({ version: 1, attempts: 0, failed_at: null, created_at: 100, payload: '{"energy":"low"}' });
    expect(isDueItem(item, 100)).toBe(true);
  });

  it('con la misma llave reemplaza lo pendiente: sube la versión y olvida los fallos', () => {
    const first = { ...replaceItem(null, NEW, 100), attempts: 3, last_error: 'sin red', next_try_at: 999, failed_at: 5 };
    const second = replaceItem(first, { ...NEW, payload: { energy: 'high' } }, 200);
    expect(second).toMatchObject({ version: 2, attempts: 0, last_error: null, failed_at: null, created_at: 100 });
    expect(JSON.parse(second.payload)).toEqual({ energy: 'high' });
  });
});

describe('deliver', () => {
  it('manda lo guardado tal cual', async () => {
    const sent: unknown[] = [];
    const r = await deliver(replaceItem(null, NEW, 0), deps(async (kind, p) => void sent.push([kind, p])));
    expect(r).toEqual({ sent: true });
    expect(sent).toEqual([['checkin', { energy: 'low' }]]);
  });

  it('sin red se queda pendiente y avisa que no vale la pena seguir con lo demás', async () => {
    const r = await deliver(replaceItem(null, NEW, 0), deps(async () => Promise.reject(new Error('Network request failed'))), () => 1_000);
    expect(r).toMatchObject({ sent: false, transient: true, item: { attempts: 1, next_try_at: 6_000, failed_at: null } });
  });

  it('si la nube dice que el dato no sirve, deja de intentar pero no lo borra', async () => {
    const r = await deliver(replaceItem(null, NEW, 0), deps(async () => Promise.reject(new PermanentError('esfuerzo fuera de 1-10'))), () => 7);
    expect(r).toMatchObject({ sent: false, transient: false, item: { failed_at: 7, last_error: 'esfuerzo fuera de 1-10' } });
  });

  it('sin señal no se rinde nunca y vuelve a probar a lo más cada minuto', async () => {
    const tired = { ...replaceItem(null, NEW, 0), attempts: MAX_ATTEMPTS + 5 };
    const r = await deliver(tired, deps(async () => Promise.reject(new Error('TypeError: Network request failed'))), () => 3);
    expect(r).toMatchObject({ sent: false, transient: true, item: { failed_at: null, next_try_at: 60_003 } });
    const late = await deliver(tired, deps(async () => Promise.reject(new TimeoutError('Mandar a la nube: no respondió'))), () => 3);
    expect(late).toMatchObject({ sent: false, item: { failed_at: null } });
  });

  it('después de muchos intentos deja de intentar', async () => {
    const tired = { ...replaceItem(null, NEW, 0), attempts: MAX_ATTEMPTS - 1 };
    const r = await deliver(tired, deps(async () => Promise.reject(new Error('500'))), () => 3);
    expect(r).toMatchObject({ sent: false, item: { failed_at: 3 } });
  });
});
