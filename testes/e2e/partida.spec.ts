import { bloqueios } from '../../src/motor/motor';
import { RAPIDA, pularQuaseTudo, abrirCom, becoDe, derrotaDe, expect, jogarFase, partida, perder, prontaParaJogar, salvo, solucao, test, texto, tocar, vencer } from './apoio';

test('tutorial: da abertura à fase 2 seguindo os balões', async ({ page }) => {
  await page.goto('./');
  await texto(page, 'Entrar').click();
  await page.locator('.jogar').click();
  await expect(page.getByText('Melhor instalar antes')).toBeVisible();
  await texto(page, 'Jogar assim mesmo').click();
  await prontaParaJogar(page);
  await expect(page.getByRole('heading', { name: 'Como você quer jogar?' })).toBeVisible();
  await expect(page.getByRole('radio', { name: /^Normal/ })).toBeChecked();
  await page.getByRole('radio', { name: /^Tranquila/ }).click();
  await texto(page, 'Começar').click();
  await expect(page.locator('.balao')).toContainText('Toque na van destacada');
  await page.locator('.van.alvo-guia').click();
  await expect(page.locator('.balao')).toContainText('espera aqui na doca');
  await page.locator('.balao button').click();
  await expect(page.locator('.balao')).toContainText('Esta é a fila');
  await page.locator('.balao button').click();
  const b = page.locator('.balao');
  await expect(b).toContainText(/está presa|Van cheia/);
  if (/está presa/.test((await b.textContent())!)) {
    const antes = (await partida(page)).estado.jogadas;
    await page.locator('.van.alvo-guia').click();
    await expect(page.locator('.van.bloqueia').first()).toBeVisible();
    expect((await partida(page)).estado.jogadas).toBe(antes);
  }
  await expect(b).toContainText('Van cheia');
  await page.locator('.balao button').click();
  await vencer(page);
  await texto(page, 'Ir para a fase 2').click();
  await prontaParaJogar(page);
  await expect(page.locator('h1')).toHaveText('Fase 2');
  await expect(page.locator('.balao')).toContainText('Van curta leva 4');
  const p = await salvo(page);
  expect(p.fase).toBe(2);
  expect(p.visto).toEqual(expect.arrayContaining(['tut-1', 'dificuldade']));
  expect(p.config.dificuldade).toBe('tranquila');
});

test('dificuldade em Ajustes: refaz a fase intocada, preserva a começada e vale na seguinte', async ({ page }) => {
  await abrirCom(page, { fase: 14, sequencia: 3, config: RAPIDA });
  await jogarFase(page);
  const normal = await partida(page);
  const mudar = async (nome: RegExp): Promise<void> => {
    await texto(page, 'Voltar ao início').click();
    await texto(page, 'Ajustes').click();
    await page.getByRole('radio', { name: nome }).click();
    await expect(page.getByRole('radio', { name: nome })).toBeChecked();
    await expect(page.getByRole('radio', { checked: true })).toHaveCount(1);
  };
  await mudar(/^Tranquila/);
  await texto(page, 'Voltar').click();
  await jogarFase(page);
  const facil = await partida(page);
  expect(facil.numero).toBe(14);
  expect(facil.fase.semente).toContain('tranquila');
  expect(facil.assinatura).not.toBe(normal.assinatura);
  // Depois da primeira jogada, a troca espera a próxima fase.
  await tocar(page, solucao(facil)[0]!);
  await page.waitForTimeout(700);
  await mudar(/^Difícil/);
  await expect(page.getByText('A fase 14 já começou')).toBeVisible();
  await page.reload();
  await jogarFase(page);
  expect((await partida(page)).assinatura).toBe(facil.assinatura);
  await vencer(page);
  await texto(page, 'Ir para a fase 15').click();
  await prontaParaJogar(page);
  const p = await salvo(page);
  expect(p.partidas.jornada!.fase.semente).toContain('dificil');
  expect(p.sequencia).toBe(4);
});

test('vitória paga uma vez só, mesmo reabrindo na tela de vitória', async ({ page }) => {
  await abrirCom(page, { fase: 10, sequencia: 2 });
  await jogarFase(page);
  await vencer(page);
  const p = await salvo(page);
  expect(p.partidas.jornada!.premio).toMatchObject({ base: 60, semAjuda: 10, sequencia: 10, total: 80, bilhete: true });
  await page.reload();
  await page.locator('.jogar').click();
  await expect(page.locator('h1')).toHaveText('Fase 11');
  await prontaParaJogar(page);
  const q = await salvo(page);
  expect(q.moedas).toBe(p.moedas);
  expect(q.fase).toBe(11);
});

test('van presa balança, mostra quem bloqueia e não gasta jogada', async ({ page }) => {
  await abrirCom(page, { fase: 14 });
  await jogarFase(page);
  const x = await partida(page);
  const presa = x.fase.vans.find((v) => bloqueios(x.fase, x.estado, v.id).length > 0)!;
  await page.locator(`[data-van="${presa.id}"]`).click();
  for (const k of bloqueios(x.fase, x.estado, presa.id)) await expect(page.locator(`[data-van="${k}"]`)).toHaveClass(/bloqueia/);
  expect((await partida(page)).estado).toEqual(x.estado);
});

test('derrota: desfazer, gastar tentativas, comprar mais e trocar de fase', async ({ page }) => {
  await abrirCom(page, { fase: 13, moedas: 125, sequencia: 4 });
  await jogarFase(page);
  await perder(page);
  const perdida = await partida(page);
  // Voltar uma jogada custa 25 e não mexe nas tentativas.
  await texto(page, /Voltar uma jogada/).click();
  await expect(page.locator('.cartao-derrota')).toHaveCount(0);
  let p = await salvo(page);
  expect(p.moedas).toBe(100);
  expect(p.partidas.jornada).toMatchObject({ tentativas: 3, situacao: 'jogando' });
  expect(p.partidas.jornada!.historico.length).toBe(perdida.historico.length - 1);
  // Três recusas de ajuda esgotam as tentativas, sempre na mesma fase.
  for (let t = 3; t > 0; t--) {
    if (t < 3) await perder(page);
    else { await tocar(page, derrotaDe(await partida(page))[0]!); await perderSePreciso(); }
    await texto(page, /^Recomeçar, usa 1 de/).click();
    const x = await partida(page);
    expect(x.tentativas).toBe(t - 1);
    expect(x.assinatura).toBe(perdida.assinatura);
  }
  async function perderSePreciso(): Promise<void> {
    if ((await partida(page)).situacao === 'jogando') await perder(page);
    else await expect(page.locator('.cartao-derrota')).toBeVisible();
  }
  await expect(page.getByText('Este pátio deu trabalho')).toBeVisible();
  // Fechar o app não devolve tentativas.
  await page.reload();
  await page.locator('.jogar').click();
  await texto(page, /Mais 3 tentativas/).click();
  p = await salvo(page);
  expect(p.moedas).toBe(0);
  expect(p.partidas.jornada!.tentativas).toBe(3);
  for (let t = 0; t < 3; t++) { await perder(page); await texto(page, /^Recomeçar, usa 1 de/).click(); }
  // Sem moedas ainda há saída: outra fase, sem sequência.
  await texto(page, /Mais 3 tentativas/).click();
  await expect(page.locator('.aviso')).toContainText('Faltam moedas');
  await texto(page, 'Receber outra fase da mesma dificuldade').click();
  await prontaParaJogar(page);
  p = await salvo(page);
  expect(p).toMatchObject({ fase: 13, sequencia: 0, variante: 1 });
  expect(p.partidas.jornada!.assinatura).not.toBe(perdida.assinatura);
  expect(p.partidas.jornada!.tentativas).toBe(3);
});

test('recomeçar antes de jogar é livre; depois da primeira jogada gasta uma', async ({ page }) => {
  await abrirCom(page, { fase: 8 });
  await jogarFase(page);
  await expect(texto(page, /Recomeçar/)).toBeDisabled();
  await tocar(page, solucao(await partida(page))[0]!);
  await expect(texto(page, /Recomeçar/)).toBeEnabled();
  await texto(page, /Recomeçar/).click();
  await page.locator('.cartao').getByRole('button', { name: 'Recomeçar' }).click();
  expect(await partida(page)).toMatchObject({ tentativas: 2, historico: [] });
});

test('dica cobra uma vez e aponta uma jogada segura; sem saída não cobra', async ({ page }) => {
  await abrirCom(page, { fase: 12, moedas: 300 });
  await jogarFase(page);
  await texto(page, /^Dica/).click();
  await expect(page.locator('.van.dica')).toHaveCount(1);
  let p = await salvo(page);
  expect(p.moedas).toBe(260);
  const alvo = p.partidas.jornada!.dica!;
  const x = await tocar(page, alvo);
  solucao(x); // lança erro se a dica tivesse levado a um beco
  // Caminha até um beco sem saída e pede dica de novo.
  for (const v of becoDe(await partida(page))) await tocar(page, v);
  await page.waitForTimeout(900);
  await texto(page, /^Dica/).click();
  await expect(page.getByText('Daqui não dá mais')).toBeVisible();
  p = await salvo(page);
  expect(p.moedas).toBe(260);
});

test('vaga extra: uma por fase e continua na tentativa seguinte', async ({ page }) => {
  await abrirCom(page, { fase: 13, moedas: 100 });
  await jogarFase(page);
  const n = await page.locator('.vaga').count();
  await texto(page, /^Vaga extra/).click();
  await texto(page, 'Abrir por 80 moedas').click();
  await expect(page.locator('.vaga')).toHaveCount(n + 1);
  await expect(texto(page, /Vaga aberta/)).toBeDisabled();
  await perder(page);
  await expect(texto(page, /Abrir uma vaga/)).toHaveCount(0);
  await texto(page, /^Recomeçar, usa 1 de/).click();
  await expect(page.locator('.vaga')).toHaveCount(n + 1);
  expect((await salvo(page)).moedas).toBe(20);
});

test('toque duplo e toques rápidos: nada se perde nem se repete', async ({ page }) => {
  await abrirCom(page, { fase: 9 });
  await jogarFase(page);
  const s = solucao(await partida(page));
  await page.locator(`[data-van="${s[0]}"]`).dblclick();
  await expect.poll(async () => (await partida(page)).historico.length).toBe(1);
  await page.waitForTimeout(1200);
  expect((await partida(page)).historico.length).toBe(1);
  // Dois toques seguidos em vans diferentes, sem esperar a animação.
  await page.evaluate((ids) => ids.forEach((i) => document.querySelector<HTMLElement>(`[data-van="${i}"]`)!.click()), s.slice(1, 3));
  await expect.poll(async () => (await partida(page)).historico.length).toBe(3);
});

test('modo zen: sem moedas, sem tentativas e fora da Jornada', async ({ page }) => {
  await abrirCom(page, { fase: 14 });
  await texto(page, /Mais modos/).click();
  await expect(texto(page, /^Zen/)).toBeDisabled();
  await abrirCom(page, { fase: 16, moedas: 0 });
  await texto(page, /Mais modos/).click();
  await texto(page, /^Zen/).click();
  await prontaParaJogar(page);
  await texto(page, /^Dica/).click();
  await expect(page.locator('.van.dica')).toHaveCount(1);
  await vencer(page, 'zen');
  const p = await salvo(page);
  expect(p).toMatchObject({ fase: 16, sequencia: 0 });
  expect(p.partidas.zen!.premio!.total).toBe(0);
  await texto(page, 'Outro pátio').click();
  await prontaParaJogar(page);
});

test('jornada da fase 10 à 13: chefe, bilhete e a primeira van embrulhada', async ({ page }) => {
  await abrirCom(page, { fase: 10, visto: ['abertura', 'instalar'], config: { ...RAPIDA, musica: true } });
  await jogarFase(page);
  const cartao = async (titulo: string): Promise<void> => {
    await expect(page.locator('.cartao-novidade h2')).toHaveText(titulo);
    await texto(page, 'Entendi').click();
  };
  await cartao('Fase especial');
  for (const n of [10, 11, 12]) {
    if (n === 12) {
      await cartao('Van embrulhada');
      expect((await partida(page)).mecanicas).toContain('oculta');
    }
    await vencer(page);
    await texto(page, `Ir para a fase ${n + 1}`).click();
    await expect(page.locator('h1')).toHaveText(`Fase ${n + 1}`);
    await prontaParaJogar(page);
  }
  // A explicação aparece uma vez só.
  await page.waitForTimeout(500);
  await expect(page.locator('.cartao-novidade')).toHaveCount(0);
});

for (const fase of [64, 70, 128]) {
  test(`fase ${fase} vencida pela tela, sem ajuda`, async ({ page }) => {
    await abrirCom(page, { fase, config: RAPIDA });
    await jogarFase(page);
    await vencer(page);
    expect((await salvo(page)).fase).toBe(fase + 1);
    expect((await partida(page)).premio!.semAjuda).toBe(10);
  });
}

test('modo Impossível: 15x15, aproxima, arrasta, desfaz, vence e abre o nível 2', async ({ page }) => {
  await abrirCom(page, { fase: 6, moedas: 100, config: RAPIDA, visto: ['abertura', 'instalar'] });
  await texto(page, /Impossível/).click();
  await prontaParaJogar(page);
  await expect(page.getByRole('heading', { name: 'Pátio gigante' })).toBeVisible();
  await texto(page, 'Entendi').click();
  let x = await partida(page, 'impossivel');
  expect([x.fase.cols, x.fase.lins, x.numero]).toEqual([15, 15, 1]);

  // De longe, tocar joga a van mais próxima, e o zoom não muda sozinho.
  const largura = async (): Promise<number> => (await page.locator('.patio').boundingBox())!.width;
  const longe = await largura();
  expect(longe).toBeLessThanOrEqual(page.viewportSize()!.width);
  const primeira = x.solucao[0]!;
  const v = (await page.locator(`[data-van="${primeira}"]`).boundingBox())!;
  await page.mouse.click(v.x + v.width / 2, v.y + v.height / 2);
  await expect.poll(async () => (await partida(page, 'impossivel')).historico.length).toBe(1);
  expect((await partida(page, 'impossivel')).estado.fora[primeira]).toBe(true);
  await page.waitForTimeout(900);
  // Uma presa balança e mostra quem está na frente, também sem zoom.
  const presa = (await page.locator('.van:not([aria-label*="caminho livre"])').first().boundingBox())!;
  await page.mouse.click(presa.x + presa.width / 2, presa.y + presa.height / 2);
  await page.waitForTimeout(500);
  expect(await largura()).toBeCloseTo(longe, 0);
  expect((await partida(page, 'impossivel')).historico).toHaveLength(1);
  // Só o botão aproxima.
  await texto(page, 'Aproximar').click();
  await expect.poll(largura).toBeGreaterThan(longe * 1.5);
  // Andar não toca em nada, e a página em si não rola.
  await page.locator('.rolo').evaluate((e) => e.scrollTo(0, 0));
  await page.mouse.move(180, 400);
  await page.mouse.wheel(120, 150);
  await expect.poll(() => page.locator('.rolo').evaluate((e) => e.scrollTop)).toBeGreaterThan(50);
  expect(await page.evaluate(() => document.scrollingElement!.scrollTop)).toBe(0);
  await texto(page, 'Ver tudo').click();
  await expect.poll(largura).toBeCloseTo(longe, 0);
  // Pinça com dois dedos aproxima, e soltar não conta como toque numa van.
  const cdp = await page.context().newCDPSession(page);
  const dedos = (d: number) => [{ x: 180 - d, y: 400, id: 1 }, { x: 180 + d, y: 400, id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: dedos(30) });
  for (const d of [45, 60, 75, 90]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: dedos(d) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  expect(await largura()).toBeGreaterThan(longe * 1.8);
  expect((await partida(page, 'impossivel')).historico).toHaveLength(1);

  const s = solucao(x);
  await texto(page, /^Desfazer/).click();
  expect((await salvo(page)).moedas).toBe(75);
  // A dica segue a solução provada.
  await texto(page, /^Dica/).click();
  await expect.poll(async () => (await partida(page, 'impossivel')).dica).toBe(s[0]);
  expect((await salvo(page)).moedas).toBe(35);
  await pularQuaseTudo(page, 'impossivel', 4);
  await texto(page, /Impossível/).click();
  await prontaParaJogar(page);
  await vencer(page, 'impossivel');
  const p = await salvo(page);
  expect(p).toMatchObject({ nivelImpossivel: 2, fase: 6, sequencia: 0 });
  expect(p.partidas.impossivel!.premio).toMatchObject({ base: 200, semAjuda: 0 });
  await texto(page, 'Ir para o nível 2').click();
  await prontaParaJogar(page);
  x = await partida(page, 'impossivel');
  expect(x.numero).toBe(2);
});
