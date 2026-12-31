/** Pede fases e dicas ao Worker; se ele falhar, faz o mesmo trabalho aqui, com limite menor. */
import { ECONOMIA } from '../config/balanceamento';
import type { Chances } from '../gerador/avaliacao';
import { gerarFase, type FaseGerada, type PedidoFase } from '../gerador/gerar';
import { resolver, seguirSolucao, type RespostaBusca } from '../gerador/solucionador';
import type { Tarefa } from '../gerador/trabalhador';
import type { Estado, Fase } from '../motor/tipos';
import { pausa } from './h';

/** Um gigante num celular lento pode levar mais de 10 s. */
const PRAZO = 45_000;
type SemId<T> = T extends unknown ? Omit<T, 'id'> : never;

export class Oficina {
  private worker: Worker | null = null;
  private falhou = false;
  private serie = 0;
  private esperas = new Map<number, { ok: (x: unknown) => void; erro: (e: Error) => void }>();
  private prontas = new Map<string, Promise<FaseGerada<Chances>>>();

  private pedir<T>(t: SemId<Tarefa>): Promise<T> {
    if (this.falhou || typeof Worker === 'undefined') return Promise.reject(new Error('sem worker'));
    try {
      this.worker ??= this.criar();
    } catch (e) {
      this.falhou = true;
      return Promise.reject(e as Error);
    }
    const id = ++this.serie;
    return new Promise<T>((ok, erro) => {
      const prazo = setTimeout(() => this.derrubar(new Error('worker sem resposta')), PRAZO);
      const fim = <A>(f: (a: A) => void) => (a: A): void => {
        clearTimeout(prazo);
        this.esperas.delete(id);
        f(a);
      };
      this.esperas.set(id, { ok: fim(ok as (x: unknown) => void), erro: fim(erro) });
      this.worker!.postMessage({ ...t, id });
    });
  }

  private criar(): Worker {
    const w = new Worker(new URL('../gerador/trabalhador.ts', import.meta.url), { type: 'module' });
    w.onmessage = (ev: MessageEvent<{ id: number; r?: unknown; erro?: string }>) => {
      const e = this.esperas.get(ev.data.id);
      if (ev.data.erro !== undefined) e?.erro(new Error(ev.data.erro));
      else e?.ok(ev.data.r);
    };
    w.onerror = (ev) => {
      ev.preventDefault();
      this.derrubar(new Error('worker falhou'));
    };
    return w;
  }

  private derrubar(e: Error): void {
    this.falhou = true;
    this.worker?.terminate();
    this.worker = null;
    for (const x of [...this.esperas.values()]) x.erro(e);
  }

  private async gerar(p: PedidoFase): Promise<FaseGerada<Chances>> {
    try {
      return await this.pedir<FaseGerada<Chances>>({ tipo: 'gerar', pedido: p });
    } catch {
      await pausa(30); // deixa o "preparando" aparecer
      return gerarFase({ ...p, limiteMs: 2500 }, () => performance.now());
    }
  }

  /** Começa a gerar em segundo plano; `obter` com a mesma semente reaproveita. */
  adiantar(p: PedidoFase): void {
    if (!this.prontas.has(p.semente)) {
      const g = this.gerar(p);
      g.catch(() => this.prontas.delete(p.semente));
      this.prontas.set(p.semente, g);
    }
  }

  async obter(p: PedidoFase): Promise<FaseGerada<Chances>> {
    this.adiantar(p);
    const g = await this.prontas.get(p.semente)!;
    this.prontas.delete(p.semente);
    // Entre adiantar e usar, a lista de repetidas pode ter mudado.
    return p.evitar?.includes(g.assinatura) ? this.gerar(p) : g;
  }

  async dica(fase: Fase, estado: Estado, solucao: readonly number[]): Promise<RespostaBusca> {
    const j = seguirSolucao(fase, estado, solucao);
    if (j) return { tipo: 'solucao', jogadas: j };
    try {
      return await this.pedir<RespostaBusca>({ tipo: 'resolver', fase, estado, limite: ECONOMIA.buscaDica });
    } catch {
      return resolver(fase, estado, ECONOMIA.buscaDica / 4);
    }
  }
}
