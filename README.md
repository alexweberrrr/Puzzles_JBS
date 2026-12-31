# Puzzles JBS

Um puzzle de floricultura para celular: tire as vans do pátio na ordem certa para receber as flores da fila. Funciona sem internet depois da primeira abertura.

## Jogar

Depois de publicado: `https://alexweberrrr.github.io/Puzzles_JBS/`

- **iPhone:** abra no Safari, toque em Compartilhar e em “Adicionar à Tela de Início”.
- **Android:** abra no Chrome, toque nos três pontinhos e em “Instalar app”.

Instale antes de começar: no iPhone, o progresso do navegador pode não ir para o app instalado.

## Editar os bilhetes pelo celular

1. No GitHub, abra `src/conteudo/bilhetes.ts` e toque no lápis.
2. Troque só o que está entre as crases (`` ` ``). Pode usar aspas, apóstrofo, emoji e pular linha. A mensagem de abertura fica no mesmo arquivo.
3. Toque em “Commit changes”. Em alguns minutos o jogo se atualiza sozinho; se algo quebrar, a versão anterior continua no ar.

> **O site é público.** Qualquer pessoa com o link pode jogar e ler os bilhetes, e o texto também aparece neste repositório. Não escreva nada que não possa ser visto por outros.

## Publicar

1. Uma vez só: **Settings > Pages > Build and deployment > Source: GitHub Actions**.
2. Faça o merge na `main`. O GitHub testa, monta e publica. Se um teste falhar, nada é publicado.

## Desenvolver

```sh
npm install
npm run dev        # jogo local
npm test           # regras, economia, gerador e salvamento
npm run test:e2e   # joga pela tela, no build de verdade
npm run fases      # gera 2.160 fases e refaz RELATORIO_FASES.md
npm run fases -- 420 dificil   # o mesmo para outro nível (ou tranquila)
npm run gigantes   # mede os pátios do Impossível e do desafio do dia
npm run economia   # simula moedas
```

Números de dificuldade e moedas: `src/config/balanceamento.ts`. Tela de teste: 7 toques na versão, em Ajustes.

## APK no futuro, com Capacitor

O jogo já é uma pasta estática com caminhos relativos. Num computador com Android Studio:

```sh
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Puzzles JBS" br.exemplo.puzzlesjbs --web-dir dist
npm run build && npx cap add android && npx cap sync
npx cap open android   # Build > Generate Signed App Bundle / APK
```

O app do Capacitor guarda o progresso separado: use “Copiar progresso” e “Trazer progresso”.
