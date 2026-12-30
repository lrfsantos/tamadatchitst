# UMBRA PALS v44 — Relatório Prompt Mestre (nova masmorra, identidade, Vigia Rage)

## A. Estado inicial
- Repo teste `lrfsantos/tamadatchitst` main confirmada `071704fb980e7721acd2c764cecbb106cb229d88` (v43).
- Principal `lrfsantos/tamadatchi` main `619bb1cc21b587359029e599f3a53422aabb8218` — intocado.
- Branch de implementação: `implementacao-v44-masmorra`, criada a partir da main v43 (SHA-base acima). Sem merge, sem publicação/deploy.
- Branch de pranchas: `auditoria-assets-v42` (358 assets pixel). Branch de artes da Cripta: `auditoria-artes-cripta-lume`.
- Testes antes: suíte Node 11/11 verde.

## B. Alterações
Criados: `js/boss.js` (máquina de estados + recompensas), `js/registry.js` (identidade/orientação central), `tests/masmorra-v44.mjs`, `INVENTARIO-ASSETS-V44.md`, `evidencia-v44/plantas-masmorra.svg`, este relatório.
Modificados: `js/expedition.js` (masmorra desenhada 3 andares, salão, config), `js/rules.js` (região boss_room, persistência bossState/rageHpMax), `js/art.js` (mapas derivados do registro, placeholder neutro), `js/dungeon.js` (salão/colunas/altar, sem porta falsa), `js/app.js` (fluxo duas fases, recompensa atômica, orientação calculada, rótulo provisório), `js/vigia.js` (faces por grupo), `sw.js`/`index.html` (v44), testes (harness com módulos novos; cenários G/G2/G3 atravessam Normal->Rage; baseline lê registro).
Removidos: nenhum arquivo/asset. Legados ow_*/bt_* de outra criatura deixaram de ser usados (registrados como legacyKeys).

## C. Regras implementadas
- Nova masmorra inicial (`masmorra_inicial`, nome definitivo pendente — `DUNGEON_CONFIG.name=null`, rótulo provisório): 3 andares desenhados determinísticos 21x15 na arquitetura existente (rooms/corridors/regions/structures/objects). Plantas em `evidencia-v44/plantas-masmorra.svg` e `dungeonFloorPlan()`.
- Colisões: parede e estrutura (colunas do salão, laterais do arco) sólidas; altar decorativo atravessável; teste compara todos os tiles e alcançabilidade.
- Salão do chefe: amplo (17x8), eixo central, colunas simétricas sólidas, altar, arco de entrada; Vigia único encontro planejado.
- BOSS_ROOM: região em todos os 137 tiles do salão+eixo; `stepEncounter` cancela antes de qualquer cálculo — sem sorteio, sem consumir proteção, sem alterar pressão. Teste percorre todos os tiles.
- Identidade: registro central `js/registry.js`; encontro/batalha/overworld do mesmo personagem; fallback placeholder neutro identificado, nunca arte de outro. Divergências auditadas: olhudo (olho x lanterna legada), gargulino (capuz compartilhado com Brumim, legado demônio), raposombra (cachorro compartilhado com Cinzarel) — compartilhamentos declarados `sharedWith`, decisão de arte própria pendente do diretor.
- Orientação: `battleFlip(faces, side)` — esquerda olha direita, direita olha esquerda; frontal não espelha (chifre quebrado); exceção auditada pose de ataque do demônio sombra (faces left). Linhagem do jogador não espelha mais tudo.
- Vigia: estados NORMAL_ACTIVE -> NORMAL_DEFEATED -> TRANSFORMATION -> RAGE_ACTIVE -> FINAL_DEFEATED -> REWARD_RESOLVED. HP Normal zerado nunca vence/recompensa; transformação persistida antes da animação (10 quadros), reload retoma sem regredir; comandos travados; mesma batalha/encounterId; HP/atributos Rage na conclusão.
- Recompensas: atômicas e idempotentes por encounterId (`resolveBossRewards`), rolagens capturadas p/ retry; pedra exatamente 10% aprovados, uma rolagem só na derrota Rage. Ouro/XP/itens: config central `BOSS_REWARD_CONFIG` com valores provisórios herdados e `publishBlocked:true` — NÃO aprovados.
- Persistência: `bossState`/`rageHpMax` em serialize/restoreBattle; save antigo migra por `form`; expedições antigas (cripta_lume) continuam no gerador antigo.

## D. Evidências
- Testes depois: suíte Node 12/12 verde (11 anteriores + masmorra-v44), incluindo BOSS_ROOM tile a tile, identidade de todos os registros, orientação, máquina de estados, reload em transformação, recompensa repetida, drop 10% determinístico (roll<0.10 dropa, =0.10 não), integração duas abas G/G2/G3 com duas fases.
- Plantas: `evidencia-v44/plantas-masmorra.svg`.
- Inventário: `INVENTARIO-ASSETS-V44.md` (130 chaves embutidas + 358 pixel).
- Não testado: Motorola/navegador real/PWA (branch não publicada; endereço de teste segue v43). FPS/memória não medidos.

## E. Pendências
- Assets ambientais do pacote da Cripta (branch auditoria-artes-cripta-lume, 7 artes em base64) não integrados; masmorra usa tiles existentes. Integrar exige recorte/auditoria próprios.
- Nome definitivo da masmorra; distribuição final dos andares depende de aprovação visual.
- Ouro/XP/tabela de itens do chefe; atributos Rage (multiplicadores provisórios).
- Arte própria p/ gargulino/raposombra e decisão olhudo (olho x lanterna); poses faltantes capuz/cachorro/boneca_capuz/olho; arte por estágio das linhagens comuns (fluxo artístico separado, §10).
- Rage sem animação de derrota; turnaround Normal pixel incompleto (já conhecido).
- Validação no Motorola após autorização de merge/publicação no teste.

## F. Estado do repositório
- Branch `implementacao-v44-masmorra` a partir de `071704f`; commits desta entrega no push da branch.
- Main do teste não alterada; principal intacto em `619bb1c`.

## G. Recomendação
Parcialmente pronto: pronto para auditoria técnica da lógica; bloqueado para publicação pelos valores/nome/assets pendentes acima e falta de teste em aparelho.
