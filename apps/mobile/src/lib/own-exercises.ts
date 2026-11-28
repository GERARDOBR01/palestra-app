// Tus ejercicios propios: guardados en el teléfono para verlos sin señal y en user_exercises (por el buzón).
// Se registran en packages/core (setOwnExercises) para que todas las pantallas los nombren bien.
import { setOwnExercises } from '@palestra/core';

import { readCache, writeCache } from './cache';
import type { UserExerciseRow } from './rows';
import { supabase, timeoutSignal } from './supabase';

const key = (userId: string) => `propios:${userId}`;

const apply = (rows: UserExerciseRow[]) => setOwnExercises(rows.map((r) => ({ id: r.id, name: r.names.es, regions: r.regions })));

export const readOwn = (userId: string): UserExerciseRow[] => readCache<UserExerciseRow[]>(key(userId))?.value ?? [];

function save(userId: string, rows: UserExerciseRow[]) {
  writeCache(key(userId), rows);
  apply(rows);
}

let loadedFor: string | null = null;

/** Registra los guardados en el teléfono, una vez por cuenta. Se llama al pintar la barra de abajo. */
export function ensureOwn(userId: string) {
  if (loadedFor === userId) return;
  loadedFor = userId;
  apply(readOwn(userId));
}

/** Trae los de la nube y los junta con los del teléfono (los recién creados pueden no haber subido). */
export async function syncOwn(userId: string) {
  const { data, error } = await supabase.from('user_exercises').select('id, names, regions').abortSignal(timeoutSignal());
  if (error || !data) return;
  const cloud = data as UserExerciseRow[];
  const local = readOwn(userId).filter((r) => !cloud.some((c) => c.id === r.id));
  save(userId, [...cloud, ...local]);
}

export function addOwn(userId: string, row: UserExerciseRow) {
  save(userId, [...readOwn(userId).filter((r) => r.id !== row.id), row]);
}
