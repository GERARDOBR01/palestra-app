import http from 'http';
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright-core';
const root = process.cwd(), types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(p).pipe(r);
}).listen(0, '127.0.0.1');
await new Promise((r) => srv.listening ? r() : srv.once('listening', r));
const port = srv.address().port;
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 400, height: 300 } });
pg.on('console', (m) => { const t = m.text(); if (!/GPU stall|Automatic fallback|favicon/.test(t)) console.log('[c]', t); });
pg.on('pageerror', (e) => console.log('[err]', e.message));
await pg.goto(`http://127.0.0.1:${port}/page.html`);
await pg.waitForFunction('window.ready', null, { timeout: 60000 });
if (process.argv[3]) { const M = {}; for (const p of ['push', 'pull', 'legs', 'rest', 'tie']) M[p] = await pg.evaluate(([p]) => ({ a: window.meta(p, 0, 390, 332), b: window.meta(p, 1, 390, 332), floor: window.floorY(p, 332), all: Array.from({ length: 24 }, (_, i) => window.meta(p, i / 23, 390, 332)) }), [p]); fs.writeFileSync(process.argv[3], JSON.stringify(M)); console.log(JSON.stringify(Object.fromEntries(Object.entries(M).map(([k, x]) => [k, { a: x.a, b: x.b, floor: x.floor }])))); }
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const j of jobs) {
  const t = Date.now(), res = await pg.evaluate((x) => window.shot(x), j);
  const all = typeof res === 'string' ? { [j.out]: res } : res;
  for (const k in all) fs.writeFileSync(k, Buffer.from(all[k].split(',')[1], 'base64'));
  if (!j.quiet) console.log(Object.keys(all).join(' '), Date.now() - t + 'ms');
}
await b.close(); srv.close();
