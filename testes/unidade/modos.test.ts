import { describe, expect, it } from 'vitest';
import { DIFICULDADES, ECONOMIA, TRILHAS } from '../../src/config/balanceamento';
import { exportar, importar } from '../../src/dados/codigo';
import { lerProgresso, progressoNovo, TIPOS_ITEM, TRILHAS_ID, type Progresso, type Trilha } from '../../src/dados/progresso';
import * as A from '../../src/economia/acoes';
import { CONQUISTAS } from '../../src/economia/conquistas';
import { ITENS, itemPorId } from '../../src/economia/loja';
import { proximaPartida } from '../../src/economia/pedido';
import { gerarFase } from '../../src/gerador/gerar';
import { venceNoMotor } from '../../src/gerador/solucionador';
import { jogadasValidas, validarFase } from '../../src/motor/motor';
import { jogarLista, perder } from './util';

const base = (muda: Partial<Progresso> = {}): Progresso => ({ ...progressoNovo('ana'), fase: 20, moedas: 500, ...muda });
const certo = (r: A.Resposta): Progresso => { if (!r.ok) throw new Error(r.falha); return r.p; };
const comecar = (p: Progresso, m: Trilha): { p: Progresso; solucao: number[] } => {
  const { numero, pedido } = proximaPartida(p, m);
  const g = gerarFase(pedido);
  return { p: A.comecarPartida(p, m, g, numero), solucao: g.solucao };
};
const livres = (m: Trilha) => (p: Progresso): number[] => jogadasValidas(p.partidas[m]!.fase, p.partidas[m]!.estado);
const noDegrau = (m: Trilha, nivel: number): Progresso => { const p = base(); return { ...p, trilhas: { ...p.trilhas, [m]: { nivel, variante: 0 } } }; };

describe('modos com degraus', () => {
  it('todo pátio tem solução no motor real, não se repete e é igual para a mesma semente', () => {
    const vistos = new Set<string>();
    let n = 0;
    for (const m of TRILHAS_ID) for (const nivel of [1, 2, 3, 5, 9, 16, 28]) {
      const { pedido } = proximaPartida(noDegrau(m, nivel), m);
      const g = gerarFase(pedido);
      expect(validarFase(g.fase)).toBeNull();
      expect(venceNoMotor(g.fase, g.solucao)).toBe(true);
      if (m === 'doca') expect(g.fase.vagas).toBe(3);
      if (m === 'relampago') expect(g.perfil.ritmo).not.toBe('chefe');
      vistos.add(g.assinatura);
      n++;
    }
    expect(vistos.size).toBe(n);
    const { pedido } = proximaPartida(noDegrau('doca', 4), 'doca');
    expect(gerarFase(pedido).fase).toEqual(gerarFase(pedido).fase);
  });
  it('a dificuldade cresce, e a escolha dela só vale para a Maratona', () => {
    for (const m of TRILHAS_ID) expect(proximaPartida(noDegrau(m, 9), m).pedido.numero).toBeGreaterThan(proximaPartida(noDegrau(m, 2), m).pedido.numero);
    const com = (m: Trilha): number => new Set(DIFICULDADES.map((dificuldade) => { const p = base(); return proximaPartida({ ...p, config: { ...p.config, dificuldade } }, m).pedido.semente; })).size;
    expect([com('maratona'), com('relampago'), com('doca')]).toEqual([3, 1, 1]);
  });
  it('vencer paga, sobe um degrau e não mexe na Jornada', () => {
    for (const [m, conta] of [['relampago', 'relampagos'], ['doca', 'docas'], ['maratona', 'recordeMaratona']] as const) {
      const { p, solucao } = comecar(base({ sequencia: 3 }), m);
      const q = jogarLista(p, m, solucao);
      const total = ECONOMIA.ganho[m] + ECONOMIA.ganho.semAjuda;
      expect(q.partidas[m]).toMatchObject({ situacao: 'vitoria', premio: { total } });
      expect(q).toMatchObject({ fase: 20, sequencia: 3, moedas: 500 + total });
      expect([q.trilhas[m].nivel, q.estatisticas[conta]]).toEqual([2, 1]);
      expect(A.tocar(q, m, solucao[0]!).ok).toBe(false);
    }
  });
  it('abrem nas fases certas', () => {
    for (const t of TRILHAS_ID) expect([A.trilhaLiberada(base({ fase: TRILHAS.libera[t] - 1 }), t), A.trilhaLiberada(base({ fase: TRILHAS.libera[t] }), t)]).toEqual([false, true]);
  });
});

describe('maratona', () => {
  it('as chances passam de um pátio para o outro, e sair do jogo não as devolve', () => {
    let { p, solucao } = comecar(base(), 'maratona');
    p = certo(A.reiniciar(jogarLista(p, 'maratona', solucao.slice(0, 1)), 'maratona'));
    expect([p.vidasMaratona, p.partidas.maratona!.tentativas]).toEqual([2, 2]);
    p = A.encerrarVitoria(jogarLista(lerProgresso(JSON.parse(JSON.stringify(p)))!, 'maratona', solucao), 'maratona');
    expect(p.vidasMaratona).toBe(2);
    expect(comecar(p, 'maratona').p.partidas.maratona!.tentativas).toBe(2);
  });
  it('a cada 5 pátios paga mais e devolve uma chance, até o máximo', () => {
    for (const [tinha, fica] of [[1, 2], [3, 3]] as const) {
      const { p, solucao } = comecar({ ...noDegrau('maratona', 5), vidasMaratona: tinha }, 'maratona');
      const q = jogarLista(p, 'maratona', solucao);
      expect(q.vidasMaratona).toBe(fica);
      expect(q.partidas.maratona!.premio!.base).toBe(ECONOMIA.ganho.maratona + ECONOMIA.ganho.marcoMaratona);
    }
  });
  it('sem chances a corrida acaba: não dá para comprar mais, e a próxima começa do zero com outros pátios', () => {
    const { p, solucao } = comecar({ ...noDegrau('maratona', 4), vidasMaratona: 1, estatisticas: { ...base().estatisticas, recordeMaratona: 9 } }, 'maratona');
    expect(A.novaCorrida(p).ok).toBe(false);
    const q = certo(A.reiniciar(jogarLista(p, 'maratona', solucao.slice(0, 1)), 'maratona'));
    expect(q.partidas.maratona!.situacao).toBe('semTentativas');
    expect(A.comprarTentativas(q, 'maratona').ok).toBe(false);
    const r = certo(A.novaCorrida(q));
    expect(r).toMatchObject({ vidasMaratona: 3, moedas: q.moedas, trilhas: { maratona: { nivel: 1, variante: 1 } }, estatisticas: { recordeMaratona: 9 } });
    expect(proximaPartida(r, 'maratona').pedido.semente).not.toBe(proximaPartida(base(), 'maratona').pedido.semente);
  });
});

describe('relâmpago', () => {
  const inicio = comecar(base(), 'relampago');
  it('o tempo só anda jogando e, ao zerar, a rodada acaba', () => {
    const { total } = inicio.p.partidas.relampago!.relogio!;
    const p = A.passarTempo(inicio.p, 4000);
    expect(p.partidas.relampago).toMatchObject({ situacao: 'jogando', relogio: { total, resta: total - 4000 } });
    expect(A.passarTempo(p, -9999).partidas.relampago!.relogio!.resta).toBe(total - 4000);
    const q = A.passarTempo(p, total);
    expect(q.partidas.relampago).toMatchObject({ situacao: 'derrota', relogio: { resta: 0 } });
    expect(A.passarTempo(q, 1000)).toBe(q);
    expect(A.tocar(q, 'relampago', inicio.solucao[0]!).ok).toBe(false);
  });
  it('com o tempo zerado, só mais segundos ou recomeçar', () => {
    const jogou = jogarLista(inicio.p, 'relampago', inicio.solucao.slice(0, 2));
    const q = A.passarTempo(jogou, 1e9);
    expect([A.desfazer(q, 'relampago').ok, A.comprarVagaExtra(q, 'relampago').ok, A.comprarTempo(jogou).ok]).toEqual([false, false, false]);
    const r = certo(A.comprarTempo(q));
    expect(r.moedas).toBe(q.moedas - ECONOMIA.custo.tempo);
    expect(r.partidas.relampago).toMatchObject({ situacao: 'jogando', usouAjuda: true, relogio: { resta: 30_000 } });
    expect(r.partidas.relampago!.historico).toHaveLength(2);
    expect(A.comprarTempo({ ...q, moedas: 0 })).toEqual({ ok: false, falha: 'moedas' });
    const s = certo(A.reiniciar(q, 'relampago')).partidas.relampago!;
    expect([s.relogio!.resta, s.tentativas]).toEqual([s.relogio!.total, 2]);
  });
  it('perder por vagas com tempo sobrando ainda deixa desfazer, e mais tempo não conserta', () => {
    const q = perder(inicio.p, 'relampago', livres('relampago'));
    expect(q.partidas.relampago!.situacao).toBe('derrota');
    expect(A.comprarTempo(q).ok).toBe(false);
    expect(A.desfazer(q, 'relampago').ok).toBe(true);
  });
  it('o salvamento guarda o tempo, e um código adulterado não ganha mais', async () => {
    const p = A.passarTempo(inicio.p, 12_345);
    expect(lerProgresso(JSON.parse(JSON.stringify(p)))).toEqual(p);
    const x = p.partidas.relampago!;
    const y = lerProgresso({ ...p, partidas: { ...p.partidas, relampago: { ...x, relogio: { total: 1e9, resta: 1e9 } } } })!.partidas.relampago!;
    expect(y.relogio!.total).toBeLessThanOrEqual(1000 * (10 + 7 * x.fase.vans.length));
    expect(y.relogio!.resta).toBeLessThanOrEqual(y.relogio!.total);
    expect(await importar(await exportar(p))).toEqual({ ok: true, p });
  });
  it('níveis altos dão menos tempo por van', () => {
    const porVan = (n: number): number => { const x = comecar(noDegrau('relampago', n), 'relampago').p.partidas.relampago!; return x.relogio!.total / x.fase.vans.length; };
    expect(porVan(40)).toBeLessThan(porVan(1));
  });
});

describe('doca pequena, loja e conquistas', () => {
  it('não abre vaga extra, mas as outras ajudas valem; sem tentativas, troca de pátio', () => {
    let { p, solucao } = comecar(base(), 'doca');
    expect(A.comprarVagaExtra(p, 'doca').ok).toBe(false);
    expect(A.desfazer(jogarLista(p, 'doca', solucao.slice(0, 1)), 'doca').ok).toBe(true);
    for (let i = 0; i < 3; i++) p = certo(A.reiniciar(jogarLista(p, 'doca', solucao.slice(0, 1)), 'doca'));
    expect(certo(A.trocarFase(p, 'doca'))).toMatchObject({ trilhas: { doca: { nivel: 1, variante: 1 } }, partidas: { doca: null } });
  });
  it('quem já jogava abre o progresso antigo com os modos e prateleiras novos', () => {
    const p = base({ itens: { ...base().itens, vans: ['classica', 'renda'] }, conquistas: ['loja1'] });
    const { trilhas: _t, vidasMaratona: _v, ...velho } = JSON.parse(JSON.stringify(p)) as Progresso;
    for (const t of ['toldos', 'festas'] as const) { delete (velho.itens as Partial<Progresso['itens']>)[t]; delete (velho.usando as Partial<Progresso['usando']>)[t]; }
    for (const m of TRILHAS_ID) delete (velho.partidas as Partial<Progresso['partidas']>)[m];
    for (const e of ['recordeMaratona', 'relampagos', 'docas'] as const) delete (velho.estatisticas as Partial<Progresso['estatisticas']>)[e];
    expect(lerProgresso(velho)).toEqual(p);
  });
  it('cada prateleira tem um item grátis já em uso, e todos podem ser comprados', () => {
    let p = base({ moedas: 1e6 });
    for (const t of TIPOS_ITEM) {
      expect(ITENS.filter((i) => i.tipo === t && i.preco === 0).map((i) => i.id)).toEqual(p.itens[t]);
      expect(itemPorId(t, p.usando[t])).toBeDefined();
    }
    const pagos = ITENS.filter((i) => i.preco > 0);
    for (const i of pagos) p = certo(A.comprarItem(p, i.tipo, i.id));
    expect(p.estatisticas.moedasGastas).toBe(pagos.reduce((s, i) => s + i.preco, 0));
    expect(CONQUISTAS.find((c) => c.id === 'loja30')!.valor(p)).toBe(pagos.length);
    expect(pagos.length).toBeGreaterThanOrEqual(30);
  });
  it('conquistas novas: a de vencer em todos os modos pede mesmo os sete', () => {
    const c = CONQUISTAS.find((x) => x.id === 'modos7')!;
    const e = { ...base().estatisticas, desafios: 1, zen: 1, impossiveis: 1, recordeMaratona: 1, relampagos: 1 };
    expect(c.valor(base({ estatisticas: e }))).toBe(6);
    expect(c.valor(base({ estatisticas: { ...e, docas: 1 } }))).toBe(7);
  });
});
