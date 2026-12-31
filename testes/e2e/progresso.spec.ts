import { BILHETES } from '../../src/conteudo/bilhetes';
import { abrirCom, expect, jogarFase, partida, perder, prontaParaJogar, pularQuaseTudo, salvo, solucao, test, texto, tocar, vencer } from './apoio';

test('loja: compra, usa, recusa sem moedas e sobrevive à reabertura', async ({ page }) => {
  await abrirCom(page, { moedas: 200 });
  await texto(page, 'Loja').click();
  await page.locator('[data-item="grama"] button').click();
  await texto(page, 'Comprar').click();
  await expect(page.locator('[data-item="grama"]')).toContainText('Em uso');
  expect(await salvo(page)).toMatchObject({ moedas: 200 - 150 + 10, conquistas: expect.arrayContaining(['loja1']), usando: { patios: 'grama' } });
  await page.locator('[data-item="noite"] button').click();
  await expect(page.locator('.aviso')).toContainText('Faltam');
  expect((await salvo(page)).moedas).toBe(60);
  await page.reload();
  await jogarFase(page);
  await expect(page.locator('.patio')).toHaveAttribute('data-piso', 'grama');
});

test('presente e desafio do dia: uma vez por data, sem internet e sem repetir ao voltar o relógio', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2026-03-10T15:00:00-03:00'));
  await abrirCom(page, { fase: 6 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await texto(page, /Presente do dia/).click();
  await expect(texto(page, /Presente do dia/)).toHaveCount(0);
  await texto(page, /Desafio do dia/).click();
  await texto(page, 'Começar').click();
  await prontaParaJogar(page);
  expect((await partida(page, 'desafio')).fase.semente).toContain('2026-03-10');
  const lado = (await partida(page, 'desafio')).fase.cols;
  expect(lado).toBeGreaterThanOrEqual(25);
  expect(lado).toBeLessThanOrEqual(35);
  await tocar(page, solucao(await partida(page, 'desafio'))[0]!, 'desafio');
  await page.waitForTimeout(1200);
  const antes = (await salvo(page)).moedas;
  await pularQuaseTudo(page, 'desafio', 4);
  await texto(page, /Desafio do dia/).click();
  await texto(page, 'Continuar').click();
  await prontaParaJogar(page);
  await vencer(page, 'desafio');
  let p = await salvo(page);
  expect(p.partidas.desafio!.premio).toMatchObject({ base: 150, semAjuda: 10 });
  expect(p.moedas).toBeGreaterThanOrEqual(antes + 160);
  expect(p.fase).toBe(6);
  await page.locator('.vitoria').getByRole('button', { name: 'Voltar ao início' }).click();
  await texto(page, /Desafio do dia/).click();
  await expect(page.getByText('Encomenda entregue')).toBeVisible();
  await expect(texto(page, 'Começar')).toHaveCount(0);
  // Relógio para trás: nada de novo.
  await page.clock.setFixedTime(new Date('2026-03-09T15:00:00-03:00'));
  await page.reload();
  await expect(texto(page, /Presente do dia/)).toHaveCount(0);
  // Dia seguinte: os dois voltam, com outra fase.
  await page.clock.setFixedTime(new Date('2026-03-11T00:05:00-03:00'));
  await page.reload();
  await expect(texto(page, /Presente do dia/)).toBeVisible();
  await texto(page, /Desafio do dia/).click();
  await texto(page, 'Começar').click();
  await prontaParaJogar(page);
  p = await salvo(page);
  expect(p.partidas.desafio!.fase.semente).toContain('2026-03-11');
});

test('fechar e reabrir no meio da fase, inclusive no meio da animação', async ({ page, context }) => {
  await abrirCom(page, { fase: 13 });
  await jogarFase(page);
  const s = solucao(await partida(page));
  await tocar(page, s[0]!);
  // Toca e fecha no mesmo instante.
  await page.waitForTimeout(1200);
  await page.evaluate((i) => document.querySelector<HTMLElement>(`[data-van="${i}"]`)!.click(), s[1]!);
  const antes = await partida(page);
  await page.close({ runBeforeUnload: false });
  expect(antes.historico.length).toBe(2);
  const outra = await context.newPage();
  await outra.goto('./');
  await expect(outra.locator('.jogar')).toContainText('Continuar');
  await jogarFase(outra);
  expect(await partida(outra)).toEqual(antes);
  await expect(outra.locator('.van')).toHaveCount(antes.fase.vans.length - 2);
  await vencer(outra);
});

test('fechar o app não evita a derrota nem gasta tentativa', async ({ page }) => {
  await abrirCom(page, { fase: 13 });
  await jogarFase(page);
  await perder(page);
  const x = await partida(page);
  await page.reload();
  await page.locator('.jogar').click();
  await expect(page.locator('.cartao-derrota')).toBeVisible();
  expect(await partida(page)).toEqual(x);
  expect(x.tentativas).toBe(3);
});

test('backup: o código leva tudo para outro aparelho e recusa texto inválido', async ({ page, browser }) => {
  await abrirCom(page, { fase: 23, moedas: 777 });
  await jogarFase(page);
  await tocar(page, solucao(await partida(page))[0]!);
  await page.waitForTimeout(1200);
  await texto(page, 'Voltar ao início').click();
  await texto(page, 'Ajustes').click();
  await texto(page, 'Copiar progresso').click();
  const codigo = await page.locator('textarea').inputValue();
  expect(codigo).toMatch(/^JBS1\./);
  const origem = await salvo(page);
  const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:4173/Puzzles_JBS/', viewport: { width: 390, height: 844 } });
  const novo = await ctx.newPage();
  await novo.goto('./');
  await texto(novo, 'Entrar').click();
  await texto(novo, 'Ajustes').click();
  await texto(novo, 'Trazer progresso').click();
  for (const ruim of ['', 'oi', codigo.slice(0, -9), codigo.replace(/.{3}$/, 'AAA')]) {
    await novo.locator('textarea').fill(ruim);
    await texto(novo, 'Conferir código').click();
    await expect(novo.locator('.erro')).not.toBeEmpty();
  }
  expect((await salvo(novo)).fase).toBe(1);
  await novo.locator('textarea').fill(` ${codigo}\n`);
  await texto(novo, 'Conferir código').click();
  await expect(novo.getByText('Trocar o progresso?')).toBeVisible();
  await texto(novo, 'Trocar').click();
  await expect(novo.locator('.jogar')).toContainText('Fase 23');
  const destino = await salvo(novo);
  expect(destino.moedas).toBe(origem.moedas);
  expect(destino.partidas.jornada).toEqual(origem.partidas.jornada);
  await ctx.close();
});

test('bilhete: abre com envelope a cada 5 fases e fica no álbum', async ({ page }) => {
  await abrirCom(page, { fase: 5 });
  await jogarFase(page);
  await vencer(page);
  await texto(page, 'Abrir bilhete').click();
  expect((await salvo(page)).bilhetesAbertos).toBe(0);
  await texto(page, 'Abrir envelope').click();
  await expect(page.locator('.papel-carta').getByText(BILHETES[0]!.texto.split('\n')[0]!)).toBeVisible();
  await texto(page, 'Guardar no álbum').click();
  await expect(page.locator('.vitoria')).toBeVisible();
  await expect(texto(page, 'Abrir bilhete')).toHaveCount(0);
  await page.locator('.vitoria').getByRole('button', { name: 'Voltar ao início' }).click();
  await texto(page, /Bilhetes/).click();
  await expect(page.locator('.bilhete.lido')).toHaveCount(1);
  await page.locator('.bilhete.lido').click();
  await expect(page.locator('.papel-carta')).toBeVisible();
});

test('depois do último bilhete vem flor rara, sem bilhete repetido', async ({ page }) => {
  await abrirCom(page, { fase: (BILHETES.length + 1) * 5, bilhetesAbertos: BILHETES.length });
  await jogarFase(page);
  await vencer(page);
  await expect(page.locator('.vitoria')).toContainText('Flor rara');
  await expect(texto(page, 'Abrir bilhete')).toHaveCount(0);
});

test('tela de teste: 7 toques, perfil separado e progresso real intacto', async ({ page }) => {
  await abrirCom(page, { fase: 9, moedas: 321 });
  await texto(page, 'Ajustes').click();
  for (let i = 0; i < 7; i++) await page.locator('.versao').click();
  await texto(page, 'Entrar no perfil de teste').click();
  await page.locator('.faixa-teste').waitFor();
  if (await texto(page, 'Entrar').count()) await texto(page, 'Entrar').click();
  const abrirTeste = async (): Promise<void> => {
    await texto(page, 'Ajustes').click();
    for (let i = 0; i < 7; i++) await page.locator('.versao').click();
  };
  await abrirTeste();
  await texto(page, 'Ganhar 500 moedas').click();
  await page.getByLabel('Número da fase').fill('64');
  await texto(page, 'Ir').click();
  await expect(page.locator('h1')).toHaveText('Fase 64');
  await page.waitForFunction(() => document.querySelectorAll('.van').length > 0, undefined, { timeout: 30_000 });
  const t = await salvo(page, 'teste');
  expect(t.moedas).toBeGreaterThanOrEqual(600);
  // Os cartões de novidade abrem logo depois das vans: fecha os que surgirem e sai.
  await expect(async () => {
    while (await page.locator('.cartao-novidade').count()) await texto(page, 'Entendi').click({ timeout: 1000 });
    await texto(page, 'Voltar ao início').click({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await abrirTeste();
  await expect(page.locator('.tabela')).toContainText(t.partidas.jornada!.fase.semente);
  await texto(page, 'Abrir próximo bilhete').click();
  await texto(page, 'Abrir envelope').click();
  await texto(page, 'Guardar no álbum').click();
  await page.locator('.faixa-teste').click();
  await expect(page.locator('.faixa-teste')).toHaveCount(0);
  await expect(page.locator('.jogar')).toContainText('Fase 9');
  expect(await salvo(page)).toMatchObject({ fase: 9, moedas: 321, bilhetesAbertos: 0 });
});
