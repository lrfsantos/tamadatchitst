// Testes da correção de persistência/concorrência da Fase 1A (v27).
// A falha de gravação · B persistência confirmada · C recuperação do mesmo
// encontro · D estado remoto mais recente. E (resolução duplicada entre
// duas instâncias) vive em tests/integration-tabs.mjs (E7/E8); F é a
// suíte completa. Integração com js/app.js REAL em Node, localStorage com
// falha injetável e RNG contado. Uso: node tests/fase1a-persistencia.mjs
import assert from "node:assert";
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { verifyPersistedEncounter, verifyPersistedResolution } from "../js/rules.js";

/* ---------- puros: verificação do readback ---------- */
{
  const pending = { id: "enc-1", enemyId: "sombriza", floor: 1, region: "normal",
    returnPos: { x: 6, y: 5 }, template: { name: "Sombriza", hp: 26, coins: 12 } };
  const stored = { battleRun: null,
    encounter: { pressure: 0, protection: 0, pending: JSON.parse(JSON.stringify(pending)), lastResolvedId: null } };
  assert.equal(verifyPersistedEncounter(stored, pending), true);
  assert.equal(verifyPersistedEncounter({ ...stored, battleRun: { encounterId: "enc-1" } }, pending), false,
    "batalha já iniciada não confirma o pendente pré-batalha");
  const other = JSON.parse(JSON.stringify(stored)); other.encounter.pending.id = "enc-2";
  assert.equal(verifyPersistedEncounter(other, pending), false, "outro pending não basta");
  const pressured = JSON.parse(JSON.stringify(stored)); pressured.encounter.pressure = 8;
  assert.equal(verifyPersistedEncounter(pressured, pending), false, "pressão precisa estar zerada");
  const moved = JSON.parse(JSON.stringify(stored)); moved.encounter.pending.returnPos = { x: 7, y: 5 };
  assert.equal(verifyPersistedEncounter(moved, pending), false, "posição de retorno precisa ser a mesma");
  assert.equal(verifyPersistedResolution(
    { battleRun: null, encounter: { pressure: 0, protection: 4, pending: null, lastResolvedId: "enc-1" } },
    "enc-1"), true);
  assert.equal(verifyPersistedResolution(
    { battleRun: null, encounter: { pressure: 0, protection: 3, pending: null, lastResolvedId: "enc-1" } },
    "enc-1"), false, "proteção precisa estar armada com 4");
  console.log("persistência-puro verifyPersistedEncounter/Resolution OK");
}

/* ---------- integração com o app real ---------- */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = join(root, "tests", ".fase1a-persistencia-tmp");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
for (const f of ["data.js", "rules.js", "expedition.js", "dungeon.js", "animacao.js", "vigia.js", "tamer.js", "baus.js", "joystick.js", "sprites-joystick.js", "boss.js", "registry.js", "economy.js", "selos-layout.js", "sprites-selos.js", "app.js"]) {
  const src = readFileSync(join(root, "js", f), "utf8").replace(/\?v=\d+/g, "");
  writeFileSync(join(tmp, f), src);
}
writeFileSync(join(tmp, "art.js"), `
export const OW_BY_KIND={imp:"ow_imp",fox:"ow_fox",doll:"ow_doll",eye:"ow_eye",blob:"ow_sombra"};
export const OW_BY_ENEMY={}; export const BT_BY_ENEMY={};
export const bgScale=()=>1;
export const FLOAT_KINDS=new Set(["imp","eye","blob"]);
export const FLOAT_ENEMIES=new Set(["olhudo","sombriza","gargulino"]);
export const CHAR_BY_KIND={imp:"capuz_chifres",fox:"cachorro_fogo",doll:"boneca_pano",eye:"olho",blob:"demonio_sombra"};
export const CHAR_BY_ENEMY={}; export const DRIVE_CHARS=[];
export const poseKey=(c,p)=>c?"pose_"+c+"_"+p:null;
export const angleKey=(c,v)=>c?"ang_"+c+"_"+v:null;
export const iconUri=()=>null;
export function drawMonster(){} export function registerSprites(){} export function drawHomeScene(){}
export function drawPoop(){} export function drawSprite(){return true;}
export function drawArena(){} export function drawTexture(){}
export function floorPattern(){return null;} export function tileImg(){return null;}
`);

let timers = [];
globalThis.setTimeout = fn => { timers.push(fn); return timers.length; };
globalThis.clearTimeout = () => {};
globalThis.requestAnimationFrame = () => {};
globalThis.cancelAnimationFrame = () => {};
function flushTimers() { const t = timers; timers = []; for (const fn of t) fn(); }

const store = new Map();
let failSet = false, writeLog = [];
globalThis.localStorage = {
  getItem: k => store.has(k) ? store.get(k) : null,
  setItem: (k, v) => {
    if (failSet) throw new Error("QuotaExceededError simulado");
    store.set(k, String(v));
    try {
      const s = JSON.parse(v);
      writeLog.push({ pendingId: s.encounter?.pending?.id ?? null,
        battleId: s.battleRun?.encounterId ?? null,
        modalShown: !!els?.get("#battle-modal") &&
          !els.get("#battle-modal").classList.contains("hidden") });
    } catch {}
  },
  removeItem: k => store.delete(k),
};
globalThis.window = { addEventListener() {}, devicePixelRatio: 1 };
// Web Locks síncrono determinístico: callback roda na hora (E2 v30)
Object.defineProperty(globalThis, "navigator", { value: { locks: { request: (name, a, b) => Promise.resolve((b || a)({ name })) } }, configurable: true });
globalThis.location = { protocol: "file:" };
globalThis.confirm = () => true;

let rngQueue = [], rngDefault = 0.99, rngCalls = 0;
const realRandom = Math.random;
Math.random = () => { rngCalls++; return rngQueue.length ? rngQueue.shift() : rngDefault; };
const setRng = (queue = [], def = 0.99) => { rngQueue = [...queue]; rngDefault = def; rngCalls = 0; };

function makeEl() {
  return {
    children: [], dataset: {}, style: {}, textContent: "", innerHTML: "",
    value: "", disabled: false, scrollTop: 0, scrollHeight: 0, offsetWidth: 100,
    width: 300, height: 300, onclick: null, _listeners: {},
    classList: {
      _s: new Set(),
      add(...c) { c.forEach(x => this._s.add(x)); },
      remove(...c) { c.forEach(x => this._s.delete(x)); },
      toggle(c, force) { force ? this._s.add(c) : this._s.delete(c); },
      contains(c) { return this._s.has(c); },
    },
    setAttribute() {},
    addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); },
    appendChild(c) { this.children.push(c); },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { width: 300, height: 300 }; },
    getContext() { return new Proxy({}, { get: () => () => {}, set: () => true }); },
    click() { for (const fn of this._listeners.click || []) fn(); if (this.onclick) this.onclick(); },
  };
}
let els, battleBtns, dirBtns; const docListeners = {};
function installDom() {
  els = new Map(); battleBtns = {}; dirBtns = {}; for (const k in docListeners) delete docListeners[k];
  for (const a of ["attack", "skill", "potion", "flee"]) {
    const b = makeEl(); b.dataset.battle = a; battleBtns[a] = b;
  }
  for (const d of ["up", "down", "left", "right"]) {
    const b = makeEl(); b.dataset.dir = d; dirBtns[d] = b; b.click = () => { const k = {up:"ArrowUp",down:"ArrowDown",left:"ArrowLeft",right:"ArrowRight"}[d]; for (const fn of (docListeners.keydown || [])) fn({ key: k, preventDefault() {} }); }; 
  }
  els.set("#battle-modal", makeEl());
  els.get("#battle-modal").classList.add("hidden");
  globalThis.document = {
    hidden: false,
    querySelector(sel) { if (!els.has(sel)) els.set(sel, makeEl()); return els.get(sel); },
    querySelectorAll(sel) {
      if (sel === "[data-battle]") return Object.values(battleBtns);
      if (sel === "[data-dir]") return Object.values(dirBtns);
      return [];
    },
    createElement() { return makeEl(); },
    addEventListener(ev, fn) { (docListeners[ev] ||= []).push(fn); },
  };
}

const SAVE_KEY = "umbra-pals-test-save-v1";
const TEMPLATE = { name: "Sombriza", kind: "blob",
  colors: { body: "#1c1836", belly: "#2e2760", accent: "#8b6ff0", eye: "#ffd75e" },
  hp: 26, maxHp: 26, atk: 6, def: 3, spd: 6, xp: 14, coins: 12,
  enemyId: "sombriza", phase: "player" };
function seed({ hp = 42, coins = 100, encounter, battleRun = null, player = { x: 5, y: 5 } } = {}) {
  const grid = Array.from({ length: 15 }, () => Array(21).fill(0));
  const dungeon = { floor: 1, W: 21, H: 15, grid, start: { x: 1, y: 1 },
    exit: { x: 19, y: 13 }, chests: [], enemies: [], portalClaimed: false };
  store.set(SAVE_KEY, JSON.stringify({
    v: 1, lineId: "brumim", name: "Brumim", stage: 0, level: 1, xp: 0, coins,
    hp, maxHp: 42, atk: 9, def: 6, spd: 10,
    hunger: 80, happy: 70, energy: 90, bond: 10, clean: 85, poops: 0,
    inv: { fruta: 3, pocao: 2 }, floor: 1, wins: 0, chestsOpened: 0,
    sleep: null, lastSeenAt: Date.now(), logs: { dungeon: [], battle: [] },
    pet: { day: "", count: 0 },
    encounter: encounter || { pressure: 92, protection: 0, pending: null, lastResolvedId: null },
    dungeonRun: { dungeon, player: { ...player, px: player.x, py: player.y } },
    battleRun,
  }));
  writeLog = []; failSet = false;
}
const pendingBattle = (over = {}) => {
  const pending = { id: "enc-teste", enemyId: "sombriza", floor: 1, region: "normal",
    returnPos: { x: 6, y: 5 }, template: { ...TEMPLATE, ...over } };
  return {
    encounter: { pressure: 0, protection: 0, pending, lastResolvedId: null },
    battleRun: { foeIndex: -1, ...pending.template, encounterId: pending.id, returnPos: pending.returnPos },
    player: { x: 6, y: 5 },
  };
};
const readSave = () => JSON.parse(store.get(SAVE_KEY));
let bootSeq = 0;
async function boot() {
  timers = []; installDom();
  await import(pathToFileURL(join(tmp, "app.js")).href + `?boot=${++bootSeq}`);
}

// B — persistência confirmada: pendente gravado (modal ainda fechado)
// antes de a batalha começar; readback confere id/inimigo/posição/pressão
seed(); await boot();
setRng([0.1, 0, 0.5]); // sorteio acerta, inimigo=1º da tabela, moedas
dirBtns.right.click();
let s = readSave();
assert.ok(s.encounter.pending, "B: pendente persistido");
assert.equal(s.encounter.pending.enemyId, "sombriza");
assert.deepEqual(s.encounter.pending.returnPos, { x: 6, y: 5 });
assert.equal(s.encounter.pressure, 0, "B: pressão zerada gravada");
assert.equal(s.battleRun.encounterId, s.encounter.pending.id, "B: batalha é a do pendente");
assert.ok(s._rev > 0 && s._instance, "B: revisão/instância gravadas");
const firstPendingWrite = writeLog.findIndex(w => w.pendingId && !w.battleId);
assert.ok(firstPendingWrite >= 0, "B: houve escrita do pendente sem batalha");
assert.equal(writeLog[firstPendingWrite].modalShown, false,
  "B: pendente confirmado antes de o modal de batalha abrir");
assert.ok(writeLog.some((w, i) => i > firstPendingWrite && w.battleId === s.encounter.pending.id),
  "B: batalha persistida depois do pendente");
console.log("B persistência confirmada antes da batalha OK");

// A — falha de gravação: nenhuma batalha, sem segundo sorteio, sem
// recompensa/penalidade; movimento bloqueado enquanto falhar
seed(); await boot();
setRng([0.1, 0, 0.5]);
failSet = true;
dirBtns.right.click();
s = readSave();
assert.equal(s.encounter.pending, null, "A: nada do encontro foi persistido");
assert.equal(s.battleRun, null, "A: nenhuma batalha começou");
assert.deepEqual([s.coins, s.wins, s.hp], [100, 0, 42], "A: sem recompensa/penalidade");
assert.deepEqual([s.dungeonRun.player.x, s.encounter.pressure], [5, 92],
  "A: estado gravado intacto");
assert.ok(els.get("#toast").textContent.includes("Não foi possível salvar o encontro"),
  "A: mensagem compreensível ao jogador");
const callsAfterTrigger = rngCalls;
dirBtns.right.click(); dirBtns.left.click(); // tentativas = retry, não movimento
assert.equal(rngCalls, callsAfterTrigger, "A: sem segundo sorteio nem novo id/inimigo");
s = readSave();
assert.deepEqual([s.dungeonRun.player.x, s.battleRun], [5, null], "A: movimentação bloqueada");
console.log("A falha de gravação sem batalha OK");

// C — recuperação: retry grava o MESMO encontro e só então batalha
failSet = false;
dirBtns.right.click();
assert.equal(rngCalls, callsAfterTrigger, "C: retry não sorteia de novo");
s = readSave();
assert.ok(s.encounter.pending, "C: mesmo encontro persistido no retry");
assert.equal(s.encounter.pending.enemyId, "sombriza", "C: mesmo inimigo");
assert.deepEqual(s.encounter.pending.returnPos, { x: 6, y: 5 }, "C: mesma posição");
assert.equal(s.encounter.pressure, 0);
assert.equal(s.battleRun.encounterId, s.encounter.pending.id, "C: batalha do mesmo encontro");
const recoveredId = s.encounter.pending.id;
setRng([], 0.99); await boot(); flushTimers();
s = readSave();
assert.equal(s.encounter.pending.id, recoveredId, "C: reload recupera o mesmo id");
assert.equal(s.battleRun.encounterId, recoveredId);
console.log(`C recuperação do mesmo encontro OK (id=${recoveredId})`);

// Resolução com falha de gravação: efeito em memória bloqueia até o
// retry confirmar; reload não reprocessa e proteção não é consumida
seed(pendingBattle({ hp: 1 })); await boot();
setRng([], 0.99);
battleBtns.attack.click(); // golpe fatal gravado
failSet = true;
flushTimers(); // foeTurn vê vitória -> endBattle -> gravação da resolução falha
s = readSave();
assert.deepEqual([s.coins, s.wins, s.encounter.protection], [100, 0, 0],
  "resolução: nada persistido enquanto setItem falha");
assert.ok(s.encounter.pending, "resolução: pendente ainda gravado");
assert.ok(els.get("#toast").textContent.includes("salvar o resultado"),
  "resolução: mensagem ao jogador");
dirBtns.right.click(); // retry falhando: não anda, não consome proteção
s = readSave();
assert.deepEqual([s.dungeonRun.player.x, s.coins], [6, 100]);
failSet = false;
dirBtns.right.click(); // retry confirma a mesma resolução, sem andar
s = readSave();
assert.deepEqual([s.coins, s.wins, s.encounter.protection, s.encounter.pending,
  s.encounter.lastResolvedId, s.dungeonRun.player.x],
  [112, 1, 4, null, "enc-teste", 6], "resolução: gravada uma vez, retry não move");
setRng([], 0.99); dirBtns.right.click(); s = readSave();
assert.deepEqual([s.dungeonRun.player.x, s.encounter.protection], [7, 3],
  "resolução: movimento seguinte consome 1 de proteção");
console.log("resolução bloqueada/retry exatamente-uma-vez OK");

// D — estado remoto mais recente não é sobrescrito pela aba velha
seed(pendingBattle({ hp: 1 })); await boot();
s = readSave();
s._rev = 999; s._instance = "outra-aba"; s.coins = 112; s.wins = 1;
s.battleRun = null;
s.encounter = { pressure: 0, protection: 4, pending: null, lastResolvedId: "enc-teste" };
store.set(SAVE_KEY, JSON.stringify(s));
setRng([], 0.99);
battleBtns.attack.click(); // aba velha tenta agir/gravar por cima
s = readSave();
assert.deepEqual([s.coins, s.wins, s._rev, s.encounter.protection], [112, 1, 999, 4],
  "D: remoto mais recente prevalece, sem recompensa dupla");
console.log("D estado remoto mais recente OK");

Math.random = realRandom;
rmSync(tmp, { recursive: true, force: true });
console.log("FASE1A-PERSISTENCIA OK — A/B/C/D + resolução bloqueada (E em integration-tabs E7/E8)");
