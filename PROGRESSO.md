# Progresso

| Etapa | Estado |
|---|---|
| 1. Motor e testes | pronto |
| 2. Gerador, solucionador e robôs | pronto |
| 3. Calibração (2.160 fases, `RELATORIO_FASES.md`) | pronto |
| 4. Interface | pronto |
| 5. Economia e salvamento | pronto |
| 6. Presente (bilhetes, envelope, álbum, abertura) | pronto |
| 7. Acabamento (arte, som, animação) | pronto |
| 8. Offline (service worker, manifest, ícones) | pronto |
| 9. Testes de ponta a ponta e três revisões | pronto |
| 10. Publicação (Actions, pull request) | pronto; falta ativar o Pages e fazer o merge |

**Próximo passo (só o dono do repositório pode):** Settings > Pages > Source: GitHub Actions, depois merge do pull request.

## Conferido
- Testes unitários e de ponta a ponta: `npm test` e `npm run test:e2e`.
- Desempenho no Chromium com CPU 4 vezes mais lenta: 16,7 ms por quadro na mediana e em 95% deles, numa fase 64; nenhuma tarefa acima de 50 ms.
- Primeira abertura em rede de 1,6 Mbit/s: 1,2 s. Reabertura: 0,13 s.
- Telas olhadas em 360x640, 390x844 e 430x932.

## Não conferido
- Aparelhos reais (Android e iPhone), Safari, som e vibração de ouvido e na mão.
