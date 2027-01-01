import { describe, expect, it } from 'vitest';
import * as A from '../../src/economia/acoes';
import { CONQUISTAS } from '../../src/economia/conquistas';
import { ITENS } from '../../src/economia/loja';
import { ECONOMIA } from '../../src/config/balanceamento';
import { BILHETES } from '../../src/conteudo/bilhetes';
import { progressoNovo, type Modo, type Progresso } from '../../src/dados/progresso';
import { jogadasValidas } from '../../src/motor/motor';
import { resolver } from '../../src/gerador/solucionador';
import { comPartida, jogarLista, perder } from './util';

const livres = (modo: Modo) => (p: Progresso) => jogadasValidas(p.partidas[modo]!.fase, p.partidas[modo]!.estado);
const certo = (r: A.Resposta): Progresso => {
  if (!r.ok) throw new Error(r.falha);
  return r.p;
};
const perdida = (n = 7, modo: Modo = 'jornada', data: string | null = null) => {
  const { p, g } = comPartida(n, modo, data);
  const q = perder({ ...p, moedas: 1000 }, modo, livres(modo));
  expect(q.partidas[modo]!.situacao).toBe('derrota');
  return { p: q, g };
};

describe('vitória e prêmios', () => {
  it('fase comum sem ajuda: 20 + 10, avança e guarda o prêmio numa só mudança', () => {
    const { p, g } = comPartida(7);
    const q = jogarLista(p, 'jornada', g.solucao);
    expect(q.moedas).toBe(100 + 30);
    expect(q.fase).toBe(8);
    expect(q.sequencia).toBe(1);
    expect(q.partidas.jornada).toMatchObject({ situacao: 'vitoria', premio: { base: 20, semAjuda: 10, sequencia: 0, total: 30 } });
    expect(q.estatisticas).toMatchObject({ vitorias: 1, semAjuda: 1, dePrimeira: 1, vans: g.fase.vans.length, flores: g.fase.fila.length });
  });
  it('não paga de novo por toque repetido nem ao encerrar', () => {
    const { p, g } = comPartida(7);
    let q = jogarLista(p, 'jornada', g.solucao);
    expect(A.tocar(q, 'jornada', g.solucao[0]!).ok).toBe(false);
    const m = q.moedas;
    q = A.encerrarVitoria(A.encerrarVitoria(q, 'jornada'), 'jornada');
    expect(q.moedas).toBe(m);
    expect(q.fase).toBe(8);
    expect(q.partidas.jornada).toBeNull();
  });
  it('chefe paga 60 e a sequência soma até 25', () => {
    const { p, g } = comPartida(10);
    const q = jogarLista({ ...p, sequencia: 9 }, 'jornada', g.solucao);
    expect(q.partidas.jornada!.premio).toMatchObject({ base: 60, semAjuda: 10, sequencia: 25, total: 95 });
    expect(q.estatisticas.chefes).toBe(1);
  });
  it('zen não dá moedas, não conta para a Jornada e tem ajudas livres', () => {
    const { p, g } = comPartida(7, 'zen');
    let q = certo(A.pagarDica({ ...p, moedas: 0 }, 'zen', g.solucao[0]!));
    q = jogarLista(q, 'zen', [g.solucao[0]!]);
    q = certo(A.desfazer(q, 'zen'));
    q = certo(A.reiniciar(jogarLista(q, 'zen', [g.solucao[0]!]), 'zen'));
    expect(q.partidas.zen!.tentativas).toBe(ECONOMIA.tentativas);
    q = jogarLista(q, 'zen', g.solucao);
    expect(q).toMatchObject({ moedas: 0, fase: 1, sequencia: 0, zenIndice: 1 });
    expect(q.estatisticas).toMatchObject({ vitorias: 0, zen: 1 });
  });
});

describe('tentativas', () => {
  it('reiniciar antes da primeira jogada é grátis; depois gasta uma', () => {
    const { p, g } = comPartida(7);
    expect(certo(A.reiniciar(p, 'jornada')).partidas.jornada!.tentativas).toBe(3);
    const q = certo(A.reiniciar(jogarLista(p, 'jornada', [g.solucao[0]!]), 'jornada'));
    expect(q.partidas.jornada).toMatchObject({ tentativas: 2, tentativasUsadas: 1, historico: [], situacao: 'jogando' });
    expect(q.partidas.jornada!.fase).toEqual(p.partidas.jornada!.fase);
  });
  it('a derrota não gasta tentativa sozinha; recusar a ajuda gasta', () => {
    const { p } = perdida();
    expect(p.partidas.jornada!.tentativas).toBe(3);
    const q = certo(A.reiniciar(p, 'jornada'));
    expect(q.partidas.jornada!.tentativas).toBe(2);
    expect(q.estatisticas.derrotas).toBe(1);
  });
  it('sem tentativas: compra 3 ou troca de fase perdendo a sequência', () => {
    let { p } = perdida();
    p = { ...p, sequencia: 4 };
    for (let i = 0; i < 3; i++) p = certo(A.reiniciar(perder(p, 'jornada', livres('jornada')), 'jornada'));
    expect(p.partidas.jornada).toMatchObject({ situacao: 'semTentativas', tentativas: 0 });
    expect(A.tocar(p, 'jornada', 0).ok).toBe(false);
    expect(A.desfazer(p, 'jornada').ok).toBe(false);
    const c = certo(A.comprarTentativas(p, 'jornada'));
    expect(c.moedas).toBe(p.moedas - 100);
    expect(c.partidas.jornada).toMatchObject({ situacao: 'jogando', tentativas: 3 });
    expect(c.sequencia).toBe(4);
    const t = certo(A.trocarFase({ ...p, moedas: 0 }));
    expect(t).toMatchObject({ variante: 1, sequencia: 0, fase: 7, moedas: 0 });
    expect(t.partidas.jornada).toBeNull();
    expect(A.comprarTentativas({ ...p, moedas: 99 }, 'jornada')).toEqual({ ok: false, falha: 'moedas' });
  });
  it('não troca de fase com tentativas sobrando', () => {
    expect(A.trocarFase(comPartida(7).p).ok).toBe(false);
  });
  it('desafio sem tentativas segue de graça por metade do prêmio', () => {
    let { p, g } = perdida(40, 'desafio', '2030-01-02');
    for (let i = 0; i < 3; i++) p = certo(A.reiniciar(perder(p, 'desafio', livres('desafio')), 'desafio'));
    p = certo(A.continuarDesafio(p));
    p = certo(A.reiniciar(perder(p, 'desafio', livres('desafio')), 'desafio'));
    expect(p.partidas.desafio!.situacao).toBe('jogando');
    const m = p.moedas;
    p = jogarLista(p, 'desafio', g.solucao);
    expect(p.moedas - m).toBe(75 + 10);
  });
});

describe('ajudas', () => {
  it('desfazer volta a jogada inteira, cobra 25 e não devolve moedas', () => {
    const { p, g } = comPartida(7);
    const antes = jogarLista(p, 'jornada', g.solucao.slice(0, 4));
    const depois = jogarLista(antes, 'jornada', [g.solucao[4]!]);
    const q = certo(A.desfazer(depois, 'jornada'));
    expect(q.partidas.jornada!.estado).toEqual(antes.partidas.jornada!.estado);
    expect(q.moedas).toBe(75);
    expect(A.desfazer(p, 'jornada')).toEqual({ ok: false, falha: 'indisponivel' });
    expect(A.desfazer({ ...depois, moedas: 24 }, 'jornada')).toEqual({ ok: false, falha: 'moedas' });
  });
  it('desfazer tira da derrota', () => {
    const { p } = perdida();
    const q = certo(A.desfazer(p, 'jornada'));
    expect(q.partidas.jornada!.situacao).toBe('jogando');
    expect(q.partidas.jornada!.tentativas).toBe(3);
  });
  it('vaga extra: uma por fase, dura nas novas tentativas e sobrevive ao desfazer', () => {
    const { p } = perdida();
    const n = p.partidas.jornada!.fase.vagas;
    let q = certo(A.comprarVagaExtra(p, 'jornada'));
    expect(q.partidas.jornada!.situacao).toBe('jogando');
    expect(q.partidas.jornada!.estado.vagas).toHaveLength(n + 1);
    expect(A.comprarVagaExtra(q, 'jornada')).toEqual({ ok: false, falha: 'indisponivel' });
    expect(certo(A.desfazer(q, 'jornada')).partidas.jornada!.estado.vagas).toHaveLength(n + 1);
    q = certo(A.reiniciar(q, 'jornada'));
    expect(q.partidas.jornada!.estado.vagas).toHaveLength(n + 1);
    expect(A.comprarVagaExtra(q, 'jornada').ok).toBe(false);
  });
  it('dica cobra uma vez, destaca uma jogada que ainda vence e some após jogar', () => {
    const { p } = comPartida(16);
    const x = p.partidas.jornada!;
    const b = resolver(x.fase, x.estado);
    if (b.tipo !== 'solucao') throw new Error();
    const q = certo(A.pagarDica(p, 'jornada', b.jogadas[0]!));
    expect(q.moedas).toBe(60);
    expect(A.pagarDica(q, 'jornada', b.jogadas[0]!).ok).toBe(false);
    const r = jogarLista(q, 'jornada', b.jogadas);
    expect(r.partidas.jornada).toMatchObject({ situacao: 'vitoria', premio: { semAjuda: 0 } });
    expect(jogarLista(q, 'jornada', [b.jogadas[0]!]).partidas.jornada!.dica).toBeNull();
  });
  it('dica para van que não pode sair é recusada sem cobrar', () => {
    const { p } = comPartida(16);
    const x = p.partidas.jornada!;
    const presa = x.fase.vans.find((v) => !jogadasValidas(x.fase, x.estado).includes(v.id))!;
    expect(A.pagarDica(p, 'jornada', presa.id).ok).toBe(false);
  });
});

describe('troca de dificuldade', () => {
  it('refaz só a fase intocada, sem mexer em moedas, sequência ou desafio', () => {
    const { p } = comPartida(14);
    const base = { ...p, sequencia: 5, partidas: { ...p.partidas, desafio: p.partidas.jornada } };
    const q = A.trocarDificuldade(base, 'dificil');
    expect(q.partidas.jornada).toBeNull();
    expect(q.partidas.desafio).toBe(base.partidas.desafio);
    expect(q).toMatchObject({ moedas: p.moedas, sequencia: 5, fase: 14, variante: 0, assinaturas: [] });
    expect(A.trocarDificuldade(base, 'normal')).toBe(base);
  });
  it('não serve de fuga: fase começada, perdida ou sem tentativas continua', () => {
    const { p, g } = comPartida(14);
    const jogada = jogarLista(p, 'jornada', g.solucao.slice(0, 1));
    const recomecada = certo(A.reiniciar(jogada, 'jornada'));
    for (const x of [jogada, perdida(14).p, recomecada]) {
      expect(A.trocarDificuldade(x, 'tranquila').partidas.jornada).toBe(x.partidas.jornada);
    }
  });
});

describe('prêmios diários e relógio', () => {
  it('relógio que esteve adiantado não bloqueia os prêmios para sempre nem paga de novo hoje', () => {
    const p = { ...progressoNovo('a'), ultimoPresente: '2031-05-01', ultimoDesafio: '2026-03-09' };
    const q = A.acertarRelogio(p, '2026-03-10');
    expect(A.presenteDisponivel(q, '2026-03-10')).toBe(false);
    expect(A.presenteDisponivel(q, '2026-03-11')).toBe(true);
    expect(q.ultimoDesafio).toBe('2026-03-09');
    // Fuso: um dia à frente é normal e não muda nada.
    const v = { ...p, ultimoPresente: '2026-03-11' };
    expect(A.acertarRelogio(v, '2026-03-10')).toBe(v);
  });
  it('presente uma vez por dia e nunca ao voltar o relógio', () => {
    const p = certo(A.receberPresente(progressoNovo('a'), '2030-05-10'));
    expect(p.moedas).toBe(115);
    expect(A.receberPresente(p, '2030-05-10').ok).toBe(false);
    expect(A.receberPresente(p, '2030-05-09').ok).toBe(false);
    expect(A.receberPresente(p, '2030-05-11').ok).toBe(true);
  });
  it('desafio paga uma vez por data, mesmo jogado de novo', () => {
    const { p, g } = comPartida(40, 'desafio', '2030-01-02');
    const q = jogarLista(p, 'desafio', g.solucao);
    expect(q.moedas).toBe(100 + 160);
    expect(q.ultimoDesafio).toBe('2030-01-02');
    expect(A.desafioDisponivel(q, '2030-01-02')).toBe(false);
    const r = jogarLista(A.comecarPartida(q, 'desafio', g, 40, '2030-01-01'), 'desafio', g.solucao);
    expect(r.moedas).toBe(260);
    expect(r.estatisticas.desafios).toBe(1);
  });
});

describe('bilhetes', () => {
  it('um a cada 5 fases, até acabarem; depois, flor rara', () => {
    // A quantidade é livre: quem edita os textos pode tirar ou acrescentar.
    expect(BILHETES.length).toBeGreaterThan(0);
    let p: Progresso = { ...progressoNovo('a'), fase: 5 };
    expect(A.abrirBilhete(p).ok).toBe(false);
    p = certo(A.abrirBilhete({ ...p, fase: 6 }));
    expect(A.abrirBilhete(p).ok).toBe(false);
    p = { ...p, fase: 500 };
    for (let i = 0; i < 19; i++) p = certo(A.abrirBilhete(p));
    expect(A.abrirBilhete(p).ok).toBe(false);
    const a = comPartida(25);
    expect(jogarLista(a.p, 'jornada', a.g.solucao).partidas.jornada!.premio).toMatchObject({ bilhete: true, florRara: false });
    const b = comPartida(120);
    expect(jogarLista(b.p, 'jornada', b.g.solucao).partidas.jornada!.premio).toMatchObject({ bilhete: false, florRara: true });
  });
});

describe('loja e conquistas', () => {
  it('tem 10 pinturas, 9 pátios, 7 estilos, 5 toldos e 4 festas à venda, e 50 conquistas únicas', () => {
    const v = (t: string) => ITENS.filter((i) => i.tipo === t && i.preco > 0).length;
    expect([v('vans'), v('patios'), v('flores'), v('toldos'), v('festas')]).toEqual([10, 9, 7, 5, 4]);
    expect(new Set(CONQUISTAS.map((c) => c.id)).size).toBe(50);
  });
  it('compra uma vez só, equipa e recusa sem moedas', () => {
    const p = { ...progressoNovo('a'), moedas: 130 };
    const q = certo(A.comprarItem(p, 'vans', 'faixa'));
    expect(q).toMatchObject({ moedas: 10, usando: { vans: 'faixa' } });
    expect(A.comprarItem(q, 'vans', 'faixa')).toEqual({ ok: false, falha: 'indisponivel' });
    expect(A.comprarItem(q, 'patios', 'grama')).toEqual({ ok: false, falha: 'moedas' });
    expect(A.usarItem(q, 'patios', 'grama').ok).toBe(false);
    expect(certo(A.usarItem(q, 'vans', 'classica')).usando.vans).toBe('classica');
  });
  it('conquista paga uma única vez', () => {
    const p = { ...progressoNovo('a'), fase: 11 };
    const r = A.conferirConquistas(p);
    expect(r.novas.map((c) => c.id)).toEqual(['primeira', 'fase10']);
    expect(r.p.moedas).toBe(130);
    expect(A.conferirConquistas(r.p).novas).toEqual([]);
  });
  it('moedas nunca ficam negativas em 3.000 ações sorteadas', () => {
    const { p: ini, g } = comPartida(7);
    let p = ini;
    let s = 1;
    const n = (m: number) => (s = (s * 48271) % 2147483647) % m;
    for (let i = 0; i < 3000; i++) {
      if (!p.partidas.jornada) p = A.comecarPartida(p, 'jornada', g, p.fase);
      const f = [
        () => A.desfazer(p, 'jornada'), () => A.comprarVagaExtra(p, 'jornada'), () => A.reiniciar(p, 'jornada'), () => A.comprarTentativas(p, 'jornada'),
        () => A.trocarFase(p), () => { const r = A.tocar(p, 'jornada', n(g.fase.vans.length)); return r.ok ? r : { ok: false as const, falha: 'indisponivel' as const }; },
        () => { const r = A.tocar(p, 'jornada', n(g.fase.vans.length)); return r.ok ? r : { ok: false as const, falha: 'indisponivel' as const }; },
        () => ({ ok: true as const, p: A.encerrarVitoria(p, 'jornada') }), () => A.comprarItem(p, 'vans', ITENS[1 + n(6)]!.id),
      ][n(9)]!();
      if (r_ok(f)) p = f.p;
      expect(p.moedas).toBeGreaterThanOrEqual(0);
      expect(p.moedas).toBe(100 + p.estatisticas.moedasGanhas - p.estatisticas.moedasGastas);
      const x = p.partidas.jornada;
      if (x) expect(x.tentativas).toBeGreaterThanOrEqual(0);
    }
  });
});
const r_ok = (r: A.Resposta): r is { ok: true; p: Progresso } => r.ok;
