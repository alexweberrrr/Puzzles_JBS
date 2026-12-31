/** As oito cores do jogo. Cada uma tem também sua própria flor, com silhueta distinta. */
export interface Tinta { nome: string; flor: string; base: string; clara: string; escura: string; miolo: string }

export const TINTAS: Tinta[] = [
  { nome: 'vermelha', flor: 'rosa', base: '#cf3a3a', clara: '#ee7468', escura: '#8f1f28', miolo: '#8f1f28' },
  { nome: 'amarela', flor: 'girassol', base: '#f3bd22', clara: '#fbdb6a', escura: '#a87408', miolo: '#6b3f1d' },
  { nome: 'azul', flor: 'miosótis', base: '#3d73cf', clara: '#83acee', escura: '#224a92', miolo: '#f8d551' },
  { nome: 'branca', flor: 'margarida', base: '#fbf7ee', clara: '#ffffff', escura: '#8d8577', miolo: '#eeb02c' },
  { nome: 'roxa', flor: 'lavanda', base: '#7a4bae', clara: '#ad86d8', escura: '#4c2a78', miolo: '#5d8a55' },
  { nome: 'verde', flor: 'trevo', base: '#4b9a4e', clara: '#8cc97f', escura: '#28602f', miolo: '#cfe8a8' },
  { nome: 'rosa', flor: 'tulipa', base: '#f08db6', clara: '#fbc3d9', escura: '#a9466f', miolo: '#6a9a58' },
  { nome: 'laranja', flor: 'lírio', base: '#ee7b1f', clara: '#fbae66', escura: '#9c4308', miolo: '#fff1c9' },
];

export const nomeFlores = (cor: number, n: number): string => {
  const f = TINTAS[cor]!.flor;
  return n === 1 || f.endsWith('s') ? f : `${f}s`;
};
