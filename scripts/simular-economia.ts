/**
 * Simula jogadoras com habilidades diferentes ao longo de 100 fases, usando as
 * regras reais de moedas e as chances medidas dos robôs.
 * Habilidade = quanto ela se aproxima do robô cuidadoso (0 = guloso, 1 = cuidadoso).
 */
import { gerarFase, sementeJornada } from '../src/gerador/gerar';
import { ECONOMIA as E } from '../src/config/balanceamento';
import { criarAcaso } from '../src/gerador/aleatorio';
import { ehChefe } from '../src/gerador/perfil';
import { CONQUISTAS } from '../src/economia/conquistas';

const FASES = 100;
const chances = Array.from({ length: FASES }, (_, i) => gerarFase({ semente: sementeJornada('eco', i + 1, 0), numero: i + 1 }).metricas);
const premioConquistas = CONQUISTAS.filter((c) => ['primeira', 'fase10', 'fase25', 'fase50', 'fase100', 'chefe1', 'chefe5', 'sozinha5', 'primeira10', 'seq5', 'dia1', 'bilhete1'].includes(c.id));

console.log('Perfil | Gasto com | Saldo na fase 10 / 25 / 50 / 100 | Ajudas por 10 fases | Tentativas por fase | Trocas de fase');
for (const [nome, hab] of [['iniciante', 0.35], ['atenta', 0.65], ['experiente', 0.9]] as const) {
  for (const gasta of ['nada', 'desfazer', 'tudo'] as const) {
    const marcos = [10, 25, 50, 100].map(() => 0);
    let ajudas = 0;
    let tent = 0;
    let trocas = 0;
    const REP = 400;
    for (let r = 0; r < REP; r++) {
      const a = criarAcaso(`${nome}${gasta}${r}`);
      let moedas = E.moedasIniciais;
      let seq = 0;
      for (let n = 1; n <= FASES; n++) {
        // Seis fases por dia; o desafio é tentado dia sim, dia não.
        if (n % 6 === 1) moedas += E.ganho.presenteDiario + (n % 12 === 1 && n > 10 && a.chance(hab) ? E.ganho.desafio : 0);
        const m = chances[n - 1]!;
        const p = m.guloso + (m.cuidadoso - m.guloso) * hab;
        let vivas = E.tentativas;
        let limpa = true;
        for (;;) {
          tent++;
          let venceu = a.chance(p);
          // Desfazer recupera boa parte dos erros percebidos a tempo; a vaga extra, quase todos.
          if (!venceu && gasta !== 'nada' && moedas >= E.custo.desfazer * 2) {
            moedas -= E.custo.desfazer * 2;
            ajudas += 2;
            limpa = false;
            venceu = a.chance(0.45);
          }
          if (!venceu && gasta === 'tudo' && moedas >= E.custo.vagaExtra) {
            moedas -= E.custo.vagaExtra;
            ajudas++;
            limpa = false;
            venceu = a.chance(0.75);
          }
          if (venceu) break;
          if (--vivas === 0) {
            trocas++;
            seq = 0;
            vivas = E.tentativas;
          }
        }
        moedas += (ehChefe(n) ? E.ganho.chefe : E.ganho.fase) + (limpa ? E.ganho.semAjuda : 0) + Math.min(E.ganho.sequenciaMax, seq++ * E.ganho.porSequencia);
        for (const c of premioConquistas) if (c.id === `fase${n}` || (n === 6 && ['primeira', 'sozinha5', 'bilhete1', 'seq5'].includes(c.id)) || (n === 13 && ['chefe1', 'primeira10', 'dia1'].includes(c.id))) moedas += c.premio;
        const k = [10, 25, 50, 100].indexOf(n);
        if (k >= 0) marcos[k]! += moedas / REP;
      }
    }
    console.log(`${nome} | ${gasta} | ${marcos.map((x) => x.toFixed(0)).join(' / ')} | ${((ajudas / REP / FASES) * 10).toFixed(1)} | ${(tent / REP / FASES).toFixed(2)} | ${(trocas / REP).toFixed(1)}`);
  }
}
