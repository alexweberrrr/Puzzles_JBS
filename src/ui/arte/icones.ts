/** Ícones de traço próprio, 24×24, na cor do texto. */
const i = (c: string): string => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c}</svg>`;
export const ICONES = {
  voltar: i('<path d="M14.5 5L7.5 12l7 7"/>'),
  fechar: i('<path d="M6 6l12 12M18 6L6 18"/>'),
  desfazer: i('<path d="M4 9h10a5.5 5.5 0 0 1 0 11H9"/><path d="M8 4.5L3.5 9 8 13.5"/>'),
  dica: i('<path d="M9 18h6M10 21h4"/><path d="M12 3a6.5 6.5 0 0 0-4 11.6c.7.6 1 1.4 1 2.4h6c0-1 .3-1.8 1-2.4A6.5 6.5 0 0 0 12 3z"/>'),
  vaga: i('<path d="M4 20V9l8-5 8 5v11"/><path d="M12 11v7M8.5 14.5h7"/>'),
  recomecar: i('<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4"/><path d="M19.5 3.5v4h-4"/>'),
  jardim: i('<path d="M12 21v-9"/><path d="M12 15c-4 0-6-2-6-5 4 0 6 2 6 5zM12 13c4 0 6-2 6-5-4 0-6 2-6 5z"/><path d="M5 21h14"/><circle cx="12" cy="5" r="2.2"/>'),
  carta: i('<rect x="3" y="5.5" width="18" height="13.5" rx="2"/><path d="M3.5 7l8.5 6.5L20.5 7"/>'),
  loja: i('<path d="M4 10v9.5h16V10"/><path d="M3 10l2-5.5h14L21 10a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/>'),
  trofeu: i('<path d="M8 4h8v6a4 4 0 0 1-8 0z"/><path d="M8 5.5H4.5c0 3.5 1.5 5 3.7 5M16 5.5h3.5c0 3.5-1.5 5-3.7 5M12 14v3.5M8.5 20.5h7M10 17.5h4v3h-4z"/>'),
  grafico: i('<path d="M5 20v-7M12 20V5M19 20v-10"/>'),
  ajustes: i('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  sol: i('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>'),
  montanha: i('<path d="M3 19.5L9.5 7l4 7 2-3.5 5.5 9z"/><path d="M9.5 7V3l3.5 1.4-3.5 1.4"/>'),
  lupaMais: i('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5M7.5 10.5h6M10.5 7.5v6"/>'),
  lupaMenos: i('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5M7.5 10.5h6"/>'),
  folha: i('<path d="M5 19C4 10 10 4.5 20 4c0 10-5.5 16-14 15z"/><path d="M5 19c3-5 6-8 10-10"/>'),
  presente: i('<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M3 7h18v3.5H3zM12 7v13M12 7C9 7 7 5.5 7.5 4S11 3.5 12 7c1-3.5 4-4.5 4.5-3S15 7 12 7z"/>'),
  cadeado: i('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  certo: i('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  ajuda: i('<path d="M9 9a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1-1.2 2.3M12 17.5v.1"/><circle cx="12" cy="12" r="9"/>'),
  moeda: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.8" r="9.2" fill="#9a6410"/><circle cx="12" cy="11.5" r="9.2" fill="#f0b93a" stroke="#9a6410" stroke-width="1.2"/><path d="M12 6.3c1.9 1.3 1.9 3.3 0 4.6-1.9-1.3-1.9-3.3 0-4.6zM12 16.7c-1.9-1.3-1.9-3.3 0-4.6 1.9 1.3 1.9 3.3 0 4.6zM6.8 11.5c1.3-1.9 3.3-1.9 4.6 0-1.3 1.9-3.3 1.9-4.6 0zM17.2 11.5c-1.3 1.9-3.3 1.9-4.6 0 1.3-1.9 3.3-1.9 4.6 0z" fill="#fff0bd" stroke="#9a6410" stroke-width=".8"/></svg>',
  broto: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5V12" stroke="#3c6a41" stroke-width="2.4" stroke-linecap="round"/><path d="M12 18c-4 0-6-1.8-6-4.5 3.8 0 6 1.7 6 4.5zM12 18c4 0 6-1.8 6-4.5-3.8 0-6 1.7-6 4.5z" fill="#5d8a55"/><path class="botao-flor" d="M12 13C7 12.5 6.5 7 8 2.5c1.8.5 3 1.6 4 3.2 1-1.6 2.2-2.7 4-3.2 1.5 4.5 1 10-4 10.5z" fill="#e2657a" stroke="#93304a" stroke-width="1.2"/></svg>',
};
export type Icone = keyof typeof ICONES;
