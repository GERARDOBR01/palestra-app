// Punto de entrada del Worker: /api/* va al handler; lo demás (la página, el manifiesto) lo sirven los assets.
import { geminiParser, workersAiParser, type GymParser } from '@palestra/parser';

import page from '../../src/lab-app/index.html';
import icon192 from '../public/icon-192.png';
import icon512 from '../public/icon-512.png';
import manifest from '../public/manifest.webmanifest';
import { handle, type AiLike, type KvLike } from './handler';

interface Env {
  AI: AiLike;
  KV: KvLike;
  LAB_KEY: string;
  /** Opcional (`wrangler secret put GEMINI_API_KEY`): suma Gemini como cerebro. */
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
}

// La página y sus archivos van dentro del Worker: así no dependen de la subida de assets de wrangler.
const FILES: Record<string, { body: string | ArrayBuffer; type: string }> = {
  '/': { body: page, type: 'text/html; charset=utf-8' },
  '/index.html': { body: page, type: 'text/html; charset=utf-8' },
  '/manifest.webmanifest': { body: manifest, type: 'application/manifest+json' },
  '/icon-192.png': { body: icon192, type: 'image/png' },
  '/icon-512.png': { body: icon512, type: 'image/png' },
};

// El primero es el que la página elige por defecto. GPT-OSS va por el binding de Workers AI: no necesita claves.
function brains(env: Env): GymParser[] {
  return [
    workersAiParser(env.AI, '@cf/openai/gpt-oss-120b'),
    ...(env.GEMINI_API_KEY ? [geminiParser({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite' })] : []),
  ];
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (new URL(req.url).pathname.startsWith('/api/')) {
      return handle(req, { ai: env.AI, kv: env.KV, brains: brains(env), labKey: env.LAB_KEY });
    }
    const file = FILES[new URL(req.url).pathname];
    if (!file) return new Response('No existe', { status: 404 });
    return new Response(file.body, { headers: { 'content-type': file.type, 'cache-control': 'no-cache' } });
  },
};
