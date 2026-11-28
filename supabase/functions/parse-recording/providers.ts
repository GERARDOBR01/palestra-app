// El adaptador: qué oído y qué cerebros usa producción. Cambiar de proveedor es cambiar este archivo.
// Producción: Whisper turbo y GPT-OSS 120B en Workers AI. Gemini de respaldo solo con plan de pago (abajo).
// Ver docs/decisions/0008 y, cuando exista, la 0006 con la elección hecha con datos reales.
//
// Secretos (npx supabase secrets set NOMBRE=valor):
//   CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN   obligatorios: oído y cerebro principal (Workers AI por REST)
//   GEMINI_API_KEY + GEMINI_PAID=true             opcional: suma Gemini como oído y cerebro de respaldo, solo con un
//                                                 plan de pago. El gratis puede usar lo que se le manda para mejorar
//                                                 sus productos, y aquí van tu voz y tus dolores (decisión 0019).
//   GEMINI_MODEL                                  opcional: por defecto gemini-3.5-flash-lite
import { cloudflareParser, cloudflareWhisper, geminiParser, geminiTranscriber } from '../_shared/palestra.js';

// El bundle es JavaScript: los tipos se infieren de las funciones, no se importan.
type SpeechToText = ReturnType<typeof cloudflareWhisper>;
type GymParser = ReturnType<typeof cloudflareParser>;

type Env = (name: string) => string | undefined;

function required(env: Env, name: string): string {
  const value = env(name);
  if (!value) throw new Error(`Falta el secreto ${name} (npx supabase secrets set ${name}=...).`);
  return value;
}

const geminiModel = (env: Env) => env('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite';
/** La llave de Gemini, solo si se dijo que el plan es de pago (`GEMINI_PAID=true`). Sin eso, Gemini no se usa. */
const geminiKey = (env: Env) => (env('GEMINI_PAID') === 'true' ? env('GEMINI_API_KEY') : undefined);

/** En orden: el primero es el principal; los demás, respaldo. */
export function ears(env: Env): SpeechToText[] {
  const gemini = geminiKey(env);
  return [
    cloudflareWhisper({ accountId: required(env, 'CLOUDFLARE_ACCOUNT_ID'), apiToken: required(env, 'CLOUDFLARE_API_TOKEN') }),
    ...(gemini ? [geminiTranscriber({ apiKey: gemini, model: geminiModel(env) })] : []),
  ];
}

/** En orden: el primero es el principal; los demás, respaldo. */
export function brains(env: Env): GymParser[] {
  const accountId = required(env, 'CLOUDFLARE_ACCOUNT_ID');
  const apiToken = required(env, 'CLOUDFLARE_API_TOKEN');
  const gemini = geminiKey(env);
  return [
    cloudflareParser({ accountId, apiToken, model: '@cf/openai/gpt-oss-120b' }),
    ...(gemini ? [geminiParser({ apiKey: gemini, model: geminiModel(env) })] : []),
  ];
}
