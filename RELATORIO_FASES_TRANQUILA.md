# Relatório de fases: dificuldade tranquila

Gerado por `npm run fases -- 420 tranquila` · gerador v1 · 500 candidatas por fase, no máximo.

- Fases geradas: **2160**
- Com solução reproduzida no motor real, sem ajuda: **2160** (100,0%)
- Repetidas: **0**
- Tempo de geração (Intel(R) Xeon(R) Processor @ 2.30GHz, 4 em paralelo): média 19 ms, 95% até 73 ms, máximo 436 ms

As chances são exatas: o gerador percorre todas as situações alcançáveis da fase e calcula a probabilidade de vitória de cada robô, o que equivale a infinitas partidas.

## Chance de vitória por faixa

| Fases | Amostra | Aleatório (pior caso) | Guloso (pior caso) | Cuidadoso |
|---|---|---|---|---|
| 1-3 | 60 | 99,1% (100,0%) | 100,0% (100,0%) | 100,0% |
| 4-10 | 420 | 14,2% (38,8%) | 48,6% (75,0%) | 98,7% |
| 11-30 | 420 | 4,5% (24,5%) | 52,1% (83,3%) | 98,0% |
| 31-60 | 420 | 1,6% (12,1%) | 51,9% (83,3%) | 98,1% |
| 61-100 | 420 | 0,34% (5,4%) | 52,8% (83,3%) | 98,1% |
| 101+ | 420 | 0,39% (5,5%) | 52,5% (83,3%) | 98,2% |

## Por ritmo

Entre parênteses, o pior caso. "Críticas" são decisões em que uma opção plausível leva à derrota; o segundo número é a média do mínimo entre os caminhos vencedores.

| Fases | Ritmo | n | Aleatório | Guloso | Cuidadoso | Válidas/turno | Que vencem | Críticas | Erro→derrota | Cadeia média/máx | Sem escolha | Vans | Metas cumpridas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1-3 | tutorial | 60 | 99,1% (100,0%) | 100,0% (100,0%) | 100,0% | 1,8 | 1,8 | 0,0 / 0,0 | 0,1 | 1,0 / 2,4 | 3,1 | 6,0 | 100,0% |
| 4-10 | respiro | 60 | 22,2% (38,8%) | 55,6% (75,0%) | 99,5% | 2,4 | 2,0 | 1,7 / 0,2 | 2,8 | 1,1 / 3,0 | 2,7 | 9,0 | 100,0% |
| 4-10 | normal | 120 | 15,1% (38,5%) | 57,1% (75,0%) | 99,5% | 2,7 | 2,2 | 2,0 / 0,3 | 2,8 | 1,2 / 3,3 | 2,6 | 10,5 | 100,0% |
| 4-10 | intensa | 180 | 14,6% (36,3%) | 47,6% (59,4%) | 99,3% | 2,7 | 2,2 | 2,0 / 0,2 | 2,8 | 1,1 / 3,3 | 2,8 | 10,7 | 100,0% |
| 4-10 | chefe | 60 | 2,8% (12,3%) | 27,4% (38,9%) | 94,5% | 3,1 | 2,2 | 4,1 / 1,4 | 3,2 | 1,1 / 3,4 | 2,4 | 12,0 | 100,0% |
| 11-30 | respiro | 84 | 6,8% (24,5%) | 58,7% (83,3%) | 99,1% | 3,0 | 2,4 | 2,2 / 0,3 | 2,6 | 1,2 / 3,7 | 2,8 | 13,0 | 100,0% |
| 11-30 | normal | 168 | 5,6% (15,5%) | 58,8% (75,0%) | 98,9% | 3,1 | 2,4 | 2,2 / 0,2 | 2,6 | 1,2 / 3,8 | 2,9 | 13,4 | 100,0% |
| 11-30 | intensa | 126 | 2,9% (8,9%) | 47,2% (59,4%) | 98,5% | 3,3 | 2,5 | 2,5 / 0,2 | 2,6 | 1,3 / 3,9 | 2,9 | 14,5 | 100,0% |
| 11-30 | chefe | 42 | 0,51% (2,3%) | 26,7% (38,9%) | 90,2% | 3,6 | 2,5 | 4,6 / 1,2 | 3,0 | 1,3 / 4,2 | 2,7 | 16,0 | 100,0% |
| 31-60 | respiro | 84 | 2,6% (12,1%) | 58,5% (83,3%) | 99,0% | 3,2 | 2,4 | 2,4 / 0,4 | 2,6 | 1,3 / 4,1 | 2,8 | 15,0 | 100,0% |
| 31-60 | normal | 168 | 1,9% (8,8%) | 57,6% (75,0%) | 98,5% | 3,4 | 2,5 | 2,6 / 0,3 | 2,6 | 1,3 / 4,2 | 2,8 | 15,9 | 100,0% |
| 31-60 | intensa | 126 | 0,95% (4,4%) | 47,7% (60,0%) | 98,5% | 3,6 | 2,6 | 3,1 / 0,5 | 2,6 | 1,4 / 4,3 | 2,8 | 17,0 | 100,0% |
| 31-60 | chefe | 42 | 0,16% (1,4%) | 28,6% (39,6%) | 93,8% | 4,2 | 2,7 | 4,6 / 0,6 | 2,7 | 1,1 / 4,0 | 2,6 | 19,0 | 100,0% |
| 61-100 | respiro | 84 | 0,53% (4,6%) | 63,3% (83,3%) | 98,4% | 3,8 | 2,7 | 3,2 / 0,5 | 2,5 | 1,5 / 4,8 | 2,8 | 19,2 | 100,0% |
| 61-100 | normal | 168 | 0,39% (5,4%) | 58,9% (75,0%) | 98,6% | 3,9 | 2,7 | 3,2 / 0,3 | 2,5 | 1,4 / 4,7 | 2,7 | 19,8 | 100,0% |
| 61-100 | intensa | 126 | 0,26% (3,0%) | 47,4% (60,0%) | 98,6% | 4,1 | 2,8 | 3,8 / 0,3 | 2,6 | 1,5 / 5,0 | 2,9 | 20,5 | 100,0% |
| 61-100 | chefe | 42 | 0,04% (0,80%) | 23,4% (38,9%) | 93,6% | 4,5 | 2,8 | 5,1 / 0,7 | 2,7 | 1,4 / 5,0 | 2,7 | 23,0 | 100,0% |
| 101+ | respiro | 84 | 0,51% (5,3%) | 61,0% (83,3%) | 99,0% | 4,0 | 2,8 | 3,2 / 0,4 | 2,6 | 1,2 / 4,2 | 2,9 | 18,4 | 100,0% |
| 101+ | normal | 168 | 0,42% (5,5%) | 58,3% (75,0%) | 98,7% | 4,1 | 2,8 | 3,1 / 0,2 | 2,5 | 1,3 / 4,2 | 2,7 | 18,6 | 100,0% |
| 101+ | intensa | 126 | 0,40% (4,7%) | 47,6% (59,4%) | 98,4% | 4,2 | 2,8 | 3,7 / 0,5 | 2,6 | 1,2 / 4,0 | 2,7 | 19,0 | 100,0% |
| 101+ | chefe | 42 | 0,02% (0,21%) | 27,4% (39,6%) | 93,7% | 4,7 | 2,9 | 5,1 / 0,9 | 2,7 | 1,2 / 4,3 | 2,4 | 21,5 | 100,0% |

## Por novidade (fase 11 em diante)

| Novidades | n | Guloso | Cuidadoso | Menor cuidadoso | Críticas |
|---|---|---|---|---|---|
| - | 517 | 54,8% | 98,7% | 92,1% | 3,1 |
| neblina | 187 | 52,9% | 98,6% | 80,6% | 3,2 |
| neblina+oculta | 103 | 48,7% | 97,2% | 81,8% | 3,1 |
| neblina+trancada | 107 | 50,4% | 99,5% | 91,4% | 3,2 |
| oculta | 396 | 50,9% | 97,1% | 80,0% | 2,9 |
| oculta+trancada | 114 | 48,6% | 97,0% | 80,7% | 3,4 |
| trancada | 256 | 53,0% | 98,2% | 81,9% | 3,3 |

## Decisões críticas

- Fase 11 em diante com menos de 3 em média: 892 de 1680
- Chefes (fase 10 em diante) com menos de 5 em média: 150 de 228
- Chefes (fase 20 em diante) com menos de 5 mesmo no caminho mais fácil: 166 de 168

## Conferência por amostragem no motor real

108 fases, 400 partidas por robô em cada uma.

| Robô | Exato | Amostrado | Maior diferença numa fase |
|---|---|---|---|
| aleatorio | 8,2% | 8,2% | 3,7% |
| guloso | 59,1% | 58,8% | 6,3% |
| cuidadoso | 99,2% | 99,2% | 1,4% |
