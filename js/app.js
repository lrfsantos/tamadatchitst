// Umbra Pals — lógica principal (pet virtual + masmorra + batalha + lojinha).
import { LINES, ENEMIES, ITEMS, PREMIUM, EVOLVE_LEVELS, SAVE_KEY } from "./data.js?v=491";
import { drawMonster, drawHomeScene, drawPoop, drawSprite, drawArena, bgScale, OW_BY_KIND, OW_BY_ENEMY, BT_BY_ENEMY, FLOAT_KINDS, FLOAT_ENEMIES, iconUri, CHAR_BY_KIND, CHAR_BY_ENEMY, DRIVE_CHARS, poseKey, angleKey } from "./art.js?v=491";
import { generateDungeon, isWalkable, drawDungeon, resetDungeonCamera, dungeonTileAt } from "./dungeon.js?v=491";
import { chestName, claimChest } from "./baus.js?v=491";
import { createExpedition, ensureFloor, saveFloorState, discover, guardianTemplate, claimCompletion, DUNGEON_CONFIG } from "./expedition.js?v=491";
import { normalizeBossBattle, onBossHpDepleted, beginTransformation, completeTransformation, bossCommandsLocked, bossStateOf, resolveBossRewards } from "./boss.js?v=491";
import { enemyArt, lineArt, battleFlip, FACES } from "./registry.js?v=491";
import { buildNormalEnemyTemplate, bossProgressOf } from "./economy.js?v=491";
import {
  createTrainSession, resolveTrain, applyTrainResult,
  chestReward, claimPortal, serializeDungeonRun, restoreDungeonRun, canEnterFreshFloor,
  isSleeping, startSleep, wakeUp, sleepRemainingMs, applyElapsed,
  returnToFloorStart, serializeBattle, restoreBattle, applyItemUse,
  setBattlePhase, applyPlayerAttack, applyEnemyTurn,
  normalizeEncounter, normalizeEncounterDistance, regionTypeAt, stepEncounter, stepSealEncounterDistance, pickEncounterEnemy,
  claimEncounterResolution, verifyPersistedEncounter, verifyPersistedResolution,
  grantKeyItemOnce, resolveStoneDrop, hatchStone, swapRosterMonster, STONE_DROP_CHANCE,
} from "./rules.js?v=491";
import {
  VIGIA_NAME, createVigiaAnimator, ensureVigiaSprites, vigiaSpriteSource,
  vigiaBattleAnim, vigiaIdleAnim, lineageFormForStage, lineageAnim, STONE_SPRITE_KEY, HATCH_FRAMES, HATCH_ANIMATIONS,
} from "./vigia.js?v=491";
import { normalizeTamerChoice, createTamerAnimator, tamerBobPx, tamerTargetHeight } from "./tamer.js?v=491";
import { joystickInput, StepAccumulator, resolveDiagonalStep } from "./joystick.js?v=491";
import { JOYSTICK_SPRITES } from "./sprites-joystick.js?v=491";
import { rotateSealMirror, activateSealCircuit, claimSealSymbolReward, canUseSealExit } from "./selos-layout.js?v=491";

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
// ícones próprios da artista (emoji muda por aparelho); fallback: texto vazio
const ico = (key, cls = "ico-img") => { const u = iconUri(key); return u ? `<img class="${cls}" src="${u}" alt="" aria-hidden="true">` : ""; };
const ITEM_ICON = { fruta: "icon_item_fruta", bolo: "icon_item_bolo", pocao: "icon_item_pocao", elixir: "icon_item_elixir", novelo: "icon_item_novelo", amuleto: "icon_item_amuleto" };
let pedraIconRequested = false;
const itemIco = id => {
  if (id === "gema_santuario") {
    const src = vigiaSpriteSource(STONE_SPRITE_KEY);
    if (src) return `<img class="ico-img" src="${src}" alt="" aria-hidden="true">`;
    if (!pedraIconRequested) {
      pedraIconRequested = true;
      ensureVigiaSprites("pedra").then(ok => { if (ok) renderNow(); });
    }
  }
  return ico(ITEM_ICON[id]) || ITEMS[id].icon;
};

let S = null;            // estado salvo
let mood = "ok", moodUntil = 0;
let facing = "frente"; // vista 2.5D: frente/costas/frente34(-esq), nunca perfil completo
let lastBattleAction = null; // ataque x especial, so para a pose
let battleFx = { mine: null, foe: null }; // {type, until} só apresentação
function setBattleFx(side, type, secs = 0.7) {
  battleFx[side] = { type, started: performance.now(), until: performance.now() + secs * 1000 };
}
function activeBattleFx(side) {
  const fx = battleFx[side];
  return fx && performance.now() < fx.until ? fx : null;
}
let pose = null, poseUntil = 0;
const vigiaBattleAnimator = createVigiaAnimator();
const playerAnimator = createVigiaAnimator(); // linhagem pixel do jogador
const homeTamerAnimator = createTamerAnimator();
const battleTamerAnimator = createTamerAnimator();
let tamerRunUntil = 0, lastMoveCallAt = 0, tamerActionFx = null; // só apresentação
const isVigiaLine = () => S?.lineId === "vigia_linhagem";
function ensurePlayerSprites() { if (isVigiaLine()) ensureVigiaSprites(lineageFormForStage(S.stage)); }
let vigiaTransforming = false;   // apresentação: bloqueia ações da batalha
let vigiaDefeatUntil = 0;        // dissolução antes de resolver a vitória
const isVigiaBattle = () => !!(battle && (battle.guardian || battle.enemyId === "guardiao_cripta"));
let particles = [];
let dungeon = null, player = null, enemyArts = [], inBattle = false, battle = null, expedition = null;
// Navegação v40: confirmação explícita de portal/escada + anti-redisparo.
// floorConfirm: pergunta aberta (bloqueia movimento). arrivalDisarm:
// tile de chegada desarmado até o jogador sair dele. cancelSuppress:
// após "Não", o mesmo tile não reabre a pergunta até sair da posição.
let floorConfirm = null, floorTransitionBusy = false;
let arrivalDisarm = null, cancelSuppress = null;
let lastTick = 0;

/* Logs espelhados entre abas: as últimas linhas vivem no save (S.logs),
   então quem adota o estado de outra aba renderiza o mesmo log. Adotar
   continua sendo leitura — renderizar não grava nem gera revisão. */
const LOG_LIMIT = 30;
function normalizeLogs(state = S) {
  if (!state) return { dungeon: [], battle: [] };
  if (!state.logs || typeof state.logs !== "object") state.logs = {};
  for (const kind of ["dungeon", "battle"]) {
    const lines = Array.isArray(state.logs[kind]) ? state.logs[kind] : [];
    state.logs[kind] = lines.filter(x => typeof x === "string").slice(-LOG_LIMIT);
  }
  return state.logs;
}
const escapeLog = msg => String(msg).replace(/[&<>"']/g,
  c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function renderLogNow(kind) {
  const el = $(kind === "battle" ? "#battle-log" : "#dungeon-log");
  if (!el) return;
  el.innerHTML = normalizeLogs()[kind].map(m => `<p>${escapeLog(m)}</p>`).join("");
  el.scrollTop = el.scrollHeight;
}
function renderLogs() { renderLog("dungeon"); renderLog("battle"); }
function appendLog(kind, msg) {
  if (!S) return;
  const logs = normalizeLogs();
  logs[kind].push(String(msg));
  logs[kind] = logs[kind].slice(-LOG_LIMIT);
  renderLog(kind);
}
function clearLog(kind) {
  if (!S) return;
  normalizeLogs()[kind] = [];
  renderLog(kind);
}
function dlog(msg) { appendLog("dungeon", msg); }
function blog(msg) { appendLog("battle", msg); }

function line() { return LINES.find(l => l.id === S.lineId); }
function species() { return line().stages[S.stage]; }
function monsterArt() { const l = line(); return { kind: l.kind, colors: l.colors, stage: S.stage }; }
function xpNeed(level) { return 40 + level * 30; }

function newGame(lineId, name) {
  const l = LINES.find(x => x.id === lineId);
  return {
    v: 1, lineId, name: name || l.stages[0].name, stage: 0,
    level: 1, xp: 0, coins: 60,
    hp: l.base.hp, maxHp: l.base.hp, atk: l.base.atk, def: l.base.def, spd: l.base.spd,
    hunger: 80, happy: 70, energy: 90, bond: 10, clean: 85, poops: 0,
    inv: { fruta: 3, pocao: 2 },
    floor: 1, wins: 0, chestsOpened: 0,
    sleep: null, lastSeenAt: Date.now(), dungeonRun: null, battleRun: null,
    logs: { dungeon: [], battle: [] }, pet: { day: "", count: 0 },
    encounter: { pressure: 0, protection: 0, pending: null, lastResolvedId: null },
    encounterDistance: { stepsSinceEncounter: 0 },
    bossProgress: {}, tamer: "masculino",
  };
}
/* ---------- E2: transações com Web Locks ----------
   Toda operação que altera o save é uma INTENÇÃO executada dentro do
   lock nomeado pela chave do save: reler o armazenamento, adotar estado
   vencedor se divergiu, revalidar pré-condições sobre o estado vigente,
   mutar, gravar e confirmar por readback — nessa ordem. Mutar antes do
   lock e só travar o setItem gravaria estado obsoleto de forma
   serializada; por isso nenhum chamador muta fora de transact().
   Sem Web Locks: modo degradado somente leitura, visível, sem lock
   artesanal e sem reivindicar garantia de concorrência. */
const INSTANCE_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);
const LOCK_NAME = `${SAVE_KEY}:write`;
const ACTIVE_TAB_LOCK_NAME = `${SAVE_KEY}:active-tab`;
let activeTabState = "pending", gameInitialized = false, releaseActiveTabHold = null;
/* D15: failpoints de persistência, desarmados em produção; só a cópia
   de teste injeta via __testBridge (sem global/URL pública). */
let persistenceFailpoint = null;
function hitFailpoint(point, txName) {
  const f = persistenceFailpoint;
  if (!f || f.point !== point || (f.txName && f.txName !== txName)) return false;
  if (--f.times <= 0) persistenceFailpoint = null;
  return true;
}
const locksAvailable = typeof navigator !== "undefined" &&
  !!(navigator.locks && typeof navigator.locks.request === "function");
let lastRev = 0, adopting = false;
let knownGeneration = 0;      // geração/época do save conhecido por esta aba
let lastKnownRaw = null;      // último conteúdo confirmado/adotado por esta aba
let inTx = false, txDirty = false, txForceWrite = false, txUiQueue = [];
let txClearDungeonRun = false;
let txBusy = false; const txQueue = [];
/* Persistência bloqueada (gravação falhou): snapshot restaurado e a
   intenção capturada fica aqui para retry seguro — mesmo id/inimigo/
   resultado/sorteios, sem consumir movimento e sem re-sortear. */
let persistBlocked = null; // { kind, id, ...intenção capturada }
const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
function uiEffect(fn) { if (inTx) txUiQueue.push(fn); else fn(); }
function showLocksWarning() {
  const el = $("#locks-warning");
  if (el) el.classList.toggle("hidden", locksAvailable);
}
function readStored() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { raw: null, parsed: null };
    return { raw, parsed: JSON.parse(raw) };
  } catch { return { raw: undefined, parsed: null, corrupt: true }; }
}
const isTombstone = s => !!(s && s._deleted === true);
const isValidState = s => !!(s && !isTombstone(s) && LINES.some(l => l.id === s.lineId));
const generationOf = s => Number.isFinite(s?._generation) ? s._generation : 0;
/* Ordem total para desempate/convergência fora do lock e no empate de
   revisão: geração, revisão, horário e instância. */
function stateTuple(s) {
  return [generationOf(s), s?._rev || 0, s?._savedAt || 0, String(s?._instance || "")];
}
function tupleGreater(a, b) {
  const ta = stateTuple(a), tb = stateTuple(b);
  for (let i = 0; i < ta.length; i++) {
    if (ta[i] > tb[i]) return true;
    if (ta[i] < tb[i]) return false;
  }
  return false;
}
function normalizeState(s) {
  if (typeof s.clean !== "number") s.clean = 85;
  if (typeof s.poops !== "number") s.poops = 0;
  if (!("sleep" in s)) s.sleep = null;
  if (!("dungeonRun" in s)) s.dungeonRun = null;
  if (!("battleRun" in s)) s.battleRun = null;
  if (!s.pet || typeof s.pet !== "object") s.pet = { day: "", count: 0 };
  s.tamer = normalizeTamerChoice(s.tamer); // V49: save antigo = masculino
  s.encounter = normalizeEncounter(s.encounter);
  s.encounterDistance = normalizeEncounterDistance(s.encounterDistance);
  bossProgressOf(s); // migração V45: primeira vitória permanente
  normalizeLogs(s);
  return s;
}
/* Adoção dividida em duas metades (Web Lock não é reentrante):
   setStateFromStored troca o estado (pode rodar dentro do lock);
   rebuildAdopted reconstrói UI/batalha (só depois do commit/lock). */
function setStateFromStored(stored, raw) {
  persistBlocked = null;
  S = normalizeState(stored);
  lastRev = stored._rev || 0;
  knownGeneration = generationOf(stored);
  lastKnownRaw = raw ?? JSON.stringify(stored);
  const restored = restoreDungeonRun(S.dungeonRun);
  dungeon = restored ? restored.dungeon : null;
  player = restored ? restored.player : null;
  expedition = restored?.expedition || null; resetDungeonCamera();
  enemyArts = [];
  inBattle = false; battle = null;
}
function setDeletedState(tombstone, raw) {
  persistBlocked = null;
  S = null; dungeon = null; player = null; expedition = null; enemyArts = [];
  inBattle = false; battle = null;
  lastRev = tombstone?._rev || 0;
  knownGeneration = generationOf(tombstone);
  lastKnownRaw = raw ?? (tombstone ? JSON.stringify(tombstone) : null);
}
function rebuildAdopted() {
  hideEncounterTransition(); hideEvolution(); closeFloorConfirm();
  armArrivalDisarm();
  if (!S) { $("#battle-modal").classList.add("hidden"); showStarter(); return; }
  showGame(false);
  renderLogs();
  const savedBattle = dungeon ? restoreBattle(S.battleRun, dungeon) : null;
  if (savedBattle) { switchTab("dungeon"); startBattle(savedBattle.foe, savedBattle); return; }
  const recovery = recoverPendingEncounter();
  if (recovery === "none" || recovery === "blocked" || recovery === "resolved") {
    $("#battle-modal").classList.add("hidden");
    render();
  }
  // "active"/"starting"/"deferred": não abrir outra batalha nem esconder modal.
}
function adoptStored(stored, raw) {
  adopting = true;
  try { setStateFromStored(stored, raw); rebuildAdopted(); }
  finally { adopting = false; }
}
function syncFromStorage() {
  if (activeTabState === "blocked") return;
  if (adopting || inTx || txBusy) return; // a transação relê e adota dentro do lock
  const { raw, parsed } = readStored();
  if (raw === lastKnownRaw) return;
  if (isTombstone(parsed)) {
    if (generationOf(parsed) >= knownGeneration) {
      setDeletedState(parsed, raw); rebuildAdopted();
      toast("O progresso foi apagado em outra aba.");
    }
    return;
  }
  if (!isValidState(parsed)) {
    if (raw == null && (S || lastKnownRaw)) { // removido por versão antiga
      setDeletedState({ _deleted: true, _generation: knownGeneration + 1, _rev: lastRev + 1 }, null);
      rebuildAdopted();
    }
    return;
  }
  const known = lastKnownRaw ? JSON.parse(lastKnownRaw) : null;
  if (!known || tupleGreater(parsed, known)) adoptStored(parsed, raw);
  // empate divergente em que o local vence: a próxima transação repara
  // o armazenamento regravando o estado vencedor.
}
function snapshotState() {
  return clone({ S, dungeon, player, expedition, battle, inBattle, persistBlocked,
    lastRev, knownGeneration, lastKnownRaw });
}
function restoreSnapshot(snap) {
  S = snap.S; dungeon = snap.dungeon; player = snap.player; expedition = snap.expedition || null;
  battle = snap.battle; inBattle = snap.inBattle;
  persistBlocked = snap.persistBlocked;
  lastRev = snap.lastRev; knownGeneration = snap.knownGeneration;
  lastKnownRaw = snap.lastKnownRaw;
}
function materialOf(state) {
  if (!state) return null;
  const c = { ...state };
  delete c._rev; delete c._instance; delete c._savedAt; delete c.lastSeenAt;
  return JSON.stringify(c);
}
function writeConfirmed(obj, txName) {
  if (hitFailpoint("before-write", txName)) return { ok: false, reason: "storage-error" };
  const raw = JSON.stringify(obj);
  try { localStorage.setItem(SAVE_KEY, raw); }
  catch { return { ok: false, reason: "storage-error" }; }
  if (hitFailpoint("after-write-before-readback", txName)) return { ok: false, reason: "readback-error" };
  let readRaw = null, readBack = null;
  try {
    readRaw = localStorage.getItem(SAVE_KEY);
    readBack = readRaw ? JSON.parse(readRaw) : null;
  } catch { return { ok: false, reason: "readback-error" }; }
  if (!readBack || readRaw !== raw || readBack._rev !== obj._rev ||
      readBack._instance !== INSTANCE_ID)
    return { ok: false, reason: "superseded", stored: readBack, raw: readRaw };
  return { ok: true, stored: readBack, raw };
}
/* Dentro da transação, save() só marca a intenção como suja: a escrita
   única acontece no commit, depois da mutação completa. Fora dela,
   save() é checkpoint transacional (não carrega mutação própria). */
function save(origin) {
  if (inTx) { txDirty = true; return { ok: true, reason: "in-transaction", stored: S }; }
  if (origin === "remote" || adopting) {
    if (S && dungeon && player) S.dungeonRun = serializeDungeonRun(dungeon, player, expedition);
    if (S && inBattle && battle && dungeon) S.battleRun = serializeBattle(battle, dungeon);
    return { ok: true, reason: "remote", rev: lastRev, instance: INSTANCE_ID };
  }
  return transact("checkpoint", () => { txForceWrite = true; }, { quiet: true });
}
function executeTx(job) {
  const { name, intent, opts } = job;
  const storedInfo = readStored();
  const stored = storedInfo.parsed;
  let adopted = false, repair = false, abort = null;
  if (storedInfo.corrupt) {
    if (opts.kind !== "create") abort = "storage-corrupt";
  } else if (isTombstone(stored)) {
    if (opts.kind === "create") {
      knownGeneration = generationOf(stored); lastRev = stored._rev || 0;
      lastKnownRaw = storedInfo.raw;
    } else if (opts.kind === "reset" && generationOf(stored) === knownGeneration) {
      setDeletedState(stored, storedInfo.raw); adopted = true; abort = "already-deleted";
    } else {
      setDeletedState(stored, storedInfo.raw); adopted = true; abort = "deleted";
    }
  } else if (isValidState(stored)) {
    if (opts.kind === "create") {
      setStateFromStored(stored, storedInfo.raw); adopted = true; abort = "already-exists";
    } else if (generationOf(stored) !== job.capturedGeneration) {
      // Save de outra geração (reset + novo personagem em outra aba):
      // adota e NÃO aplica a intenção antiga sobre o monstro novo.
      setStateFromStored(stored, storedInfo.raw); adopted = true; abort = "generation-changed";
    } else if (storedInfo.raw !== lastKnownRaw) {
      const known = lastKnownRaw ? JSON.parse(lastKnownRaw) : null;
      if (!known || tupleGreater(stored, known)) {
        setStateFromStored(stored, storedInfo.raw); adopted = true;
      } else repair = true; // armazenamento atrasado: local vence e repara
    }
  } else if (storedInfo.raw == null) {
    if (opts.kind === "create") { /* primeiro personagem */ }
    else if (S || lastKnownRaw) {
      setDeletedState({ _deleted: true, _generation: knownGeneration + 1, _rev: lastRev + 1 }, null);
      adopted = true; abort = "deleted";
    } else abort = "no-state";
  } else if (opts.kind !== "create") abort = "storage-corrupt";

  const snap = snapshotState();
  let value, result;
  txUiQueue = [];
  if (abort) {
    result = { ok: false, reason: abort, adopted, changed: false };
  } else {
    inTx = true; txDirty = false; txForceWrite = false; txClearDungeonRun = false;
    try { value = intent(); }
    catch (err) {
      inTx = false; txUiQueue = []; restoreSnapshot(snap);
      result = { ok: false, reason: "intent-error", error: String(err), adopted, changed: false };
    }
    if (!result) {
      inTx = false;
      if (value && value.rollback) {
        txUiQueue = []; restoreSnapshot(snap);
        result = { ok: true, reason: value.reason || "no-change", adopted,
          changed: false, value };
      } else if (opts.kind === "reset") {
        const tombstone = value?.tombstone;
        const written = tombstone ? writeConfirmed(tombstone, name) : { ok: false, reason: "no-tombstone" };
        if (!written.ok) {
          txUiQueue = []; restoreSnapshot(snap);
          result = { ok: false, reason: written.reason, adopted, changed: false, value };
        } else {
          setDeletedState(tombstone, written.raw);
          result = { ok: true, reason: "deleted", adopted, changed: true,
            stored: tombstone, value };
        }
      } else if (!S) {
        result = { ok: true, reason: "no-state", adopted, changed: false, value };
      } else {
        if (txClearDungeonRun) S.dungeonRun = null;
        else if (dungeon && player) S.dungeonRun = serializeDungeonRun(dungeon, player, expedition);
        // Fora de batalha ativa, preserva o battleRun salvo (retomada);
        // quem encerra a batalha zera explicitamente na intenção.
        if (inBattle && battle && dungeon) S.battleRun = serializeBattle(battle, dungeon);
        const known = lastKnownRaw ? JSON.parse(lastKnownRaw) : null;
        const material = txForceWrite || repair ||
          materialOf(S) !== materialOf(isValidState(known) ? known : null);
        if (!material) {
          result = { ok: true, reason: "no-change", adopted, changed: false, stored: S, value };
        } else {
          S._generation = knownGeneration;
          S._rev = Math.max(lastRev, stored?._rev || 0, S._rev || 0) + 1;
          S._instance = INSTANCE_ID; S._savedAt = Date.now(); S.lastSeenAt = Date.now();
          const written = writeConfirmed(S, name);
          if (!written.ok) {
            txUiQueue = []; restoreSnapshot(snap);
            result = { ok: false, reason: written.reason, adopted, changed: false, value };
          } else {
            lastRev = S._rev; lastKnownRaw = written.raw;
            result = { ok: true, reason: "saved", adopted, changed: true,
              rev: lastRev, stored: written.stored, value };
          }
        }
      }
    }
  }
  // UI só depois da confirmação (ou da adoção/abort): efeitos enfileirados
  // durante a intenção são descartados em rollback/falha de gravação.
  const ui = txUiQueue; txUiQueue = [];
  try {
    if (result.ok || adopted) for (const fn of ui) fn();
    if (adopted && !opts.skipRebuild) rebuildAdopted();
    if (opts.after) opts.after(result);
  } catch (err) { result.uiError = String(err); }
  return result;
}
function pumpTx() {
  if (txBusy || inTx || !txQueue.length) return;
  const job = txQueue.shift();
  txBusy = true;
  let finished = false;
  const finish = result => {
    if (finished) return;
    finished = true; txBusy = false;
    job.resolve(result);
    pumpTx();
    if (!txBusy && !txQueue.length) syncFromStorage();
  };
  try {
    const maybe = navigator.locks.request(LOCK_NAME, () => {
      const result = executeTx(job);
      job.syncResult = result; // lock síncrono (testes): conclui na hora
      return result;
    });
    if (job.syncResult !== undefined) finish(job.syncResult);
    else if (maybe && typeof maybe.then === "function")
      maybe.then(finish, err => finish({ ok: false, reason: "lock-error", error: String(err) }));
    else finish(maybe);
  } catch (err) {
    finish({ ok: false, reason: "lock-error", error: String(err) });
  }
}
/* Enfileira a intenção na própria aba (ordem local, sem reentrância) e
   pede o Web Lock compartilhado entre abas. Intenção aninhada (chamada
   de dentro de outra) executa na mesma transação. */
function transact(name, intent, opts = {}) {
  if (inTx) {
    const value = intent();
    return Promise.resolve({ ok: true, reason: "nested", value });
  }
  if (activeTabState === "blocked" || activeTabState === "pending")
    return Promise.resolve({ ok: false, reason: "other-tab", changed: false });
  if (!locksAvailable) {
    showLocksWarning();
    if (!opts.quiet)
      toast("Este navegador não suporta Web Locks: o jogo está em modo somente leitura e nada será salvo.");
    return Promise.resolve({ ok: false, reason: "locks-unavailable", changed: false });
  }
  return new Promise(resolve => {
    txQueue.push({ name, intent, opts, resolve, capturedGeneration: knownGeneration });
    pumpTx();
  });
}
function load() {
  const { raw, parsed } = readStored();
  if (isTombstone(parsed)) {
    knownGeneration = generationOf(parsed); lastRev = parsed._rev || 0;
    lastKnownRaw = raw;
    return null;
  }
  if (!isValidState(parsed)) return null;
  const s = normalizeState(parsed);
  // tempo com o jogo fechado: necessidades congeladas (OFFLINE_RATE),
  // mas o sono completa; a confirmação desta mutação é a primeira
  // transação (checkpoint de inicialização), dentro do lock.
  applyElapsed(s, Date.now(), Math.random, { offline: true });
  lastRev = s._rev || 0;
  knownGeneration = generationOf(s);
  lastKnownRaw = raw;
  return s;
}

let toastTimer;
function toastNow(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
}
/* Balão passageiro: só aparece em reação/ação/necessidade, fala e some,
   deixando apreciar a arte, o fundo e as estrelas. Sem convite em loop. */
const PHRASES = {
  greet: ["Oi! Que bom te ver.", "Olá! Dormiu bem?", "Oi! O céu está bonito hoje.", "Que bom que você voltou!", "Oi! Senti sua falta.", "Olá! Vamos cuidar de mim?"],
  feed: ["Nhac! Obrigado!", "Mmm… que gostoso!", "Nhac, nhac… adoro!", "Barriga feliz!", "Obrigado! Estava com fome.", "Que delícia! Tem mais depois?"],
  feed_cake: ["BOLO ESTELAR! Melhor dia!", "Bolo! Bolo! Bolo!", "Mmm… sabor de estrela!", "Esse bolo brilha de gostoso!"],
  feed_full: ["Estou cheio… guarda pra depois?", "Ufa… não cabe mais nada.", "Barriga cheia, obrigado!", "Depois eu como, prometo."],
  feed_none: ["Não tem comida na mochila…", "A mochila está vazia de comida.", "Tem alguma frutinha aí?"],
  poop: ["Ops… fiz cocô. Limpa pra mim?", "Desculpa… sujou aqui.", "Eca… pode limpar, por favor?", "Fiz cocô. Foi mal!"],
  play: ["De novo, de novo!", "Haha! Adoro brincar!", "Mais uma vez, vai!", "Que divertido!", "Pula, pula, pula!", "Você brinca muito bem!"],
  play_toy: ["O novelo infinito nunca acaba!", "Novelo! Meu favorito!", "Rola, rola, rola…", "Esse novelo é mágico!"],
  play_tired: ["Tô exausto… preciso descansar.", "Sem fôlego… um cochilo?", "Cansado demais pra brincar agora."],
  sleep_start: ["Vou dormir 10 minutinhos… zZ", "Boa noite… me acorda se precisar.", "Cochilo agora. zZz", "Olhos pesando… até já."],
  wake_early: ["Acordei! Já deu pra recuperar um pouco.", "Oi de novo! Cochilo bom.", "Acordei… ainda meio sonolento.", "Pronto, voltei!"],
  wake_full: ["Acordei! Cochilo completo, energia de volta!", "Energia total! Que sono bom!", "Acordei novinho em folha!", "Dormi tudo! Pronto pra tudo!"],
  sleep_blocked: ["ZzZ… estou dormindo.", "ZzZ… depois do cochilo.", "ZzZ… me acorda se precisar.", "ZzZ… só mais um pouquinho."],
  bath: ["Espuma! Bolhas! Adoro banho!", "Bolhas por todo lado!", "Que banho gostoso!", "Plim, plim… limpinho!", "Água quentinha, que delícia!"],
  bath_clean: ["Já estou limpinho e cheiroso!", "Banho de novo? Já estou limpo!", "Cheiroso que só eu!"],
  clean_done: ["Obrigado! Agora sim, cheiroso de novo.", "Lar limpinho, coração feliz!", "Obrigado por limpar!", "Agora sim, tudo cheiroso!"],
  clean_none: ["Está tudo limpinho por aqui!", "Nada pra limpar, está tudo bem!", "O chão está brilhando!"],
  clean_want_bath: ["O chão está limpo… mas eu queria um banho.", "Limpar não precisa… banho, sim!", "Que tal um banho em vez disso?"],
  train_tired: ["Sem energia pra treinar. Descanso ou elixir?", "Cansado demais pra treinar agora.", "Primeiro descanso, depois treino."],
  train_hungry: ["Barriga vazia não treina ninguém…", "Com fome não dá pra treinar.", "Um lanchinho antes do treino?"],
  train_good: ["Bom treino! Estou mais forte!", "Isso! Senti a força crescer!", "Treino feito! Ufa!", "Cada dia mais forte!"],
  train_perfect: ["PERFEITO! Que treino!", "Acertei em cheio! Estou voando!", "Treino perfeito! Obrigado!"],
  train_miss: ["Errei… mas valeu o esforço.", "Quase! Na próxima eu acerto.", "Ops… tenta de novo comigo?"],
  item_potion: ["Aaaah, melhorou.", "Poção boa… obrigado!", "Já estou me sentindo melhor."],
  item_elixir: ["Energia total!", "Uau! Energia de sobra!", "Elixir poderoso! Obrigado!"],
  need_hunger: ["Minha barriga está roncando…", "Estou com fome… tem comida?", "Fome… uma frutinha cairia bem."],
  need_happy: ["Estou meio tristinho… brinca comigo?", "Preciso de um carinho…", "Que tal brincarmos um pouco?"],
  need_energy: ["Estou ficando com sono…", "Energia acabando… um descanso?", "Olhos pesando por aqui…"],
  need_clean: ["Estou me sentindo sujinho…", "Um banho cairia bem…", "Eca, preciso me limpar."],
  need_poop: ["Tem cocô aqui… limpa pra mim?", "O cheiro está ruim… pode limpar?"],
  levelup: ["Subi de nível! Estou mais forte!", "Nível novo! Obrigado por cuidar de mim!", "Cresci um pouquinho!"],
  pet: ["Hehe… carinho bom!", "Mmm… adoro carinho!", "Isso, aí mesmo!", "Ronron… digo, obrigado!", "Carinho é meu favorito!", "Hehe, faz cócegas!", "Te amo também!", "Mais um pouquinho?"],
  pet_enough: ["Hehe, já ganhei carinho bastante hoje!", "Obrigado! Agora deixa eu apreciar as estrelas.", "Carinho guardado no coração!"],
};
let speechTimer = null, lastPhrase = {};
function sayNow(msg, secs = 4.2) {
  const el = $("#speech");
  el.textContent = msg;
  el.classList.add("show");
  el.setAttribute("aria-hidden", "false");
  clearTimeout(speechTimer);
  speechTimer = setTimeout(() => {
    el.classList.remove("show");
    el.setAttribute("aria-hidden", "true");
  }, secs * 1000);
}
function sayPhrase(key, secs) {
  const list = PHRASES[key] || [];
  if (!list.length) return;
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && i === lastPhrase[key]) i = (i + 1) % list.length;
  lastPhrase[key] = i;
  say(list[i], secs);
}
/* Necessidade baixa fala uma vez, com pausa longa entre avisos do mesmo
   tipo — nada de balão constante. Só no lar e acordado. */
const needNudgeAt = {};
function nudgeNeeds() {
  if (!S || isSleeping(S)) return;
  if ($("#tab-home").classList.contains("hidden")) return;
  if ($("#speech").classList.contains("show")) return;
  const now = Date.now();
  const checks = [
    ["need_poop", S.poops >= 2], ["need_hunger", S.hunger < 22],
    ["need_energy", S.energy < 18], ["need_clean", S.clean < 22],
    ["need_happy", S.happy < 22],
  ];
  for (const [key, low] of checks) {
    if (low && now - (needNudgeAt[key] || 0) > 90000) {
      needNudgeAt[key] = now;
      sayPhrase(key);
      return;
    }
  }
}
let lastSleepNudge = 0;
// Dormindo não explora: fica no lar, zZz balança e a mensagem diz o que fazer.
function blockedBySleep() {
  applyTab("home");
  const zzz = $("#sleep-zzz");
  if (zzz) { zzz.classList.remove("hidden", "nudge"); void zzz.offsetWidth; zzz.classList.add("nudge"); }
  const mins = Math.max(1, Math.ceil(sleepRemainingMs(S) / 60000));
  say(`zZz… estou dormindo. Toque em Acordar ou espere ${mins} min.`, 5);
  toast(`${S.name} está dormindo — acorde ele para explorar a masmorra.`);
  lastSleepNudge = Date.now();
}
function setMoodNow(m, secs = 2.5) { mood = m; moodUntil = performance.now() + secs * 1000; }
function setPoseNow(p, secs = 2.8) { pose = p; poseUntil = performance.now() + secs * 1000; }
function burstNow(kind, n = 14, cx = 0.5, cy = 0.48) {
  for (let i = 0; i < n; i++) particles.push({
    kind, x: cx + rand(-0.15, 0.15), y: cy + rand(-0.13, 0.12),
    vx: rand(-0.05, 0.05), vy: rand(-0.16, -0.05), life: 1,
  });
}
/* Carinho: tocar no bichinho sobe o vínculo um pouquinho, com coração e
   frase. Anti-farm: bônus no máximo 5x por dia (+1 vínculo e +2
   felicidade cada), com 4s entre bônus; depois disso só reação. */
let lastPetBonusAt = 0, lastPetPhraseAt = 0;
function petMonster(x = 0.5, y = 0.55) {
  if (!S) return;
  return transact("pet", () => petMonsterIntent(x, y));
}
function petMonsterIntent(x, y) {
  if (!S) return;
  if (isSleeping(S)) { sayPhrase("sleep_blocked"); return; }
  const now = Date.now();
  const day = new Date(now).toDateString();
  if (!S.pet || typeof S.pet !== "object") S.pet = { day: "", count: 0 };
  if (S.pet.day !== day) S.pet = { day, count: 0 };
  const bonus = S.pet.count < 5 && now - lastPetBonusAt >= 4000;
  setMood("happy", 2.2); setPose("pet", 1.6);
  burst("heart", bonus ? 14 : 6, x, y);
  if (bonus) {
    lastPetBonusAt = now; lastPetPhraseAt = now;
    S.pet.count++;
    S.bond = clamp(S.bond + 1);
    S.happy = clamp(S.happy + 2);
    sayPhrase("pet");
    render();
  } else if (now - lastPetPhraseAt > 20000) {
    lastPetPhraseAt = now;
    sayPhrase(S.pet.count >= 5 ? "pet_enough" : "pet");
  }
}

function gainXp(n) {
  S.xp += n;
  while (S.xp >= xpNeed(S.level)) {
    S.xp -= xpNeed(S.level); S.level++;
    S.maxHp += 4; S.hp = Math.min(S.maxHp, S.hp + 10);
    S.atk += 1; S.def += 1; if (S.level % 2 === 0) S.spd += 1;
    toast(`⭐ ${S.name} subiu para o nível ${S.level}!`);
    burst("star", 20); sayPhrase("levelup");
  }
}
function canEvolve() {
  return S.stage < line().stages.length - 1 && S.level >= EVOLVE_LEVELS[S.stage] && S.bond >= 25;
}

/* ---------- renderização da interface ---------- */
function renderNow() {
  updateSealInteractionButton();
  if (!S) return;
  $("#coins").textContent = S.coins;
  for (const g of ["masculino", "feminina"]) {
    const btn = $(`#tamer-${g}`);
    if (btn) { btn.classList.toggle("selected", S.tamer === g);
      btn.setAttribute("aria-pressed", String(S.tamer === g)); }
  }
  const tamerAtual = $("#tamer-atual");
  if (tamerAtual) tamerAtual.textContent =
    `Atual: ${S.tamer === "feminina" ? "Tamer (ela)" : "Tamer (ele)"}.`;
  // V49.1: Companheiros — ativo + roster, troca pública persistida.
  const compList = $("#companions-list");
  if (compList) {
    const stageName = m => LINES.find(l => l.id === m.lineId)?.stages?.[m.stage]?.name || m.name;
    const row = (m, active, idx) => `<li><span><b>${m.name}</b> · ${stageName(m)} · Nv. ${m.level}` +
      (active ? ` <span class="chip">Ativo</span>` : "") + `</span>` +
      (active ? "" : `<button class="btn primary" data-companion="${idx}" ${inBattle ? "disabled" : ""}>Trocar</button>`) + `</li>`;
    compList.innerHTML = row(S, true, -1) +
      (Array.isArray(S.roster) ? S.roster.map((m, i) => row(m, false, i)).join("") : "") +
      (!S.roster?.length ? `<li><span>Nenhum outro companheiro ainda — ecloda uma pedra para ter outro.</span></li>` : "");
    const note = $("#companions-note");
    if (note) note.textContent = inBattle ? "Troca indisponível durante a batalha." : "";
  }
  $("#monster-title").textContent = `${S.name}`;
  $("#monster-stage").textContent = `${species().name} · ${species().title}`;
  $("#monster-level").textContent = `Nv. ${S.level}`;
  $("#xp-fill").style.width = `${(S.xp / xpNeed(S.level)) * 100}%`;
  $("#xp-text").textContent = `XP ${S.xp} / ${xpNeed(S.level)}`;
  $("#evolve-btn").classList.toggle("hidden", !canEvolve());
  if (S.stage < line().stages.length - 1 && !canEvolve()) {
    $("#care-hint").textContent =
      `Para evoluir: nível ${EVOLVE_LEVELS[S.stage]} e vínculo 25 (atual: nível ${S.level}, vínculo ${Math.floor(S.bond)}).`;
  } else $("#care-hint").textContent = "";

  const needs = [
    ["Fome", S.hunger, "hunger", "icon_hunger"], ["Felicidade", S.happy, "happy", "icon_happy"],
    ["Energia", S.energy, "energy", "icon_energy"], ["Limpeza", S.clean, "clean", "icon_bubbles"],
    ["Vínculo", S.bond, "bond", "icon_bond"],
  ];
  $("#needs-mini").innerHTML = needs.map(([label, v, k, ic]) => `
    <div class="need-mini ${v < 25 ? "low" : ""}" title="${label}: ${Math.floor(v)}">
      <div class="ico">${ico(ic)}</div>
      <div class="track"><div class="fill-${k}" style="width:${clamp(v)}%"></div></div>
    </div>`).join("");
  const badge = $("#poop-badge");
  badge.textContent = S.poops;
  badge.classList.toggle("hidden", S.poops <= 0);
  $("#needs").innerHTML = needs.map(([label, v, k, ic]) => `
    <div class="need"><div class="need-head"><span>${ico(ic)} ${label}</span><span>${Math.floor(v)}</span></div>
    <div class="bar"><div class="fill-${k}" style="width:${clamp(v)}%"></div></div></div>`).join("");
  $("#stats").innerHTML = [
    [`${ico("icon_heart")} Vida`, `${Math.ceil(S.hp)}/${S.maxHp}`], ["⚔️ Ataque", S.atk],
    ["🛡️ Defesa", S.def], ["💨 Veloc.", S.spd],
  ].map(([k, v]) => `<div><b>${v}</b><small>${k}</small></div>`).join("");

  const inv = Object.entries(S.inv).filter(([, q]) => q > 0);
  $("#inventory").innerHTML = inv.length
    ? inv.map(([id, q]) => {
        const permanent = ITEMS[id].use === "toy" || ITEMS[id].use === "charm" || ITEMS[id].keyItem;
        return `<li><span>${itemIco(id)} ${ITEMS[id].name} <b>×${q}</b></span>` +
          (ITEMS[id].use === "hatch" ? `<button class="btn primary" data-use="${id}">Eclodir</button>`
                     : ITEMS[id].keyItem ? `<span class="chip">Item-chave</span>` : permanent ? `<span class="chip">Permanente</span>`
                     : `<button class="btn" data-use="${id}">Usar</button>`) + `</li>`;
      }).join("")
    : `<li><span>Mochila vazia — passe na lojinha.</span></li>`;
  document.querySelectorAll("[data-use]").forEach(b =>
    b.addEventListener("click", () => useFromInventory(b.dataset.use)));
  const sleeping = isSleeping(S);
  const restBtn = document.querySelector('[data-action="rest"]');
  if (restBtn) restBtn.innerHTML = sleeping
    ? `<span>${ico("icon_bell", "ico-img lg")}</span>Acordar (${Math.ceil(sleepRemainingMs(S) / 60000)} min)`
    : `<span>${ico("icon_rest", "ico-img lg")}</span>Descansar`;
  document.querySelectorAll('[data-action="play"], [data-action="train"], [data-action="feed"], [data-action="bath"], [data-action="clean"]')
    .forEach(b => { b.disabled = sleeping; });
  const zzz = $("#sleep-zzz");
  if (zzz) zzz.classList.toggle("hidden", !sleeping);
  const devInfo = $("#dev-info");
  if (devInfo) devInfo.textContent =
    `Moedas ${S.coins} · HP ${Math.ceil(S.hp)}/${S.maxHp} · Energia ${Math.round(S.energy)} · Nv. ${S.level} (XP ${S.xp}/${xpNeed(S.level)}) · estágio ${S.stage + 1}/${line().stages.length} · andar ${S.floor}${isSleeping(S) ? " · dormindo" : ""}`;
  renderArtGallery();
  renderShop();
  updateHud();
  updateDungeonButton();
}

function adjacentSealMirror() {
  if (!dungeon || dungeon.layoutId !== "selos-floor2-v1" || !player ||
      (expedition?.currentFloor ?? S?.floor) !== 2) return null;
  for (const circuit of (dungeon.circuits || [])) {
    if (dungeon.symbols?.[circuit.symbol]) continue; // circuito concluído fica selado
    for (let i = 0; i < circuit.mirrors.length; i++) {
      const mirror = circuit.mirrors[i];
      if (Math.abs(player.x - mirror.x) + Math.abs(player.y - mirror.y) === 1)
        return { circuitId: circuit.id, symbol: circuit.symbol, index: i, mirror };
    }
  }
  return null;
}
function sealMirrorAtTile(x, y) {
  if (!dungeon || dungeon.layoutId !== "selos-floor2-v1") return null;
  for (const circuit of (dungeon.circuits || [])) {
    if (dungeon.symbols?.[circuit.symbol]) continue;
    const index = circuit.mirrors.findIndex(m => m.x === x && m.y === y);
    if (index >= 0) {
      const mirror = circuit.mirrors[index];
      if (Math.abs(player.x - x) + Math.abs(player.y - y) === 1)
        return { circuitId: circuit.id, symbol: circuit.symbol, index, mirror };
      return { circuitId: circuit.id, symbol: circuit.symbol, index, mirror, tooFar: true };
    }
  }
  return null;
}
function updateSealInteractionButton() {
  const btn = $("#seal-interact");
  if (!btn) return;
  const target = adjacentSealMirror();
  const available = !!target && !inBattle && !!S && !persistBlocked;
  btn.classList.toggle("hidden", !available);
  btn.disabled = !available;
  if (target) btn.textContent = `Girar espelho (${target.mirror.orientation})`;
}
function interactSealMirror(targetOverride = null) {
  if (!S || !dungeon || inBattle || persistBlocked) return Promise.resolve(false);
  const target = targetOverride ? sealMirrorAtTile(targetOverride.x, targetOverride.y) : adjacentSealMirror();
  if (!target || target.tooFar) { toast("Chegue ao lado do espelho para girá-lo."); return Promise.resolve(false); }
  return transact("rotate-seal-mirror", () => {
    const live = targetOverride ? sealMirrorAtTile(targetOverride.x, targetOverride.y) : adjacentSealMirror();
    if (!live || live.tooFar || live.circuitId !== target.circuitId || live.index !== target.index)
      return { rollback: true, reason: "mirror-no-longer-adjacent" };
    const rotated = rotateSealMirror(dungeon, live.circuitId, live.index);
    if (!rotated.ok) return { rollback: true, reason: rotated.reason };
    const activation = activateSealCircuit(dungeon, live.circuitId);
    const count = Object.values(dungeon.symbols || {}).filter(Boolean).length;
    let reward = null;
    if (activation.ok && activation.activated) {
      const claim = claimSealSymbolReward(dungeon, live.symbol);
      if (claim.claimed) {
        reward = claim.reward;
        S.coins += reward.coins;
        gainXp(reward.xp);
        dlog(`O símbolo ${live.symbol} foi restaurado! +${reward.coins} moedas e +${reward.xp} XP. Símbolos ativos: ${count}/4.`);
        toast(`Símbolo restaurado: +${reward.coins} moedas · +${reward.xp} XP`);
      } else {
        dlog(`O símbolo ${live.symbol} foi restaurado. Símbolos ativos: ${count}/4.`);
      }
    } else {
      dlog(`Espelho ${live.index + 1} do circuito ${live.symbol} girado para ${rotated.orientation}.`);
    }
    render();
    return { rotated: true, activated: !!activation.activated, count, reward };
  }, { after: result => {
    if (!result.ok && !result.adopted) toast("Não foi possível salvar a rotação do espelho. Tente novamente.");
    updateSealInteractionButton();
  } });
}

let galleryDone = false;
function renderArtGallery() {
  const el = $("#art-gallery");
  if (!el || galleryDone) return;
  galleryDone = true;
  const views = ["frente", "frente34", "dir", "esq", "costas34", "costas"];
  const poses = ["feliz", "dor", "ataque", "especial"];
  el.innerHTML = DRIVE_CHARS.flatMap(c => [
    ...poses.map(p => [`pose_${c}_${p}`, `${c} ${p}`]),
    ...views.map(v => [`ang_${c}_${v}`, `${c} ${v}`]),
  ]).filter(([k]) => iconUri(k))
    .map(([k, label]) => `<figure><img src="${iconUri(k)}" alt="${label}" loading="lazy"><figcaption>${label}</figcaption></figure>`)
    .join("");
  // Linhagem pixel do Vigia + pedra (carrega só ao abrir a galeria)
  Promise.all(["forma1","forma2","forma3","normal","rage","transformacao","pedra"]
    .map(f => ensureVigiaSprites(f))).then(() => {
    const keys = [];
    for (const form of ["forma1","forma2","forma3"])
      for (const g of ["idle","walk","attack","happy","sleep","victory","defeat"])
        keys.push([`linhagem/${form}/animacoes/${g}_01`, `${form} ${g}`]);
    keys.push(["normal/animacoes/idle_01","Vigia idle"], ["rage/animacoes/idle_breathing_front_01","Rage idle"],
      ["transformacao/transformacao_05","transformação"], [STONE_SPRITE_KEY,"Spectral Mystical Stone"]);
    el.innerHTML += keys.filter(([k]) => vigiaSpriteSource(k))
      .map(([k,label]) => `<figure><img src="${vigiaSpriteSource(k)}" alt="${label}" loading="lazy"><figcaption>${label}</figcaption></figure>`).join("");
  });
}
function renderShop() {
  $("#shop-list").innerHTML = Object.entries(ITEMS).filter(([, it]) => !it.keyItem).map(([id, it]) => {
    const owned = S.inv[id] || 0;
    const permanent = it.use === "toy" || it.use === "charm";
    return `<article class="shop-item">
      <span class="icon">${itemIco(id)}</span><h3>${it.name}</h3><p>${it.desc}</p>
      <span class="price">${ico("icon_coin")} ${it.price}${owned ? ` · você tem ${owned}` : ""}</span>
      <button class="btn" data-buy="${id}" ${S.coins < it.price || (permanent && owned) ? "disabled" : ""}>
        ${permanent && owned ? "Já é seu" : "Comprar"}</button></article>`;
  }).join("");
  $("#premium-list").innerHTML = PREMIUM.map(p => `
    <article class="shop-item"><span class="icon">${ico(p.iconKey) || p.icon}</span><h3>${p.name}</h3><p>${p.desc}</p>
    <button class="btn" disabled>Em breve</button></article>`).join("");
  document.querySelectorAll("[data-buy]").forEach(b =>
    b.addEventListener("click", () => buy(b.dataset.buy)));
}
function buy(id) {
  return transact("buy", () => {
  const it = ITEMS[id];
  if (S.coins < it.price) return toast("Moedas insuficientes — explore uma masmorra!");
  S.coins -= it.price; S.inv[id] = (S.inv[id] || 0) + 1;
  toast(`${it.name} na mochila!`);
  render();
  });
}

function useFromInventory(id) {
  if (ITEMS[id]?.use === "hatch") {
    return transact("hatch-stone", () => {
      const r = hatchStone(S);
      if (!r.ok) { toast("Sem Spectral Mystical Stone na mochila."); return r; }
      ensurePlayerSprites();
      uiEffect(() => showHatch(r.name));
      toast(`◆ A pedra eclodiu: ${r.name} agora é seu monstrinho!`);
      render();
      return r;
    });
  }
  return transact("use-item", () => {
  const r = applyItemUse(S, id);
  if (!r.ok) {
    toast({ "full-hp": "A vida já está cheia — guarda a poção.",
            "full-energy": "A energia já está cheia — guarda o elixir.",
            "full-hunger": "Barriga cheia — guarda a comida." }[r.reason]
          || "Esse item não dá para usar assim.");
    return;
  }
  const it = ITEMS[id];
  toast(`${it.name} usado!`);
  sayPhrase(id === "elixir" ? "item_elixir" : id === "pocao" ? "item_potion" : "feed");
  setMood("happy", 2.5); burst("heart", 10);
  render();
  });
}

/* ---------- cuidar ---------- */
function useItem(id) {
  if (!S.inv[id]) return false;
  S.inv[id]--; if (S.inv[id] <= 0) delete S.inv[id];
  return true;
}
const care = {
  feed() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.hunger > 92) return sayPhrase("feed_full");
    const id = S.inv.bolo && S.hunger < 45 ? "bolo" : (S.inv.fruta ? "fruta" : (S.inv.bolo ? "bolo" : null));
    if (!id) { sayPhrase("feed_none"); return toast("Compre Fruta da Penumbra na lojinha (15 moedas)."); }
    useItem(id);
    S.hunger = clamp(S.hunger + (id === "bolo" ? 70 : 45));
    S.happy = clamp(S.happy + (id === "bolo" ? 25 : 8));
    S.bond = clamp(S.bond + 2); S.hp = Math.min(S.maxHp, S.hp + 4);
    setMood("happy", 3.2); setPose("eat", 3.2); burst("heart");
    sayPhrase(id === "bolo" ? "feed_cake" : "feed");
    if (Math.random() < 0.45 && S.poops < 3) {
      const poopLater = () => transact("poop", () => {
        if (!S || S.poops >= 3) return;
        if (isSleeping(S)) { // dormindo não faz cocô nem pede limpeza: espera acordar
          setTimeout(poopLater, Math.min(sleepRemainingMs(S) + 500, 30000));
          return;
        }
        S.poops++; S.clean = clamp(S.clean - 12);
        sayPhrase("poop");
        render();
      }, { quiet: true });
      setTimeout(poopLater, 3400);
    }
  },
  play() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.energy < 10) return sayPhrase("play_tired");
    const toy = !!S.inv.novelo;
    S.energy = clamp(S.energy - 12); S.hunger = clamp(S.hunger - 6);
    S.happy = clamp(S.happy + (toy ? 26 : 16));
    S.bond = clamp(S.bond + (toy ? 6 : 4));
    gainXp(4); setMood("happy", 3.5); setPose("play", 3.5); burst("heart", 18);
    sayPhrase(toy ? "play_toy" : "play");
  },
  rest() {
    if (S.sleep) {
      wakeUp(S);
      setMood("ok", 2); sayPhrase("wake_early");
      return;
    }
    startSleep(S);
    setMood("sleep", 4);
    sayPhrase("sleep_start");
  },
  bath() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.clean > 94) return sayPhrase("bath_clean");
    S.clean = clamp(S.clean + 55); S.happy = clamp(S.happy + 10);
    S.bond = clamp(S.bond + 3); S.energy = clamp(S.energy - 4);
    setMood("happy", 3.5); setPose("bath", 3.5); burst("bubble", 18);
    sayPhrase("bath");
  },
  clean() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.poops <= 0) {
      if (S.clean < 60) return sayPhrase("clean_want_bath");
      setPose("clean", 2); return sayPhrase("clean_none");
    }
    S.poops = 0; S.clean = clamp(S.clean + 25);
    S.happy = clamp(S.happy + 8); S.bond = clamp(S.bond + 3);
    setMood("happy", 3); setPose("clean", 3); burst("sparkle", 16);
    sayPhrase("clean_done");
  },
  train() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.energy < 18) return sayPhrase("train_tired");
    if (S.hunger < 15) return sayPhrase("train_hungry");
    openTrain();
  },
};

/* treino: minigame de reflexo */
let trainAnim = null, trainPos = 0, trainDir = 1, trainSession = null, trainCloseTimer = null;
function openTrain() {
  trainSession = createTrainSession();
  clearTimeout(trainCloseTimer);
  $("#train-hit").disabled = false;
  $("#train-modal").classList.remove("hidden");
  $("#train-result").textContent = "";
  trainPos = 0; trainDir = 1;
  cancelAnimationFrame(trainAnim);
  const step = () => {
    trainPos += trainDir * 1.7;
    if (trainPos > 100 || trainPos < 0) trainDir *= -1;
    trainPos = clamp(trainPos);
    $("#train-needle").style.left = `calc(${trainPos}% - 3px)`;
    trainAnim = requestAnimationFrame(step);
  };
  step();
}
function closeTrain(sessionId) {
  if (sessionId !== undefined && (!trainSession || trainSession.id !== sessionId)) return;
  cancelAnimationFrame(trainAnim);
  clearTimeout(trainCloseTimer);
  trainSession = null;
  $("#train-modal").classList.add("hidden");
}
function hitTrain() {
  const result = resolveTrain(trainSession, trainPos, $("#train-stat").value);
  if (!result) return; // um resultado só por abertura do modal
  cancelAnimationFrame(trainAnim);
  $("#train-hit").disabled = true;
  return transact("train-result", () => {
  applyTrainResult(S, result);
  gainXp(result.xp);
  if (result.gain > 0) {
    $("#train-result").textContent = result.gain === 3 ? "🎯 PERFEITO! Atributo +3!" : `Bom treino! Atributo +${result.gain}.`;
    setMood("happy", 3); setPose("train", 3); burst("star", 16);
    sayPhrase(result.gain === 3 ? "train_perfect" : "train_good");
  } else {
    $("#train-result").textContent = "Errou a zona… mas valeu o esforço (+2 XP).";
    setMood("sad", 1.6); sayPhrase("train_miss");
  }
  render();
  }, { after: () => {
    const id = result.sessionId;
    trainCloseTimer = setTimeout(() => closeTrain(id), 1300);
  } });
}
function evolve(force = false) {
  return transact("evolve", () => {
  if (!force && !canEvolve()) return;
  if (S.stage >= line().stages.length - 1) return;
  const before = species().name, beforeStage = S.stage;
  const evoKind = line().kind;
  S.stage++;
  S.maxHp += 14; S.hp = S.maxHp; S.atk += 4; S.def += 3; S.spd += 2;
  S.happy = 100; S.bond = clamp(S.bond + 10);
  setMood("happy", 5); setPose("evolve", 5); burst("star", 42); burst("heart", 22);
  say(`Eu era ${before}… agora sou ${species().name}, ${species().title}!`, 6);
  toast(`✨ ${before} evoluiu para ${species().name}!`);
  const evo = { kind: evoKind, fromName: before, lineId: S.lineId,
    fromStage: beforeStage, toStage: S.stage, color: line().colors.accent,
    toName: species().name, toTitle: species().title };
  uiEffect(() => showEvolution(evo)); // só depois do commit confirmado
  render();
  });
}

/* ---------- masmorra ---------- */
function updateHudNow() {
  const hud = $("#dungeon-hud");
  if (!dungeon || !S) { hud.classList.add("hidden"); return; }
  hud.classList.remove("hidden");
  hud.innerHTML = `Andar ${dungeon.floor} · ${ico("icon_heart")} ${Math.ceil(S.hp)}/${S.maxHp} · ${ico("icon_energy")} ${Math.round(S.energy)} · ${ico("icon_coin")} ${S.coins} · ${ico("icon_trophy")} ${S.wins}`;
}
function playDungeonTransitionNow() {
  const wrap = $("#dungeon-wrap");
  if (!wrap) return;
  wrap.classList.remove("entering");
  void wrap.offsetWidth; // reinicia a animação cosmética a cada entrada
  wrap.classList.add("entering");
  setTimeout(() => wrap.classList.remove("entering"), 700);
}

/* Transição de encontro + animação de evolução (v37): só apresentação.
   A batalha/evolução já foram confirmadas na transação antes de a
   animação aparecer; nada aqui grava, sorteia ou muda regra/save. */
let encounterFxActive = false, encounterFxTimer = null;
let evolveFxTimers = [];
const reducedMotion = () => typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function showEncounterTransition(name, enemyId) {
  const el = $("#encounter-transition");
  if (!el) return;
  const img = $("#encounter-foe-img");
  const isVigia = enemyId === "guardiao_cripta";
  let src = isVigia
    ? vigiaSpriteSource("normal/poses/neutral_standing") || ""
    : iconUri(enemyArt(enemyId)?.encounterSprite) || ""; // registro central: nunca arte de outro
  if (img) { img.src = src; img.style.display = src ? "" : "none"; }
  if (isVigia && !src) ensureVigiaSprites("normal").then(() => {
    const late = vigiaSpriteSource("normal/poses/neutral_standing");
    if (img && late && encounterFxActive) { img.src = late; img.style.display = ""; }
  });
  const text = $("#encounter-text");
  if (text) text.textContent = isVigia
    ? `${VIGIA_NAME} desperta!` : `Um ${name} selvagem bloqueia o caminho!`;
  encounterFxActive = true;
  el.classList.remove("hidden", "show");
  void el.offsetWidth; // reinicia a animação a cada encontro
  el.classList.add("show");
  renderBattleNow(); // botões travados enquanto a transição cobre a tela
  clearTimeout(encounterFxTimer);
  encounterFxTimer = setTimeout(hideEncounterTransition, reducedMotion() ? 400 : 1250);
}
function hideEncounterTransition() {
  clearTimeout(encounterFxTimer); encounterFxTimer = null;
  encounterFxActive = false;
  const el = $("#encounter-transition");
  if (el) el.classList.add("hidden");
  if (el) el.classList.remove("show");
  renderBattleNow();
}
function hideEvolution() {
  for (const id of evolveFxTimers) clearTimeout(id);
  evolveFxTimers = [];
  const el = $("#evolve-overlay");
  if (el) { el.classList.add("hidden"); el.classList.remove("phase-charge", "phase-flash", "phase-reveal"); }
}
function lineagePoseSrc(stage, group = "idle") {
  const form = lineageFormForStage(stage);
  ensureVigiaSprites(form);
  return form === "normal"
    ? vigiaSpriteSource("normal/poses/neutral_standing") || vigiaSpriteSource("normal/animacoes/idle_01") || ""
    : vigiaSpriteSource(`linhagem/${form}/animacoes/${group}_01`) || "";
}
function spawnFxPixels(el, color) {
  el.querySelectorAll(".fx-pixel").forEach(n => n.remove());
  for (let i = 0; i < 42; i++) {
    const s = document.createElement("span");
    s.className = "fx-pixel";
    const ang = (i / 42) * Math.PI * 2, r = 60 + (i % 7) * 26;
    s.style.setProperty("--fx-x", `${Math.cos(ang) * r}px`);
    s.style.setProperty("--fx-y", `${-Math.abs(Math.sin(ang)) * r - 120}px`);
    s.style.setProperty("--fx-d", `${(i % 9) * 0.09}s`);
    s.style.background = i % 3 ? color : "#b18cff";
    el.appendChild(s);
  }
}
/* Evolução Umbra Pals: escurece, pilar de luz da cor do monstro,
   dissolve em pixels subindo em espiral, silhueta nova cresce no
   brilho, clarão e nome. Só apresentação: a evolução já foi gravada
   na transação; pular/recarregar não repete nem perde. */
function showEvolution(evo) {
  const el = $("#evolve-overlay");
  if (!el || !evo) return;
  hideEvolution(); hideHatch();
  const img = $("#evolve-img"), text = $("#evolve-text");
  el.style.setProperty("--evo-color", evo.color || "#6ce5e8");
  let beforeSrc = "", afterSrc = "";
  if (evo.lineId === "vigia_linhagem") {
    beforeSrc = lineagePoseSrc(evo.fromStage);
    afterSrc = lineagePoseSrc(evo.toStage, "victory");
  } else {
    const char = CHAR_BY_KIND[evo.kind];
    beforeSrc = iconUri(angleKey(char, "frente")) || iconUri(OW_BY_KIND[evo.kind]) || "";
    afterSrc = iconUri(poseKey(char, "especial")) || iconUri(angleKey(char, "frente34")) || beforeSrc;
  }
  if (img) { img.src = beforeSrc; img.style.display = beforeSrc ? "" : "none"; }
  if (text) text.textContent = `${evo.fromName} está evoluindo…`;
  spawnFxPixels(el, evo.color || "#6ce5e8");
  el.classList.remove("hidden", "phase-flash", "phase-reveal");
  el.classList.add("phase-charge");
  const k = reducedMotion() ? 0.35 : 1;
  const late = () => { // sprite preguiçoso chegou depois
    if (!afterSrc) afterSrc = lineagePoseSrc(evo.toStage, "victory");
  };
  evolveFxTimers = [
    setTimeout(() => { late(); el.classList.remove("phase-charge"); el.classList.add("phase-flash"); }, 1300 * k),
    setTimeout(() => {
      late();
      if (img && afterSrc) { img.src = afterSrc; img.style.display = ""; }
      if (text) text.textContent = `${evo.fromName} evoluiu para ${evo.toName}, ${evo.toTitle}!`;
      el.classList.remove("phase-flash"); el.classList.add("phase-reveal");
      burstNow("star", 30); burstNow("heart", 16);
    }, 2100 * k),
    setTimeout(hideEvolution, 3900 * k),
  ];
}
/* Eclosão da Spectral Mystical Stone: pedra pulsa, cristal brilha,
   rachaduras de luz, fragmentos, clarão e o bebê aparece. Só
   apresentação: pedra consumida e bebê criado na transação. */
let hatchFxTimers = [];
function hideHatch() {
  for (const id of hatchFxTimers) clearTimeout(id);
  hatchFxTimers = [];
  const el = $("#hatch-overlay");
  if (el) { el.classList.add("hidden"); el.classList.remove("phase-pulse", "phase-crack", "phase-reveal"); }
}
function showHatch(babyName = "Bebê do Vigia", kind = "especial_vigia") {
  const el = $("#hatch-overlay");
  if (!el) return;
  hideEvolution(); hideHatch();
  const img = $("#hatch-img"), text = $("#hatch-text");
  const hatchAnim = HATCH_ANIMATIONS[kind] || HATCH_ANIMATIONS.especial_vigia;
  ensureVigiaSprites(hatchAnim.module); ensureVigiaSprites("forma1");
  spawnFxPixels(el, "#6ce5e8");
  el.classList.remove("hidden"); el.classList.add("phase-pulse");
  const k = reducedMotion() ? 0.35 : 1;
  const stepMs = 420 * k;
  hatchAnim.frames.forEach((key, i) => {
    hatchFxTimers.push(setTimeout(() => {
      let src = vigiaSpriteSource(key);
      if (!hatchAnim.babyInFrames && i === hatchAnim.frames.length - 1)
        src = vigiaSpriteSource("linhagem/forma1/animacoes/happy_01") || src;
      if (img && src) { img.src = src; img.style.display = ""; }
      el.classList.toggle("phase-pulse", i < 3);
      el.classList.toggle("phase-crack", i >= 3 && i < 8);
      el.classList.toggle("phase-reveal", i >= 8);
      if (text) text.textContent = i < 3 ? "A Spectral Mystical Stone está pulsando…"
        : i < 6 ? "Rachaduras de luz azul-violeta…"
        : i < 8 ? "Algo está nascendo!"
        : `◆ Nasceu ${babyName}! A joia azul já brilha no corpinho dele.`;
      if (i === 8) { burstNow("star", 30); burstNow("heart", 22); }
    }, i * stepMs));
  });
  hatchFxTimers.push(setTimeout(hideHatch, 10 * stepMs + 1400 * k));
}
function updateDungeonButtonNow() {
  const btn = $("#enter-dungeon");
  if (!btn || !S) return;
  let label, gateFloor = S.floor, gateText = `${DUNGEON_CONFIG.name}: 3 andares. Derrote o Vigia do Santuário.`;
  if (expedition?.status === "completed") {
    label = `Nova expedição: ${DUNGEON_CONFIG.name}`; btn.disabled = false;
    gateFloor = 3; gateText = "Templo Esquecido concluído. Comece uma nova expedição quando quiser.";
  } else if (expedition?.status === "active") {
    label = dungeon ? `${DUNGEON_CONFIG.name} · andar ${expedition.currentFloor}/3` : `Continuar ${DUNGEON_CONFIG.name} · andar ${expedition.currentFloor}/3`;
    btn.disabled = !!dungeon; gateFloor = expedition.currentFloor;
    gateText = "Expedição em andamento: progresso, baús e mapa descoberto guardados.";
  } else if (dungeon && dungeon.portalClaimed) {
    label = `Descer ao andar ${S.floor}`;
    btn.disabled = false;
    gateFloor = S.floor; gateText = "Portal aberto. Desça quando estiver pronto.";
  } else if (dungeon) {
    label = `Andar ${dungeon.floor} em andamento`;
    btn.disabled = true;
    gateFloor = dungeon.floor;
  } else if (S.dungeonRun && S.dungeonRun.dungeon.portalClaimed) {
    label = `Descer ao andar ${S.floor}`;
    btn.disabled = false;
    gateText = "Portal aberto. Desça quando estiver pronto.";
  } else if (S.dungeonRun) {
    label = `Continuar o andar ${S.dungeonRun.dungeon.floor}`;
    btn.disabled = false;
    gateFloor = S.dungeonRun.dungeon.floor;
    gateText = "Seu progresso neste andar está guardado.";
  } else {
    label = `Entrar: ${DUNGEON_CONFIG.name}`;
    btn.disabled = false;
  }
  btn.innerHTML = `${ico("icon_dungeon")}<span>${label}</span>`;
  const gateFloorEl = $("#dungeon-gate-floor"), gateTextEl = $("#dungeon-empty-text");
  if (gateFloorEl) gateFloorEl.textContent = expedition ? `Andar ${gateFloor}/3` : `Andar ${gateFloor}`;
  if (gateTextEl) gateTextEl.textContent = gateText;
  // durante o andar, nenhum botão de teleporte: voltar é pela aba Lar,
  // descer é pelo portal no mapa. O botão só aparece fora do andar
  // ou quando o portal já foi resgatado e falta descer.
  $("#dungeon-btns").classList.toggle("hidden", !!dungeon && !(dungeon.portalClaimed && !expedition));
  // Sem andar ativo, canvas/log/dpad não têm função: o hall da masmorra
  // ocupa a área e o botão fica embaixo, no alcance do dedão (v29).
  $("#dungeon-empty").classList.toggle("hidden", !!dungeon);
  $("#dungeon-log").classList.toggle("hidden", !dungeon);
  $("#dungeon-wrap").classList.toggle("hidden", !dungeon);
  $("#dungeon-joystick").classList.toggle("hidden", !dungeon);
}
function gateMessage(reason) {
  toast(reason === "hp"
    ? "Seu monstro está muito machucado — descanse ou use uma poção."
    : "Sem energia para explorar — descanse no lar.");
}
function startFloorIntent() {
  expedition = createExpedition();
  S.encounterDistance = { stepsSinceEncounter: 0 };
  const f = expedition.floors[0]; dungeon = f.dungeon; player = f.player;
  S.floor = 1; resetDungeonCamera();
  enemyArts = [];
  clearLog("dungeon");
  dlog(`🗝️ ${DUNGEON_CONFIG.name}, andar 1/3. Objetivo: derrotar o Vigia do Santuário no terceiro andar. A câmera mostra só o redor; explore para revelar o mapa.`);
  updateHud(); updateDungeonButton(); playDungeonTransition();
  return { started: true, floor: 1 };
}
function startFloor() {
  return transact("start-floor", () => {
    if (isSleeping(S)) { blockedBySleep(); return { started: false }; }
    const gate = canEnterFreshFloor(S);
    if (!gate.ok) { gateMessage(gate.reason); return { started: false }; }
    return startFloorIntent();
  });
}
function enterDungeon() {
  if (persistBlocked) { retryPersistBlocked(); return; }
  if (!S) return;
  if (isSleeping(S)) { blockedBySleep(); return; }
  return transact("enter-dungeon", () => {
    if (isSleeping(S)) { blockedBySleep(); return { entered: false }; }
    if (S.encounter?.pending || S.battleRun) return { entered: false, recover: true };
    if (expedition?.status === "active" && dungeon) return { entered: true, resumed: true };
    if (expedition?.status === "completed") {
      const gate = canEnterFreshFloor(S); if (!gate.ok) { gateMessage(gate.reason); return { entered: false }; }
      return startFloorIntent();
    }
    // andar aberto com portal já resgatado: descer sem repetir bônus
    if (dungeon && dungeon.portalClaimed && !expedition) {
      const gate = canEnterFreshFloor(S);
      if (!gate.ok) { gateMessage(gate.reason); return { entered: false }; }
      return startFloorIntent();
    }
    if (dungeon) return { entered: true, resumed: true };
    const restored = restoreDungeonRun(S.dungeonRun);
    if (restored && (restored.expedition?.status === "active" || !restored.dungeon.portalClaimed)) {
      dungeon = restored.dungeon; player = restored.player; expedition = restored.expedition || null; resetDungeonCamera();
      enemyArts = [];
      dlog(expedition ? `🗝️ De volta ao ${DUNGEON_CONFIG.name}, andar ${expedition.currentFloor}/3, do jeitinho que vocês deixaram.` : `🗝️ De volta ao andar ${dungeon.floor}, do jeitinho que vocês deixaram.`);
      updateHud(); updateDungeonButton(); playDungeonTransition();
      return { entered: true, resumed: true };
    }
    const gate = canEnterFreshFloor(S);
    if (!gate.ok) { gateMessage(gate.reason); return { entered: false }; }
    return startFloorIntent();
  }, { after: result => {
    if (result.ok && result.value?.recover) recoverPendingEncounter();
    render();
  } });
}
function leaveDungeon(msg) {
  closeFloorConfirm(); joyStop();
  // Sem escrita: o andar já está serializado no último commit.
  dungeon = null; player = null;
  updateDungeonButton();
  if (msg) toast(msg);
  switchTab("home"); render();
}
/* Movimento + pressão/proteção + evento especial + criação do encontro
   na MESMA transação: não existe passo gravado sem o pendente
   correspondente, e a batalha só abre depois do commit confirmado. */

/* --- Portal/escada com confirmação (v40) ---
   Pisar no tile NÃO troca de andar: o passo em direção ao tile abre a
   pergunta antes de qualquer movimento/gravação. "Sim" executa o passo
   real (mesma transação de sempre, com saveFloorState/retry da v39).
   "Não" não move nem grava, e suprime a pergunta para aquele tile até
   o jogador sair da posição. Ao chegar no andar destino sobre o tile
   oposto, ele nasce desarmado: só rearma depois de sair dele. Segurar
   a seta é interrompido ao abrir a pergunta (stopHold), então o dedo
   pressionado não atravessa nem continua andando no andar novo. */
function transitionKindAt(nx, ny) {
  if (!dungeon) return null;
  if (expedition && expedition.currentFloor > 1 && nx === dungeon.start.x && ny === dungeon.start.y)
    return { kind: "up", toFloor: expedition.currentFloor - 1 };
  if (nx === dungeon.exit.x && ny === dungeon.exit.y) {
    if (expedition && expedition.currentFloor < 3)
      return { kind: "down", toFloor: expedition.currentFloor + 1 };
    if (!expedition) return { kind: "down", toFloor: (S?.floor || 1) + 1 };
    // andar 3: o exit é o centro do Guardião, não é portal
  }
  return null;
}
function armArrivalDisarm() {
  // Se já está sobre um tile de transição (chegada/reload/adoção),
  // ele fica desarmado até o jogador sair dele.
  if (dungeon && player && transitionKindAt(player.x, player.y))
    arrivalDisarm = { floor: expedition?.currentFloor ?? S?.floor ?? 1, x: player.x, y: player.y };
}
function openFloorConfirm(dx, dy, nx, ny, info) {
  if (floorConfirm || floorTransitionBusy) return;
  floorConfirm = { dx, dy, tx: nx, ty: ny, ...info,
    fromFloor: expedition?.currentFloor ?? S?.floor ?? 1 };
  joyStop();
  const el = $("#floor-confirm"), txt = $("#floor-confirm-text");
  if (txt) txt.textContent = info.kind === "up"
    ? `Deseja subir para o andar anterior (andar ${info.toFloor})?`
    : `Deseja descer para o próximo andar (andar ${info.toFloor})?`;
  if (el) el.classList.remove("hidden");
  $("#floor-confirm-yes")?.focus?.();
}
function closeFloorConfirm() {
  floorConfirm = null;
  $("#floor-confirm")?.classList.add("hidden");
}
function answerFloorConfirm(yes) {
  const c = floorConfirm;
  if (!c || floorTransitionBusy) return;
  closeFloorConfirm();
  // confirmação obsoleta (outra aba moveu/trocou de andar): não executa
  const curFloor = expedition?.currentFloor ?? S?.floor ?? 1;
  if (!player || curFloor !== c.fromFloor ||
      Math.abs(player.x - c.tx) + Math.abs(player.y - c.ty) !== 1) { render(); return; }
  if (!yes) {
    // Não moveu nem gravou; não reabre para o mesmo tile desta posição.
    cancelSuppress = { x: player?.x, y: player?.y, tx: c.tx, ty: c.ty,
      floor: c.fromFloor };
    render();
    return;
  }
  floorTransitionBusy = true;
  const done = () => { floorTransitionBusy = false; armArrivalDisarm(); };
  try {
    const p = move(c.dx, c.dy, { confirmedTransition: true });
    if (p?.finally) p.finally(done); else done();
  } catch { done(); }
}
function move(dx, dy, opts = {}) {
  const nowMs = performance.now();
  if (opts.running !== undefined) { if (opts.running) tamerRunUntil = nowMs + 450; }
  else if (nowMs - lastMoveCallAt < 280) tamerRunUntil = nowMs + 450; // teclado segurado
  lastMoveCallAt = nowMs;
  facing = dx > 0 ? "frente34" : dx < 0 ? "frente34-esq" : dy > 0 ? "frente" : "costas";
  if (floorConfirm) { joyStop(); return; } // pergunta aberta: movimento bloqueado
  // Transição já confirmada aguardando a transação: nenhum movimento
  // externo entra (tecla/toque repetidos inclusos); só a chamada interna
  // confirmada executa. O bloqueio cai no finally de answerFloorConfirm,
  // inclusive em falha de persistência (retry segue pelo fluxo existente).
  if (floorTransitionBusy && !opts.confirmedTransition) { joyStop(); return; }
  if (persistBlocked) { retryPersistBlocked(); return; }
  if (!dungeon || inBattle || !S) return;
  if (!opts.confirmedTransition && player && !S.encounter?.pending && !S.battleRun) {
    const nx = player.x + dx, ny = player.y + dy;
    if (dungeon.layoutId === "selos-floor2-v1" && nx === dungeon.exit.x && ny === dungeon.exit.y && !canUseSealExit(dungeon)) {
      const count = Object.values(dungeon.symbols || {}).filter(Boolean).length;
      toast(`Símbolos restaurados: ${count}/4. O portal permanece fechado.`);
      joyStop(); return;
    }
    // sair do tile de chegada rearma a passagem; sair da posição do
    // "Não" limpa a supressão (voltar a tentar pergunta de novo)
    if (arrivalDisarm && (nx !== arrivalDisarm.x || ny !== arrivalDisarm.y) &&
        player.x === arrivalDisarm.x && player.y === arrivalDisarm.y)
      arrivalDisarm = null;
    if (cancelSuppress && (player.x !== cancelSuppress.x || player.y !== cancelSuppress.y))
      cancelSuppress = null;
    const info = isWalkable(dungeon, nx, ny) ? transitionKindAt(nx, ny) : null;
    if (info) {
      const curFloor = expedition?.currentFloor ?? S.floor ?? 1;
      const disarmed = arrivalDisarm && arrivalDisarm.floor === curFloor &&
        arrivalDisarm.x === nx && arrivalDisarm.y === ny;
      const suppressed = cancelSuppress && cancelSuppress.floor === curFloor &&
        cancelSuppress.tx === nx && cancelSuppress.ty === ny &&
        cancelSuppress.x === player.x && cancelSuppress.y === player.y;
      if (disarmed || suppressed) { joyStop(); return; }
      openFloorConfirm(dx, dy, nx, ny, info);
      return; // sem movimento, sem gravação, sem troca de andar
    }
  }
  if (isSleeping(S)) {
    if (Date.now() - lastSleepNudge > 2500) blockedBySleep();
    return;
  }
  if (S.encounter?.pending || S.battleRun) { recoverPendingEncounter(); return; }
  let captured = null;
  return transact("move", () => {
    if (!dungeon || !player || inBattle || S.battleRun) return { moved: false };
    if (isSleeping(S)) { blockedBySleep(); return { moved: false }; }
    if (S.encounter?.pending) return { moved: false, recover: true };
    const nx = player.x + dx, ny = player.y + dy;
    if (dungeon.layoutId === "selos-floor2-v1" && nx === dungeon.exit.x && ny === dungeon.exit.y && !canUseSealExit(dungeon))
      return { moved: false, blockedExit: true, symbolCount: Object.values(dungeon.symbols || {}).filter(Boolean).length };
    if (!isWalkable(dungeon, nx, ny)) return { moved: false }; // colisão: nada muda
    player.x = nx; player.y = ny; // movimento válido confirmado
    discover(dungeon, nx, ny);
    for (const r of (dungeon.rooms||[])) if (nx>=r.x&&nx<r.x+r.width&&ny>=r.y&&ny<r.y+r.height) r.visited=true;
    S.energy = clamp(S.energy - 0.35); S.hunger = clamp(S.hunger - 0.2);
    const chest = dungeon.chests.find(c => !c.opened && c.x === nx && c.y === ny);
    const portal = nx === dungeon.exit.x && ny === dungeon.exit.y;
    const stairsBack = !!(expedition && expedition.currentFloor > 1 && nx === dungeon.start.x && ny === dungeon.start.y);
    const room = (dungeon.rooms||[]).find(r=>r.cx===nx&&r.cy===ny);
    const bossTile = !!(expedition && expedition.currentFloor===3 && room?.type==="boss" && expedition.boss.status!=="defeated");
    const region = regionTypeAt(dungeon, nx, ny);
    const special = !!(chest || portal || stairsBack || bossTile || room?.type==="rest" || room?.type==="mystery");
    const step = dungeon.layoutId === "selos-floor2-v1"
      ? stepSealEncounterDistance(S.encounter, S.encounterDistance, {
          region, special, transition: !!(portal || stairsBack) })
      : stepEncounter(S.encounter, { region, special });
    captured = { dx, dy, nx, ny, region, portal, stairsBack, floorChange: null,
      pressure: S.encounter.pressure, protection: S.encounter.protection,
      encounterDistance: clone(S.encounterDistance),
      chest: null, portalBonus: null, pending: null };
    if (chest && claimChest(chest)) {
      S.chestsOpened++;
      // Loot idêntico p/ toda categoria (chestReward nem recebe a
      // categoria); só o nome no log muda.
      const { coins, item, xp } = chestReward(dungeon.floor, !!S.inv.amuleto);
      captured.chest = { coins, item, xp, name: chestName(chest) };
      S.coins += coins;
      if (item) { S.inv[item] = (S.inv[item] || 0) + 1; dlog(`${chestName(chest)}! +${coins} moedas e ${ITEMS[item].name}.`); }
      else dlog(`${chestName(chest)}! +${coins} moedas.`);
      gainXp(xp);
    }
    if (room?.type === "rest") {
      if (!dungeon.events.restUsed) {
        dungeon.events.restUsed = true; room.eventState.used = true;
        const heal = Math.ceil(S.maxHp * 0.25);
        S.hp = Math.min(S.maxHp, S.hp + heal); S.energy = clamp(S.energy + 20);
        dlog(`Sala de descanso: +${heal} HP e +20 de energia. (Uma vez por expedição neste andar.)`);
      } else dlog("A sala de descanso já foi usada.");
    }
    if (room?.type === "mystery") {
      if (!dungeon.events.mysterySeen) {
        dungeon.events.mysterySeen = true; room.eventState.seen = true;
        dlog("Inscrição misteriosa: “O lume lembra quem desceu. O Vigia guarda o Santuário Esquecido.”");
      } else dlog("A inscrição continua lá, sem nada novo.");
    }
    if (bossTile) {
      expedition.boss.attempts++; expedition.boss.status = "fighting";
      const pending = createGuardianPending(region);
      captured.pending = pending; captured.pressure = 0;
      // Estado final esperado da tentativa: retry reaplica exatamente
      // isto (sem ++ de novo), mesmo após rollback do snapshot.
      captured.guardianAttempt = { encounterId: pending.id,
        attempts: expedition.boss.attempts, status: "fighting" };
      render();
      return { moved: true, encounter: true, pending };
    }
    if (stairsBack) {
      captured.portal = false; captured.advanced = true;
      const prev = expedition.currentFloor - 1;
      captured.floorChange = prev;
      saveFloorState(expedition, dungeon, player); // origem completa antes da troca
      const f = ensureFloor(expedition, prev);
      dungeon = f.dungeon; player = f.player; S.floor = prev; resetDungeonCamera();
      // chega na saída do andar anterior; sair e voltar ao portal desce de novo
      player.x = dungeon.exit.x; player.y = dungeon.exit.y; player.px = player.x; player.py = player.y;
      discover(dungeon, player.x, player.y);
      dlog(`🗝️ Vocês subiram de volta ao andar ${prev}/3. Baús, descanso e mapa descoberto continuam como deixaram.`);
      toast(`Andar ${prev}/3`);
      render();
      return { moved: true, portal: false, advanced: true };
    }
    if (portal && expedition) {
      captured.portal = false; captured.advanced = true; captured.floorChange = expedition.currentFloor + 1;
      // saída para próximo andar (1->2, 2->3); andar anterior fica salvo
      const next = expedition.currentFloor + 1;
      if (next <= 3) {
        saveFloorState(expedition, dungeon, player); // origem completa antes da troca
        const f = ensureFloor(expedition, next);
        dungeon = f.dungeon; player = f.player; S.floor = next; resetDungeonCamera();
        discover(dungeon, player.x, player.y);
        dlog(`🗝️ Andar ${next}/3 — ${DUNGEON_CONFIG.name}.${next===3 ? " O Vigia do Santuário espera no salão do chefe." : ""}`);
        toast(`Andar ${next}/3`);
      }
      render();
      return { moved: true, portal: false, advanced: true };
    }
    if (portal) {
      const bonus = claimPortal(dungeon); // uma vez só, mesmo se não puder descer
      captured.portalBonus = bonus;
      if (bonus !== null) {
        S.coins += bonus; S.floor++;
        dlog(`Portal! +${bonus} moedas de bônus. Próximo andar: ${S.floor}.`);
        toast(`Andar concluído! +${bonus} moedas.`);
      }
      render();
      return { moved: true, portal: true };
    }
    if (step.encounter) {
      const pending = createEncounterPending(region);
      captured.pending = pending;
      captured.pressure = 0;
      render();
      return { moved: true, encounter: true, pending };
    }
    render();
    return { moved: true };
  }, { after: result => {
    if (!result.ok) {
      if (captured && !result.adopted) {
        // Snapshot restaurado; intenção capturada preservada para retry
        // idêntico (passo, baú/portal/encontro), sem novo sorteio.
        persistBlocked = { kind: "move", id: captured.pending?.id || null, outcome: captured };
        toast(captured.pending
          ? "Não foi possível salvar o encontro. Toque numa seta para tentar de novo."
          : "Não foi possível salvar o movimento. Toque numa seta para tentar de novo.");
      }
      render();
      return;
    }
    if (result.value?.blockedExit) { toast(`Símbolos restaurados: ${result.value.symbolCount}/4. O portal permanece fechado.`); return; }
    if (captured?.chest) tamerActionFx = { name: "abrir-bau", token: `bau-${performance.now()}`, until: performance.now() / 1000 + 0.85 };
    if (result.value?.advanced) armArrivalDisarm();
    if (result.value?.recover) { recoverPendingEncounter(); return; }
    if (result.value?.portal) { enterDungeon(); return; }
    if (result.value?.encounter) {
      const pending = result.value.pending;
      if (verifyPersistedEncounter(result.stored, pending)) startPendingBattle(pending);
      else {
        persistBlocked = { kind: "encounter", id: pending.id, pending,
          dx, dy, region: pending.region,
          guardianAttempt: captured?.guardianAttempt || null };
        toast("Não foi possível salvar o encontro. Toque numa seta para tentar de novo.");
      }
    }
  } });
}

/* Fase 1A: pendente (id, inimigo da tabela existente, andar, região,
   posição de retorno após o movimento e molde) criado dentro da
   transação do movimento e confirmado no readback antes da batalha. */
function currentDungeonId() {
  return expedition?.dungeonId || dungeon?.dungeonId || "masmorra_inicial";
}
function createEncounterPending(region) {
  const base = pickEncounterEnemy(dungeon.floor);
  const template = buildNormalEnemyTemplate(base, {
    dungeonId: currentDungeonId(), floor: dungeon.floor, region,
    rng: Math.random, hasCharm: !!S.inv.amuleto });
  const pending = {
    id: `enc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    enemyId: base.id, enemyLevel: template.enemyLevel,
    dungeonId: template.dungeonId, floor: dungeon.floor, region,
    returnPos: { x: player.x, y: player.y }, template,
  };
  S.encounter.pending = pending;
  S.encounter.pressure = 0;
  return pending;
}
function createGuardianPending(region) {
  const template = guardianTemplate();
  const pending = { id: `boss-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`,
    enemyId: template.enemyId, enemyLevel: template.enemyLevel,
    dungeonId: currentDungeonId(), floor: 3, region, guardian: true,
    returnPos: { x: player.x, y: player.y }, template };
  S.encounter.pending = pending; S.encounter.pressure = 0;
  return pending;
}
/* Retry controlado: reaplica a intenção capturada exatamente como foi
   sorteada — mesmo encontro/resolução, sem novo sorteio, sem outro
   id/inimigo e sem consumir movimento/proteção. */
function applyGuardianAttempt(attempt) {
  if (!attempt || !expedition?.boss) return;
  // Idempotente: nunca incrementa; só eleva até o número capturado.
  expedition.boss.attempts = Math.max(expedition.boss.attempts || 0, attempt.attempts || 0);
  expedition.boss.status = "fighting";
}
function retryPersistBlocked() {
  if (!persistBlocked || !S) return Promise.resolve(false);
  const blocked = persistBlocked;
  if (blocked.kind === "move") {
    const o = blocked.outcome;
    return transact("retry-move", () => {
      if (!dungeon || !player || S.battleRun) return { ready: false, recover: true };
      if (S.encounter?.pending && S.encounter.pending.id !== o.pending?.id)
        return { ready: false, recover: true };
      const atOrigin = player.x === o.nx - o.dx && player.y === o.ny - o.dy;
      const atDest = player.x === o.nx && player.y === o.ny;
      if (!atOrigin && !atDest) return { ready: false, recover: true };
      player.x = o.nx; player.y = o.ny; player.px = o.nx; player.py = o.ny;
      if (atOrigin) { S.energy = clamp(S.energy - 0.35); S.hunger = clamp(S.hunger - 0.2); }
      S.encounter.pressure = o.pressure;
      S.encounter.protection = o.protection;
      if (o.encounterDistance) S.encounterDistance = clone(o.encounterDistance);
      if (o.chest) {
        const chest = dungeon.chests.find(c => c.x === o.nx && c.y === o.ny);
        if (chest && claimChest(chest)) {
          S.chestsOpened++;
          S.coins += o.chest.coins;
          if (o.chest.item) S.inv[o.chest.item] = (S.inv[o.chest.item] || 0) + 1;
          dlog(o.chest.item
            ? `${o.chest.name || "Baú"}! +${o.chest.coins} moedas e ${ITEMS[o.chest.item].name}.`
            : `${o.chest.name || "Baú"}! +${o.chest.coins} moedas.`);
          gainXp(o.chest.xp ?? 5);
        }
      }
      if (o.portal && !dungeon.portalClaimed) {
        claimPortal(dungeon);
        if (o.portalBonus !== null) {
          S.coins += o.portalBonus; S.floor++;
          dlog(`Portal! +${o.portalBonus} moedas de bônus. Próximo andar: ${S.floor}.`);
          toast(`Andar concluído! +${o.portalBonus} moedas.`);
        }
      }
      if (o.floorChange && expedition) {
        saveFloorState(expedition, dungeon, player); // retry: origem antes da troca
        const f = ensureFloor(expedition, o.floorChange);
        dungeon = f.dungeon; player = f.player; S.floor = o.floorChange; resetDungeonCamera();
        if (o.stairsBack) { player.x = dungeon.exit.x; player.y = dungeon.exit.y; player.px = player.x; player.py = player.y; }
        discover(dungeon, player.x, player.y);
      }
      if (o.pending) S.encounter.pending = clone(o.pending);
      if (o.guardianAttempt?.encounterId === o.pending?.id)
        applyGuardianAttempt(o.guardianAttempt);
      render();
      return { ready: true, portal: o.portal, pending: o.pending };
    }, { after: result => {
      if (result.ok && result.value?.ready) {
        persistBlocked = null;
        if (o.floorChange) armArrivalDisarm();
        if (result.value.pending) {
          if (verifyPersistedEncounter(result.stored, result.value.pending))
            startPendingBattle(result.value.pending);
          else persistBlocked = blocked;
        } else if (result.value.portal) enterDungeon();
      } else if (result.value?.recover) {
        persistBlocked = null;
        recoverPendingEncounter();
      } else if (!result.adopted) {
        toast("Ainda não foi possível salvar. Toque numa seta para tentar de novo.");
        render();
      }
    } });
  }
  if (blocked.kind === "battle-action") {
    persistBlocked = null;
    return battleAction(blocked.captured.action, blocked.captured);
  }
  if (blocked.kind === "encounter") {
    const { pending, dx = 0, dy = 0 } = blocked;
    const guardianAttempt = blocked.guardianAttempt ||
      (pending?.guardian && expedition?.boss
        ? { encounterId: pending.id, attempts: expedition.boss.attempts, status: "fighting" }
        : null);
    if (!pending) { persistBlocked = null; return Promise.resolve(false); }
    const storedNow = readStored().parsed;
    if (verifyPersistedEncounter(storedNow, pending)) {
      const bossStored = storedNow?.dungeonRun?.boss;
      const needsFix = guardianAttempt && bossStored &&
        ((bossStored.attempts || 0) < guardianAttempt.attempts || bossStored.status !== "fighting");
      if (!needsFix) {
        persistBlocked = null;
        startPendingBattle(pending);
        return Promise.resolve(true);
      }
      // Pendente já persistido: adota o existente, corrige só boss
      // (sem novo id/tentativa) e abre após confirmar a gravação.
      return transact("retry-guardian-state", () => {
        if (S.encounter?.pending?.id !== pending.id) return { ready: false, recover: true };
        applyGuardianAttempt(guardianAttempt);
        return { ready: true };
      }, { after: result => {
        if (result.ok && result.value?.ready &&
            verifyPersistedEncounter(result.stored || readStored().parsed, pending)) {
          persistBlocked = null;
          startPendingBattle(pending);
        } else if (result.value?.recover) {
          persistBlocked = null;
          recoverPendingEncounter();
        } else if (!result.adopted) {
          toast("Ainda não foi possível salvar o encontro. Toque numa seta para tentar de novo.");
          render();
        }
      } });
    }
    return transact("retry-encounter", () => {
      if (S.encounter?.pending?.id === pending.id) {
        if (guardianAttempt?.encounterId === pending.id)
          applyGuardianAttempt(guardianAttempt);
        return { ready: true };
      }
      if (S.encounter?.pending || S.battleRun) return { ready: false, recover: true };
      if (!dungeon || !player) return { ready: false };
      // Reaplica o movimento capturado sobre o estado vigente.
      player.x = pending.returnPos.x; player.y = pending.returnPos.y;
      player.px = pending.returnPos.x; player.py = pending.returnPos.y;
      S.energy = clamp(S.energy - 0.35); S.hunger = clamp(S.hunger - 0.2);
      S.encounter.pending = clone(pending);
      S.encounter.pressure = 0;
      if (guardianAttempt?.encounterId === pending.id)
        applyGuardianAttempt(guardianAttempt);
      render();
      return { ready: true };
    }, { after: result => {
      if (result.ok && result.value?.ready &&
          verifyPersistedEncounter(result.stored || readStored().parsed, pending)) {
        persistBlocked = null;
        startPendingBattle(pending);
      } else if (result.value?.recover) {
        persistBlocked = null;
        recoverPendingEncounter();
      } else if (!result.adopted) {
        toast("Ainda não foi possível salvar o encontro. Toque numa seta para tentar de novo.");
        render();
      }
    } });
  }
  // resolution: reaplica o resultado capturado uma única vez
  if (blocked.id && verifyPersistedResolution(readStored().parsed, blocked.id)) {
    persistBlocked = null;
    render();
    return Promise.resolve(true);
  }
  persistBlocked = null; // endBattle recoloca o bloqueio se falhar de novo
  return endBattle(blocked.result, blocked.captured || {});
}
function startPendingBattle(pending) {
  const t = pending.template || {};
  const foe = { alive: true, encounterId: pending.id,
    kind: { id: pending.enemyId, name: t.name, kind: t.kind, colors: t.colors } };
  switchTab("dungeon");
  return startBattle(foe, { ...clone(t), foe, encounterId: pending.id,
    enemyId: pending.enemyId, guardian: !!(pending.guardian || t.guardian),
    returnPos: clone(pending.returnPos), shakeMine: 0, shakeFoe: 0, busy: false },
    { encounterTransition: true });
}
// Reload/adoção com pendente e sem battleRun: retoma o mesmo encontro,
// somente se confirmado no armazenamento.
function recoverPendingEncounter() {
  if (!S || !dungeon) return "none";
  const pending = S.encounter?.pending || null;
  if (!pending) {
    if (inBattle && battle) { presentBattleUi(false); return "active"; }
    return "none";
  }
  const pendingId = pending.id;
  const stored = readStored().parsed;
  const busy = () => txBusy || inTx || adopting || txQueue.length > 0;
  // Resolução remota tem precedência sobre apresentar batalha ativa antiga:
  // aba atrasada nunca ressuscita combate já resolvido.
  if (stored?.encounter?.lastResolvedId === pendingId &&
      !stored.encounter?.pending && !stored.battleRun) {
    if (busy()) return "deferred";
    syncFromStorage();
    return "resolved";
  }
  if (inBattle && battle) {
    if (battle.encounterId === pendingId) {
      presentBattleUi(false);
      return "active";
    }
    return "deferred"; // batalha ativa diferente: nunca substituir
  }
  const localBattle = restoreBattle(S.battleRun, dungeon);
  if (stored?.battleRun?.encounterId === pendingId &&
      stored?.encounter?.pending?.id === pendingId &&
      !(localBattle && S.battleRun?.encounterId === pendingId)) {
    if (busy()) return "deferred";
    syncFromStorage();
    return "deferred";
  }
  if (S.battleRun?.encounterId === pendingId && localBattle) {
    switchTab("dungeon");
    startBattle(localBattle.foe, localBattle);
    return "starting";
  }
  if (S.battleRun && S.battleRun.encounterId !== pendingId) return "deferred";
  if (!verifyPersistedEncounter(stored, pending)) {
    persistBlocked = { kind: "encounter", id: pendingId, pending: clone(pending),
      dx: 0, dy: 0, region: pending.region,
      guardianAttempt: pending.guardian && expedition?.boss
        ? { encounterId: pendingId, attempts: expedition.boss.attempts, status: "fighting" }
        : null };
    toast("Não foi possível salvar o encontro. Toque numa seta para tentar de novo.");
    return "blocked";
  }
  startPendingBattle(pending);
  return "starting";
}

/* ---------- batalha ---------- */
/* Apresentação idempotente por encounterId: chamar de novo para a mesma
   batalha só garante modal/título/botões visíveis, sem repetir transição,
   sorteio ou gravação. É o que faz cada aba convergir para a batalha
   persistida mesmo quando uma adoção escondeu o modal no meio do caminho. */
function presentBattleUi(encounterTransition) {
  uiEffect(() => {
    if (!battle) return;
    $("#battle-title").textContent = isVigiaBattle()
      ? `${VIGIA_NAME} protege o Santuário Esquecido!`
      : `Um ${battle.name} selvagem bloqueia o caminho!`;
    $("#battle-modal").classList.remove("hidden");
    renderLogNow("battle");
    if (encounterTransition) showEncounterTransition(battle.name, battle.enemyId);
    else renderBattleNow();
  });
}
function startBattle(foe, saved = null, opts = {}) {
  let prepared = null;
  return transact("start-battle", () => {
    if (!S || !dungeon) return { started: false };
    // Revalida sobre o estado vigente: batalha já resolvida em outra aba
    // não reabre; pendente diferente do pretendido não é substituído.
    const encounterId = saved?.encounterId || foe.encounterId || null;
    if (encounterId && S.encounter?.lastResolvedId === encounterId)
      return { started: false, resolved: true };
    if (encounterId && S.encounter?.pending && S.encounter.pending.id !== encounterId)
      return { started: false, recover: true };
    if (inBattle && battle && battle.encounterId === encounterId) {
      presentBattleUi(false); // já em batalha: só garante o modal visível
      return { started: true, already: true };
    }
    inBattle = true;
    if (saved) {
      battle = saved; // retomada: mesmo inimigo, mesmos HPs
    } else {
      const base = foe.kind;
      battle = { foe, shakeMine: 0, shakeFoe: 0, busy: false,
        ...buildNormalEnemyTemplate(base, { dungeonId: currentDungeonId(),
          floor: dungeon.floor, region: regionTypeAt(dungeon, player?.x, player?.y),
          rng: Math.random, hasCharm: !!S.inv.amuleto }) };
    }
    battle.encounterId = battle.encounterId || foe.encounterId || null;
    battle.returnPos = battle.returnPos || foe.returnPos || null;
    if (battle.guardian || battle.enemyId === "guardiao_cripta") {
      battle.guardian = true;
      battle.name = VIGIA_NAME; battle.kind = "vigia";
      normalizeBossBattle(battle); // máquina de estados (save antigo migra)
      ensureVigiaSprites(battle.form); // lazy: só a forma atual
      vigiaBattleAnimator.play(vigiaIdleAnim(battle.form), { now: performance.now(), force: true });
    }
    if (!saved) {
      clearLog("battle");
      blog(`⚔️ ${S.name} (Nv.${S.level}) contra ${battle.name} do andar ${dungeon.floor}.`);
    } else if (!normalizeLogs().battle.length) {
      blog(`⚔️ A batalha continua: ${S.name} contra ${battle.name} do andar ${dungeon.floor}.`);
    }
    prepared = battle;
    // Encontro novo: a transição cobre a tela e a batalha abre embaixo
    // dela (persistência/turnos intactos). Retomada não repete a cena.
    presentBattleUi(!!opts.encounterTransition);
    renderBattle();
    return { started: true, saved: !!saved };
  }, { after: result => {
    if (!result.ok) {
      const pending = S?.encounter?.pending;
      if (pending) {
        persistBlocked = { kind: "encounter", id: pending.id, pending: clone(pending),
          dx: 0, dy: 0, region: pending.region };
        toast("Não foi possível salvar a batalha. Toque numa seta para tentar de novo.");
      }
      render();
      return;
    }
    if (result.value?.recover) { recoverPendingEncounter(); return; }
    if (!result.value?.started || result.value.already || !battle) { render(); return; }
    // Retomada consistente: golpe fatal já dado resolve sem resposta;
    // resposta pendente executa uma vez antes de liberar os controles.
    if (isVigiaBattle() && ["NORMAL_DEFEATED","TRANSFORMATION"].includes(bossStateOf(battle)))
      startVigiaTransformation(); // reload no meio: retoma, nunca regride
    else if (battle.hp <= 0) scheduleVigiaDefeatOrWin();
    else if (S.hp <= 0) endBattle("lose");
    else if (battle.phase === "enemy-pending") setTimeout(foeTurn, 350);
    else if (battle.phase === "flee-pending") setTimeout(() => endBattle("flee"), 500);
  } });
}
function renderBattleNow() {
  if (!S || !battle) return;
  $("#battle-mine-name").textContent = `${S.name} · Nv.${S.level}`;
  $("#battle-foe-name").textContent = battle.enemyLevel ? `${battle.name} · Nv. ${battle.enemyLevel}` : battle.name;
  $("#battle-mine-fill").style.width = `${clamp(S.hp / S.maxHp * 100)}%`;
  $("#battle-foe-fill").style.width = `${clamp(battle.hp / battle.maxHp * 100)}%`;
  $("#battle-mine-text").innerHTML = `${ico("icon_heart")} ${Math.ceil(S.hp)}/${S.maxHp} · ${ico("icon_potion")} poções: ${S.inv.pocao || 0}`;
  $("#battle-foe-text").innerHTML = `${ico("icon_heart")} ${Math.ceil(battle.hp)}/${battle.maxHp}`;
  document.querySelectorAll("[data-battle]").forEach(b => b.disabled =
    battle.busy || encounterFxActive || vigiaTransforming || bossCommandsLocked(battle));
}
/* Vigia duas fases (Prompt Mestre §6): HP Normal zerado NÃO é vitória.
   NORMAL_DEFEATED -> TRANSFORMATION (persistido antes da animação) ->
   RAGE_ACTIVE (transação ao fim dos 10 quadros) -> só então vitória.
   Reload no meio retoma a transformação; estado nunca regride. */
async function startVigiaTransformation() {
  if (!isVigiaBattle() || vigiaTransforming) return false;
  if (!["NORMAL_DEFEATED","TRANSFORMATION"].includes(bossStateOf(battle))) return false;
  vigiaTransforming = true; renderBattleNow();
  // Persiste TRANSFORMATION antes de apresentar (lógica != animação).
  const begun = await transact("vigia-transform-begin", () => {
    if (!isVigiaBattle()) return { begun: false };
    if (bossStateOf(battle) === "NORMAL_DEFEATED") beginTransformation(battle);
    return { begun: bossStateOf(battle) === "TRANSFORMATION" };
  });
  if (!begun.ok || !begun.value?.begun || !isVigiaBattle()) {
    vigiaTransforming = false; renderBattleNow(); return false;
  }
  const [okT, okR] = await Promise.all([
    ensureVigiaSprites("transformacao"), ensureVigiaSprites("rage")]);
  if (!okT || !okR || !isVigiaBattle()) {
    // Sem arte: conclui logicamente mesmo assim (nunca trava/vence antes).
    return finishVigiaTransformation();
  }
  blog("O Vigia caiu… mas o núcleo sobrecarrega e a armadura racha por dentro!");
  const played = vigiaBattleAnimator.play("transformacao", {
    now: performance.now(), force: true,
    onEnd: () => finishVigiaTransformation(),
  });
  if (!played) return finishVigiaTransformation();
  return true;
}
function finishVigiaTransformation() {
  return transact("vigia-transform", () => {
    if (!isVigiaBattle()) return { transformed: false };
    const ok = completeTransformation(battle);
    if (ok) blog(`${VIGIA_NAME} entrou em Rage Mode! A batalha continua!`);
    renderBattle();
    return { transformed: ok };
  }, { after: tx => {
    vigiaTransforming = false;
    if (tx.ok && tx.value?.transformed)
      vigiaBattleAnimator.play(vigiaIdleAnim("rage"), { now: performance.now(), force: true });
    renderBattleNow();
  } });
}
/* HP do chefe zerado: Normal -> transformação; Rage -> vitória final. */
function scheduleVigiaDefeatOrWin() {
  if (!isVigiaBattle()) { endBattle("win"); return; }
  const outcome = onBossHpDepleted(battle);
  if (outcome === "transform") {
    // Persiste NORMAL_DEFEATED já (reload não volta a Normal nem vence).
    transact("vigia-normal-defeated", () => ({ state: bossStateOf(battle) }),
      { after: () => startVigiaTransformation() });
    renderBattleNow();
    return;
  }
  if (outcome === "final" || bossStateOf(battle) === "FINAL_DEFEATED") {
    endBattle("win"); return;
  }
  if (["NORMAL_DEFEATED","TRANSFORMATION"].includes(bossStateOf(battle)))
    startVigiaTransformation();
}
/* Resolução como intenção transacional: dentro do lock, se outra
   instância já resolveu o mesmo encounterId, adota e sai sem efeitos.
   Recompensa/penalidade/proteção/retorno gravam na mesma escrita.
   Falha de gravação restaura o snapshot e preserva a intenção capturada
   (resultado + sorteio da fruta) para retry sem re-sortear. */
function endBattle(result, captured = {}) {
  if (!battle || battle.ended) return Promise.resolve(false);
  // Chefe: vitória antes da derrota Rage é impossível por qualquer caminho.
  if (result === "win" && isVigiaBattle() && bossStateOf(battle) !== "FINAL_DEFEATED") {
    scheduleVigiaDefeatOrWin(); return Promise.resolve(false);
  }
  const modalEl = $("#battle-modal");
  const encounterId = battle.encounterId ||
    (S.encounter?.pending && S.encounter.pending.id) || null;
  return transact("resolve-battle", () => {
    if (!battle || battle.ended) return { resolved: false };
    S.encounter = normalizeEncounter(S.encounter);
    if (encounterId && S.encounter.lastResolvedId === encounterId) {
      // Outra aba já resolveu (ex.: dissolução do Vigia nas duas):
      // adota o fim, fecha o modal local, sem recompensa duplicada.
      return { resolved: false, already: true };
    }
    // V45.1: encontro do chefe já resolvido (mesmo antigo, fora do
    // lastResolvedId) nunca reprocessa: sem XP/ouro/itens/pedra/wins.
    if (result === "win" && encounterId &&
        (battle.guardian || battle.enemyId === "guardiao_cripta") &&
        bossProgressOf(S).resolvedEncounterIds.includes(encounterId))
      return { resolved: false, already: true };
    const returnPos = battle.returnPos ||
      (S.encounter.pending && S.encounter.pending.returnPos) || null;
    if (!claimEncounterResolution(S.encounter, encounterId))
      return { resolved: false, already: true };
    battle.ended = true;
    inBattle = false;
    S.battleRun = null;
    let leaveMsg = null;
    if (result === "win") {
      battle.foe.alive = false; S.wins++;
      S.bond = clamp(S.bond + 3); S.happy = clamp(S.happy + 6);
      if (battle.guardian || battle.enemyId === "guardiao_cripta") {
        // Recompensa atômica única (ouro/XP/itens/pedra 10%): rolagens
        // capturadas p/ retry, persistidas por encounterId nesta escrita.
        if (captured.bossRolls === undefined)
          captured.bossRolls = { stone: Math.random(), items: [Math.random(), Math.random(), Math.random()] };
        const force = !!S.devForceStoneDrop;
        if (force) delete S.devForceStoneDrop;
        const r = resolveBossRewards(S, battle, captured.bossRolls, { forceStone: force });
        if (r.resolved) {
          gainXp(r.result.xp);
          claimCompletion(expedition); // status da expedição (sem recompensa dupla)
          const itemTxt = Object.entries(r.result.items)
            .map(([id, n]) => `${n}x ${ITEMS[id]?.name || id}`).join(", ");
          dlog(`Vitória sobre ${battle.name}! +${r.result.coins} moedas, +${r.result.xp} XP${itemTxt ? `, ${itemTxt}` : ""}.`);
          if (r.result.stone) {
            ensureVigiaSprites("pedra");
            dlog("◆ O Vigia se dissolveu e deixou uma Spectral Mystical Stone!");
            leaveMsg = "Você derrotou o Vigia do Santuário e obteve a Spectral Mystical Stone! Use na mochila para eclodir o bebê do guardião.";
          } else {
            dlog("O Vigia se dissolveu sem deixar a pedra desta vez.");
            leaveMsg = `Você derrotou o Vigia do Santuário e concluiu o ${DUNGEON_CONFIG.name}!`;
          }
        }
      } else {
        S.coins += battle.coins; gainXp(battle.xp);
        dlog(`Vitória sobre ${battle.name}! +${battle.coins} moedas, +${battle.xp} XP.`);
        if (captured.fruit === undefined) captured.fruit = Math.random() < 0.3;
        if (captured.fruit) { S.inv.fruta = (S.inv.fruta || 0) + 1; dlog("A sombra derrubou uma Fruta da Penumbra."); }
      }
      if (returnPos && player) { player.x = returnPos.x; player.y = returnPos.y; player.px = returnPos.x; player.py = returnPos.y; }
    } else if (result === "flee") {
      if ((battle.guardian || battle.enemyId === "guardiao_cripta") && expedition) expedition.boss.status = "pending";
      dlog(`🏃 Vocês recuaram do ${battle.name}.`);
      if (returnPos && player) { player.x = returnPos.x; player.y = returnPos.y; player.px = returnPos.x; player.py = returnPos.y; }
      else returnToFloorStart(dungeon, player);
    } else if (result === "lose") {
      if ((battle.guardian || battle.enemyId === "guardiao_cripta") && expedition) expedition.boss.status = "pending";
      returnToFloorStart(dungeon, player); // derrota: fluxo existente preservado
      S.hp = Math.max(1, Math.ceil(S.maxHp * 0.25)); S.happy = clamp(S.happy - 15);
      const lost = Math.min(S.coins, 20); S.coins -= lost;
      leaveMsg = `${S.name} desmaiou e acordou no lar. Perdeu ${lost} moedas. Descanse e tente de novo.`;
    }
    battle = null;
    uiEffect(() => $("#battle-modal").classList.add("hidden"));
    render();
    return { resolved: true, leaveMsg };
  }, { after: tx => {
    if (tx.ok && tx.value?.already) {
      // Resolução remota adotada: fecha a apresentação local (fora da
      // transação, senão o rollback sem mudança descartaria o efeito).
      battle = null; inBattle = false; vigiaDefeatUntil = 0;
      modalEl?.classList.add("hidden");
      render();
      return;
    }
    if (!tx.ok) {
      if (!tx.adopted) {
        persistBlocked = { kind: "resolution", id: encounterId, result, captured };
        inBattle = false; // modal fecha; retry pela seta reaplica a intenção
        $("#battle-modal").classList.add("hidden");
        toast("Não foi possível salvar o resultado da batalha. Toque numa seta para tentar de novo.");
      }
      render();
      return;
    }
    if (tx.value?.leaveMsg) leaveDungeon(tx.value.leaveMsg);
    else render();
  } });
}
function foeTurn(captured = null) {
  if (!battle || battle.ended) return Promise.resolve(false);
  return transact("foe-turn", () => {
    if (!battle || battle.ended) return { acted: false };
    if (bossCommandsLocked(battle)) return { acted: false }; // transformando: ninguém ataca
    if (battle.hp <= 0) return { acted: false, win: true };
    let r;
    if (captured) {
      // Retry com o dano já sorteado: consome a pendência e aplica o mesmo valor.
      if (battle.phase !== "enemy-pending") return { acted: false };
      setBattlePhase(battle, "player");
      S.hp -= captured.dmg;
      r = { acted: true, ...captured };
    } else {
      r = applyEnemyTurn(battle, S); // resposta pendente: dano uma vez só
      if (r.acted) captured = { dmg: r.dmg, crit: r.crit };
    }
    if (!r.acted) return { acted: false };
    battle.shakeMine = 1;
    blog(`${battle.name} ataca: ${r.dmg} de dano${r.crit ? " CRÍTICO!" : ""}.`);
    if (S.hp <= 0) { S.hp = 0; battle.busy = true; }
    renderBattle();
    return { acted: true, defeated: S.hp <= 0 };
  }, { after: tx => {
    if (!tx.ok) {
      if (!tx.adopted && captured) setTimeout(() => foeTurn(captured), 1200);
      return;
    }
    setBattleFx("foe", "ataque", 0.7); setBattleFx("mine", "dor", 0.7);
    if (tx.value?.win) scheduleVigiaDefeatOrWin();
    else if (tx.value?.defeated) setTimeout(() => endBattle("lose"), 700);
  } });
}
function battleAction(action, captured = null) {
  if (persistBlocked?.kind === "battle-action" && !captured) {
    const blocked = persistBlocked;
    persistBlocked = null;
    return battleAction(blocked.captured.action, blocked.captured);
  }
  if (!battle || battle.busy || battle.phase !== "player" || vigiaTransforming || bossCommandsLocked(battle)) return Promise.resolve(false);
  const encounterId = battle.encounterId;
  return transact("battle-action", () => {
    if (!battle || battle.ended || battle.phase !== "player" ||
        battle.encounterId !== encounterId) return { acted: false };
    const invalid = msg => {
      blog(msg); setBattlePhase(battle, "player"); battle.busy = false;
      renderBattle();
      return { acted: false, invalid: true };
    };
    if (captured) {
      // Retry idêntico: mesmo dano/cura/fuga já sorteados, sem re-sortear.
      if (captured.action === "attack" || captured.action === "skill") {
        if (captured.action === "skill") S.energy = clamp(S.energy - 12);
        battle.hp -= captured.dmg;
        battle.shakeFoe = 1;
        blog(captured.action === "skill"
          ? `✨ ${line().skill}! ${captured.dmg} de dano${captured.crit ? " CRÍTICO!" : ""}.`
          : `⚔️ ${S.name} ataca: ${captured.dmg} de dano${captured.crit ? " CRÍTICO!" : ""}.`);
        setBattlePhase(battle, "enemy-pending");
      } else if (captured.action === "potion") {
        const r = applyItemUse(S, "pocao");
        if (!r.ok) return invalid("🧪 Sem poções na mochila!");
        blog("🧪 Poção de Lume: +40 de vida.");
        setBattlePhase(battle, "enemy-pending");
      } else if (captured.action === "flee") {
        blog(captured.fleeSuccess ? "🏃 Fugiram!" : "🏃 Não conseguiu fugir!");
        setBattlePhase(battle, captured.fleeSuccess ? "flee-pending" : "enemy-pending");
      }
      renderBattle();
      return { acted: true, next: captured.next };
    }
    if (action === "attack" || action === "skill") {
      lastBattleAction = action;
      if (action === "skill" && S.energy < 12) return invalid("Sem energia para a habilidade!");
      if (action === "skill") S.energy = clamp(S.energy - 12);
      const { dmg, crit } = applyPlayerAttack(battle, S.atk, action === "skill" ? 1.65 : 1);
      captured = { action, dmg, crit, next: "foe" };
      battle.shakeFoe = 1;
      blog(action === "skill"
        ? `✨ ${line().skill}! ${dmg} de dano${crit ? " CRÍTICO!" : ""}.`
        : `⚔️ ${S.name} ataca: ${dmg} de dano${crit ? " CRÍTICO!" : ""}.`);
      setBattlePhase(battle, "enemy-pending");
      renderBattle();
      return { acted: true, next: "foe" };
    }
    if (action === "potion") {
      const r = applyItemUse(S, "pocao");
      if (!r.ok) return invalid(r.reason === "full-hp"
        ? "🧪 A vida já está cheia — guarda a poção."
        : "🧪 Sem poções na mochila!");
      captured = { action, next: "foe" };
      blog("🧪 Poção de Lume: +40 de vida.");
      setBattlePhase(battle, "enemy-pending");
      renderBattle();
      return { acted: true, next: "foe" };
    }
    if (action === "flee") {
      const chance = clamp(0.45 + (S.spd - battle.spd) * 0.04, 0.15, 0.9);
      const fleeSuccess = Math.random() < chance;
      captured = { action, fleeSuccess, next: fleeSuccess ? "flee" : "foe" };
      blog(fleeSuccess ? "🏃 Fugiram!" : "🏃 Não conseguiu fugir!");
      setBattlePhase(battle, fleeSuccess ? "flee-pending" : "enemy-pending");
      renderBattle();
      return { acted: true, next: captured.next };
    }
    return { acted: false };
  }, { after: tx => {
    if (!tx.ok) {
      if (captured && !tx.adopted) {
        persistBlocked = { kind: "battle-action", id: encounterId, captured };
        toast("Não foi possível salvar a ação. Toque num botão da batalha para tentar de novo.");
      }
      render();
      return;
    }
    if (captured?.action === "attack") { setBattleFx("mine", "ataque", 0.7); setBattleFx("foe", "dor", 0.7); }
    else if (captured?.action === "skill") { setBattleFx("mine", "especial", 0.85); setBattleFx("foe", "dor", 0.85); }
    else if (captured?.action === "potion") setBattleFx("mine", "feliz", 0.8);
    else if (captured?.action === "flee") setBattleFx("mine", captured.fleeSuccess ? "fuga" : "dor", 0.7);
    if (tx.value?.next === "foe") setTimeout(foeTurn, 650);
    else if (tx.value?.next === "flee") setTimeout(() => endBattle("flee"), 500);
  } });
}

/* ---------- telas / abas ---------- */
const SCREENS = ["home", "dungeon", "shop", "menu", "status", "story", "settings", "dev", "companions"];
function switchTabNow(name) {
  if (name === "dungeon" && S && isSleeping(S) && !inBattle) { blockedBySleep(); return; }
  applyTab(name);
}
function applyTabNow(name) {
  const navName = ["status", "story", "settings", "dev", "companions"].includes(name) ? "menu" : name;
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === navName));
  for (const n of SCREENS)
    $(`#tab-${n}`).classList.toggle("hidden", n !== name);
}
function showGameNow(greet = true) {
  $("#starter-screen").classList.add("hidden");
  $("#game-screen").classList.remove("hidden");
  if (greet) sayPhrase("greet");
  render();
}
let starterChoice = LINES[0].id;
const STARTER_ICON = { brumim: "🌑", cinzarel: "🦊", vazino: "🪆" };
function showStarter() {
  $("#game-screen").classList.add("hidden");
  $("#starter-screen").classList.remove("hidden");
  const list = $("#starter-list");
  list.innerHTML = "";
  for (const l of LINES.filter(x => !x.unlockOnly)) {
    const btn = document.createElement("button");
    btn.className = "starter" + (l.id === starterChoice ? " selected" : "");
    btn.type = "button"; btn.dataset.line = l.id;
    btn.innerHTML = `<span>${STARTER_ICON[l.id] || "👾"}</span>${l.stages[0].name}`;
    btn.addEventListener("click", () => {
      starterChoice = l.id;
      list.querySelectorAll(".starter").forEach(x => x.classList.toggle("selected", x === btn));
      renderStarterInfo();
    });
    list.appendChild(btn);
  }
  renderStarterInfo();
  $("#start-btn").disabled = !locksAvailable;
  showLocksWarning();
  $("#start-btn").onclick = () => {
    const lineId = starterChoice, name = $("#monster-name").value.trim();
    // Criação somente após reconhecer o estado apagado (tombstone) ou a
    // ausência de save; se outra aba já criou, adota o dela.
    return transact("create", () => {
      S = newGame(lineId, name);
      S._generation = knownGeneration;
      dungeon = null; player = null; inBattle = false; battle = null;
      showGame();
      toast(`🎉 ${S.name} agora é seu companheiro! Alimente, brinque, treine — depois explore a masmorra.`);
      return { created: true };
    }, { kind: "create", after: result => { if (!result.ok && !S) showStarter(); } });
  };
}
function renderStarterInfo() {
  const l = LINES.find(x => x.id === starterChoice);
  $("#starter-info").innerHTML =
    `<strong>${l.stages[0].name}</strong> <span class="chip">${l.stages[0].title}</span>
     <p>${l.stages[0].desc}</p>
     <p>${ico("icon_heart")} ${l.base.hp} · ⚔️${l.base.atk} 🛡️${l.base.def} 💨${l.base.spd} · Evolui: ${l.stages.map(x => x.name).join(" → ")}</p>`;
}

/* ---------- laço de animação ---------- */
function fitCanvas(cv) {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(200, Math.round(r.width * dpr));
  const h = Math.max(200, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}
function frame(now) {
  const t = now / 1000;
  if (!$("#starter-screen").classList.contains("hidden")) {
    const sc = $("#starter-canvas"), sctx = sc.getContext("2d");
    fitCanvas(sc);
    drawHomeScene(sctx, sc.width, sc.height, t);
    const l = LINES.find(x => x.id === starterChoice);
    const size = Math.min(sc.width * 0.78, sc.height * 0.6);
    if (!drawSprite(sctx, angleKey(CHAR_BY_KIND[l.kind], "frente34") || OW_BY_KIND[l.kind], sc.width / 2, sc.height * 0.80, size * 0.92, { t, bob: size * 0.02, float: FLOAT_KINDS.has(l.kind), breathe: 1, lean: Math.sin(t * 1.8) * 0.02 }))
      drawMonster(sctx, sc.width / 2, sc.height * 0.80, size,
        { kind: l.kind, colors: l.colors, stage: 0, t, mood: "happy", pose: "play" });
  }
  if (S && !$("#game-screen").classList.contains("hidden")) {
    // Tick de 1s como intenção: só grava com mudança material (inteiro
    // exibido, cocô, acordar). Sem mudança, rollback — nenhum estado
    // sujo fora da transação e nenhuma revisão por rotina.
    if (now - lastTick >= 1000) {
      lastTick = now;
      if (locksAvailable && !txBusy && !txQueue.length) {
        transact("tick", () => {
          const before = { hunger: Math.floor(S.hunger), happy: Math.floor(S.happy),
            energy: Math.floor(S.energy), clean: Math.floor(S.clean),
            bond: Math.floor(S.bond), hp: Math.ceil(S.hp), poops: S.poops,
            sleeping: !!S.sleep };
          const { woke } = applyElapsed(S, Date.now(), () => 1);
          const material = woke || before.sleeping !== !!S.sleep ||
            before.poops !== S.poops || before.hp !== Math.ceil(S.hp) ||
            before.hunger !== Math.floor(S.hunger) || before.happy !== Math.floor(S.happy) ||
            before.energy !== Math.floor(S.energy) || before.clean !== Math.floor(S.clean) ||
            before.bond !== Math.floor(S.bond);
          if (!material) return { rollback: true, reason: "tick-no-change", woke: false };
          if (woke) sayPhrase("wake_full");
          render();
          return { woke };
        }, { quiet: true, after: () => nudgeNeeds() });
      } else nudgeNeeds();
    }
    const m = isSleeping(S) ? "sleep"
      : performance.now() < moodUntil ? mood
      : S.hunger < 20 || S.happy < 20 || S.clean < 20 || S.poops >= 2 ? "sad"
      : S.energy < 15 ? "sleep" : "ok";
    const activePose = performance.now() < poseUntil ? pose : null;
    const hc = $("#home-canvas"), hctx = hc.getContext("2d");
    fitCanvas(hc);
    drawHomeScene(hctx, hc.width, hc.height, t);
    const groundY = hc.height * 0.90;
    const monsterSize = Math.min(hc.width * 0.82, hc.height * 0.74);
    // cocôs espalhados no chão
    const poopSpots = [[0.16, 0.915], [0.84, 0.905], [0.68, 0.93]];
    for (let i = 0; i < Math.min(S.poops, 3); i++)
      drawPoop(hctx, hc.width * poopSpots[i][0], hc.height * poopSpots[i][1], monsterSize * 0.34, t + i * 2);
    const homeChar = CHAR_BY_KIND[monsterArt().kind];
    const moodPose = m === "happy" ? poseKey(homeChar, "feliz")
      : m === "sad" ? poseKey(homeChar, "dor") : null;
    const homeKey = moodPose?.startsWith("pose_") ? moodPose
      : angleKey(homeChar, "frente34");
    // Idle/ação no lar: respiração sempre; carinho e brincar pulam,
    // comer acena, banho/limpar balançam, treinar avança, triste murcha.
    const homeBounce = activePose === "pet" || activePose === "play" || m === "happy"
      ? Math.abs(Math.sin(t * 6.5)) * monsterSize * 0.045 : 0;
    const homeLean = activePose === "eat" ? Math.sin(t * 7) * 0.05
      : activePose === "bath" || activePose === "clean" ? Math.sin(t * 5) * 0.07
      : activePose === "train" ? 0.09 + Math.sin(t * 9) * 0.04
      : m === "sad" ? 0.05 : m === "sleep" ? Math.sin(t * 1.2) * 0.025
      : Math.sin(t * 1.8) * 0.018;
    let vigiaHomeDrawn = false;
    if (isVigiaLine() && activePose !== "evolve") {
      ensurePlayerSprites();
      const group = m === "sleep" ? "sleep" : activePose === "pet" ? "affection"
        : activePose === "train" ? "attack" : m === "happy" ? "happy"
        : m === "sad" ? "hurt" : "idle";
      playerAnimator.play(lineageAnim(S.stage, group), { now: performance.now() });
      vigiaHomeDrawn = playerAnimator.draw(hctx, hc.width / 2, groundY - homeBounce,
        monsterSize * (0.72 + S.stage * 0.1), { now: performance.now() });
    }
    if (!vigiaHomeDrawn && (activePose === "evolve" || !drawSprite(hctx, homeKey || OW_BY_KIND[monsterArt().kind], hc.width / 2, groundY - homeBounce,
        monsterSize * 0.94 * bgScale(S.stage) * (1 + S.stage * 0.18),
        { t, bob: monsterSize * 0.015, float: FLOAT_KINDS.has(monsterArt().kind),
          breathe: m === "sleep" ? 1.5 : 1, lean: homeLean,
          glow: activePose === "pet" ? "#ff7a9c" : null })))
      drawMonster(hctx, hc.width / 2, groundY, monsterSize, { ...monsterArt(), t, mood: m, pose: activePose });
    // V49: Tamer escolhido no lar, ao lado do monstro (idle de frente,
    // respiração compensada). Carregando: simplesmente não desenha.
    homeTamerAnimator.setGenero(S.tamer);
    homeTamerAnimator.play(activePose === "pet" ? "examinar" : "idle-frente",
      { now: performance.now(), token: activePose === "pet" ? `pet-${poseUntil}` : null });
    // V49.1: dupla — criatura foco, Tamer lateral, menor (55%) e
    // separado; x acompanha largura sem colar em tela estreita.
    homeTamerAnimator.draw(hctx,
      Math.max(hc.width * 0.13, hc.width / 2 - monsterSize * 0.62),
      groundY - tamerBobPx("idle", "frente", t, monsterSize * 0.2),
      tamerTargetHeight("lar", monsterSize * 0.94), { now: performance.now() });
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      p.x += p.vx * 0.016; p.y += p.vy * 0.016; p.vy -= 0.0012; p.life -= 0.012;
      hctx.globalAlpha = clamp(p.life, 0, 1);
      hctx.font = `${Math.max(20, hc.width * 0.055)}px system-ui`;
      const icon = { heart: "💗", star: "⭐", bubble: "🫧", sparkle: "✨" }[p.kind] || "⭐";
      hctx.fillText(icon, p.x * hc.width, p.y * hc.height);
    }
    hctx.globalAlpha = 1;

    if (dungeon && player) {
      // interpolação suave do movimento
      for (const e of [player]) {
        e.px += (e.x - e.px) * 0.22; e.py += (e.y - e.py) * 0.22;
      }
      const dc = $("#dungeon-canvas");
      drawDungeon(dc.getContext("2d"), dungeon, player, monsterArt(), [], t, facing,
        { bossStatus: expedition?.boss?.status || null,
          bossForm: battle?.form || "normal",
          tamer: S.tamer, running: performance.now() < tamerRunUntil,
          tamerAction: tamerActionFx,
          minimapCtx: (() => { const mc = $("#minimap-canvas");
            return mc && !mc.classList.contains("hidden") ? mc.getContext("2d") : null; })() });
    }
    if (inBattle && battle) {
      const bc = $("#battle-canvas"), bctx = bc.getContext("2d");
      drawArena(bctx, bc.width, bc.height);
      battle.shakeMine *= 0.9; battle.shakeFoe *= 0.9;
      const bh = Math.min(bc.height * 0.62, 230);
      const ground = bc.height * 0.92;
      // Batalha em 3/4 se encarando (nunca perfil completo): a vista
      // frente34 olha para a direita — nosso lado sem espelhar, inimigo
      // espelhado olhando para a esquerda. Pose de ataque/dor/especial
      // quando existe; faltante usa o 3/4 com avanço/recuo/brilho.
      const fxOf = side => {
        const fx = activeBattleFx(side);
        if (!fx) return { type: null, k: 0 };
        const total = Math.max(1, fx.until - fx.started);
        const p = Math.min(1, (performance.now() - fx.started) / total);
        return { type: fx.type, k: Math.sin(p * Math.PI) }; // sobe e volta
      };
      const drawFighter = ({ char, fx, baseX, dir, flip, phase, float, fallbackKey, reg = null, side = null }) => {
        const pose = fx.type && fx.type !== "fuga" ? poseKey(char, fx.type) : null;
        const key = pose?.startsWith("pose_") ? pose : angleKey(char, "frente34");
        const lunge = fx.type === "ataque" ? dir * bh * 0.34 * fx.k
          : fx.type === "especial" ? dir * bh * 0.46 * fx.k
          : fx.type === "dor" ? -dir * bh * 0.16 * fx.k
          : fx.type === "fuga" ? -dir * bh * 0.5 * fx.k : 0;
        const lift = fx.type === "feliz" ? Math.abs(Math.sin(t * 7)) * bh * 0.07
          : fx.type === "especial" ? bh * 0.08 * fx.k : 0;
        const lean = dir * (fx.type === "ataque" ? 0.16 * fx.k
          : fx.type === "especial" ? 0.2 * fx.k
          : fx.type === "dor" ? -0.13 * fx.k
          : 0.025 + Math.sin(t * 2 + phase) * 0.015);
        const scale = fx.type === "especial" ? 1 + 0.14 * fx.k : 1;
        const hurt = fx.type === "dor" && !pose?.startsWith("pose_") ? Math.max(0.35, fx.k) : 0;
        const glow = fx.type === "especial" ? "#f5c451"
          : fx.type === "feliz" ? "#5fd68a" : null;
        const x = baseX + lunge +
          (fx.type === "dor" ? Math.sin(t * 42) * 7 * fx.k : 0);
        const poseName = { ataque: "attack", especial: "special", dor: "hurt", feliz: "happy" }[fx.type];
        const faces = (pose?.startsWith("pose_") && reg?.poseFaces?.[poseName]) || reg?.faces || FACES.RIGHT;
        const finalFlip = side ? battleFlip(faces, side) : flip;
        return drawSprite(bctx, key || fallbackKey, x, ground - lift, bh * scale,
          { flip: finalFlip, t: t + phase, bob: bh * 0.018, float, hurt,
            breathe: fx.type ? 0.35 : 1, lean, glow });
      };
      const mineFx = fxOf("mine"), foeFx = fxOf("foe");
      // V49: Tamer atrás do próprio monstro comandando a batalha.
      battleTamerAnimator.setGenero(S.tamer);
      battleTamerAnimator.play(
        mineFx.type === "ataque" ? "comandar" : mineFx.type === "especial" ? "invocar"
        : mineFx.type === "dor" ? "dano" : mineFx.type === "feliz" ? "vitoria"
        : mineFx.type === "fuga" ? "correr-esquerda" : "idle-direita",
        { now: performance.now(),
          token: mineFx.type ? `battle-${mineFx.type}-${activeBattleFx("mine")?.started}` : null });
      battleTamerAnimator.draw(bctx, bc.width * 0.07, ground,
        tamerTargetHeight("batalha", bh), { now: performance.now() });
      const mineChar = CHAR_BY_KIND[monsterArt().kind];
      let vigiaMineDrawn = false;
      if (isVigiaLine()) {
        ensurePlayerSprites();
        const group = mineFx.type === "ataque" || mineFx.type === "especial" ? "attack"
          : mineFx.type === "dor" ? "hurt" : mineFx.type === "feliz" ? "victory"
          : mineFx.type === "fuga" ? "run" : "idle";
        playerAnimator.play(lineageAnim(S.stage, group), { now: performance.now() });
        vigiaMineDrawn = playerAnimator.draw(bctx, bc.width * 0.24, ground, bh,
          { now: performance.now(), flip: group === "run" }); // fuga: corre p/ longe do inimigo
      }
      if (!vigiaMineDrawn && !drawFighter({ char: mineChar, fx: mineFx, baseX: bc.width * 0.24,
          dir: 1, flip: false, side: "left", phase: 0, float: FLOAT_KINDS.has(monsterArt().kind),
          fallbackKey: OW_BY_KIND[monsterArt().kind], reg: lineArt(S.lineId) }))
        drawMonster(bctx, bc.width * 0.24, ground, bh, { ...monsterArt(), t, mood: "ok" });
      const foeChar = CHAR_BY_ENEMY[battle.enemyId];
      let vigiaDrawn = false;
      if (isVigiaBattle()) {
        const form = battle.form === "rage" ? "rage" : "normal";
        ensureVigiaSprites(form);
        if (!vigiaTransforming && performance.now() >= vigiaDefeatUntil) {
          const state = foeFx.type === "ataque" ? "ataque"
            : foeFx.type === "especial" ? "especial"
            : foeFx.type === "dor" ? "dor"
            : foeFx.type === "feliz" ? "feliz"
            : foeFx.type === "fuga" ? "fuga" : "idle";
          const anim = vigiaBattleAnim(form, state);
          if (anim) vigiaBattleAnimator.play(anim, { now: performance.now() });
        }
        // Chefe maior que o monstro do jogador, base no mesmo chão.
        vigiaDrawn = vigiaBattleAnimator.draw(bctx, bc.width * 0.76, ground, bh * 1.22,
          { now: performance.now() });
        if (!vigiaDrawn) { // carregando/falha: silhueta, nunca outro bicho
          bctx.save();
          bctx.fillStyle = "rgba(20,23,31,.92)";
          bctx.beginPath();
          bctx.ellipse(bc.width * 0.76, ground - bh * 0.6, bh * 0.3, bh * 0.6, 0, 0, Math.PI * 2);
          bctx.fill();
          bctx.fillStyle = form === "rage" ? "#b18cff" : "#6ce5e8";
          bctx.beginPath(); bctx.arc(bc.width * 0.76, ground - bh * 0.78, 6, 0, Math.PI * 2); bctx.fill();
          bctx.restore();
          vigiaDrawn = true;
        }
      }
      if (!vigiaDrawn && !drawFighter({ char: foeChar, fx: foeFx, baseX: bc.width * 0.76,
          dir: -1, flip: true, side: "right", reg: enemyArt(battle.enemyId), phase: 2, float: FLOAT_ENEMIES.has(battle.enemyId),
          fallbackKey: OW_BY_ENEMY[battle.enemyId] })) {
        if (!drawSprite(bctx, OW_BY_ENEMY[battle.enemyId], bc.width * 0.76, ground, bh,
            { flip: battleFlip(enemyArt(battle.enemyId)?.faces || FACES.FRONT, "right"), t: t + 2, bob: bh * 0.015, float: FLOAT_ENEMIES.has(battle.enemyId), breathe: 1 })) {
          bctx.save(); bctx.translate(bc.width * 0.76, 0); bctx.scale(-1, 1); bctx.translate(-bc.width * 0.76, 0);
          drawMonster(bctx, bc.width * 0.76, ground, bh,
            { kind: battle.kind, colors: battle.colors, stage: 0, t: t + 2, mood: "sad" });
          bctx.restore();
        }
      }
      // impacto no alvo: estrela de corte enquanto a dor está ativa
      for (const [fx, x] of [[foeFx, bc.width * 0.76], [mineFx, bc.width * 0.24]]) {
        if (fx.type !== "dor" || fx.k <= 0.05) continue;
        bctx.save();
        bctx.globalAlpha = 0.85 * fx.k;
        bctx.strokeStyle = "#ffe9a3"; bctx.lineWidth = 5; bctx.lineCap = "round";
        const cy = ground - bh * 0.55, r = bh * (0.16 + 0.14 * fx.k);
        for (const a of [0.6, 2.2, 3.8, 5.4]) {
          bctx.beginPath();
          bctx.moveTo(x + Math.cos(a) * r * 0.35, cy + Math.sin(a) * r * 0.35);
          bctx.lineTo(x + Math.cos(a) * r, cy + Math.sin(a) * r);
          bctx.stroke();
        }
        bctx.restore();
      }
      bctx.fillStyle = "#fff"; bctx.font = "700 26px system-ui"; bctx.textAlign = "center";
      bctx.fillText("VS", bc.width / 2, bc.height / 2);
      bctx.textAlign = "left";
    }
  }
  requestAnimationFrame(frame);
}


/* ---------- ferramentas de teste (SÓ no endereço de teste) ---------- */
const devTools = {
  coins() { S.coins += 1000; toast("🧪 +1000 moedas"); },
  energy() { S.energy = 100; toast("🧪 Energia cheia"); },
  hp() { S.hp = S.maxHp; toast("🧪 HP cheio"); },
  needs() {
    S.hunger = S.happy = S.energy = S.clean = S.bond = 100; S.poops = 0;
    toast("🧪 Necessidades cheias");
  },
  xp() { gainXp(100); toast("🧪 +100 XP"); },
  level() { gainXp(xpNeed(S.level) - S.xp); toast(`🧪 Nível ${S.level}`); },
  evolve() {
    if (S.stage >= line().stages.length - 1) return toast("🧪 Já está no estágio final");
    evolve(true);
  },
  wake() {
    wakeUp(S); S.energy = 100;
    setMood("ok", 2); sayPhrase("wake_full");
    toast("🧪 Acordado, energia cheia");
  },
  floor() {
    if (inBattle || (S.encounter && S.encounter.pending)) return toast("🧪 Termine a batalha antes de pular o andar");
    S.floor++;
    S.dungeonRun = null; txClearDungeonRun = true;
    if (dungeon) startFloorIntent();
    toast(`🧪 Andar ${S.floor}`);
  },
  items() {
    for (const [id, it] of Object.entries(ITEMS)) {
      if (it.keyItem) continue; // gema só derrotando o Vigia
      S.inv[id] = (it.use === "toy" || it.use === "charm") ? 1 : (S.inv[id] || 0) + 5;
    }
    toast("🧪 Mochila cheia: todos os itens");
  },
  bond() { S.bond = 100; toast("🧪 Vínculo 100"); },
  pedra() { S.inv.gema_santuario = (S.inv.gema_santuario || 0) + 1; ensureVigiaSprites("pedra"); toast("🧪 Spectral Mystical Stone na mochila"); },
  forcarDrop() { S.devForceStoneDrop = true; toast(`🧪 Próxima vitória sobre o Vigia dropa a pedra (chance normal provisória: ${STONE_DROP_CHANCE * 100}%)`); },
  trocar() { const r = swapRosterMonster(S); toast(r.ok ? `🧪 Monstro ativo: ${r.name}` : "🧪 Nenhum monstro guardado (ecloda a pedra primeiro)"); ensurePlayerSprites(); },
  hatchPreview() { showHatch("Bebê do Vigia"); },
  hatchGenericPreview() { showHatch("Bebê do Vigia", "generica"); },
  evolvePreview() {
    const stages = LINES.find(l => l.id === "vigia_linhagem").stages;
    const from = isVigiaLine() ? Math.min(S.stage, 2) : 0;
    showEvolution({ kind: "vigia", lineId: "vigia_linhagem", fromStage: from, toStage: from + 1,
      color: "#6ce5e8", fromName: stages[from].name, toName: stages[from+1].name, toTitle: stages[from+1].title });
  },
  vigiaRage() {
    if (!isVigiaBattle()) return toast("🧪 Entre na batalha do Vigia (andar 3) para prévia da transformação.");
    // Prévia só visual: Rage de verdade só após derrotar a forma Normal.
    ensureVigiaSprites("transformacao").then(() =>
      vigiaBattleAnimator.play("transformacao", { now: performance.now(), force: true }));
    toast("🧪 Prévia visual — a transformação real acontece ao derrotar a forma Normal.");
  },
  wipe() {
    if (!confirm("Limpar o save de teste? Monstro, moedas e progresso serão apagados deste aparelho.")) return;
    resetSave();
  },
};

/* Efeitos de UI de uma intenção só aparecem depois do commit confirmado;
   em rollback são descartados junto com a mutação. */
const toast = (...a) => uiEffect(() => toastNow(...a));
const say = (...a) => uiEffect(() => sayNow(...a));
const burst = (...a) => uiEffect(() => burstNow(...a));
const setMood = (...a) => uiEffect(() => setMoodNow(...a));
const setPose = (...a) => uiEffect(() => setPoseNow(...a));
const renderLog = (...a) => uiEffect(() => renderLogNow(...a));
const render = (...a) => uiEffect(() => renderNow(...a));
const renderBattle = (...a) => uiEffect(() => renderBattleNow(...a));
const switchTab = (...a) => uiEffect(() => switchTabNow(...a));
const applyTab = (...a) => uiEffect(() => applyTabNow(...a));
const showGame = (...a) => uiEffect(() => showGameNow(...a));
const updateHud = (...a) => uiEffect(() => updateHudNow(...a));
const updateDungeonButton = (...a) => uiEffect(() => updateDungeonButtonNow(...a));
const playDungeonTransition = (...a) => uiEffect(() => playDungeonTransitionNow(...a));

/* Reset/wipe: marcador persistente de apagamento (tombstone) com
   geração nova, gravado sob o mesmo lock — nunca removeItem(). Outras
   abas reconhecem a geração e nenhuma ressuscita o save anterior;
   novo personagem só nasce reconhecendo o tombstone. */
function resetSave() {
  return transact("reset", () => {
    const tombstone = {
      _deleted: true,
      _generation: knownGeneration + 1,
      _rev: lastRev + 1,
      _instance: INSTANCE_ID,
      _savedAt: Date.now(),
    };
    return { tombstone };
  }, { kind: "reset", after: result => {
    if (result.ok) {
      $("#battle-modal").classList.add("hidden");
      $("#dungeon-log").innerHTML = ""; $("#battle-log").innerHTML = "";
      $("#coins").textContent = "0";
      showStarter();
    } else if (!result.adopted) {
      toast("Não foi possível apagar o progresso. Tente de novo.");
      render();
    }
  } });
}

/* ---------- eventos ---------- */
document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => switchTab(t.dataset.tab)));
document.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.goto)));
document.querySelectorAll("[data-action]").forEach(b =>
  b.addEventListener("click", () => {
    const action = b.dataset.action;
    if (action === "train") { // abrir o minigame não altera o save
      if (!locksAvailable) { showLocksWarning(); toast("Este navegador não suporta Web Locks: o jogo está em modo somente leitura e nada será salvo."); return; }
      care.train();
      return;
    }
    transact(`care-${action}`, () => { care[action](); render(); });
  }));
$("#evolve-btn").addEventListener("click", () => evolve());
$("#evolve-overlay").addEventListener("click", hideEvolution);
$("#hatch-overlay")?.addEventListener("click", hideHatch);
$("#encounter-transition").addEventListener("click", hideEncounterTransition);
$("#home-canvas").addEventListener("pointerdown", e => {
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  // só no bichinho (centro do palco), não no fundo inteiro
  if (((x - 0.5) / 0.36) ** 2 + ((y - 0.62) / 0.36) ** 2 <= 1) petMonster(x, y);
});
$("#home-canvas").addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); petMonster(); }
});
document.querySelectorAll("[data-dev]").forEach(b =>
  b.addEventListener("click", () => {
    if (b.dataset.dev === "wipe") { devTools.wipe(); return; }
    if (b.dataset.dev === "vigiaRage") { devTools.vigiaRage(); return; }
    if (["hatchPreview","hatchGenericPreview","evolvePreview"].includes(b.dataset.dev)) { devTools[b.dataset.dev](); return; }
    if (!S) return;
    transact(`dev-${b.dataset.dev}`, () => { devTools[b.dataset.dev](); render(); });
  }));
$("#enter-dungeon").addEventListener("click", () => enterDungeon());
$("#seal-interact")?.addEventListener("click", () => interactSealMirror());
$("#dungeon-canvas")?.addEventListener("pointerdown", e => {
  if (!dungeon || dungeon.layoutId !== "selos-floor2-v1" || inBattle || persistBlocked) return;
  const tile = dungeonTileAt(e.currentTarget, e.clientX, e.clientY);
  if (!tile) return;
  const target = sealMirrorAtTile(tile.x, tile.y);
  if (!target) return;
  e.preventDefault();
  interactSealMirror(tile);
});
/* Joystick virtual analógico (substitui as setas no mobile).
   Fonte única: enquanto o joystick controla, teclado é ignorado. */
let joyPointer = null, joyMode = "inativo", joyInput = null, joyRaf = null;
const joySteps = new StepAccumulator();
function joyBlocked() {
  return !dungeon || inBattle || persistBlocked || floorConfirm ||
    floorTransitionBusy || S?.encounter?.pending || S?.battleRun ||
    $("#tab-dungeon").classList.contains("hidden");
}
function joyRender() {
  const el = $("#dungeon-joystick"); if (!el) return;
  const pressed = joyPointer !== null;
  $("#joy-base").src = JOYSTICK_SPRITES[pressed ? "base-pressed" : "base-normal"];
  const knob = $("#joy-knob");
  knob.src = JOYSTICK_SPRITES[pressed ? "knob-pressed" : "knob-normal"];
  const x = pressed && joyInput ? joyInput.knobX : 0;
  const y = pressed && joyInput ? joyInput.knobY : 0;
  knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
}
function joyStop() {
  joyPointer = null; joyMode = "inativo"; joyInput = null;
  joySteps.reset();
  if (joyRaf) cancelAnimationFrame(joyRaf);
  joyRaf = null; joyRender();
}
function joyLoop(now) {
  if (joyPointer === null) return;
  if (joyBlocked()) { joyStop(); return; }
  // resolve antes de cobrar: custo segue o passo efetivo
  // (deslizamento cardinal custa 1, não √2 da entrada diagonal)
  joySteps.update(now, joyInput,
    (dx, dy, running) => { if (dx || dy) move(dx, dy, { running }); },
    (dx, dy) => (dx && dy && player && dungeon)
      ? resolveDiagonalStep(dx, dy, joyInput.dirX, joyInput.dirY,
          (ox, oy) => isWalkable(dungeon, player.x + ox, player.y + oy))
      : [dx, dy]);
  joyRaf = requestAnimationFrame(joyLoop);
}
function joyUpdate(e) {
  const el = $("#dungeon-joystick"), r = el.getBoundingClientRect();
  const radius = r.width / 2 - 14;
  joyInput = joystickInput(joyMode === "corrida" ? "corrida" : "caminhada",
    e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2), radius);
  joyMode = joyInput.mode; joyRender();
}
{
  const el = $("#dungeon-joystick");
  if (el) {
    el.addEventListener("pointerdown", e => {
      if (joyPointer !== null || joyBlocked()) return;
      e.preventDefault();
      joyPointer = e.pointerId;
      el.setPointerCapture?.(e.pointerId);
      joySteps.reset(); joyUpdate(e);
      joyRaf = requestAnimationFrame(joyLoop);
    });
    el.addEventListener("pointermove", e => {
      if (e.pointerId !== joyPointer) return;
      e.preventDefault(); joyUpdate(e);
    });
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"])
      el.addEventListener(ev, e => { if (e.pointerId === joyPointer) joyStop(); });
    el.addEventListener("contextmenu", e => e.preventDefault());
    joyRender();
  }
}
window.addEventListener("blur", joyStop);
document.addEventListener("visibilitychange", () => { if (document.hidden) joyStop(); });
$("#floor-confirm-yes")?.addEventListener("click", () => answerFloorConfirm(true));
$("#floor-confirm-no")?.addEventListener("click", () => answerFloorConfirm(false));
document.addEventListener("keydown", e => {
  if (floorConfirm) {
    if (e.key === "Enter") { e.preventDefault(); answerFloorConfirm(true); }
    else if (e.key === "Escape") { e.preventDefault(); answerFloorConfirm(false); }
    else if (e.key.startsWith("Arrow")) e.preventDefault();
    return;
  }
  if (joyPointer !== null) return; // fonte única de movimento
  if (!dungeon || $("#tab-dungeon").classList.contains("hidden")) return;
  if (e.key.toLowerCase() === "e") { e.preventDefault(); interactSealMirror(); return; }
  const map = { ArrowUp: [0,-1], w: [0,-1], ArrowDown: [0,1], s: [0,1],
                ArrowLeft: [-1,0], a: [-1,0], ArrowRight: [1,0], d: [1,0] };
  const d = map[e.key] || map[e.key.toLowerCase()];
  if (d) { e.preventDefault(); move(d[0], d[1]); }
});
$("#train-hit").addEventListener("click", hitTrain);
$("#train-cancel").addEventListener("click", closeTrain);
document.querySelectorAll("[data-battle]").forEach(b =>
  b.addEventListener("click", () => battleAction(b.dataset.battle)));
$("#story-teaser").addEventListener("click", () => {
  const el = $("#story-line");
  el.textContent = "“Dizem que a porta só abre para quem tem um monstro que confia de verdade no dono. Vínculo, sabe? Ninguém da vila conseguiu ainda…” — Dona Coruja, lojista.";
  el.classList.remove("hidden");
});
{
  document.addEventListener("click", e => {
    const btn = e.target.closest?.("[data-companion]");
    if (!btn || !S) return;
    if (inBattle) { toast("Não dá para trocar de companheiro durante a batalha."); return; }
    const idx = Number(btn.dataset.companion);
    transact("swap-companion", () => {
      const r = swapRosterMonster(S, idx);
      if (!r.ok) return { ok: false };
      render(); ensurePlayerSprites();
      toast(`Agora quem acompanha você é ${r.name}.`);
      return { ok: true, name: r.name };
    });
  });
  $("#minimap-toggle")?.addEventListener("click", () => {
    const c = $("#minimap-canvas");
    const open = c.classList.toggle("hidden") === false;
    $("#minimap-toggle").setAttribute("aria-expanded", String(open));
  });
}
for (const g of ["masculino", "feminina"]) {
  $(`#tamer-${g}`)?.addEventListener("click", () => {
    if (!S || S.tamer === g) return;
    transact("choose-tamer", () => { S.tamer = g; render();
      toast(g === "feminina" ? "Agora quem acompanha é a Tamer (ela)." : "Agora quem acompanha é o Tamer (ele).");
      return { tamer: g }; });
  });
}
$("#reset-btn").addEventListener("click", () => {
  if (!confirm("Recomeçar do zero? Seu monstro, moedas e progresso serão apagados deste aparelho.")) return;
  resetSave();
});

/* ícones estáticos do HTML: <span data-icon="icon_coin"> vira a imagem da artista */
document.querySelectorAll("[data-icon]").forEach(el => {
  const u = iconUri(el.dataset.icon);
  if (u) el.innerHTML = `<img class="ico-img ${el.dataset.iconCls || ""}" src="${u}" alt="" aria-hidden="true">`;
});

/* ---------- início ---------- */
function initGame() {
  if (gameInitialized) return;
  gameInitialized = true;
  showLocksWarning();
  S = load();
if (S) {
  const restored = restoreDungeonRun(S.dungeonRun);
  if (restored) {
    dungeon = restored.dungeon; player = restored.player;
    expedition = restored.expedition || null;
    enemyArts = [];
  }
  showGame(false);
  renderLogs();
  // Checkpoint de inicialização: confirma dentro do lock o tempo offline
  // aplicado na carga e limpa battleRun inválido, sem escrita fora de
  // transação. Só depois retoma batalha/pendente.
  transact("init", () => {
    if (S.battleRun && !(dungeon && restoreBattle(S.battleRun, dungeon)))
      S.battleRun = null;
    render();
    return { init: true };
  }, { quiet: true, after: () => {
    if (!S) return;
    const savedBattle = dungeon ? restoreBattle(S.battleRun, dungeon) : null;
    if (savedBattle) {
      switchTab("dungeon");
      startBattle(savedBattle.foe, savedBattle);
    } else recoverPendingEncounter();
  } });
  } else showStarter();
  requestAnimationFrame(frame);
}
/* D14: aba ativa única. Lock de vida inteira com nome separado do lock
   transacional (Web Lock não é reentrante). Segunda aba não inicializa,
   não grava e espera; quando a dona fecha, assume e recarrega o save. */
function acquireActiveTab() {
  if (!locksAvailable) { activeTabState = "unavailable"; initGame(); return; }
  const hold = () => new Promise(resolve => { releaseActiveTabHold = resolve; });
  const becomeOwner = async lock => {
    if (!lock) {
      activeTabState = "blocked";
      $("#other-tab-warning")?.classList.remove("hidden");
      navigator.locks.request(ACTIVE_TAB_LOCK_NAME, becomeOwner).catch(() => {});
      return;
    }
    activeTabState = "owner";
    $("#other-tab-warning")?.classList.add("hidden");
    initGame();
    await hold();
  };
  navigator.locks.request(ACTIVE_TAB_LOCK_NAME, { ifAvailable: true }, becomeOwner)
    .catch(() => { activeTabState = "unavailable"; initGame(); });
}
acquireActiveTab();
window.addEventListener("pagehide", () => { if (releaseActiveTabHold) releaseActiveTabHold(); });

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js?v=491", { updateViaCache: "none" }).then(r => r.update()).catch(() => {});
}

/* pagehide/visibilitychange NÃO escrevem: nenhuma mutação é reconhecida
   na UI antes do commit e não existe estado sujo fora de uma transação.
   Se a aba fecha no meio de uma transação, a ação não reconhecida
   simplesmente não aconteceu (o navegador libera o lock, sem lock
   órfão); depois do setItem, o estado gravado é íntegro. Checkpoint ao
   ocultar só existiria com estado sujo — por desenho, não há. */
window.addEventListener("pageshow", syncFromStorage);
window.addEventListener("storage", e => { if (e.key === SAVE_KEY) syncFromStorage(); });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) syncFromStorage();
});
