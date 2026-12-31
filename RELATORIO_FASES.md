# Relatório de fases: dificuldade normal

Gerado por `npm run fases -- 420 normal` · gerador v2 · 500 candidatas por fase, no máximo.

- Fases geradas: **2160**
- Com solução reproduzida no motor real, sem ajuda: **2160** (100,0%)
- Repetidas: **0**
- Tempo de geração (Intel(R) Xeon(R) Processor @ 2.30GHz, 4 em paralelo): média 119 ms, 95% até 444 ms, máximo 1709 ms

As chances são exatas: o gerador percorre todas as situações alcançáveis da fase e calcula a probabilidade de vitória de cada robô, o que equivale a infinitas partidas.

## Chance de vitória por faixa

| Fases | Amostra | Aleatório (pior caso) | Guloso (pior caso) | Cuidadoso |
|---|---|---|---|---|
| 1-3 | 60 | 99,1% (100,0%) | 100,0% (100,0%) | 100,0% |
| 4-10 | 420 | 4,3% (22,0%) | 29,3% (58,3%) | 89,4% |
| 11-30 | 420 | 0,33% (4,9%) | 18,2% (45,3%) | 80,4% |
| 31-60 | 420 | 0,01% (0,23%) | 9,1% (22,9%) | 74,8% |
| 61-100 | 420 | 0,00% (0,03%) | 6,8% (21,9%) | 68,2% |
| 101+ | 420 | 0,00% (0,01%) | 6,8% (19,9%) | 66,4% |

## Por ritmo

Entre parênteses, o pior caso. "Críticas" são decisões em que uma opção plausível leva à derrota; o segundo número é a média do mínimo entre os caminhos vencedores.

| Fases | Ritmo | n | Aleatório | Guloso | Cuidadoso | Válidas/turno | Que vencem | Críticas | Erro→derrota | Cadeia média/máx | Sem escolha | Vans | Metas cumpridas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1-3 | tutorial | 60 | 99,1% (100,0%) | 100,0% (100,0%) | 100,0% | 1,8 | 1,8 | 0,0 / 0,0 | 0,1 | 1,0 / 2,4 | 3,1 | 6,0 | 100,0% |
| 4-10 | respiro | 60 | 10,8% (22,0%) | 49,6% (58,3%) | 98,2% | 2,9 | 2,3 | 2,1 / 0,2 | 2,7 | 1,0 / 3,1 | 2,5 | 11,0 | 100,0% |
| 4-10 | normal | 120 | 5,4% (14,7%) | 40,1% (50,0%) | 95,5% | 3,1 | 2,5 | 3,0 / 0,3 | 2,9 | 1,1 / 3,6 | 2,5 | 12,5 | 100,0% |
| 4-10 | intensa | 180 | 2,6% (8,6%) | 24,4% (34,4%) | 90,3% | 3,1 | 2,2 | 4,6 / 1,9 | 3,5 | 1,2 / 3,7 | 2,4 | 12,7 | 86,1% |
| 4-10 | chefe | 60 | 0,43% (1,9%) | 2,0% (12,5%) | 65,7% | 3,3 | 2,1 | 6,2 / 3,7 | 3,5 | 1,4 / 4,3 | 2,2 | 14,0 | 93,3% |
| 11-30 | respiro | 84 | 0,97% (4,9%) | 31,6% (45,3%) | 93,8% | 3,4 | 2,3 | 4,9 / 2,0 | 3,3 | 1,3 / 4,0 | 2,5 | 15,0 | 89,3% |
| 11-30 | normal | 168 | 0,33% (3,5%) | 20,7% (33,3%) | 87,8% | 3,5 | 2,2 | 5,8 / 3,4 | 3,1 | 1,3 / 4,2 | 2,3 | 15,8 | 79,8% |
| 11-30 | intensa | 126 | 0,02% (0,46%) | 11,7% (17,7%) | 74,5% | 4,0 | 2,2 | 7,2 / 4,5 | 2,9 | 1,2 / 3,9 | 2,0 | 17,2 | 99,2% |
| 11-30 | chefe | 42 | 0,00% (0,02%) | 0,75% (4,6%) | 41,3% | 3,9 | 2,1 | 8,6 / 6,0 | 2,9 | 1,4 / 4,8 | 2,0 | 19,0 | 88,1% |
| 31-60 | respiro | 84 | 0,02% (0,23%) | 16,7% (22,9%) | 93,2% | 3,9 | 2,2 | 6,2 / 3,6 | 2,8 | 1,3 / 4,4 | 2,3 | 18,0 | 100,0% |
| 31-60 | normal | 168 | 0,01% (0,18%) | 11,1% (16,7%) | 81,2% | 4,2 | 2,2 | 7,9 / 4,8 | 2,8 | 1,2 / 4,3 | 2,1 | 18,9 | 96,4% |
| 31-60 | intensa | 126 | 0,00% (0,01%) | 4,4% (8,3%) | 65,0% | 4,4 | 2,1 | 8,9 / 5,8 | 2,8 | 1,2 / 4,3 | 1,9 | 20,0 | 83,3% |
| 31-60 | chefe | 42 | 0,00% (0,00%) | 0,24% (2,8%) | 42,1% | 4,7 | 2,2 | 9,8 / 7,3 | 2,9 | 1,2 / 4,6 | 2,0 | 21,6 | 85,7% |
| 61-100 | respiro | 84 | 0,00% (0,03%) | 15,0% (21,9%) | 87,5% | 4,8 | 2,3 | 8,2 / 4,5 | 2,7 | 1,2 / 4,6 | 2,2 | 22,3 | 100,0% |
| 61-100 | normal | 168 | 0,00% (0,00%) | 7,1% (12,5%) | 73,5% | 4,9 | 2,2 | 9,4 / 5,9 | 2,7 | 1,3 / 4,7 | 2,1 | 23,1 | 95,8% |
| 61-100 | intensa | 126 | 0,00% (0,00%) | 3,1% (6,3%) | 59,9% | 5,2 | 2,2 | 10,8 / 6,9 | 2,7 | 1,2 / 4,5 | 1,8 | 24,2 | 91,3% |
| 61-100 | chefe | 42 | 0,00% (0,00%) | 0,20% (1,8%) | 33,1% | 5,4 | 2,2 | 11,8 / 8,2 | 2,7 | 1,2 / 4,7 | 1,8 | 26,4 | 88,1% |
| 101+ | respiro | 84 | 0,00% (0,00%) | 13,9% (19,9%) | 85,6% | 4,7 | 2,3 | 7,9 / 4,6 | 2,8 | 1,1 / 4,0 | 2,2 | 20,9 | 96,4% |
| 101+ | normal | 168 | 0,00% (0,01%) | 7,8% (12,5%) | 69,4% | 5,0 | 2,2 | 9,0 / 5,8 | 2,7 | 1,1 / 4,0 | 1,9 | 21,5 | 92,3% |
| 101+ | intensa | 126 | 0,00% (0,01%) | 3,1% (12,5%) | 60,2% | 5,1 | 2,2 | 10,1 / 6,8 | 2,7 | 1,0 / 3,9 | 1,9 | 21,8 | 66,7% |
| 101+ | chefe | 42 | 0,00% (0,00%) | 0,21% (3,1%) | 34,8% | 5,2 | 2,2 | 11,6 / 8,3 | 2,8 | 1,2 / 4,9 | 1,8 | 23,8 | 76,2% |

## Por novidade (fase 11 em diante)

| Novidades | n | Guloso | Cuidadoso | Menor cuidadoso | Críticas |
|---|---|---|---|---|---|
| - | 497 | 11,7% | 77,1% | 43,8% | 8,3 |
| neblina | 181 | 7,5% | 69,4% | 19,1% | 9,0 |
| neblina+oculta | 97 | 6,9% | 64,6% | 11,2% | 8,9 |
| neblina+trancada | 110 | 6,0% | 66,1% | 20,6% | 9,2 |
| oculta | 415 | 12,4% | 71,6% | 20,4% | 7,7 |
| oculta+trancada | 99 | 6,2% | 63,7% | 20,4% | 9,5 |
| trancada | 281 | 10,5% | 75,7% | 20,1% | 8,3 |

## Decisões críticas

- Fase 11 em diante com menos de 3 em média: 1 de 1680
- Chefes (fase 10 em diante) com menos de 5 em média: 12 de 228
- Chefes (fase 20 em diante) com menos de 5 mesmo no caminho mais fácil: 0 de 168

## Conferência por amostragem no motor real

108 fases, 400 partidas por robô em cada uma.

| Robô | Exato | Amostrado | Maior diferença numa fase |
|---|---|---|---|
| aleatorio | 3,9% | 4,0% | 2,3% |
| guloso | 23,2% | 23,2% | 5,5% |
| cuidadoso | 90,1% | 90,0% | 4,5% |
