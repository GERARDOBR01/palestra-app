// Baja al repo lo que guardaste desde el celular en el laboratorio de Cloudflare: el audio, el texto correcto de los
// libres (.txt) y su registro correcto (.json). Deja todo en evals/audio/gym, donde lo lee `npm run eval:audio`.
// Uso: npm run lab:pull   (necesita LAB_URL y LAB_KEY en evals/.env.local)
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const evalsDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = join(evalsDir, 'audio', 'gym');
const envFile = join(evalsDir, '.env.local');
if (existsSync(envFile)) process.loadEnvFile(envFile);
const env = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Falta ${k} en evals/.env.local`);
  return v;
};
const base = env('LAB_URL').replace(/\/+$/, '');
const headers = { 'x-lab-key': env('LAB_KEY') };

interface Saved {
  target: string;
  ext?: string;
  reference?: string | null;
  expected?: unknown;
}

async function get(path: string): Promise<Response> {
  const res = await fetch(`${base}${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res;
}

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
if (!hasFfmpeg) console.warn('No encontré ffmpeg: los audios se quedan en el formato en que los grabó el navegador.');

mkdirSync(audioDir, { recursive: true });
const { saved } = (await (await get('/api/saved')).json()) as { saved: Saved[] };
for (const s of saved) {
  const ext = s.ext ?? '.webm';
  const original = join(audioDir, `${s.target}${ext}`);
  // Un solo archivo de audio por nombre: dos serían dos clips para run-audio.ts.
  for (const f of readdirSync(audioDir)) {
    if (f.slice(0, -extname(f).length) === s.target && !['.txt', '.json'].includes(extname(f))) unlinkSync(join(audioDir, f));
  }
  writeFileSync(original, new Uint8Array(await (await get(`/api/saved/${s.target}`)).arrayBuffer()));
  let file = original;
  // Mismo formato que guarda la app local (Ogg/Opus), que aceptan todos los oídos.
  if (hasFfmpeg && ext !== '.ogg') {
    const ogg = join(audioDir, `${s.target}.ogg`);
    if (spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', original, '-c:a', 'libopus', '-b:a', '32k', ogg]).status === 0) {
      unlinkSync(original);
      file = ogg;
    }
  }
  if (s.reference) writeFileSync(join(audioDir, `${s.target}.txt`), `${s.reference}\n`);
  if (s.expected) writeFileSync(join(audioDir, `${s.target}.json`), `${JSON.stringify(s.expected, null, 2)}\n`);
  console.log(`${file}${s.expected ? ' (con registro correcto)' : ''}`);
}
console.log(`\n${saved.length} audios en evals/audio/gym. Sigue: npm run eval:audio`);
