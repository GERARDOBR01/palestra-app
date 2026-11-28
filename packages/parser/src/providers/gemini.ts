import { toBase64 } from '../base64';
import { parseModelJson } from '../json';
import { gymLogJsonSchema, gymSystemPrompt } from '../prompt';
import type { GymAudioParser, GymParser, JsonBrain } from '../types';
import { geminiGenerate } from './gemini-client';

export function geminiParser(opts: { apiKey: string; model: string }): GymParser {
  const schema = gymLogJsonSchema();

  return {
    name: `gemini:${opts.model}`,
    async parseText(transcript, context) {
      // El prompt se arma en cada llamada: lleva los alias de quien habla.
      const system = gymSystemPrompt(context?.aliases);
      const text = await geminiGenerate({ ...opts, system, schema, parts: [{ text: transcript }] });
      return parseModelJson(text);
    },
  };
}

/** Camino de un solo paso: el audio entra directo y sale el registro, sin transcripción intermedia. */
export function geminiAudioParser(opts: { apiKey: string; model: string }): GymAudioParser {
  const system = `${gymSystemPrompt()}\n\nLa entrada es el AUDIO de la persona hablando, no texto.`;
  const schema = gymLogJsonSchema();

  return {
    name: `gemini-audio:${opts.model}`,
    async parseAudio(audio, mime) {
      const text = await geminiGenerate({
        ...opts,
        system,
        schema,
        parts: [{ inlineData: { mimeType: mime, data: toBase64(audio) } }],
      });
      return parseModelJson(text);
    },
  };
}

/** Gemini para cualquier pregunta con respuesta en JSON (el entrenador). */
export function geminiBrain(opts: { apiKey: string; model: string }): JsonBrain {
  return {
    name: `gemini:${opts.model}`,
    async ask({ system, user, schema, key }) {
      return parseModelJson(await geminiGenerate({ ...opts, system, schema, parts: [{ text: user }] }), key);
    },
  };
}
