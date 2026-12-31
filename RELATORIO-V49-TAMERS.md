# RELATÓRIO V49 — TAMERS JOGÁVEIS (para auditoria)

Data: 2026-12-31. Executor: Muse. Diretor autorizou explicitamente
publicar no jogo de teste para testar no Motorola ("já bora colocar
tudo isso aí no jogo e me dar um link pra testar").

## Onde procurar

- Repo de teste: `lrfsantos/tamadatchitst`, branch `main`
  (merge `c9447d3da7f677fd5b6aec1ce8f89d222a229b70`, PR #2).
- Branch da implementação: `implementacao-v49-tamers`
  (head `e27779b76b9d50a6dcda8e79b2a42040a1d78726`).
- Este arquivo: `RELATORIO-V49-TAMERS.md` na raiz da `main` do teste.
- Jogo de teste: https://lrfsantos.github.io/tamadatchitst/
- Principal `lrfsantos/tamadatchi@main` intocado:
  `619bb1cc21b587359029e599f3a53422aabb8218` (conferido antes e depois).

## Base e aviso de auditoria pendente

A v49 foi construída sobre a branch `correcao-v48-1-nome-templo`
(head `f1805a5612893750543c5b4c7f1b85c42cffb114`). A `main` do teste
estava na v43 (`071704f`). **Publicar a v49 na main do teste trouxe
junto toda a cadeia v44 → v45 → v45.1 → v46 → v46.1 → v48 → v48.1,
que ainda NÃO passou por auditoria independente.** Foi decisão do
diretor publicar para testar no aparelho; a auditoria dessa cadeia
continua pendente e este relatório não a substitui.

## Escopo entregue (só apresentação, nenhuma mecânica nova)

1. **Escolha do Tamer** (masculino/feminina) em Configurações
   ("Seu Tamer", botões Tamer (ele)/(ela), `aria-pressed`, texto do
   atual). Persistida em `S.tamer` via `transact("choose-tamer")`
   (mesma disciplina E2/Web Locks do resto do save). Save antigo sem
   o campo: `normalizeState` aplica `normalizeTamerChoice` → default
   `"masculino"`; valor inválido também cai no default. Jogo novo já
   nasce com `tamer: "masculino"`. Trocável a qualquer momento, sem
   custo e sem efeito em regras.
2. **Lar**: Tamer ao lado do monstro, idle de frente; ao fazer
   carinho, animação "examinar".
3. **Masmorra**: substitui o bonequinho placeholder (elipses) atrás
   do monstro. Idle/andar/correr nas 4 direções com os quadros reais
   (frente/costas/direita/esquerda mapeados da vista 2.5D existente:
   frente34→direita, frente34-esq→esquerda). Segurar a seta (passos
   repetidos <280ms) usa a animação de correr; toque único anda.
   Troca de direção dispara a folha de viradas quando existe
   (frente↔costas, esquerda↔direita; frente→lateral não tem folha e
   não foi inventada). Abrir baú dispara "abrir-bau" por ~0,85s.
4. **Batalha**: Tamer atrás do próprio monstro comandando — ataque
   "comandar", especial "invocar", dano "dano", feliz/vitória
   "vitoria", fuga "correr-esquerda", senão idle virado para o
   inimigo. Só apresentação; nenhum número de combate mudou.
5. **Compensações aceitas pelo diretor** (ressalvas das folhas):
   idle e andar frente/costas têm quadros quase cópias → balanço
   vertical de 1–2px no ritmo (`tamerBobPx` em `js/tamer.js`); escala
   já normalizada no corte (canvas 320×400, baseline alinhada).

## Arquivos / módulos

- Novo `js/tamer.js`: ids/labels, `normalizeTamerChoice`, definições
  das 29 animações (116 quadros/gênero), mapeamento de direção,
  viradas, balanço, carregamento preguiçoso por gênero e tocador
  (reusa `createFrameAnimator` de `js/animacao.js`, canvas sem
  suavização, âncora na base).
- Novos módulos de sprites (WebP transparente 160×200 em data URI,
  import dinâmico só do gênero escolhido, fora do boot e do precache
  do service worker):
  - `js/sprites-tamer-masculino-a.js` (64 quadros idle/andar/correr, ~680 KB)
  - `js/sprites-tamer-masculino-b.js` (52 interação/emoções/magia/viradas, ~528 KB)
  - `js/sprites-tamer-feminina-a.js` (64 quadros, ~741 KB)
  - `js/sprites-tamer-feminina-b.js` (52 quadros, ~575 KB)
  - Total ~2,5 MB no repo; o aparelho baixa só o gênero escolhido
    (~1,2–1,3 MB), e só quando o Tamer aparece.
- `js/app.js`: import, normalização, escolha nas Configurações,
  desenho no lar/batalha, opções para a masmorra (gênero, correndo,
  ação do baú).
- `js/dungeon.js`: tocador do Tamer na exploração, viradas, balanço;
  placeholder removido (fallback é só sombra enquanto carrega —
  nunca outro personagem).
- `index.html`: cartão "Seu Tamer" nas Configurações.
- `style.css`: `.btn.selected`.
- Versão/cache: `?v=49` em código/HTML e cache
  `umbra-pals-test-v49` (`js/tamer.js` entrou no precache; os módulos
  de sprites do Tamer NÃO).
- Testes ajustados só onde a versão/módulo novo exige: listas de
  cópia de `js/` ganharam `tamer.js`, asserções de versão v48→v49 e o
  marcador do treinador no teste de oclusão (placeholder virou sombra
  de carregamento). Nenhuma asserção de regra foi afrouxada.
- Vigia/linhagem: nada duplicado — os 358 sprites já estavam no jogo
  desde a v42.

## Testes rodados (Node, suíte completa)

18/18 arquivos verdes, incluindo o novo `tests/tamers-v49.mjs`
(116+116 quadros presentes e não vazios nos módulos, default de save
antigo, direções/viradas, balanço só onde deve, escolha via transact,
sprites fora do precache, cache v49):

```
OK tests/arte-colisao-v46-1.mjs
OK tests/cripta-v46.mjs
OK tests/fase0.mjs
OK tests/fase1a-e2.mjs
OK tests/fase1a-persistencia.mjs
OK tests/fase1a.mjs
OK tests/fase1b.mjs
OK tests/idempotencia-xp-v45-1.mjs
OK tests/integration-battle.mjs
OK tests/integration-tabs.mjs
OK tests/masmorra-v44.mjs
OK tests/pedra-linhagem.mjs
OK tests/progressao-v45.mjs
OK tests/recompensas-v48.mjs
OK tests/smoke.mjs
OK tests/tamers-v49.mjs: tamers-v49: OK (116+116 quadros, escolha, balanço, precache)
OK tests/test-baseline.mjs
OK tests/vigia-chefe.mjs
PASS=18 FAIL=0
```

`node --check` limpo em todos os `js/*.js` e `sw.js`. Arquivos
conferidos na `main` do teste via API do GitHub (index, sw, tamer.js
e módulo de sprites presentes e não vazios). A página do Pages
respondeu HTTP 200 na verificação; o conteúdo servido não foi
extraível pela ferramenta de leitura — a confirmação visual da v49
no aparelho é do teste do diretor.

## Não testado

- Motorola/navegador real/PWA (teste do diretor, roteiro entregue).
- Desempenho/FPS com os módulos novos e troca de gênero com o outro
  módulo ainda não baixado (deve baixar na hora e aparecer).
- Leitor de tela nos botões novos (só `aria-pressed`/grupo rotulado).

## Decisões tomadas sozinho pelo executor

- Escolha nas Configurações (não na tela inicial) para não mexer no
  fluxo de criação; default masculino em save antigo/novo.
- Correr = segurar a seta (sem botão novo nem mudança de velocidade
  de movimento; só a animação muda).
- Tamer também no lar e na batalha (ganchos naturais, só desenho).
- Quadros reduzidos 320×400 → 160×200 WebP q82 (mesmo espírito dos
  módulos do Vigia); originais preservados fora do repo.
- Virada frente→lateral sem folha: troca direta, sem inventar quadro.

## Riscos

- Cadeia v44–v48.1 publicada no teste sem auditoria independente
  (acima) — se a auditoria reprovar algo, a correção entra por cima.
- ~1,2–1,3 MB de download na primeira aparição de cada gênero;
  em rede lenta o Tamer demora a aparecer (sombra no lugar, jogo não
  trava).
- Cache antigo no aparelho pode servir v43 até o service worker
  atualizar; fechar abas velhas e reabrir o link resolve.
