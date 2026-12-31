# Decisões

## Dificuldade
- **Chance exata em vez de sorteio.** Quem saiu do pátio determina até onde a fila andou, então cada fase tem só alguns milhares de situações. O gerador monta esse mapa inteiro e calcula a chance de vitória de cada robô de forma exata, o que equivale a infinitas partidas. O relatório confere por amostragem no motor real.
- **Robôs só usam o que a jogadora vê.** Cores ocultas e flores fora da parte visível contam como desconhecidas. Como o cuidadoso precisa vencer uma fração mínima em toda fase, nenhuma depende de adivinhação.
- **Guloso mais esperto que o pedido.** Ele desconta as flores que já têm lugar nas vans estacionadas antes de escolher a cor. Assim a meta de derrotá-lo exige mais da fase.
- **Metas mais duras que as pedidas**, porque foram viáveis. Estão em `src/config/balanceamento.ts`; os números medidos, em `RELATORIO_FASES.md`.
- **Ritmo da dezena:** respiro na 1ª e na 5ª, intensas na 4ª, 7ª e 9ª, chefe na 10ª.
- **Limite de tempo só como segurança.** Um limite de tempo faria a mesma semente gerar fases diferentes em aparelhos diferentes. A regra normal é contar candidatas (até 500); o relógio (8 s) só entra em aparelho muito lento, e a fase inteira fica salva.
- **Canteiros fixos** dão os formatos de pátio depois da fase 100. Nenhuma van estaciona, passa ou aponta para eles.

## Regras
- Com a fila parada e todas as vagas ocupadas, a flor da frente nunca tem van; por isso "vagas cheias" equivale à primeira derrota do pedido.
- A vaga extra só é oferecida quando realmente tira da derrota (não ajuda se só restarem vans trancadas).

## Economia
- Os valores iniciais do pedido foram mantidos. Na simulação (`npm run economia`), quem usa todas as ajudas fica com 250 a 500 moedas se erra muito e perto de 1.300 na fase 50 se joga com atenção. A loja inteira custa 4.680, então ajuda e enfeite competem entre si.
- **Desafio do dia sem tentativas:** como a data define a fase, não dá para trocar por outra. Ela compra 3 ou continua de graça por metade do prêmio.
- **Zen:** todas as ajudas são livres, já que não há moedas em jogo.
- **Relógio:** presente e desafio só valem para uma data maior que a última recebida. Voltar o relógio não repete prêmio; adiantar rende um prêmio, mas depois bloqueia até a data real alcançar.

## Salvamento
- Duas cópias alternadas em IndexedDB e um espelho imediato em `localStorage`. O espelho existe porque o IndexedDB é assíncrono e poderia perder o último toque se o app fechasse no mesmo instante.
- Prêmio, moedas e avanço de fase são gravados na mesma mudança que a jogada vencedora.
