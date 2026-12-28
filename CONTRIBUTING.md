# Como contribuir — ambiente de teste (inclusive com outras IAs)

Este é o repositório de **teste** (`lrfsantos/tamadatchitst`). O projeto
principal é `lrfsantos/tamadatchi`: nada daqui altera, importa save ou
apaga cache dele. Promoção ao principal só com aprovação do dono/auditoria.

Este projeto foi feito para ser trabalhado por várias IAs e pessoas ao mesmo tempo,
a partir deste repositório. Para não quebrar o jogo nem o trabalho dos outros:

## Antes de começar

1. Leia o [README.md](README.md) (visão, estrutura e roadmap).
2. Rode o jogo localmente: `python3 -m http.server 8000` → `http://localhost:8000`.
3. Rode os testes: `node tests/smoke.mjs`, `node tests/fase0.mjs` e
   `node tests/test-baseline.mjs` e `node tests/integration-battle.mjs`
   (precisam passar antes e depois).

## Regras do projeto

- **Monstros originais sempre.** Nada de personagens, nomes, arte, música ou textos
  de Digimon, Kingdom Hearts, Pokémon ou qualquer franquia. Inspiração de clima pode;
  cópia, não.
- **Sem build e sem dependências.** HTML/CSS/JS puro, módulos ES. O jogo precisa
  abrir no GitHub Pages e funcionar offline (PWA).
- **Estrutura modular:** dados em `js/data.js`, desenho em `js/art.js`, masmorra em
  `js/dungeon.js`, regras puras em `js/rules.js`. Não crie um arquivo gigante novo.
- **Save compatível:** o progresso fica em `localStorage` (`umbra-pals-test-save-v1`, separado do
  projeto principal — nunca importar o save de produção).
  Se mudar o formato, migre o save antigo em vez de apagar o progresso do jogador.
- **Service worker isolado:** o cache usa o namespace `umbra-pals-test-`
  (ex.: `umbra-pals-test-v16`). Ao publicar, suba a versão dentro desse
  namespace. A limpeza só apaga caches `umbra-pals-test-*` antigos — nunca
  caches do projeto principal, que divide a mesma origem `github.io`.
- **Premium sem pagamento real** até o dono decidir: a vitrine é só visual.
- **Celular primeiro:** alvos de toque grandes, funciona em tela estreita e com as
  setas na tela; teclado é bônus, não requisito.

## Fluxo de trabalho

1. Uma branch por tarefa (`feat/...`, `fix/...`), commits pequenos e descritivos.
2. Descreva no PR: o que mudou, como testou (testes + abrir o jogo e jogar o fluxo
   afetado) e qualquer decisão de design.
3. Não misture refatoração grande com funcionalidade nova no mesmo PR.
4. Se a tarefa for do roadmap (história, online, monetização), abra/comente uma
   issue antes para alinhar o desenho com o dono do projeto.

## Ideias boas para pegar (do roadmap)

- Nova linha de monstro original (dados + desenho procedural + evoluções).
- Tema novo de masmorra (cores/paredes) por faixa de andares.
- Eventos do lar (visita, doença leve, aniversário do monstro).
- Capítulo 1 da história: mapa desenhado à mão usando o mesmo render 2.5D.
- Sons gerados por código (WebAudio), sem arquivos de áudio de terceiros.
