import type { TipoItem } from '../dados/progresso';

export interface Item { id: string; tipo: TipoItem; nome: string; preco: number }

/** Só aparência. Os de preço 0 já vêm no jogo. */
export const ITENS: Item[] = [
  { id: 'classica', tipo: 'vans', nome: 'Clássica', preco: 0 },
  { id: 'faixa', tipo: 'vans', nome: 'Faixa creme', preco: 120 },
  { id: 'bolinhas', tipo: 'vans', nome: 'Bolinhas', preco: 180 },
  { id: 'listras', tipo: 'vans', nome: 'Toldo listrado', preco: 240 },
  { id: 'ramos', tipo: 'vans', nome: 'Ramos', preco: 320 },
  { id: 'madeira', tipo: 'vans', nome: 'Frisos de madeira', preco: 420 },
  { id: 'renda', tipo: 'vans', nome: 'Renda', preco: 550 },
  { id: 'pedra', tipo: 'patios', nome: 'Pedra clara', preco: 0 },
  { id: 'grama', tipo: 'patios', nome: 'Gramado', preco: 150 },
  { id: 'terracota', tipo: 'patios', nome: 'Terracota', preco: 220 },
  { id: 'deque', tipo: 'patios', nome: 'Deque', preco: 300 },
  { id: 'ladrilho', tipo: 'patios', nome: 'Ladrilho', preco: 400 },
  { id: 'noite', tipo: 'patios', nome: 'Noite de festa', preco: 520 },
  { id: 'natural', tipo: 'flores', nome: 'Natural', preco: 0 },
  { id: 'papel', tipo: 'flores', nome: 'Papel recortado', preco: 160 },
  { id: 'aquarela', tipo: 'flores', nome: 'Aquarela', preco: 260 },
  { id: 'bordado', tipo: 'flores', nome: 'Bordado', preco: 360 },
  { id: 'vitral', tipo: 'flores', nome: 'Vitral', preco: 480 },
];

export const itemPorId = (tipo: TipoItem, id: string): Item | undefined => ITENS.find((i) => i.tipo === tipo && i.id === id);
