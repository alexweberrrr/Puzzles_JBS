import { test as base, expect, type Page } from '@playwright/test';
import { abrir, embalar } from '../../src/dados/envelope';
import { progressoNovo, type Modo, type Partida, type Progresso } from '../../src/dados/progresso';
import { conferirConquistas, tocar as jogarNaPartida } from '../../src/economia/acoes';
import { jogadasValidas, jogar } from '../../src/motor/motor';
import { resolver, seguirSolucao } from '../../src/gerador/solucionador';

export { expect };

/** Falha qualquer teste que deixe erro no console. */
export const test = base.extend<{ semErros: string[] }>({
  semErros: [async ({ context }, usar) => {
    const erros: string[] = [];
    const vigiar = (p: Page): void => {
      p.on('pageerror', (e) => erros.push(`página: ${e.message}`));
      p.on('console', (m) => { if (m.type() === 'error') erros.push(`console: ${m.text()}`); });
    };
    context.on('page', vigiar);
    await usar(erros);
    expect(erros).toEqual([]);
  }, { auto: true }],
});

export const RAPIDA = { ...progressoNovo('x').config, rapido: true };

export async function salvo(page: Page, perfil = 'real'): Promise<Progresso> {
  const t = await page.evaluate((k) => localStorage.getItem(k), `jbs:${perfil}`);
  const e = abrir(JSON.parse(t!));
  if (!e) throw new Error('salvamento ilegível');
  return e.p;
}
export const partida = async (page: Page, modo: Modo = 'jornada', perfil = 'real'): Promise<Partida> => (await salvo(page, perfil)).partidas[modo]!;

/** Começa o jogo com um progresso preparado, já passado das explicações. */
export async function abrirCom(page: Page, muda: Partial<Progresso> = {}): Promise<void> {
  const p: Progresso = {
    ...progressoNovo('e2e'),
    visto: ['abertura', 'instalar', 'tut-1', 'tut-2', 'tut-3', 'tut-4', 'nov-oculta', 'nov-trancada', 'nov-neblina', 'nov-chefe', 'nov-canteiro', 'nov-gigante'],
    ...muda,
  };
  // Conquistas que esse progresso já teria: marcadas sem pagar, para as contas dos testes fecharem.
  p.conquistas = conferirConquistas(p).p.conquistas;
  await page.goto('./');
  await page.locator('.tela').first().waitFor();
  await page.evaluate(([v]) => localStorage.setItem('jbs:real', v!), [JSON.stringify(embalar(p, 1000))]);
  await page.reload();
  await page.locator('.inicio').waitFor();
}

export async function jogarFase(page: Page): Promise<void> {
  await page.locator('.jogar').click();
  await prontaParaJogar(page);
}
export const prontaParaJogar = (page: Page): Promise<void> => page.locator('.van').first().waitFor({ timeout: 30_000 });

/** Toca na van pela tela e espera a jogada aparecer no salvamento. */
export async function tocar(page: Page, id: number, modo: Modo = 'jornada', perfil = 'real'): Promise<Partida> {
  const antes = (await partida(page, modo, perfil)).historico.length;
  // Como ela faria: se um balão estiver na frente (ele surge logo depois das vans), toca em "Entendi" e segue.
  await expect(async () => {
    const entendi = page.locator('.balao button');
    if (await entendi.isVisible()) await entendi.click();
    // Num pátio gigante visto de longe, primeiro chega perto.
    const perto = page.getByRole('button', { name: 'Aproximar', exact: true });
    if (await perto.isVisible()) await perto.click();
    await page.locator(`[data-van="${id}"]`).click({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect.poll(async () => { const x = await partida(page, modo, perfil); return x.historico.length > antes || x.situacao !== 'jogando'; }).toBe(true);
  return partida(page, modo, perfil);
}

export function solucao(x: Partida): number[] {
  const guardada = seguirSolucao(x.fase, x.estado, x.solucao);
  if (guardada) return guardada;
  const r = resolver(x.fase, x.estado, 3_000_000);
  if (r.tipo !== 'solucao') throw new Error(`sem solução: ${r.tipo}`);
  return r.jogadas;
}
export async function vencer(page: Page, modo: Modo = 'jornada', perfil = 'real'): Promise<void> {
  for (const v of solucao(await partida(page, modo, perfil))) await tocar(page, v, modo, perfil);
  await expect(page.locator('.vitoria')).toBeVisible();
}

/** Joga pelo motor até sobrarem `sobram` jogadas e reabre: um pátio gigante inteiro pela tela levaria minutos. */
export async function pularQuaseTudo(page: Page, modo: Modo, sobram: number): Promise<number[]> {
  const bruto = JSON.parse((await page.evaluate(() => localStorage.getItem('jbs:real')))!) as { ordem: number };
  let p = abrir(bruto)!.p;
  const s = solucao(p.partidas[modo]!);
  for (const v of s.slice(0, -sobram)) {
    const r = jogarNaPartida(p, modo, v);
    if (!r.ok) throw new Error(`recusada: ${v}`);
    p = r.p;
  }
  await page.evaluate((v) => localStorage.setItem('jbs:real', v), JSON.stringify(embalar(p, bruto.ordem + 1000)));
  await page.reload();
  return s.slice(-sobram);
}

/** Uma sequência que perde, achada por busca no próprio motor. */
export function derrotaDe(x: Partida): number[] {
  const busca = (e: Partida['estado'], cam: number[]): number[] | null => {
    if (e.resultado === 'derrota') return cam;
    if (e.resultado !== 'jogando') return null;
    const op = jogadasValidas(x.fase, e).map((v) => jogar(x.fase, e, v)).map((r, i) => ({ r, v: jogadasValidas(x.fase, e)[i]! }))
      .filter((o) => o.r.ok).sort((a, b) => ocupadas(b.r) - ocupadas(a.r));
    for (const o of op) if (o.r.ok) { const c = busca(o.r.estado, [...cam, o.v]); if (c) return c; }
    return null;
  };
  const ocupadas = (r: ReturnType<typeof jogar>): number => (r.ok ? r.estado.vagas.filter(Boolean).length : 0);
  const c = busca(x.estado, []);
  if (!c) throw new Error('sem derrota');
  return c;
}
/** Caminho até uma situação ainda em jogo, mas já sem nenhuma vitória possível. */
export function becoDe(x: Partida): number[] {
  const fila: { e: Partida['estado']; cam: number[] }[] = [{ e: x.estado, cam: [] }];
  for (const { e, cam } of fila) {
    if (resolver(x.fase, e, 200_000).tipo === 'sem-solucao') return cam;
    for (const v of jogadasValidas(x.fase, e)) {
      const r = jogar(x.fase, e, v);
      if (r.ok && r.estado.resultado === 'jogando') fila.push({ e: r.estado, cam: [...cam, v] });
    }
  }
  throw new Error('sem beco');
}
export async function perder(page: Page, modo: Modo = 'jornada'): Promise<void> {
  for (const v of derrotaDe(await partida(page, modo))) await tocar(page, v, modo);
  await expect(page.locator('.cartao-derrota')).toBeVisible();
}
export const texto = (page: Page, nome: string | RegExp) => page.getByRole('button', { name: nome, exact: true });
