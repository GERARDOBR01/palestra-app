// Publica el laboratorio en Cloudflare. La página (src/lab-app/index.html), el manifiesto y los iconos
// se empaquetan dentro del Worker, así que no hay nada que copiar antes.
// Uso: npm run lab:deploy   (la primera vez pide entrar a Cloudflare; luego: npx wrangler secret put LAB_KEY -c lab-web/wrangler.jsonc)
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const evalsDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const extra = process.argv.slice(2);
const r = spawnSync('npx', ['wrangler', 'deploy', '-c', join('lab-web', 'wrangler.jsonc'), ...extra], {
  cwd: evalsDir,
  stdio: 'inherit',
  shell: process.platform === 'win32', // en Windows npx es npx.cmd
});
process.exit(r.status ?? 1);
