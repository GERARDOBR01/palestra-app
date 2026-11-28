// Tus preferencias: se guardan en el teléfono, por cuenta. No hace falta la nube para algo que solo cambia cómo se ve.
import { fitFor, styleFor, type Belt, type BjjSchedule, type Experience, type Fit, type Gear, type Place, type TrainingGoal, type TrainingStyle } from '@palestra/core';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';

import { readCache, subscribe, writeCache } from './cache';
import { useSession } from './session';

export interface Prefs {
  /**
   * Cómo entrenas: con la hoja (el día entero de un vistazo, sin descansos ni avisos; al terminar, «Salió como en la hoja»)
   * o guiado (una serie a la vez, con el descanso).
   */
  mode: 'sheet' | 'guided';
  /** La unidad con que empieza un peso nuevo. Cada ejercicio la puede cambiar. */
  unit: 'kg' | 'lb';
  /** Segundos de descanso entre series, o 'auto': más en los básicos, menos en los aislados. */
  rest: 'auto' | number;
  /**
   * En el guiado: si el descanso arranca solo al marcar una serie ('auto') o solo cuando tocas «Descansar» ('manual').
   * Hay quien no quiere estar al pendiente del reloj (decisión 0014).
   */
  restStart: 'auto' | 'manual';
  /** El aviso del domingo de que hay carta nueva. Escondido desde la decisión 0014: ya no se programa. */
  letter: boolean;
  /** La notificación fija con la serie que sigue, para el teléfono bloqueado. */
  lockScreen: boolean;
  /** Tu barra y tus discos, por unidad. Vacío: barra olímpica y los discos de siempre. */
  gear: { kg?: Gear; lb?: Gear };
  /** Tu estilo en el gym, de antes de la bienvenida nueva. Si dijiste tu meta (`goal`), manda la meta. Null: bodybuilding. */
  style: TrainingStyle | null;
  /** Para qué entrenas (bienvenida, decisión 0017). Decide el estilo y las repeticiones de partida. */
  goal: TrainingGoal | null;
  /** Tus días de gym (0 = domingo). Con ellos, un día que no es de gym va a descanso. Null: cada día se decide solo. */
  gymDays: number[] | null;
  /** Cuánto llevas entrenando: tope de técnica de lo que la app propone. */
  experience: Experience | null;
  /** Dónde entrenas: solo salen ejercicios que puedes hacer ahí. */
  place: Place | null;
  /** Cuánto tiempo tienes por sesión, en minutos. Null si no lo has dicho: los ejercicios de siempre. */
  minutes: number | null;
  /** Tus días fijos de jiu jitsu y qué haces ahí. Null si no tienes. */
  bjj: BjjSchedule | null;
  /** El último día de jiu jitsu fijo que ya contestaste («¿Fuiste ayer?»), para no preguntarlo otra vez. */
  bjjAnswered: string | null;
  /** Tu cinta: la lleva puesta la persona de los días de jiu jitsu. */
  belt: Belt;
  /** Si ya pasaste por la bienvenida (app/bienvenida.tsx). */
  onboarded: boolean;
  /** La hora del aviso de tus días de gym (0-23), o null: sin aviso. Se ofrece al terminar la bienvenida. */
  reminder: number | null;
  /** Cómo se pintan las personas (decisión 0023): atardecer (siluetas contra el sol) o emblema (blanco en el disco). */
  art: Art;
  /** Qué bienvenida viste: quien vio una anterior a `WELCOME_VERSION` la ve una vez más (las preguntas cambiaron). */
  welcome: number;
  /** Tu foto de perfil: un archivo en la carpeta de la app (lib/avatar.ts). Solo en este teléfono. */
  avatar: string | null;
  /** Cómo te llamas en tu tarjeta de Tú. Solo en este teléfono. */
  name: string;
  /** Si «Cómo llegas» se llena con tu sueño y tu pulso de Health Connect (lib/health.ts). */
  health: boolean;
}

// La hoja es lo normal (decisión 0014): el guiado se elige en la bienvenida o en Tú.
export const DEFAULT_PREFS: Prefs = {
  mode: 'sheet',
  unit: 'kg',
  rest: 'auto',
  restStart: 'auto',
  letter: true,
  lockScreen: true,
  gear: {},
  style: null,
  goal: null,
  gymDays: null,
  experience: null,
  place: null,
  minutes: null,
  bjj: null,
  bjjAnswered: null,
  belt: 'white',
  onboarded: false,
  reminder: null,
  art: 'atardecer',
  welcome: 0,
  avatar: null,
  name: '',
  health: false,
};

/** La bienvenida de ahora (decisión 0017). Súbelo si cambian las preguntas y todos deben contestarlas otra vez. */
export const WELCOME_VERSION = 2;

const key = (userId: string) => `prefs:${userId}`;

/** Lo que usa la rutina de tus respuestas: el estilo (de tu meta, o el de antes), la meta y el filtro de nivel y equipo. */
export function routineProfile(p: Prefs): { style?: TrainingStyle; goal?: TrainingGoal; fit: Fit } {
  const style = p.goal ? styleFor(p.goal, p.gymDays?.length ?? 0) : p.style;
  return { ...(style ? { style } : {}), ...(p.goal ? { goal: p.goal } : {}), fit: fitFor(p.experience, p.place) };
}

export type Art = 'atardecer' | 'emblema';

export const readPrefs = (userId: string | undefined): Prefs =>
  userId ? { ...DEFAULT_PREFS, ...(readCache<Partial<Prefs>>(key(userId))?.value ?? {}) } : DEFAULT_PREFS;

/** Las preferencias y cómo cambiarlas. Cada pantalla las lee al abrirse y al volver a ella. */
export function usePrefs(): [Prefs, (patch: Partial<Prefs>) => void] {
  const userId = useSession().session?.user.id;
  const [prefs, setPrefs] = useState(() => readPrefs(userId));
  // Al volver a una pantalla (las pestañas no se cierran), lo que cambió otra.
  useFocusEffect(useCallback(() => setPrefs(readPrefs(userId)), [userId]));
  const change = useCallback(
    (patch: Partial<Prefs>) => {
      if (!userId) return;
      // Sobre lo guardado, no sobre lo que leyó esta pantalla: otra pudo cambiar algo mientras tanto.
      // Se escribe aquí mismo, así una pantalla que se cierra justo después no pierde el cambio.
      const next = { ...readPrefs(userId), ...patch };
      writeCache(key(userId), next);
      setPrefs(next);
    },
    [userId],
  );
  return [prefs, change];
}

/**
 * El estilo de los dibujos, al momento: si lo cambias en Tú, cada persona en pantalla se vuelve a pintar (escucha la
 * llave de tus preferencias en la memoria del teléfono). Sin sesión, el de siempre.
 */
export function useArt(): Art {
  const userId = useSession().session?.user.id;
  // useSyncExternalStore: React lee el valor de afuera (la memoria del teléfono) y se vuelve a pintar cuando avisa.
  const listen = useCallback((notify: () => void) => (userId ? subscribe(key(userId), notify) : () => {}), [userId]);
  return useSyncExternalStore(listen, () => readPrefs(userId).art);
}
