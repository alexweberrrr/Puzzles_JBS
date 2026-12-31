// Serve o dist numa subpasta, como o GitHub Pages. Uso: node scripts/servir.mjs [porta] [pasta]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

export const BASE = '/Puzzles_JBS/';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

export function servir(porta, pasta = 'dist') {
  const s = createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    if (!u.pathname.startsWith(BASE)) return res.writeHead(404).end();
    const nome = normalize(decodeURIComponent(u.pathname.slice(BASE.length))) || 'index.html';
    try {
      const corpo = await readFile(join(pasta, nome === '.' ? 'index.html' : nome));
      res.writeHead(200, { 'content-type': TIPOS[extname(nome === '.' ? 'index.html' : nome)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(corpo);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise((ok) => s.listen(porta, '127.0.0.1', () => ok(s)));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const porta = Number(process.argv[2] ?? 4173);
  await servir(porta, process.argv[3]);
  console.log(`http://127.0.0.1:${porta}${BASE}`);
}
