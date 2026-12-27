// Chạy thử trên máy: DATABASE_URL=... ADMIN_PASSWORD=... node test/server.js
import http from 'node:http'; import fs from 'node:fs'; import handler from '../api/index.js';
const H = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url))).headers[0].headers;
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
export const server = http.createServer((q, s) => {
  for (const h of H) s.setHeader(h.key, h.value);
  const p = new URL(q.url, 'http://x').pathname;
  if (p === '/api') return handler(q, s);
  const f = new URL('../public' + (p === '/' ? '/index.html' : p), import.meta.url);
  fs.readFile(f, (e, b) => { if (e) { s.statusCode = 404; return s.end(); } s.setHeader('Content-Type', T[f.pathname.split('.').pop()] || 'application/octet-stream'); s.end(b); });
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + server.address().port));
