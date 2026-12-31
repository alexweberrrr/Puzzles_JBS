/** Service worker: tudo em cache. Uma versão nova espera; nunca troca no meio de uma partida. */
import type { App } from './app';
import { botao } from './app';
import { h } from './h';

export function ligarOffline(app: App): void {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  let recarregar = false;
  const oferecer = (sw: ServiceWorker): void => {
    const tentar = (): void => {
      if (app.nome !== 'inicio' || app.temJanela || document.querySelector('.atualizar')) return;
      const faixa = h('div', { class: 'atualizar', role: 'status' }, h('span', null, 'Tem uma versão nova pronta.'), botao(app, 'Atualizar', () => {
        recarregar = true;
        sw.postMessage('assumir');
      }, { classe: 'principal pequeno' }));
      app.tela?.el.append(faixa);
    };
    tentar();
    const id = setInterval(() => (sw.state === 'activated' ? clearInterval(id) : tentar()), 1500);
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recarregar) void app.cofre.terminar().then(() => location.reload());
  });
  navigator.serviceWorker.register('./sw.js').then((r) => {
    if (r.waiting && navigator.serviceWorker.controller) oferecer(r.waiting);
    r.addEventListener('updatefound', () => {
      const novo = r.installing;
      novo?.addEventListener('statechange', () => {
        if (novo.state !== 'installed') return;
        if (navigator.serviceWorker.controller) oferecer(novo);
        else app.avisar('Pronto: agora o jogo abre sem internet.', 'certo', 2600, true);
      });
    });
  }).catch(() => { /* sem service worker, o jogo só precisa de internet para abrir */ });
}
