/** Gera os pátios gigantes, do modo Impossível e do desafio do dia. */
import type { Fase } from '../motor/tipos';
import { validarFase } from '../motor/motor';
import { GIGANTES, VERSAO_GERADOR, VISIVEIS_NEBLINA, type Gigante, type Mecanica } from '../config/balanceamento';
import { criarAcaso, type Acaso } from './aleatorio';
import { ocupacao, type Chances } from './avaliacao';
import { assinar, escolherCores, type FaseGerada, type PedidoFase } from './gerar';
import { aleatorio, buscarEmFeixe, cadeiasGrandes, criarModeloGrande, cuidadoso, guloso, lanceInicial, partida, type ModeloGrande, type Robo } from './grande';
import { montar } from './montagem';
import type { Perfil } from './perfil';
import { venceNoMotor } from './solucionador';

export function vansDoLado(tipo: Gigante, lado: number): number {
  const t = GIGANTES.vans[tipo];
  const i = Math.max(1, t.findIndex(([l]) => l >= lado));
  const [[l0, v0], [l1, v1]] = [t[i - 1]!, t[i]!];
  return Math.round(v0 + ((v1 - v0) * (lado - l0)) / (l1 - l0));
}

export function perfilGigante(tipo: Gigante, nivel: number, a: Acaso): Perfil {
  const [min, max] = GIGANTES.lado[tipo];
  const lado = tipo === 'desafio' ? a.int(min, max) : Math.min(max, min + Math.floor((nivel - 1) / GIGANTES.subida));
  let mecanicas: Mecanica[] = [];
  if (tipo === 'impossivel') {
    const todas = Object.keys(GIGANTES.estreias) as Mecanica[];
    const estreia = todas.find((m) => GIGANTES.estreias[m] === nivel);
    const abertas = todas.filter((m) => GIGANTES.estreias[m] < nivel);
    mecanicas = estreia ? [estreia] : abertas.length && a.chance(0.6) ? [a.escolher(abertas)] : [];
  }
  const cores = a.int(...GIGANTES.cores[tipo]);
  const vagas = tipo === 'impossivel' && lado <= GIGANTES.tresVagasAte && a.chance(GIGANTES.chanceTresVagas) ? 3 : GIGANTES.vagas[tipo];
  return {
    faixa: tipo, ritmo: 'chefe', cols: lado, lins: lado, vans: vansDoLado(tipo, lado),
    cores, vagas, mecanicas, formato: 'livre', canteiros: [],
    visiveis: mecanicas.includes('neblina') ? a.int(...VISIVEIS_NEBLINA) + 6 : 0, alvo: null,
  };
}

/** Para assim que ficar certo que a taxa sairia da faixa; o valor devolvido já indica para que lado. */
const chance = (m: ModeloGrande, robo: Robo, vezes: number, a: Acaso, [min, max]: [number, number] = [0, 1]): number => {
  let v = 0;
  for (let i = 0; i < vezes; i++) {
    if (v / vezes > max || (v + vezes - i) / vezes < min) return v / i;
    if (partida(m, robo, a) === m.n) v++;
  }
  return v / vezes;
};

/** Mesmo contrato de `gerarFase`. As chances são estimadas por partidas simuladas, com semente. */
export function gerarGigante(p: PedidoFase, tipo: Gigante, agora: () => number): FaseGerada<Chances> {
  const inicio = agora();
  const perfil = perfilGigante(tipo, p.numero, criarAcaso(p.semente));
  const alvo = GIGANTES.alvo[tipo];
  // O desafio precisa sair igual em todo aparelho: não corta por tempo.
  const limite = tipo === 'desafio' ? Infinity : p.limiteMs ?? GIGANTES.limiteMs;
  let melhor: FaseGerada<Chances> | null = null;
  let vans = perfil.vans;
  let falhas = 0;
  let estourou = false;
  let i = 0;
  for (; i < GIGANTES.candidatas || !melhor; i++) {
    if (melhor && agora() - inicio > limite) { estourou = true; break; }
    const a = criarAcaso(`${p.semente}#${i}`);
    const montagem = montar({
      cols: perfil.cols, lins: perfil.lins, vans, vagas: perfil.vagas, canteiros: [], cores: escolherCores(perfil.cores, a),
      longas: 0.3 + a.n() * 0.2, emaranhado: alvo.emaranhado[0] + a.n() * (alvo.emaranhado[1] - alvo.emaranhado[0]), aperto: 0.3 + a.n() * 0.6, espera: alvo.espera[0] + a.n() * (alvo.espera[1] - alvo.espera[0]),
      ocultas: perfil.mecanicas.includes('oculta') ? Math.round(vans * 0.12) : 0,
      trancadas: perfil.mecanicas.includes('trancada') ? Math.round(vans * 0.06) : 0,
      visiveis: perfil.visiveis,
    }, a);
    if (!montagem) {
      if (++falhas % 3 === 0) vans -= 2;
      continue;
    }
    const fase: Fase = { ...montagem.fase, versao: VERSAO_GERADOR, semente: p.semente };
    const m = criarModeloGrande(fase);
    const g = chance(m, guloso, GIGANTES.partidasGuloso, a);
    const facil = Math.max(0, g - alvo.guloso) * 6;
    if (melhor && facil >= melhor.desvio) continue;
    const c = chance(m, cuidadoso, GIGANTES.partidasCuidadoso, a, alvo.cuidadoso);
    let desvio = facil + Math.max(0, alvo.cuidadoso[0] - c) * 3 + Math.max(0, c - alvo.cuidadoso[1]) * 2;
    if (melhor && desvio >= melhor.desvio) continue;
    if (tipo === 'impossivel') {
      if (buscarEmFeixe(m, lanceInicial(m), GIGANTES.feixeEstreito)) desvio += 0.3;
      if (melhor && desvio >= melhor.desvio) continue;
    }
    // Nada é aceito sem reproduzir a solução no motor real, já com as novidades.
    if (validarFase(fase) || !venceNoMotor(fase, montagem.solucao)) continue;
    const assinatura = assinar(fase);
    if (p.evitar?.includes(assinatura)) continue;
    const cad = cadeiasGrandes(m);
    const metricas: Chances = {
      aleatorio: chance(m, aleatorio, GIGANTES.partidasGuloso, a), guloso: g, cuidadoso: c,
      cadeiaMedia: cad.media, cadeiaMax: cad.max, ocupacao: ocupacao(fase),
    };
    melhor = { fase, assinatura, metricas, perfil, solucao: montagem.solucao, candidatas: i + 1, desvio, estourou: false };
    if (desvio === 0) break;
  }
  return { ...melhor!, candidatas: Math.min(i + 1, GIGANTES.candidatas), estourou };
}
