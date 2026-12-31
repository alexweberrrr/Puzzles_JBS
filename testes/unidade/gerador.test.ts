import { describe, expect, it } from 'vitest';
import { estadoInicial, jogadasValidas, jogar, validarFase } from '../../src/motor/motor';
import type { Estado } from '../../src/motor/tipos';
import { criarAcaso } from '../../src/gerador/aleatorio';
import { VIVO, aplicar, chave, criarGrafo, criarModelo, movimentos, noInicial, situacao, DERROTA, VITORIA } from '../../src/gerador/grafo';
import { aindaVence } from '../../src/gerador/avaliacao';
import { chanceDeVitoria, chanceDoGuloso, escolhasGuloso } from '../../src/gerador/robos';
import type { Dificuldade } from '../../src/config/balanceamento';
import { gerarFase, sementeJornada } from '../../src/gerador/gerar';
import { perfilDaFase, ritmoDaFase } from '../../src/gerador/perfil';
import { noDoEstado, resolver, venceNoMotor } from '../../src/gerador/solucionador';
import { gerada } from './util';

const AMOSTRA = [1, 2, 3, 4, 7, 10, 12, 18, 22, 25, 30, 35, 41, 50, 64, 70, 83, 101, 120, 150];

describe('gerador', () => {
  it.each(AMOSTRA)('fase %i: válida, vencível no motor real e igual para a mesma semente', (n) => {
    const g = gerada(n);
    expect(validarFase(g.fase)).toBeNull();
    expect(venceNoMotor(g.fase, g.solucao)).toBe(true);
    expect(gerarFase({ semente: g.fase.semente, numero: n }).fase).toEqual(g.fase);
  });
  it('sementes diferentes dão fases diferentes', () => {
    expect(new Set(AMOSTRA.map((n) => gerada(n).assinatura)).size).toBe(AMOSTRA.length);
    expect(gerarFase({ semente: 'x', numero: 5 }).assinatura).not.toBe(gerarFase({ semente: 'y', numero: 5 }).assinatura);
  });
  it('gera outra se a assinatura já foi jogada', () => {
    const g = gerada(7);
    const h = gerarFase({ semente: g.fase.semente, numero: 7, evitar: [g.assinatura] });
    expect(h.assinatura).not.toBe(g.assinatura);
    expect(venceNoMotor(h.fase, h.solucao)).toBe(true);
  });
  it('com o tempo estourado entrega uma fase com solução', () => {
    let t = 0;
    const g = gerarFase({ semente: 'lento', numero: 90, limiteMs: 1 }, () => (t += 1000));
    expect(venceNoMotor(g.fase, g.solucao)).toBe(true);
  });
  it('novidades estreiam sozinhas nas fases 12, 22 e 35 e nunca passam de duas', () => {
    for (let s = 0; s < 40; s++) {
      const m = (n: number) => perfilDaFase(n, criarAcaso(`${s}:${n}`)).mecanicas;
      for (let n = 1; n < 12; n++) expect(m(n)).toEqual([]);
      expect(m(12)).toEqual(['oculta']);
      expect(m(22)).toEqual(['trancada']);
      expect(m(35)).toEqual(['neblina']);
      for (let n = 13; n < 35; n++) expect(m(n).length).toBeLessThanOrEqual(1);
      for (let n = 36; n < 200; n++) expect(m(n).length).toBeLessThanOrEqual(2);
    }
  });
  it('dificuldades: normal não muda, tutorial é comum e os níveis ficam em ordem', () => {
    expect(sementeJornada('a', 14, 0, 'normal')).toBe('j:a:14:0');
    expect(sementeJornada('a', 3, 0, 'dificil')).toBe(sementeJornada('a', 3, 0));
    const media = (d: Dificuldade, k: 'guloso' | 'cuidadoso'): number => {
      const ns = [5, 8, 10, 14, 20, 26, 37, 50, 66, 104];
      return ns.reduce((s, n) => {
        const g = gerarFase({ semente: sementeJornada('nivel', n, 0, d), numero: n, dificuldade: d });
        expect(venceNoMotor(g.fase, g.solucao)).toBe(true);
        return s + g.metricas[k] / ns.length;
      }, 0);
    };
    for (const k of ['guloso', 'cuidadoso'] as const) {
      const [t, n, f] = [media('tranquila', k), media('normal', k), media('dificil', k)];
      expect(t).toBeGreaterThan(n + 0.08);
      expect(n).toBeGreaterThan(f + 0.08);
    }
  });
  it('chefe a cada 10 fases', () => {
    expect([10, 20, 100, 230].every((n) => ritmoDaFase(n) === 'chefe')).toBe(true);
    expect([1, 9, 11, 25].some((n) => ritmoDaFase(n) === 'chefe')).toBe(false);
  });
});

describe('modelo compacto × motor real', () => {
  it.each([5, 14, 24, 36, 66, 110])('concordam em partidas aleatórias da fase %i', (n) => {
    const { fase } = gerada(n);
    const m = criarModelo(fase);
    const a = criarAcaso(`conf${n}`);
    for (let p = 0; p < 60; p++) {
      let e: Estado = estadoInicial(fase);
      let no = noInicial();
      while (e.resultado === 'jogando') {
        const livres = jogadasValidas(fase, e);
        expect(movimentos(m, no)).toEqual(livres);
        const v = a.escolher(livres);
        const r = jogar(fase, e, v);
        if (!r.ok) throw new Error('recusada');
        e = r.estado;
        no = aplicar(m, no, v);
        expect(noDoEstado(e)).toEqual(no);
        expect(situacao(m, no)).toBe({ jogando: VIVO, vitoria: VITORIA, derrota: DERROTA }[e.resultado]);
      }
    }
  });
  it('a chance do guloso é a mesma com e sem o mapa completo', () => {
    for (const n of [5, 14, 36, 66]) {
      const m = criarModelo(gerada(n).fase);
      expect(chanceDoGuloso(m)).toBeCloseTo(chanceDeVitoria(criarGrafo(m, 1e6)!, escolhasGuloso), 10);
    }
  });
});

describe('solucionador', () => {
  it('concorda com o mapa completo em situações perdidas e vencíveis', () => {
    for (const n of [6, 16, 26, 38]) {
      const { fase } = gerada(n);
      const m = criarModelo(fase);
      const g = criarGrafo(m, 1e6)!;
      const vence = aindaVence(g);
      const indice = new Map(g.nos.map((x, i) => [chave(m, x), i] as const).filter(([, i]) => i !== 1));
      const a = criarAcaso(`sol${n}`);
      for (let p = 0; p < 40; p++) {
        let e = estadoInicial(fase);
        while (e.resultado === 'jogando') {
          const b = resolver(fase, e);
          expect(b.tipo).toBe(vence[indice.get(chave(m, noDoEstado(e)))!] ? 'solucao' : 'sem-solucao');
          const r = jogar(fase, e, a.escolher(jogadasValidas(fase, e)));
          if (r.ok) e = r.estado;
        }
      }
    }
  });
  it('avisa quando a busca não conclui', () => {
    const { fase } = gerada(66);
    expect(resolver(fase, estadoInicial(fase), 3).tipo).toBe('inconclusiva');
  });
});
