# Baús por raridade — consolidação e auditoria

Data: 2026-12-31. Executor: Muse. Branch
`correcao-v49-1-tamers-exploracao-templo` (base desta consolidação:
`faa80bb`). Sem merge, sem publicação; main do teste (`0d683d8`) e
principal `lrfsantos/tamadatchi` (`619bb1c`) conferidos intactos
antes do trabalho.

## Decisão definitiva aplicada

**Todos os baús têm exatamente o mesmo loot atual**, independente
da categoria visual. A proposta anterior de tabelas por categoria
(multiplicadores, chances e XP por categoria, permanentes em baú)
**não foi implementada e está descartada** nesta etapa. Categoria
é identidade visual e suporte de dados.

Loot único (`js/rules.js` `chestReward(floor, hasCharm, rng)` — a
função nem recebe categoria, então não há onde um multiplicador se
esconder):

- moedas `chestCoins`: base 18–40 × (1 + 0,12 × andar), ×1,25 com
  amuleto;
- 45% de item, poção ou fruta 50/50;
- +5 XP.

Nenhuma chance, quantidade, XP ou recompensa foi alterada em
relação ao jogo anterior aos baús por raridade. O log só nomeia a
categoria ("Baú Raro! +N moedas…").

## O que já estava implementado e foi preservado

- Registro `map.chests` com `id/x/y/opened` + `category`
  (comum/raro/lendario/secreto) e `orientation` (frente, costas,
  esquerda, direita, frente34-dir, frente34-esq) em `js/baus.js`.
- 48 sprites (4×6×fechado/aberto) recortados do PNG original
  transparente, canvas 128×128 base alinhada, WebP em módulo
  preguiçoso `js/sprites-baus.js` (~376KB, fora do boot/precache,
  fallback procedural enquanto baixa), chaves
  `bau_<categoria>_<orientação>_<estado>`. Nenhum espelhamento.
- Distribuição: normais = comum; laterais do salão = raro; atrás
  do trono = lendário selado até `FINAL_DEFEATED`; secreto só
  suporte, **nenhum colocado**. Nenhum baú novo espalhado.
- Interação ao pisar no tile dentro de `transact` (E2/Web Locks),
  colisão e retry idempotente com o resultado capturado (sem novo
  sorteio) preservados.

## O que a auditoria corrigiu

1. **Loot nomeado e travado por teste**: o sorteio que vivia solto
   no `app.js` virou `chestReward` em `rules.js` com constantes
   `CHEST_ITEM_CHANCE = 0,45` e `CHEST_XP = 5`, mesmos valores e
   mesma ordem de sorteio (moedas → item → tipo). O retry usa o
   `xp` capturado (fallback 5 para intenção antiga).
2. **Claim único explícito** (`claimChest` em `baus.js`): primeira
   abertura marca `opened/openedAt` e retorna `true`;
   reinteração, retry ou chamada simultânea sobre o mesmo registro
   retorna `false` e não concede nada. Usado no movimento e no
   retry. A serialização entre abas continua sendo o `transact`.
3. **Normalização no restore**: `restoreDungeonRun` normaliza
   categoria/orientação de cada baú (save antigo sem os campos, ou
   com valor inválido, vira comum/frente) sem tocar
   `opened`/posição/selo. Antes o default era só de leitura.
4. **Upgrade do salão robusto**: `ensureThroneHall` agora corrige
   categoria/orientação inválidas dos baús laterais/trono em save
   antigo (antes `??=` preservava valor inválido), sem duplicar
   nem resetar baú aberto.
5. **Hierarquia conceitual registrada**: `CHEST_RARITY_ORDER =
   [comum, raro, lendario, secreto]` em `baus.js`, só a ordem —
   nenhum percentual, tabela ou regra do futuro sistema de
   raridade de itens foi inventado ou implementado.
6. Comentários que diziam "loot até a proposta ser aprovada"
   atualizados para a decisão definitiva.

## Compatibilidade com saves antigos

- Baú sem `category`/`orientation`: comum/frente, sem migração e
  sem reset de save.
- `opened`/`openedAt`/`lockedUntil`/`zone` preservados na
  normalização, no upgrade do salão e no serialize→restore.
- Baú já aberto continua aberto e não concede recompensa de novo
  após recarregar (teste cobre serialize→restore→claim).
- Categoria/orientação persistem no mapa serializado como os
  demais campos do baú.

## Arquitetura para o futuro (sem implementar)

Categoria do baú e raridade do item estão separadas: a categoria
vive no registro do baú (`baus.js`), o loot vive em um único ponto
(`rules.js` `chestReward`). Quando o sistema de raridade de itens
for aprovado (percentuais, tabelas, itens por raridade, regra de
substituição e compensação ainda **não definidos**), ele entra
como parâmetro novo nesse ponto único, com a hierarquia
secreto > lendário > raro > comum já registrada. Itens secretos
não serão necessariamente exclusivos do baú secreto — decisão
registrada, valores pendentes de design.

## Arte auditada

Prancha dos 48 sprites: `evidencia-baus/prancha-48-baus.svg`
(nesta branch). Verificação automática de todos os quadros:
128×128, alfa real 0–255 (sem fundo preto residual), base
alinhada (bbox termina em y=123 em todos), hashes todos
distintos, aberto ≠ fechado em todas as 24 combinações
(diferença média de pixel entre 14,5 e 44,5; a menor é
secreto/costas). Inspeção visual da prancha: quatro identidades
claras (madeira / azul-ciano / dourado-roxo / pedra com runas),
orientações coerentes, sem cortes nem deformação.

Limitações visuais que permanecem:

- "Costas aberto": a tampa aparece atrás do corpo e lê quase como
  fechado (é a arte da folha). Mitigação já existente: aberto fica
  apagado (alpha 0,82) e sem o brilho ✦ de interagível.
- Vistas laterais são mais altas que a frontal no canvas (bbox
  topo y=7 contra y=21–23), herdado da folha; no tile o baú
  lateral parece mais alto. Não corrigido para não redesenhar a
  arte aprovada — decisão do diretor se incomodar no aparelho.
- Leitura em tamanho de tile no Motorola não testada (branch não
  publicada).

## Testes

`tests/baus-raridades.mjs` expandido (7 blocos): registro/48
sprites; default/normalize; distribuição declarada (secreto nunca
automático, lendário selado); upgrade de save antigo sem
duplicar/resetar; **loot idêntico nas 4 categorias** (mesma
sequência de rng ⇒ mesmo resultado em andares 1–3, com/sem
amuleto; fronteiras 0,45 e 50/50; ausência de
tabela/multiplicador no código); claim único + persistência
serialize→restore; selo abre só em `FINAL_DEFEATED` (não em
NORMAL_DEFEATED/TRANSFORMATION/RAGE_ACTIVE) e nunca refechar.
`tests/test-baseline.mjs` ajustado só na asserção que procurava o
texto antigo `chest.openedAt = Date.now()` (agora `claimChest`).

Suíte completa Node: **22/22 verde**. Não testado:
Motorola/navegador real/PWA (branch não publicada), FPS, leitura
visual no aparelho. Chamadas simultâneas entre abas dependem do
`transact`/Web Locks já testado nas suítes de integração; o claim
único sobre o mesmo registro é testado diretamente.
