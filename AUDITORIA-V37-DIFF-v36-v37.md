# Umbra Pals — Diff completo v37 local × v36 remoto

Para auditoria independente. Nada foi commitado nem publicado nesta rodada.

- Base remota: `lrfsantos/tamadatchitst`, branch `main`, commit `d576a2664a7f5f31cc51b004dde32452293d039d` (v36).
- Alvo: arquivos locais em `~/workspace/monster-game-test/` (v37, não commitada).
- Repositório principal `lrfsantos/tamadatchi`: não acessado nem alterado.
- Estatística: 9 arquivos, 281 inserções, 46 deleções.
- Arquivo patch avulso: `umbra-pals-v37-vs-v36.patch` (578 linhas, SHA-256 `6e7a622afbc600b7da609e18955e70fa0bbd4c0ba638635c9faf8049f96e180e`).
- Verificação: o patch foi aplicado com `git apply --check` e `git apply` sobre uma cópia limpa do commit v36 e reproduziu byte a byte os 9 arquivos locais.

## Arquivos incluídos

| Arquivo | Mudança |
|---|---|
| `js/app.js` | Correção de sincronização visual: `presentBattleUi()` idempotente por encounterId, ramo "já em batalha" reexibe o modal, `rebuildAdopted()` não esconde modal com batalha/pendente, `recoverPendingEncounter()` converge para `battleRun` confirmado |
| `tests/integration-tabs.mjs` | Novos cenários F1–F7, lock assíncrono, asserções de DOM nas duas instâncias |
| `tests/test-baseline.mjs` | Ajustes de versão v37 |
| `index.html`, `js/art.js`, `js/dungeon.js`, `sw.js` | Bump de versão/cache v36 → v37 |
| `RELATORIO.md`, `RELATORIO-AUDITORA-2026-12-29.md` | Registro da rodada v37 |

## Divergência local excluída de propósito

`ROADMAP.md` local está mais antigo que o remoto v36 (o remoto recebeu atualizações do dono que a cópia local não tem). Ele **não** entra neste patch, para não reverter o roadmap publicado. Nenhum outro arquivo rastreado difere entre a cópia local e a v36.

## Como auditar

```sh
git clone https://github.com/lrfsantos/tamadatchitst.git
cd tamadatchitst
git checkout d576a2664a7f5f31cc51b004dde32452293d039d
git apply umbra-pals-v37-vs-v36.patch
```

## Diff completo

```diff
diff --git a/RELATORIO-AUDITORA-2026-12-29.md b/RELATORIO-AUDITORA-2026-12-29.md
index 96f0ac3..00d2b9b 100644
--- a/RELATORIO-AUDITORA-2026-12-29.md
+++ b/RELATORIO-AUDITORA-2026-12-29.md
@@ -208,3 +208,17 @@ invisível (especificação truncada na 9.6), auditoria Fase 1A/E2 e
 Fase 0 formal, promoção ao principal só com autorização explícita,
 16 poses faltantes, arte por estágio, entidade da lanterna,
 imperfeições de simetria já listadas.
+
+## Atualização v37 — sincronização visual de batalha entre abas
+
+Reproduzido e corrigido o defeito em que uma aba reconhecia o
+encontro/batalha persistida mas permanecia visualmente na exploração.
+Causa: adoção dentro da transação `start-battle` rodava
+`rebuildAdopted()` depois dos efeitos de UI, escondendo o modal; o
+`startBattle` seguinte caía em "já em batalha" sem reexibir.
+Correção: apresentação idempotente por encounterId
+(`presentBattleUi`), sem repetir transição/sorteio/gravação e sem
+alterar regra/save. Evidência: novos cenários F1–F7 em
+`tests/integration-tabs.mjs` (lock assíncrono, DOM nas duas
+instâncias), F1 falhando antes e suíte completa verde depois,
+`integration-tabs` 10/10 repetições. Aparelho real ainda pendente.
diff --git a/RELATORIO.md b/RELATORIO.md
index c56416a..863e1dc 100644
--- a/RELATORIO.md
+++ b/RELATORIO.md
@@ -813,3 +813,37 @@ auditoria independente; nada promovido ao principal.
 - So apresentacao; nenhuma regra, save ou economia alterado. As 16
   poses faltantes continuam faltando e entram sozinhas quando a
   arte chegar, sem mudar este codigo.
+
+## 27. v37 — sincronização visual de batalha entre abas
+
+Causa raiz reproduzida com Web Lock assíncrono (como no navegador):
+quando a transação `start-battle` adotava um estado mais novo de outra
+aba, `executeTx` rodava os efeitos de UI enfileirados (modal visível) e
+em seguida `rebuildAdopted()` escondia o modal e enfileirava outro
+`startBattle`; esse segundo caía no ramo "já em batalha" e não
+reexibia o modal. Resultado: batalha persistida e reconhecida, mas a
+aba parada visualmente na exploração. Os testes anteriores não viam
+porque o harness concedia o lock sincronamente, semeava a batalha já
+pronta e não inicializava `#battle-modal`/`#encounter-transition`
+como ocultos nem assertava o DOM.
+
+Correção mínima, só apresentação: `presentBattleUi()` idempotente por
+encounterId (reexibe modal/título/botões sem repetir transição,
+sorteio ou gravação), ramo "já em batalha" garante o modal,
+`rebuildAdopted()` não esconde o modal quando há batalha/pendente para
+apresentar e `recoverPendingEncounter()` converge para o `battleRun`
+já confirmado em vez de declarar falha de gravação. Nenhuma regra,
+fórmula, save ou economia alterado.
+
+Testes: `integration-tabs` ganhou F1–F7 com lock assíncrono, modal e
+transição nascendo ocultos e asserções de DOM nas duas instâncias
+(encontro por movimento A e B, recuperação dupla, aba atrasada,
+segundo plano/retorno, reload, resolução dupla exactly-once com
+modal fechado nas duas). Antes da correção, F1 falhava com modal
+oculto na aba que criou o encontro; depois, 10/10 repetições de
+`integration-tabs` verdes e suíte completa verde (smoke, fase0,
+integration-battle A–E, test-baseline A–N, integration-tabs E1–E8 +
+F1–F7, fase1a, fase1a-persistencia, fase1a-e2 1–10). A instabilidade
+intermitente anterior (E5/E2) não se repetiu nessas 10 execuções, mas
+continua não declarada resolvida sem evidência em navegador real.
+Não testado em aparelho real nesta rodada.
diff --git a/index.html b/index.html
index f86458e..d4e7e29 100644
--- a/index.html
+++ b/index.html
@@ -9,7 +9,7 @@
 <link rel="manifest" href="manifest.webmanifest">
 <link rel="icon" href="icon.svg" type="image/svg+xml">
 <link rel="apple-touch-icon" href="data:image/png;base64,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">
-<link rel="stylesheet" href="style.css?v=36">
+<link rel="stylesheet" href="style.css?v=37">
 </head>
 <body>
 <div class="phone">
@@ -271,6 +271,6 @@
 
 <div id="toast" class="toast hidden" role="status" aria-live="polite"></div>
 
-<script type="module" src="js/app.js?v=36"></script>
+<script type="module" src="js/app.js?v=37"></script>
 </body>
 </html>
diff --git a/js/app.js b/js/app.js
index 3a1074b..fe16364 100644
--- a/js/app.js
+++ b/js/app.js
@@ -1,7 +1,7 @@
 // Umbra Pals — lógica principal (pet virtual + masmorra + batalha + lojinha).
-import { LINES, ENEMIES, ITEMS, PREMIUM, EVOLVE_LEVELS, SAVE_KEY } from "./data.js?v=36";
-import { drawMonster, drawHomeScene, drawPoop, drawSprite, drawArena, bgScale, OW_BY_KIND, OW_BY_ENEMY, BT_BY_ENEMY, FLOAT_KINDS, FLOAT_ENEMIES, iconUri, CHAR_BY_KIND, CHAR_BY_ENEMY, DRIVE_CHARS, poseKey, angleKey } from "./art.js?v=36";
-import { generateDungeon, isWalkable, drawDungeon } from "./dungeon.js?v=36";
+import { LINES, ENEMIES, ITEMS, PREMIUM, EVOLVE_LEVELS, SAVE_KEY } from "./data.js?v=37";
+import { drawMonster, drawHomeScene, drawPoop, drawSprite, drawArena, bgScale, OW_BY_KIND, OW_BY_ENEMY, BT_BY_ENEMY, FLOAT_KINDS, FLOAT_ENEMIES, iconUri, CHAR_BY_KIND, CHAR_BY_ENEMY, DRIVE_CHARS, poseKey, angleKey } from "./art.js?v=37";
+import { generateDungeon, isWalkable, drawDungeon } from "./dungeon.js?v=37";
 import {
   createTrainSession, resolveTrain, applyTrainResult,
   chestCoins, claimPortal, serializeDungeonRun, restoreDungeonRun, canEnterFreshFloor,
@@ -10,7 +10,7 @@ import {
   setBattlePhase, applyPlayerAttack, applyEnemyTurn,
   normalizeEncounter, regionTypeAt, stepEncounter, pickEncounterEnemy,
   claimEncounterResolution, verifyPersistedEncounter, verifyPersistedResolution,
-} from "./rules.js?v=36";
+} from "./rules.js?v=37";
 
 const $ = s => document.querySelector(s);
 const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
@@ -182,13 +182,15 @@ function setDeletedState(tombstone, raw) {
 }
 function rebuildAdopted() {
   hideEncounterTransition(); hideEvolution();
-  $("#battle-modal").classList.add("hidden");
-  if (!S) { showStarter(); return; }
+  if (!S) { $("#battle-modal").classList.add("hidden"); showStarter(); return; }
   showGame(false);
   renderLogs();
   const savedBattle = dungeon ? restoreBattle(S.battleRun, dungeon) : null;
   if (savedBattle) { switchTab("dungeon"); startBattle(savedBattle.foe, savedBattle); }
-  else if (!recoverPendingEncounter()) render();
+  else if (!recoverPendingEncounter()) {
+    $("#battle-modal").classList.add("hidden");
+    render();
+  }
 }
 function adoptStored(stored, raw) {
   adopting = true;
@@ -863,7 +865,7 @@ function playDungeonTransitionNow() {
   setTimeout(() => wrap.classList.remove("entering"), 700);
 }
 
-/* Transição de encontro + animação de evolução (v36): só apresentação.
+/* Transição de encontro + animação de evolução (v37): só apresentação.
    A batalha/evolução já foram confirmadas na transação antes de a
    animação aparecer; nada aqui grava, sorteia ou muda regra/save. */
 let encounterFxActive = false, encounterFxTimer = null;
@@ -1260,10 +1262,27 @@ function startPendingBattle(pending) {
 // Reload/adoção com pendente e sem battleRun: retoma o mesmo encontro,
 // somente se confirmado no armazenamento.
 function recoverPendingEncounter() {
-  if (!S || !dungeon || inBattle) return false;
+  if (!S || !dungeon) return false;
+  if (inBattle && battle) { presentBattleUi(false); return true; }
+  // Batalha já confirmada (outra aba abriu primeiro): converge para ela,
+  // sem exigir pendente sem battleRun nem sortear outro inimigo.
+  const savedBattle = restoreBattle(S.battleRun, dungeon);
+  if (savedBattle) {
+    switchTab("dungeon");
+    startBattle(savedBattle.foe, savedBattle);
+    return true;
+  }
   const pending = S.encounter?.pending;
-  if (!pending || S.battleRun) return false;
-  if (!verifyPersistedEncounter(readStored().parsed, pending)) {
+  if (!pending) return false;
+  const stored = readStored().parsed;
+  if (stored?.battleRun?.encounterId === pending.id &&
+      stored.encounter?.pending?.id === pending.id) {
+    // Estado local atrasado em relação ao armazenamento: adota o vencedor
+    // (rebuild apresenta a batalha) em vez de declarar falha de gravação.
+    syncFromStorage();
+    return !!(inBattle || S?.battleRun || S?.encounter?.pending);
+  }
+  if (!verifyPersistedEncounter(stored, pending)) {
     persistBlocked = { kind: "encounter", id: pending.id, pending: clone(pending),
       dx: 0, dy: 0, region: pending.region };
     toast("Não foi possível salvar o encontro. Toque numa seta para tentar de novo.");
@@ -1274,6 +1293,20 @@ function recoverPendingEncounter() {
 }
 
 /* ---------- batalha ---------- */
+/* Apresentação idempotente por encounterId: chamar de novo para a mesma
+   batalha só garante modal/título/botões visíveis, sem repetir transição,
+   sorteio ou gravação. É o que faz cada aba convergir para a batalha
+   persistida mesmo quando uma adoção escondeu o modal no meio do caminho. */
+function presentBattleUi(encounterTransition) {
+  uiEffect(() => {
+    if (!battle) return;
+    $("#battle-title").textContent = `Um ${battle.name} selvagem bloqueia o caminho!`;
+    $("#battle-modal").classList.remove("hidden");
+    renderLogNow("battle");
+    if (encounterTransition) showEncounterTransition(battle.name, battle.enemyId);
+    else renderBattleNow();
+  });
+}
 function startBattle(foe, saved = null, opts = {}) {
   let prepared = null;
   return transact("start-battle", () => {
@@ -1285,8 +1318,10 @@ function startBattle(foe, saved = null, opts = {}) {
       return { started: false, resolved: true };
     if (encounterId && S.encounter?.pending && S.encounter.pending.id !== encounterId)
       return { started: false, recover: true };
-    if (inBattle && battle && battle.encounterId === encounterId)
+    if (inBattle && battle && battle.encounterId === encounterId) {
+      presentBattleUi(false); // já em batalha: só garante o modal visível
       return { started: true, already: true };
+    }
     inBattle = true;
     if (saved) {
       battle = saved; // retomada: mesmo inimigo, mesmos HPs
@@ -1311,14 +1346,9 @@ function startBattle(foe, saved = null, opts = {}) {
       blog(`⚔️ A batalha continua: ${S.name} contra ${battle.name} do andar ${dungeon.floor}.`);
     }
     prepared = battle;
-    uiEffect(() => {
-      $("#battle-title").textContent = `Um ${battle.name} selvagem bloqueia o caminho!`;
-      $("#battle-modal").classList.remove("hidden");
-      renderLogNow("battle");
-      // Encontro novo: a transição cobre a tela e a batalha abre embaixo
-      // dela (persistência/turnos intactos). Retomada não repete a cena.
-      if (opts.encounterTransition) showEncounterTransition(battle.name, battle.enemyId);
-    });
+    // Encontro novo: a transição cobre a tela e a batalha abre embaixo
+    // dela (persistência/turnos intactos). Retomada não repete a cena.
+    presentBattleUi(!!opts.encounterTransition);
     renderBattle();
     return { started: true, saved: !!saved };
   }, { after: result => {
@@ -1978,7 +2008,7 @@ if (S) {
 requestAnimationFrame(frame);
 
 if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
-  navigator.serviceWorker.register("sw.js?v=36", { updateViaCache: "none" }).then(r => r.update()).catch(() => {});
+  navigator.serviceWorker.register("sw.js?v=37", { updateViaCache: "none" }).then(r => r.update()).catch(() => {});
 }
 
 /* pagehide/visibilitychange NÃO escrevem: nenhuma mutação é reconhecida
diff --git a/js/art.js b/js/art.js
index 5f633b9..8b32593 100644
--- a/js/art.js
+++ b/js/art.js
@@ -1,5 +1,5 @@
-import { SPRITES as BASE_SPRITES } from "./sprites.js?v=36";
-import { DRIVE_SPRITES } from "./sprites-drive.js?v=36";
+import { SPRITES as BASE_SPRITES } from "./sprites.js?v=37";
+import { DRIVE_SPRITES } from "./sprites-drive.js?v=37";
 const SPRITES = { ...BASE_SPRITES, ...DRIVE_SPRITES };
 // Arte procedural em canvas — sprites desenhados por código, designs originais.
 // drawMonster(ctx, x, y, size, {kind, colors, stage, t, mood})
diff --git a/js/dungeon.js b/js/dungeon.js
index 4ad64ef..67e1dbf 100644
--- a/js/dungeon.js
+++ b/js/dungeon.js
@@ -1,5 +1,5 @@
 // Masmorra procedural + renderização 2.5D (paredes com altura, sombras, profundidade).
-import { drawMonster, drawSprite, drawTexture, floorPattern, tileImg, OW_BY_KIND, FLOAT_KINDS, CHAR_BY_KIND, angleKey } from "./art.js?v=36";
+import { drawMonster, drawSprite, drawTexture, floorPattern, tileImg, OW_BY_KIND, FLOAT_KINDS, CHAR_BY_KIND, angleKey } from "./art.js?v=37";
 
 export const TILE = { WALL: 1, FLOOR: 0 };
 
diff --git a/sw.js b/sw.js
index 42ea276..34fd576 100644
--- a/sw.js
+++ b/sw.js
@@ -2,12 +2,12 @@
 // para código (nunca servir app.js velho com correção nova no servidor);
 // cache só como reserva offline.
 const CACHE_PREFIX = "umbra-pals-test-";
-const CACHE = "umbra-pals-test-v36";
+const CACHE = "umbra-pals-test-v37";
 const ASSETS = [
-  ".", "index.html", "style.css?v=36", "manifest.webmanifest",
+  ".", "index.html", "style.css?v=37", "manifest.webmanifest",
   "icon.svg",
-  "js/app.js?v=36", "js/data.js?v=36", "js/art.js?v=36", "js/sprites.js?v=36", "js/sprites-drive.js?v=36",
-  "js/dungeon.js?v=36", "js/rules.js?v=36",
+  "js/app.js?v=37", "js/data.js?v=37", "js/art.js?v=37", "js/sprites.js?v=37", "js/sprites-drive.js?v=37",
+  "js/dungeon.js?v=37", "js/rules.js?v=37",
 ];
 self.addEventListener("install", e => {
   e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
diff --git a/tests/integration-tabs.mjs b/tests/integration-tabs.mjs
index 05b57bc..0dc875c 100644
--- a/tests/integration-tabs.mjs
+++ b/tests/integration-tabs.mjs
@@ -41,8 +41,12 @@ const EVENT_LIMIT = 60; // teto anti-loop: passar disso = recursão adoção↔s
 let store, queue, instances, log;
 // Web Locks compartilhado entre instâncias: exclusão mútua real com fila;
 // callback síncrono quando livre (determinístico), enfileira quando ocupado.
-const lockManager = { held: false, waiters: [],
+const lockManager = { held: false, waiters: [], async: false,
   request(name, cb) {
+    if (this.async) {
+      // Web Lock real: concessão assíncrona, fila FIFO entre abas.
+      return new Promise(res => { this.waiters.push({ cb, res }); this.grant(); });
+    }
     if (this.held) return new Promise(res => this.waiters.push({ cb, res }));
     this.held = true;
     try { return Promise.resolve(cb()); }
@@ -51,6 +55,18 @@ const lockManager = { held: false, waiters: [],
       const next = this.waiters.shift();
       if (next) queueMicrotask(() => this.request(name, next.cb).then(next.res));
     }
+  },
+  grant() {
+    if (this.held || !this.waiters.length) return;
+    this.held = true;
+    const { cb, res } = this.waiters.shift();
+    setImmediate(() => {
+      let out;
+      try { out = cb(); } catch (e) { out = Promise.reject(e); }
+      Promise.resolve(out).then(res, res).finally(() => {
+        this.held = false; this.grant();
+      });
+    });
   } };
 
 function makeEl() {
@@ -75,8 +91,15 @@ function makeEl() {
 }
 
 function makeInstance(name) {
-  const inst = { name, timers: [], listeners: {}, els: new Map(), battleBtns: {},
+  const inst = { name, timers: [], listeners: {}, docListeners: {}, els: new Map(), battleBtns: {}, dirBtns: {},
     saves: 0, events: 0, adoptionsSeen: 0 };
+  // Estado inicial fiel ao index.html: modal e transição nascem ocultos.
+  for (const sel of ["#battle-modal", "#encounter-transition"]) {
+    const el = makeEl(); el.classList.add("hidden"); inst.els.set(sel, el);
+  }
+  for (const d of ["up", "down", "left", "right"]) {
+    const b = makeEl(); b.dataset.dir = d; inst.dirBtns[d] = b;
+  }
   for (const a of ["attack", "skill", "potion", "flee"]) {
     const b = makeEl(); b.dataset.battle = a; inst.battleBtns[a] = b;
   }
@@ -88,10 +111,11 @@ function makeInstance(name) {
     },
     querySelectorAll(sel) {
       if (sel === "[data-battle]") return Object.values(inst.battleBtns);
+      if (sel === "[data-dir]") return Object.values(inst.dirBtns);
       return [];
     },
     createElement() { return makeEl(); },
-    addEventListener() {},
+    addEventListener(ev, fn) { (inst.docListeners[ev] ||= []).push(fn); },
   };
   inst.window = {
     devicePixelRatio: 1,
@@ -185,7 +209,7 @@ function seed({ hp = 42, foeHp = 26, foeAtk = 6, coins = 100 } = {}) {
 const readSave = () => JSON.parse(store.get(SAVE_KEY));
 const snap = () => ({ A: instances.A.saves, B: instances.B.saves,
   evA: instances.A.events, evB: instances.B.events, rev: readSave()._rev });
-function seedEncounter({ hp = 42, foeHp = 26, foeAtk = 6, coins = 100 } = {}) {
+function seedEncounter({ hp = 42, foeHp = 26, foeAtk = 6, coins = 100, withBattleRun = true, pressure = 0, pending = undefined } = {}) {
   store = new Map(); queue = []; instances = {}; log = [];
   const dungeon = {
     floor: 1, W: 21, H: 15, grid: Array.from({ length: 15 }, () => Array(21).fill(0)),
@@ -196,7 +220,7 @@ function seedEncounter({ hp = 42, foeHp = 26, foeAtk = 6, coins = 100 } = {}) {
     colors: { body: "#1c1836", belly: "#2e2760", accent: "#8b6ff0", eye: "#ffd75e" },
     hp: foeHp, maxHp: 26, atk: foeAtk, def: 3, spd: 6, xp: 14, coins: 12,
     enemyId: "sombriza", phase: "player" };
-  const pending = { id: "enc-abas", enemyId: "sombriza", floor: 1, region: "normal",
+  if (pending === undefined) pending = { id: "enc-abas", enemyId: "sombriza", floor: 1, region: "normal",
     returnPos: { x: 6, y: 5 }, template };
   store.set(SAVE_KEY, JSON.stringify({
     v: 1, lineId: "brumim", name: "Brumim", stage: 0, level: 1, xp: 0, coins,
@@ -205,14 +229,15 @@ function seedEncounter({ hp = 42, foeHp = 26, foeAtk = 6, coins = 100 } = {}) {
     inv: { fruta: 3, pocao: 2 }, floor: 1, wins: 0, chestsOpened: 0,
     sleep: null, lastSeenAt: Date.now(),
     logs: { dungeon: [], battle: [] }, pet: { day: "", count: 0 },
-    encounter: { pressure: 0, protection: 0, pending, lastResolvedId: null },
+    encounter: { pressure, protection: 0, pending, lastResolvedId: null },
     dungeonRun: { dungeon, player: { x: 6, y: 5, px: 6, py: 5 } },
-    battleRun: { foeIndex: -1, ...template, encounterId: pending.id, returnPos: pending.returnPos },
+    battleRun: withBattleRun && pending ? { foeIndex: -1, ...template, encounterId: pending.id, returnPos: pending.returnPos } : null,
   }));
 }
 async function twoTabs(opts) {
   if (opts && opts.encounterSeed) seedEncounter(opts); else seed(opts);
   const A = await boot("A"); const B = await boot("B");
+  if (lockManager.async) { await settle(); flush(A); flush(B); await settle(); }
   pump(); // estabiliza a abertura das duas
   A.timers = []; B.timers = [];
   return { A, B };
@@ -352,5 +377,135 @@ const report = (id, extra) => console.log(
   report("E8 resolução duplicada derrota", "hp=11 coins=80 proteção=4");
 }
 
+// F — sincronização VISUAL da batalha entre abas (DOM + estado).
+const modalOf = inst => inst.document.querySelector("#battle-modal");
+const transitionOf = inst => inst.document.querySelector("#encounter-transition");
+const foeNameOf = inst => inst.document.querySelector("#battle-foe-name").textContent;
+async function settle(rounds = 8) {
+  for (let i = 0; i < rounds; i++) { pump(); await new Promise(r => setImmediate(r)); }
+  pump();
+}
+async function settleAll(A, B) {
+  for (let i = 0; i < 10; i++) { await settle(); flush(A); flush(B); }
+  await settle();
+}
+function assertBattleVisible(A, B, id, label) {
+  const s = readSave();
+  assert.equal(s.encounter.pending?.id, id, `${label}: pending id`);
+  assert.equal(s.battleRun?.encounterId, id, `${label}: battleRun id`);
+  for (const [name, inst] of [["A", A], ["B", B]]) {
+    assert.equal(modalOf(inst).classList.contains("hidden"), false,
+      `${label}: modal visível na aba ${name}`);
+    assert.equal(transitionOf(inst).classList.contains("hidden"), true,
+      `${label}: transição não bloqueia aba ${name}`);
+    assert.equal(foeNameOf(inst), s.battleRun.name, `${label}: mesmo inimigo aba ${name}`);
+    assert.equal(inst.battleBtns.attack.disabled, s.battleRun.phase !== "player",
+      `${label}: botões coerentes com fase aba ${name}`);
+  }
+  assert.equal(foeNameOf(A), foeNameOf(B), `${label}: inimigo igual nas duas`);
+}
+// F1/F2 — encontro criado por movimento numa aba abre nas duas (e invertido)
+for (const moverName of ["A", "B"]) {
+  lockManager.async = true;
+  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false,
+    pending: null, pressure: 100 });
+  assert.equal(modalOf(A).classList.contains("hidden"), true, "F: modal nasce oculto A");
+  assert.equal(modalOf(B).classList.contains("hidden"), true, "F: modal nasce oculto B");
+  const mover = moverName === "A" ? A : B;
+  const realRandom = Math.random;
+  Math.random = () => 0.01; // sorteio do encontro determinístico
+  activate(mover, () => mover.dirBtns.right.click());
+  await settle(3); Math.random = realRandom; // intenção assíncrona já sorteou
+  await settleAll(A, B); // transição termina
+  const id = readSave().encounter.pending?.id;
+  assert.ok(id, `F${moverName}: encontro criado`);
+  assertBattleVisible(A, B, id, `F movimento ${moverName}`);
+  // exploração bloqueada nas duas: seta não move nem grava revisão nova
+  const rev = readSave()._rev, pos = { ...readSave().dungeonRun.player };
+  activate(A, () => A.dirBtns.right.click());
+  activate(B, () => B.dirBtns.right.click());
+  await settle();
+  assert.equal(readSave()._rev, rev, "F: seta em batalha não grava");
+  assert.deepEqual([readSave().dungeonRun.player.x, readSave().dungeonRun.player.y],
+    [pos.x, pos.y], "F: seta em batalha não move");
+  assertBattleVisible(A, B, id, `F movimento ${moverName} pós-seta`);
+  report(`F encontro por movimento ${moverName}`, `id=${id} modal nas duas`);
+  lockManager.async = false;
+}
+// F3 — ambas recuperam o mesmo pendente (sem battleRun inicial)
+{
+  lockManager.async = true;
+  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false });
+  await settleAll(A, B);
+  assertBattleVisible(A, B, "enc-abas", "F3 recuperação dupla");
+  report("F3 recuperação dupla", "modal nas duas");
+  lockManager.async = false;
+}
+// F4 — evento chega com a outra aba ocupada: entrega só depois das gravações
+{
+  lockManager.async = true;
+  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false,
+    pending: null, pressure: 100 });
+  const realRandom = Math.random; Math.random = () => 0.01;
+  activate(A, () => A.dirBtns.right.click());
+  // não entrega nada a B até A confirmar pendente + battleRun
+  for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r));
+  Math.random = realRandom;
+  assert.ok(queue.length >= 1, "F4: eventos aguardando B ocupada/atrasada");
+  await settleAll(A, B);
+  assertBattleVisible(A, B, readSave().encounter.pending.id, "F4 aba atrasada");
+  report("F4 aba atrasada", "convergiu");
+  lockManager.async = false;
+}
+// F5 — segundo plano e retorno visível durante a batalha
+{
+  lockManager.async = true;
+  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false,
+    pending: null, pressure: 100 });
+  B.document.hidden = true;
+  const realRandom = Math.random; Math.random = () => 0.01;
+  activate(A, () => A.dirBtns.right.click());
+  await settle(3); Math.random = realRandom;
+  await settle();
+  B.document.hidden = false;
+  activate(B, () => { for (const fn of B.docListeners.visibilitychange || []) fn(); });
+  await settleAll(A, B);
+  assertBattleVisible(A, B, readSave().encounter.pending.id, "F5 retorno visível");
+  report("F5 segundo plano", "modal ao voltar");
+  lockManager.async = false;
+}
+// F6 — reload de uma aba durante a batalha
+{
+  lockManager.async = true;
+  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false });
+  await settleAll(A, B);
+  assertBattleVisible(A, B, "enc-abas", "F6 antes reload");
+  const B2 = await boot("B"); await settleAll(A, B2);
+  assertBattleVisible(A, B2, "enc-abas", "F6 reload");
+  report("F6 reload", "modal nas duas");
+  lockManager.async = false;
+}
+
+
+// F7 — ambas agem/resolvem o mesmo encontro: uma resolução, modal fecha nas duas
+{
+  lockManager.async = true;
+  const { A, B } = await twoTabs({ encounterSeed: true, foeHp: 1 });
+  await settleAll(A, B);
+  assertBattleVisible(A, B, "enc-abas", "F7 antes");
+  activate(A, () => A.battleBtns.attack.click());
+  activate(B, () => B.battleBtns.attack.click());
+  await settleAll(A, B);
+  const s = readSave();
+  assert.deepEqual([s.wins, s.coins, s.encounter.protection, s.encounter.pending,
+    s.encounter.lastResolvedId, s.battleRun], [1, 112, 4, null, "enc-abas", null],
+    "F7: resolução exatamente uma vez");
+  assert.equal(modalOf(A).classList.contains("hidden"), true, "F7: modal fechado A");
+  assert.equal(modalOf(B).classList.contains("hidden"), true, "F7: modal fechado B");
+  report("F7 resolução dupla", "wins=1 coins=112 modal fechado nas duas");
+  lockManager.async = false;
+}
+
+
 rmSync(tmp, { recursive: true, force: true });
-console.log("INTEGRATION-TABS OK cenários E1-E8");
+console.log("INTEGRATION-TABS OK cenários E1-E8 + F1-F7 sincronização visual");
diff --git a/tests/test-baseline.mjs b/tests/test-baseline.mjs
index 74594e1..22b0ad6 100644
--- a/tests/test-baseline.mjs
+++ b/tests/test-baseline.mjs
@@ -110,7 +110,7 @@ const reload = (battle, d) =>
 // não substitui testar dois SWs reais na mesma origem — ver RELATORIO)
 {
   const src = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
-  assert.match(src, /umbra-pals-test-v36/, "namespace de teste");
+  assert.match(src, /umbra-pals-test-v37/, "namespace de teste");
   assert.ok(!src.includes('"umbra-pals-v'), "sem nome de cache de produção");
   assert.match(src, /js\/sprites\.js/, "sprites.js no precache");
 
@@ -144,10 +144,10 @@ const reload = (battle, d) =>
     let p; handlers[ev]({ waitUntil: x => { p = x; } }); await p;
   };
   await run("install");
-  const testCache = stores.get("umbra-pals-test-v36");
+  const testCache = stores.get("umbra-pals-test-v37");
   assert.ok(testCache, "cache de teste criado na instalação");
-  for (const a of ["index.html", "js/app.js?v=36", "js/sprites.js?v=36", "js/rules.js?v=36",
-                   "js/art.js?v=36", "js/data.js?v=36", "js/dungeon.js?v=36", "style.css?v=36",
+  for (const a of ["index.html", "js/app.js?v=37", "js/sprites.js?v=37", "js/rules.js?v=37",
+                   "js/art.js?v=37", "js/data.js?v=37", "js/dungeon.js?v=37", "style.css?v=37",
                    "manifest.webmanifest", "icon.svg"])
     assert.ok(testCache.has(a), `precache inclui ${a} (arte embutida inclusa)`);
   await run("activate");
@@ -356,7 +356,7 @@ console.log("test-baseline OK — correções A, B e C");
   console.log("I E2 Web Locks + tombstone + degradado OK");
 }
 
-// J) Batalha 3/4 se encarando (v36): nunca perfil completo
+// J) Batalha 3/4 se encarando (v32): nunca perfil completo
 {
   const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
   assert.match(app, /angleKey\(char, "frente34"\)/, "idle de batalha em 3/4");
@@ -383,7 +383,7 @@ console.log("test-baseline OK — correções A, B e C");
   console.log("K segurar seta + bau item + dor fallback OK");
 }
 
-// L) v36: terceiro inicial e a bonequinha de capuz; boneca de pano e a Costurinha
+// L) v34: terceiro inicial e a bonequinha de capuz; boneca de pano e a Costurinha
 {
   const art = readFileSync(new URL("../js/art.js", import.meta.url), "utf8");
   assert.match(art, /CHAR_BY_KIND = \{[^}]*doll: "boneca_capuz"/, "inicial doll = bonequinha de capuz");
@@ -391,7 +391,7 @@ console.log("test-baseline OK — correções A, B e C");
   console.log("L mapeamento bonequinha x boneca de pano OK");
 }
 
-// M) v36: transicao de encontro + animacao de evolucao (so apresentacao)
+// M) v35: transicao de encontro + animacao de evolucao (so apresentacao)
 {
   const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
   const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
@@ -403,8 +403,10 @@ console.log("test-baseline OK — correções A, B e C");
   assert.match(html, /id="evolve-img"/, "sprite na evolucao");
   assert.match(app, /function showEncounterTransition\(name, enemyId\)/, "transicao implementada");
   assert.match(app, /\{ encounterTransition: true \}\)/, "encontro novo pede a transicao");
-  assert.match(app, /if \(opts\.encounterTransition\) showEncounterTransition\(battle\.name, battle\.enemyId\)/,
+  assert.match(app, /presentBattleUi\(!!opts\.encounterTransition\)/,
     "transicao so no encontro novo, nao na retomada");
+  assert.match(app, /presentBattleUi\(false\); \/\/ já em batalha/,
+    "apresentacao idempotente reexibe o modal sem repetir transicao");
   assert.match(app, /battle\.busy \|\| encounterFxActive/, "botoes travados durante a transicao");
   assert.match(app, /function showEvolution\(evo\)/, "animacao de evolucao implementada");
   assert.match(app, /uiEffect\(\(\) => showEvolution\(evo\)\)/, "evolucao anima so depois do commit");
```

Fim do diff. Estado: v37 local, não commitada, não publicada; teste remoto segue na v36; aguardando auditoria antes de qualquer publicação.
