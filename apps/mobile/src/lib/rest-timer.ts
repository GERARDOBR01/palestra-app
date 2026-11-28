// El descanso entre series. Arranca al marcar una serie; con la pantalla encendida se ve el reloj y vibra al terminar.
// Con la pantalla apagada avisa una notificación local programada en el teléfono: sin servidor y sin costo.
// Cuánto dura sale de packages/core (restSeconds) o de lo que elegiste en Tú.
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Vibration } from 'react-native';

import { restLeft } from '@palestra/core';

import { CHANNEL, prepareNotifications } from './notify';

async function schedule(seconds: number): Promise<string | null> {
  if (!(await prepareNotifications())) return null;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Descanso terminado', body: 'A la siguiente serie.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(1, seconds), channelId: CHANNEL.rest },
    });
  } catch {
    return null;
  }
}

function cancel(id: string | null) {
  if (id) Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

function buzz() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  if (Platform.OS === 'android') Vibration.vibrate([0, 300, 150, 300]);
}

export interface RestTimer {
  running: boolean;
  /** Segundos que faltan. */
  left: number;
  /** Segundos con que empezó, para la barra. */
  total: number;
  /** Cuándo termina (ms), o null si no hay descanso. */
  endsAt: number | null;
  start(seconds: number): void;
  /** Suma o resta segundos (−15, +15). */
  add(seconds: number): void;
  skip(): void;
}

export function useRestTimer(): RestTimer {
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const notification = useRef<string | null>(null);
  /** Sube con cada cambio: así una notificación que se programó tarde no queda viva. */
  const generation = useRef(0);

  const reschedule = useCallback((endsAt: number | null) => {
    const g = ++generation.current;
    cancel(notification.current);
    notification.current = null;
    if (endsAt === null) return;
    schedule(Math.round((endsAt - Date.now()) / 1000)).then((id) => {
      if (g === generation.current) notification.current = id;
      else cancel(id);
    });
  }, []);

  useEffect(() => {
    if (!rest) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= rest.endsAt) {
        // Si la app estuvo en segundo plano, ya avisó la notificación: no se vibra tarde.
        if (n - rest.endsAt < 3000) buzz();
        notification.current = null;
        setRest(null);
      }
    }, 250);
    return () => clearInterval(t);
  }, [rest]);

  useEffect(() => () => reschedule(null), [reschedule]);

  const start = useCallback(
    (seconds: number) => {
      const n = Date.now();
      setNow(n);
      setRest({ endsAt: n + seconds * 1000, total: seconds });
      reschedule(n + seconds * 1000);
    },
    [reschedule],
  );

  const add = useCallback(
    (seconds: number) => {
      if (!rest) return;
      const endsAt = Math.max(Date.now() + 1000, rest.endsAt + seconds * 1000);
      setRest({ endsAt, total: Math.max(rest.total, Math.ceil((endsAt - Date.now()) / 1000)) });
      reschedule(endsAt);
    },
    [rest, reschedule],
  );

  const skip = useCallback(() => {
    setRest(null);
    reschedule(null);
  }, [reschedule]);

  return { running: !!rest, left: rest ? restLeft(rest.endsAt, now) : 0, total: rest?.total ?? 0, endsAt: rest?.endsAt ?? null, start, add, skip };
}
