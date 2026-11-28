// El entreno en curso, guardado en el teléfono con cada cambio: si la app se cierra en el gym, no se pierde nada.
// Uno a la vez por cuenta. Se borra al guardarlo (pasa al buzón de salida) o al descartarlo.
import type { Draft } from '@palestra/core';

import { clearCache, readCache, writeCache } from './cache';

const key = (userId: string) => `entreno:${userId}`;

export const readDraft = (userId: string): Draft | null => readCache<Draft>(key(userId))?.value ?? null;
export const saveDraft = (userId: string, d: Draft) => writeCache(key(userId), d);
export const clearDraft = (userId: string) => clearCache(key(userId));

/** Dónde Hoy guarda lo último que leyó de la nube: el entreno lo usa para armar la rutina, también sin señal. */
export const dayKey = (userId: string) => `dia:${userId}`;
export const historyKey = (userId: string) => `historial2:${userId}`;
