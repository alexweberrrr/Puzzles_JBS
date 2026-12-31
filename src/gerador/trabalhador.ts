/** Web Worker: gera fases e procura dicas sem travar a tela. */
import { gerarFase, type PedidoFase } from './gerar';
import { resolver } from './solucionador';
import type { Estado, Fase } from '../motor/tipos';

export type Tarefa =
  | { id: number; tipo: 'gerar'; pedido: PedidoFase }
  | { id: number; tipo: 'resolver'; fase: Fase; estado: Estado; limite: number };

self.onmessage = (ev: MessageEvent<Tarefa>) => {
  const t = ev.data;
  try {
    const r = t.tipo === 'gerar' ? gerarFase(t.pedido, () => performance.now()) : resolver(t.fase, t.estado, t.limite);
    self.postMessage({ id: t.id, r });
  } catch (e) {
    self.postMessage({ id: t.id, erro: String(e) });
  }
};
