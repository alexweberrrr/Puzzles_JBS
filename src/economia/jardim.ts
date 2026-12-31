/** O jardim não ocupa espaço no salvamento: cada flor é decidida pelo número da fase. */
import { FASES_POR_BILHETE } from '../config/balanceamento';
import { hash32 } from '../gerador/aleatorio';
import { ehChefe } from '../gerador/perfil';
import { BILHETES_TOTAL } from './acoes';

export interface FlorDoJardim { fase: number; rara: boolean; tipo: number; altura: number; giro: number }
const TIPOS_RAROS = 6;

export function florDaFase(jogador: string, fase: number): FlorDoJardim {
  const r = hash32(`${jogador}:flor:${fase}`);
  const extra = fase % FASES_POR_BILHETE === 0 && fase / FASES_POR_BILHETE > BILHETES_TOTAL.n;
  const rara = ehChefe(fase) || extra;
  return {
    fase, rara,
    // Raras seguem em rodízio, para todas aparecerem.
    tipo: rara ? Math.floor(fase / FASES_POR_BILHETE) % TIPOS_RAROS : r % 8,
    altura: ((r >>> 8) % 100) / 100,
    giro: ((r >>> 16) % 100) / 100 - 0.5,
  };
}
