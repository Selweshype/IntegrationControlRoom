// Local server for trying the tool: node server.js, then open http://localhost:3000
// Needs MISTRAL_API_KEY and ACCESS_CODE in the environment.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { handle } from './lib/correct.js';
import { unlock } from './lib/access.js';
import { HEADERS } from './lib/headers.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1'; // only this computer, unless HOST says otherwise
const ROUTES = new Map([['/api/correct', handle], ['/api/unlock', unlock]]);
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/app.css': ['app.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'],
  '/icon.svg': ['icon.svg', 'image/svg+xml'],
  '/icon-192.png': ['icon-192.png', 'image/png'],
  '/icon-512.png': ['icon-512.png', 'image/png'],
  '/apple-touch-icon.png': ['apple-touch-icon.png', 'image/png'],
};

http
  .createServer(async (req, res) => {
    for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v);
    const path = req.url.split('?')[0];

    const api = ROUTES.get(path);
    if (api) {
      // Decode as UTF-8 across chunks; stop keeping text past the limit.
      let raw = '';
      let tooBig = false;
      req.setEncoding('utf8');
      try {
        for await (const chunk of req) {
          if (!tooBig) raw += chunk;
          if (raw.length > 50000) tooBig = true;
        }
      } catch {
        return; // the caller went away; nothing to answer
      }
      let body = null;
      try {
        body = JSON.parse(raw);
      } catch {}
      const [status, data, cookie] = tooBig ? [413, { error: 'too_long' }] : await api(req.method, req.headers, body);
      if (cookie) res.setHeader('Set-Cookie', cookie);
      res.writeHead(status, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify(data));
    }

    const file = req.method === 'GET' && FILES[path];
    if (!file) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }
    try {
      const data = await readFile(new URL('./public/' + file[0], import.meta.url));
      res.writeHead(200, { 'Content-Type': file[1] });
      res.end(data);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
    }
  })
  .listen(PORT, HOST, () => console.log(`Running on http://localhost:${PORT}`));
