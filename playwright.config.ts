import { defineConfig } from '@playwright/test';

/** Os testes usam o build de verdade, servido numa subpasta como no GitHub Pages. */
export default defineConfig({
  testDir: 'testes/e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173/Puzzles_JBS/',
    viewport: { width: 360, height: 640 },
    hasTouch: true,
    isMobile: true,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    screenshot: 'only-on-failure',
  },
  webServer: { command: 'npm run build && node scripts/servir.mjs 4173', url: 'http://127.0.0.1:4173/Puzzles_JBS/', reuseExistingServer: false },
});
