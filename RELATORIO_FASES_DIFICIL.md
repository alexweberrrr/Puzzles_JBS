# Relatório de fases: dificuldade difícil

Gerado por `npm run fases -- 420 dificil` · gerador v3 · 500 candidatas por fase, no máximo.

- Fases geradas: **2160**
- Com solução reproduzida no motor real, sem ajuda: **2160** (100,0%)
- Repetidas: **0**
- Tempo de geração (Intel(R) Xeon(R) Processor @ 2.30GHz, 4 em paralelo): média 124 ms, 95% até 454 ms, máximo 1909 ms

As chances são exatas: o gerador percorre todas as situações alcançáveis da fase e calcula a probabilidade de vitória de cada robô, o que equivale a infinitas partidas.

## Chance de vitória por faixa

| Fases | Amostra | Aleatório (pior caso) | Guloso (pior caso) | Cuidadoso |
|---|---|---|---|---|
| 1-3 | 60 | 99,1% (100,0%) | 100,0% (100,0%) | 100,0% |
| 4-10 | 420 | 0,45% (4,0%) | 6,7% (25,0%) | 48,1% |
| 11-30 | 420 | 0,03% (0,87%) | 4,5% (21,2%) | 48,1% |
| 31-60 | 420 | 0,00% (0,09%) | 1,6% (10,4%) | 45,2% |
| 61-100 | 420 | 0,00% (0,00%) | 1,6% (9,4%) | 45,4% |
| 101+ | 420 | 0,00% (0,01%) | 1,8% (12,5%) | 45,1% |

## Por ritmo

Entre parênteses, o pior caso. "Críticas" são decisões em que uma opção plausível leva à derrota; o segundo número é a média do mínimo entre os caminhos vencedores.

| Fases | Ritmo | n | Aleatório | Guloso | Cuidadoso | Válidas/turno | Que vencem | Críticas | Erro→derrota | Cadeia média/máx | Sem escolha | Vans | Metas cumpridas |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1-3 | tutorial | 60 | 99,1% (100,0%) | 100,0% (100,0%) | 100,0% | 1,8 | 1,8 | 0,0 / 0,0 | 0,1 | 1,0 / 2,4 | 3,1 | 6,0 | 100,0% |
| 4-10 | respiro | 60 | 1,2% (4,0%) | 16,3% (25,0%) | 65,9% | 2,9 | 1,8 | 4,8 / 3,3 | 3,3 | 1,1 / 3,4 | 2,1 | 11,0 | 100,0% |
| 4-10 | normal | 120 | 0,40% (2,9%) | 7,8% (22,2%) | 53,6% | 3,2 | 1,9 | 5,8 / 3,8 | 3,1 | 1,2 / 3,7 | 2,0 | 12,5 | 100,0% |
| 4-10 | intensa | 180 | 0,35% (1,9%) | 4,8% (15,3%) | 44,2% | 3,1 | 1,9 | 6,3 / 4,4 | 3,3 | 1,2 / 3,9 | 2,0 | 12,7 | 97,2% |
| 4-10 | chefe | 60 | 0,06% (0,25%) | 0,62% (6,3%) | 31,1% | 3,4 | 1,9 | 7,4 / 5,4 | 3,2 | 1,2 / 3,9 | 1,9 | 14,0 | 88,3% |
| 11-30 | respiro | 84 | 0,08% (0,71%) | 7,9% (21,2%) | 60,0% | 3,4 | 1,9 | 6,6 / 4,3 | 3,0 | 1,3 / 4,2 | 2,0 | 15,0 | 97,6% |
| 11-30 | normal | 168 | 0,03% (0,87%) | 5,5% (13,2%) | 53,1% | 3,6 | 1,9 | 7,4 / 5,1 | 3,0 | 1,3 / 4,2 | 2,0 | 15,8 | 89,9% |
| 11-30 | intensa | 126 | 0,01% (0,21%) | 2,3% (8,3%) | 41,3% | 3,9 | 2,1 | 8,6 / 5,8 | 3,0 | 1,3 / 4,3 | 1,8 | 17,2 | 96,8% |
| 11-30 | chefe | 42 | 0,00% (0,01%) | 0,20% (3,1%) | 25,1% | 4,3 | 2,1 | 9,6 / 7,3 | 3,0 | 1,2 / 4,5 | 2,1 | 19,0 | 85,7% |
| 31-60 | respiro | 84 | 0,01% (0,07%) | 2,7% (10,4%) | 58,0% | 3,8 | 2,0 | 7,5 / 5,4 | 2,9 | 1,3 / 4,5 | 2,3 | 18,0 | 98,8% |
| 31-60 | normal | 168 | 0,00% (0,09%) | 1,8% (8,7%) | 51,0% | 4,2 | 2,0 | 9,1 / 6,3 | 2,9 | 1,2 / 4,3 | 1,9 | 18,9 | 91,1% |
| 31-60 | intensa | 126 | 0,00% (0,03%) | 1,0% (6,3%) | 37,1% | 4,5 | 2,1 | 10,2 / 7,0 | 2,9 | 1,2 / 4,5 | 1,7 | 20,0 | 84,1% |
| 31-60 | chefe | 42 | 0,00% (0,00%) | 0,14% (1,8%) | 21,0% | 4,7 | 2,1 | 11,2 / 8,5 | 2,9 | 1,3 / 4,8 | 1,6 | 21,5 | 57,1% |
| 61-100 | respiro | 84 | 0,00% (0,00%) | 3,3% (9,4%) | 57,9% | 4,7 | 2,1 | 9,7 / 6,1 | 2,8 | 1,3 / 4,7 | 1,9 | 22,3 | 98,8% |
| 61-100 | normal | 168 | 0,00% (0,00%) | 1,7% (6,3%) | 49,5% | 4,8 | 2,1 | 10,5 / 6,9 | 2,7 | 1,3 / 4,8 | 2,0 | 23,0 | 94,6% |
| 61-100 | intensa | 126 | 0,00% (0,00%) | 0,74% (4,2%) | 39,5% | 5,1 | 2,2 | 12,3 / 8,4 | 2,8 | 1,3 / 4,8 | 1,7 | 24,3 | 92,9% |
| 61-100 | chefe | 42 | 0,00% (0,00%) | 0,39% (3,0%) | 21,2% | 5,6 | 2,3 | 13,0 / 8,9 | 2,8 | 1,2 / 4,7 | 1,7 | 26,1 | 52,4% |
| 101+ | respiro | 84 | 0,00% (0,00%) | 3,4% (12,5%) | 58,6% | 4,8 | 2,2 | 9,4 / 6,2 | 2,8 | 1,1 / 4,0 | 2,0 | 21,0 | 92,9% |
| 101+ | normal | 168 | 0,00% (0,01%) | 1,7% (6,3%) | 49,6% | 4,8 | 2,1 | 10,1 / 7,0 | 2,8 | 1,2 / 4,3 | 1,9 | 21,4 | 83,3% |
| 101+ | intensa | 126 | 0,00% (0,01%) | 1,3% (12,5%) | 37,9% | 5,2 | 2,1 | 11,5 / 8,2 | 2,8 | 1,0 / 3,9 | 1,7 | 21,9 | 51,6% |
| 101+ | chefe | 42 | 0,00% (0,00%) | 0,60% (3,7%) | 21,3% | 5,6 | 2,2 | 12,7 / 9,3 | 2,9 | 1,1 / 4,5 | 1,7 | 24,5 | 42,9% |

## Por novidade (fase 11 em diante)

| Novidades | n | Guloso | Cuidadoso | Menor cuidadoso | Críticas |
|---|---|---|---|---|---|
| - | 541 | 2,4% | 50,6% | 22,8% | 9,7 |
| neblina | 194 | 2,2% | 44,7% | 0,0% | 10,1 |
| neblina+oculta | 102 | 2,1% | 35,9% | 0,69% | 10,4 |
| neblina+trancada | 90 | 1,5% | 40,7% | 1,7% | 10,7 |
| oculta | 395 | 2,8% | 43,7% | 6,5% | 9,1 |
| oculta+trancada | 104 | 1,3% | 40,4% | 11,3% | 10,7 |
| trancada | 254 | 2,5% | 48,7% | 6,0% | 9,6 |

## Decisões críticas

- Fase 11 em diante com menos de 3 em média: 0 de 1680
- Chefes (fase 10 em diante) com menos de 5 em média: 0 de 228
- Chefes (fase 20 em diante) com menos de 5 mesmo no caminho mais fácil: 0 de 168

## Conferência por amostragem no motor real

108 fases, 400 partidas por robô em cada uma.

| Robô | Exato | Amostrado | Maior diferença numa fase |
|---|---|---|---|
| aleatorio | 2,9% | 2,8% | 0,84% |
| guloso | 7,3% | 7,2% | 4,2% |
| cuidadoso | 58,4% | 58,7% | 6,3% |
