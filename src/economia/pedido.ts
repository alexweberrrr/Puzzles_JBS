/** O que pedir ao gerador para a próxima partida de cada modo. */
import { TRILHAS } from '../config/balanceamento';
import type { Modo, Progresso } from '../dados/progresso';
import { NUMERO_DESAFIO, sementeDesafio, sementeImpossivel, sementeJornada, sementeTrilha, sementeZen, type PedidoFase } from '../gerador/gerar';

/** `numero` é o que aparece para ela; `pedido.numero` define a dificuldade. */
export function proximaPartida(p: Progresso, modo: Modo, data: string | null = null): { numero: number; pedido: PedidoFase } {
  // A escolha de dificuldade vale para a Jornada, a Maratona e o zen; os outros têm medida própria.
  const dificuldade = p.config.dificuldade;
  const evitar = p.assinaturas;
  switch (modo) {
    case 'jornada':
      return { numero: p.fase, pedido: { semente: sementeJornada(p.jogador, p.fase, p.variante, dificuldade), numero: p.fase, dificuldade, evitar } };
    case 'zen': {
      // Sempre o ritmo de respiro da faixa em que ela está.
      const n = Math.max(5, Math.floor(Math.max(4, p.fase - 1) / 10) * 10 + 5);
      return { numero: n, pedido: { semente: sementeZen(p.jogador, p.zenIndice, dificuldade), numero: n, dificuldade, evitar } };
    }
    case 'desafio':
      return { numero: NUMERO_DESAFIO, pedido: { semente: sementeDesafio(data!), numero: NUMERO_DESAFIO, gigante: 'desafio', evitar: [] } };
    case 'impossivel':
      return { numero: p.nivelImpossivel, pedido: { semente: sementeImpossivel(p.jogador, p.nivelImpossivel, p.varianteImpossivel), numero: p.nivelImpossivel, gigante: 'impossivel', evitar } };
    default: {
      const { nivel, variante } = p.trilhas[modo];
      const t = TRILHAS[modo];
      const n = t.comeco + t.passo * (nivel - 1);
      const semente = (d?: typeof dificuldade): string => sementeTrilha(modo, p.jogador, nivel, variante, d);
      if (modo === 'maratona') return { numero: nivel, pedido: { semente: semente(dificuldade), numero: n, dificuldade, evitar } };
      if (modo === 'doca') return { numero: nivel, pedido: { semente: semente(), numero: n, vagas: TRILHAS.doca.vagas, evitar } };
      // Contra o relógio, o pátio é folgado e nunca é uma fase especial.
      return { numero: nivel, pedido: { semente: semente(), numero: n % 10 === 0 ? n + 1 : n, dificuldade: 'tranquila', evitar } };
    }
  }
}
