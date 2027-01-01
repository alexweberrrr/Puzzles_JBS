import { TIPOS_ITEM, type Progresso } from '../dados/progresso';

export interface Conquista {
  id: string;
  nome: string;
  criterio: string;
  premio: number;
  meta: number;
  valor(p: Progresso): number;
}

const c = (id: string, nome: string, criterio: string, premio: number, meta: number, valor: (p: Progresso) => number): Conquista =>
  ({ id, nome, criterio, premio, meta, valor });
/** Cada prateleira começa com um item de graça. */
const compradas = (p: Progresso): number => TIPOS_ITEM.reduce((s, t) => s + p.itens[t].length - 1, 0);
const modosVencidos = (p: Progresso): number => {
  const e = p.estatisticas;
  return [p.fase - 1, e.desafios, e.zen, e.impossiveis, e.recordeMaratona, e.relampagos, e.docas].filter((n) => n > 0).length;
};

export const CONQUISTAS: Conquista[] = [
  c('primeira', 'Portas abertas', 'Vença a primeira fase', 10, 1, (p) => p.fase - 1),
  c('fase10', 'Freguesia fiel', 'Vença 10 fases da Jornada', 20, 10, (p) => p.fase - 1),
  c('fase25', 'Bairro florido', 'Vença 25 fases da Jornada', 30, 25, (p) => p.fase - 1),
  c('fase50', 'Meio cento', 'Vença 50 fases da Jornada', 50, 50, (p) => p.fase - 1),
  c('fase100', 'Cem entregas', 'Vença 100 fases da Jornada', 80, 100, (p) => p.fase - 1),
  c('fase200', 'Cidade inteira', 'Vença 200 fases da Jornada', 120, 200, (p) => p.fase - 1),
  c('chefe1', 'Dia de feira', 'Vença uma fase especial', 20, 1, (p) => p.estatisticas.chefes),
  c('chefe5', 'Mão firme', 'Vença 5 fases especiais', 40, 5, (p) => p.estatisticas.chefes),
  c('chefe15', 'Nada assusta', 'Vença 15 fases especiais', 80, 15, (p) => p.estatisticas.chefes),
  c('sozinha5', 'De cabeça', 'Vença 5 fases sem ajuda', 15, 5, (p) => p.estatisticas.semAjuda),
  c('sozinha25', 'Plano perfeito', 'Vença 25 fases sem ajuda', 40, 25, (p) => p.estatisticas.semAjuda),
  c('sozinha75', 'Mestra do pátio', 'Vença 75 fases sem ajuda', 80, 75, (p) => p.estatisticas.semAjuda),
  c('primeira10', 'Olho bom', 'Vença 10 fases na primeira tentativa', 25, 10, (p) => p.estatisticas.dePrimeira),
  c('primeira40', 'Certeira', 'Vença 40 fases na primeira tentativa', 60, 40, (p) => p.estatisticas.dePrimeira),
  c('ultima', 'Virada', 'Vença uma fase na última tentativa', 20, 1, (p) => p.estatisticas.naUltima),
  c('seq5', 'No ritmo', 'Vença 5 fases em sequência', 20, 5, (p) => p.estatisticas.melhorSequencia),
  c('seq20', 'Sem parar', 'Vença 20 fases em sequência', 50, 20, (p) => p.estatisticas.melhorSequencia),
  c('dia1', 'Encomenda do dia', 'Vença um desafio do dia', 15, 1, (p) => p.estatisticas.desafios),
  c('dia7', 'Agenda cheia', 'Vença 7 desafios do dia', 40, 7, (p) => p.estatisticas.desafios),
  c('dia30', 'Todo santo dia', 'Vença 30 desafios do dia', 100, 30, (p) => p.estatisticas.desafios),
  c('flores1000', 'Mil flores', 'Entregue 1.000 flores', 25, 1000, (p) => p.estatisticas.flores),
  c('flores10000', 'Dez mil flores', 'Entregue 10.000 flores', 90, 10000, (p) => p.estatisticas.flores),
  c('bilhete1', 'Tem carta', 'Abra o primeiro bilhete', 10, 1, (p) => p.bilhetesAbertos),
  c('loja1', 'Cara nova', 'Compre um item na loja', 10, 1, compradas),
  c('loja8', 'Coleção', 'Compre 8 itens na loja', 60, 8, compradas),
  c('fase300', 'Endereço certo', 'Vença 300 fases da Jornada', 150, 300, (p) => p.fase - 1),
  c('fase500', 'Lenda do bairro', 'Vença 500 fases da Jornada', 250, 500, (p) => p.fase - 1),
  c('chefe30', 'Nervos de aço', 'Vença 30 fases especiais', 120, 30, (p) => p.estatisticas.chefes),
  c('sozinha150', 'Sem muletas', 'Vença 150 fases sem ajuda', 120, 150, (p) => p.estatisticas.semAjuda),
  c('seq40', 'Embalo', 'Vença 40 fases em sequência', 100, 40, (p) => p.estatisticas.melhorSequencia),
  c('dia100', 'Cem manhãs', 'Vença 100 desafios do dia', 250, 100, (p) => p.estatisticas.desafios),
  c('flores50000', 'Rio de flores', 'Entregue 50.000 flores', 200, 50000, (p) => p.estatisticas.flores),
  c('vans1000', 'Frota na rua', 'Despache 1.000 vans', 40, 1000, (p) => p.estatisticas.vans),
  c('vans5000', 'Trânsito em flor', 'Despache 5.000 vans', 120, 5000, (p) => p.estatisticas.vans),
  c('imp1', 'Era possível', 'Vença 1 nível do Impossível', 50, 1, (p) => p.estatisticas.impossiveis),
  c('imp5', 'Teimosia boa', 'Vença 5 níveis do Impossível', 120, 5, (p) => p.estatisticas.impossiveis),
  c('imp15', 'Quem disse que não dá?', 'Vença 15 níveis do Impossível', 300, 15, (p) => p.estatisticas.impossiveis),
  c('mar5', 'Fôlego', 'Vença 5 pátios numa corrida da Maratona', 30, 5, (p) => p.estatisticas.recordeMaratona),
  c('mar12', 'Passo firme', 'Vença 12 pátios numa corrida da Maratona', 80, 12, (p) => p.estatisticas.recordeMaratona),
  c('mar25', 'Linha de chegada', 'Vença 25 pátios numa corrida da Maratona', 200, 25, (p) => p.estatisticas.recordeMaratona),
  c('rel1', 'Num piscar', 'Vença 1 pátio do Relâmpago', 15, 1, (p) => p.estatisticas.relampagos),
  c('rel10', 'Dedos ligeiros', 'Vença 10 pátios do Relâmpago', 50, 10, (p) => p.estatisticas.relampagos),
  c('rel30', 'Entrega expressa', 'Vença 30 pátios do Relâmpago', 120, 30, (p) => p.estatisticas.relampagos),
  c('doca1', 'Cabe mais uma', 'Vença 1 pátio da Doca pequena', 15, 1, (p) => p.estatisticas.docas),
  c('doca10', 'Espaço bem usado', 'Vença 10 pátios da Doca pequena', 60, 10, (p) => p.estatisticas.docas),
  c('doca30', 'Três vagas bastam', 'Vença 30 pátios da Doca pequena', 150, 30, (p) => p.estatisticas.docas),
  c('zen10', 'Sem pressa', 'Termine 10 pátios zen', 20, 10, (p) => p.estatisticas.zen),
  c('modos7', 'De tudo um pouco', 'Vença em todos os 7 modos', 100, 7, modosVencidos),
  c('loja16', 'Vitrine cheia', 'Compre 16 itens na loja', 100, 16, compradas),
  c('loja30', 'Cliente da casa', 'Compre 30 itens na loja', 200, 30, compradas),
];
