import { GYM_TERMS, GymLog, VOICE_EXERCISES } from '@palestra/catalog';
import { z } from 'zod';

import type { UserAlias } from './types';

// Se sube cada vez que cambian las instrucciones o el esquema, para saber con qué parser se procesó cada registro.
// gym-4: el cerebro recibe los alias personales de quien habla.
// gym-5: el catálogo 5 (el libro). La voz sigue con los mismos 99 ejercicios (`VOICE_EXERCISES`), ahora con los alias del libro.
export const PARSER_VERSION = 'gym-5';

/** Cuántos alias personales caben en el prompt. Los primeros son los más recientes. */
export const MAX_PROMPT_ALIASES = 80;

const CATALOG_IDS = new Set(VOICE_EXERCISES.map((e) => e.id));

function catalogLines(): string {
  return VOICE_EXERCISES.map((e) => `${e.id} | ${e.names.es} | ${e.names.en} | ${e.aliases.join(', ')}`).join('\n');
}

/**
 * Los alias personales que el cerebro puede usar: solo los que apuntan al catálogo (los ejercicios propios `u_*`
 * no están en el esquema), sin repetir y hasta `MAX_PROMPT_ALIASES`.
 */
export function promptAliases(aliases: UserAlias[]): UserAlias[] {
  const seen = new Set<string>();
  return aliases
    .filter((a) => a.term.trim() && CATALOG_IDS.has(a.exercise_id) && !seen.has(a.term) && seen.add(a.term))
    .slice(0, MAX_PROMPT_ALIASES);
}

function aliasSection(aliases: UserAlias[]): string {
  const usable = promptAliases(aliases);
  if (usable.length === 0) return '';
  return `

CÓMO DICE ESTA PERSONA ALGUNOS EJERCICIOS (aprendido de sus correcciones; si lo dice así, es ese ejercicio y es seguro):
${usable.map((a) => `"${a.term}" → ${a.exercise_id}`).join('\n')}`;
}

// Reglas generales del dominio, no de casos concretos: si una regla solo sirve para un caso de prueba, no va aquí.
// Los alias van al final: son de esta persona y pesan más que lo general.
export function gymSystemPrompt(aliases: UserAlias[] = []): string {
  return `Eres el parser de registros de gym de Palestra. Recibes lo que una persona dijo en voz alta (transcrito, puede tener errores de transcripción) al terminar de entrenar, normalmente en español de México mezclado con inglés.
Devuelve SOLO un JSON con lo que se dijo, siguiendo el esquema.

CATÁLOGO DE EJERCICIOS (id | nombre es | nombre en | otras formas de decirlo):
${catalogLines()}

REGLAS
- exercise_id debe ser un id EXACTO del catálogo. Reconoce también formas de decirlo que no estén en la lista si son claramente ese ejercicio.
- Si dedujiste el ejercicio de una descripción vaga ("la máquina de pecho", "unas de bíceps") o dudas entre dos, pon "confidence": "doubtful". Si es claro, omite el campo.
- Si algo es un ejercicio o actividad que no está en el catálogo, ponlo en "unknown" como { "text": lo que se dijo, "guess": qué crees que es } y NO lo incluyas en "exercises". Nunca inventes ids.
- Una entrada por ejercicio, en el orden en que se dijo. Cada serie es un objeto en "sets".
- "4 de 8", "4x8", "4 series de 8" = 4 series iguales de 8 repeticiones. "60 por 10" = una serie de 10 reps con 60.
- Si un esquema se aplica a varios ejercicios ("todo 3 de 12"), aplícalo a cada uno.
- Peso: "weight" es el número dicho y "unit" es "kg" o "lb". Si no se dice unidad, es "kg". Si no se dijo peso, no pongas weight ni unit.
- "per_side": true solo si se dice que el peso es por lado, por mano o en cada mano.
- Si se corrige algo ("no espera, fueron 170", "bueno la última fueron 10"), usa SOLO el valor corregido.
- "to_failure": true en las series que se dicen al fallo. "rir": el número de RIR dicho.
- Un dropset es una serie extra al final con el peso nuevo.
- Series por tiempo (plancha, etc.): "duration_s" en segundos, sin reps.
- "rpe" en una serie solo si se dijo el RPE de esa serie ("top set a RPE 8"). Si se dijo de toda la sesión, va en "session_rpe".
- "set_type" solo si se nombra el tipo: warmup (calentamiento), top (top set), backoff (back-off), drop, amrap, myo (myo-reps), cluster. No lo pongas en series normales.
- Porcentajes ("back-offs al 90%"): si se puede calcular el peso a partir de otro peso dicho en la misma frase, pon el peso calculado. Si no, omite el peso.
- "tempo" solo si se dice la palabra tempo, tal como se dijo ("3-1-1"). Nunca pongas ahí repeticiones ni otro texto.
- Ejercicios hechos en superserie llevan el mismo "superset_group" (1, 2, ...). Si no hubo superserie, no pongas el campo.
- Si se menciona un ejercicio sin series ni números, inclúyelo con "sets": [].
- Una zona del cuerpo sola ("hice hombro, pecho y tríceps", "hoy pierna") dice qué se entrenó, no qué ejercicio: no la pongas en "exercises" ni en "unknown".
- La transcripción viene de reconocimiento de voz: una palabra sin sentido suele ser un término de gym mal oído ("calón 4 de 12" es jalón, "pres" es press). Si se parece claramente a un ejercicio del catálogo, úsalo con "confidence": "doubtful".
- "session_rpe": solo si la persona califica el esfuerzo de toda la sesión (1-10). "duration_min": solo la duración total de la sesión, no la de un ejercicio o actividad.
- No incluyas campos que no se dijeron. No uses false ni null: omite el campo.${aliasSection(aliases)}`;
}

/**
 * Palabras que el reconocimiento de voz debe esperar oír: términos de gym más los nombres y alias del catálogo.
 * `extra` es para los alias personales del usuario, que van primero porque son los más probables.
 */
export function gymVocabulary(extra: string[] = []): string[] {
  const all = [...extra, ...GYM_TERMS, ...VOICE_EXERCISES.flatMap((e) => [e.names.es, e.names.en, ...e.aliases])];
  return [...new Set(all)];
}

/** Cuánto texto de pista usa Whisper: B (900 caracteres) midió 297 tokens y Whisper usa ~223, así que 600 deja margen. */
export const SPEECH_PROMPT_CHARS = 600;

/**
 * La pista para el oído (initial_prompt de Whisper), lista para mandar: un nombre por ejercicio (el más corto entre
 * nombre en español y alias, que suele ser como se dice) y los términos de gym. Los alias personales del usuario van
 * al final, porque Whisper atiende sobre todo al final; si no cabe todo, se pierde el principio.
 * Es la variante D del laboratorio: con tu voz acertó 92% de las palabras, contra 90% de la lista completa.
 * Solo entran los ejercicios comunes (`common` en el catálogo): con el catálogo 3 la pista es la misma que con el 2.
 */
export function speechPrompt(extra: string[] = []): string {
  // Solo los comunes: así la pista sigue siendo la que se midió. Los demás los entiende el cerebro con el catálogo.
  const spoken = VOICE_EXERCISES.filter((e) => e.common).map((e) => [e.names.es, ...e.aliases].reduce((a, b) => (b.length < a.length ? b : a)));
  const all = [...new Set([...spoken, ...GYM_TERMS, ...extra])];
  while (all.length > 1 && all.join(', ').length > SPEECH_PROMPT_CHARS) all.shift();
  return all.join(', ');
}

/** Esquema JSON del resultado, para el modo de salida estructurada de cada proveedor. */
export function gymLogJsonSchema(): Record<string, unknown> {
  const { $schema: _ignored, ...schema } = z.toJSONSchema(GymLog, { io: 'input', unrepresentable: 'any' }) as Record<
    string,
    unknown
  >;
  return schema;
}
