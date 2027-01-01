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
7. **Quatro circuitos independentes, qualquer ordem** (decisão A), espelhos só `/` e `\`, toque alterna, estado persistente individual por circuito, contador derivado dos flags. Coordenadas/orientações/trajetos exatos em §5.4 (Etapa 3 — Integração artística
Etapa 4) — copiados da especificação, sem alteração.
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

Princípio diretor: **isolar o andar novo atrás de um identificador de layout explícito, sem alterar o caminho dos andares 1 e 3**. Toda ramificação nova compara esse identificador com o valor que vier a ser aprovado (pendência bloqueante P-PERS-01, §5.7.1; nenhum valor está aprovado nesta revisão, e os exemplos de código deste plano que mostram um valor concreto são ilustração da forma, não decisão). O comportamento antigo permanece byte a byte para identificador ausente/legado. Isso ataca diretamente I1, I11–I14 e I20.

### 3.1 Modelo lógico do andar (Etapa 1)

- `generateSelosFloor()` em `js/selos.js` devolve objeto com a **mesma forma** do mapa atual (`{W:112,H:88,grid,start:{x:70,y:86},exit:{x:42,y:45},chests,structures,objects,discovered,layoutId:<valor pendente P-PERS-01>,layoutVersion:<valor pendente P-PERS-02>,...}`), para `move/isWalkable/cameraFor/drawDungeon` funcionarem sem tradução.
- `grid`: array de 88 linhas; cada linha é `Uint8Array(112)` de 0/1. `grid[y][x]` continua válido para todo o código existente. Índice linear `y*112+x` é a chave do bitset e de qualquer array plano auxiliar. **Atenção**: `JSON.stringify` de `Uint8Array` produz objeto, não array — por isso o grid do andar novo **nunca é serializado** (§3.4); quem serializar sem a ramificação quebra o save (teste obrigatório, §7).
- **Fronteiras e portas — interpretação derivada das coordenadas aprovadas, a confirmar na auditoria deste plano**: as portas ocupam as duas colunas/linhas da fronteira (x=27–28 etc., y=43–44). A leitura coerente é parede dupla de fronteira: colunas x∈{27,28}, {55,56}, {83,84} são parede em todo y, exceto y∈{21,22,23} e y∈{65,66,67} (chão); linhas y∈{43,44} são parede em todo x, exceto x∈{13,14,15}, {41,42,43}, {69,70,71}, {97,98,99} (chão). Perímetro x=0, x=111, y=0, y=87 parede. Interior útil de cada setor: 26×42 (ex.: Arquivo x1–26, y1–42; Pátio x57–82, y45–86 — entrada (70,86) é a última linha interior, junto ao perímetro sul; Quatro Símbolos x29–54, y45–86 — saída (42,45) é a primeira linha interior, sob a porta vertical x41–43). Todas as coordenadas de circuito/obstáculo da especificação caem no interior assim definido (conferido uma a uma em §5.4). Se a auditoria preferir parede simples, mudam só as constantes de fronteira e os testes de planta — nenhuma outra etapa depende da espessura.
- **Setor é função, não dado gravado**: `sectorAt(x,y)` calcula coluna `min(3,floor(x/28))` e fileira `y<44?0:1` e devolve id/nome. Nada de `regions` por tile no andar novo (mata I9). Zonas protegidas idem: `isProtectedTile(x,y)` = setor ∈ {Espelhos, Pátio, Quatro Símbolos} **ou** tile de porta/passagem de fronteira. Passagem = os tiles de chão das fronteiras listadas acima.
- **Objetos e colisão**: objetos colocados (colunas, estátuas, canais, espelhos, fontes, receptores) entram em `structures[]` com `collision` = tiles da base sólida (footprint da §6.3), porque é o único caminho de colisão além do grid (I4). `objects[]` continua só metadado/visual. Parede interna de layout pode ser grid=1 (bloqueia visão e feixe) ou structure (bloqueia passo, não visão — I5): regra do plano — **tudo que deve bloquear feixe ou visão é grid=1**; structure é só para objeto com base sólida e extensão visual.
- **Layout interno dos setores não consta** na especificação (só fronteiras, portas e elementos dos circuitos). O formato de dados (`js/selos-layout.js`: listas de retângulos de parede, objetos `{asset,x,y}`, baús `{id,x,y,category,orientation}`) e o validador são da Etapa 1; o **conteúdo** interno (onde ficam paredes/objetos/baús de cada setor) é decisão de desenho pendente (§9, D1) e bloqueia o fechamento da Etapa 1, não o seu início: a planta de fronteiras/portas/circuitos valida e testa sem layout interno.

### 3.2 Renderização e exploração (Etapa 2)
4. Etapa 3 — Integração artística.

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
// dentro de expedition.floors[] do andar 2 (novo formato; valores de layoutId/layoutVersion pendentes, P-PERS-01/02)
{ "floor": 2, "layoutId": "<pendente P-PERS-01>", "layoutVersion": "<pendente P-PERS-02>",
  "player": {"x":70,"y":86,"px":70,"py":86},
  "selos": {
    "discovered": {"formato":"bitset-v1","w":112,"h":88,"bits":"<base64 ~1,6 KB>"},
    "circuitos": {"arquivo":{"espelhos":["/"],"ativo":false}, "reliquia":{...}, "guardiao":{...}, "vigia":{...}},
    "bausAbertos": ["selos-bau-1"],
    "passosDesdeEncontro": 0 } }
```

- Na carga/adoção, `generateSelosFloor()` reconstrói grid/structures/objects e aplica o delta (baús abertos, espelhos, flags, descoberta). Save do andar grande fica na casa de **2–3 KB**, contra centenas de KB do formato atual (§1.9) — e o passo volta a custar o mesmo que nos andares pequenos.
- `serializeDungeonRun/restoreDungeonRun` ganham ramificação: andar com o identificador de layout dos Selos (valor pendente, P-PERS-01) serializa/restaura por delta; demais andares, caminho atual intacto. A versão de layout (valor e formato pendentes, P-PERS-02) permitirá evoluir a planta sem quebrar save: versão desconhecida → não descartar; manter delta e reportar (nunca zerar).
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

1. Criar `js/selos.js` com constantes: `SELOS_W=112`, `SELOS_H=88`, `SELOS_LAYOUT_ID` e `SELOS_LAYOUT_VERSION` (valores pendentes de aprovação, P-PERS-01/02 — a Etapa 1 não fecha sem eles), tabela de setores (id, nome curto e longo, x0,y0,x1,y1), `sectorAt(x,y)`, `isProtectedTile(x,y)`, lista de portas (tiles de chão de fronteira).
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
3. Validação na restauração do delta: versão de layout conhecida (conjunto de versões suportadas depende de P-PERS-02), bitset com tamanho/base64 válidos, circuitos com ids conhecidos e orientações ∈ {`/`,`\`}, flags booleanas, baús abertos só ids do layout, posição dentro do mapa e sobre chão (se inválida, volta à entrada (70,86) sem apagar o resto). Campo desconhecido é preservado, não descartado.
4. Corrupção: bitset inválido → descoberta vazia **só daquele andar**, símbolos/baús/posição preservados, backup mantido, evento registrado no log do jogo; save inteiro corrompido → comportamento atual (`storage-corrupt`, sem zerar). Nenhum caminho apaga progresso por erro de formato.
5. Falha de gravação: padrão atual (snapshot restaurado + retry idêntico) vale para passo, alternância de espelho, ativação e transição; ativação de símbolo nunca aparece sem escrita confirmada (T06).
6. Duas abas: intenções novas (alternar espelho, tentar saída) revalidadas dentro do lock sobre o estado vigente; adoção reconstrói o andar a partir do delta sem republicar; timers de batalha existentes inalterados. Teste de duas instâncias no harness atual (`integration-tabs.mjs` como modelo).
7. Compatibilidade: save anterior à flag abre e joga (expedição legada termina no 2º andar antigo, §3.4); save com andar novo aberto em código com flag desligada continua restaurável; `bossProgress`, pedra, roster e demais sistemas fora da expedição intocados.
8. Efeito nos andares 1/3: nenhum de formato; só a chave de backup nova aparece no `localStorage`.

**Aceitação:** `tests/selos-persistencia.mjs` (migração ida/volta, idempotência, corrupção parcial e total, falha de gravação injetada, duas abas alternando o mesmo espelho, save antigo fixture, tamanho do save com descoberta cheia registrado).

---

#### 5.7.1 Tabela formal única de persistência do Domínio dos Selos (NC-02)

Esta é a **única** tabela de persistência do andar neste plano. Ela cobre somente os campos dinâmicos definidos. Três itens **não** são campos definidos e ficam fora da tabela, como pendências bloqueantes explícitas, porque nenhum valor, formato ou algoritmo para eles foi aprovado:

- **P-PERS-01 — Identificador de layout (`layoutId`):** valor e formato pendentes de aprovação do proprietário/auditoria. Bloqueia o fechamento das Etapas 1 e 7 e a execução de T-38
/T-43
 na parte que compara identificador. Nenhum valor presumido neste documento vale como decisão; exemplos de forma em §3 são ilustração.
- **P-PERS-02 — Versão de layout:** valor inicial, tipo e regra de incremento pendentes de aprovação. Bloqueia o fechamento da Etapa 7 e a parte de T-43 que distingue versão suportada de não suportada (o valor artificial 999 de T-43 não depende desta pendência: ele é, por construção, não suportado).
- **P-PERS-03 — Hash da planta:** algoritmo, entrada canônica e valor esperado pendentes de aprovação (ver alternativas em T-38, §7.1). Bloqueia T-38. Enquanto pendente, nenhuma verificação deste plano exige hash; onde o texto antigo dizia "hash igual", vale comparação estrutural da planta regenerada.

| Campo | Tipo | Origem | Valor inicial | Evento de alteração | Regra de gravação | Restauração | Validação | Campo ausente | Valor inválido | Falha de gravação | Preservação |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Posição X/Y do jogador | Dois inteiros (x, y) | Movimento (`move`, §1.3) | (70,86), a entrada | Passo concluído com movimento real | Na mesma transação do passo (`transact`), uma única escrita com readback | Aplicar após regenerar a planta; jogador nasce sobre o tile (x,y) | 0≤x<112, 0≤y<88 e tile caminhável (grid=0 e sem base sólida) | Voltar à entrada (70,86), sem tocar os demais campos | Fora dos limites ou sobre parede/sólido: voltar à entrada (70,86), registrar o ocorrido, preservar os demais campos | Snapshot anterior restaurado; posição não muda; retry idêntico sem duplicar passo | Nunca apagada por migração ou corrupção de outro campo |
| px/py (posição visual) | Números derivados — **não armazenados** | Derivados de X/Y na renderização | Derivados de (70,86) | Acompanha X/Y e a suavização de câmera (§1.4) | Nenhuma: não entra no save do andar novo | Recalcular de X/Y ao restaurar | Coerência com X/Y por construção (não há valor gravado a validar) | Não se aplica (não é gravado) | Se um save trouxer px/py gravado, ignorar e recalcular de X/Y | Não se aplica | Não se aplica; X/Y é a única verdade de posição |
| Orientação do jogador | Enum de 4 direções (norte/sul/leste/oeste) | Movimento e `facing` existente (§1.1) | Norte | Passo ou virada que altere `facing` | Na transação do passo/virada que a alterou | Restaurar `facing` antes do primeiro desenho do andar | Um dos 4 valores do enum | Norte | Valor fora do enum: norte, registrando o ocorrido; demais campos intactos | Snapshot anterior restaurado; orientação não muda | Preservada em migração; corrupção dela não afeta posição nem símbolos |
| Bitset de descoberta | 1.232 bytes (112×88 bits), gravado em base64 (~1,6 KB) com formato `bitset-v1` e dimensões 112×88 (§3.2) | Descoberta por raio de visão (`discover`, §1.5) | Todos os bits zerados, exceto os tiles visíveis a partir da entrada (70,86) na primeira entrada | Passo que revele tile novo | Na transação do passo, junto da posição | Decodificar, conferir tamanho e aplicar sobre a planta regenerada | Base64 válido, exatamente 1.232 bytes decodificados, dimensões 112×88 declaradas | Descoberta vazia só deste andar (bits zerados + visíveis da entrada); símbolos, baús e posição preservados | Tamanho ou base64 inválido: descoberta vazia só deste andar, backup mantido, evento registrado (§5.7 item 4); nada mais é zerado | Snapshot anterior restaurado; nenhum tile novo fica marcado sem escrita confirmada | Migração de lista `"x,y"` é idempotente e valida coordenadas (§5.7 item 2); backup bruto mantido até o proprietário autorizar descartar |
| Espelhos dos 4 circuitos (10 espelhos) | Um valor por espelho, `/` ou `\`, individual por circuito: Arquivo 1, Relíquia 2, Guardião 3, Vigia 4 (coordenadas em §5.4) | Toque/clique em espelho adjacente (§5.4 item 3) | Oposto da solução em todos: Arquivo (18,10)=`/`; Relíquia (18,60)=`/`, (18,70)=`/`; Guardião (90,60)=`\`, (90,70)=`/`, (98,70)=`/`; Vigia (66,10)=`/`, (66,20)=`/`, (76,20)=`/`, (76,30)=`\` | Alternância de um espelho | Na transação da alternância, junto do recálculo do feixe e de eventual ativação do símbolo, numa única escrita | Aplicar orientações sobre as peças regeneradas e recomputar os 4 feixes antes de desenhar | Cada valor é `/` ou `\`; ids de circuito conhecidos (arquivo, reliquia, guardiao, vigia — nomes provisórios, §5.4) | Circuito ausente volta às orientações iniciais daquele circuito; os outros três não mudam | Valor fora de {`/`,`\`}: aquele espelho volta à orientação inicial, ocorrência registrada; demais espelhos e flags intactos | Nada muda: nem espelho, nem flag de símbolo; retry reaplica a mesma intenção sem duplicar (§5.4 item 3) | Alternar um circuito nunca escreve nos outros; nova expedição descarta a anterior (§1.9) — permanência entre expedições é decisão D8, não presumida aqui |
| Flags dos 4 símbolos | Quatro booleanos individuais (arquivo, reliquia, guardiao, vigia — nomes provisórios) | Receptor aceitando o feixe pela direção aprovada (§5.4) | `false` nos quatro | Ativação de um circuito, na mesma escrita da alternância que o resolveu | Na transação da ativação, junto dos espelhos; contador de símbolos é derivado dos flags e **não** é gravado | Ler os quatro flags; contador e bloqueio da saída (42,45) derivam deles a cada tentativa (§5.5) | Cada flag é booleano; ativação é idempotente (resolver de novo não repete efeito) | Flag ausente vale `false` só para aquele símbolo | Valor não booleano: aquele flag vale `false`, ocorrência registrada; os outros três preservados | Símbolo nunca aparece ativo sem escrita confirmada; espelho e flag voltam juntos ao estado anterior | Flag `true` persistido nunca volta a `false` por recarga, migração ou corrupção de outro campo |
| IDs dos baús abertos | Lista de ids estáveis de baú do layout (formato `selos-bau-N`, §5.1) | Abertura de baú ao pisar no tile (`claimChest`, §1.6) | Lista vazia `[]` | Primeiro claim de um baú | Na transação do passo que abriu o baú, junto da recompensa | Marcar como abertos os baús cujos ids constam da lista, sobre o layout regenerado | Só ids existentes no layout; sem duplicatas | Lista vazia (nenhum baú aberto) | Id desconhecido é ignorado e registrado; ids válidos da mesma lista continuam valendo | Baú não consta aberto e recompensa não é concedida; retry do passo reaplica uma única vez | Baú aberto nunca volta a fechar por recarga ou migração; loot não varia por categoria (§1.6) |
| Contador de encontros (passos desde o último encontro) | Inteiro ≥0 | Passo elegível no andar novo (§5.6) | 0 | Passo elegível incrementa; encontro o zera; zona protegida não incrementa nem zera | Na transação do passo, junto da posição; sorteio único por passo elegível após 60, dentro da transação | Restaurar antes do primeiro passo no andar | Inteiro ≥0 | 0 | Negativo ou não inteiro: 0, ocorrência registrada; posição, símbolos e descoberta intactos | Snapshot anterior restaurado; contador não avança sem escrita confirmada e o sorteio não se repete no retry | Preservado entre sessões da mesma expedição; não é zerado por sair e reentrar no andar |

Notas da tabela: (1) campo desconhecido no delta é preservado, não descartado (§5.7 item 3); (2) a meta de save do andar em 2–3 KB é meta a medir em T-32, não resultado; (3) backup bruto em `umbra-pals-test-save-v1:backup-pre-selos` é gravado e relido antes da primeira escrita em formato novo e mantido até o proprietário autorizar descartar (§3.4, §5.7 item 2).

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
| T-33 | Grid nunca serializado cru | Andar novo em memória | Serializar expedição e reler | Delta sem grid/regions/cells; restauração regenera planta idêntica à original (comparação estrutural; uso de hash depende de P-PERS-03) | `tests/selos-persistencia.mjs` |
| T-34 | Offline/cache | Pacotes lazy já baixados e nunca baixados | Recarregar offline nos dois casos | Baixado: joga; nunca baixado: fallback sem travar (limitação registrada) | roteiro manual + SW |
| T-35 | Flag desligada | `SELOS_FLOOR2_ENABLED=false` | Nova expedição; save com andar novo já criado | 2º andar antigo 21×15; save com Selos continua restaurável | harness integração |
| T-36 | Dez portas V1–V6/H1–H4, coordenadas e setores | Planta gerada (Etapa 1) | Conferir cada porta individualmente e procurar abertura extra | Exatamente as 10 portas aprovadas, largura 3 tiles, resto da fronteira parede | Detalhamento §7.1 T-36; `tests/selos-planta.mjs` (a criar) |
| T-37 | Conectividade dos 8 setores | Planta gerada | Grafo de setores + BFS da entrada (70,86) + casos negativos | 8/8 setores alcançáveis, 10 arestas, saída (42,45) alcançável como tile e liberada só com 4 circuitos persistidos | Detalhamento §7.1 T-37; `tests/selos-planta.mjs` (a criar) |
| T-38 | Regeneração determinística da planta | **Bloqueado**: seed/hash sem padrão comprovado (P-PERS-03) | Após decisão do proprietário, gerar duas vezes e comparar | Plantas idênticas 112×88 pelo método aprovado | Detalhamento §7.1 T-38 — não executável antes da decisão |
| T-39 | Quatro circuitos: ativação e persistência individual | Circuitos no estado inicial (§5.4) | Resolver os 4 em ordem diferente da numeração, recarregando após cada um | Cada flag `false`→`true` só do próprio circuito, persistido, em qualquer ordem | Detalhamento §7.1 T-39; `tests/selos-circuitos.mjs` (a criar) |
| T-40
 | Migração de save antigo e falha de gravação | Fixture de save anterior à flag | Migrar com backup+readback; depois falhar a gravação | Expedição antiga preservada; falha sem perda nem duplicação | Detalhamento §7.1 T-40; `tests/selos-persistencia.mjs` (a criar/planejado) |
| T-41
 | Corrupção parcial e total | Save válido do andar novo + backup | Corromper um campo por vez e depois o JSON inteiro | Parcial não zera o resto; total aborta sem apagar; backup mantido | Detalhamento §7.1 T-41; `tests/selos-persistencia.mjs` (a criar/planejado) |
| T-42
 | Duas abas concorrentes | Duas instâncias sobre o mesmo save | Cronologia intercalada A/B sobre o mesmo espelho e a saída | Sem sobrescrita silenciosa nem duplicação; precedência de intenções pendente de aprovação | Detalhamento §7.1 T-42; harness modelo `integration-tabs.mjs` |
| T-43 | Compatibilidade e versão desconhecida | Save válido + cópia com versão artificial 999 | Tentar restaurar a cópia 999 e o save válido | Recusa segura da 999 com original intacto; válido abre e joga | Detalhamento §7.1 T-43; `tests/selos-persistencia.mjs` (a criar/planejado) |
| T-44
 | Normalização dos assets v2 (b-13, c-17, c-18) | Arquivos v2 medidos (§1.7, §6.3) | Aplicar destino/escala/padding calculados e medir o resultado | Proporção preservada, sem corte nem deformação, âncora centro-inferior | Detalhamento §7.1 T-44; `tests/selos-assets.mjs` (a criar) |
| T-45 | Portas laterais e arcos | Prancha visual aprovada no commit `93cd6c208255b83b487239f7f9dfd8b8b51fdbc0` | Comparar composições (pilastras/frisos/arco em vão de 3 tiles) em proporção, alinhamento, encaixe e continuidade | **Aprovação só visual**; dimensões, colisões e integração pendentes de verificações técnicas próprias | Prancha aprovada; registro ao fim deste documento |

Critério geral de aceitação do andar (fim da Etapa 7): matriz T-01 a T-45: todos obrigatórios aprovados; reprovado/não executado/bloqueado impedem concluir; T-45: pendência visual RESOLVIDA/aprovada 93cd6c2; dimensões, colisões e integração NÃO APROVADAS; dependem de verificações técnicas específicas, evidências reproduzíveis e auditoria independente; suíte existente verde, roteiro no Motorola aprovado pelo proprietário, e auditoria independente de cada etapa antes da seguinte. Publicação/promoção continuam fora deste plano e dependem de palavra expressa separada.

### 7.1 Detalhamento operacional de T-36 a T-44 (NC-01)

NC-01, NC-02 e NC-03 permanecem **abertas** até auditoria independente desta revisão; nada abaixo declara aprovação, execução ou início da Etapa 1. Arquivos de teste citados como "a criar/planejado" ainda não existem; nenhum resultado de execução é afirmado.

#### T-36 — Dez portas individuais: coordenadas, setores e largura

- **Identificador/objetivo:** T-36; provar que a planta gerada tem exatamente as dez portas aprovadas (V1–V6 verticais, H1–H4 horizontais), cada uma com 3 tiles de largura atravessando as duas células da fronteira, ligando os setores certos, e nenhuma abertura a mais.
- **Pré-condições:** Etapa 1 entregue em branch de trabalho (flag desligada); planta gerável por função pura sem DOM; tabela de portas aprovada (§0 item 5) como referência.
- **Arquivos/dados/estado inicial exatos:** `js/selos.js` (a criar) com a geração da planta; `tests/selos-planta.mjs` (a criar/planejado, não executado); estado inicial = planta recém-gerada 112×88, sem layout interno de objetos, entrada (70,86), saída (42,45).
- **Preparação:** gerar a planta uma vez em memória; montar a lista esperada das 10 portas a partir da tabela abaixo, escrita no teste como dado literal (não derivada do código gerador, para o teste não concordar consigo mesmo).

| Porta | Setor origem | Setor destino | Coordenadas das células abertas | Largura | Classe |
|---|---|---|---|---|---|
| V1 | Arquivo Real | Galeria das Tapeçarias | x=27–28, y=21–23 (6 células: (27,21),(28,21),(27,22),(28,22),(27,23),(28,23)) | 3 tiles (y21,22,23) | ciclo externo |
| V2 | Galeria das Tapeçarias | Salão dos Espelhos | x=55–56, y=21–23 | 3 tiles | atalho interno |
| V3 | Salão dos Espelhos | Salão dos Cristais | x=83–84, y=21–23 | 3 tiles | ciclo externo |
| V4 | Câmara das Relíquias | Galeria dos Quatro Símbolos | x=27–28, y=65–67 | 3 tiles | ciclo externo |
| V5 | Galeria dos Quatro Símbolos | Pátio dos Selos | x=55–56, y=65–67 | 3 tiles | atalho interno |
| V6 | Pátio dos Selos | Ala dos Guardiões | x=83–84, y=65–67 | 3 tiles | ciclo externo |
| H1 | Arquivo Real | Câmara das Relíquias | y=43–44, x=13–15 (6 células) | 3 tiles (x13,14,15) | ciclo externo |
| H2 | Galeria das Tapeçarias | Galeria dos Quatro Símbolos | y=43–44, x=41–43 | 3 tiles | ciclo externo |
| H3 | Salão dos Espelhos | Pátio dos Selos | y=43–44, x=69–71 | 3 tiles | ciclo externo |
| H4 | Salão dos Cristais | Ala dos Guardiões | y=43–44, x=97–99 | 3 tiles | ciclo externo |

- **Operações numeradas:** 1) gerar a planta; 2) para cada porta da tabela, ler as 6 células e conferir grid=0 em todas; 3) conferir as células imediatamente adjacentes ao vão na mesma fronteira (ex.: V1: (27,20),(28,20),(27,24),(28,24) são parede; H1: (12,43),(12,44),(16,43),(16,44) são parede) e repetir o padrão nas 10; 4) varrer todas as colunas de fronteira x∈{27,28,55,56,83,84} em y=0..87 e todas as linhas y∈{43,44} em x=0..111, listando cada célula de chão encontrada; 5) subtrair da lista varrida as 60 células das 10 portas; 6) conferir, por `sectorAt`, que as células dos dois lados de cada porta pertencem aos setores origem/destino da tabela.
- **Valores concretos:** 10 portas; 60 células abertas de fronteira; largura 3 em todas; extensão 2 células (parede dupla); perímetro x=0, x=111, y=0, y=87 todo parede.
- **Resultado esperado por etapa:** passo 2: 60/60 células de chão; passo 3: 40/40 adjacentes de parede (4 por porta); passo 5: lista vazia (nenhuma abertura extra); passo 6: 10/10 pares de setores conferem.
- **Verificações objetivas:** asserções de igualdade célula a célula no teste; contagem de aberturas de fronteira igual a 60; nenhum valor lido de captura de tela.
- **Critério aprova/reprova:** aprova somente com 10/10 portas exatas e zero aberturas extras; qualquer porta deslocada, largura diferente de 3, célula de porta em parede ou abertura extra reprova.
- **Evidência:** saída do comando `node tests/selos-planta.mjs` no relatório da Etapa 1, com a lista das 60 células impressa pelo teste.
- **Recuperação:** corrigir as constantes de fronteira/porta na geração e rodar o teste de novo; nenhum save é tocado por este teste.

#### T-37 — Conectividade dos 8 setores, BFS e casos negativos

- **Identificador/objetivo:** T-37; provar que os 8 setores formam um grafo conexo pelas 10 portas (anel externo + 2 atalhos verticais internos), que a BFS a partir da entrada alcança todos os setores e o tile da saída, e que a saída só libera após os 4 circuitos persistidos.
- **Pré-condições:** T-36 aprovado; planta gerada; função `sectorAt(x,y)` disponível.
- **Arquivos/dados/estado inicial exatos:** mesmos arquivos de T-36; setores (matriz 4×2, cada um 28×44, planta 112×88): Arquivo x0–27/y0–43, Tapeçarias x28–55/y0–43, Espelhos x56–83/y0–43, Cristais x84–111/y0–43, Relíquias x0–27/y44–87, Quatro Símbolos x28–55/y44–87, Pátio x56–83/y44–87, Guardiões x84–111/y44–87. Entrada (70,86) no Pátio; saída (42,45) em Quatro Símbolos.
- **Preparação:** montar o grafo esperado como dado literal: 8 vértices e 10 arestas (V1 Arquivo–Tapeçarias, V2 Tapeçarias–Espelhos, V3 Espelhos–Cristais, V4 Relíquias–Quatro Símbolos, V5 Quatro Símbolos–Pátio, V6 Pátio–Guardiões, H1 Arquivo–Relíquias, H2 Tapeçarias–Quatro Símbolos, H3 Espelhos–Pátio, H4 Cristais–Guardiões).
- **Operações numeradas:** 1) derivar as arestas reais da planta (para cada porta de T-36, setores dos dois lados); 2) comparar o conjunto derivado com as 10 arestas esperadas; 3) BFS em tiles caminháveis a partir de (70,86), registrando os setores visitados e se (42,45) foi alcançado; 4) caso negativo A (cópia da planta): fechar V5 (x=55–56, y=65–67 viram parede) e repetir a BFS; 5) caso negativo B (cópia): fechar as três portas do Salão dos Espelhos (V2, V3, H3) e repetir a BFS; 6) caso negativo C (cópia): abrir célula extra em (27,10) e (28,10) e repetir a varredura de fronteira de T-36; 7) com os 4 flags de símbolo em `false`, tentar a transição em (42,45); repetir com 1, 2 e 3 flags `true` persistidos; repetir com os 4 `true` persistidos.
- **Valores concretos:** 8 setores de 28×44; 10 arestas; entrada (70,86); saída (42,45); flags testados em 0/4, 1/4, 2/4, 3/4 e 4/4.
- **Resultado esperado por etapa:** passo 2: conjuntos iguais, sem aresta a mais nem a menos; passo 3: 8/8 setores visitados e (42,45) alcançado como tile; passo 4: continua 8/8 (o anel externo sustenta a conexão sem o atalho V5); passo 5: Espelhos não visitado (7/8), provando que a BFS detecta setor isolado; passo 6: varredura acusa 2 células extras e o teste falha como esperado; passo 7: transição recusada com feedback N/4 em 0–3 e liberada somente em 4/4 persistidos.
- **Verificações objetivas:** igualdade de conjuntos de arestas; conjunto de setores da BFS; contagem de células extras; estado de transição antes/depois de cada tentativa em 42,45.
- **Critério aprova/reprova:** aprova com 8/8 + 10 arestas exatas + negativos A/B/C se comportando como esperado + saída liberada só em 4/4; qualquer setor inalcançável na planta real, aresta extra/ausente ou liberação com menos de 4 reprova.
- **Evidência:** saída do teste com grafo derivado, setores da BFS e resultado de cada caso negativo, no relatório da Etapa 1 (passos 1–6) e da Etapa 5 (passo 7).
- **Recuperação:** casos negativos rodam sobre cópias em memória e são descartados; defeito na planta real corrige-se nas constantes de fronteira e repete-se T-36/T-37.

#### T-38 — Regeneração determinística: BLOQUEADO por decisão do proprietário

- **Identificador/objetivo:** T-38; provar que regenerar a planta a partir dos mesmos parâmetros produz planta idêntica, para que o save guarde só o delta (§3.4).
- **Pré-condições:** **não atendidas.** Não há, neste documento nem nos documentos-fonte citados, padrão comprovado de seed nem de algoritmo de hash para a planta. Inventar um dos dois aqui fecharia a lacuna com decisão do executor, o que está proibido. T-38 fica **bloqueado** até o proprietário/auditoria aprovar uma das alternativas abaixo (pendência P-PERS-03, §5.7.1).
- **Arquivos/dados/estado inicial exatos:** planta 112×88 gerada pela Etapa 1; parâmetros já aprovados que a definem: setores 28×44, 10 portas de T-36, entrada (70,86), saída (42,45), coordenadas de circuito de §5.4. Seed: não consta. Hash: não consta.
- **Preparação (alternativas justificadas para decisão, nenhuma escolhida):** A) **Sem seed e sem hash** — planta fixa definida por constantes versionadas; determinismo provado por comparação estrutural célula a célula de duas gerações e de geração contra fixture gravada. Vantagem: nenhum algoritmo novo; custo: fixture grande no repositório de teste e comparação mais verbosa. B) **Hash criptográfico (ex.: SHA-256) sobre serialização canônica definida** (ordem de células, codificação de parede/chão/objetos fixadas por escrito antes de implementar). Vantagem: um valor curto identifica a planta no save e no relatório; custo: exige aprovar serialização canônica e algoritmo, e qualquer mudança de layout muda o hash (comportamento desejado, mas precisa de regra de versão, P-PERS-02). C) **Checksum curto não criptográfico** sobre a mesma serialização canônica. Vantagem: barato de calcular; custo: colisão possível, inadequado como prova de identidade da planta — só serviria como detector rápido de corrupção.
- **Operações numeradas (só após a decisão):** 1) registrar a alternativa aprovada e, se B/C, a serialização canônica e o algoritmo; 2) gerar a planta duas vezes em processos separados; 3) comparar pelo método aprovado (estrutural em A; hash em B/C) e também dimensões 112×88 e as 60 células de porta de T-36; 4) alterar uma célula numa cópia (ex.: (27,10) de parede para chão) e repetir a comparação; 5) restaurar um delta gravado sobre a planta regenerada e conferir posição/flags da tabela §5.7.1.
- **Valores concretos:** 112×88 = 9.856 células; célula de mutação (27,10); demais valores dependem da alternativa aprovada e não são presumidos aqui.
- **Resultado esperado por etapa:** passo 3: gerações idênticas pelo método aprovado; passo 4: comparação acusa diferença; passo 5: delta aplicado sem deslocamento.
- **Verificações objetivas:** igualdade/diferença reportada pelo método aprovado, com o valor (fixture ou hash) impresso na evidência.
- **Critério aprova/reprova:** enquanto a decisão não existir, o estado do teste é **bloqueado** (não aprovado, não reprovado) e impede concluir a Etapa 7; após a decisão, aprova somente com os passos 3–5 como esperado.
- **Evidência:** registro da decisão do proprietário (alternativa e parâmetros) + saída do teste com os valores comparados.
- **Recuperação:** divergência entre gerações corrige-se na geração (remover fonte de não determinismo), nunca ajustando o valor esperado para concordar com a saída.

#### T-39 — Quatro circuitos: ativação individual em qualquer ordem, com persistência

- **Identificador/objetivo:** T-39; provar que cada um dos 4 circuitos (Arquivo, Relíquia, Guardião, Vigia — nomes provisórios) ativa só o próprio símbolo, com flag `false`→`true` persistido, em qualquer ordem.
- **Pré-condições:** Etapas 1 e 4 entregues; circuitos nas coordenadas aprovadas de §5.4; save de teste descartável.
- **Arquivos/dados/estado inicial exatos:** `tests/selos-circuitos.mjs` (a criar/planejado) e harness de integração existente como modelo; estado inicial: os 10 espelhos no oposto da solução (tabela §5.7.1), 4 flags `false`, jogador na entrada (70,86), contador de símbolos derivado 0/4. Soluções: Arquivo — fonte (10,10) emite E, espelho (18,10) `/`→`\`, receptor (18,18) aceita feixe sentido sul, 1 interação. Relíquia — fonte (10,60) E, (18,60) `/`→`\`, (18,70) `/`→`\`, receptor (26,70) aceita sentido leste, 2 interações. Guardião — fonte (95,60) emite W, (90,60) `\`→`/`, (90,70) `/`→`\`, (98,70) `/`→`\`, receptor (98,78) aceita sentido sul, obstáculos (93,65), (95,73), (88,75), 3 interações. Vigia — fonte (60,10) E, (66,10) `/`→`\`, (66,20) `/`→`\`, (76,20) `/`→`\`, (76,30) `\`→`/`, receptor (66,30) aceita sentido oeste, 4 interações.
- **Preparação:** ordem de resolução diferente da numeração, fixada no teste: Vigia → Arquivo → Guardião → Relíquia. Antes de começar, gravar o estado inicial e reler, conferindo 4 flags `false`.
- **Operações numeradas:** 1) resolver o Vigia com as 4 alternâncias da solução; 2) reler o save gravado (recarregar sobre o mesmo save) e conferir os 4 flags; 3) resolver o Arquivo (1 alternância) e recarregar; 4) resolver o Guardião (3 alternâncias) e recarregar; 5) tentar a saída (42,45) com 3/4; 6) resolver a Relíquia (2 alternâncias) e recarregar; 7) tentar a saída com 4/4; 8) resolver de novo um circuito já ativo (alternar um espelho dele para fora da solução e de volta).
- **Valores concretos:** interações 4+1+3+2 = 10 alternâncias; flags esperados após cada recarga: passo 2 vigia=`true`, demais `false` (1/4); passo 3 arquivo=`true` (2/4); passo 4 guardiao=`true` (3/4); passo 6 reliquia=`true` (4/4).
- **Resultado esperado por etapa:** cada ativação muda exatamente um flag, na mesma escrita da alternância que resolveu; recarga preserva flags e orientações; passo 5: saída recusada com feedback 3/4; passo 7: saída liberada; passo 8: nenhum efeito ou recompensa duplicado e flag continua `true`.
- **Verificações objetivas:** leitura dos 4 flags e das 10 orientações após cada recarga, comparadas com os valores concretos acima; contador derivado igual à contagem de flags `true` em cada ponto.
- **Critério aprova/reprova:** aprova com as 4 ativações individuais persistidas na ordem testada e saída liberada só em 4/4; flag de outro circuito mudando, ativação perdida na recarga, liberação em 3/4 ou duplicação no passo 8 reprova. (Permutações adicionais são T-10 da matriz.)
- **Evidência:** saída do teste com flags/orientações após cada recarga, no relatório da Etapa 4/5.
- **Recuperação:** save de teste descartado ao fim; defeito corrige-se na transação de alternância/ativação e o teste roda de novo do estado inicial.

#### T-40 — Migração de save antigo e falha de gravação

- **Identificador/objetivo:** T-40; provar que save anterior à flag migra sem perda (expedição antiga termina no 2º andar 21×15, §3.4) e que falha de gravação durante a migração ou num passo não perde nem duplica progresso.
- **Pré-condições:** Etapa 7 entregue; fixture de save antigo identificada; backup ainda inexistente na fixture.
- **Arquivos/dados/estado inicial exatos:** `tests/selos-persistencia.mjs` (a criar/planejado, não executado); fixture = save no formato atual (`v:1`, chave `umbra-pals-test-save-v1`, §1.9) com expedição em andamento no 2º andar antigo 21×15; chave de backup `umbra-pals-test-save-v1:backup-pre-selos` ausente no início.
- **Preparação:** copiar a fixture para o storage do harness; registrar o conteúdo bruto inicial (bytes) para comparação posterior. **Lacuna registrada:** o mecanismo de injeção de falha de gravação para o formato novo não está comprovado neste documento (o harness atual usa stubs de `localStorage`, §1.11, mas nenhum procedimento aprovado define como a falha será injetada na Etapa 7); os passos 5–7 abaixo só são executáveis depois que esse mecanismo for definido e aprovado — até lá, essa parte do teste está bloqueada e não deve ser simulada por improviso.
- **Operações numeradas:** 1) abrir o save antigo com a flag ligada; 2) conferir que o backup bruto foi gravado e relido (readback) antes da primeira escrita em formato novo; 3) jogar a expedição antiga até concluir e iniciar expedição nova; 4) conferir que a expedição nova gera o Domínio dos Selos e que roster, pedra e progresso do chefe estão como na fixture; 5) [bloqueado até definir a injeção] injetar falha na escrita de um passo no andar novo; 6) conferir posição, contador e descoberta após a falha; 7) repetir o passo sem falha (retry idêntico).
- **Valores concretos:** andar antigo 21×15 preservado; entrada do andar novo (70,86); backup idêntico byte a byte ao save bruto inicial; após a falha do passo 5, posição igual à de antes do passo.
- **Resultado esperado por etapa:** passo 2: backup presente e idêntico ao original antes de qualquer escrita nova; passo 3: expedição antiga jogável até o fim no andar antigo; passo 4: nada da fixture apagado; passo 6: estado anterior íntegro, sem escrita parcial aceita; passo 7: passo aplicado uma única vez.
- **Verificações objetivas:** comparação byte a byte do backup com a fixture; leitura dos campos da tabela §5.7.1 antes/depois; contagem de aplicações do passo repetido igual a 1.
- **Critério aprova/reprova:** parte de migração aprova com backup prévio idêntico e progresso preservado; parte de falha só pode aprovar depois de definido o mecanismo de injeção — antes disso o teste fica parcialmente bloqueado, e perda, duplicação ou backup sobrescrito silenciosamente reprova.
- **Evidência:** saída do teste com tamanhos/comparações do backup e dos campos, no relatório da Etapa 7; registro da definição do mecanismo de injeção quando aprovado.
- **Recuperação:** restaurar a fixture a partir da cópia inicial; backup de produção nunca é apagado pelo teste.

#### T-41 — Corrupção parcial (campo a campo) e corrupção total

- **Identificador/objetivo:** T-41; provar que corrupção de um campo não zera o restante do progresso e que save totalmente ilegível aborta sem apagar o original nem o backup.
- **Pré-condições:** Etapa 7 entregue; save válido do andar novo com progresso conhecido; backup presente.
- **Arquivos/dados/estado inicial exatos:** `tests/selos-persistencia.mjs` (a criar/planejado); estado válido de partida, fixado no teste: posição (42,50), orientação leste, bitset com entrada e Pátio descobertos, Arquivo e Relíquia ativos (`true`), Guardião e Vigia `false`, baús abertos com um id válido do layout, contador de encontros 37.
- **Preparação:** para cada caso, partir de cópia nova do estado válido e alterar exatamente um campo; guardar os bytes originais para conferir preservação.
- **Operações numeradas:** 1) caso parcial A: contador de encontros 37 → `"trinta e sete"` (texto no lugar de inteiro) e restaurar; 2) caso parcial B: contador 37 → -5 e restaurar; 3) caso parcial C: bitset substituído por base64 truncado (metade dos caracteres) e restaurar; 4) caso parcial D: flag do Arquivo `true` → `"sim"` e restaurar; 5) caso parcial E: posição (42,50) → (500,50), fora do mapa, e restaurar; 6) caso total: conteúdo da chave principal substituído por JSON truncado (`{"v":1,"dungeonRun":`) e tentar abrir; 7) conferir backup e bytes originais após o caso total.
- **Valores concretos:** contador original 37, corrompidos `"trinta e sete"` e -5; posição original (42,50), corrompida (500,50), entrada de retorno (70,86); flags originais arquivo=`true`, reliquia=`true`, guardiao=`false`, vigia=`false`.
- **Resultado esperado por etapa:** casos A/B: contador volta a 0, todo o resto igual ao estado válido; caso C: descoberta vazia só deste andar (bits zerados + visíveis da entrada), posição, flags, baús e contador 37 preservados, backup mantido; caso D: só o flag do Arquivo vale `false` (contador derivado 1/4), Relíquia continua `true`; caso E: jogador volta à entrada (70,86), resto preservado; caso total: abertura aborta no comportamento atual de save corrompido (§1.9), sem zerar; passo 7: backup e bytes originais intactos.
- **Verificações objetivas:** leitura campo a campo da tabela §5.7.1 após cada restauração, comparada com o estado válido; comparação de bytes do backup antes/depois.
- **Critério aprova/reprova:** aprova se cada corrupção parcial afetar só o campo corrompido (com o retorno definido na tabela) e a total não apagar nada; qualquer outro campo zerado/alterado, ou backup tocado, reprova.
- **Evidência:** saída do teste listando, por caso, campo corrompido, valor original, valor corrompido e estado restaurado.
- **Recuperação:** descartar as cópias corrompidas; o estado válido de partida é recriado da fixture a cada caso.

#### T-42 — Duas abas concorrentes com cronologia intercalada

- **Identificador/objetivo:** T-42; provar que duas instâncias sobre o mesmo save não sobrescrevem silenciosamente nem duplicam ativação/recompensa quando as intenções se intercalam.
- **Pré-condições:** Etapas 4, 5 e 7 entregues; harness de duas instâncias no modelo de `integration-tabs.mjs` (§1.11); mecanismo existente documentado: transação `transact` com Web Lock `${SAVE_KEY}:write`, relendo o storage dentro do lock e revalidando a intenção sobre o estado vigente (§1.9).
- **Arquivos/dados/estado inicial exatos:** `tests/selos-persistencia.mjs` (a criar/planejado) sobre o harness de abas existente; estado inicial comum às abas A e B: Arquivo a uma alternância da solução (espelho (18,10)=`/`), flag arquivo=`false`, demais flags `false`, jogador em (17,10) adjacente ao espelho, baú do layout fechado junto ao caminho de B. **Pendência registrada:** a precedência entre intenções concorrentes conflitantes (qual intenção prevalece quando A e B agem sobre o mesmo espelho/símbolo ao mesmo tempo) não está definida nem aprovada neste documento; o mecanismo `transact`/WebLocks serializa as escritas e a adoção segue a tupla existente (geração, revisão, savedAt, instância, §1.9), mas a política de precedência das intenções novas é decisão pendente do proprietário/auditoria. Este teste não inventa essa política: o critério correspondente fica bloqueado até a decisão.
- **Preparação:** abrir A e B sobre o mesmo storage; conferir que ambas leem o estado inicial idêntico antes de qualquer ação.
- **Operações numeradas (cronologia):** 1) t0: A e B abertas, estado inicial conferido nas duas; 2) t1: A alterna o espelho (18,10) `/`→`\`, resolvendo o Arquivo; 3) t2: antes de B adotar o estado novo, B tenta alternar o mesmo espelho (18,10) a partir da visão antiga; 4) t3: B dá um passo e abre o baú fechado; 5) t4: A tenta a saída (42,45) com 1/4; 6) t5: fechar e reabrir B sobre o mesmo save e reler todos os campos.
- **Valores concretos:** espelho (18,10) de `/` para `\` em t1; flag arquivo `false`→`true` uma única vez; baú aberto uma única vez em t3; saída recusada em t4 com 1/4.
- **Resultado esperado por etapa:** t1: escrita confirmada com flag `true`; t2: intenção de B revalidada dentro do lock sobre o estado vigente — sem sobrescrever a ativação de A e sem segunda ativação (o resultado exato da intenção de B depende da política de precedência pendente e não é presumido); t3: baú consta aberto uma vez, recompensa uma vez; t4: recusa 1/4 sem gravar troca de andar; t5: B relê flag `true`, espelho `\`, baú aberto — mesmo estado final de A.
- **Verificações objetivas:** leitura do save após cada instante da cronologia; contagem de ativações do Arquivo igual a 1; contagem de claims do baú igual a 1; igualdade do estado final lido por A e por B.
- **Critério aprova/reprova:** aprova na parte definida se não houver sobrescrita silenciosa, duplicação nem divergência final entre abas; a parte de precedência de intenções fica **bloqueada** até aprovação da política, e o teste não pode ser dado como integralmente aprovado antes disso. Duplicação ou perda da ativação de A reprova de imediato.
- **Evidência:** saída do harness com o estado lido em t0–t5 pelas duas instâncias, no relatório da Etapa 7; registro da política de precedência quando aprovada.
- **Recuperação:** descartar o storage do harness; nenhum save real é usado.

#### T-43 — Compatibilidade e versão desconhecida (valor artificial 999)

- **Identificador/objetivo:** T-43; provar que save com versão não suportada é recusado com segurança, sem migração destrutiva e com o original preservado, e que save válido continua abrindo.
- **Pré-condições:** Etapa 7 entregue; save válido do andar novo e save antigo anterior à flag disponíveis como fixtures.
- **Arquivos/dados/estado inicial exatos:** `tests/selos-persistencia.mjs` (a criar/planejado); formatos atuais documentados: save `v:1` e expedição `schemaVersion:2` (§1.9). O valor **999** é uma versão artificial, escolhida por ser certamente não suportada, para exercitar a recusa segura sem depender de qual será a próxima versão real; ele não representa versão futura planejada. A distinção entre versões de layout suportadas depende de P-PERS-02 (§5.7.1), mas a recusa do 999 não depende dela.
- **Preparação:** três cópias isoladas: (i) save válido; (ii) cópia do válido com o campo de versão trocado para 999 e todo o resto idêntico; (iii) save antigo anterior à flag. Registrar os bytes de cada cópia antes do teste.
- **Operações numeradas:** 1) abrir a cópia (ii) versão 999; 2) conferir os bytes da cópia (ii) e do backup após a tentativa; 3) abrir a cópia (i) válida e dar um passo no andar; 4) abrir a cópia (iii) antiga e conferir a expedição no andar 21×15; 5) abrir save com andar novo em código com a flag desligada.
- **Valores concretos:** versão artificial 999; save válido `v:1`/`schemaVersion:2`; entrada (70,86) na cópia válida.
- **Resultado esperado por etapa:** passo 1: recusa segura com motivo registrado, sem converter, apagar ou reescrever a cópia; passo 2: bytes idênticos aos de antes; passo 3: abre, passo aplicado e gravado normalmente; passo 4: expedição antiga jogável (grandfather, §3.4); passo 5: andar novo continua restaurável com flag desligada (§3.5).
- **Verificações objetivas:** comparação de bytes antes/depois da cópia 999; leitura dos campos da tabela §5.7.1 nas cópias válidas; ausência de escrita nova na cópia recusada.
- **Critério aprova/reprova:** aprova com recusa sem tocar bytes e compatibilidade dos saves válidos; qualquer reescrita, migração parcial ou apagamento da cópia 999 reprova.
- **Evidência:** saída do teste com o motivo da recusa e as comparações de bytes, no relatório da Etapa 7.
- **Recuperação:** descartar as cópias; fixtures originais intactas.

#### T-44 — Normalização dos três assets v2 com destino calculado

- **Identificador/objetivo:** T-44; provar que b-13-v2, c-17-v2 e c-18-v2 são normalizados para o canvas do inventário (múltiplo da grade de 128 px) com proporção preservada, sem corte nem deformação, âncora centro-inferior.
- **Pré-condições:** Etapa 3; arquivos v2 medidos (§1.7, §6.3 linhas 85–87); canvas de destino do `inventario.json` registrado neste documento: b-13 1664×256, c-17/c-18 384×128 (§1.7, §5.3 item 1). Conteúdo encosta nas 4 bordas nos três v2 e o alpha é duro (§1.7) — por isso o ajuste é por contenção (caber inteiro), nunca por corte.
- **Arquivos/dados/estado inicial exatos:** `auditoria-selos-assets/corrigidos/b-13-v2.png` 834×135; `c-17-v2.png` 650×284; `c-18-v2.png` 652×284. Destinos: 1664×256 = 13×2 tiles de 128; 384×128 = 3×1 tiles de 128. Referência de conteúdo dos originais dourados substituídos: b-13 conteúdo 1598×256 em canvas 1664×256; c-17 conteúdo 292×128 e c-18 conteúdo 289×128 em canvas 384×128 (§6.3 linhas 31, 48, 49).
- **Preparação (cálculo demonstrado):** escala uniforme = min(larguraDestino/larguraOrigem, alturaDestino/alturaOrigem), para caber inteiro preservando a proporção; tamanho escalado arredondado ao pixel inteiro mais próximo; padding transparente distribui a sobra com o conteúdo encostado na base (âncora centro-inferior: sobra vertical toda no topo, sobra horizontal dividida entre esquerda e direita, diferença de no máximo 1 px entre os lados).

| Asset | Origem | Destino (grade 128) | Escala = min(Ld/Lo, Ad/Ao) | Tamanho escalado | Padding (esq./dir./topo/base) | Âncora |
|---|---|---|---|---|---|---|
| b-13-v2 | 834×135 | 1664×256 (13×2) | min(1664/834=1,9952; 256/135=1,8963) = **1,8963** | 834×1,8963=1581,5→**1582** × 135×1,8963=**256** | (1664−1582)=82 → 41/41; topo 0; base 0 | centro-inferior: centro do conteúdo em x=832 (centro do canvas), base em y=256 |
| c-17-v2 | 650×284 | 384×128 (3×1) | min(384/650=0,5908; 128/284=0,4507) = **0,4507** | 650×0,4507=293,0→**293** × 284×0,4507=**128** | (384−293)=91 → 45/46; topo 0; base 0 | centro-inferior: centro em x=192, base em y=128 |
| c-18-v2 | 652×284 | 384×128 (3×1) | min(384/652=0,5890; 128/284=0,4507) = **0,4507** | 652×0,4507=293,9→**294** × **128** | (384−294)=90 → 45/45; topo 0; base 0 | centro-inferior: centro em x=192, base em y=128 |

  Conferência de coerência: os conteúdos escalados (1582, 293, 294 px de largura) ficam próximos dos conteúdos dos originais substituídos (1598, 292, 289 px), o que sustenta o destino pelo canvas do inventário; a diferença restante é do desenho v2, não do cálculo. **Pendências que o cálculo não resolve:** margem visual desejada além do padding calculado (conteúdo encosta nas bordas do arquivo de origem), método de reamostragem na ampliação de 1,8963× do b-13-v2 e encaixe do tampo de pedestal c-17/c-18, truncado embaixo e sem encaixe documentado (§1.7) — esses três pontos dependem de validação em prancha na Etapa 3 e não são decididos aqui.
- **Operações numeradas:** 1) medir origem e destino de cada arquivo; 2) aplicar escala e padding da tabela gerando o arquivo normalizado em área de trabalho, sem tocar o original; 3) medir o normalizado (canvas, caixa do conteúdo não transparente, centro e base); 4) sobrepor origem escalada e normalizado e conferir pixel a pixel a região do conteúdo; 5) montar prancha antes/depois dos três, na grade de 128, para validação visual.
- **Valores concretos:** os da tabela acima; tolerância de medição de 1 px por arredondamento; proporção origem/destino do conteúdo: b-13 834/135=6,178 contra 1582/256=6,180; c-17 650/284=2,289 contra 293/128=2,289; c-18 652/284=2,296 contra 294/128=2,297 — diferenças só de arredondamento ao pixel.
- **Resultado esperado por etapa:** passo 3: canvas exatamente o destino, conteúdo com o tamanho escalado da tabela, base encostada na base do canvas e centro horizontal no centro do canvas (tolerância 1 px); passo 4: nenhum pixel de conteúdo cortado nas bordas; passo 5: prancha pronta para aprovação visual.
- **Verificações objetivas:** medições de dimensão e caixa de conteúdo por script (`tests/selos-assets.mjs`, a criar), não por olho; proporção conferida pelos quocientes acima.
- **Critério aprova/reprova:** aprova na parte mensurável com canvas, escala, padding e âncora dentro da tolerância de 1 px e zero corte; deformação (escalas diferentes em x e y), corte de conteúdo ou base fora do canvas reprova. A parte visual (margem, reamostragem, encaixe do tampo) só aprova com a prancha validada — sem ela, T-44 fica parcialmente pendente.
- **Evidência:** saída das medições + prancha antes/depois, no relatório da Etapa 3.
- **Recuperação:** descartar os normalizados gerados e recalcular; originais v2 nunca são sobrescritos.


### 7.2 Roteiros completos de persistência e progressão (NC-03)

Nove roteiros distintos, que substituem integralmente os procedimentos genéricos anteriores. Ambiente comum, salvo indicação contrária no roteiro: branch de trabalho da etapa correspondente, flag do andar ligada apenas onde o roteiro exige, harness de integração existente com stubs de DOM/`localStorage`/Web Locks (§1.11) e `tests/selos-persistencia.mjs` **a criar/planejado** — nenhum roteiro abaixo foi executado, e nenhum resultado é afirmado. Save de teste sempre descartável; save real do proprietário nunca é usado.

#### Roteiro 1 — Inicialização e migração de save antigo

- **Identificação:** NC-03 roteiro 1 de 9.
- **Objetivo:** abrir save anterior à flag, migrar com backup prévio confirmado e chegar a uma expedição nova no Domínio dos Selos sem perder progresso.
- **Ambiente/versão:** Etapa 7; código com flag ligável; save no formato atual `v:1`, expedição `schemaVersion:2` (§1.9).
- **Arquivos/fixtures:** fixture de save antigo com expedição em andamento no 2º andar 21×15, roster e pedra presentes; chave principal `umbra-pals-test-save-v1`; chave de backup `umbra-pals-test-save-v1:backup-pre-selos` inicialmente ausente.
- **Estado inicial concreto:** backup ausente; expedição antiga no 2º andar 21×15; nenhum campo do andar novo no save.
- **Preparação:** registrar os bytes brutos da fixture e os valores de roster/pedra/progresso do chefe para comparação final.
- **Passos numerados:** 1) abrir o save com a flag ligada; 2) conferir a criação do backup e seu readback antes da primeira escrita em formato novo; 3) concluir a expedição antiga no andar 21×15; 4) iniciar expedição nova e descer ao 2º andar; 5) conferir posição de chegada e campos iniciais do delta; 6) fechar e reabrir sobre o mesmo save.
- **Dados/valores:** backup byte a byte igual à fixture; chegada em (70,86), orientação norte, 4 flags `false`, baús `[]`, contador 0, bitset só com visíveis da entrada.
- **Resultado esperado por passo:** passo 2: backup presente e idêntico antes de qualquer escrita nova; passo 3: andar antigo jogável até o fim; passo 5: delta inicial exatamente como nos valores; passo 6: mesmo estado relido, sem segunda migração nem backup sobrescrito.
- **Verificações:** comparação de bytes do backup; leitura campo a campo da tabela §5.7.1; roster/pedra/chefe iguais aos registrados na preparação.
- **Aprova:** migração completa sem perda e idempotente na reabertura.
- **Reprova:** backup ausente, diferente ou criado depois da escrita nova; qualquer progresso da fixture apagado; migração repetida alterando o save.
- **Evidências:** saída do teste com comparações de bytes e campos, no relatório da Etapa 7.
- **Recuperação/limpeza:** descartar o storage do harness; fixture original intacta.

#### Roteiro 2 — Ativação e persistência de um circuito

- **Identificação:** NC-03 roteiro 2 de 9.
- **Objetivo:** resolver um único circuito (Arquivo) e provar que só o flag dele muda e persiste após recarga.
- **Ambiente/versão:** Etapas 4 e 7; flag ligada; save de teste novo no andar.
- **Arquivos/fixtures:** save de teste com os 4 circuitos no estado inicial (§5.4); `tests/selos-circuitos.mjs` e `tests/selos-persistencia.mjs`, ambos a criar/planejados.
- **Estado inicial concreto:** jogador em (17,10), adjacente ao espelho do Arquivo (18,10)=`/`; fonte (10,10) emite E; receptor (18,18); 4 flags `false`; contador derivado 0/4.
- **Preparação:** reler o save e confirmar o estado inicial antes de tocar o espelho.
- **Passos numerados:** 1) alternar o espelho (18,10) `/`→`\`; 2) observar o feixe (10,10)→E→(18,10)→S→(18,18) e a ativação; 3) ler o save gravado sem recarregar a tela; 4) recarregar sobre o mesmo save e reentrar no andar; 5) conferir flags, orientações e contador derivado.
- **Dados/valores:** 1 interação; flag arquivo `false`→`true`; reliquia/guardiao/vigia permanecem `false`; contador 1/4.
- **Resultado esperado por passo:** passo 2: receptor aceita feixe sentido sul e símbolo ativa na mesma escrita da alternância; passo 3: save já contém espelho `\` e flag `true`; passo 5: estado idêntico ao do passo 3.
- **Verificações:** leitura dos 4 flags e das 10 orientações antes/depois; feixe recomputado na reentrada igual ao trajeto esperado.
- **Aprova:** ativação única, isolada e persistida.
- **Reprova:** outro flag alterado, ativação só em memória, ou estado diferente após recarga.
- **Evidências:** saída do teste com flags/orientações nos três momentos (inicial, gravado, recarregado).
- **Recuperação/limpeza:** descartar o save de teste.

#### Roteiro 3 — Quatro circuitos em ordem diferente da numeração

- **Identificação:** NC-03 roteiro 3 de 9.
- **Objetivo:** provar que a ordem de resolução não importa: resolver Relíquia → Vigia → Arquivo → Guardião, recarregando entre circuitos.
- **Ambiente/versão:** Etapas 4, 5 e 7; flag ligada.
- **Arquivos/fixtures:** save de teste novo; coordenadas e soluções de §5.4.
- **Estado inicial concreto:** 10 espelhos no oposto da solução; 4 flags `false`; jogador na entrada (70,86).
- **Preparação:** fixar a ordem Relíquia (2 alternâncias), Vigia (4), Arquivo (1), Guardião (3) como dado do teste; total 10 alternâncias.
- **Passos numerados:** 1) resolver a Relíquia: (18,60) `/`→`\`, (18,70) `/`→`\`, receptor (26,70); recarregar e ler flags; 2) resolver o Vigia: (66,10), (66,20), (76,20) `/`→`\` e (76,30) `\`→`/`, receptor (66,30); recarregar e ler; 3) resolver o Arquivo: (18,10) `/`→`\`, receptor (18,18); recarregar e ler; 4) resolver o Guardião: (90,60) `\`→`/`, (90,70) `/`→`\`, (98,70) `/`→`\`, receptor (98,78); recarregar e ler; 5) conferir contador derivado e tentar a saída (42,45).
- **Dados/valores:** flags após cada recarga: 1/4 (reliquia), 2/4 (+vigia), 3/4 (+arquivo), 4/4 (+guardiao).
- **Resultado esperado por passo:** cada recarga preserva os flags já ativos e as orientações já resolvidas; nenhum circuito resolvido volta a `false`; passo 5: contador 4/4 e saída liberada.
- **Verificações:** leitura dos 4 flags após cada recarga contra os valores acima; orientações dos circuitos ainda não resolvidos intactas em cada etapa.
- **Aprova:** 4/4 persistidos na ordem testada, saída liberada ao final.
- **Reprova:** dependência de ordem, flag perdido em recarga ou circuito vizinho alterado.
- **Evidências:** saída do teste com a sequência de flags por recarga.
- **Recuperação/limpeza:** descartar o save de teste; repetir do estado inicial se um passo falhar.

#### Roteiro 4 — Saída bloqueada com circuito incompleto

- **Identificação:** NC-03 roteiro 4 de 9.
- **Objetivo:** provar que a saída (42,45) recusa a transição com 0, 1, 2 e 3 símbolos, sem gravar troca de andar nem consumir encontro.
- **Ambiente/versão:** Etapas 4, 5 e 6; flag ligada.
- **Arquivos/fixtures:** quatro saves de teste, um para cada contagem 0/4, 1/4, 2/4, 3/4, com os flags correspondentes persistidos.
- **Estado inicial concreto:** em cada save, jogador em (42,46), adjacente à saída (42,45); contador de encontros 61 (acima do mínimo de 60, para provar que a tentativa não sorteia).
- **Preparação:** registrar, por save, andar atual, posição, contador de encontros e bytes do save antes da tentativa.
- **Passos numerados:** 1) no save 0/4, pisar/tentar a saída (42,45); 2) ler o feedback exibido e o save; 3) repetir nos saves 1/4, 2/4 e 3/4; 4) em cada um, sair do tile e tentar de novo; 5) recarregar o save 3/4 e tentar outra vez.
- **Dados/valores:** feedback esperado com a contagem exata (0/4, 1/4, 2/4, 3/4); contador de encontros permanece 61; andar continua 2.
- **Resultado esperado por passo:** nenhuma transição, nenhuma escrita de troca de andar, nenhum sorteio de encontro; repetição imediata suprimida até sair do tile (§5.5); após recarga, 3/4 continua bloqueado.
- **Verificações:** andar/posição/contador lidos do save após cada tentativa; texto do feedback registrado por contagem.
- **Aprova:** bloqueio correto nas quatro contagens, antes e depois da recarga.
- **Reprova:** transição com menos de 4, contador alterado pela tentativa, ou feedback com contagem errada.
- **Evidências:** saída do teste com feedback e estado do save por contagem.
- **Recuperação/limpeza:** descartar os quatro saves de teste.

#### Roteiro 5 — Saída liberada após os 4 circuitos persistidos

- **Identificação:** NC-03 roteiro 5 de 9.
- **Objetivo:** provar que, com os 4 flags `true` persistidos, a saída (42,45) libera pela confirmação de descida existente e o retorno pela entrada (70,86) continua funcionando.
- **Ambiente/versão:** Etapas 4 e 5; flag ligada; destino mecânico = 3º andar existente (§5.5), sem presumir nome/texto final (D10).
- **Arquivos/fixtures:** save de teste com 4/4 persistidos e jogador em (42,46).
- **Estado inicial concreto:** arquivo=reliquia=guardiao=vigia=`true`; contador derivado 4/4; jogador adjacente à saída.
- **Preparação:** reler o save e confirmar os 4 flags antes da tentativa; registrar posição salva do 3º andar, se existir.
- **Passos numerados:** 1) tentar a saída e responder "Não" à confirmação; 2) conferir posição e save; 3) tentar de novo e confirmar a descida; 4) conferir chegada ao 3º andar e estado do chefe/trono intocado; 5) voltar ao 2º andar e sair pela entrada (70,86) com confirmação; 6) reentrar no 2º andar e conferir flags e posição.
- **Dados/valores:** após o passo 1, jogador continua em (42,46) e nada foi gravado; após o passo 3, andar atual 3; após o passo 6, flags 4/4 e chegada pela entrada.
- **Resultado esperado por passo:** "Não" não move nem grava; confirmação desce uma única vez; retorno coloca o jogador sobre o exit do 1º andar pelo fluxo existente; reentrada preserva o progresso do andar.
- **Verificações:** andar/posição lidos após cada passo; estado do chefe comparado ao de antes; flags relidos na reentrada.
- **Aprova:** liberação só com 4/4 persistidos, fluxos de confirmação e retorno íntegros.
- **Reprova:** descida sem confirmação, duplicação de transição, chefe/trono alterado ou flags perdidos.
- **Evidências:** saída do teste com andar/posição por passo; roteiro curto no Motorola como aceitação complementar (§5.5), registrado à parte.
- **Recuperação/limpeza:** descartar o save de teste.

#### Roteiro 6
 — Falha de gravação e recuperação

- **Identificação:** NC-03 roteiro 6 de 9.
- **Objetivo:** provar que falha de gravação numa alternância que resolveria um circuito não muda espelho nem flag, e que o retry idêntico aplica uma única vez.
- **Ambiente/versão:** Etapas 4 e 7. **Bloqueio parcial:** o mecanismo de injeção de falha para o formato novo não está comprovado neste documento (ver T-40); este roteiro só é executável depois que o mecanismo for definido e aprovado. Nenhuma simulação improvisada substitui essa definição.
- **Arquivos/fixtures:** save de teste com Arquivo a uma alternância da solução; `tests/selos-persistencia.mjs` a criar/planejado.
- **Estado inicial concreto:** espelho (18,10)=`/`, flag arquivo=`false`, jogador em (17,10), demais flags `false`.
- **Preparação:** registrar bytes do save e estado completo antes da tentativa; definir e registrar o mecanismo de injeção aprovado (pré-requisito).
- **Passos numerados:** 1) armar a falha de gravação pelo mecanismo aprovado; 2) alternar o espelho (18,10) `/`→`\`; 3) ler tela, memória e save; 4) desarmar a falha e repetir a mesma alternância (retry idêntico); 5) recarregar e reler flags/orientações.
- **Dados/valores:** após o passo 3, espelho continua `/` e flag `false` em memória e no save; após o passo 4, espelho `\`, flag `true`, uma única ativação; contador 1/4 após recarga.
- **Resultado esperado por passo:** falha não deixa escrita parcial aceita nem símbolo ativo sem escrita confirmada; retry aplica exatamente uma vez, sem re-sortear encontro nem duplicar efeito.
- **Verificações:** comparação de bytes do save antes/depois da falha; contagem de ativações igual a 1 ao final.
- **Aprova:** somente após o mecanismo de injeção estar definido e os passos se comportarem como esperado; antes disso, estado do roteiro é bloqueado.
- **Reprova:** espelho ou flag mudando sem escrita confirmada, escrita parcial aceita ou ativação duplicada no retry.
- **Evidências:** registro do mecanismo aprovado + saída do teste com bytes e flags por passo.
- **Recuperação/limpeza:** desarmar a injeção, descartar o save de teste.

#### Roteiro 7
 — Corrupção parcial e total com recuperação pelo backup

- **Identificação:** NC-03 roteiro 7 de 9.
- **Objetivo:** exercitar, em sequência de uso real, a corrupção de um campo e depois a do save inteiro, confirmando preservação do restante e do backup (detalhe campo a campo em T-41).
- **Ambiente/versão:** Etapa 7; backup presente.
- **Arquivos/fixtures:** save válido com Arquivo e Relíquia ativos, posição (42,50), contador 37, um baú aberto; backup íntegro correspondente.
- **Estado inicial concreto:** flags arquivo=`true`, reliquia=`true`, guardiao=`false`, vigia=`false`; contador derivado 2/4.
- **Preparação:** guardar cópias dos bytes do save e do backup.
- **Passos numerados:** 1) corromper só o bitset (base64 truncado à metade) e reabrir; 2) conferir descoberta, posição, flags, baú e contador; 3) jogar um passo e conferir a nova gravação; 4) restaurar a cópia válida, corromper o JSON inteiro (truncar no meio) e tentar abrir; 5) conferir backup e bytes originais; 6) restaurar a partir do backup pelo caminho que vier a ser aprovado e reabrir.
- **Dados/valores:** após o passo 2: descoberta vazia só deste andar, posição (42,50), flags 2/4, baú aberto, contador 37; após o passo 4: abertura abortada sem zerar; passo 6 depende de caminho de restauração aprovado — se não houver caminho definido, registrar como pendência em vez de improvisar.
- **Resultado esperado por passo:** corrupção parcial isolada no campo; passo seguinte grava normalmente sobre o estado recuperado; corrupção total não apaga original nem backup.
- **Verificações:** leitura campo a campo após cada reabertura; bytes do backup inalterados até o passo 6.
- **Aprova:** isolamento da corrupção parcial e preservação total no caso extremo; restauração só aprova com caminho aprovado.
- **Reprova:** qualquer campo além do corrompido zerado, ou backup tocado pela abertura que falhou.
- **Evidências:** saída do teste com estado por passo e comparações de bytes.
- **Recuperação/limpeza:** descartar cópias corrompidas; fixture válida recriada.

#### Roteiro 8
 — Duas abas concorrentes intercaladas

- **Identificação:** NC-03 roteiro 8 de 9.
- **Objetivo:** intercalar ações de duas instâncias sobre o mesmo save e provar ausência de sobrescrita silenciosa e de duplicação (cronologia detalhada em T-42).
- **Ambiente/versão:** Etapas 4, 5 e 7; harness de duas instâncias no modelo de `integration-tabs.mjs`; mecanismo `transact`/WebLocks existente (§1.9). Precedência entre intenções conflitantes: pendente de aprovação, não presumida neste roteiro.
- **Arquivos/fixtures:** storage compartilhado do harness; estado inicial comum: Arquivo a uma alternância da solução, 4 flags `false`, um baú fechado no caminho de B.
- **Estado inicial concreto:** abas A e B lendo o mesmo estado; espelho (18,10)=`/`.
- **Preparação:** conferir igualdade do estado lido por A e B antes de agir.
- **Passos numerados:** 1) A resolve o Arquivo alternando (18,10) `/`→`\`; 2) B, ainda com a visão antiga, tenta alternar o mesmo espelho; 3) B dá um passo e abre o baú; 4) A tenta a saída (42,45); 5) fechar e reabrir B e reler tudo; 6) fechar e reabrir A e reler tudo.
- **Dados/valores:** ativação do Arquivo uma única vez; claim do baú uma única vez; saída recusada com 1/4 no passo 4; estado final idêntico lido por A e B.
- **Resultado esperado por passo:** intenção de B no passo 2 revalidada dentro do lock sobre o estado vigente, sem apagar a ativação de A (resultado exato da intenção depende da política de precedência pendente); nenhum passo duplica recompensa ou ativação.
- **Verificações:** estado do save após cada passo; contagens de ativação e de claim iguais a 1; igualdade final entre abas.
- **Aprova:** na parte definida, sem sobrescrita nem duplicação; precedência de intenções permanece bloqueada até decisão, impedindo aprovação integral do roteiro.
- **Reprova:** ativação de A perdida, baú recompensado duas vezes ou estados finais divergentes.
- **Evidências:** saída do harness com o estado por passo nas duas instâncias.
- **Recuperação/limpeza:** descartar o storage do harness.

#### Roteiro 9 — Compatibilidade, preservação e validação final

- **Identificação:** NC-03 roteiro 9 de 9.
- **Objetivo:** fechar a matriz de compatibilidade: save antigo, save novo, versão artificial 999, flag desligada e regressão dos andares 1 e 3, com validação final campo a campo.
- **Ambiente/versão:** Etapa 7 concluída; suíte existente completa disponível.
- **Arquivos/fixtures:** fixtures dos roteiros 1 e 5; cópia com versão 999 (T-43); os 23 testes atuais (§1.11).
- **Estado inicial concreto:** save novo com 4/4 persistidos; save antigo com expedição no andar 21×15; cópia 999 byte a byte registrada.
- **Preparação:** registrar bytes e campos de cada fixture antes de abrir qualquer uma.
- **Passos numerados:** 1) abrir a cópia 999 e conferir recusa e bytes; 2) abrir o save antigo e jogar a expedição antiga; 3) abrir o save novo com flag ligada, conferir os campos da tabela §5.7.1 um a um; 4) abrir o mesmo save novo com flag desligada e conferir restauração; 5) rodar a suíte existente completa; 6) medir tamanho do save com descoberta cheia e registrar o número (meta 2–3 KB é meta, não resultado — T-32).
- **Dados/valores:** 999 recusado sem reescrita; campos do save novo iguais aos registrados; suíte existente verde; tamanho medido registrado em bytes.
- **Resultado esperado por passo:** nenhuma fixture alterada pela abertura, exceto gravações normais de jogo nos saves válidos; andares 1 e 3 sem regressão (layouts, chefe, trono, baús selados).
- **Verificações:** comparações de bytes/campos por fixture; saída completa da suíte; número de tamanho do save no relatório.
- **Aprova:** compatibilidade integral e regressão verde; tamanho registrado, qualquer que seja, sem maquiar a meta.
- **Reprova:** cópia 999 reescrita, save válido que não abre, regressão em andar 1/3 ou tamanho não medido.
- **Evidências:** saída do teste de compatibilidade + saída da suíte + medição, no relatório da Etapa 7.
- **Recuperação/limpeza:** descartar cópias de trabalho; fixtures originais preservadas.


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
| D13 | Identificador de layout, versão de layout e hash/seed da planta: valores, formato e algoritmo (P-PERS-01/02/03, §5.7.1; alternativas em T-38) | Fechamento das Etapas 1 e 7; T-38 e parte de T-43 | Decidir antes da Etapa 7; sem decisão, T-38 fica bloqueado e nenhum valor de exemplo vale como aprovado |
| D14 | Precedência entre intenções concorrentes de duas abas sobre o mesmo espelho/símbolo (T-42, roteiro 8) | Aprovação integral de T-42/roteiro 8 | Definir a política sobre o mecanismo `transact`/WebLocks existente; até lá, só se exige ausência de sobrescrita e duplicação |
| D15 | Mecanismo de injeção de falha de gravação para o formato novo (T-40, roteiro 6) | Parte de falha de T-40/roteiro 6 | Definir e aprovar o mecanismo no harness antes de executar; não simular por improviso |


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

*Registro histórico. Onde este resumo divergir do corpo principal — em especial identificador/versão/hash de layout, hoje pendências bloqueantes P-PERS-01/02/03 (§5.7.1) — vale o corpo principal (§5.7.1, §7.1, §7.2).*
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

*Registro histórico preservado. Atualizações posteriores valem no corpo principal: prancha T-45 aprovada visualmente (registro ao fim), T-36 a T-44 detalhados em §7.1 e procedimentos substituídos por §7.2.*
T-36 dez portas/coordenadas; T-37 conectividade 8 setores sem aberturas extras;
T-38 regeneração hash idêntico; T-39 restauração estados dinâmicos; T-40 backup
leitura posterior; T-41 falha gravação; T-42 conflito duas abas; T-43 versão
desconhecida; T-44 normalização v2 sem deformação/corte; T-45 validação visual
portas laterais/arcos (prancha pendente = pendência visual registrada).
Assets: 87 arquivos físicos, 84 lógicos 2º andar (81+3 v2), 3 dourados 3º andar.
Canal luminoso A-03/A-04/A-16/A-17/A-18 ≠ canal água D-01..D-07. Minimapa e
indicador de espelho desenhados em código. Identidade por composição/nome.
Os procedimentos de persistência deste histórico foram substituídos pelos nove roteiros completos e distintos de §7.2 (NC-03), sem manter a lista resumida antiga.
Critério geral T-01 a T-45: aprovado/reprovado/não executado/bloqueado; T-45: pendência visual RESOLVIDA/aprovada 93cd6c2; dimensões/colisões/integração NÃO APROVADAS; fase não concluída com obrigatório pendente.

## Registro aprovação visual T-45
Prancha visual T-45 aprovada, commit 93cd6c208255b83b487239f7f9dfd8b8b51fdbc0,
arquivo auditoria-selos-assets/pranchas/media-generation-use-the-first-image-as-exact-a-0-bfaf00d5-418a-4cd3-8322-96bcaed26c91.webp.
Demonstra portas abertas/fechadas, arcos abertos/bloqueados, corredores,
profundidade e encaixes; direção compatível com perspectiva/identidade Selos.
Pendência visual resolvida. Não aprova integração/colisões/dimensões, não aprova
T-01 a T-45, não autoriza Etapa 1/integrar/merge/publicar. NC-01/02/03 seguem próprias.

Status T-45: Visual APROVADO 93cd6c208255b83b487239f7f9dfd8b8b51fdbc0; dimensões/colisões pendentes; integração não autorizada; T-45 integral NÃO; Etapa 7 NÃO autorizada.

Status NC-01/NC-02/NC-03: **abertas** até auditoria independente desta revisão (D.4.5 corrigida no corpo principal: §5.7.1, §7.1 e §7.2). Nenhuma aprovação é declarada aqui, e a Etapa 1 continua dependendo de aprovação expressa do proprietário.



### Detalhamento estrutural T-38 a T-44
T-38 D13 alternativas A/B/C vantagens riscos recomendação A pergunta proprietário.
T-40 D15 três falhas backup/leitura/novo formato fixtures injeção estados critérios limitação harness.
T-41 corrupção parcial/estrutural/principal/backup/ambos/sem backup, automática não comprovada bloqueado.
T-42 cronologia A/B revisão intenção obsoleta otimista recomendação D14 pendente.
T-43 999 negativo separado compatibilidade real.
T-44 medidas/cálculos/escala/margens/pedestais/futuro.
### Roteiros 6 7 8 estruturados
6 três falhas; 7 cenários corrupção bloqueio; 8 cronologia duas abas bloqueio D14. Cada um objetivo ambiente fixtures estado passos valores esperado verificações critérios evidências recuperação.
### D13 D14 D15
Problema alternativas vantagens riscos recomendação consequências pergunta objetiva, nenhuma aprovada.

#### T-40A/B/C
A gravar backup, B ler/validar, C novo formato; fixture válida, interceptação, momento, estado, preservação, retry, critérios, bloqueio harness.
#### T-41 cinco casos
Campo, estrutural, principal inválido backup íntegro, ambos inválidos, sem backup; suportada/manual/não implementada.
#### T-42 cronologia
r, A/B leem r, A r+1, B obsoleta rejeita relê informa não reaplica; espelho/flag/saída/baú sem perda/duplicação.
#### D13 D14 D15 completos
D13 A/B/C, D14 bloqueio/otimista/last-write, D15 mecanismos harness; problema alternativas vantagens riscos recomendação consequências pergunta bloqueios.

## D.4.5.6
Aprovação documental ≠ decisões D13-15 ≠ Etapa1 ≠ etapas ≠ merge/publicação.
| ID | Decisão pendente | Alternativas e análise técnica | Recomendação e pergunta ao proprietário |
| D13 | identificação planta | A id templo-esquecido-selos-v1 versão1 estrutural sem seed/hash; B hash canônico; C seed PRNG | Recomenda A. O proprietário aprova D13-A? |
| D14 | concorrência abas | A revisão otimista atômica; B last-write; C bloqueio segunda aba | Recomenda A fluxo revisão10→11 rejeita obsoleta. O proprietário aprova D14-A? |
| D15 | failpoints | A adaptador failpoints; B monkey-patch; C edição bytes | Recomenda A write/read/validate/backup/novo. O proprietário aprova D15-A? |
T-40A backup falha, T-40B readback/validação, T-40C novo formato; harness contrato failpoint único desarmável, bloqueado sem harness.
T-41 cinco casos principal/backup válido/inválido/ausente, nunca sobrescrever antes validar.
T-42 cenários espelho/símbolo/saída/baú, storage só notifica, Web Locks/IndexedDB atomicidade a verificar arquitetura real.
T-44 b13 834x135→1664x256 c17 650x284→384x128 c18 652x284→384x128 contain âncora inferior, matemática vs visual prancha pendente.
