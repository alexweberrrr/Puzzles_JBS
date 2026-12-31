import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { servir, BASE } from '../../scripts/servir.mjs';
import { abrirCom, expect, jogarFase, partida, prontaParaJogar, salvo, solucao, test, texto, tocar, vencer } from './apoio';

test('instalação limpa: depois da primeira abertura, o jogo inteiro roda sem internet', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect(page.locator('.aviso')).toContainText('sem internet');
  await context.setOffline(true);
  await page.close();
  const p = await context.newPage();
  const falhas: string[] = [];
  p.on('requestfailed', (r) => falhas.push(r.url()));
  await p.goto('./');
  await texto(p, 'Entrar').click();
  await texto(p, 'Ajustes').click();
  await p.getByRole('switch', { name: /Animação rápida/ }).click();
  await texto(p, 'Voltar').click();
  await p.locator('.jogar').click();
  await texto(p, 'Jogar assim mesmo').click();
  await texto(p, 'Começar').click();
  for (let n = 1; n <= 6; n++) {
    await prontaParaJogar(p);
    await expect(p.locator('h1')).toHaveText(`Fase ${n}`);
    await vencer(p);
    await texto(p, `Ir para a fase ${n + 1}`).click();
  }
  await prontaParaJogar(p);
  await texto(p, 'Voltar ao início').click();
  for (const t of ['Jardim', /Bilhetes/, 'Loja', 'Conquistas', 'Números', 'Ajustes', /Desafio do dia/]) {
    await texto(p, t).click();
    await expect(p.locator('h1')).toBeVisible();
    await texto(p, 'Voltar').click();
  }
  await p.reload();
  await expect(p.locator('.jogar')).toContainText('Fase 7');
  expect(await p.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').length)).toBeGreaterThan(0);
  expect(falhas).toEqual([]);
});

test('atualização espera a partida terminar e não apaga o progresso', async ({ page }) => {
  const pasta = await mkdtemp(join(tmpdir(), 'jbs-'));
  await cp('dist', pasta, { recursive: true });
  const s = await servir(0, pasta);
  const url = `http://127.0.0.1:${(s.address() as AddressInfo).port}${BASE}`;
  try {
    await page.goto(url);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await texto(page, 'Entrar').click();
    await page.locator('.jogar').click();
    await texto(page, 'Jogar assim mesmo').click();
    await texto(page, 'Começar').click();
    await prontaParaJogar(page);
    await page.reload(); // agora sob controle do service worker
    await jogarFase(page);
    await tocar(page, solucao(await partida(page))[0]!);
    const antes = await salvo(page);
    // Publica uma versão nova.
    const sw = await readFile(join(pasta, 'sw.js'), 'utf8');
    await writeFile(join(pasta, 'sw.js'), sw.replace(/puzzles-jbs-\w+/, 'puzzles-jbs-nova'));
    await writeFile(join(pasta, 'index.html'), (await readFile(join(pasta, 'index.html'), 'utf8')).replace('<title>', '<title>Nova · '));
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration())!.update(); });
    await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);
    await page.waitForTimeout(2000);
    await expect(page.locator('.atualizar')).toHaveCount(0);
    await expect(page).toHaveTitle(/^(?!Nova)/);
    await texto(page, 'Voltar ao início').click();
    await page.locator('.atualizar button').click();
    await expect(page).toHaveTitle(/^Nova/);
    await page.locator('.jogar').waitFor();
    const depois = await salvo(page);
    expect(depois.partidas).toEqual(antes.partidas);
    expect(depois.moedas).toBe(antes.moedas);
    expect(await page.evaluate(() => caches.keys())).toEqual(['puzzles-jbs-nova']);
  } finally {
    s.close();
    await rm(pasta, { recursive: true, force: true });
  }
});

const lerBanco = `new Promise((ok) => { const r = indexedDB.open('puzzles-jbs', 1); r.onsuccess = () => { const l = r.result.transaction('copias').objectStore('copias'); const a = l.get('real:a'); const b = l.get('real:b'); b.onsuccess = () => { r.result.close(); ok([a.result, b.result]); }; }; })`;

test('salvamento corrompido: recupera pela última cópia válida', async ({ page }) => {
  await abrirCom(page, { fase: 8, moedas: 150 });
  await jogarFase(page);
  const s = solucao(await partida(page));
  await tocar(page, s[0]!);
  await page.waitForTimeout(1200);
  await tocar(page, s[1]!);
  await page.waitForTimeout(1500);
  const certo = await salvo(page);
  // Estraga o espelho: vale o IndexedDB, sem perder nada.
  await page.evaluate(() => localStorage.setItem('jbs:real', '{"ordem":99999,"soma":"x","dados":"{lixo'));
  await page.reload();
  await expect(page.locator('.jogar')).toContainText('Fase 8');
  await jogarFase(page);
  expect(await partida(page)).toEqual(certo.partidas.jornada);
  await expect(page.locator('.van')).toHaveCount(certo.partidas.jornada!.fase.vans.length - 2);
  await page.waitForTimeout(500);
  // Estraga também a cópia mais nova: vale a anterior.
  await page.evaluate(`(async () => {
    const [a, b] = await ${lerBanco};
    const nova = (a?.ordem ?? 0) > (b?.ordem ?? 0) ? 'real:a' : 'real:b';
    localStorage.removeItem('jbs:real');
    await new Promise((ok) => { const r = indexedDB.open('puzzles-jbs', 1); r.onsuccess = () => { const t = r.result.transaction('copias', 'readwrite'); t.objectStore('copias').put({ ordem: 100000, soma: 'x', dados: '???' }, nova); t.oncomplete = () => { r.result.close(); ok(); }; }; });
  })()`);
  await page.reload();
  await expect(page.locator('.jogar')).toContainText('Fase 8');
});

test('sem Worker e sem IndexedDB, o jogo continua e guarda o progresso', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Worker', { value: class { constructor() { throw new Error('bloqueado'); } } });
    Object.defineProperty(window, 'indexedDB', { value: undefined });
  });
  await abrirCom(page, { fase: 7 });
  await jogarFase(page);
  await vencer(page);
  await page.reload();
  await expect(page.locator('.jogar')).toContainText('Fase 8');
});

test('Worker que quebra depois de criado: gera a fase na própria tela', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Worker', { value: class extends EventTarget {
      onerror: ((e: Event) => void) | null = null;
      postMessage(): void { setTimeout(() => this.onerror?.(new Event('error', { cancelable: true })), 5); }
      terminate(): void {}
    } });
  });
  await abrirCom(page, { fase: 21 });
  await jogarFase(page);
  await texto(page, /^Dica/).click();
  await expect(page.locator('.van.dica')).toHaveCount(1);
});

test('localStorage cheio: o IndexedDB segura; sem nenhum, avisa', async ({ page }) => {
  await abrirCom(page, { fase: 8 });
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('cheio', 'QuotaExceededError'); }; });
  await page.locator('.jogar').click();
  await prontaParaJogar(page);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => localStorage.getItem('jbs:real'))).toBeNull();
  await page.reload();
  await expect(page.locator('.jogar')).toContainText('Fase 8');
  // Com espaço de volta, as duas proteções são refeitas.
  expect((await salvo(page)).partidas.jornada!.numero).toBe(8);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('cheio', 'QuotaExceededError'); };
    IDBObjectStore.prototype.put = () => { throw new DOMException('cheio', 'QuotaExceededError'); };
  });
  await texto(page, /Presente do dia/).click();
  await expect(page.locator('.aviso')).toContainText('sem espaço');
});

test('duas abas: só a mais nova joga', async ({ page, context }) => {
  await abrirCom(page, { fase: 8 });
  const b = await context.newPage();
  await b.goto('./');
  await b.locator('.inicio').waitFor();
  await expect(page.getByText('Aberto em outro lugar')).toBeVisible();
  await jogarFase(b);
});

for (const [width, height] of [[360, 640], [390, 844], [430, 932]] as const) {
  test(`tela de jogo cabe sem rolagem em ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await abrirCom(page, { fase: 71 });
    await jogarFase(page);
    await page.waitForTimeout(600); // fim da entrada da tela
    const m = await page.evaluate(() => {
      const r = [...document.querySelectorAll('.jogo > *, .van, .ajuda, .fila-flor')].filter((e) => !e.classList.contains('voos')).map((e) => e.getBoundingClientRect());
      const vans = [...document.querySelectorAll('.van')].map((e) => e.getBoundingClientRect());
      const doc = document.scrollingElement!;
      return { rola: doc.scrollHeight > innerHeight || doc.scrollWidth > innerWidth, fora: r.filter((c) => c.left < -1 || c.right > innerWidth + 1 || c.top < -1 || c.bottom > innerHeight + 1).length, menor: Math.min(...vans.map((v) => Math.max(v.width, v.height))), lado: Math.min(...vans.map((v) => Math.min(v.width, v.height))) };
    });
    expect(m.rola).toBe(false);
    expect(m.fora).toBe(0);
    expect(m.menor).toBeGreaterThanOrEqual(60);
    expect(m.lado).toBeGreaterThanOrEqual(30);
  });
}
