// El permiso para guardar datos de salud: lo que te duele, cómo llegas y tus entrenos. La ley de datos personales
// de México pide consentimiento expreso para los datos sensibles, y la salud lo es (decisión 0020). Se pide con una
// casilla al crear la cuenta y, a quien ya la tenía, una vez al entrar (permiso.tsx).
// Se guarda en la cuenta (user_metadata) con la fecha y la versión del texto, para saber qué aceptó y cuándo.
import type { User } from '@supabase/supabase-js';

/** Si el texto cambia de fondo, sube la versión. Cambiar el nombre (Palestra, luego Pankra, luego Rolar; 28-nov-2026) no lo cambia de fondo: mismos datos, mismo fin, mismo responsable. */
export const CONSENT_VERSION = 1;

export const CONSENT_TEXT =
  'Acepto que Rolar guarde lo que me duele, cómo llego y mis entrenos, que son datos de salud, para decirme qué entrenar.';

export const consentData = () => ({ health_consent_at: new Date().toISOString(), health_consent_version: CONSENT_VERSION });

export const hasConsent = (user: Pick<User, 'user_metadata'> | null | undefined): boolean =>
  typeof user?.user_metadata?.health_consent_at === 'string';
