# Decisões

## Dificuldade
- **Chance exata em vez de sorteio.** Quem saiu do pátio determina até onde a fila andou, então cada fase tem só alguns milhares de situações. O gerador monta esse mapa inteiro e calcula a chance de vitória de cada robô de forma exata, o que equivale a infinitas partidas. O relatório confere por amostragem no motor real.
- **Robôs só usam o que a jogadora vê.** Cores ocultas e flores fora da parte visível contam como desconhecidas. Como o cuidadoso precisa vencer uma fração mínima em toda fase, nenhuma depende de adivinhação.
- **Guloso mais esperto que o pedido.** Ele desconta as flores que já têm lugar nas vans estacionadas antes de escolher a cor. Assim a meta de derrotá-lo exige mais da fase.
- **Metas mais duras que as pedidas**, porque foram viáveis. Estão em `src/config/balanceamento.ts`; os números medidos, em `RELATORIO_FASES.md`.
- **Ritmo da dezena:** respiro na 1ª e na 5ª, intensas na 4ª, 7ª e 9ª, chefe na 10ª.
- **Limite de tempo só como segurança.** Um limite de tempo faria a mesma semente gerar fases diferentes em aparelhos diferentes. A regra normal é contar candidatas (até 500); o relógio (8 s) só entra em aparelho muito lento, e a fase inteira fica salva.
- **Canteiros fixos** dão os formatos de pátio depois da fase 100. Nenhuma van estaciona, passa ou aponta para eles.

## Dificuldade à escolha
- Três níveis: Tranquila, Normal e Difícil. A **Normal é a dificuldade original**, com as mesmas fases de antes; quem já jogava continua nela.
- A pergunta é o primeiro cartão do tutorial, com a Normal marcada. Depois, fica em Ajustes.
- As fases 1 a 3 são iguais em todos os níveis, e o desafio do dia também, para continuar o mesmo para todo mundo. O zen segue a escolha.
- Trocar o nível refaz só uma fase em que ela ainda não mexeu. Uma fase começada, perdida ou sem tentativas continua, para a troca não virar fuga da derrota.
- Moedas e conquistas não mudam com o nível: escolher a Tranquila não é castigo.
- Cada nível tem metas próprias em `src/config/balanceamento.ts` (`NIVEIS`) e relatório próprio.

## Imagem corrompida num celular real
- Uma captura mostrou linhas e chuvisco no topo da tela de jogo, com o resto certo: é a placa de vídeo do aparelho falhando ao redesenhar aquela faixa. O defeito não foi reproduzido aqui.
- O jogo animava cada flor da fila e cada porta em separado, criando dezenas de camadas gráficas por jogada. Agora deslizam as duas fileiras inteiras, e portas e flores embarcadas são pintadas junto com a van.
- Na mesma fase, com as mesmas cinco jogadas: de 149 para 40 camadas criadas, e pico de 34 para 15.

## Pátios gigantes: modo Impossível e desafio do dia
- O **desafio do dia** tem de 25x25 a 35x35, com o lado sorteado pela data. O **modo Impossível** começa em 15x15 e cresce 1 de lado a cada 2 níveis, até 35x35. Ele abre na fase 4, logo depois do tutorial.
- "Impossível" é só o nome: todo pátio é reproduzido até a vitória no motor real antes de ser aceito, sem ajuda.
- A Jornada não mudou: mesmas fases, mesmos tamanhos.
- Num celular, 35 casas dão menos de 10 px cada. Por isso o pátio gigante **rola e aproxima** dentro da própria área, exceção ao "sem rolagem na tela de jogo". O zoom só muda quando ela pede, por pinça ou botão. De longe, o toque vale para a van mais próxima do dedo. (Antes o toque aproximava sozinho; o dono pediu para tirar.)
- O mapa completo de situações só cabe até 28 vans. Nos gigantes os robôs jogam partidas sorteadas com semente, então as taxas são **estimadas** (`npm run gigantes`, em RELATORIO_GIGANTES.md). A solução provada fica guardada com a partida: a dica segue por ela e, se a jogadora saiu do caminho, procura outra saída ou diz quantas jogadas voltar, sem cobrar.
- O desafio mira pelo menos 60% para quem planeja, porque são cerca de 100 vans e um erro cedo custa a rodada inteira. 
- O **Impossível** foi refeito porque a primeira versão saiu fácil: 4 vagas (às vezes 3), 7 a 8 cores, mais vans e pátio mais preso. Só entra pátio em que o robô guloso não vence, o cuidadoso vence no máximo 1 em 12 partidas da triagem e uma busca com 20 partidas simultâneas não acha a saída.
- Desfazer custa 10 no desafio do dia, porque o erro costuma estar várias jogadas atrás. No Impossível custa os 25 normais.
- Prêmios: 150 no desafio (era 80) e 200 por nível do Impossível. Ficar sem tentativas no Impossível dá direito a outro pátio do mesmo nível, sem perder nada.
- A escolha de dificuldade não vale para os gigantes.
- O histórico de uma partida gigante é gravado em forma compacta. O formato antigo continua sendo lido.

## Maratona, Relâmpago e Doca pequena
- Ficam com o Zen na tela "Mais modos", porque a tela inicial não comporta seis botões em 360x640. Abrem nas fases 6, 8 e 12.
- **Maratona:** 3 chances para a corrida inteira, e não por pátio. Não dá para comprar chances: o recorde perderia o sentido. A cada 5 pátios ela recupera uma e ganha 60 moedas a mais.
- **Relâmpago:** usa pátios folgados, porque a pressão vem do relógio. O tempo só anda com a partida na tela, e fechar o jogo não o devolve. São 10 s mais 7 s por van, caindo até 4 s por van. Esses tempos são estimativa minha, não foram medidos com pessoas.
- **Doca pequena:** sempre 3 vagas e sem vaga extra, para a dificuldade vir só do plano.
- A Maratona segue a dificuldade escolhida; os outros dois têm medida própria.
- **Loja:** duas prateleiras novas, toldos e festa da vitória. Nada do que se compra muda a cor ou a silhueta das vans e das flores.
- São 50 conquistas. As novas também valem para o que ela já fez antes.

## Regras
- Com a fila parada e todas as vagas ocupadas, a flor da frente nunca tem van; por isso "vagas cheias" equivale à primeira derrota do pedido.
- A vaga extra só é oferecida quando realmente tira da derrota (não ajuda se só restarem vans trancadas).

## Economia
- Os valores iniciais do pedido foram mantidos. Na simulação (`npm run economia`), quem usa todas as ajudas fica com 250 a 500 moedas se erra muito e perto de 1.300 na fase 50 se joga com atenção. A loja inteira custa 4.680, então ajuda e enfeite competem entre si.
- **Desafio do dia sem tentativas:** como a data define a fase, não dá para trocar por outra. Ela compra 3 ou continua de graça por metade do prêmio.
- **Zen:** todas as ajudas são livres, já que não há moedas em jogo.
- **Relógio:** presente e desafio só valem para uma data maior que a última recebida. Voltar o relógio não repete prêmio. Se ele esteve adiantado mais de um dia, a data guardada volta para hoje, para os prêmios não sumirem por meses. Sem servidor não há como impedir quem adianta o relógio de propósito; como não há dinheiro real, é aceitável.

## Salvamento
- Duas cópias alternadas em IndexedDB e um espelho imediato em `localStorage`. O espelho existe porque o IndexedDB é assíncrono e poderia perder o último toque se o app fechasse no mesmo instante.
- Prêmio, moedas e avanço de fase são gravados na mesma mudança que a jogada vencedora.
- Se o espelho estiver ausente ou estragado, todas as cópias são refeitas a partir da melhor na abertura.
- **Uma aba por vez.** Abrir o jogo em outra janela pausa a anterior, que para de gravar.
- O código de backup (`JBS1.…`) é comprimido e tem soma de verificação. Trazer um código substitui o progresso atual, depois de mostrar os dois lado a lado.

## Modos e presente
- O desafio do dia abre na fase 4, depois do tutorial, e é o mesmo para qualquer pessoa na mesma data.
- O zen usa a dificuldade de respiro da faixa em que ela está.
- Conquistas ganhas ao vencer aparecem no cartão de vitória, para nenhum aviso cobrir a fila.
- O perfil de teste fica em `sessionStorage`: ao fechar o app, volta sozinho para o progresso real.

## Interface
- DOM, SVG e CSS, sem framework nem canvas: dá acessibilidade de graça e o pacote inicial ficou perto de 50 kB comprimidos, mais as fontes.
- Toques durante a animação entram numa fila de até 3. A animação inteira de uma jogada dura no máximo 0,88 s, ou metade no modo rápido.
- A versão nova do app espera: só oferece “Atualizar” na tela inicial.
- Fontes livres (licença OFL) empacotadas no app: Caprasimo, Nunito e Caveat.

## Testes e publicação
- Os testes de ponta a ponta rodam no build de verdade, em subpasta, e tocam na tela. As respostas certas vêm do solucionador do projeto; o jogo não tem atalho para testes.
- O teste jogador da revisão perdeu 6 vezes na fase 7 e 10 seguidas na 10 e na 64 jogando só pela cor da fila, o que confirma que planejar é necessário.
- No GitHub, um teste pode repetir até 2 vezes por oscilação da máquina. Localmente, nenhuma repetição.
