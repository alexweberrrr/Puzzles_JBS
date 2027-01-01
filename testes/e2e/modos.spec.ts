import { progressoNovo, type Modo, type Progresso } from '../../src/dados/progresso';
import * as A from '../../src/economia/acoes';
import { proximaPartida } from '../../src/economia/pedido';
import { gerarFase } from '../../src/gerador/gerar';
import { RAPIDA, abrirCom, expect, partida, prontaParaJogar, salvo, solucao, test, tocar, vencer } from './apoio';
import type { Locator, Page } from '@playwright/test';

const texto = (page: Page, t: string | RegExp): Locator => page.getByRole('button', typeof t === 'string' ? { name: t, exact: true } : { name: t });
/** Progresso com a partida do modo já montada. */
const comecada = (modo: Modo, muda: Partial<Progresso> = {}): Omit<Progresso, 'visto'> => {
  const p = { ...progressoNovo('e2e'), fase: 20, moedas: 200, config: RAPIDA, ...muda };
  const { numero, pedido } = proximaPartida(p, modo);
  // `visto` fica com o de `abrirCom`: já passou das explicações.
  const { visto: _v, ...resto } = A.comecarPartida(p, modo, gerarFase(pedido), numero);
  return resto;
};
const entrar = async (page: Page, modo: RegExp): Promise<void> => {
  await texto(page, /Mais modos/).click();
  await texto(page, modo).click();
  await prontaParaJogar(page);
};

test('maratona: as chances seguem de um pátio ao outro, sobrevivem a fechar e acabam a corrida', async ({ page }) => {
  await abrirCom(page, { fase: 20, moedas: 100, config: RAPIDA, visto: ['abertura', 'instalar'] });
  await entrar(page, /^Maratona/);
  await expect(page.getByRole('heading', { name: 'Maratona', exact: true })).toBeVisible();
  await texto(page, 'Entendi').click();
  await tocar(page, solucao(await partida(page, 'maratona'))[0]!, 'maratona');
  await page.waitForTimeout(700);
  await texto(page, /^Recomeçar/).click();
  await texto(page, 'Recomeçar').last().click();
  await expect.poll(async () => (await salvo(page)).vidasMaratona).toBe(2);
  await vencer(page, 'maratona');
  await expect(page.getByText('1 pátio nesta corrida, com 2 chances.')).toBeVisible();
  await texto(page, 'Próximo pátio').click();
  await prontaParaJogar(page);
  await page.reload();
  await texto(page, /Mais modos/).click();
  await expect(texto(page, /^Maratona/)).toContainText('Pátio 2 · 2 chances · recorde 1');
  await texto(page, /^Maratona/).click();
  await prontaParaJogar(page);
  for (let i = 0; i < 2; i++) {
    await tocar(page, solucao(await partida(page, 'maratona'))[0]!, 'maratona');
    await page.waitForTimeout(700);
    await texto(page, /^Recomeçar/).click();
    await texto(page, 'Recomeçar').last().click();
    await page.waitForTimeout(200);
  }
  await expect(page.getByRole('heading', { name: 'Fim da corrida' })).toBeVisible();
  await expect(page.getByText('Você venceu 1 pátio nesta corrida.')).toBeVisible();
  await texto(page, 'Começar outra corrida').click();
  await prontaParaJogar(page);
  expect(await salvo(page)).toMatchObject({ fase: 20, vidasMaratona: 3, trilhas: { maratona: { nivel: 1, variante: 1 } }, estatisticas: { recordeMaratona: 1 } });
});

test('relâmpago: o tempo anda, acaba, pode ser comprado e a vitória conta', async ({ page }) => {
  const p = comecada('relampago');
  const x = p.partidas.relampago!;
  await abrirCom(page, { ...p, partidas: { ...p.partidas, relampago: { ...x, relogio: { ...x.relogio!, resta: 5000 } } } });
  // Fora da tela de jogo ele não anda.
  await page.waitForTimeout(1500);
  expect((await partida(page, 'relampago')).relogio!.resta).toBe(5000);
  await entrar(page, /^Relâmpago/);
  await expect(page.getByRole('timer')).toHaveText(/0:0[1-4]/);
  // Uma janela aberta não esconde o fim do tempo.
  await page.locator('.fila').click();
  await expect(page.getByRole('heading', { name: 'O tempo acabou' })).toBeVisible({ timeout: 9000 });
  await expect(page.getByRole('heading', { name: 'Fila de flores' })).toHaveCount(0);
  await expect(texto(page, /Voltar uma jogada/)).toHaveCount(0);
  // Fechar o jogo não devolve o tempo.
  await page.reload();
  await entrar(page, /^Relâmpago/);
  await expect(page.getByRole('heading', { name: 'O tempo acabou' })).toBeVisible();
  await texto(page, /Mais 30 segundos/).click();
  expect((await salvo(page)).moedas).toBe(160);
  await expect(page.getByRole('timer')).toHaveText(/0:(30|2\d)/);
  await vencer(page, 'relampago');
  const q = await salvo(page);
  // 160 + 25 do pátio (com ajuda) + 15 da primeira conquista do modo.
  expect(q).toMatchObject({ moedas: 200, trilhas: { relampago: { nivel: 2 } }, estatisticas: { relampagos: 1 } });
  await texto(page, 'Ir para o nível 2').click();
  await prontaParaJogar(page);
});

test('doca pequena: três vagas, sem vaga extra, e vence', async ({ page }) => {
  await abrirCom(page, { fase: 11 });
  await texto(page, /Mais modos/).click();
  await expect(texto(page, /^Doca pequena/)).toBeDisabled();
  await abrirCom(page, comecada('doca'));
  await entrar(page, /^Doca pequena/);
  await expect(page.locator('.vaga')).toHaveCount(3);
  await expect(texto(page, /^Vaga extra/)).toBeDisabled();
  await vencer(page, 'doca');
  expect(await salvo(page)).toMatchObject({ moedas: 200 + 45 + 10 + 15, fase: 20, trilhas: { doca: { nivel: 2 } } });
});

test('toldo e festa novos: compra, muda na hora e continua depois de reabrir', async ({ page }) => {
  const p = comecada('doca', { moedas: 1000 });
  await abrirCom(page, p);
  await texto(page, 'Loja').click();
  for (const [nome, preco] of [['Azulejo', 260], ['Borboletas', 700]] as const) {
    await texto(page, `Comprar ${nome} por ${preco} moedas`).click();
    await texto(page, 'Comprar').click();
  }
  expect(await salvo(page)).toMatchObject({ moedas: 40 + 10, usando: { toldos: 'azulejo', festas: 'borboletas' } });
  await page.reload();
  await page.locator('.inicio').waitFor();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--lona').trim())).toBe('#35649a');
  await entrar(page, /^Doca pequena/);
  await vencer(page, 'doca');
  await expect(page.locator('.petalas .desenho svg').first()).toBeAttached();
});
