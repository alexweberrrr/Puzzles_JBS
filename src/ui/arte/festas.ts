/** O que cai na tela de vitória. `petalas` é feita só com CSS, direto na vitória. */
const CORES = ['#f08db6', '#ee7468', '#fbdb6a', '#83acee', '#ad86d8', '#fbae66'];
const FOLHAS = ['#8cc97f', '#4b9a4e', '#d9a441', '#c96f3b', '#b6c35a', '#8b5a3a'];

const FORMAS: Record<string, (i: number) => string> = {
  petalas: (i) => `<path d="M12,2C20,6 20,16 12,22C4,16 4,6 12,2z" fill="${CORES[i % 6]}"/>`,
  confete: (i) => [
    `<rect x="7" y="3" width="10" height="18" rx="2" fill="${CORES[i % 6]}"/>`,
    `<circle cx="12" cy="12" r="6.5" fill="${CORES[i % 6]}"/>`,
    `<path d="M5,4c9,2 -3,7 6,9s0,6 7,8" fill="none" stroke="${CORES[i % 6]}" stroke-width="3.4" stroke-linecap="round"/>`,
  ][i % 3]!,
  folhas: (i) => `<path d="M12,1.500C20,6 20,15 12,20C4,15 4,6 12,1.500z" fill="${FOLHAS[i % 6]}"/><path d="M12,5v18M12,10l3.5,-2M12,14l-3.5,-2" stroke="#3a2a1a" stroke-opacity=".45" stroke-width="1.3" stroke-linecap="round"/>`,
  coracoes: (i) => `<path d="M12,21C3,14.5 1.5,10 3.5,6.500C5.7,3 10.3,3.6 12,7.500C13.7,3.6 18.3,3 20.5,6.500C22.5,10 21,14.5 12,21z" fill="${['#e2598b', '#cf3a3a', '#f9b7cf', '#f08db6'][i % 4]}"/><path d="M6.5,8c.8,-1.5 2,-1.7 3,-1.2" stroke="#fff" stroke-opacity=".7" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,
  borboletas: (i) => `<g fill="${CORES[i % 6]}" stroke="#4a2c3a" stroke-opacity=".55" stroke-width=".9"><path d="M12,11C9,2 1,2 2,8C2.6,12 8,13 12,12z"/><path d="M12,11C15,2 23,2 22,8C21.4,12 16,13 12,12z"/><path d="M12,12C7,13 4,16 6,19.500C8.5,22 11.5,18 12,13z"/><path d="M12,12C17,13 20,16 18,19.500C15.5,22 12.5,18 12,13z"/></g><path d="M12,8v10M12,8l-2.5,-4M12,8l2.5,-4" stroke="#4a2c3a" stroke-width="1.5" stroke-linecap="round" fill="none"/>`,
};

export const desenhoFesta = (festa: string, i: number): string =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${(FORMAS[festa] ?? FORMAS.petalas!)(i)}</svg>`;
