import type { Server } from 'node:http';
export const BASE: string;
export function servir(porta: number, pasta?: string): Promise<Server>;
