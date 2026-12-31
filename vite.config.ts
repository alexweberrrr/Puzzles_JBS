import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

/** Escreve o service worker com a lista exata de arquivos do build. */
function serviceWorker(): Plugin {
  let saida = 'dist';
  return {
    name: 'sw-jbs',
    apply: 'build',
    configResolved(c) { saida = c.build.outDir; },
    closeBundle() {
      const arquivos = readdirSync(saida, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js').map((f) => relative(saida, join(f.parentPath, f.name)).replaceAll('\\', '/')).sort();
      const soma = createHash('sha256');
      for (const f of arquivos) soma.update(f).update(readFileSync(join(saida, f)));
      const urls = arquivos.map((f) => (f === 'index.html' ? './' : `./${f}`));
      const modelo = readFileSync('src/sw-modelo.js', 'utf8');
      soma.update(modelo);
      writeFileSync(join(saida, 'sw.js'), modelo.replace('__HASH__', soma.digest('hex').slice(0, 12)).replace('__ARQUIVOS__', JSON.stringify(urls)));
    },
  };
}

export default defineConfig({
  base: './',
  define: { __VERSAO__: JSON.stringify(version) },
  worker: { format: 'es' },
  build: { target: 'es2020', assetsInlineLimit: 0, modulePreload: { polyfill: false } },
  plugins: [serviceWorker()],
  // Gerar dezenas de fases passa dos 5 s padrão quando o servidor do GitHub está lento.
  test: { include: ['testes/unidade/**/*.test.ts'], testTimeout: 60_000 },
});
