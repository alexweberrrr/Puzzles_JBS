// Desenha os ícones com a arte do próprio jogo. Precisa do Chromium do Playwright. Uso: npm run icones
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';

const s = await createServer({ server: { port: 5198 }, logLevel: 'error' });
await s.listen();
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
mkdirSync('public/icones', { recursive: true });
for (const [nome, lado, escala, raio] of [['icone-192', 192, 0.8, 0.22], ['icone-512', 512, 0.8, 0.22], ['maskable-192', 192, 0.62, 0], ['maskable-512', 512, 0.62, 0], ['apple-touch-icon', 180, 0.76, 0]]) {
  const p = await nav.newPage({ viewport: { width: lado, height: lado } });
  await p.goto('http://localhost:5198/src/ui/icone.html');
  await p.evaluate(({ escala, raio }) => window.desenhar(escala, raio), { escala, raio });
  await p.screenshot({ path: `public/icones/${nome}.png`, omitBackground: true });
  await p.close();
}
await nav.close();
await s.close();
