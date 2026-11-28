import { toBase64 } from '../base64';
import { geminiGenerate } from '../providers/gemini-client';
import type { SpeechToText } from '../types';

/** Gemini usado solo como oído: transcribe literal, sin interpretar. */
export function geminiTranscriber(opts: { apiKey: string; model: string }): SpeechToText {
  return {
    name: `gemini-stt:${opts.model}`,
    async transcribe(audio, mime, { language, prompt }) {
      const instruction =
        `Transcribe literalmente lo que dice la persona (idioma principal: ${language}, puede mezclar inglés). ` +
        `Es un registro de entrenamiento.${prompt ? ` Palabras que pueden aparecer: ${prompt}.` : ''} ` +
        'Escribe los números con dígitos. Devuelve solo la transcripción, sin comentarios.';
      const text = await geminiGenerate({
        ...opts,
        parts: [{ text: instruction }, { inlineData: { mimeType: mime, data: toBase64(audio) } }],
      });
      return text.trim();
    },
  };
}
