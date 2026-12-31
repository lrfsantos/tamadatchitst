# RELATÓRIO V49.1 — Tamers, apresentação, companheiros, exploração e Templo Esquecido

Data: 2026-12-31. Executor: Muse. Autorização do diretor: implementar na
branch, sem merge, sem publicar. Draughen em pé em frente ao trono (decisão
dele, sem arte nova).

## A. Identificação
- Repo: `lrfsantos/tamadatchitst` (teste). Principal `lrfsantos/tamadatchi`
  intocado (`619bb1cc21b587359029e599f3a53422aabb8218`, conferido antes).
- Branch de trabalho: `correcao-v49-1-tamers-exploracao-templo`, a partir de
  `implementacao-v49-tamers` (`e27779b76b9d50a6dcda8e79b2a42040a1d78726`,
  confirmado antes de alterar). Main do teste em `0d683d8`, não alterada.
- Versão/cache: `?v=491` (query inteira; `?v=49.1` quebrava o strip dos
  testes), cache `umbra-pals-test-v49.1`.
- Arquivos alterados: `index.html`, `style.css`, `sw.js`, `js/animacao.js`,
  `js/app.js`, `js/art.js`, `js/boss.js` (só query de versão), `js/dungeon.js`,
  `js/economy.js` (só query), `js/expedition.js`, `js/registry.js`,
  `js/rules.js` (só query), `js/tamer.js`, `js/vigia.js`,
  `tests/cripta-v46.mjs`, `tests/tamers-v49.mjs`, `tests/test-baseline.mjs`
  (asserções de versão/tela), novos `tests/tamers-v49-1.mjs`,
  `tests/orientacao-v49-1.mjs`, `tests/minimapa-templo-v49-1.mjs` e este
  relatório.

## B. Correções por fase
1. **Cache por gênero**: `createFrameAnimator` ganhou `cacheNamespace`;
   Tamer usa o gênero como namespace — frames de mesmo nome
   (`01-idle_frente_01`) não colidem entre masculino/feminina. Troca sem
   reiniciar, nas três telas (mesmo tocador por contexto).
2. **Ação uma vez por evento**: `play(name,{token})`; mesmo token nunca
   reinicia (nem após terminar, mesmo com estado externo ativo), token
   novo do mesmo tipo executa. Ligado: batalha (token do fx), carinho no
   lar (token da pose), abrir baú (token por abertura).
3. **Orientação de batalha**: classificação visual folha a folha em
   `CHAR_ORIENTATION` (frente/costas/esquerda/direita/3-4 esq/3-4 dir por
   vista e pose). Achado: nenhum sprite de batalha é de costas; o erro era
   o registro genérico `faces=RIGHT` — o Olhudo (`olho`) encara 3/4 para a
   ESQUERDA e era espelhado para longe do jogador. `battleFlip` só espelha
   sprite que já encara um lado; frontal/costas nunca espelham.
   `battleOrientation(monstro, animação, lado)` retorna
   `{key, faces, flip, facesAfter, fallback, limitation, notes}`.
   Vigia/Draughen: Rage e transformação nunca espelham (chifre quebrado
   preservado — combo/dash/hit_reaction eram espelhados e trocavam o
   chifre de lado); Normal walk/hurt frontais não espelham mais, fuga
   corre para longe; feliz do Rage usa energy_pulse_front. Linhagem do
   jogador fugindo espelha para correr para longe do inimigo.
   Limitações: olho/capuz_chifres/cachorro_fogo/boneca_capuz não têm
   poses — batalha usa frente34 com avanço/brilho (declarado em
   `ORIENTATION_LIMITATIONS`); espelho troca detalhe assimétrico do
   olho (zíper) e boneca_pano (coração) quando aplicado.
4. **Escala/posição do Tamer**: `TAMER_SCALE` lar 0,55 / masmorra 0,60 /
   batalha 0,50 da altura da criatura (faixas da spec). Lar: composição de
   dupla, Tamer lateral menor e separado, x responsivo. Batalha: atrás,
   menor. Masmorra: escala no desenho da exploração.
5. **Companheiros**: menu → Companheiros lista ativo + roster (nome,
   estágio, nível), troca via `swapRosterMonster()` dentro de
   `transact("swap-companion")`, bloqueada durante batalha (botão
   desabilitado + aviso), persiste e reflete lar/masmorra/batalha.
   Sem equipe múltipla.
6. **Piso do salão**: material único opaco — textura de veios integrada
   ao piso alinhada à grade (período 2 tiles); removidos overlay
   translúcido, tinta e eixo luminoso. Fallback: pedra discreta opaca.
   Só visual; colisão/mapa intactos.
7. **Minimapa**: `buildMinimap(map, player, opts)` puro sobre
   `discovered`/`visibleTiles` — unknown nunca revela kind/baú/chefe;
   chefe só descoberto e não derrotado. UI: botão Minimapa na masmorra,
   canvas compacto expansível/recolhível, desenho via `drawMinimap`.
8. **3º andar**: dentro da geometria atual (salão 17×8, 137 tiles
   `boss_room`, id `masmorra_inicial` intacto). Aproximação com braseros
   flanqueando o eixo + incrustação plana de latão; 2 baús laterais
   acessíveis antes do chefe (sistema/recompensa existentes);
   Draughen em pé em (10,3) orientado ao jogador, trono sólido atrás;
   2 baús atrás do trono com selo espectral bloqueando acesso até
   `FINAL_DEFEATED`/`REWARD_RESOLVED` — `syncThroneGate` nunca refecha,
   idempotente, persiste no mapa; `ensureThroneHall` migra save antigo
   sem duplicar/resetar baú aberto. Quantidade mínima declarada:
   `BOSS_HALL_CHESTS={side:2, behindThrone:2}` (proposta, não
   balanceamento aprovado). Recompensas do chefe inalteradas
   (260/210, 78/63, pedra 10% pós-Rage, tabela v48).

## C. Persistência
- Nenhum campo novo de save do jogador. Mapa ganha estruturas/baús do
  salão e `throneGateUnlocked` (persistido no mapa da expedição).
- Saves antigos: gênero default masculino preservado; roster intacto;
  3º andar antigo recebe trono/selo/baús via `ensureThroneHall`; chefe já
  derrotado abre o selo na renderização. Sem duplicar recompensa
  (baú aberto persiste; gate idempotente; idempotência do chefe intacta).

## D. Testes
- Automatizados (Node): suíte completa **21/21 arquivos verdes**,
  incluindo 3 novos (cache/token/escala/troca; orientação; minimapa/
  piso/templo). `node --check` nos módulos alterados.
- Inspeção estática/visual: classificação de orientação folha a folha;
  piso/minimapa via recorder de canvas nos testes.
- Navegador real: NÃO testado. Motorola: NÃO testado (é o teste do
  diretor após autorizar publicar). Responsividade: só por construção
  (x responsivo, canvas com max-width) — sem validação em aparelho.

## E. Pendências/limitações
- Poses ausentes (olho, capuz, cachorro de fogo, boneca de capuz):
  frente34 + avanço/brilho; arte nova é decisão do diretor/artista.
- Draughen sentado não existe; em pé em frente ao trono (decisão dele).
- Quantidade de baús do salão (2+2) é mínimo declarado, aguardando
  balanceamento da auditoria/diretor.
- Baús selados aparecem no minimapa se o tile foi descoberto (selo
  bloqueia acesso, não existência).
- Calibração fina de escala/posição só fecha no aparelho real.

## F. Integridade Git
- Principal não alterado. Main do teste não alterada (sem merge).
- Sem publicação/deploy. Push só da branch de trabalho.
- Cadeia v44–v49 preservada; nenhum histórico reescrito, nenhuma branch
  apagada.
