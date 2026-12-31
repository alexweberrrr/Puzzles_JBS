import { describe, expect, it } from 'vitest';
import { ECONOMIA } from '../../src/config/balanceamento';
import { abrir, embalar } from '../../src/dados/envelope';
import { exportar, importar } from '../../src/dados/codigo';
import { lerProgresso, progressoNovo, type Modo, type Progresso } from '../../src/dados/progresso';
import * as A from '../../src/economia/acoes';
import { criarAcaso } from '../../src/gerador/aleatorio';
import { gerarFase, sementeDesafio, sementeImpossivel, type FaseGerada } from '../../src/gerador/gerar';
import { perfilGigante } from '../../src/gerador/gigantes';
import { buscarEmFeixe, criarModeloGrande, cuidadoso, guloso, jogarLance, lanceInicial, movimentosDe, partida, perdeu, venceu } from '../../src/gerador/grande';
import { resolver, seguirSolucao, venceNoMotor, voltasAteSaida } from '../../src/gerador/solucionador';
import type { Chances } from '../../src/gerador/avaliacao';
import { estadoInicial, jogadasValidas, jogar, validarFase } from '../../src/motor/motor';
import type { Estado } from '../../src/motor/tipos';
import { gerada, jogarLista } from './util';

const nivel = (n: number, jogador = 'ana'): FaseGerada<Chances> => gerarFase({ semente: sementeImpossivel(jogador, n, 0), numero: n, gigante: 'impossivel' });
const N1 = nivel(1);
const DIA = gerarFase({ semente: sementeDesafio('2027-02-03'), numero: 1, gigante: 'desafio' });
const certo = (r: A.Resposta): Progresso => { if (!r.ok) throw new Error(r.falha); return r.p; };
const comecar = (modo: Modo, g: FaseGerada<Chances>, data: string | null = null): Progresso => A.comecarPartida({ ...progressoNovo('ana'), fase: 6 }, modo, g, 1, data);

describe('pátios gigantes', () => {
  it('desafio do dia vai de 25x25 a 35x35, só pela data', () => {
    const lados = Array.from({ length: 400 }, (_, i) => perfilGigante('desafio', 1, criarAcaso(sementeDesafio(`dia${i}`))).cols);
    expect(Math.min(...lados)).toBe(25);
    expect(Math.max(...lados)).toBe(35);
    expect(gerarFase({ semente: sementeDesafio('2027-02-03'), numero: 1, gigante: 'desafio' }).fase).toEqual(DIA.fase);
  });
  it('Impossível começa em 15x15 e nunca diminui nem passa de 35', () => {
    let antes = 15;
    for (let n = 1; n <= 80; n++) {
      const p = perfilGigante('impossivel', n, criarAcaso(`x${n}`));
      expect(p.cols).toBeGreaterThanOrEqual(antes);
      expect(p.cols).toBeLessThanOrEqual(35);
      expect(p.lins).toBe(p.cols);
      antes = p.cols;
    }
    expect(antes).toBe(35);
    expect(N1.fase.cols).toBe(15);
  });
  it('todos têm solução reproduzida no motor real, também com novidades', () => {
    const l = [N1, DIA, ...[3, 5, 8, 14, 22].map((n) => nivel(n))];
    for (const g of l) {
      expect(validarFase(g.fase)).toBeNull();
      expect(venceNoMotor(g.fase, g.solucao)).toBe(true);
    }
    expect(l[2]!.fase.vans.some((v) => v.oculta)).toBe(true);
    expect(l[3]!.fase.vans.some((v) => v.tranca)).toBe(true);
    expect(l[4]!.fase.visiveis).toBeGreaterThan(0);
    expect(new Set(l.map((g) => g.assinatura)).size).toBe(l.length);
  });
  it('o simulador dos robôs segue as regras do motor, passo a passo', () => {
    const a = criarAcaso('confere');
    let passos = 0;
    for (const f of [N1.fase, DIA.fase, nivel(5).fase, gerada(25).fase, gerada(64).fase]) {
      const m = criarModeloGrande(f);
      for (let r = 0; r < 12; r++) {
        let e = estadoInicial(f);
        let l = lanceInicial(m);
        while (e.resultado === 'jogando') {
          const mov = jogadasValidas(f, e);
          expect(movimentosDe(m, l).sort((x, y) => x - y)).toEqual(mov);
          const v = a.escolher(mov);
          const x = jogar(f, e, v);
          if (!x.ok) throw new Error('recusada');
          e = x.estado;
          l = jogarLance(m, l, v);
          expect([l.pos, l.partidas, l.ids.length]).toEqual([e.pos, e.partidas, e.vagas.filter(Boolean).length]);
          passos++;
        }
        expect([venceu(m, l), perdeu(m, l)]).toEqual([e.resultado === 'vitoria', e.resultado === 'derrota']);
      }
    }
    expect(passos).toBeGreaterThan(200);
  });
  it('Impossível: robôs que planejam quase nunca vencem, e a partida completa tem solução', () => {
    const a = criarAcaso('novos sorteios');
    let vitorias = 0;
    const l = [N1, ...[2, 4, 7, 13].map((n) => nivel(n, 'bia'))];
    for (const g of l) {
      expect(venceNoMotor(g.fase, g.solucao)).toBe(true);
      expect(g.fase.vagas).toBeLessThanOrEqual(4);
      const m = criarModeloGrande(g.fase);
      expect(buscarEmFeixe(m, lanceInicial(m), 20)).toBeNull();
      for (let i = 0; i < 30; i++) {
        expect(partida(m, guloso, a)).toBeLessThan(m.n);
        if (partida(m, cuidadoso, a) === m.n) vitorias++;
      }
    }
    expect(vitorias / (30 * l.length)).toBeLessThan(0.1);
  });
  it('fora do caminho, diz quantas jogadas voltar para vencer com certeza', () => {
    const f = N1.fase;
    let e = estadoInicial(f);
    const historico: Estado[] = [];
    const anda = (v: number): void => { const r = jogar(f, e, v); if (!r.ok) throw new Error('recusada'); historico.push(e); e = r.estado; };
    for (const v of N1.solucao.slice(0, 5)) anda(v);
    while (e.resultado === 'jogando') anda(jogadasValidas(f, e).at(-1)!);
    expect(seguirSolucao(f, e, N1.solucao)).toBeNull();
    const n = voltasAteSaida(f, historico, N1.solucao)!;
    expect(n).toBeGreaterThan(0);
    const volta = historico[historico.length - n]!;
    let x = volta;
    for (const v of seguirSolucao(f, volta, N1.solucao)!) { const r = jogar(f, x, v); if (!r.ok) throw new Error('recusada'); x = r.estado; }
    expect(x.resultado).toBe('vitoria');
  });
  it('a dica acha uma saída que vence, no começo e no meio, e reconhece um beco', () => {
    for (const g of [N1, DIA]) {
      let e = estadoInicial(g.fase);
      for (const corte of [0, 20]) {
        for (const v of g.solucao.slice(e.jogadas, corte)) { const r = jogar(g.fase, e, v); if (r.ok) e = r.estado; }
        const d = resolver(g.fase, e, ECONOMIA.buscaDica);
        // A busca cega pode não achar, mas nunca pode mentir. O caminho provado sempre existe.
        expect(d.tipo).not.toBe('sem-solucao');
        if (d.tipo === 'solucao') {
          let f = e;
          for (const v of d.jogadas) { const r = jogar(g.fase, f, v); if (!r.ok) throw new Error('recusada'); f = r.estado; }
          expect(f.resultado).toBe('vitoria');
        }
        const guia = seguirSolucao(g.fase, e, g.solucao);
        if (!guia) throw new Error('perdeu o caminho');
        let f = e;
        for (const v of guia) { const r = jogar(g.fase, f, v); if (!r.ok) throw new Error('recusada'); f = r.estado; }
        expect(f.resultado).toBe('vitoria');
      }
    }
    // Última vaga livre e só cores que não servem à flor da frente: qualquer saída perde.
    const f = N1.fase;
    const frente = f.fila[0]!;
    let e = estadoInicial(f);
    while (e.vagas.filter((v) => !v).length > 1) {
      const v = jogadasValidas(f, e).find((x) => f.vans[x]!.cor !== frente)!;
      const r = jogar(f, e, v);
      if (!r.ok) throw new Error('recusada');
      e = r.estado;
    }
    const semCor = { ...f, fila: f.fila, vans: f.vans.map((v) => (v.cor === frente && !e.fora[v.id] ? { ...v, tranca: 999 } : v)) };
    expect(resolver(semCor, e, ECONOMIA.buscaDica).tipo).toBe('sem-solucao');
  });
});

describe('modo Impossível: regras e salvamento', () => {
  it('vencer paga, sobe o nível e não mexe na Jornada', () => {
    const p = comecar('impossivel', N1);
    const q = jogarLista(p, 'impossivel', N1.solucao);
    const total = ECONOMIA.ganho.impossivel + ECONOMIA.ganho.semAjuda;
    expect(q.partidas.impossivel).toMatchObject({ situacao: 'vitoria', premio: { total } });
    expect(q).toMatchObject({ moedas: p.moedas + total, nivelImpossivel: 2, fase: 6, sequencia: 0 });
    expect(A.tocar(q, 'impossivel', 0).ok).toBe(false);
  });
  it('desfazer custa menos só no desafio do dia', () => {
    expect([A.custo('impossivel', 'desfazer'), A.custo('desafio', 'desfazer'), A.custo('jornada', 'desfazer'), A.custo('zen', 'desfazer')]).toEqual([25, 10, 25, 0]);
    const p = jogarLista(comecar('impossivel', N1), 'impossivel', N1.solucao.slice(0, 3));
    const q = certo(A.desfazer(p, 'impossivel'));
    expect(q.moedas).toBe(p.moedas - 25);
    expect(q.partidas.impossivel!.historico).toHaveLength(2);
  });
  it('sem tentativas, troca de pátio no mesmo nível sem perder a sequência da Jornada', () => {
    let p: Progresso = { ...comecar('impossivel', N1), sequencia: 4 };
    expect(A.trocarFase(p, 'impossivel').ok).toBe(false);
    for (let i = 0; i < 3; i++) p = certo(A.reiniciar(jogarLista(p, 'impossivel', N1.solucao.slice(0, 1)), 'impossivel'));
    expect(p.partidas.impossivel!.situacao).toBe('semTentativas');
    expect(certo(A.trocarFase(p, 'impossivel'))).toMatchObject({ sequencia: 4, nivelImpossivel: 1, varianteImpossivel: 1, variante: 0, partidas: { impossivel: null } });
  });
  it('pátio de versão antiga sem jogada dá lugar ao novo; com jogada, fica', () => {
    const p = comecar('impossivel', { ...N1, fase: { ...N1.fase, versao: 2 } });
    expect(A.renovarImpossivel(p).partidas.impossivel).toBeNull();
    const q = jogarLista(p, 'impossivel', N1.solucao.slice(0, 1));
    expect(A.renovarImpossivel(q)).toBe(q);
    const novo = comecar('impossivel', N1);
    expect(A.renovarImpossivel(novo)).toBe(novo);
    // Partida gravada antes de a solução ser guardada continua abrindo.
    const velha = JSON.parse(JSON.stringify(q)) as Progresso;
    delete (velha.partidas.impossivel as Partial<NonNullable<Progresso['partidas']['impossivel']>>).solucao;
    expect(lerProgresso(velha)!.partidas.impossivel).toEqual({ ...q.partidas.impossivel, solucao: [] });
  });
  it('abre depois do tutorial', () => {
    expect([3, 4].map((fase) => A.impossivelLiberado({ ...progressoNovo('a'), fase }))).toEqual([false, true]);
  });
  it('partida gigante quase no fim vai e volta do disco e do código, e cabe com folga', async () => {
    const p = jogarLista(comecar('desafio', DIA, '2027-02-03'), 'desafio', DIA.solucao.slice(0, -2));
    const e = embalar(p, 7);
    expect(abrir(JSON.parse(JSON.stringify(e)))!.p).toEqual(p);
    expect(e.dados.length).toBeLessThan(120_000);
    expect(await importar(await exportar(p))).toEqual({ ok: true, p });
    // Continua jogável depois de lida.
    expect(jogarLista(abrir(e)!.p, 'desafio', DIA.solucao.slice(-2)).ultimoDesafio).toBe('2027-02-03');
  });
  it('lê o progresso gravado antes do modo existir, no formato antigo', () => {
    const g = gerada(14);
    const p = jogarLista(A.comecarPartida({ ...progressoNovo('ana'), fase: 14 }, 'jornada', g, 14), 'jornada', g.solucao.slice(0, 3));
    const { nivelImpossivel: _n, varianteImpossivel: _v, ...velho } = JSON.parse(JSON.stringify(p)) as Progresso;
    delete (velho.partidas as Partial<Progresso['partidas']>).impossivel;
    expect(Array.isArray(velho.partidas.jornada!.historico[0]!.fora)).toBe(true);
    expect(lerProgresso(velho)).toEqual(p);
  });
  it('recusa pátio absurdo vindo de um código adulterado', () => {
    const p = comecar('impossivel', N1);
    const x = p.partidas.impossivel!;
    const q = lerProgresso({ ...p, partidas: { ...p.partidas, impossivel: { ...x, fase: { ...x.fase, cols: 5000 } } } })!;
    expect(q.partidas.impossivel).toBeNull();
  });
});
