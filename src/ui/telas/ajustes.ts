import type { Config } from '../../dados/progresso';
import { progressoNovo } from '../../dados/progresso';
import { exportar, importar } from '../../dados/codigo';
import { pedirPersistencia } from '../../dados/cofre';
import { abrirBilhete, bilhetesGanhos, comecarPartida } from '../../economia/acoes';
import { gerarFase, sementeJornada } from '../../gerador/gerar';
import { VERSAO_GERADOR } from '../../config/balanceamento';
import { opcoesDificuldade } from '../dificuldade';
import { trocarPerfil } from '../perfil';
import { botao, cabecalho, type App, type Contexto, type Tela } from '../app';
import { vanDeCima } from '../arte/vans';
import { florSvg } from '../arte/flores';
import { h, svg } from '../h';
import { abrirEnvelope } from './album';

const CHAVES: [Exclude<keyof Config, 'dificuldade'>, string, string][] = [
  ['som', 'Sons', 'Motor, flores e avisos'],
  ['musica', 'Música ambiente', 'Tocada pelo próprio aparelho'],
  ['vibracao', 'Vibração', 'Quando o aparelho permite'],
  ['rapido', 'Animação rápida', 'Metade do tempo entre as jogadas'],
  ['menosMovimento', 'Reduzir movimento', 'Troca saltos e pétalas por transições simples'],
];

export function telaConfiguracoes(app: App): Tela {
  const linhas = CHAVES.map(([k, nome, texto]) => {
    const b = h('button', { type: 'button', role: 'switch', class: 'chave', 'aria-checked': String(app.p().config[k]) }, h('span', null, h('b', null, nome), h('small', null, texto)), h('i', { 'aria-hidden': 'true' }));
    b.addEventListener('click', () => {
      const p = app.p();
      const v = !p.config[k];
      app.aplicar({ ...p, config: { ...p.config, [k]: v } });
      b.setAttribute('aria-checked', String(v));
      app.som.acordar();
      if (k === 'musica') app.som.definirMusica(v);
      if (k === 'menosMovimento') document.documentElement.classList.toggle('calmo', app.calmo);
      if (k === 'vibracao' && v) app.som.vibrar(30);
      app.som.botao();
    });
    return b;
  });
  let toques = 0;
  let ultimo = 0;
  const versao = h('button', { type: 'button', class: 'versao' }, `Versão ${__VERSAO__}`);
  versao.addEventListener('click', () => {
    const agora = performance.now();
    toques = agora - ultimo < 700 ? toques + 1 : 1;
    ultimo = agora;
    if (toques >= 7) app.ir('teste');
  });
  const guardado = h('p', { class: 'nota' });
  void pedirPersistencia().then((ok) => {
    guardado.textContent = ok ? 'O aparelho prometeu não apagar seu progresso sozinho.' : 'Seu progresso fica neste aparelho. De vez em quando, copie o código para guardar uma cópia.';
  });
  const aviso = h('p', { class: 'nota', role: 'status' });
  const avisar = (): void => {
    const p = app.p();
    aviso.textContent = p.fase <= 3
      ? 'As três primeiras fases são iguais em todos os níveis.'
      : p.partidas.jornada && p.partidas.jornada.situacao !== 'vitoria' && p.partidas.jornada.fase.semente !== sementeJornada(p.jogador, p.fase, p.variante, p.config.dificuldade)
        ? `A fase ${p.fase} já começou e fica como está. A mudança vale a partir da próxima.`
        : 'Vale para a Jornada e o Zen. O Impossível e o desafio do dia têm medida própria.';
  };
  avisar();
  const el = h('section', { class: 'tela rolavel' }, cabecalho(app, 'Ajustes'),
    h('section', { class: 'secao' }, h('h2', null, 'Dificuldade'), opcoesDificuldade(app, avisar), aviso),
    h('div', { class: 'secao chaves' }, linhas),
    h('section', { class: 'secao' }, h('h2', null, 'Seu progresso'), guardado,
      h('div', { class: 'coluna' }, botao(app, 'Copiar progresso', () => void copiar(app), { icone: 'certo' }), botao(app, 'Trazer progresso', () => trazer(app), { icone: 'desfazer' }))),
    h('section', { class: 'secao' }, h('h2', null, 'Ajuda'),
      h('div', { class: 'coluna' }, botao(app, 'Como jogar', () => app.ir('ajuda', 'jogar'), { icone: 'ajuda' }), botao(app, 'Como instalar', () => app.ir('ajuda', 'instalar'), { icone: 'folha' }))),
    versao);
  return { el };
}

async function copiar(app: App): Promise<void> {
  const codigo = await exportar(app.p());
  const area = h('textarea', { readonly: true, rows: 6, 'aria-label': 'Código do progresso' });
  area.value = codigo;
  const copiarTexto = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(codigo);
    } catch {
      area.select();
      if (!document.execCommand('copy')) return app.avisar('Segure o texto para copiar.', 'folha');
    }
    app.avisar('Código copiado. Cole numa conversa ou nota.', 'certo');
  };
  app.abrirJanela(h('div', { class: 'cartao' }, h('h2', null, 'Guardar uma cópia'), h('p', null, 'Este código contém todo o seu progresso, até a fase em andamento.'), area,
    h('div', { class: 'coluna' }, botao(app, 'Copiar código', () => void copiarTexto(), { classe: 'principal' }), botao(app, 'Fechar', () => app.fecharJanela()))), { titulo: 'Guardar uma cópia' });
}

const ERROS = {
  formato: 'Isso não parece um código deste jogo.',
  incompleto: 'O código está incompleto ou foi alterado. Copie de novo, do começo ao fim.',
  dados: 'O código chegou inteiro, mas não consegui ler o progresso dele.',
};
function trazer(app: App): void {
  const area = h('textarea', { rows: 6, placeholder: 'Cole o código aqui', 'aria-label': 'Código do progresso', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
  const erro = h('p', { class: 'erro', role: 'alert' });
  const conferir = async (): Promise<void> => {
    const r = await importar(area.value);
    if (!r.ok) {
      erro.textContent = ERROS[r.erro];
      return;
    }
    app.fecharJanela();
    app.perguntar('Trocar o progresso?', `O código tem a fase ${r.p.fase} e ${r.p.moedas} moedas. Ele substitui o que está neste aparelho (fase ${app.p().fase}, ${app.p().moedas} moedas).`, [
      { rotulo: 'Trocar', tipo: 'principal', acao: () => {
        app.aplicar(r.p);
        app.som.definirMusica(r.p.config.musica);
        app.avisar('Progresso recuperado.', 'certo');
        app.ir('inicio');
      } },
      { rotulo: 'Cancelar' },
    ]);
  };
  app.abrirJanela(h('div', { class: 'cartao' }, h('h2', null, 'Trazer progresso'), h('p', null, 'Cole o código que você guardou.'), area, erro,
    h('div', { class: 'coluna' }, botao(app, 'Conferir código', () => void conferir(), { classe: 'principal' }), botao(app, 'Cancelar', () => app.fecharJanela()))), { titulo: 'Trazer progresso' });
}

export function telaAjuda(app: App, arg?: unknown): Tela {
  const van = (o: Partial<Parameters<typeof vanDeCima>[0]>): HTMLElement => svg(vanDeCima({ cor: 0, dir: 1, tam: 2, pintura: 'classica', ...o }), 'arte');
  const regra = (arte: HTMLElement, texto: string): HTMLElement => h('li', null, arte, h('p', null, texto));
  const jogar = h('section', { class: 'secao' }, h('h2', { id: 'jogar' }, 'Como jogar'), h('ul', { class: 'regras' },
    regra(van({ cor: 0 }), 'Toque numa van para ela sair. Ela só anda na direção da seta, com o caminho livre até a rua.'),
    regra(van({ cor: 1, tam: 3 }), 'Van curta leva 4 flores. Van comprida leva 6.'),
    regra(svg(florSvg(6) + florSvg(6) + florSvg(2), 'arte flores'), 'As flores entram na ordem da fila, cada uma na van da sua cor. Se houver duas, na que chegou antes.'),
    regra(van({ cor: 2 }), 'Van cheia vai embora e libera a vaga. Se a doca lotar e a próxima flor não tiver van, a rodada acaba.'),
    regra(van({ oculta: true }), 'Van embrulhada mostra a cor quando o caminho dela fica livre.'),
    regra(van({ cor: 4, faltam: 3 }), 'Van com cadeado abre depois que aquele número de vans partir.')),
  botao(app, 'Refazer o tutorial', () => ensaiar(app), { classe: 'principal' }));
  const passos = (nome: string, l: string[]): HTMLElement => h('div', { class: 'passos' }, h('h3', null, nome), h('ol', null, l.map((t) => h('li', null, t))));
  const instalar = h('section', { class: 'secao' }, h('h2', { id: 'instalar' }, 'Como instalar'),
    h('p', { class: 'nota' }, 'Instale antes de começar a jogar. No iPhone, o progresso feito no navegador pode não ir para o app instalado. Se já jogou, use “Copiar progresso” no navegador e “Trazer progresso” no app.'),
    passos('iPhone', ['Abra o link no Safari.', 'Toque em Compartilhar, o quadrado com a seta para cima.', 'Escolha “Adicionar à Tela de Início” e confirme.', 'Abra pelo ícone novo.']),
    passos('Android', ['Abra o link no Chrome.', 'Toque nos três pontinhos.', 'Escolha “Instalar app” ou “Adicionar à tela inicial”.', 'Abra pelo ícone novo.']),
    h('p', { class: 'nota' }, 'Depois da primeira abertura, o jogo funciona sem internet.'));
  const primeiro = arg === 'instalar';
  const el = h('section', { class: 'tela rolavel' }, cabecalho(app, 'Ajuda'), ...(primeiro ? [instalar, jogar] : [jogar, instalar]),
    app.p().fase === 1 ? botao(app, 'Já instalei, quero jogar', () => app.ir('jogo', { modo: 'jornada' }), { classe: 'principal grande' }) : null);
  return { el };
}

/** Tutorial de novo, num progresso de mentira que nunca é salvo. */
function ensaiar(app: App): void {
  let p = { ...progressoNovo('ensaio'), config: app.p().config, usando: app.p().usando };
  p = comecarPartida(p, 'jornada', gerarFase({ semente: 'ensaio', numero: 1 }), 1);
  const ctx: Contexto = { ensaio: true, p: () => p, aplicar: (n) => { p = n; } };
  app.ir('jogo', { modo: 'jornada', ctx, aoSair: () => app.ir('ajuda', 'jogar') });
}

/** Tela oculta de teste. Só mexe no perfil separado. */
export function telaTeste(app: App): Tela {
  const teste = app.perfil === 'teste';
  const el = h('section', { class: 'tela rolavel' }, cabecalho(app, 'Tela de teste'));
  if (!teste) {
    el.append(h('div', { class: 'secao' }, h('p', null, 'O teste usa um perfil separado. Seu progresso real fica guardado e não muda.'),
      botao(app, 'Entrar no perfil de teste', () => trocarPerfil('teste'), { classe: 'principal' })));
    return { el };
  }
  const p = app.p();
  const numero = h('input', { type: 'number', inputmode: 'numeric', min: '1', max: '99999', value: String(p.fase), 'aria-label': 'Número da fase' });
  const x = p.partidas.jornada ?? p.partidas.desafio ?? p.partidas.impossivel ?? p.partidas.zen;
  const medidas = x ? Object.entries(x.medidas).map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 4 })))) : [];
  el.append(
    h('section', { class: 'secao' }, h('h2', null, 'Ir para uma fase'), h('div', { class: 'linha' }, numero,
      botao(app, 'Ir', () => {
        const n = Math.min(99999, Math.max(1, Math.floor(+numero.value || 1)));
        app.aplicar({ ...app.p(), fase: n, variante: 0, partidas: { ...app.p().partidas, jornada: null } });
        app.ir('jogo', { modo: 'jornada' });
      }, { classe: 'principal' }))),
    h('section', { class: 'secao' }, h('h2', null, 'Atalhos'), h('div', { class: 'coluna' },
      botao(app, 'Jogar esse número no Impossível', () => {
        const q = app.p();
        const n = Math.min(99999, Math.max(1, Math.floor(+numero.value || 1)));
        app.aplicar({ ...q, nivelImpossivel: n, varianteImpossivel: 0, partidas: { ...q.partidas, impossivel: null } });
        app.ir('jogo', { modo: 'impossivel' });
      }),
      botao(app, 'Ganhar 500 moedas', () => { app.aplicar({ ...app.p(), moedas: app.p().moedas + 500 }); app.avisar(`Agora são ${app.p().moedas}.`, 'moeda'); }),
      botao(app, 'Abrir próximo bilhete', () => {
        const q = app.p();
        if (bilhetesGanhos(q) <= q.bilhetesAbertos) app.aplicar({ ...q, fase: Math.max(q.fase, (q.bilhetesAbertos + 1) * 5 + 1), partidas: { ...q.partidas, jornada: null } });
        if (!abrirBilhete(app.p()).ok) return app.avisar('Todos os bilhetes já foram abertos.', 'carta');
        abrirEnvelope(app);
      }),
      botao(app, 'Zerar o perfil de teste', () => { app.aplicar(progressoNovo(`teste-${Date.now().toString(36)}`)); app.ir('teste'); }),
      botao(app, 'Voltar ao meu progresso', () => trocarPerfil('real'), { classe: 'principal' }))),
    h('section', { class: 'secao' }, h('h2', null, 'Fase em andamento'),
      x ? h('dl', { class: 'tabela' }, h('div', null, h('dt', null, 'semente'), h('dd', null, x.fase.semente)), h('div', null, h('dt', null, 'gerador'), h('dd', null, `v${x.fase.versao} (atual v${VERSAO_GERADOR})`)),
        h('div', null, h('dt', null, 'ritmo'), h('dd', null, x.ritmo)), h('div', null, h('dt', null, 'novidades'), h('dd', null, x.mecanicas.join(', ') || 'nenhuma')),
        h('div', null, h('dt', null, 'assinatura'), h('dd', null, x.assinatura)), ...medidas) : h('p', { class: 'nota' }, 'Nenhuma fase começada.')));
  return { el };
}
