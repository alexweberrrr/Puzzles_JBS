import { describe, expect, it } from 'vitest';
import { abrirVagaExtra, bloqueios, estadoInicial, floresVisiveis, jogadasValidas, jogar, podeSair, validarFase } from '../../src/motor/motor';
import type { Estado, Fase } from '../../src/motor/tipos';
import { fase, rep } from './util';

const ok = (f: Fase, e: Estado, v: number) => {
  const r = jogar(f, e, v);
  if (!r.ok) throw new Error(JSON.stringify(r.recusa));
  return r;
};

describe('saída', () => {
  // van 0 aponta para cima com a van 1 na frente; a van 1 sai pela direita
  const f = fase([[0, 0, 2, 3, 2], [1, 1, 2, 1, 2]], [...rep(1, 4), ...rep(0, 4)]);
  it('é recusada com o caminho fechado, mostra quem bloqueia e não muda nada', () => {
    const e = estadoInicial(f);
    const copia = structuredClone(e);
    expect(jogar(f, e, 0)).toEqual({ ok: false, recusa: { motivo: 'bloqueada', bloqueios: [1] } });
    expect(e).toEqual(copia);
  });
  it('libera quando a van da frente sai', () => {
    const r = ok(f, estadoInicial(f), 1);
    expect(podeSair(f, r.estado, 0)).toBe(true);
  });
  it('lista todos os bloqueios do mais próximo ao mais distante, em cada direção', () => {
    const g = fase([[0, 1, 0, 0, 2], [0, 0, 2, 0, 2], [0, 0, 4, 0, 2], [0, 3, 3, 5, 2], [0, 2, 0, 3, 2], [0, 2, 0, 1, 2]], rep(0, 24));
    const e = estadoInicial(g);
    expect(bloqueios(g, e, 0)).toEqual([1, 2]);
    expect(bloqueios(g, e, 3)).toEqual([]);
    expect(bloqueios(g, e, 5)).toEqual([4]);
  });
  it('não altera o estado recebido', () => {
    const e = estadoInicial(f);
    const copia = structuredClone(e);
    jogar(f, e, 1);
    expect(e).toEqual(copia);
  });
  it('recusa van que já saiu, inexistente ou partida encerrada', () => {
    const r = ok(f, estadoInicial(f), 1);
    expect(jogar(f, r.estado, 1)).toEqual({ ok: false, recusa: { motivo: 'indisponivel' } });
    expect(jogar(f, r.estado, 99).ok).toBe(false);
    const fim = ok(f, r.estado, 0).estado;
    expect(fim.resultado).toBe('vitoria');
    expect(jogar(f, fim, 0).ok).toBe(false);
  });
});

describe('embarque', () => {
  it('van de 2 leva 4 flores, van de 3 leva 6, e a cheia libera a vaga', () => {
    const f = fase([[0, 0, 0, 0, 2], [1, 0, 1, 0, 3]], [...rep(0, 4), ...rep(1, 6)]);
    const a = ok(f, estadoInicial(f), 0);
    expect(a.eventos.filter((x) => x.tipo === 'embarcou')).toHaveLength(4);
    expect(a.estado.vagas).toEqual([null, null, null]);
    const b = ok(f, a.estado, 1);
    expect(b.eventos.filter((x) => x.tipo === 'embarcou')).toHaveLength(6);
    expect(b.estado.resultado).toBe('vitoria');
  });
  it('com duas da mesma cor, enche primeiro a que estacionou antes, mesmo em vaga de número maior', () => {
    // a cor 1 ocupa a vaga 0 e sai depois; a van 1 chega na vaga 1; a van 2 cai na vaga 0
    const f = fase([[1, 0, 0, 0, 2], [0, 0, 1, 0, 3], [0, 0, 2, 0, 2], [2, 0, 3, 0, 2]],
      [1, 1, 0, 1, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2]);
    let e = ok(f, estadoInicial(f), 0).estado;
    e = ok(f, e, 1).estado;
    expect(e.vagas.map((v) => v?.van)).toEqual([undefined, 1, undefined]);
    e = ok(f, e, 2).estado;
    expect(e.vagas[0]!.van).toBe(2);
    const r = ok(f, e, 3);
    const ordem = r.eventos.filter((x) => x.tipo === 'embarcou' && x.cor === 0).map((x) => 'van' in x && x.van);
    expect(ordem).toEqual([1, 1, 1, 1, 1, 2, 2, 2, 2]);
    expect(r.estado.resultado).toBe('vitoria');
  });
  it('para quando a flor da frente não tem van', () => {
    const f = fase([[0, 0, 0, 0, 2], [1, 0, 1, 0, 2]], [0, 0, 1, 1, 0, 0, 1, 1]);
    const r = ok(f, estadoInicial(f), 0);
    expect(r.estado.pos).toBe(2);
    expect(r.estado.vagas[0]).toEqual({ van: 0, flores: 2, ordem: 1 });
  });
});

describe('ordem de resolução', () => {
  it('saída, embarques, partidas, destrancamentos, revelações e fim', () => {
    const f = fase([[0, 1, 2, 0, 3], [1, 0, 3, 1, 2, { oculta: true }], [2, 0, 0, 0, 2, { tranca: 1 }]], [...rep(0, 6), ...rep(1, 4), ...rep(2, 4)]);
    const r = ok(f, estadoInicial(f), 0);
    expect(r.eventos.map((x) => x.tipo)).toEqual(['saiu', ...new Array(6).fill('embarcou'), 'partiu', 'destrancou', 'revelou']);
  });
});

describe('novidades', () => {
  it('van oculta só revela com o caminho livre; se já começa livre, começa revelada', () => {
    const f = fase([[0, 1, 2, 0, 3], [1, 0, 3, 1, 2, { oculta: true }], [1, 0, 0, 0, 2, { oculta: true }]], [...rep(0, 6), ...rep(1, 8)]);
    const e = estadoInicial(f);
    expect(e.reveladas).toEqual([true, false, true]);
    expect(ok(f, e, 0).estado.reveladas).toEqual([true, true, true]);
  });
  it('van trancada recusa com quantas faltam e depois abre', () => {
    const f = fase([[0, 0, 0, 0, 2], [1, 0, 1, 0, 2, { tranca: 1 }]], [...rep(0, 4), ...rep(1, 4)]);
    const e = estadoInicial(f);
    expect(jogar(f, e, 1)).toEqual({ ok: false, recusa: { motivo: 'trancada', faltam: 1, bloqueios: [] } });
    expect(podeSair(f, ok(f, e, 0).estado, 1)).toBe(true);
  });
  it('neblina limita as flores visíveis', () => {
    const f = fase([[0, 0, 0, 0, 3]], rep(0, 6), { visiveis: 4 });
    expect(floresVisiveis(f, estadoInicial(f))).toHaveLength(4);
  });
  it('ninguém passa por canteiro', () => {
    const f = fase([[0, 0, 0, 2, 2]], rep(0, 4), { canteiros: [0] });
    expect(validarFase(f)).toContain('canteiro');
    expect(jogar(f, estadoInicial(f), 0).ok).toBe(false);
  });
});

describe('fim de jogo', () => {
  const f = fase([[0, 0, 0, 0, 2], [1, 0, 1, 0, 2], [2, 0, 2, 0, 2]], [...rep(2, 4), ...rep(0, 4), ...rep(1, 4)], { vagas: 2 });
  it('perde com as vagas cheias e a flor da frente sem van', () => {
    const e = ok(f, estadoInicial(f), 0).estado;
    const r = ok(f, e, 1);
    expect(r.estado.resultado).toBe('derrota');
    expect(r.estado.motivo).toBe('vagas');
    expect(r.eventos.at(-1)).toEqual({ tipo: 'derrota', motivo: 'vagas' });
  });
  it('vaga extra tira da derrota e a partida ainda pode ser vencida', () => {
    let e = ok(f, ok(f, estadoInicial(f), 0).estado, 1).estado;
    e = abrirVagaExtra(f, e);
    expect(e.resultado).toBe('jogando');
    expect(ok(f, e, 2).estado.resultado).toBe('vitoria');
  });
  it('não perde com vagas cheias se a jogada ainda esvazia uma', () => {
    const r = ok(f, ok(f, estadoInicial(f), 0).estado, 2);
    expect(r.estado.resultado).toBe('jogando');
  });
  it('perde com vaga livre quando só restam vans trancadas', () => {
    const g = fase([[0, 0, 0, 0, 2], [1, 0, 1, 0, 2, { tranca: 1 }]], [1, ...rep(0, 4), ...rep(1, 3)]);
    const r = ok(g, estadoInicial(g), 0);
    expect(r.estado.resultado).toBe('derrota');
    expect(r.estado.motivo).toBe('presas');
    expect(abrirVagaExtra(g, r.estado).resultado).toBe('derrota');
  });
  it('vence só com pátio, vagas e fila vazios', () => {
    let e = estadoInicial(f);
    for (const v of [2, 0]) {
      e = ok(f, e, v).estado;
      expect(e.resultado).toBe('jogando');
    }
    e = ok(f, e, 1).estado;
    expect(e).toMatchObject({ resultado: 'vitoria', pos: 12, partidas: 3, vagas: [null, null] });
    expect(jogadasValidas(f, e)).toEqual([]);
  });
});

describe('validarFase', () => {
  it('acusa sobreposição, saída do pátio e flores sobrando', () => {
    expect(validarFase(fase([[0, 0, 0, 0, 2], [0, 1, 0, 1, 2]], rep(0, 8)))).toContain('sobreposta');
    expect(validarFase(fase([[0, 1, 4, 0, 2]], rep(0, 4)))).toContain('fora do pátio');
    expect(validarFase(fase([[0, 0, 0, 0, 2]], rep(0, 5)))).toContain('saldo');
    expect(validarFase(fase([[0, 0, 0, 0, 2]], rep(0, 4)))).toBeNull();
  });
});
