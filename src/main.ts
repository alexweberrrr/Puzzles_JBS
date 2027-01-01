import './ui/estilo.css';
import { Som } from './audio/som';
import { BILHETES } from './conteudo/bilhetes';
import { Cofre, pedirPersistencia } from './dados/cofre';
import { progressoNovo } from './dados/progresso';
import { BILHETES_TOTAL, acertarRelogio } from './economia/acoes';
import { App } from './ui/app';
import { instalarFlores } from './ui/arte/flores';
import { h } from './ui/h';
import { hoje } from './ui/hoje';
import { Oficina } from './ui/oficina';
import { perfilAtual, trocarPerfil } from './ui/perfil';
import { ligarOffline } from './ui/offline';
import { vigiarAbas } from './ui/abas';
import { telaAbertura, telaInicio } from './ui/telas/inicio';
import { telaAjuda, telaConfiguracoes, telaTeste } from './ui/telas/ajustes';
import { telaAlbum } from './ui/telas/album';
import { telaConquistas, telaEstatisticas } from './ui/telas/registros';
import { telaDesafio } from './ui/telas/desafio';
import { telaJardim } from './ui/telas/jardim';
import { telaJogo } from './ui/telas/jogo';
import { telaModos } from './ui/telas/modos';
import { telaLoja } from './ui/telas/loja';

BILHETES_TOTAL.n = BILHETES.length;

/** Último recurso: nunca uma tela branca. O progresso já está salvo a cada toque. */
let mostrouFalha = false;
function falhaGeral(e: unknown): void {
  console.error(e);
  if (mostrouFalha) return;
  mostrouFalha = true;
  document.querySelectorAll('.fundo').forEach((f) => f.remove());
  const raiz = document.getElementById('app')!;
  raiz.inert = false;
  raiz.replaceChildren(h('section', { class: 'tela falha' }, h('div', { class: 'cartao' }, h('h1', null, 'Algo emperrou'),
    h('p', null, 'Seu progresso está guardado. Abrir de novo costuma resolver.'),
    h('button', { type: 'button', class: 'botao principal', onclick: () => location.reload() }, 'Abrir de novo'))));
}
window.addEventListener('error', (e) => { if (e.error) falhaGeral(e.error); });
window.addEventListener('unhandledrejection', (e) => falhaGeral(e.reason));

function novoId(): string {
  const b = new Uint8Array(9);
  try { crypto.getRandomValues(b); } catch { b.forEach((_, i) => { b[i] = Math.random() * 256; }); }
  return [...b].map((x) => x.toString(36).padStart(2, '0')).join('');
}

async function iniciar(): Promise<void> {
  const perfil = perfilAtual();
  const cofre = new Cofre(perfil);
  // Antes de ler: a outra aba para de gravar primeiro.
  vigiarAbas(cofre);
  const salvo = await cofre.carregar();
  const progresso = acertarRelogio(salvo ?? progressoNovo(novoId()), hoje());
  if (progresso !== salvo) cofre.salvar(progresso);
  instalarFlores(progresso.usando.flores);
  const som = new Som();
  som.ligado = progresso.config.som;
  som.vibra = progresso.config.vibracao;
  const app = new App(document.getElementById('app')!, progresso, cofre, perfil, som, new Oficina(), {
    abertura: telaAbertura, inicio: telaInicio, jogo: telaJogo, loja: telaLoja, album: telaAlbum, jardim: telaJardim, desafio: telaDesafio, modos: telaModos,
    conquistas: telaConquistas, estatisticas: telaEstatisticas, configuracoes: telaConfiguracoes, ajuda: telaAjuda, teste: telaTeste,
  });
  if (perfil === 'teste') {
    document.body.append(h('button', { type: 'button', class: 'faixa-teste', onclick: () => trocarPerfil('real') }, 'Perfil de teste · sair'));
  }
  som.definirMusica(progresso.config.musica);
  document.addEventListener('pointerdown', () => som.acordar(), { passive: true });
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('parado', document.hidden);
    if (document.hidden) som.dormir();
    else {
      som.acordar();
      const certo = acertarRelogio(app.p(), hoje());
      if (certo !== app.p()) app.aplicar(certo);
      // O dia pode ter virado com o app aberto.
      if (app.nome === 'inicio' && !app.temJanela) app.ir('inicio');
    }
  });
  window.addEventListener('jbs-perfil', () => { void cofre.terminar().then(() => location.reload()); });
  app.ir(progresso.visto.includes('abertura') ? 'inicio' : 'abertura');
  void pedirPersistencia();
  ligarOffline(app);
}
iniciar().catch(falhaGeral);
