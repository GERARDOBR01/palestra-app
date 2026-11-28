// Cuándo corren las colas del teléfono: al abrir la app, al volver a ella y cada poco mientras está abierta.
import { useEffect } from 'react';
import { AppState } from 'react-native';

const TICK_MS = 15_000;

export function useQueueRunner(run: () => unknown) {
  useEffect(() => {
    run();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run());
    const timer = setInterval(run, TICK_MS);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [run]);
}
