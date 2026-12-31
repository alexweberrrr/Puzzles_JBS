import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Cofre } from '../../src/dados/cofre';
import { exportar, importar } from '../../src/dados/codigo';
import { abrir, embalar, maisRecente } from '../../src/dados/envelope';
import { lerProgresso, progressoNovo, VERSAO_DADOS, type Progresso } from '../../src/dados/progresso';
import { comPartida, jogarLista } from './util';

class Memoria {
  m = new Map<string, string>();
  cheia = false;
  getItem = (k: string) => this.m.get(k) ?? null;
  setItem = (k: string, v: string) => { if (this.cheia) throw new DOMException('cheio', 'QuotaExceededError'); this.m.set(k, v); };
  removeItem = (k: string) => { this.m.delete(k); };
}
let ls: Memoria;
beforeEach(() => {
  ls = new Memoria();
  vi.stubGlobal('localStorage', ls);
  vi.stubGlobal('indexedDB', new IDBFactory());
});
const com = (moedas: number): Progresso => ({ ...progressoNovo('ana'), moedas });
const alterarIdb = async (k: string, f: (x: { dados: string }) => void) => {
  const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('puzzles-jbs', 1); r.onsuccess = () => ok(r.result); });
  const s = db.transaction('copias', 'readwrite').objectStore('copias');
  const x = await new Promise<{ dados: string }>((ok) => { const r = s.get(k); r.onsuccess = () => ok(r.result); });
  f(x);
  await new Promise((ok) => { s.put(x, k).onsuccess = ok; });
  db.close();
};

describe('cofre', () => {
  it('guarda e recupera a partida em andamento inteira', async () => {
    const { p, g } = comPartida(16);
    const q = jogarLista(p, 'jornada', g.solucao.slice(0, 5));
    const c = new Cofre('real');
    expect(await c.carregar()).toBeNull();
    c.salvar(q);
    await c.terminar();
    ls.m.clear();
    expect(await new Cofre('real').carregar()).toEqual(q);
  });
  it('fechar antes do IndexedDB terminar não perde nada: o espelho já gravou', async () => {
    const c = new Cofre('real');
    await c.carregar();
    c.salvar(com(7));
    // sem esperar terminar()
    vi.stubGlobal('indexedDB', new IDBFactory());
    expect((await new Cofre('real').carregar())!.moedas).toBe(7);
  });
  it('alterna duas cópias e recupera a anterior se a última estiver corrompida', async () => {
    const c = new Cofre('real');
    await c.carregar();
    c.salvar(com(1));
    await c.terminar();
    c.salvar(com(2));
    await c.terminar();
    ls.m.clear();
    await alterarIdb('real:b', (x) => { x.dados = x.dados.slice(0, 50); });
    const d = new Cofre('real');
    expect((await d.carregar())!.moedas).toBe(1);
    // e a próxima gravação volta a ser a mais nova
    d.salvar(com(3));
    await d.terminar();
    ls.m.clear();
    expect((await new Cofre('real').carregar())!.moedas).toBe(3);
  });
  it('espelho corrompido não atrapalha as cópias boas', async () => {
    const c = new Cofre('real');
    await c.carregar();
    c.salvar(com(5));
    await c.terminar();
    ls.m.set('jbs:real', '{"lixo');
    expect((await new Cofre('real').carregar())!.moedas).toBe(5);
  });
  it('funciona sem IndexedDB e sem localStorage, com aviso', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const c = new Cofre('real');
    await c.carregar();
    c.salvar(com(9));
    await c.terminar();
    expect((await new Cofre('real').carregar())!.moedas).toBe(9);
    ls.cheia = true;
    const aviso = vi.fn();
    c.aoAvisar = aviso;
    c.salvar(com(10));
    await c.terminar();
    expect(aviso).toHaveBeenCalledWith('sem-armazenamento');
  });
  it('localStorage cheio ainda grava no IndexedDB e não deixa o espelho velho ganhar', async () => {
    const c = new Cofre('real');
    await c.carregar();
    c.salvar(com(1));
    ls.cheia = true;
    c.salvar(com(2));
    await c.terminar();
    expect((await new Cofre('real').carregar())!.moedas).toBe(2);
  });
  it('perfil de teste não toca no real', async () => {
    const r = new Cofre('real');
    await r.carregar();
    r.salvar(com(50));
    await r.terminar();
    const t = new Cofre('teste');
    expect(await t.carregar()).toBeNull();
    t.salvar(com(9999));
    await t.terminar();
    expect((await new Cofre('real').carregar())!.moedas).toBe(50);
    await t.apagar();
    expect(await new Cofre('teste').carregar()).toBeNull();
    expect((await new Cofre('real').carregar())!.moedas).toBe(50);
  });
  it('muitas gravações seguidas terminam na última', async () => {
    const c = new Cofre('real');
    await c.carregar();
    for (let i = 1; i <= 50; i++) c.salvar(com(i));
    await c.terminar();
    ls.m.clear();
    expect((await new Cofre('real').carregar())!.moedas).toBe(50);
  });
});

describe('envelope, migração e saneamento', () => {
  it('recusa qualquer alteração', () => {
    const e = embalar(com(1), 3);
    expect(abrir(e)!.ordem).toBe(3);
    expect(abrir({ ...e, ordem: 4 })).toBeNull();
    expect(abrir({ ...e, dados: e.dados.replace('"moedas":1', '"moedas":9') })).toBeNull();
    expect(maisRecente([null, undefined, 3, e, embalar(com(2), 4)])!.p.moedas).toBe(2);
  });
  it('migra da versão 1 sem perder progresso', () => {
    const { ultimoDesafio: _, ...v1 } = { ...com(321), fase: 42, bilhetesAbertos: 3 };
    const p = lerProgresso({ ...v1, versao: 1, desafiosConcluidos: ['2026-02-03', '2026-02-10', '2026-02-05'] })!;
    expect(p).toMatchObject({ versao: VERSAO_DADOS, moedas: 321, fase: 42, bilhetesAbertos: 3, ultimoDesafio: '2026-02-10' });
  });
  it('dados de versão mais nova são lidos sem apagar o que se conhece', () => {
    expect(lerProgresso({ ...com(5), versao: 99, novidade: 1 })).toMatchObject({ moedas: 5, versao: 99 });
  });
  it('completa campos ausentes e conserta valores absurdos', () => {
    const p = lerProgresso({ versao: 2, jogador: 'x', moedas: -5, fase: 'oi', usando: { vans: 'nao-tenho' }, config: { som: 'sim' } })!;
    expect(p.config.dificuldade).toBe('normal');
    expect(lerProgresso({ versao: 2, jogador: 'x', config: { dificuldade: 'impossivel' } })!.config.dificuldade).toBe('normal');
    expect(lerProgresso({ versao: 2, jogador: 'x', config: { dificuldade: 'dificil' } })!.config.dificuldade).toBe('dificil');
    expect(p).toMatchObject({ moedas: 0, fase: 1, usando: { vans: 'classica' }, config: { som: true } });
    expect(lerProgresso(null)).toBeNull();
    expect(lerProgresso({ versao: 2 })).toBeNull();
    expect(lerProgresso({ versao: 0, jogador: 'x' })).toBeNull();
  });
  it('partida incoerente é descartada, sem perder o resto', () => {
    const { p } = comPartida(16);
    const ruim = structuredClone(p);
    ruim.partidas.jornada!.fase.fila.pop();
    expect(lerProgresso(ruim)).toMatchObject({ fase: 16, partidas: { jornada: null } });
    const ruim2 = structuredClone(p);
    ruim2.partidas.jornada!.estado.vagas = [];
    expect(lerProgresso(ruim2)!.partidas.jornada).toBeNull();
    expect(lerProgresso(structuredClone(p))).toEqual(p);
  });
});

describe('backup por código', () => {
  it('vai e volta com a partida no meio', async () => {
    const { p, g } = comPartida(16);
    const q = jogarLista(p, 'jornada', g.solucao.slice(0, 6));
    const c = await exportar(q);
    expect(await importar(`  ${c.slice(0, 40)}\n${c.slice(40)} `)).toEqual({ ok: true, p: q });
  });
  it('recusa texto qualquer, código cortado e código alterado', async () => {
    const c = await exportar(com(1));
    expect(await importar('oi, tudo bem?')).toEqual({ ok: false, erro: 'formato' });
    expect(await importar('')).toEqual({ ok: false, erro: 'formato' });
    expect(await importar(c.slice(0, -20))).toEqual({ ok: false, erro: 'incompleto' });
    expect(await importar(c.slice(0, 30) + (c[30] === 'A' ? 'B' : 'A') + c.slice(31))).toEqual({ ok: false, erro: 'incompleto' });
  });
});
