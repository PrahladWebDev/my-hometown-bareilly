// Small local server. Sends the same security header as deploy/nginx.conf.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const csp = readFileSync(new URL('../deploy/nginx.conf', import.meta.url), 'utf8').match(/Content-Security-Policy "([^"]+)"/)[1];
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };

export const serve = port => new Promise(done => {
  const s = http.createServer(async (req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(root, p === '/' ? 'index.html' : p);
    try {
      if (!f.startsWith(root)) throw 0;
      const body = await readFile(f);
      res.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain', 'content-security-policy': csp });
      res.end(body);
    } catch { res.writeHead(404); res.end('Not found'); }
  }).listen(port, '127.0.0.1', () => done(s));
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await serve(5180);
  console.log('Open http://localhost:5180');
}
