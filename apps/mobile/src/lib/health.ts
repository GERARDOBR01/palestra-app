// Health Connect: lo que mide tu reloj o tu teléfono. Palestra solo lee tu sueño de anoche y tu pulso en reposo, y con
// eso llena «Cómo llegas» (core/body-signals.ts). Nada de esto sale del teléfono: no se guarda en la nube.
// Si Health Connect no está instalado, no hay permiso o algo falla, simplemente no se usa: la app sigue igual.
import { addDays, type BodySignals } from '@palestra/core';
import { Platform } from 'react-native';
import { getGrantedPermissions, getSdkStatus, initialize, readRecords, requestPermission, SdkAvailabilityStatus } from 'react-native-health-connect';

const PERMISSIONS = [
  { accessType: 'read', recordType: 'SleepSession' },
  { accessType: 'read', recordType: 'RestingHeartRate' },
] as const;

export type HealthState = 'ready' | 'no-permission' | 'not-installed' | 'unsupported';

/** Si se puede usar Health Connect en este teléfono, y si ya diste permiso. */
export async function healthState(): Promise<HealthState> {
  if (Platform.OS !== 'android') return 'unsupported';
  try {
    const status = await getSdkStatus();
    if (status !== SdkAvailabilityStatus.SDK_AVAILABLE) return 'not-installed';
    if (!(await initialize())) return 'not-installed';
    const granted = await getGrantedPermissions();
    const has = (t: string) => granted.some((p) => p.recordType === t && p.accessType === 'read');
    return has('SleepSession') || has('RestingHeartRate') ? 'ready' : 'no-permission';
  } catch {
    return 'unsupported';
  }
}

/** Pide el permiso de leer sueño y pulso en reposo. true si diste al menos uno. */
export async function connectHealth(): Promise<boolean> {
  try {
    if (!(await initialize())) return false;
    const granted = await requestPermission([...PERMISSIONS]);
    return granted.some((p) => p.accessType === 'read');
  } catch {
    return false;
  }
}

/** Local, a una hora del día: `day` YYYY-MM-DD. */
const atHour = (day: string, hour: number) => {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, hour).toISOString();
};

// Una lectura por día y por hora basta: Hoy se vuelve a pintar seguido.
let memo: { key: string; value: BodySignals | null } | null = null;

/** Tu sueño de anoche (de las 6 p. m. de ayer al mediodía de hoy) y tu pulso en reposo de hoy y de las dos semanas antes. */
export async function readBody(today: string): Promise<BodySignals | null> {
  const key = `${today}-${new Date().getHours()}`;
  if (memo?.key === key) return memo.value;
  let value: BodySignals | null = null;
  try {
    if (!(await initialize())) return null;
    const [sleep, hr] = await Promise.all([
      readRecords('SleepSession', { timeRangeFilter: { operator: 'between', startTime: atHour(addDays(today, -1), 18), endTime: atHour(today, 12) } }).catch(
        () => null,
      ),
      readRecords('RestingHeartRate', { timeRangeFilter: { operator: 'between', startTime: atHour(addDays(today, -15), 0), endTime: new Date().toISOString() } }).catch(
        () => null,
      ),
    ]);
    const sleepMinutes = sleep?.records.length
      ? Math.round(sleep.records.reduce((n, r) => n + (Date.parse(r.endTime) - Date.parse(r.startTime)), 0) / 60_000)
      : null;
    // Un valor por día: el último de cada día. Hoy, aparte; los días anteriores dicen cuál es tu normal.
    const byDay = new Map<string, number>();
    for (const r of [...(hr?.records ?? [])].sort((a, b) => Date.parse(a.time) - Date.parse(b.time))) {
      const t = new Date(r.time);
      const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
      byDay.set(day, r.beatsPerMinute);
    }
    const restingHr = byDay.get(today) ?? null;
    byDay.delete(today);
    value = sleepMinutes === null && restingHr === null ? null : { sleepMinutes, restingHr, pastRestingHr: [...byDay.values()] };
  } catch {
    value = null;
  }
  memo = { key, value };
  return value;
}

/** Para que, al conectar o desconectar, la siguiente lectura sea nueva. */
export function forgetBody() {
  memo = null;
}
