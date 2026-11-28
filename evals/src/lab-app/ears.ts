// Oídos disponibles en la app del laboratorio. Para agregar uno (por ejemplo Cloudflare, con el adaptador de
// @palestra/parser), se suma una entrada a esta lista: la página los lee de /api/config y no hay que tocar nada más.
import type { TranscribeResult, WhisperWorker } from './whisper';

export interface Ear {
  id: string;
  label: string;
  transcribe(audioPath: string, prompt: string): Promise<TranscribeResult>;
}

export function localWhisperEars(worker: WhisperWorker): Ear[] {
  const models: [string, string][] = [
    ['tiny', 'Whisper tiny (local)'],
    ['base', 'Whisper base (local)'],
    ['small', 'Whisper small (local)'],
    ['large-v3-turbo', 'Whisper large-v3-turbo (local)'],
  ];
  return models.map(([model, label]) => ({
    id: `local:${model}`,
    label,
    transcribe: (path, prompt) => worker.transcribe(path, model, prompt),
  }));
}
