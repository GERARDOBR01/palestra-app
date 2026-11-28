// Notas fijas por ejercicio («asiento en 4», «agarre cerrado»): se ven cada vez que lo abres en Entreno.
// Viven en el teléfono, por cuenta, como tus rutinas. Pasarlas a la nube (tabla `exercise_notes`) queda para cuando se
// pueda desplegar: ver NEXT.md.
import { useCallback, useState } from 'react';

import { readCache, writeCache } from './cache';
import { useSession } from './session';

const key = (userId: string) => `exercise-notes:${userId}`;

export function useExerciseNotes(): { notes: Record<string, string>; setNote: (exerciseId: string, note: string) => void } {
  const userId = useSession().session?.user.id;
  const [notes, setNotes] = useState<Record<string, string>>(() => (userId ? (readCache<Record<string, string>>(key(userId))?.value ?? {}) : {}));
  const setNote = useCallback(
    (exerciseId: string, note: string) => {
      if (!userId) return;
      setNotes((all) => {
        const next = { ...all };
        const text = note.trim();
        if (text) next[exerciseId] = text;
        else delete next[exerciseId];
        writeCache(key(userId), next);
        return next;
      });
    },
    [userId],
  );
  return { notes, setNote };
}
