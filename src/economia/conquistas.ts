import type { Progresso } from '../dados/progresso';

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
const compradas = (p: Progresso): number => p.itens.vans.length + p.itens.patios.length + p.itens.flores.length - 3;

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
];
