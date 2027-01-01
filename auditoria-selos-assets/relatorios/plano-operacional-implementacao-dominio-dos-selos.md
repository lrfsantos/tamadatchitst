# Plano operacional de implementação — Domínio dos Selos (2º andar do Templo Esquecido)

**Fase D — exclusivamente planejamento e documentação. Nenhum código, mapa, asset ou save foi alterado para produzir este documento.**

| Item | Valor |
|---|---|
| Repositório de trabalho | `lrfsantos/tamadatchitst` (teste) |
| Branch | `correcao-arte-selos-auditoria` |
| Head conferido no início desta fase | `89ed73efda106d1db04495de4d73f3870c21e696` — idêntico à última revisão aprovada da especificação |
| Especificação aprovada | `auditoria-selos-assets/relatorios/especificacao-definitiva-dominio-dos-selos.md` (nesse head, sem divergência) |
| Repositório principal | `lrfsantos/tamadatchi` main em `619bb1cc21b587359029e599f3a53422aabb8218` (só conferido, não tocado) |
| Entrega desta fase | somente este documento |
| Próximo passo | aguardar aprovação expressa do proprietário antes da Etapa 1 |

Documentos-fonte lidos integralmente: a especificação aprovada (incl. Fase C.1, complementação de estados iniciais/trajetos e casos T01–T09), `diagnostico-segundo-andar.md`, `fase-b-planejamento-selos.md`, `fase-b1-detalhamento-selos.md`, `fase-b1-correcoes.md`, `encontros-estatisticas.md`, `auditoria-84-assets.md`, `canais-d01-d07.md`, `auditoria-final-b13-c17-c18.md`, `inventario.json`, e o código atual da branch (auditoria em §1). Onde este plano afirma algo sobre o código, cita `arquivo:linha` do head acima. Onde afirma algo sobre assets, cita medição do arquivo real. Onde a informação não existe, está escrito **não consta** e o item entra em §9 (decisões do proprietário) ou como bloqueio preciso — nada foi inventado para fechar lacuna.

---

## 0. Requisitos fechados (não reabrir)

Estes pontos são requisitos aprovados e este plano os trata como dados, sem reinterpretar:

1. Mapa lógico de **112×88 tiles** (9.856 células), índice `y * 112 + x`.
2. **Oito setores em matriz 4×2, cada um 28×44**: superior (y0–43) Arquivo x0–27, Tapeçarias x28–55, Espelhos x56–83, Cristais x84–111; inferior (y44–87) Relíquias x0–27, Quatro Símbolos x28–55, Pátio x56–83, Guardiões x84–111.
3. **Entrada em (70,86)**, no Pátio; retorno ao 1º andar pelo mesmo portal.
4. **Saída em (42,45)**, na Galeria dos Quatro Símbolos, bloqueada até os quatro símbolos estarem ativos **e persistidos**.
5. **Portas de 3 tiles** nas fronteiras: verticais entre setores em x=27–28, 55–56, 83–84 com y=21–23 (fileira superior) e y=65–67 (inferior); horizontais em y=43–44 com x=13–15, 41–43, 69–71, 97–99. Paredes de fronteira contínuas exceto nessas portas. Percurso circular, nenhum setor isolado (anel de 8 setores + 2 atalhos verticais internos).
6. **Zonas protegidas** (sem encontro): Espelhos, Pátio, Quatro Símbolos e passagens.
7. **Quatro circuitos independentes, qualquer ordem** (decisão A), espelhos só `/` e `\`, toque alterna, estado persistente individual por circuito, contador derivado dos flags. Coordenadas/orientações/trajetos exatos em §5.4 (Etapa 4) — copiados da especificação, sem alteração.
8. **Draughen permanece chefe final do 3º andar** (Santuário Real). Nada neste plano altera o chefe, suas recompensas (260 XP/210 ouro na 1ª vitória, 78/63 nas repetições, pedra 10% pós-Rage) ou o salão do trono.
9. **Arquitetura híbrida**: mapa lógico integral em memória, renderização limitada à câmera 9×7, descoberta persistida por **bitset** (1.232 bytes).
10. **Encontros por distância**: 0,4% por passo elegível depois de 60 passos mínimos; reinicia após encontro; zona protegida não conta nem sorteia; parado/transição/teleporte não contam; sorteio único por passo dentro da transação.
11. **Reutilizar os assets mapeados; não gerar nem solicitar arte nova** nesta etapa. (Sobre a contagem "87", ver §1.7 e §6: a evidência dos arquivos mostra 84 assets lógicos utilizáveis no 2º andar + 3 dourados reservados ao 3º andar; os 87 arquivos estão mapeados um a um em §6.3.)
12. **Preservar saves existentes**, migração sem apagar progresso, corrompido não zera.
13. **Não alterar 1º nem 3º andar** fora das adaptações estritamente necessárias e especificadas neste plano (§5, coluna "efeito nos andares 1/3" de cada etapa).
14. Tile lógico de arte **128 px**, âncora **centro-inferior**, extensão visual acima da base **sem colisão**, paleta Selos sem ouro dominante, profundidade por Y com **objeto antes do personagem no empate**, minimapa com zoom regional em retrato sem esconder o jogo, teste em Motorola real como aceitação.

---


| ID | Origem | Destino | Orientação | Coordenadas | Células abertas | Adjacentes fechadas | Classe |
|---|---|---|---|---|---|---|---|
|V1|Arquivo Real|Galeria das Tapeçarias|vertical|x=27–28,y=21–23|27,21-28,23|y20,y24|ciclo externo|
|V2|Galeria das Tapeçarias|Salão dos Espelhos|vertical|x=55–56,y=21–23|55,21-56,23|y20,y24|atalho interno|
|V3|Salão dos Espelhos|Salão dos Cristais|vertical|x=83–84,y=21–23|83,21-84,23|y20,y24|ciclo externo|
|V4|Câmara das Relíquias|Galeria dos Quatro Símbolos|vertical|x=27–28,y=65–67|27,65-28,67|y64,y68|ciclo externo|
|V5|Galeria dos Quatro Símbolos|Pátio dos Selos|vertical|x=55–56,y=65–67|55,65-56,67|y64,y68|atalho interno|
|V6|Pátio dos Selos|Ala dos Guardiões|vertical|x=83–84,y=65–67|83,65-84,67|y64,y68|ciclo externo|
|H1|Arquivo Real|Câmara das Relíquias|horizontal|y=43–44,x=13–15|13,43-15,44|x12,x16|ciclo externo|
|H2|Galeria das Tapeçarias|Galeria dos Quatro Símbolos|horizontal|y=43–44,x=41–43|41,43-43,44|x40,x44|ciclo externo|
|H3|Salão dos Espelhos|Pátio dos Selos|horizontal|y=43–44,x=69–71|69,43-71,44|x68,x72|ciclo externo|
|H4|Salão dos Cristais|Ala dos Guardiões|horizontal|y=43–44,x=97–99|97,43-99,44|x96,x100|ciclo externo|

## 1. Diagnóstico técnico do código existente

Auditoria read-only do head `89ed73e`. Fato central: **o 112×88 não existe no código**; hoje os três andares do Templo Esquecido são mapas desenhados de **21×15**. A câmera 9×7 e o culling já existem; os gargalos do mapa grande são descoberta, minimapa, regiões por tile e serialização por passo.

### 1.1 Estrutura geral e ligação dos módulos

- ES modules nativos, sem bundler e sem `package.json`. Entrada única `<script type="module" src="js/app.js?v=491">` (`index.html:327`); todos os imports relativos carregam o sufixo `?v=491` (ex.: `js/app.js:2-26`). Trocar a versão exige tocar todos os imports + `index.html` + `sw.js`.
- `index.html` (328 linhas): telas estáticas, modais (batalha, confirmação de andar `index.html:285-293`), canvas da masmorra **720×620** (`index.html:83`), minimapa **210×150** oculto + botão toggle (`index.html:84-87`), joystick DOM (`index.html:95-98`).
- Módulos não-sprite: `js/app.js` 2.742 linhas (UI + estado + transações + batalha + movimento), `js/dungeon.js` 538 (geração legada + render 2.5D + desenho do minimapa), `js/expedition.js` 408 (mundo lógico: câmera, fog, minimapa puro, layouts, expedição), `js/rules.js` 467 (regras puras: encontros, serialização, batalha, itens), `js/art.js` 484, `js/vigia.js` 285, `js/registry.js` 248, `js/economy.js` 175, `js/animacao.js` 171, `js/boss.js` 154, `js/tamer.js` 105, `js/data.js` 88, `js/joystick.js` 77, `js/baus.js` 59. Sprites: 21 arquivos `js/sprites*.js` só com data-URIs base64.
- Grafo: `app.js` importa de todos (`js/app.js:2-26`); `dungeon.js` importa `expedition/art/vigia/tamer/baus` (`js/dungeon.js:2-11`); `expedition.js` importa `economy/baus` (`js/expedition.js:3-4`); `rules.js` importa `data/economy/baus` (`js/rules.js:2-4`). Módulos puros (`expedition`, `rules`, `joystick`, `baus`, `boss`, `economy`) não tocam DOM nem `localStorage` — padrão a seguir pelo módulo novo (§3).
- Estado global mutável em `app.js`: `S` (save), `dungeon`, `player`, `expedition`, `battle`, `facing` (`js/app.js:48-78`).
- `sw.js` (45 linhas): service worker rede-primeiro para código, cache `umbra-pals-test-v49.1` (`sw.js:3-11`), registrado em `js/app.js:2728-2730`.

### 1.2 Mapas atuais: geração, dimensões, representação

- Fluxo da expedição: `createExpedition` (`js/expedition.js:278-285`) → `generateFiniteFloor({dungeonId: NEW_DUNGEON_ID="masmorra_inicial", floor})` (`js/expedition.js:212-218`) → desvia para `generateDesignedFloor` (`js/expedition.js:343-401`). `DUNGEON_CONFIG = {id, name:"Templo Esquecido", floors:3}` (`js/expedition.js:212-216`). Caminhos legados procedurais 21×15 (`generateFiniteFloor` sem esse id, `js/expedition.js:219-277`; `generateDungeon`, `js/dungeon.js:21-67`) não são usados pela expedição atual, mas servem a testes/saves antigos.
- Layouts fixos em `DESIGNED_LAYOUTS` (`js/expedition.js:325-342`), salas `[tipo,x,y,w,h]`, `W=21,H=15` fixos (`js/expedition.js:345`): 1º andar 8 salas, start (3,12), exit (17,2); **2º andar atual** 9 salas, start (17,12), exit (17,2), treasure/mystery/rest; 3º andar salão boss 17×8 em (2,1) com centro forçado (10,3) (`js/expedition.js:349`), rest/start/mystery. Corredores em L entre centros (`carveCorridor`, `js/expedition.js:206-211`); fora de salas/corredores tudo é parede.
- Objeto-mapa retornado (`js/expedition.js:391-397`): `{W,H,grid,start,exit,enemies,chests,floor,rooms,corridors,regions,structures,objects,discovered,portalClaimed,finite,dungeonId,seed,exitState,events,bossHall}`.
- Tiles: só dois valores, `TILE={WALL:1,FLOOR:0}` (`js/dungeon.js:19`); `grid` é array de linhas `grid[y][x]` de 0/1. **Não há tile de porta, água, espelho, selo ou escada** — portal/escada são `start`/`exit` desenhados por cima (`js/dungeon.js:206-234`).
- Colisão = `grid=1` + `structures[].collision` (lista de tiles) via `structureBlocks` (`js/expedition.js:52-58`). **`objects[].solid` não participa da colisão**: `isWalkable` só olha grid+structures (`js/dungeon.js:68-70`). Portas não existem como entidade; o "door" do minimapa é a passagem do arco (`js/expedition.js:95-98,108`).
- Regiões de encontro derivadas do tipo da sala, gravadas tile a tile em `regions: {"x,y": tipo}` (`js/expedition.js:378-387`); corredor sem região = `normal` por default (`js/rules.js:293-305`).
- Baús do layout: 1 por sala treasure no centro (`js/expedition.js:388-390`); 3º andar ganha 4 via `ensureThroneHall` (`js/expedition.js:187-193`).

### 1.3 Movimentação e colisões

- Função central `move(dx,dy,opts)` (`js/app.js:1288-1464`), sem validação de magnitude — quem limita é a entrada. Teclado WASD/setas só cardinal, um `move` por `keydown` (`js/app.js:2635-2648`).
- Joystick puro: `joystickInput` (zona morta 0,15; corrida ≥0,70, sai ≤0,60; quantiza para 8 direções) e `StepAccumulator` (passo por tile, diagonal custa √2, dt ≤100 ms) em `js/joystick.js:5-77`; velocidade base 1 tile/175 ms ≈ 5,714 tiles/s, corrida 1,5×. Diagonal sem cortar canto + deslize pelo eixo livre: `resolveDiagonalStep` (`js/joystick.js:39-47`), ligado em `js/app.js:2597-2600`.
- Colisão: `isWalkable(d,x,y)` = dentro dos limites + `grid[y][x]===0` + `!structureBlocks` (`js/dungeon.js:68-70`). Baús, portal e chefe não bloqueiam (pisa-se neles). Parede/estrutura → `move` retorna `{moved:false}` sem gravar (`js/app.js:1334-1335`).
- Transação do passo: tudo dentro de `transact("move", …)` (`js/app.js:1330-1463`): revalida dentro do lock, move, `discover()`, cobra energia −0,35/fome −0,2 por passo (`js/app.js:1336-1339`), resolve baú/eventos/chefe/escada/encontro na mesma escrita; batalha só abre após commit+readback (`js/app.js:1453-1462`). Falha de gravação → snapshot restaurado + retry idêntico sem re-sortear (`js/app.js:1437-1447`).
- Confirmação de transição intercepta **antes** de mover/gravar (`js/app.js:1302-1322`); "Não" não move nem grava e suprime até sair da posição; chegada nasce desarmada (`js/app.js:1232-1287`).

### 1.4 Câmera, renderização, profundidade, fog

- Viewport lógica **9×7 já existe**: `CAMERA_VIEW={w:9,h:7}` (`js/expedition.js:7`); `cameraFor(map,px,py)` centra e clampa (`js/expedition.js:16-19`); `smoothCamera` lerp (`js/expedition.js:20`), aplicado com k=0,22 e reclampado em `drawDungeon` (`js/dungeon.js:133-137`).
- Canvas 2D único 720×620, resolução interna fixa, CSS escala. Tile na tela: `tw=w/9`, `th=(h-26)/7`, parede extrudada `wallH=th*0.95`, faixa superior de 26 px (`js/dungeon.js:138-140`).
- **Culling já existe**: só desenha viewport+1 de margem (`js/dungeon.js:142-145`) — chão, paredes por linha (`drawWallRow`, `js/dungeon.js:336-361`), baús com `inView`, estruturas por linha, fog só no viewport. Exceções sem culling relevante: rótulos de salas e o minimapa integral (§1.5).
- Profundidade por linha Y crescente: parede da linha → estruturas da linha → entidades cuja `floor(y)` é a linha (`js/dungeon.js:459-515`); entidades = só chefe (se vivo) e jogador+Tamer (`js/dungeon.js:362-434`); inimigos aleatórios são invisíveis. Escala do jogador ∝ `player.py/(d.H-1)` (`js/dungeon.js:395`) — em H=88 quase não varia na metade norte (visual, não funcional; ver risco R9).
- Fog: raio quadrado `VIEW_RADIUS=4` (`js/expedition.js:8`), LOS Bresenham `hasLineOfSight` (`js/expedition.js:22-27`) onde opaco = fora do mapa ou `grid=1` — **structures não bloqueiam visão** (`opaque` ignorado). `visibleTiles` com cache por (mapa,x,y) (`cachedVisible`, `js/dungeon.js:94-98`). Desconhecido = preto opaco, descoberto = véu 0,68, visível = limpo (`js/dungeon.js:521-526`).
- Desenho de estruturas é **hardcoded por tipo** (`arch`, `column`, `brazier`, `throne`, `throne-gate`, `js/dungeon.js:448-514`) e só o **primeiro** arco é desenhado/ocluído (`js/dungeon.js:439`). Estrutura nova (espelho, selo, coluna dos Selos) colide se tiver `collision`, mas fica **invisível** sem código novo de desenho — bloqueio invisível é o risco, não a colisão.

### 1.5 Minimapa e descoberta (gargalo nº 1 do 112×88)

- Descoberta atual: `map.discovered` = **array de strings `"x,y"`**. `discover(map,px,py)` reconstrói `new Set(map.discovered)` a cada passo e regrava o array inteiro (`js/expedition.js:35-40`). `tileVisibility` faz `map.discovered.includes(k)` — **busca linear** (`js/expedition.js:41-44`), chamada por tile do viewport a cada frame no fog (`js/dungeon.js:522-526`).
- Minimapa puro `buildMinimap(map,player,opts)` (`js/expedition.js:88-119`) constrói grade **integral** `cells[y][x]` (norte para cima), kinds `unknown|wall|floor|stairs-up|stairs-down|door|chest|chest-opened|boss|player`; desconhecido nunca revela kind; chama `structureBlocks` por tile conhecido (`js/expedition.js:105`).
- Desenho `drawMinimap` (`js/dungeon.js:106-119`): `cell=max(2,floor(min(w/W,h/H)))`, 1 retângulo por célula; canvas fixo 210×150; quando aberto, redesenhado **a cada frame** (`js/app.js:2291-2292` → `js/dungeon.js:535-537`).
- Números para 112×88: `min(210/112,150/88)=1` → `cell=2` → desenho 224×176 num canvas 210×150, origem negativa (−7,−13): **bordas cortadas** (entrada (70,86) e saída (42,45) fora ou na borda). Grade = 9.856 objetos recriados por frame enquanto aberto. **Bitset não existe** no código.

### 1.6 Baús e interações

- Interação = **pisar no tile** dentro de `move` (`js/app.js:1340`). Não há botão de interagir, adjacência, nem interação com parede/objeto — o toque no espelho (Etapa 4) é interação nova.
- Claim idempotente: `claimChest(chest,now)` marca `opened/openedAt`, retorna `true` só na 1ª vez (`js/baus.js:55-59`); recompensa só se o claim passar, na mesma transação do passo (`js/app.js:1350-1360`). Raridade é só visual/nome: `chestReward(floor,hasCharm,rng)` nem recebe categoria — moedas, 45% item, +5 XP (`js/rules.js:38-53`). **Não inventar loot por raridade** (decisão registrada do projeto).
- Baú selado: `lockedUntil:"FINAL_DEFEATED"` + `chestLocked(map,chest)` (`js/expedition.js:133-135`) só afeta desenho; **`claimChest` não checa `lockedUntil`** — se o tile ficar alcançável, abre. Relevante se baús do 2º andar forem selados por símbolo (não consta; §9).

### 1.7 Assets: estado real, contagem e carregamento

Medição dos arquivos reais em `auditoria-selos-assets/` (head `89ed73e`):

- `preparados/A` a-01..a-18 (18) · `B` b-01..b-13 (13) · `C` c-01..c-18 (18) · `D` d-01..d-15 (15) · `E` e-01..e-16 + disco-e-01..disco-e-04 (20) = **84 PNG**. `corrigidos/` b-13-v2, c-17-v2, c-18-v2 = **3 PNG (os "3 v2")**. `candidatos-terceiro-andar/` = cópias **byte-idênticas** (mesmo sha256) dos dourados b-13/c-17/c-18. `originais/` 6 folhas-fonte (17,05 MiB). `pranchas/` 9 JPG de evidência (contato-selos = inventario-visual, mesmo arquivo).
- **Mapeamento por setor não existe por asset** em documento nenhum. O máximo é a linha de grupo da fase B1: A piso/parede todos os setores; B portas/arcos nas fronteiras; C colunas Pátio/galerias; D canais Pátio/Cristais; E espelhos/cristais/símbolos. Setor de destino por peça é, portanto, trabalho da Etapa 3 (§6), não dado existente.
- Integridade: nenhum corrompido/vazio/sem alpha; 84/84 dimensões conferem com `inventario.json`. Fora do padrão: **os 3 v2 não estão normalizados para tile 128** — b-13-v2 834×135 (canvas do inventário: 1664×256, ~0,52×), c-17-v2 650×284 e c-18-v2 652×284 (inventário: 384×128, ~2,2×), alpha duro (0% semitransparente) e conteúdo nas 4 bordas. Ampliação forte embutida na preparação: b-13 8,83×, d-06 4,13×, d-01..d-05 3,56×, c-17/c-18 3,28×, d-07 3,12× (demais ≤1,97×). Colisão de nome: achatar `disco-e-01..04` sem o prefixo sobrescreve `e-01..04`. c-17/c-18 são só tampo de pedestal truncado embaixo, sem encaixe documentado.
- Tamanhos: preparados 4,36 MiB; v2 0,45 MiB; **conjunto lógico de uso (81+v2) = 4.669.757 B (4,45 MiB)**; ~15,1 MiB decodificado RGBA. Pasta inteira 23,5 MiB com originais/pranchas/cópias que **não** devem ir ao jogo.
- **Nada dos Selos está integrado**: nenhum arquivo do jogo referencia `auditoria-selos-assets`; não está no precache do `sw.js`. Sprites do jogo são data-URIs WebP base64 em JS: `sprites.js` ~824 KB + `sprites-drive.js` ~1,11 MB eager via import estático (`js/art.js:1-4`); o resto é lazy via `import()` dinâmico com promessa cacheada e fallback procedural (`ensureBauSprites/ensureCriptaAmbiente`, `js/dungeon.js:75-90`; Tamer `js/tamer.js:60-72`; Vigia `js/vigia.js:220-256`). SW precacheia só o núcleo — **módulos lazy fora do precache** entram no cache ao serem buscados; offline sem nunca ter baixado = fallback (`sw.js:6-42`).

### 1.8 Encontros atuais

- Estado `S.encounter={pressure,protection,pending,lastResolvedId}` (`js/app.js:134`), normalizado em `normalizeEncounter` (`js/rules.js:275-285`) — **não há contador de passos**.
- Fórmula `stepEncounter` (`js/rules.js:309-336`): bloqueado→nada; `boss_room`→nada; proteção>0→consome 1, pressão=0, sem sorteio; `safe`→**pressão=0**; senão pressão += incremento (`normal:8, dangerous:12`, teto 100, `js/rules.js:270-272`); especial→sem sorteio; senão um sorteio com chance `encounterChance(p)=min(30, 2+0,28·p)`% (`js/rules.js:286-289`). Primeiro passo elegível já tem ~4,24% (normal) — a regra aprovada (0,4% após 60 passos) **não é expressável por parâmetro** e a função é compartilhada com 1º/3º andares.
- Proteção pós-batalha de 4 passos (`POST_BATTLE_PROTECTION_STEPS`, `js/rules.js:272`), armada em `claimEncounterResolution` (`js/rules.js:375-383`). Se ela se aplica ao modelo por distância: **não consta** na especificação (§9, D7).
- Sorteio dentro da transação de `move` via `regionTypeAt` + `stepEncounter` (`js/app.js:1345-1346`); pendente gravado na mesma escrita; batalha abre só após readback (`verifyPersistedEncounter`, `js/rules.js:353-364`).
- Pool/nível fixos por andar: `enemyPoolForFloor`/`progressionFor` (`js/economy.js:17-50`); andar 2 = nível 2, pool de 3 inimigos. Guardiões menores do Domínio dos Selos: **não consta** espécie/atributo/recompensa (§9, D2).
- Estatísticas que sustentam a regra aprovada (`encontros-estatisticas.md`, commit `99c68ab`, 2.000 simulações/duração a 5,714 passos/s), médias de encontros: modelo atual 40,3/121,5/202,7/405,5 em 1/3/5/10 min; **distância 0,4%/60 (aprovado): 1,1/3,4/5,5/11,0**, com 26,1% de chance de nenhum encontro em 1 min e 1,6% em 3 min.

### 1.9 Persistência, multi-aba, idempotência (gargalo nº 2)

- Chave única `SAVE_KEY="umbra-pals-test-save-v1"` (`js/data.js:85`); um JSON só em `localStorage` (`readStored`, `js/app.js:167-174`; `writeConfirmed` com readback, `js/app.js:287-302`). **Sem backup, sem export/import, sem segunda chave.**
- Formato: estado `S` com `v:1` + metadados `_generation,_rev,_instance,_savedAt`; expedição em `S.dungeonRun` com `schemaVersion:2` (`js/expedition.js:280-284`); `serializeDungeonRun`/`restoreDungeonRun` (`js/rules.js:63-94`) serializam a expedição **inteira** (todos os andares gerados, com grid/regions/discovered/rooms/cells/corridors) via clone JSON a cada commit que toque a masmorra.
- Sem cadeia de migrações numerada: normalizações defensivas na carga/adoção (`normalizeState`, `js/app.js:190-205`; `restoreDungeonRun`, `js/rules.js:85-93`; `normalizeEncounter`; `bossProgressOf`; `ensureThroneHall` injeta trono/selo/baús em save antigo do 3º andar **na renderização**, `js/expedition.js:150-204`). Save corrompido → transação aborta `storage-corrupt` (`js/app.js:318-320`); estado inválido na carga = `null` → tela inicial (`js/app.js:464-482`).
- Multi-aba maduro e reutilizável: Web Locks `${SAVE_KEY}:write` (`js/app.js:147-151`); `transact/executeTx` relê storage dentro do lock, adota vencedor por tupla (geração, rev, savedAt, instância), revalida a intenção sobre o estado vigente, grava 1×, confirma readback; falha → restaura snapshot e descarta efeitos de UI (`js/app.js:162-463`). Sem Web Locks: somente leitura visível. Sincronização por evento `storage` + `pageshow` + visibilidade (`js/app.js:2738-2742`); adoção reconstrói dungeon/player/expedition sem republicar.
- Idempotência existente: baú (`claimChest`), portal legado (`claimPortal`, `js/rules.js:57-61`), conclusão (`claimCompletion`, `js/expedition.js:305-309`), resolução de encontro por id (`claimEncounterResolution` + `lastResolvedId`), recompensa do chefe por `encounterId` permanente (`resolveBossRewards`, `js/boss.js:109-154`), pedra 10% uma rolagem por vitória, item-chave uma vez (`grantKeyItemOnce`, `js/rules.js:411+`).
- Posição por andar: `expedition.floors[]={floor,dungeon,player{x,y,px,py}}` (`js/expedition.js:282`); `saveFloorState` grava a origem antes da troca (`js/expedition.js:291-297`), `ensureFloor` cria/recupera o destino (`js/expedition.js:298-303`). Andar não visitado não existe no save.
- **Custo por passo**: cada `move` = snapshot clone JSON + `materialOf` stringify + serializar expedição inteira + stringify do save + readback parse. Com 112×88 gravado do jeito atual: grid ~20 KB de JSON, `regions` cheio ~150–180 KB, `discovered` cheio ~90 KB, `rooms[].cells` ~160 KB — **por andar, dentro do save único, re-serializado a cada passo**. É este custo, não o render, que inviabiliza gravar o andar grande no formato atual (§3 resolve por regeneração determinística + deltas).
- Nova expedição descarta a anterior inteira (`js/app.js:1158-1167`): estado de circuitos guardado só dentro da expedição some ao reiniciar (fato; a permanência desejada é decisão §9, D8).

### 1.10 Transições entre andares e o chefe

- Detecção `transitionKindAt(nx,ny)` (`js/app.js:1232-1243`): pisar em `dungeon.start` com `currentFloor>1` = subir; pisar em `dungeon.exit` com `currentFloor<3` = descer; no 3º andar o exit é o centro do chefe. Confirmação exige adjacência Manhattan exatamente 1 do tile (`js/app.js:1266-1287`) e o tile precisa ser **caminhável** para abrir a confirmação.
- Execução dentro da transação: subir coloca o jogador sobre o exit do andar anterior; descer coloca no `player` salvo do destino (start na 1ª vez) (`js/app.js:1386-1415`). Textos "andar X/3" hardcoded em vários pontos (`js/app.js:1109-1141,1164,1199,1396-1411`).
- **"Saída bloqueada" não tem estado**: tile não-caminhável nem abre confirmação (sem feedback); tile caminhável desce. O bloqueio até 4 símbolos (Etapa 5) é comportamento novo.
- Chefe dispara ao pisar no centro exato da sala boss com `currentFloor===3` hardcoded e `expedition.boss.status!=="defeated"` (`js/app.js:1343-1344,1375-1385`). Estados `BOSS_STATES=[NORMAL_ACTIVE,NORMAL_DEFEATED,TRANSFORMATION,RAGE_ACTIVE,FINAL_DEFEATED,REWARD_RESOLVED]` (`js/boss.js:10-13`); selo do trono abre via `syncThroneGate` e nunca fecha (`js/expedition.js:140-149`). `ensureThroneHall` injeta conteúdo por **coordenadas absolutas do 3º andar** sempre que `bossHall` existe, inclusive na renderização (`js/expedition.js:127-204`, chamado em `js/dungeon.js:127`) — se o novo andar reusar `bossHall`, ganha trono/selo/baús do 3º.

### 1.11 Testes existentes

- 23 arquivos `tests/*.mjs`, **sem runner nem `package.json`**: rodam um a um com `node tests/<arquivo>.mjs`, asserções `node:assert`. Relevantes: `masmorra-v44.mjs`, `cripta-v46.mjs`, `fase1b.mjs` (câmera/fog/minimapa/serialização), `minimapa-templo-v49-1.mjs`, `baus-raridades.mjs`, `joystick.mjs`, `fase1a.mjs` + `fase1a-persistencia.mjs` + `fase1a-e2.mjs`, `integration-tabs.mjs` (multi-aba), `integration-battle.mjs`, `vigia-chefe.mjs`, `progressao-v45.mjs`, `arte-colisao-v46-1.mjs`.
- Harness de integração com stubs de DOM/localStorage/timers/rAF/Web Locks e importação do `app.js` real sobre o mesmo save (reload/abas simulados). `test-baseline.mjs` inclui asserções por **regex sobre o texto-fonte** (`tests/test-baseline.mjs:349-355`) — renomear função/constante pode quebrar teste sem quebrar comportamento.
- Não há teste de performance, tamanho de save ou mapa grande.

### 1.12 Incompatibilidades concretas com 112×88 e riscos de regressão

| # | Fato no código | Evidência | Efeito no alvo |
|---|---|---|---|
| I1 | Dimensão fixa 21×15 nos geradores | `js/expedition.js:345,219`, `js/dungeon.js:22` | 112×88 exige gerador novo; trocar a constante quebra layouts 1/3 (salas em coords absolutas) |
| I2 | Layout = salas retangulares + corredores em L; resto parede | `js/expedition.js:343-357` | 8 setores 28×44 não são "salas" nesse modelo; `cells` por sala duplicaria o mapa no save |
| I3 | Só 2 tipos de tile (0/1) | `js/dungeon.js:19` | Espelho/selo/porta bloqueada não têm representação em tile |
| I4 | Colisão = grid + `structures[].collision`; `objects[].solid` ignorado | `js/dungeon.js:68-70` | Circuito que só mude `objects` não bloqueia nada |
| I5 | Visão só bloqueada por parede do grid; `opaque` ignorado | `js/expedition.js:21-27` | Espelho/estrutura não corta LOS/fog |
| I6 | Desenho de estruturas hardcoded; só 1º arco | `js/dungeon.js:439,448-514` | Estrutura nova colide mas é invisível sem desenho novo |
| I7 | Descoberta array `"x,y"` + `includes` linear por tile/frame; `discover` reconstrói Set e regrava array a cada passo | `js/expedition.js:35-44`, `js/dungeon.js:522-526` | Bitset não existe; custo cresce com exploração |
| I8 | Minimapa integral por frame; célula mínima 2px estoura 210×150 em 112×88 (224×176, bordas cortadas) | `js/expedition.js:88-119`, `js/dungeon.js:106-119`, `index.html:86` | Entrada/saída fora do recorte; 9.856 células/frame |
| I9 | `regions` objeto `"x,y"→tipo` gravado no save | `js/expedition.js:378-387` | Mapa grande = objeto gigante serializado a cada passo |
| I10 | Serialização da expedição inteira + snapshot + materialOf a cada passo | `js/rules.js:63-71`, `js/app.js:270-286` | Passo em 112×88 paga JSON de todos os andares; risco de engasgo/quota |
| I11 | Encontro: pressão 8/12, chance 2+0,28p% (teto 30), safe zera pressão, sem contador | `js/rules.js:270-336` | 0,4% após 60 passos não é expressável; função compartilhada com 1º/3º |
| I12 | Transição só em `start`/`exit` caminháveis, adjacência Manhattan 1 | `js/app.js:1232-1287` | "Saída bloqueada" em (42,45) não tem estado nem feedback |
| I13 | Chefe/eventos só no centro da sala; `floor===3`, descida `<3`, textos "/3" hardcoded | `js/app.js:1237,1343-1344,1109-1141` | Reuso/renumeração no 2º andar colide; regressão direta no 3º |
| I14 | `ensureThroneHall` injeta por coordenadas absolutas do 3º, inclusive no render | `js/expedition.js:127-204`, `js/dungeon.js:127` | Novo andar com `bossHall` ganharia trono/selo/baús do 3º |
| I15 | Escala do jogador ∝ `py/(H-1)` | `js/dungeon.js:395` | Em H=88, profundidade quase constante na metade norte (visual) |
| I16 | `structureBlocks` é `some` sobre estruturas×tiles, chamado em `isWalkable` e por célula do minimapa | `js/expedition.js:52-58`, `js/app.js:2597-2600` | Muitos objetos = custo por passo e por célula |
| I17 | Save sem backup/migração numerada; `restoreDungeonRun` valida pouco | `js/rules.js:72-94`, `js/app.js:464-482` | Formato novo em save antigo precisa de normalização própria |
| I18 | Nova expedição descarta a anterior inteira | `js/app.js:1158-1167` | Circuitos dentro da expedição somem ao reiniciar |
| I19 | Versão `?v=491` em todos os imports + precache manual | `js/app.js:2-26`, `sw.js:6-11` | Módulo/asset novo fora do precache = offline sem ele; esquecer bump = código velho |
| I20 | Testes por regex sobre fonte + layouts assumidos 21×15 | `tests/test-baseline.mjs:349-355` | Mudança estrutural quebra teste mesmo com comportamento certo |

Regressão nos andares 1 e 3 concentra-se nas funções compartilhadas sem ramificação por andar: `generateDesignedFloor`/`DESIGNED_LAYOUTS` (I1/I2), `stepEncounter` (I11), `move`/`transitionKindAt` (I12/I13), `discover`/`tileVisibility`/`buildMinimap` (I7/I8) e `serializeDungeonRun` (I10/I17). A arquitetura de §3 isola o andar novo atrás de ramificações explícitas por `layoutId`, sem tocar o caminho dos andares 1/3.

### 1.13 Reutilizável direto × adaptação mínima

**Direto (existe e serve como está):** câmera 9×7 + suavização + clamp (`cameraFor/smoothCamera`); culling de render (`js/dungeon.js:142-145`); fog com cache (`cachedVisible`) com a ressalva do `includes` (I7); movimento/colisão/diagonal/deslize (`move`, `isWalkable`, `joystick.js`); transação multi-aba + retry idempotente (`transact/executeTx/writeConfirmed/syncFromStorage`); baús (`claimChest/chestReward/chestCategory/chestSpriteKey` — pisar para abrir funciona em qualquer coordenada); transição com confirmação/desarmamento para start/exit caminháveis; posição/mapa por andar (`createExpedition/ensureFloor/saveFloorState/currentFloorState`); formato de `structures[]` com colisão por lista de tiles; lazy loading de sprites + fallback; idempotência de recompensa por id (`resolveBossRewards/claimEncounterResolution`).

**Falta (adaptação mínima, detalhada nas etapas):** gerador/layout 112×88 e estado "saída bloqueada" (I1/I12); bitset de descoberta + migração (I7/I17); minimapa retrato regional (I8); regra de encontro por distância com contador (I11); entidade/desenho/LOS/interação de espelhos (I3–I6); representação de setores sem `regions` por tile (I9); serialização por deltas do andar grande (I10).

---

## 2. Arquivos e funções reais envolvidos

### 2.1 Existentes que serão tocados (por etapa; detalhe em §5)

| Arquivo | Funções/trechos reais | Etapas |
|---|---|---|
| `js/expedition.js` | `CAMERA_VIEW` (:7), `cameraFor/smoothCamera` (:16-20), `hasLineOfSight/visibleTiles/discover/tileVisibility` (:22-44), `structureBlocks/visualSolidTiles` (:52-70), `buildMinimap` (:88-119), `ensureThroneHall/syncThroneGate/chestLocked` (:127-204), `generateFiniteFloor` (:217-277), `createExpedition/ensureFloor/saveFloorState/currentFloorState` (:278-303), `DESIGNED_LAYOUTS/generateDesignedFloor/dungeonFloorPlan` (:325-408) | 1, 2, 5, 7 |
| `js/dungeon.js` | `TILE/isWalkable` (:19,68-70), `ensureCriptaAmbiente/ensureBauSprites` (:75-90), `cachedVisible` (:94-98), `drawMinimap` (:106-119), `drawDungeon` (:123-537) | 2, 3, 4 |
| `js/app.js` | `transact/executeTx/writeConfirmed/syncFromStorage` (:162-463), `transitionKindAt/openFloorConfirm/answerFloorConfirm` (:1232-1287), `move` (:1288-1464), encontro pendente (:1472-1495), joystick UI (:2590-2609), teclado (:2635-2648), toggle minimapa (:2672-2676), registro SW (:2728-2730) | 2, 4, 5, 6, 7 |
| `js/rules.js` | `chestReward` (:38-53), `serializeDungeonRun/restoreDungeonRun` (:63-94), encontros (:270-383), `grantKeyItemOnce` (:411+) | 6, 7 |
| `js/baus.js` | `CHEST_CATEGORIES/chestCategory/chestSpriteKey/normalizeChest/claimChest` (:8-59) | 3 (só leitura de formato) |
| `js/economy.js` | `enemyPoolForFloor/progressionFor` (:17-50) | 6 |
| `js/data.js` | `SAVE_KEY` (:85) | 7 |
| `index.html` / `style.css` | canvas minimapa (:84-87), modal de confirmação (:285-293); minimapa CSS (:447-449) | 2, 5 |
| `sw.js` | precache (:6-11), estratégias de cache (:13-42) | 2, 3 |
| `tests/*.mjs` | 23 arquivos; harness de integração em `fase1a.mjs`/`integration-tabs.mjs` | todas |

### 2.2 Novos (criados nas etapas, nenhum nesta fase)

| Arquivo novo | Conteúdo | Etapa |
|---|---|---|
| `js/selos.js` | Módulo puro (sem DOM/localStorage, padrão de `expedition.js`/`rules.js`): constantes do andar, `sectorAt`, geração do grid 112×88, portas/fronteiras, validação da planta, bitset (criar/marcar/consultar/base64), circuitos e traçado do feixe, regra de encontro por distância, serialização por deltas do andar | 1 (planta+bitset), 4 (circuitos), 6 (encontros), 7 (deltas/migração) |
| `js/selos-layout.js` | Dados declarativos do andar: paredes internas, objetos colocados (asset, x, y), baús, marcos — separados da lógica para auditoria visual da planta | 1 (formato), 3 (preenchimento) |
| `js/selos-assets-comum.js`, `js/selos-assets-norte.js`, `js/selos-assets-sul.js` | Módulos lazy de sprites (data-URI WebP) por região, padrão `ensureBauSprites`; manifesto id→footprint/âncora/colisão | 3 |
| `tests/selos-planta.mjs` | Validação automatizada da planta (Etapa 1) | 1 |
| `tests/selos-render.mjs` | Câmera/culling/minimapa/profundidade (funções puras + desenho com ctx stub) | 2 |
| `tests/selos-assets.mjs` | Manifesto × arquivos: ids, dimensões, footprint, colisão, nenhum dourado no pacote do 2º andar | 3 |
| `tests/selos-circuitos.mjs` | T01–T09 + feixe bloqueado/direção errada/ordens/duplicação | 4, 5 |
| `tests/selos-encontros.mjs` | Regra 0,4%/60, zonas protegidas, sorteio único, estatística semeada | 6 |
| `tests/selos-persistencia.mjs` | Migração, corrupção, falha de gravação, duas abas, save antigo | 7 |
| `tools/selos-empacotar-assets.mjs` | Conversão PNG→WebP data-URI + normalização dos v2 (ferramenta de build, não vai ao jogo) | 3 |

Nomes de arquivo novos são proposta técnica deste plano; renomear não muda comportamento, mas `tests/test-baseline.mjs` tem asserções por regex sobre fonte (I20) — qualquer renomeação posterior exige atualizar essas asserções no mesmo commit.

---

## 3. Arquitetura proposta

Princípio diretor: **isolar o andar novo atrás de um `layoutId` explícito, sem alterar o caminho dos andares 1 e 3**. Toda ramificação nova é `if (dungeon.layoutId === "selos-112x88")` (ou equivalente), e o comportamento antigo permanece byte a byte para `layoutId` ausente/legado. Isso ataca diretamente I1, I11–I14 e I20.

### 3.1 Modelo lógico do andar (Etapa 1)

- `generateSelosFloor()` em `js/selos.js` devolve objeto com a **mesma forma** do mapa atual (`{W:112,H:88,grid,start:{x:70,y:86},exit:{x:42,y:45},chests,structures,objects,discovered,layoutId:"selos-112x88",layoutVersion:1,...}`), para `move/isWalkable/cameraFor/drawDungeon` funcionarem sem tradução.
- `grid`: array de 88 linhas; cada linha é `Uint8Array(112)` de 0/1. `grid[y][x]` continua válido para todo o código existente. Índice linear `y*112+x` é a chave do bitset e de qualquer array plano auxiliar. **Atenção**: `JSON.stringify` de `Uint8Array` produz objeto, não array — por isso o grid do andar novo **nunca é serializado** (§3.4); quem serializar sem a ramificação quebra o save (teste obrigatório, §7).
- **Fronteiras e portas — interpretação derivada das coordenadas aprovadas, a confirmar na auditoria deste plano**: as portas ocupam as duas colunas/linhas da fronteira (x=27–28 etc., y=43–44). A leitura coerente é parede dupla de fronteira: colunas x∈{27,28}, {55,56}, {83,84} são parede em todo y, exceto y∈{21,22,23} e y∈{65,66,67} (chão); linhas y∈{43,44} são parede em todo x, exceto x∈{13,14,15}, {41,42,43}, {69,70,71}, {97,98,99} (chão). Perímetro x=0, x=111, y=0, y=87 parede. Interior útil de cada setor: 26×42 (ex.: Arquivo x1–26, y1–42; Pátio x57–82, y45–86 — entrada (70,86) é a última linha interior, junto ao perímetro sul; Quatro Símbolos x29–54, y45–86 — saída (42,45) é a primeira linha interior, sob a porta vertical x41–43). Todas as coordenadas de circuito/obstáculo da especificação caem no interior assim definido (conferido uma a uma em §5.4). Se a auditoria preferir parede simples, mudam só as constantes de fronteira e os testes de planta — nenhuma outra etapa depende da espessura.
- **Setor é função, não dado gravado**: `sectorAt(x,y)` calcula coluna `min(3,floor(x/28))` e fileira `y<44?0:1` e devolve id/nome. Nada de `regions` por tile no andar novo (mata I9). Zonas protegidas idem: `isProtectedTile(x,y)` = setor ∈ {Espelhos, Pátio, Quatro Símbolos} **ou** tile de porta/passagem de fronteira. Passagem = os tiles de chão das fronteiras listadas acima.
- **Objetos e colisão**: objetos colocados (colunas, estátuas, canais, espelhos, fontes, receptores) entram em `structures[]` com `collision` = tiles da base sólida (footprint da §6.3), porque é o único caminho de colisão além do grid (I4). `objects[]` continua só metadado/visual. Parede interna de layout pode ser grid=1 (bloqueia visão e feixe) ou structure (bloqueia passo, não visão — I5): regra do plano — **tudo que deve bloquear feixe ou visão é grid=1**; structure é só para objeto com base sólida e extensão visual.
- **Layout interno dos setores não consta** na especificação (só fronteiras, portas e elementos dos circuitos). O formato de dados (`js/selos-layout.js`: listas de retângulos de parede, objetos `{asset,x,y}`, baús `{id,x,y,category,orientation}`) e o validador são da Etapa 1; o **conteúdo** interno (onde ficam paredes/objetos/baús de cada setor) é decisão de desenho pendente (§9, D1) e bloqueia o fechamento da Etapa 1, não o seu início: a planta de fronteiras/portas/circuitos valida e testa sem layout interno.

### 3.2 Renderização e exploração (Etapa 2)

- Reusar `cameraFor/smoothCamera` e o culling existente. `drawDungeon` ganha ramificação do andar novo apenas em: desenho de chão/parede por asset dos Selos, desenho de objetos colocados ordenados por Y da base (empate: objeto antes do personagem), desenho de espelhos/feixe/receptores (Etapa 4) e consulta de descoberta por bitset O(1) no lugar de `includes` (I7).
- **Descoberta por bitset desde a Etapa 2** (não esperar a Etapa 7): `discovered` do andar novo é `{formato:"bitset-v1", w:112, h:88, bits:"<base64>"}` no save e `Uint8Array(1232)` em memória; `discover` marca o raio de visão, `tileVisibility` consulta bit. Andares 1/3 mantêm array `"x,y"` intacto. A Etapa 7 cuida de migração/backup/corrupção, não da troca de formato em si.
- **Minimapa retrato regional**: janela de 32×48 tiles centrada no jogador e clampada ao mapa, célula de 4 px → canvas 128×192 (retrato), mostrando só tiles descobertos (kind só após descoberta, como hoje), com marcadores de entrada/saída/símbolos ativos desenhados em código (forma/cor, sem asset — ícones são lacuna §6.4). Redesenha **só quando muda** (posição, descoberta ou símbolo), nunca por frame. Canvas/toggle existentes são reaproveitados com novo tamanho via CSS; o minimapa dos andares 1/3 não muda.
- Assets preguiçosos por região (§6.5): módulos `selos-assets-*` via `import()` dinâmico ao entrar no andar/setor, fallback procedural existente enquanto carrega. Fora do boot e fora do precache inicial; entram no cache do SW ao buscar (comportamento atual de lazy).

### 3.3 Circuitos, progressão e encontros (Etapas 4–6)

- Estado dos circuitos vive no objeto do andar/expedição: `selos:{circuitos:{arquivo:{espelhos:["/"],ativo:false},...}, simbolosAtivos:0}` — contador **derivado** (recalculado dos flags, nunca gravado como verdade). Como `serializeDungeonRun` já grava a expedição inteira, esse estado persiste desde a Etapa 4; a Etapa 7 só endurece (deltas, migração, corrupção).
- Feixe é função pura `traceBeam(circuito, grid, bloqueios)` em `js/selos.js`: anda tile a tile a partir da fonte, reflete nos espelhos pela tabela aprovada, para em parede/objeto/fora do mapa, e só ativa se entrar no receptor **pela direção aceita**. Sem punição em falha. Recomputado a cada alternância de espelho e ao entrar no andar; desenho é linha azul sobre os tiles do trajeto.
- Interação nova mínima: toque/clique num espelho **adjacente** (Manhattan 1) alterna `/`↔`\` dentro de `transact` (mesma serialização multi-aba do passo); teclado: tecla de interação com o espelho à frente do `facing`. Espelho é sólido (structure com collision no seu tile). Fonte e receptor também sólidos.
- Ativação idempotente no padrão existente (`claimChest`/`resolveBossRewards`): flag `ativo` + `ativadoEm` + id do circuito; resolver de novo não repete efeito nem recompensa. **Recompensa de símbolo além de abrir a saída: não consta** — o plano não inventa nenhuma (§9, D8).
- Saída (42,45): tile de portal caminhável; com <4 símbolos, pisar/tentar mostra feedback com a contagem (ex.: "Símbolos restaurados: 2/4") e **não** transiciona nem grava mudança de andar; com 4 ativos persistidos, segue o fluxo atual de confirmação de descida para o 3º andar. O bloqueio é derivado dos flags a cada tentativa — recarregar não libera nem volta a bloquear indevidamente.
- Encontros: função pura nova `stepEncounterDistance(estado,{elegivel},rng)` em `js/selos.js`, estado `S.encounterDistance={passosDesdeEncontro:0}` usado **só** no 2º andar novo; `stepEncounter` atual continua intocado para 1º/3º (I11). Elegível = passo concluído com movimento real, no andar novo, fora de zona protegida, sem ser transição/teleporte. Após 60 passos elegíveis, cada passo elegível sorteia 0,4% **uma vez, dentro da transação do passo**; encontro zera o contador. Pool/nível: reusar `enemyPoolForFloor(2)` até decisão dos guardiões menores (§9, D2).

### 3.4 Persistência por regeneração + deltas (Etapa 7, desenho desde já)

O andar novo é determinístico (layout fixo versionado). Portanto **não se grava o mapa**: grava-se só o delta.

```jsonc
// dentro de expedition.floors[] do andar 2 (novo formato, só layoutId selos-112x88)
{ "floor": 2, "layoutId": "selos-112x88", "layoutVersion": 1,
  "player": {"x":70,"y":86,"px":70,"py":86},
  "selos": {
    "discovered": {"formato":"bitset-v1","w":112,"h":88,"bits":"<base64 ~1,6 KB>"},
    "circuitos": {"arquivo":{"espelhos":["/"],"ativo":false}, "reliquia":{...}, "guardiao":{...}, "vigia":{...}},
    "bausAbertos": ["selos-bau-1"],
    "passosDesdeEncontro": 0 } }
```

- Na carga/adoção, `generateSelosFloor()` reconstrói grid/structures/objects e aplica o delta (baús abertos, espelhos, flags, descoberta). Save do andar grande fica na casa de **2–3 KB**, contra centenas de KB do formato atual (§1.9) — e o passo volta a custar o mesmo que nos andares pequenos.
- `serializeDungeonRun/restoreDungeonRun` ganham ramificação: andar com `layoutId` selos serializa/restaura por delta; demais andares, caminho atual intacto. `layoutVersion` permite evoluir a planta sem quebrar save: versão desconhecida → não descartar; manter delta e reportar (nunca zerar).
- **Save antigo com expedição em andamento no 2º andar 21×15**: a expedição existente **termina no andar antigo** (grandfather: andar sem `layoutId` continua gerado/restaurado pelo caminho atual); o Domínio dos Selos entra só em expedições novas. Nenhum progresso é convertido à força nem apagado. Alternativa (converter posição/símbolos) não tem base na especificação e é rejeitada neste plano; se o proprietário quiser conversão, é decisão nova (§9, D9).
- Backup antes de qualquer migração: cópia do save bruto numa chave separada `umbra-pals-test-save-v1:backup-pre-selos` gravada e relida (readback) **antes** de escrever o formato novo; só descartar o formato antigo depois de confirmar a escrita nova; migração idempotente (rodar 2× = mesmo resultado); dado corrompido não zera — mantém backup, aborta a migração e segue no formato antigo. Detalhe na Etapa 7.
- Multi-aba: nenhuma máquina nova — tudo passa pelo `transact` existente; alternância de espelho e ativação são intenções revalidadas dentro do lock, como o passo.

### 3.5 Feature flag e rollback

- Constante `SELOS_FLOOR2_ENABLED` (em `js/expedition.js`, junto de `DUNGEON_CONFIG`) controla se expedições novas geram o andar novo. Desligada = comportamento atual completo (2º andar 21×15). Cada etapa entra com a flag desligada e só a Etapa 5/6 (progressão+encontros prontos) propõe ligar — em commit separado, auditável, reversível sem tocar save (expedição já criada com `layoutId` continua restaurável mesmo com flag desligada).
- Bump de versão `?v=` e cache do SW a cada etapa publicada no teste, seguindo o procedimento já usado no projeto (verificar o que o endereço serve, não só o commit).

---

## 4. Etapas, dependências e ordem

Ordem obrigatória da tarefa, com dependências reais:

| Etapa | Entrega | Depende de | Bloqueio externo |
|---|---|---|---|
| 1. Estrutura lógica do mapa | grid 112×88, setores, fronteiras/portas, entrada/retorno/saída, validador automatizado da planta | aprovação deste plano | layout interno dos setores (D1) para fechar conteúdo; planta de fronteiras não depende |
| 2. Renderização, câmera, exploração | desenho do andar novo com culling, bitset em uso, minimapa retrato regional, desempenho medido | 1 | nenhum |
| 3. Integração artística | manifesto dos assets, pacotes lazy por região, objetos colocados com footprint/âncora/colisão, v2 normalizados | 1, 2 | decisões de lacuna de arte (D3–D5) para os itens listados; o resto anda |
| 4. Quatro circuitos | espelhos/fonte/receptor, feixe, interação por toque, ativação idempotente persistida | 1 (coords), 2 (desenho do feixe), 3 (peças) | representação visual / e \ (D4) |
| 5. Progressão e saída | contador derivado, bloqueio/liberação da saída, transição ao Santuário Real | 4 | relação Santuário Real × 3º andar atual (D10) só para texto/destino fino; destino mecânico é o 3º andar existente |
| 6. Encontros e conteúdo | regra 0,4%/60, zonas protegidas, pool atual reusado | 1 (zonas), 2 | guardiões menores (D2) ficam fora até decisão |
| 7. Persistência, migração, compatibilidade | deltas, backup, migração idempotente, corrupção, duas abas, save antigo | 1–6 (formatos finais) | nenhum |

Cada etapa é um commit (ou série curta) na branch de trabalho indicada pelo proprietário na autorização, com testes próprios verdes e relatório para auditoria antes da seguinte. Nenhuma etapa faz merge, PR ou publicação por si — isso continua sendo palavra expressa separada, como no restante do projeto.

---

## 5. Etapas de implementação (detalhe executável)

Convenções de todas as etapas: código novo em módulo puro quando possível; nenhuma mudança de comportamento nos andares 1/3 (teste de regressão §7); testes novos em `tests/selos-*.mjs` rodando com `node tests/<arquivo>.mjs`, sem runner novo; relatório da etapa com comandos e saída real, o que não foi testado e riscos — no padrão já usado com a auditora.

### 5.1 Etapa 1 — Estrutura lógica do mapa

**Objetivo:** planta lógica completa e validada por teste automatizado, ainda sem desenho novo nem flag ligada.

1. Criar `js/selos.js` com constantes: `SELOS_W=112`, `SELOS_H=88`, `SELOS_LAYOUT_ID="selos-112x88"`, `SELOS_LAYOUT_VERSION=1`, tabela de setores (id, nome curto e longo, x0,y0,x1,y1), `sectorAt(x,y)`, `isProtectedTile(x,y)`, lista de portas (tiles de chão de fronteira).
2. `generateSelosFloor()` monta o grid: perímetro parede; fronteiras parede dupla exceto portas (§3.1); interior chão; aplica paredes internas e objetos de `js/selos-layout.js` (na primeira entrega, layout interno vazio ou só obstáculos dos circuitos — conteúdo completo depende de D1); `start={x:70,y:86}`, `exit={x:42,y:45}`; `rooms`/`corridors`/`regions` **vazios** no andar novo (setor é função; nada de `cells` duplicando o mapa — I2/I9); `structures` a partir dos objetos com base sólida; `chests` a partir do layout (ids estáveis `selos-bau-N`).
3. Representações: parede/piso = grid 1/0; porta = chão de fronteira (sem entidade; marco visual é Etapa 3); objeto sólido = structure com `collision` na base; objeto decorativo de chão = `objects` sem colisão; espelho/fonte/receptor entram como structures na Etapa 4 (coordenadas já reservadas e validadas aqui como tiles livres e sólidos futuros).
4. Regras de colisão: as existentes (`isWalkable`), sem alteração. Limites: fora de 0≤x<112, 0≤y<88 nunca caminhável. Diagonal continua sem cortar canto (`resolveDiagonalStep` usa `isWalkable`).
5. Conexões: grafo de setores derivado das portas (anel + 2 atalhos verticais internos); validador confere que cada porta liga os dois setores vizinhos e que não há outra abertura de fronteira.
6. **Validação automatizada da planta** (`tests/selos-planta.mjs`), antes de qualquer integração no jogo:
   - dimensões, índice `y*112+x` sem colisão, perímetro fechado;
   - exatamente as portas aprovadas abertas, todo o resto da fronteira parede;
   - BFS a partir da entrada (70,86) alcança: os 8 setores, a saída (42,45), os 4 receptores e um tile adjacente a cada espelho/fonte (interação futura), sem atravessar parede;
   - nenhum setor isolado; nenhum tile de chão inalcançável fora de bolsões declarados no layout (bolsão não declarado = falha);
   - coordenadas de circuito/obstáculo dentro do setor certo e sobre chão (antes de virarem sólidos);
   - entrada e saída em chão, não sobrepostas a objeto/baú.
7. Integração mínima atrás da flag: `generateFiniteFloor` desvia para `generateSelosFloor` só quando `floor===2 && SELOS_FLOOR2_ENABLED` (flag desligada nesta etapa). `ensureFloor/saveFloorState` reusados sem alteração.
8. Efeito nos andares 1/3: nenhum (ramificação nova, flag desligada). Regressão: suíte atual completa.

**Aceitação da etapa:** `node tests/selos-planta.mjs` verde; suíte existente verde; relatório com a planta impressa em ASCII (112×88 reduzida por setor) para conferência visual da auditora.

### 5.2 Etapa 2 — Renderização, câmera e exploração

1. Bitset em `js/selos.js`: `createDiscovered()`, `markDiscovered(bits,x,y)`, `isDiscovered(bits,x,y)`, `discoveredToBase64/fromBase64` com validação de tamanho (1.232 bytes) e ordem de bits fixa (bit `y*112+x`, LSB primeiro dentro do byte). `discover/tileVisibility` ganham ramificação por `layoutId`: andar novo usa bitset O(1); andares 1/3, caminho atual intacto.
2. `drawDungeon`: ramificação do andar novo para chão/parede (ainda com textura procedural/placeholder de paleta Selos nesta etapa — arte final é Etapa 3), objetos ordenados por Y da base com empate objeto-antes-do-personagem, fog consultando bitset. Culling existente mantido; teto de tiles desenhados por frame = viewport+ margem (11×9), independente do tamanho do mapa.
3. Escala do jogador: no andar novo, usar profundidade pela posição na tela (câmera), não `py/(H-1)` (I15) — mudança contida na ramificação; andares 1/3 intactos.
4. Minimapa retrato regional (§3.2): `buildMinimapRegional(map,player,{w:32,h:48})` puro em `js/expedition.js` ou `js/selos.js`; desenho com célula 4 px em canvas 128×192; redesenho só em mudança (posição/descoberta/símbolo), com contador de redesenhos exposto para teste; marcadores de entrada/saída/símbolos em código. Toggle e estado inicial oculto mantidos. Minimapa dos andares 1/3 sem alteração.
5. Carregamento sob demanda: nesta etapa, só a infraestrutura — `ensureSelosAssets(regiao)` com `import()` dinâmico, promessa cacheada e fallback (padrão `ensureBauSprites`), disparado ao entrar no andar e ao cruzar para setor de outra região; pacotes reais entram na Etapa 3. SW: módulos lazy fora do precache (como hoje), cache ao buscar; bump de `?v=` e nome de cache.
6. Desempenho móvel — orçamento e medição, não promessa:
   - frame de masmorra: tiles desenhados ≤ 99; objetos ordenados só os do viewport+ margem (índice espacial simples por setor ou lista filtrada por bounding box — medir antes de otimizar);
   - passo: custo de transação medido com descoberta cheia (bitset) vs. formato antigo; meta: não pior que o passo atual nos andares pequenos (medir e registrar números);
   - minimapa: 0 redesenhos com jogador parado;
   - memória: grid 9.856 B + bitset 1.232 B + objetos do layout; imagens decodificadas só da região atual (Etapa 3 mede).
   - Medição em Node (harness) + roteiro curto no Motorola ao fim da etapa (flag ligada só para o teste, em branch de teste): atravessar o Pátio, abrir/fechar minimapa, cruzar duas portas. Resultado do aparelho é decisivo sobre o harness.
7. Efeito nos andares 1/3: nenhum visual; `discover/tileVisibility/drawMinimap` antigos intactos atrás da ramificação.

**Aceitação:** `tests/selos-render.mjs` verde (câmera nas 4 bordas e cantos, culling, bitset ida/volta, minimapa regional clamp e não-revelação do desconhecido, profundidade/empate); medição de passo registrada; Motorola sem travamento perceptível no roteiro.

### 5.3 Etapa 3 — Integração artística

Detalhe completo em §6 (mapeamento dos 87 arquivos, lacunas, empacotamento). Resumo executável:

1. `tools/selos-empacotar-assets.mjs` converte os PNG lógicos (81 + 3 v2) para WebP data-URI nos módulos lazy por região, **excluindo** dourados/cópias/originais/pranchas; normaliza os 3 v2 para o canvas do `inventario.json` (b-13: 1664×256; c-17/c-18: 384×128) antes de converter; preserva prefixo `disco-` nos ids.
2. Manifesto em código (`SELOS_ASSETS`): id → {módulo, footprint em tiles, âncora centro-inferior, camada (piso/objeto/parede), colisão da base}. Fonte dos valores: tabela §6.3.
3. `js/selos-layout.js` recebe os objetos colocados por setor (asset, x, y) seguindo as regras de composição de §6.4; validador da Etapa 1 passa a conferir: objeto dentro do setor, footprint sem invadir porta/circuito/entrada/saída, base sólida não fechando passagem única (BFS continua alcançando tudo), nenhum asset dourado colocado.
4. Desenho: piso na camada de chão; parede/objeto ancorado centro-inferior na base, extensão acima sem colisão, ordenação Y da base com empate objeto-antes-do-personagem; peças de piso A desenhadas pelo conteúdo (canvas 128×256 com topo transparente — ancorar pela base, não pelo topo do canvas).
5. Efeito nos andares 1/3: nenhum (pacotes e desenho só do andar novo).

**Aceitação:** `tests/selos-assets.mjs` verde (manifesto × arquivos, dimensões, nenhum dourado, ids sem colisão); prancha de contato do andar montado (captura por setor) para auditoria visual; tamanho dos pacotes registrado.

### 5.4 Etapa 4 — Quatro circuitos dos símbolos

Coordenadas, orientações e trajetos **exatamente como aprovados** (especificação, Fase C.1 + complementação). Reflexões: `/` N→E, E→N, S→W, W→S; `\` N→W, W→N, S→E, E→S.

| # | Símbolo (nome provisório) / setor | Fonte | Espelhos (inicial → solução) | Receptor (direção aceita) | Interações |
|---|---|---|---|---|---|
| 1 | Arquivo / Arquivo Real | (10,10) emite E | (18,10): `/` → `\` (feixe E→S) | (18,18), aceita feixe sentido sul (vindo do norte) | 1 |
| 2 | Relíquia / Câmara das Relíquias | (10,60) emite E | (18,60): `/`→`\` (E→S); (18,70): `/`→`\` (S→E) | (26,70), aceita feixe sentido leste | 2 |
| 3 | Guardião / Ala dos Guardiões | (95,60) emite W | (90,60): `\`→`/` (W→S); (90,70): `/`→`\` (S→E); (98,70): `/`→`\` (E→S) | (98,78), aceita feixe sentido sul | 3 |
| 4 | Vigia / Salão dos Espelhos | (60,10) emite E | (66,10): `/`→`\` (E→S); (66,20): `/`→`\` (S→E); (76,20): `/`→`\` (E→S); (76,30): `\`→`/` (S→W) | (66,30), aceita feixe sentido oeste | 4 |

Trajetos da solução: 1) (10,10)→E→(18,10)→S→(18,18). 2) (10,60)→E→(18,60)→S→(18,70)→E→(26,70). 3) (95,60)→W→(90,60)→S→(90,70)→E→(98,70)→S→(98,78), obstáculos aprovados em (93,65), (95,73), (88,75), fora dos segmentos da solução. 4) (60,10)→E→(66,10)→S→(66,20)→E→(76,20)→S→(76,30)→W→(66,30). Estado inicial = oposto da solução em **todos** os espelhos (10 no total); nenhum circuito nasce resolvido.

1. Entidades: fonte, espelhos e receptor são structures sólidas nos tiles acima; obstáculos do circuito 3 são grid=1 ou structure sólida (bloqueiam passo e feixe). Nenhum outro obstáculo de circuito é inventado — os demais circuitos não têm obstáculos aprovados.
2. `traceBeam` puro (§3.3): obstáculos = grid=1, base sólida de structure, fonte/espelho/receptor de qualquer circuito (feixe não atravessa peça de outro circuito); teto de passos do feixe = 4×(112+88) com detecção de ciclo (par tile+direção repetido encerra) — circuito mal montado nunca trava o jogo.
3. Interação: toque/clique em espelho adjacente alterna; teclado interage com o espelho à frente. Cada alternância é intenção em `transact`: relê estado, alterna só aquele espelho, recomputa feixe, e se o receptor aceitar, ativa o símbolo **na mesma escrita**. Falha de gravação → nada muda (nem espelho, nem flag) e o retry reaplica a mesma intenção sem duplicar (T06).
4. Feedback: feixe sempre visível como linha azul nos tiles do trajeto atual (certo ou errado — é assim que o jogador lê o puzzle); receptor acende ao aceitar; som de ativação reusando o mecanismo de áudio existente (se não houver som adequado, registrar como pendência cosmética, não inventar asset); símbolo ativo muda o disco/selo do setor (peças e-13/e-14, disco-e-01/e-02 — §6).
5. Ativação individual e idempotente (§3.3); resolver um circuito não toca os outros; qualquer ordem funciona porque não há dependência entre circuitos nem contador gravado.
6. Representação visual do espelho: as peças e-01..e-04 são espelhos frontais, **não** estados `/` e `\` (§6.4, lacuna 6). Plano sem arte nova: objeto de 1 tile com a peça frontal + indicador diagonal desenhado em código (linha `/` ou `\` sobre a base) que gira ao alternar — legível e honesto. Se o proprietário preferir arte de 2 estados, é pedido de arte novo fora desta etapa (D4).
7. Reset manual de espelhos: constava em propostas anteriores e **não consta** na especificação aprovada (só "puzzle/reset" na matriz de testes). Não implementar sem decisão (D11); alternar de volta já desfaz qualquer estado.
8. Efeito nos andares 1/3: nenhum.

**Aceitação:** `tests/selos-circuitos.mjs` cobrindo T01–T09 da especificação + feixe bloqueado por obstáculo/parede, receptor por direção errada, ordens diferentes de resolução (permutação dos 4), duplicação, falha de gravação injetada.

### 5.5 Etapa 5 — Progressão e saída

1. Contador derivado: `simbolosAtivos(circuitos)` conta flags `ativo` persistidos; UI do andar mostra "Símbolos: N/4" onde já houver HUD da masmorra (sem tela nova).
2. Saída (42,45) com N<4: tentativa mostra feedback com N/4, não transiciona, não grava troca de andar, não consome encontro nem passo elegível; supressão de repetição até sair do tile, reusando o padrão `cancelSuppress/arrivalDisarm` existente.
3. Com N=4: fluxo atual de confirmação de descida; destino mecânico = 3º andar existente (`ensureFloor(3)`, jogador no start salvo), Draughen e salão do trono intocados. Textos: chamar o destino de Santuário Real só se o proprietário confirmar que é o 3º andar atual (D10); até lá, texto neutro de descida.
4. Recarregar/adoptar de outra aba: bloqueio sempre derivado dos flags relidos — 3 símbolos nunca liberam, 4 sempre liberam, sem estado "desbloqueado" gravado à parte que possa dessincronizar.
5. Retorno: entrada (70,86) sobe ao 1º andar pelo fluxo atual (jogador sobre o exit do 1º andar), com confirmação e desarmamento existentes.
6. Ligar `SELOS_FLOOR2_ENABLED` em commit próprio ao fim desta etapa (ou da 6, decisão do proprietário na autorização), com bump de versão e verificação do servido.
7. Efeito nos andares 1/3: nenhum, exceto receber o jogador vindo do 2º andar novo pelos fluxos existentes.

**Aceitação:** testes de 3 símbolos bloqueado / 4º libera / recarga mantém / tentativa bloqueada não grava; playtest curto no Motorola do caminho entrada→1 circuito→saída bloqueada.

### 5.6 Etapa 6 — Encontros e conteúdo

1. `stepEncounterDistance` puro + estado `S.encounterDistance` (§3.3), ligado só no andar novo dentro da transação de `move`, no mesmo ponto onde hoje chama `stepEncounter` (ramificação por `layoutId`). Sorteio único por passo elegível, dentro da transação, com o mesmo mecanismo de pendente+readback antes de abrir batalha.
2. Elegibilidade exata: passo com movimento concluído **e** tile de destino fora de zona protegida **e** não ser transição/teleporte/retorno **e** não ser passo bloqueado/parado. Passo em zona protegida não incrementa nem sorteia e **não zera** o contador (diferença deliberada para o `safe` atual, que zera pressão — a especificação diz "não conta nem sorteia", não "reinicia").
3. Após encontro (batalha aberta a partir do pendente), contador volta a 0. Fuga/derrota/vitória não rearmam nada além disso. Proteção pós-batalha de 4 passos: não consta para este modelo — não aplicar até decisão (D7); se aplicada depois, conta como passos não elegíveis sem zerar o contador.
4. Conteúdo: pool e nível atuais do andar 2 (`enemyPoolForFloor(2)`, nível fixo 2) reusados. **Guardiões menores não são inventados**: sem espécie, posição, atributo ou recompensa até decisão do proprietário/auditora (D2). Baús do andar novo usam `claimChest/chestReward` atuais, loot idêntico por categoria; posições/quantidades dependem do layout interno (D1).
5. Estatística de aceitação: simulação semeada em teste reproduzindo a ordem de grandeza aprovada (média ≈1,1 encontro no 1º minuto de passos elegíveis contínuos, ≈11 em 10 min), com tolerância registrada — não é teste de igualdade exata.
6. Efeito nos andares 1/3: nenhum (`stepEncounter` intocado).

**Aceitação:** `tests/selos-encontros.mjs` (60 passos sem sorteio, sorteio único, zona protegida, transição, reinício, simulação semeada); nenhuma batalha abre sem pendente persistido e relido.

### 5.7 Etapa 7 — Persistência, migração e compatibilidade

1. Serialização por deltas do andar novo (§3.4) em `serializeDungeonRun/restoreDungeonRun`, com ramificação por `layoutId`; andares 1/3 e expedição legada no formato atual, intactos.
2. Migração do descoberto: o andar novo já nasce em bitset (Etapa 2); a migração aqui é do **save como um todo** ao ligar a flag: antes da primeira escrita em formato novo, gravar backup bruto em `umbra-pals-test-save-v1:backup-pre-selos`, reler e conferir (readback com `_rev/_instance`), só então escrever; manter o backup até o proprietário autorizar descartar (não apagar sozinho). Função genérica `migrarDescoberto(listaXY,w,h)` com validação de coordenadas (inválidas ignoradas, contadas no relatório), idempotente, para qualquer lista `"x,y"` que precise virar bitset.
3. Validação na restauração do delta: `layoutVersion` conhecida, bitset com tamanho/base64 válidos, circuitos com ids conhecidos e orientações ∈ {`/`,`\`}, flags booleanas, baús abertos só ids do layout, posição dentro do mapa e sobre chão (se inválida, volta à entrada (70,86) sem apagar o resto). Campo desconhecido é preservado, não descartado.
4. Corrupção: bitset inválido → descoberta vazia **só daquele andar**, símbolos/baús/posição preservados, backup mantido, evento registrado no log do jogo; save inteiro corrompido → comportamento atual (`storage-corrupt`, sem zerar). Nenhum caminho apaga progresso por erro de formato.
5. Falha de gravação: padrão atual (snapshot restaurado + retry idêntico) vale para passo, alternância de espelho, ativação e transição; ativação de símbolo nunca aparece sem escrita confirmada (T06).
6. Duas abas: intenções novas (alternar espelho, tentar saída) revalidadas dentro do lock sobre o estado vigente; adoção reconstrói o andar a partir do delta sem republicar; timers de batalha existentes inalterados. Teste de duas instâncias no harness atual (`integration-tabs.mjs` como modelo).
7. Compatibilidade: save anterior à flag abre e joga (expedição legada termina no 2º andar antigo, §3.4); save com andar novo aberto em código com flag desligada continua restaurável; `bossProgress`, pedra, roster e demais sistemas fora da expedição intocados.
8. Efeito nos andares 1/3: nenhum de formato; só a chave de backup nova aparece no `localStorage`.

**Aceitação:** `tests/selos-persistencia.mjs` (migração ida/volta, idempotência, corrupção parcial e total, falha de gravação injetada, duas abas alternando o mesmo espelho, save antigo fixture, tamanho do save com descoberta cheia registrado).

---


| layoutId | string, campo a implementar | — | layout selos v1 | criação | gravar na criação | ler antes regenerar | conhecido | versão desconhecida: não descartar |
| versão save | inteiro, campo a implementar | — | atual | migração | gravar após migração validada | ler primeiro | suportada | preservar original |
| hash layout | string, campo a implementar | grid regenerado | hash v1 | criação | gravar criação | comparar regenerado | idêntico | incompatível: backup, não zerar |
| posição X/Y | inteiros | jogador | (70,86) | passo | transação do passo | após layout | tile livre | inválida: entrada |
| px/py | números se necessário | render | derivada | passo | só se não derivável | derivar de X/Y | coerente | recalcular |
| orientação jogador | enum | jogador | norte | virar | transação | restaurar | válida | norte |
| bitset descoberta | 1232 bytes | campo a implementar | zeros | descoberta | transação passo | aplicar layout | tamanho exato | preservar backup |
| espelhos circuito1-4 | / ou \ cada | campo a implementar | iniciais C.1 | toque | transação toque | restaurar | / ou \ | inicial |
| símbolo1-4 flags | booleanos individuais | campo a implementar | false | ativação | transação ativação | antes saída | booleanos | false sem apagar outros |
| baús abertos | IDs estáveis | campo a implementar | vazio | claim | transação claim | marcar | IDs existem | ignorar desconhecido |
| contador encontros | inteiro | campo a implementar | 0 | passo elegível | transação passo | restaurar | >=0 | 0 |
Procedimentos: backup versionado antes gravar, gravar, readback, integridade,
falha recupera backup, versão/hash desconhecido preserva, corrompido não zera,
duas abas conflito detectado sem sobrescrever mais recente, sem duplicação.
Meta 2–3 KB não comprovada: medir saves representativos completos.

## 6. Mapeamento dos assets (Etapa 3)

### 6.1 Regras aplicadas a todas as peças

Tile lógico 128 px; âncora centro-inferior (baseline na base do tile); profundidade = Y da base, empate objeto antes do personagem; piso desenha na camada de chão (Y não ordena); extensão visual acima da base sem colisão; base sólida colide no footprint. Dimensões abaixo foram **medidas no arquivo real** (canvas e bounding box do alpha; 84/84 conferem com `inventario.json`). Ocupação lógica = footprint (largura do canvas/128 × 1 fileira de base; canais confirmados assim na auditoria) × tamanho visual do canvas em tiles. Colisão é derivada do tipo da peça (os documentos não trazem colisão por asset) e está marcada como derivada. Setor de destino: **não consta por asset** em nenhum documento — a coluna reproduz o grupo aprovado na fase B1; a atribuição fina por peça é proposta da Etapa 3 junto do layout interno (D1), não dado existente.

### 6.2 Grupos

- **A** (18) piso/parede — todos os setores. **B** (13) arcos/portas/escadas — fronteiras entre setores. **C** (18) colunas/estátuas/pedestais — Pátio e galerias. **D** (15) canais de água (d-01..d-07) e objetos decorativos (d-08..d-15) — Pátio/Cristais. **E** (20) discos-selo, espelhos, lanternas, placas, cristais, selos de piso, alavanca — Espelhos/Cristais/Quatro Símbolos.
- Conjunto lógico de uso no 2º andar: **81 preparados + 3 v2 = 84**. Linhas 31, 48, 49 da tabela (b-13/c-17/c-18 dourados) são os substituídos, reservados ao 3º andar/Santuário; linhas 85–87 são os v2 que entram no lugar, após normalização de escala (§6.5).

### 6.3 Tabela completa — 87 arquivos (84 preparados + 3 v2)

| # | asset | setor de destino | função visual | dimensões px medidas | ocupação lógica (tiles) | âncora | profundidade | colisão |
|---|---|---|---|---|---|---|---|---|
| 1 | `auditoria-selos-assets/preparados/A/a-01.png` | não consta por asset; grupo A → todos os setores | piso de lajes (4 placas) | 128×256 (conteúdo 128×135) | 1×1 (piso); canvas 1×2 c/ topo transparente | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 2 | `auditoria-selos-assets/preparados/A/a-02.png` | não consta por asset; grupo A → todos os setores | piso/parede de tijolos | 128×256 (conteúdo 128×135) | 1×1 (piso); canvas 1×2 c/ topo transparente | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 3 | `auditoria-selos-assets/preparados/A/a-03.png` | não consta por asset; grupo A → todos os setores | piso com faixa/canal luminoso horizontal | 128×256 (conteúdo 128×135) | 1×1 (piso); canvas 1×2 c/ topo transparente | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 4 | `auditoria-selos-assets/preparados/A/a-04.png` | não consta por asset; grupo A → todos os setores | piso com curva de canal luminoso (canto) | 128×256 (conteúdo 128×134) | 1×1 (piso); canvas 1×2 c/ topo transparente | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 5 | `auditoria-selos-assets/preparados/A/a-05.png` | não consta por asset; grupo A → todos os setores | painel de parede com friso azul | 128×384 (conteúdo 128×300) | 1×1 base; visual 1×3 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — tile de parede (base); extensão acima sem colisão |
| 6 | `auditoria-selos-assets/preparados/A/a-06.png` | não consta por asset; grupo A → todos os setores | painel de parede com nicho em arco azul | 128×384 (conteúdo 128×297) | 1×1 base; visual 1×3 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — tile de parede (base); extensão acima sem colisão |
| 7 | `auditoria-selos-assets/preparados/A/a-07.png` | não consta por asset; grupo A → todos os setores | painel de parede com treliça/vitral azul | 128×384 (conteúdo 128×300) | 1×1 base; visual 1×3 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — tile de parede (base); extensão acima sem colisão |
| 8 | `auditoria-selos-assets/preparados/A/a-08.png` | não consta por asset; grupo A → todos os setores | painel de parede rachado c/ energia azul | 128×384 (conteúdo 128×297) | 1×1 base; visual 1×3 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — tile de parede (base); extensão acima sem colisão |
| 9 | `auditoria-selos-assets/preparados/A/a-09.png` | não consta por asset; grupo A → todos os setores | canto/pilastra de parede | 128×384 (conteúdo 128×299) | 1×1 base; visual 1×3 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — tile de parede (base); extensão acima sem colisão |
| 10 | `auditoria-selos-assets/preparados/A/a-10.png` | não consta por asset; grupo A → todos os setores | canto/pilastra de parede (variante) | 128×384 (conteúdo 128×301) | 1×1 base; visual 1×3 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — tile de parede (base); extensão acima sem colisão |
| 11 | `auditoria-selos-assets/preparados/A/a-11.png` | não consta por asset; grupo A → todos os setores | faixa vertical estreita de parede | 128×256 (conteúdo 27×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — tile de parede (base); extensão acima sem colisão |
| 12 | `auditoria-selos-assets/preparados/A/a-12.png` | não consta por asset; grupo A → todos os setores | faixa vertical estreita rachada | 128×256 (conteúdo 54×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — tile de parede (base); extensão acima sem colisão |
| 13 | `auditoria-selos-assets/preparados/A/a-13.png` | não consta por asset; grupo A → todos os setores | friso horizontal de parede c/ gema | 128×128 (conteúdo 128×71) | 1×1 base; visual 1×1 | centro-inferior | Y da parede hospedeira | não — decorativo/efeito sobre parede/água (extensão sem colisão) |
| 14 | `auditoria-selos-assets/preparados/A/a-14.png` | não consta por asset; grupo A → todos os setores | rodapé/saliência horizontal de parede | 128×128 (conteúdo 128×36) | 1×1 base; visual 1×1 | centro-inferior | Y da parede hospedeira | não — decorativo/efeito sobre parede/água (extensão sem colisão) |
| 15 | `auditoria-selos-assets/preparados/A/a-15.png` | não consta por asset; grupo A → todos os setores | piso de lajes (variante) | 128×256 (conteúdo 128×134) | 1×1 (piso); canvas 1×2 c/ topo transparente | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 16 | `auditoria-selos-assets/preparados/A/a-16.png` | não consta por asset; grupo A → todos os setores | piso com junção em T de canal luminoso | 128×256 (conteúdo 128×135) | 1×1 (piso); canvas 1×2 c/ topo transparente | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 17 | `auditoria-selos-assets/preparados/A/a-17.png` | não consta por asset; grupo A → todos os setores | piso com cruzamento (+) de canal luminoso | 128×256 (conteúdo 128×135) | 1×1 (piso); canvas 1×2 c/ topo transparente | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 18 | `auditoria-selos-assets/preparados/A/a-18.png` | não consta por asset; grupo A → todos os setores | piso com medalhão/selo luminoso central | 128×256 (conteúdo 128×135) | 1×1 (piso); canvas 1×2 c/ topo transparente | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 19 | `auditoria-selos-assets/preparados/B/b-01.png` | não consta por asset; grupo B → fronteiras/portas entre setores | arco aberto ornamentado | 256×256 (conteúdo 256×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | parcial — pilares/laterais colidem; vão é passagem |
| 20 | `auditoria-selos-assets/preparados/B/b-02.png` | não consta por asset; grupo B → fronteiras/portas entre setores | arco com grade fechada | 256×256 (conteúdo 233×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — grade/portão/porta fechada bloqueia o vão |
| 21 | `auditoria-selos-assets/preparados/B/b-03.png` | não consta por asset; grupo B → fronteiras/portas entre setores | arco ogival aberto | 256×256 (conteúdo 173×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | parcial — pilares/laterais colidem; vão é passagem |
| 22 | `auditoria-selos-assets/preparados/B/b-04.png` | não consta por asset; grupo B → fronteiras/portas entre setores | arco com portão de ferro fechado | 256×256 (conteúdo 203×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — grade/portão/porta fechada bloqueia o vão |
| 23 | `auditoria-selos-assets/preparados/B/b-05.png` | não consta por asset; grupo B → fronteiras/portas entre setores | porta fechada em arco | 256×256 (conteúdo 183×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — grade/portão/porta fechada bloqueia o vão |
| 24 | `auditoria-selos-assets/preparados/B/b-06.png` | não consta por asset; grupo B → fronteiras/portas entre setores | arco em ruína | 256×256 (conteúdo 203×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | parcial — pilares/laterais colidem; vão é passagem |
| 25 | `auditoria-selos-assets/preparados/B/b-07.png` | não consta por asset; grupo B → fronteiras/portas entre setores | arco de túnel/passagem | 256×256 (conteúdo 219×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | parcial — pilares/laterais colidem; vão é passagem |
| 26 | `auditoria-selos-assets/preparados/B/b-08.png` | não consta por asset; grupo B → fronteiras/portas entre setores | escadaria larga c/ cristais | 256×256 (conteúdo 249×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | transição — escada não bloqueia o eixo; laterais sólidas (não consta nos docs) |
| 27 | `auditoria-selos-assets/preparados/B/b-09.png` | não consta por asset; grupo B → fronteiras/portas entre setores | escadaria larga | 384×256 (conteúdo 300×256) | 3×1 base; visual 3×2 | centro-inferior | Y da base; empate: objeto antes do personagem | transição — escada não bloqueia o eixo; laterais sólidas (não consta nos docs) |
| 28 | `auditoria-selos-assets/preparados/B/b-10.png` | não consta por asset; grupo B → fronteiras/portas entre setores | escadaria estreita | 256×256 (conteúdo 156×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | transição — escada não bloqueia o eixo; laterais sólidas (não consta nos docs) |
| 29 | `auditoria-selos-assets/preparados/B/b-11.png` | não consta por asset; grupo B → fronteiras/portas entre setores | nicho/lareira em arco na parede | 384×256 (conteúdo 295×256) | 3×1 base; visual 3×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — nicho em parede sólida |
| 30 | `auditoria-selos-assets/preparados/B/b-12.png` | não consta por asset; grupo B → fronteiras/portas entre setores | meio-arco de canto c/ lanterna | 256×256 (conteúdo 159×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | parcial — pilares/laterais colidem; vão é passagem |
| 31 | `auditoria-selos-assets/preparados/B/b-13.png` | não consta por asset; grupo B → fronteiras/portas entre setores | acabamento fino em arco DOURADO (original) | 1664×256 (conteúdo 1598×256) | 13×1 base; visual 13×2 | centro-inferior | Y da parede hospedeira | não — decorativo/efeito sobre parede/água (extensão sem colisão) |
| 32 | `auditoria-selos-assets/preparados/C/c-01.png` | não consta por asset; grupo C → Pátio/galerias | coluna c/ núcleo azul | 128×256 (conteúdo 108×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 33 | `auditoria-selos-assets/preparados/C/c-02.png` | não consta por asset; grupo C → Pátio/galerias | coluna c/ cristais azuis | 128×256 (conteúdo 110×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 34 | `auditoria-selos-assets/preparados/C/c-03.png` | não consta por asset; grupo C → Pátio/galerias | coluna quebrada | 256×256 (conteúdo 131×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 35 | `auditoria-selos-assets/preparados/C/c-04.png` | não consta por asset; grupo C → Pátio/galerias | aglomerado pequeno de cristais | 256×128 (conteúdo 133×128) | 2×1 base; visual 2×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 36 | `auditoria-selos-assets/preparados/C/c-05.png` | não consta por asset; grupo C → Pátio/galerias | capitel/pedestal curto | 128×128 (conteúdo 91×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 37 | `auditoria-selos-assets/preparados/C/c-06.png` | não consta por asset; grupo C → Pátio/galerias | base redonda de coluna | 128×128 (conteúdo 123×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 38 | `auditoria-selos-assets/preparados/C/c-07.png` | não consta por asset; grupo C → Pátio/galerias | coluna caída (deitada) | 256×128 (conteúdo 173×128) | 2×1 base; visual 2×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 39 | `auditoria-selos-assets/preparados/C/c-08.png` | não consta por asset; grupo C → Pátio/galerias | topo octogonal de pedestal | 128×128 (conteúdo 128×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 40 | `auditoria-selos-assets/preparados/C/c-09.png` | não consta por asset; grupo C → Pátio/galerias | estátua de cavaleiro | 128×256 (conteúdo 108×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 41 | `auditoria-selos-assets/preparados/C/c-10.png` | não consta por asset; grupo C → Pátio/galerias | estátua encapuzada c/ orbe | 128×256 (conteúdo 111×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 42 | `auditoria-selos-assets/preparados/C/c-11.png` | não consta por asset; grupo C → Pátio/galerias | estátua alada | 256×256 (conteúdo 156×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 43 | `auditoria-selos-assets/preparados/C/c-12.png` | não consta por asset; grupo C → Pátio/galerias | estátua de figura de manto c/ orbe | 128×256 (conteúdo 113×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 44 | `auditoria-selos-assets/preparados/C/c-13.png` | não consta por asset; grupo C → Pátio/galerias | pedestal c/ cristal azul | 256×256 (conteúdo 156×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 45 | `auditoria-selos-assets/preparados/C/c-14.png` | não consta por asset; grupo C → Pátio/galerias | pedestal liso | 256×256 (conteúdo 162×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 46 | `auditoria-selos-assets/preparados/C/c-15.png` | não consta por asset; grupo C → Pátio/galerias | laje/monólito quebrado | 128×128 (conteúdo 110×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 47 | `auditoria-selos-assets/preparados/C/c-16.png` | não consta por asset; grupo C → Pátio/galerias | entulho c/ cristais | 256×128 (conteúdo 140×128) | 2×1 base; visual 2×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 48 | `auditoria-selos-assets/preparados/C/c-17.png` | não consta por asset; grupo C → Pátio/galerias | tampo de pedestal DOURADO (original, truncado embaixo) | 384×128 (conteúdo 292×128) | 3×1 base; visual 3×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 49 | `auditoria-selos-assets/preparados/C/c-18.png` | não consta por asset; grupo C → Pátio/galerias | tampo de pedestal DOURADO variante (original, truncado) | 384×128 (conteúdo 289×128) | 3×1 base; visual 3×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 50 | `auditoria-selos-assets/preparados/D/d-01.png` | não consta por asset; grupo D → Pátio/Cristais | trecho reto de canal de água | 384×128 (conteúdo 345×128) | 3×1 base; visual 3×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — água/bacia não atravessável (footprint) |
| 51 | `auditoria-selos-assets/preparados/D/d-02.png` | não consta por asset; grupo D → Pátio/Cristais | trecho reto de canal de água | 384×128 (conteúdo 373×128) | 3×1 base; visual 3×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — água/bacia não atravessável (footprint) |
| 52 | `auditoria-selos-assets/preparados/D/d-03.png` | não consta por asset; grupo D → Pátio/Cristais | trecho reto alongado de canal c/ bordas segmentadas | 512×128 (conteúdo 444×128) | 4×1 base; visual 4×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — água/bacia não atravessável (footprint) |
| 53 | `auditoria-selos-assets/preparados/D/d-04.png` | não consta por asset; grupo D → Pátio/Cristais | trecho reto alongado de canal | 512×128 (conteúdo 452×128) | 4×1 base; visual 4×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — água/bacia não atravessável (footprint) |
| 54 | `auditoria-selos-assets/preparados/D/d-05.png` | não consta por asset; grupo D → Pátio/Cristais | trecho reto alongado de canal | 512×128 (conteúdo 455×128) | 4×1 base; visual 4×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — água/bacia não atravessável (footprint) |
| 55 | `auditoria-selos-assets/preparados/D/d-06.png` | não consta por asset; grupo D → Pátio/Cristais | frente curva de bacia/reservatório octogonal | 512×128 (conteúdo 409×128) | 4×1 base; visual 4×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — água/bacia não atravessável (footprint) |
| 56 | `auditoria-selos-assets/preparados/D/d-07.png` | não consta por asset; grupo D → Pátio/Cristais | efeito respingo/queda de água luminosa | 384×128 (conteúdo 322×128) | 3×1 base; visual 3×1 | centro-inferior | Y da base; empate: objeto antes do personagem | não — decorativo/efeito sobre parede/água (extensão sem colisão) |
| 57 | `auditoria-selos-assets/preparados/D/d-08.png` | não consta por asset; grupo D → Pátio/Cristais | candelabro | 128×128 (conteúdo 74×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 58 | `auditoria-selos-assets/preparados/D/d-09.png` | não consta por asset; grupo D → Pátio/Cristais | braseiro de chama azul em tripé alto | 128×128 (conteúdo 56×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 59 | `auditoria-selos-assets/preparados/D/d-10.png` | não consta por asset; grupo D → Pátio/Cristais | urna/vaso ornamentado | 128×128 (conteúdo 80×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 60 | `auditoria-selos-assets/preparados/D/d-11.png` | não consta por asset; grupo D → Pátio/Cristais | floreira c/ cristais | 256×128 (conteúdo 144×128) | 2×1 base; visual 2×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 61 | `auditoria-selos-assets/preparados/D/d-12.png` | não consta por asset; grupo D → Pátio/Cristais | planta em vaso | 128×128 (conteúdo 108×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 62 | `auditoria-selos-assets/preparados/D/d-13.png` | não consta por asset; grupo D → Pátio/Cristais | braseiro baixo de chama azul | 128×128 (conteúdo 82×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 63 | `auditoria-selos-assets/preparados/D/d-14.png` | não consta por asset; grupo D → Pátio/Cristais | bandeja de velas | 128×128 (conteúdo 125×128) | 1×1 base; visual 1×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 64 | `auditoria-selos-assets/preparados/D/d-15.png` | não consta por asset; grupo D → Pátio/Cristais | banco | 256×128 (conteúdo 175×128) | 2×1 base; visual 2×1 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 65 | `auditoria-selos-assets/preparados/E/disco-e-01.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | disco-selo inativo (aro liso) | 128×128 (conteúdo 128×128) | 1×1 base; visual 1×1 | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 66 | `auditoria-selos-assets/preparados/E/disco-e-02.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | disco-selo ativo (centro luminoso) | 128×128 (conteúdo 128×128) | 1×1 base; visual 1×1 | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 67 | `auditoria-selos-assets/preparados/E/disco-e-03.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | metade de disco-selo | 128×128 (conteúdo 59×128) | 1×1 base; visual 1×1 | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 68 | `auditoria-selos-assets/preparados/E/disco-e-04.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | metade de disco-selo (variante) | 128×128 (conteúdo 59×128) | 1×1 base; visual 1×1 | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 69 | `auditoria-selos-assets/preparados/E/e-01.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | espelho ornamental claro | 256×256 (conteúdo 146×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 70 | `auditoria-selos-assets/preparados/E/e-02.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | espelho rachado | 256×256 (conteúdo 147×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 71 | `auditoria-selos-assets/preparados/E/e-03.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | espelho escuro | 256×256 (conteúdo 146×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 72 | `auditoria-selos-assets/preparados/E/e-04.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | espelho alto | 256×256 (conteúdo 146×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 73 | `auditoria-selos-assets/preparados/E/e-05.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | lanterna apagada | 128×256 (conteúdo 100×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 74 | `auditoria-selos-assets/preparados/E/e-06.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | lanterna acesa c/ brilho | 256×256 (conteúdo 205×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 75 | `auditoria-selos-assets/preparados/E/e-07.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | placa de piso luminosa | 256×128 (conteúdo 159×128) | 1×1 derivado; canvas 2×1 (transbordo visual) | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 76 | `auditoria-selos-assets/preparados/E/e-08.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | placa de piso apagada | 256×128 (conteúdo 183×128) | 1×1 derivado; canvas 2×1 (transbordo visual) | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 77 | `auditoria-selos-assets/preparados/E/e-09.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | cristal azul em pedestal | 128×256 (conteúdo 118×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 78 | `auditoria-selos-assets/preparados/E/e-10.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | cristal roxo em pedestal | 128×256 (conteúdo 119×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 79 | `auditoria-selos-assets/preparados/E/e-11.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | cristal escuro em pedestal | 128×256 (conteúdo 119×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 80 | `auditoria-selos-assets/preparados/E/e-12.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | cristal azul grande c/ energia | 256×256 (conteúdo 144×256) | 2×1 base; visual 2×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 81 | `auditoria-selos-assets/preparados/E/e-13.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | círculo-selo de piso inativo | 128×128 (conteúdo 126×128) | 1×1 base; visual 1×1 | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 82 | `auditoria-selos-assets/preparados/E/e-14.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | círculo-selo de piso ativo | 256×256 (conteúdo 236×256) | 2×2 derivado (disco de chão) ou 2×1 base — não consta | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 83 | `auditoria-selos-assets/preparados/E/e-15.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | anel-selo quebrado | 256×128 (conteúdo 135×128) | 1×1 derivado; canvas 2×1 (transbordo visual) | centro-inferior | camada piso (desenha antes; Y não ordena) | não — piso/decorativo de chão |
| 84 | `auditoria-selos-assets/preparados/E/e-16.png` | não consta por asset; grupo E → Espelhos/Cristais/Quatro Símbolos | alavanca em pedestal | 128×256 (conteúdo 124×256) | 1×1 base; visual 1×2 | centro-inferior | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 85 | `auditoria-selos-assets/corrigidos/b-13-v2.png` | não consta por asset; grupo B → fronteiras/portas entre setores (v2) | acabamento em arco Selos (pedra escura/prata/azul) — substitui b-13 dourado | 834×135 (conteúdo 834×135) | 6.52×1.05 canvas — NÃO normalizado p/ tile | centro-inferior presumido; escala não consta | Y da parede hospedeira | não — decorativo/efeito sobre parede/água (extensão sem colisão) |
| 86 | `auditoria-selos-assets/corrigidos/c-17-v2.png` | não consta por asset; grupo C → Pátio/galerias (v2) | tampo de pedestal Selos (pedra escura/azul) — substitui c-17 dourado | 650×284 (conteúdo 650×284) | 5.08×2.22 canvas — NÃO normalizado p/ tile | centro-inferior presumido; escala não consta | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |
| 87 | `auditoria-selos-assets/corrigidos/c-18-v2.png` | não consta por asset; grupo C → Pátio/galerias (v2) | tampo de pedestal Selos variante — substitui c-18 dourado | 652×284 (conteúdo 652×284) | 5.09×2.22 canvas — NÃO normalizado p/ tile | centro-inferior presumido; escala não consta | Y da base; empate: objeto antes do personagem | sim — base sólida do objeto; extensão acima sem colisão |

### 6.4 Lacunas — o que falta e se composição de peças existentes resolve

Lacunas citadas na especificação (transições, cantos internos, curva/T de canal, ícones de minimapa) mais as constatadas na inspeção dos arquivos. Nenhuma é resolvida inventando arte; cada uma tem caminho sem arte nova ou vira decisão (§9).

1. **Curva/T/cruzamento do canal de água (D)**: não existe (d-01..d-05 retos, d-06 bacia terminal, d-07 efeito). Composição **não resolve** com as peças D: trapézios frontais; girar 90° quebra perspectiva e largura. Caminho sem arte nova: usar o **canal luminoso de piso**, que já tem reta (a-03), curva (a-04), T (a-16), cruzamento (a-17) e medalhão (a-18) em 1 tile. Água com curva/T = arte nova (D3).
2. **Transições/identidade de piso por setor**: só uma família de piso (a-01/a-02/a-15 + luminosas). Composição resolve a **fronteira** (arco B, friso a-13, rodapé a-14, colunas C), não cria piso próprio de Arquivo/Tapeçarias/Relíquias. Piso único com marcos de objeto, ou arte nova (D3).
3. **Cantos internos de parede**: há canto/pilastra (a-09/a-10), meio-arco de canto (b-12), curva de piso (a-04). Não há canto côncavo nem junção T de parede nem tampa de fim de parede. Espelhar a-09/a-10 é plausível mas **não validado** em prancha; canto côncavo/T não sai por composição sem emenda visível. Regra do plano: layout interno evita canto côncavo/T de parede até validação visual na Etapa 3.
4. **Ícones de minimapa**: nenhum. Reuso reduzido de disco/cristal/arco sem legibilidade demonstrada. Plano: marcadores desenhados em código (forma/cor) no minimapa regional; ícone de arte = decisão (D3).
5. **Identidade dos setores**: não há estante/livro (Arquivo), **nenhuma tapeçaria** (Galeria das Tapeçarias), relíquia específica nem guardião — kit genérico pedra/prata/azul, não 8 kits. Sem arte nova, setores se diferenciam por arranjo dos mesmos objetos + nome ao entrar (texto). Arte de identidade = decisão (D3).
6. **Espelhos `/` e `\`**: e-01..e-04 são frontais (claro/rachado/escuro/alto), não as duas orientações do puzzle; fonte/receptor sem peça própria inequívoca (candidatos: cristal e-09..e-12, placa e-07/e-08, disco/selo e-13/e-14, disco-e-01/e-02). A especificação diz "lacuna nenhuma funcional" para os circuitos — funcional sim, visual não. Plano sem arte nova em §5.4 item 6; arte de 2 estados = decisão (D4).
7. **Portas/paredes laterais**: kit todo frontal; portas nas fronteiras verticais (x=27–28/55–56/83–84) ficam em parede lateral, sem arco nem painel lateral. Girar peça frontal quebra perspectiva. Plano: vão de porta lateral marcado por pilastras a-09/a-10 + friso, sem arco; arco lateral = arte nova (D5).
8. **Largura das portas**: planta pede 3 tiles; maioria dos arcos B tem canvas de 2 tiles (só b-09 escada e b-11 nicho têm 3). Arco de 2 em vão de 3 deixa 1 tile descoberto: compor com pilastra/coluna ao lado é viável, não demonstrado — validar em prancha na Etapa 3 antes de colocar.
9. **Portal de entrada/saída**: nenhuma peça de portal identificada (candidatos: b-07 túnel, e-14 selo ativo, b-08..b-10 escadas). Não consta nos documentos; escolha na Etapa 3 com validação visual, sem inventar peça.

### 6.5 Empacotamento e carregamento sob demanda

- Formato atual: PNG solto fora do código (§1.7). Conjunto lógico 4,45 MiB em PNG; ~15,1 MiB decodificado RGBA se tudo carregado de uma vez — **não carregar tudo no boot**.
- Padrão do jogo (módulo JS lazy com data-URI WebP via `import()`) aplicado por região: `selos-assets-comum.js` (grupo A + peças de todos os setores), `selos-assets-norte.js` (B/C/E dos setores superiores), `selos-assets-sul.js` (C/D/E dos inferiores) — agrupamento final medido na Etapa 3, meta de cada módulo na casa de 0,5–1,4 MiB em PNG equivalente antes da conversão; WebP tende a menor, **número só depois de converter e medir**. Custo conhecido: +33% de base64 sobre o binário e parse do módulo.
- Alternativa PNG solto buscado por arquivo + cache-first do SW: até ~84 requisições e nenhum agrupamento por setor hoje (A/B compartilhados). Rejeitada neste plano por fugir do padrão lazy já auditado do jogo e do precache atual; se a medição da Etapa 3 mostrar pacote grande demais, a alternativa volta como decisão técnica com números, não por gosto.
- Antes de empacotar: excluir dourados, cópias de `candidatos-terceiro-andar/`, originais e pranchas; **normalizar os 3 v2** para o canvas do inventário e decidir margem (conteúdo encosta nas 4 bordas); manter prefixo `disco-`. Originais/pranchas continuam no repositório como evidência, fora do jogo.
- SW: pacotes lazy fora do precache inicial (como baús/Tamer/Vigia hoje); entram no cache ao buscar; offline sem nunca ter entrado no andar = fallback procedural, registrado como limitação conhecida, igual aos demais lazy.

### 6.6 Alterações previstas por arquivo (resumo das etapas)

| Arquivo | Alteração prevista | Etapas |
|---|---|---|
| `js/selos.js` (novo) | planta, setores/zonas, bitset, feixe/circuitos, encontro por distância, deltas/migração | 1, 2, 4, 6, 7 |
| `js/selos-layout.js` (novo) | dados de layout interno, objetos colocados, baús | 1, 3 |
| `js/selos-assets-*.js` (novos) | pacotes lazy de sprites + manifesto | 3 |
| `tools/selos-empacotar-assets.mjs` (novo) | conversão/normalização de assets (build, fora do jogo) | 3 |
| `js/expedition.js` | flag + desvio floor 2, ramificação descoberta/minimapa regional | 1, 2, 5 |
| `js/dungeon.js` | ramificação de desenho do andar novo, objetos por Y, feixe/espelhos | 2, 3, 4 |
| `js/app.js` | interação de espelho, saída bloqueada, encontro por distância no passo, HUD N/4 | 4, 5, 6 |
| `js/rules.js` | ramificação serialização/restauração por delta | 7 |
| `index.html`, `style.css` | canvas/CSS do minimapa retrato | 2 |
| `sw.js` + imports `?v=` | bump de versão/cache a cada etapa publicada | 2–7 |
| `tests/selos-*.mjs` (novos) | suítes por etapa (§7) | 1–7 |
| `js/baus.js`, `js/economy.js`, `js/boss.js`, `js/vigia.js` | **sem alteração** (reuso por leitura/chamada) | — |
| Layouts 1º/3º andar, `stepEncounter`, chefe/trono | **sem alteração** | — |

---

## 7. Testes e critérios de aceitação (matriz)

Cada teste especifica pré-condição, procedimento, resultado esperado e comprovação. "Comprovação" = onde a evidência fica (saída do comando no relatório da etapa, captura, ou roteiro no aparelho). Testes automatizados rodam com `node tests/<arquivo>.mjs`; a suíte existente completa roda em toda etapa como regressão. Nenhum teste abaixo foi executado nesta fase — é a matriz a executar nas etapas.

| # | Teste | Pré-condição | Procedimento | Resultado esperado | Comprovação |
|---|---|---|---|---|---|
| T-01 | Mapa 112×88 e limites | Planta gerada (Etapa 1) | Conferir W/H, índice `y*112+x` único, perímetro, `isWalkable` fora dos limites | 9.856 células; perímetro parede; fora do mapa nunca caminhável | `tests/selos-planta.mjs` |
| T-02 | Oito setores conectados | Planta gerada | BFS da entrada (70,86); grafo de setores pelas portas | 8/8 setores alcançáveis; anel + 2 atalhos verticais internos (10 portas); nenhum isolado | `tests/selos-planta.mjs` |
| T-03 | Portas exatas | Planta gerada | Listar aberturas de fronteira e comparar com as aprovadas | Só as 10 aberturas aprovadas (6 verticais ×2 colunas, 4 horizontais ×2 linhas, 3 tiles cada); resto parede | `tests/selos-planta.mjs` |
| T-04 | Colisões | Planta + objetos colocados | Tentar pisar parede, fronteira fora de porta, base sólida, espelho/fonte/receptor; diagonal em canto | Bloqueado sem gravar; diagonal não corta canto; deslize pelo eixo livre | `tests/selos-planta.mjs`, `tests/joystick.mjs` |
| T-05 | Entrada e retorno | Expedição nova, flag ligada (Etapa 5) | Descer 1º→2º, voltar pelo portal (70,86) com confirmação; recusar confirmação | Chega em (70,86) desarmado; retorno coloca sobre o exit do 1º; "Não" não move nem grava | harness integração + Motorola |
| T-06 | Saída bloqueada (0–3 símbolos) | N<4 símbolos ativos | Tentar sair por (42,45) com N=0,1,2,3 | Feedback N/4; sem transição; save sem troca de andar; sem sorteio de encontro | `tests/selos-circuitos.mjs` (T07 da spec) |
| T-07 | Quarto símbolo libera | 3 ativos persistidos | Ativar o 4º e tentar sair | Saída libera; confirmação de descida; chega ao 3º andar | `tests/selos-circuitos.mjs` (T08) + Motorola |
| T-08 | Circuitos: estado inicial incorreto | 4 circuitos no estado inicial aprovado | Emitir feixe sem tocar espelhos (T01 da spec) | Nenhum receptor aceita; nenhum símbolo ativa; nenhum progresso gravado | `tests/selos-circuitos.mjs` |
| T-09 | Circuitos: solução individual | Cada circuito no estado inicial | Resolver um a um com 1/2/3/4 interações (T04 da spec) | Cada um ativa só o próprio símbolo, uma vez, persistido | `tests/selos-circuitos.mjs` |
| T-10 | Circuitos em ordens diferentes | 4 circuitos zerados | Resolver em permutações diferentes da ordem 1-2-3-4 | Mesmo resultado final; contador derivado 4/4; saída libera | `tests/selos-circuitos.mjs` |
| T-11 | Feixe bloqueado | Obstáculo/parede no caminho (incl. obstáculos (93,65),(95,73),(88,75) deslocando espelho) | Emitir feixe contra obstáculo | Feixe para no obstáculo; sem ativação; sem punição | `tests/selos-circuitos.mjs` (T02) |
| T-12 | Receptor por direção errada | Feixe chegando ao receptor por lado não aceito | Montar orientação que acerta o tile pelo lado errado | Não ativa; feixe encerra no receptor | `tests/selos-circuitos.mjs` (T03) |
| T-13 | Persistência após recarga | Símbolo ativo, espelhos alternados, descoberta parcial | Recarregar (harness sobre mesmo save) e reentrar no andar | Flags, orientações, descoberta e posição restaurados do delta | `tests/selos-persistencia.mjs` (T05) |
| T-14 | Falha de gravação | Storage falhando na escrita (injeção) | Alternar espelho que resolveria; passo; transição | Nada muda (espelho/flag/posição); retry idêntico sem duplicar (T06) | `tests/selos-persistencia.mjs` |
| T-15 | Prevenção de duplicação | Circuito já ativo; baú já aberto | Resolver de novo; pisar baú aberto; repetir intenção de outra aba | Sem recompensa/efeito duplicado (T09) | `tests/selos-circuitos.mjs`, `tests/baus-raridades.mjs` |
| T-16 | Encontros: 60 passos mínimos | Contador zerado, zona elegível | 60 passos elegíveis com rng forçado a "acertar" | Nenhum sorteio/encontro nos 60 primeiros | `tests/selos-encontros.mjs` |
| T-17 | Encontros: 0,4% e sorteio único | Contador ≥60 | Passos elegíveis com rng controlado; contar chamadas ao rng | Exatamente 1 sorteio/passo elegível; encontro só no acerto; contador zera após encontro | `tests/selos-encontros.mjs` |
| T-18 | Zonas protegidas | Jogador em Espelhos/Pátio/Quatro Símbolos/passagem | Passos nessas zonas com contador ≥60 | Não conta, não sorteia, não zera contador | `tests/selos-encontros.mjs` |
| T-19 | Parado/transição/teleporte | Contador qualquer | Passo bloqueado, confirmação de andar, retorno, adoção de outra aba | Nenhum conta nem sorteia | `tests/selos-encontros.mjs` |
| T-20 | Estatística de encontros | Simulação semeada, passos elegíveis contínuos | Simular 1/3/5/10 min a 5,714 passos/s | Médias na ordem aprovada (1,1/3,4/5,5/11,0) dentro da tolerância registrada | `tests/selos-encontros.mjs` |
| T-21 | Migração de save antigo | Fixture de save anterior à flag, expedição em andamento no 2º andar antigo | Abrir, jogar, concluir expedição, iniciar nova | Expedição antiga termina no andar antigo; nova usa Selos; backup criado e relido; nada apagado | `tests/selos-persistencia.mjs` |
| T-22 | Migração idempotente | Save já migrado | Rodar migração de novo | Mesmo resultado byte a byte no delta; backup preservado | `tests/selos-persistencia.mjs` |
| T-23 | Corrupção de dados | Bitset inválido; circuito com orientação inválida; posição fora do mapa; save inteiro corrompido | Restaurar cada caso | Corrupção parcial não zera o resto; posição inválida volta à entrada; save corrompido aborta sem apagar; backup mantido | `tests/selos-persistencia.mjs` |
| T-24 | Minimapa retrato | Andar novo, descoberta parcial | Abrir minimapa nos 4 cantos e no centro; jogador parado | Janela 32×48 clampada; desconhecido não revela kind; entrada/saída/símbolos marcados; 0 redesenhos parado | `tests/selos-render.mjs` + captura |
| T-25 | Descoberta por bitset | Descoberta vazia → cheia | Marcar raio de visão; base64 ida/volta; tamanho | Bits certos por `y*112+x`; 1.232 bytes; base64 ~1,6 KB; consulta O(1) | `tests/selos-render.mjs` |
| T-26 | Profundidade de objetos | Objeto alto e jogador na mesma linha Y e linhas vizinhas | Desenhar com ctx stub registrando ordem; captura no aparelho | Empate: objeto antes do personagem; extensão acima da base sem colisão | `tests/selos-render.mjs` + captura |
| T-27 | Câmera e culling | Jogador nos cantos/bordas/centro | Contar tiles desenhados por frame | Viewport 9×7 clampado; tiles desenhados ≤ viewport+margem, independente do mapa | `tests/selos-render.mjs` |
| T-28 | Desempenho móvel | Flag ligada em branch de teste | Roteiro no Motorola: atravessar Pátio, cruzar portas, minimapa, 1 circuito, saída bloqueada | Sem travamento perceptível; passo responsivo; resultado do aparelho registrado (decisivo sobre harness) | roteiro + relato do proprietário |
| T-29 | Regressão 1º e 3º andares | Suíte existente | Rodar os 23 testes atuais + jogar 1º andar e salão do chefe no harness | Tudo verde; layouts, chefe, trono, baús selados e recompensas inalterados | saída completa da suíte no relatório |
| T-30 | Compatibilidade com duas abas | Duas instâncias sobre o mesmo save | Alternar mesmo espelho nas duas; ativar símbolo numa e tentar saída na outra; passo simultâneo | Uma escrita vence; outra adota sem republicar; sem ativação/recompensa duplicada | `tests/selos-persistencia.mjs` (modelo `integration-tabs.mjs`) |
| T-31 | Assets: manifesto e pacote | Pacotes gerados (Etapa 3) | Conferir ids, dimensões, footprint, nenhum dourado/cópia/original no pacote, v2 normalizados | 84 lógicos; tamanhos registrados; ids sem colisão (`disco-`) | `tests/selos-assets.mjs` |
| T-32 | Tamanho de save e custo do passo | Descoberta cheia, 4 símbolos ativos | Medir JSON do save e tempo de transação do passo | Save do andar em KB (meta 2–3 KB); passo não pior que andares pequenos (números registrados) | `tests/selos-persistencia.mjs` |
| T-33 | Grid nunca serializado cru | Andar novo em memória | Serializar expedição e reler | Delta sem grid/regions/cells; restauração regenera idêntico (hash da planta igual) | `tests/selos-persistencia.mjs` |
| T-34 | Offline/cache | Pacotes lazy já baixados e nunca baixados | Recarregar offline nos dois casos | Baixado: joga; nunca baixado: fallback sem travar (limitação registrada) | roteiro manual + SW |
| T-35 | Flag desligada | `SELOS_FLOOR2_ENABLED=false` | Nova expedição; save com andar novo já criado | 2º andar antigo 21×15; save com Selos continua restaurável | harness integração |
| T-36 | Dez portas e coordenadas | objetivo conferir V1-V6/H1-H4; pré planta gerada; dados tabela aprovada; passos 1 listar aberturas fronteira 2 comparar cada coordenada 3 medir 3 tiles; esperado exatamente 10 sem extras; critério 10/10 individuais; evidência lista por porta; não executado |
| T-37 | Conectividade | objetivo grafo 8 setores; pré planta; passos 1 montar grafo 2 BFS de (70,86) 3 contar conexões; esperado 8 alcançáveis 10 conexões sem extras; critério BFS 8/8; evidência grafo+BFS; não executado |
| T-38 | Regeneração determinística | pré parâmetros/versão fixos; passos 1 gerar 2 hash 3 gerar de novo 4 comparar hash/dimensões; esperado idênticos 112x88; critério hashes iguais; evidência hashes; não executado |
| T-39 | Restauração estados | dados posição/orientação/bitset/espelhos 4 circuitos/flags 4 símbolos/baús/contador; passos gravar, restaurar, comparar campo a campo; esperado todos preservados; critério 100% campos; evidência tabela comparação; não executado |
| T-40 | Backup e leitura posterior | passos criar backup versionado, registrar id/conteúdo, gravar principal, reler, comparar integridade; esperado backup anterior recuperável; critério conteúdo idêntico; evidência id+hash; não executado |
| T-41 | Falha de gravação | pré save válido+backup; passos injetar falha controlada, verificar escrita incompleta não concluída, restaurar íntegro; esperado sem perda; critério progresso preservado; evidência log falha; não executado |
| T-42 | Duas abas | passos abrir 2 instâncias mesmo save, alterações concorrentes, detectar conflito, adotar mais recente; esperado sem sobrescrita silenciosa/duplicação; critério estado final = mais recente; evidência registros; não executado |
| T-43 | Versão desconhecida | dados save versão não suportada; passos tentar restaurar, conferir original preservado, sem migração destrutiva; esperado recusa segura; critério conteúdo intacto; evidência motivo; não executado |
| T-44 | Normalização v2 | dados b-13/c-17/c-18 v2; passos medir dimensões/proporção/escala/âncora/padding, comparar origem/normalizado; esperado sem corte/deformação; critério medições+visual; evidência antes/depois; não executado |
| T-45 | Portas laterais e arcos | APROVAÇÃO PARCIAL: etapa visual APROVADA no commit 93cd6c2; verificações técnicas PENDENTES. T-45 ainda não integralmente aprovado.; composições a comparar pilastras/frisos/arco em vão 3 tiles; critérios proporção/alinhamento/encaixe/continuidade; sem resultado inventado; evidência prancha aprovada; bloqueado |

Critério geral de aceitação do andar (fim da Etapa 7): matriz T-01 a T-45: todos obrigatórios aprovados; reprovado/não executado/bloqueado impedem concluir; T-45: pendência visual RESOLVIDA/aprovada 93cd6c2; dimensões, colisões e integração NÃO APROVADAS; dependem de verificações técnicas específicas, evidências reproduzíveis e auditoria independente., suíte existente verde, roteiro no Motorola aprovado pelo proprietário, e auditoria independente de cada etapa antes da seguinte. Publicação/promoção continuam fora deste plano e dependem de palavra expressa separada.

---

## 8. Riscos e estratégias de prevenção

| # | Risco | Prevenção neste plano |
|---|---|---|
| R1 | Regressão nos andares 1/3 por função compartilhada (I1/I11–I14) | Ramificação por `layoutId`; `stepEncounter`, layouts e chefe intocados; suíte completa em toda etapa (T-29) |
| R2 | Save gigante / passo engasgando (I7/I9/I10) | Regeneração determinística + deltas + bitset; medição obrigatória (T-32); grid nunca serializado (T-33) |
| R3 | Perda de progresso em migração/corrupção (I17) | Backup com readback antes, grandfather da expedição antiga, corrupção parcial não zera, migração idempotente (T-21..T-23) |
| R4 | Bloqueio invisível (estrutura colide mas não desenha, I6) | Todo objeto sólido do andar novo tem desenho na mesma etapa em que ganha colisão; validador cruza layout × manifesto |
| R5 | Feixe atravessando parede/objeto ou loop infinito | `traceBeam` puro com obstáculos explícitos, teto de passos e detecção de ciclo; T-08..T-12 |
| R6 | Ativação/recompensa duplicada (duas abas, retry) | Claim idempotente dentro de `transact`, contador derivado, T-14/T-15/T-30 |
| R7 | Saída liberando com 3 símbolos ou travando com 4 | Bloqueio derivado dos flags relidos a cada tentativa; T-06/T-07/T-13 |
| R8 | Minimapa cortado/ilegível em retrato (I8) | Janela regional 32×48, célula 4 px, redesenho só em mudança; T-24 + captura |
| R9 | Visual quebrado: escala do jogador em H=88 (I15), arco de 2 tiles em porta de 3, porta lateral sem peça, v2 fora de escala | Profundidade pela tela no andar novo; composição validada em prancha antes de colocar; normalização dos v2; lacunas §6.4 com decisão onde composição não resolve |
| R10 | Pacote de assets pesado no boot/offline sem arte (I19) | Lazy por região fora do precache, fallback, tamanhos medidos; T-31/T-34 |
| R11 | Layout interno fechando passagem ou isolando setor | Validador BFS da Etapa 1 roda sobre o layout final da Etapa 3; bolsão não declarado = falha |
| R12 | Encontro frequente demais ou nunca (regra nova) | Elegibilidade exata §5.6, simulação semeada T-20, zonas protegidas T-18 |
| R13 | Testes por regex quebrando por renomeação (I20) | Não renomear função/constante existente sem atualizar `test-baseline.mjs` no mesmo commit |
| R14 | Cache servindo código velho no aparelho | Bump `?v=` + nome de cache por etapa publicada; verificar o servido, fechar abas antigas do jogo antes de testar |
| R15 | Escopo escorregando (guardiões, loot, arte nova inventados) | §9 separa decisão do proprietário; executor não inventa espécie/atributo/recompensa/arte |

---

## 9. Pontos que realmente dependem de decisão do proprietário

Só o que **não** foi aprovado. Nenhum item abaixo bloqueia aprovar este plano; cada um bloqueia só a etapa indicada. Decisões já aprovadas (§0) não estão aqui e não devem ser reabertas.

| # | Decisão pendente | Bloqueia | Recomendação técnica (sem decidir pelo proprietário) |
|---|---|---|---|
| D1 | Layout interno de cada setor: paredes internas, objetos, baús (quantidade/posição/categoria), marcos | Fechamento das Etapas 1 e 3 | Executor propõe layout por setor em `selos-layout.js` + prancha por setor para aprovação visual antes de integrar |
| D2 | Guardiões menores: espécies, posições, atributos, recompensas, comportamento | Conteúdo da Etapa 6 além do pool atual | Manter pool/nível atuais do andar 2 até a auditora definir; nada inventado |
| D3 | Lacunas de arte: canal de água com curva/T × canal luminoso de piso; identidade de piso/setor (tapeçaria, arquivo); ícones de minimapa | Acabamento da Etapa 3 | Canal luminoso (peças existem), piso único com marcos, marcadores em código — zero arte nova |
| D4 | Representação dos espelhos `/` e `\`: indicador diagonal em código × arte de 2 estados | Acabamento da Etapa 4 | Indicador em código sobre peça frontal; arte nova só se o proprietário pedir |
| D5 | Portas laterais sem arco: pilastra+friso × arte de arco lateral | Acabamento da Etapa 3 | Pilastra+friso com validação em prancha |
| D7 | Proteção pós-batalha de 4 passos vale no modelo por distância? | Etapa 6 | Não aplicar até decidir; se aplicar, passos protegidos não contam nem zeram o contador |
| D8 | Recompensa por símbolo além de abrir a saída; permanência dos símbolos entre expedições (nova expedição descarta a anterior) | Etapas 4/5 | Sem recompensa inventada; símbolos por expedição até decidir permanência |
| D9 | Save com expedição em andamento: terminar no 2º andar antigo (grandfather) × converter | Etapa 7 | Grandfather — zero risco de perda |
| D10 | Santuário Real é o 3º andar atual (salão do Draughen) ou área nova? Nome definitivo dos símbolos e dos setores (curto × longo) | Textos da Etapa 5 | Destino mecânico = 3º andar atual; texto neutro até confirmar |
| D11 | Reset manual dos espelhos (existia em proposta antiga, sumiu da especificação aprovada) | Etapa 4 (opcional) | Não implementar; alternar de volta já desfaz |
| D12 | Quando ligar `SELOS_FLOOR2_ENABLED` (fim da Etapa 5 ou 6) e em qual branch cada etapa trabalha | Etapas 5/6 | Ligar só com progressão+encontros prontos, commit separado |


---

## 10. Ordem recomendada de execução

1. **Aprovação deste plano** pelo proprietário (e auditoria da auditora sobre §3.1 fronteiras, §3.4 deltas e §6.4 lacunas).
2. **Etapa 1** — planta lógica + validador (flag desligada). Relatório + planta ASCII para auditoria.
3. **Etapa 2** — render/bitset/minimapa regional + medição + roteiro curto no Motorola.
5. **Etapa 4** — circuitos T01–T09 verdes.
6. **Etapa 5** — progressão/saída; decisão D12 sobre ligar a flag.
7. **Etapa 6** — encontros por distância (guardiões menores só com D2).
8. **Etapa 7** — persistência/migração/duas abas; matriz §7 completa; roteiro final no Motorola.
9. Só depois, com palavra expressa separada: merge/publicação no teste e qualquer promoção. O repositório principal não é tocado por este plano.

**Aguardar aprovação expressa do proprietário antes de iniciar a Etapa 1.**


## Fase D.1 — correções aplicadas sobre o documento integral restaurado de bc90d31
Geometria: parede dupla, 10 portas (6 verticais + 4 horizontais), abertura 3 tiles
atravessando as duas células da fronteira, demais células parede. Grafo: 8 setores,
10 conexões, ciclo externo, 2 atalhos verticais internos. T-03 = 10 portas.
Tabela das dez portas: verticais x27–28/55–56/83–84 y21–23 e y65–67;
horizontais y43–44 x13–15/41–43/69–71/97–99, com setores adjacentes da matriz 4×2.
Persistência: regeneração determinística + deltas; tabela de estados dinâmicos
(posição, descoberta bitset, orientação espelhos, 4 flags símbolos, baús abertos,
contador encontros) com campo/formato/origem/atualização/restauração/validação;
layout id/versão imutável + hash; versão desconhecida sem descarte; migração
completo→delta; saves 21×15 preservados; backup versionado confirmado por leitura,
nunca sobrescrito silenciosamente; integridade antes de substituir; falha sem perda;
duas abas com lock; 2–3 KB é meta a medir, não resultado.
Assets: 84 lógicos utilizáveis (81+3 v2), 3 dourados 3º andar, 87 arquivos físicos.
Normalização v2: canvas múltiplo de 128, proporção preservada, nearest-neighbor,
âncora centro-inferior, padding sem corte/deformação, antes/depois visual.
Lacunas propostas, não resolvidas sem prancha: canal luminoso p/ curva/T/cruzamento,
ícones minimapa em código, indicador diagonal espelho em código, identidade por
composição, portas laterais e arcos 2 em vão 3 após prancha de validação.
Testes adicionais: dez portas/coordenadas, grafo 8/10, hash regeneração, restauração
de cada estado, backup validado, falha de escrita, versão desconhecida, v2 sem
deformação, composição portas laterais/arcos em prancha.


## Testes adicionais D.3 (T-01 a T-45 preservados)
T-36 dez portas/coordenadas; T-37 conectividade 8 setores sem aberturas extras;
T-38 regeneração hash idêntico; T-39 restauração estados dinâmicos; T-40 backup
leitura posterior; T-41 falha gravação; T-42 conflito duas abas; T-43 versão
desconhecida; T-44 normalização v2 sem deformação/corte; T-45 validação visual
portas laterais/arcos (prancha pendente = pendência visual registrada).
Assets: 87 arquivos físicos, 84 lógicos 2º andar (81+3 v2), 3 dourados 3º andar.
Canal luminoso A-03/A-04/A-16/A-17/A-18 ≠ canal água D-01..D-07. Minimapa e
indicador de espelho desenhados em código. Identidade por composição/nome.
Procedimentos persistência: 1 backup 2 gravação 3 readback 4 integridade 5 falha gravação 6 versão desconhecida 7 hash desconhecido 8 corrompidos 9 conflito abas — cada um pré-condição/estado inicial/operações em ordem/dados/esperado/sucesso/falha/recuperação/evidência; preservar recuperáveis, nunca zerar silenciosamente; planejado ≠ implementado.
Critério geral T-01 a T-45: aprovado/reprovado/não executado/bloqueado; T-45: pendência visual RESOLVIDA/aprovada 93cd6c2; dimensões/colisões/integração NÃO APROVADAS; fase não concluída com obrigatório pendente.
### Procedimento 1 — Backup anterior à gravação
Pré-condição: save/backup identificados. Estado inicial registrado. Operações: 1 observar dados atuais 2 executar backup anterior à gravação na ordem backup→gravação→readback quando aplicável 3 comparar com esperado 4 registrar evidência. Dados observados: conteúdo, versão, hash. Esperado: progresso preservado sem duplicação. Sucesso: comparação idêntica/estado íntegro. Falha: divergência detectada. Recuperação: restaurar backup íntegro, nunca zerar/sobrescrever recuperável. Evidência: id, hash, resultado. Planejado, não afirmar implementado.

### Procedimento 2 — Gravação
Pré-condição: save/backup identificados. Estado inicial registrado. Operações: 1 observar dados atuais 2 executar gravação na ordem backup→gravação→readback quando aplicável 3 comparar com esperado 4 registrar evidência. Dados observados: conteúdo, versão, hash. Esperado: progresso preservado sem duplicação. Sucesso: comparação idêntica/estado íntegro. Falha: divergência detectada. Recuperação: restaurar backup íntegro, nunca zerar/sobrescrever recuperável. Evidência: id, hash, resultado. Planejado, não afirmar implementado.

### Procedimento 3 — Readback
Pré-condição: save/backup identificados. Estado inicial registrado. Operações: 1 observar dados atuais 2 executar readback na ordem backup→gravação→readback quando aplicável 3 comparar com esperado 4 registrar evidência. Dados observados: conteúdo, versão, hash. Esperado: progresso preservado sem duplicação. Sucesso: comparação idêntica/estado íntegro. Falha: divergência detectada. Recuperação: restaurar backup íntegro, nunca zerar/sobrescrever recuperável. Evidência: id, hash, resultado. Planejado, não afirmar implementado.

### Procedimento 4 — Integridade
Pré-condição: save/backup identificados. Estado inicial registrado. Operações: 1 observar dados atuais 2 executar integridade na ordem backup→gravação→readback quando aplicável 3 comparar com esperado 4 registrar evidência. Dados observados: conteúdo, versão, hash. Esperado: progresso preservado sem duplicação. Sucesso: comparação idêntica/estado íntegro. Falha: divergência detectada. Recuperação: restaurar backup íntegro, nunca zerar/sobrescrever recuperável. Evidência: id, hash, resultado. Planejado, não afirmar implementado.

### Procedimento 5 — Falha de gravação
Pré-condição: save/backup identificados. Estado inicial registrado. Operações: 1 observar dados atuais 2 executar falha de gravação na ordem backup→gravação→readback quando aplicável 3 comparar com esperado 4 registrar evidência. Dados observados: conteúdo, versão, hash. Esperado: progresso preservado sem duplicação. Sucesso: comparação idêntica/estado íntegro. Falha: divergência detectada. Recuperação: restaurar backup íntegro, nunca zerar/sobrescrever recuperável. Evidência: id, hash, resultado. Planejado, não afirmar implementado.

### Procedimento 6 — Versão desconhecida
Pré-condição: save/backup identificados. Estado inicial registrado. Operações: 1 observar dados atuais 2 executar versão desconhecida na ordem backup→gravação→readback quando aplicável 3 comparar com esperado 4 registrar evidência. Dados observados: conteúdo, versão, hash. Esperado: progresso preservado sem duplicação. Sucesso: comparação idêntica/estado íntegro. Falha: divergência detectada. Recuperação: restaurar backup íntegro, nunca zerar/sobrescrever recuperável. Evidência: id, hash, resultado. Planejado, não afirmar implementado.

### Procedimento 7 — Hash desconhecido
Pré-condição: save/backup identificados. Estado inicial registrado. Operações: 1 observar dados atuais 2 executar hash desconhecido na ordem backup→gravação→readback quando aplicável 3 comparar com esperado 4 registrar evidência. Dados observados: conteúdo, versão, hash. Esperado: progresso preservado sem duplicação. Sucesso: comparação idêntica/estado íntegro. Falha: divergência detectada. Recuperação: restaurar backup íntegro, nunca zerar/sobrescrever recuperável. Evidência: id, hash, resultado. Planejado, não afirmar implementado.

### Procedimento 8 — Dados corrompidos
Pré-condição: save/backup identificados. Estado inicial registrado. Operações: 1 observar dados atuais 2 executar dados corrompidos na ordem backup→gravação→readback quando aplicável 3 comparar com esperado 4 registrar evidência. Dados observados: conteúdo, versão, hash. Esperado: progresso preservado sem duplicação. Sucesso: comparação idêntica/estado íntegro. Falha: divergência detectada. Recuperação: restaurar backup íntegro, nunca zerar/sobrescrever recuperável. Evidência: id, hash, resultado. Planejado, não afirmar implementado.

### Procedimento 9 — Conflito entre duas abas
Pré-condição: save/backup identificados. Estado inicial registrado. Operações: 1 observar dados atuais 2 executar conflito entre duas abas na ordem backup→gravação→readback quando aplicável 3 comparar com esperado 4 registrar evidência. Dados observados: conteúdo, versão, hash. Esperado: progresso preservado sem duplicação. Sucesso: comparação idêntica/estado íntegro. Falha: divergência detectada. Recuperação: restaurar backup íntegro, nunca zerar/sobrescrever recuperável. Evidência: id, hash, resultado. Planejado, não afirmar implementado.

## Registro aprovação visual T-45
Prancha visual T-45 aprovada, commit 93cd6c208255b83b487239f7f9dfd8b8b51fdbc0,
arquivo auditoria-selos-assets/pranchas/media-generation-use-the-first-image-as-exact-a-0-bfaf00d5-418a-4cd3-8322-96bcaed26c91.webp.
Demonstra portas abertas/fechadas, arcos abertos/bloqueados, corredores,
profundidade e encaixes; direção compatível com perspectiva/identidade Selos.
Pendência visual resolvida. Não aprova integração/colisões/dimensões, não aprova
T-01 a T-45, não autoriza Etapa 1/integrar/merge/publicar. NC-01/02/03 seguem próprias.

Status T-45: Visual APROVADO 93cd6c208255b83b487239f7f9dfd8b8b51fdbc0; dimensões/colisões pendentes; integração não autorizada; T-45 integral NÃO; Etapa 7 NÃO autorizada.

## D.4.4 NC-01/02/03
### T-36 portas: V1 x27-28 y21-23 Arquivo-Tapeçarias; V2 x55-56 y21-23 Tapeçarias-Espelhos; V3 x83-84 y21-23 Espelhos-Cristais; V4 x27-28 y65-67 Relíquias-QuatroSímbolos; V5 x55-56 y65-67 Quatro-Pátio; V6 x83-84 y65-67 Pátio-Guardiões; H1 y43-44 x13-15 Arquivo-Relíquias; H2 x41-43 Tapeçarias-Quatro; H3 x69-71 Espelhos-Pátio; H4 x97-99 Cristais-Guardiões. Largura3, extensão2, resto parede. Procedimento: gerar planta, contar conexões, conferir cada coordenada, procurar extras. Aprova exatamente10; reprova extra/deslocamento/largura. Evidência lista coordenadas. Recuperação corrigir planta. Estado planejado.
### T-37 conectividade: vértices S1..S8 setores, arestas V1-V6/H1-H4, entrada(70,86) saída(42,45), BFS desde entrada, registrar 8 alcançáveis. Aprova 8+10 sem extras. Planejado.
### T-38 determinística: parâmetros 112x88 setores/portas/circuitos, layout versão a definir, seed lacuna bloqueante, hash algoritmo a definir lacuna. Comparar duas gerações byte a byte quando definido. Bloqueado por lacuna.
### T-39 restauração: posição(70,86) orientação norte, bitset só entrada, espelhos iniciais, flags false, baús [], contador0; gravar, recarregar, comparar campo a campo, fronteiras/ausentes. Planejado.
### T-40 backup: origem save válido, backup versionado, hash, gravar+readback, comparação estrutural justificada JSON, backup recuperável. Planejado.
### T-41 falha: injetar falha na escrita, estado anterior íntegro, detectar incompleto por readback/hash, recuperar anterior. Planejado, sem declarar implementado.
### T-42 duas abas A/B mesmo save, A abre baú, B move, ordem A depois B, detectar conflito revisão, precedência a definir lacuna, final sem sobrescrita/duplicação. Planejado.
### T-43 versão desconhecida: válida atual, artificial 999, recusar seguro, preservar original, sem migração destrutiva. Planejado.
### T-44 v2: b-13 834x135, c-17 650x284, c-18 652x284 origem; destino normalização grade128 sem deformação, âncora centro-inferior, nearest-neighbor, padding, medir corte/transparência/alinhamento tolerância1px. Planejado.
### NC-02 tabela única persistência
| campo | tipo | origem | inicial | altera | grava | restaura | validação | ausente | inválido | versão desconhecida | garantia |
| layoutId | string a implementar | planta | selos-v1 proposto lacuna | nunca | transact | ler | conhecido | recusar | preservar | preservar | sem descarte |
| versão layout | int lacuna | planta | lacuna | migração | transact | ler | suportada | recusar | preservar | preservar | idem |
| hash planta | string lacuna algoritmo | planta | lacuna | regeneração | transact | comparar | igual | recusar | preservar | preservar | idem |
| X/Y | int | movimento | 70/86 | passo | transact | posição | 0-111/0-87 livre | entrada | preservar | preservar | idem |
| px/py | derivado não armazenado salvo prova | X/Y | - | - | não | reconstruir tile*128 | - | - | - | - | derivado |
| orientação | enum | movimento | norte | passo | transact | ler | 4 direções | norte | preservar | preservar | idem |
| bitset | base64 1232B | descoberta | entrada | passo | transact | decodificar | tamanho | vazio+entrada | preservar | preservar | idem |
| espelhos 4 circuitos | bool[ ] individual | toque | iniciais spec | toque | transact | aplicar | bool | inicial | preservar | preservar | idem |
| símbolos 4 flags | bool individual | receptor | false | circuito completo | transact | contador derivado | bool | false | preservar | preservar | idem |
| baús IDs | string[] | abertura | [] | abrir | transact | selar abertos | IDs conhecidos | [] | preservar | preservar | idem |
| contador encontros | int | passo elegível | 0 | passo/encontro reset | transact | ler | >=0 | 0 | preservar | preservar | idem |
### NC-03 procedimentos 1-9 distintos
1 Backup: copiar save válido para backup versionado antes gravar, verificar hash igual. 2 Gravação: transact novo estado, readback. 3 Readback: reler e comparar estrutural. 4 Integridade: hash/version/layout conferir. 5 Falha injetada: interromper escrita, anterior íntegro. 6 Versão desconhecida 999 recusar preservar. 7 Hash desconhecido distinguir corrupção: hash válido formato mas planta desconhecida recusar sem apagar. 8 Corrupção parcial campo inválido recuperar backup; integral JSON ilegível restaurar backup. 9 Duas abas A/B cronologia, conflito revisão, precedência lacuna bloqueante, comparar final.
Cada um: objetivo/precondições/ambiente/estado/dados/sequência/esperado/verificação/aprova/reprova/evidência/recuperação/classificação planejado salvo lacunas indicadas.
NC-01/02/03 abertas até auditoria independente.

## D.4.5 consolidação
NC-01 T36 portas V1-V6/H1-H4 coordenadas/setores/largura3 listados D44; T37 grafo 8 setores limites 28x44, 10 arestas, BFS entrada(70,86), saída(42,45) só após 4 circuitos, negativos remoção/isolado/inválida; T38 seed/hash sem padrão comprovado, alternativas determinísticas, decisão proprietário bloqueante; T39 circuitos Arquivo/Relíquia/Guardião/Vigia bool false→true evento receptor, persistência individual qualquer ordem; T40 migração/falha save antigo, falha mecanismo lacuna; T41 corrupção parcial campo/contador e total JSON; T42 duas abas A/B mecanismo transact/WebLocks existente, precedência lacuna; T43 compatibilidade 999 versão artificial finalidade recusa segura; T44 b13 834x135 c17 650x284 c18 652x284 escala destino grade128 calculada proporção preservada âncora centro-inferior.
NC-02 tabela única D44 é oficial, expressões lacuna = pendência bloqueante fora definidos.
NC-03 nove roteiros: migração, um circuito, quatro ordem diferente, saída bloqueada, saída liberada, falha gravação, corrupção, duas abas, compatibilidade final. Cada um objetivo/ambiente/fixture/estado/passos/valores/esperado/verificação/aprova/reprova/evidência/recuperação.
Preservado T01-35, T45 visual 93cd6c2 técnico pendente, D6 fora, 112x88, entrada/saída, 8 setores/10 conexões, 87/84/3 assets.
