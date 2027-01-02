// Harness de concorrência entre abas — DUAS instâncias independentes do
// js/app.js real em Node: contextos/DOM/timers próprios por instância,
// localStorage compartilhado e eventos `storage` propagados só para a
// instância oposta (semântica real do navegador: quem grava não recebe o
// próprio evento). Limitação: não é navegador real (sem Playwright aqui);
// os globais são trocados sincronamente ao ativar cada instância, o que
// reproduz isolamento de estado, mas não rendering/PWA/service worker.
// Uso: node tests/integration-tabs.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert";
import { createExpedition, ensureFloor, guardianTemplate } from "../js/expedition.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = join(root, "tests", ".integration-tabs-tmp");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
for (const f of ["data.js", "rules.js", "expedition.js", "dungeon.js", "animacao.js", "vigia.js", "tamer.js", "baus.js", "joystick.js", "sprites-joystick.js", "boss.js", "registry.js", "economy.js", "selos-layout.js", "sprites-selos.js", "app.js"]) {
  let src = readFileSync(join(root, "js", f), "utf8").replace(/\?v=\d+/g, "");
  if (f === "app.js") src += `
;globalThis.__testBridge = {
  recoverPendingEncounter,
  get txBusy() { return txBusy; },
  get state() { return { inBattle, battleRun: S?.battleRun || null,
    pending: S?.encounter?.pending || null, persistBlocked }; },
  transactNoop: () => transact("test-noop", () => ({ noop: true })),
  move, battleAction, enterDungeon, retryPersistBlocked, answerFloorConfirm,
  get floorConfirm() { return floorConfirm; },
  get floorTransitionBusy() { return floorTransitionBusy; },
  get battle() { return battle; }, get expedition() { return expedition; },
  get dungeon() { return dungeon; }, get player() { return player; }, get S() { return S; }, setFailpoint: f => { persistenceFailpoint = f; }, get activeTabState() { return activeTabState; },
  adoptSnapshot: (snap, raw) => { setStateFromStored(snap, raw);
    document.querySelector("#battle-modal").classList.add("hidden"); },
};`;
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

const SAVE_KEY = "umbra-pals-test-save-v1";
const EVENT_LIMIT = 60; // teto anti-loop: passar disso = recursão adoção↔save
let store, queue, instances, log;
// Web Locks compartilhado entre instâncias: exclusão mútua real com fila;
// callback síncrono quando livre (determinístico), enfileira quando ocupado.
const lockManager = { held: false, waiters: [], async: false, enforceD14: false, activeHeld: false, activeWaiters: [],
  request(name, a, b) {
    const cb = b || a;
    if (name.endsWith(":active-tab")) {
      if (!this.enforceD14) return Promise.resolve(cb({ name }));
      if (a?.ifAvailable && this.activeHeld) return Promise.resolve(cb(null));
      if (this.activeHeld) return new Promise(res => this.activeWaiters.push({ cb, res }));
      this.activeHeld = true;
      return Promise.resolve(cb({ name })).finally(() => {
        this.activeHeld = false;
        const n = this.activeWaiters.shift();
        if (n) this.request(name, n.cb).then(n.res);
      });
    }
    if (this.async) {
      // Web Lock real: concessão assíncrona, fila FIFO entre abas.
      return new Promise(res => { this.waiters.push({ cb, res }); this.grant(); });
    }
    if (this.held) return new Promise(res => this.waiters.push({ cb, res }));
    this.held = true;
    try { return Promise.resolve(cb()); }
    finally {
      this.held = false;
      const next = this.waiters.shift();
      if (next) queueMicrotask(() => this.request(name, next.cb).then(next.res));
    }
  },
  grant() {
    if (this.held || !this.waiters.length) return;
    this.held = true;
    const { cb, res } = this.waiters.shift();
    setImmediate(() => {
      let out;
      try { out = cb(); } catch (e) { out = Promise.reject(e); }
      Promise.resolve(out).then(res, res).finally(() => {
        this.held = false; this.grant();
      });
    });
  } };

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

function makeInstance(name) {
  const inst = { name, timers: [], listeners: {}, docListeners: {}, els: new Map(), battleBtns: {}, dirBtns: {},
    saves: 0, events: 0, adoptionsSeen: 0 };
  // Estado inicial fiel ao index.html: modal e transição nascem ocultos.
  for (const sel of ["#battle-modal", "#encounter-transition"]) {
    const el = makeEl(); el.classList.add("hidden"); inst.els.set(sel, el);
  }
  for (const d of ["up", "down", "left", "right"]) {
    const b = makeEl(); b.dataset.dir = d; inst.dirBtns[d] = b; b.click = () => { const k = {up:"ArrowUp",down:"ArrowDown",left:"ArrowLeft",right:"ArrowRight"}[d]; for (const fn of (inst.docListeners.keydown || [])) fn({ key: k, preventDefault() {} }); }; 
  }
  for (const a of ["attack", "skill", "potion", "flee"]) {
    const b = makeEl(); b.dataset.battle = a; inst.battleBtns[a] = b;
  }
  inst.document = {
    hidden: false,
    querySelector(sel) {
      if (!inst.els.has(sel)) inst.els.set(sel, makeEl());
      return inst.els.get(sel);
    },
    querySelectorAll(sel) {
      if (sel === "[data-battle]") return Object.values(inst.battleBtns);
      if (sel === "[data-dir]") return Object.values(inst.dirBtns);
      return [];
    },
    createElement() { return makeEl(); },
    addEventListener(ev, fn) { (inst.docListeners[ev] ||= []).push(fn); },
  };
  inst.window = {
    devicePixelRatio: 1,
    addEventListener(ev, fn) { (inst.listeners[ev] ||= []).push(fn); },
  };
  inst.localStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => {
      const old = store.has(k) ? store.get(k) : null;
      store.set(k, String(v));
      if (k !== SAVE_KEY) return;
      inst.saves++;
      let rev = null, phase = null, hp = null, foeHp = null;
      try { const s = JSON.parse(v); rev = s._rev; hp = s.hp;
        phase = s.battleRun?.phase ?? null; foeHp = s.battleRun?.hp ?? null; } catch {}
      log.push({ inst: name, op: "save", rev, phase, hp, foeHp });
      // navegador: evento storage vai para as OUTRAS instâncias, nunca p/ quem gravou
      for (const other of Object.values(instances))
        if (other !== inst) queue.push({ to: other.name, key: k, oldValue: old, newValue: String(v) });
    },
    removeItem: k => store.delete(k),
  };
  return inst;
}

function activate(inst, fn) {
  globalThis.document = inst.document;
  globalThis.window = inst.window;
  globalThis.localStorage = inst.localStorage;
  globalThis.setTimeout = (f, ms) => { inst.timers.push(f); return inst.timers.length; };
  globalThis.clearTimeout = () => {};
  globalThis.requestAnimationFrame = () => {};
  globalThis.cancelAnimationFrame = () => {};
  globalThis.location = { protocol: "file:" };
  Object.defineProperty(globalThis, "navigator", { value: { locks: lockManager }, configurable: true });
  globalThis.confirm = () => true;
  return fn();
}
function pump(limit = EVENT_LIMIT) {
  let delivered = 0;
  while (queue.length) {
    if (++delivered > limit)
      throw new Error(`LOOP: mais de ${limit} eventos storage sem estabilizar ` +
        `(saves A=${instances.A?.saves} B=${instances.B?.saves}) — adoção republicando revisão`);
    const ev = queue.shift();
    const to = instances[ev.to];
    if (!to) continue;
    to.events++;
    let rev = null; try { rev = JSON.parse(ev.newValue)._rev; } catch {}
    log.push({ inst: ev.to, op: "storage-event", rev });
    activate(to, () => { for (const fn of to.listeners.storage || []) fn(ev); });
  }
  return delivered;
}
function flush(inst) {
  const t = inst.timers; inst.timers = [];
  activate(inst, () => { for (const fn of t) fn(); });
}
let bootSeq = 0;
async function boot(name) {
  const inst = makeInstance(name);
  instances[name] = inst; // reload substitui a instância; a outra sobrevive
  await activate(inst, () =>
    import(pathToFileURL(join(tmp, "app.js")).href + `?inst=${name}&seq=${++bootSeq}`));
  inst.bridge = globalThis.__testBridge;
  return inst;
}
function seed({ hp = 42, foeHp = 26, foeAtk = 6, coins = 100 } = {}) {
  store = new Map(); queue = []; instances = {}; log = [];
  const dungeon = {
    floor: 1, grid: Array.from({ length: 15 }, () => Array(21).fill(0)),
    start: { x: 1, y: 1 }, exit: { x: 19, y: 13 }, chests: [],
    enemies: [{ x: 3, y: 3, px: 3, py: 3, alive: true,
      kind: { id: "sombriza", name: "Sombriza", kind: "blob",
        colors: { body: "#1c1836", belly: "#2e2760", accent: "#8b6ff0", eye: "#ffd75e" },
        hp: 26, atk: 6, def: 3, spd: 6, xp: 14, coins: [6, 14] } }],
    portalClaimed: false,
  };
  store.set(SAVE_KEY, JSON.stringify({
    v: 1, lineId: "brumim", name: "Brumim", stage: 0, level: 1, xp: 0, coins,
    hp, maxHp: 42, atk: 9, def: 6, spd: 10,
    hunger: 80, happy: 70, energy: 90, bond: 10, clean: 85, poops: 0,
    inv: { fruta: 3, pocao: 2 }, floor: 1, wins: 0, chestsOpened: 0,
    sleep: null, lastSeenAt: Date.now(),
    logs: { dungeon: ["🗝️ Linha da masmorra"], battle: ["⚔️ Início da batalha"] },
    dungeonRun: { dungeon, player: { x: 3, y: 3, px: 3, py: 3 } },
    battleRun: { foeIndex: 0, name: "Sombriza", kind: "blob",
      colors: dungeon.enemies[0].kind.colors, hp: foeHp, maxHp: Math.max(26, foeHp),
      atk: foeAtk, def: 3, spd: 6, xp: 14, coins: 12, enemyId: "sombriza", phase: "player" },
  }));
}
const readSave = () => JSON.parse(store.get(SAVE_KEY));
const snap = () => ({ A: instances.A.saves, B: instances.B.saves,
  evA: instances.A.events, evB: instances.B.events, rev: readSave()._rev });
function seedEncounter({ hp = 42, foeHp = 26, foeAtk = 6, coins = 100, withBattleRun = true, pressure = 0, pending = undefined } = {}) {
  store = new Map(); queue = []; instances = {}; log = [];
  const dungeon = {
    floor: 1, W: 21, H: 15, grid: Array.from({ length: 15 }, () => Array(21).fill(0)),
    start: { x: 1, y: 1 }, exit: { x: 19, y: 13 }, chests: [], enemies: [],
    portalClaimed: false,
  };
  const template = { name: "Sombriza", kind: "blob",
    colors: { body: "#1c1836", belly: "#2e2760", accent: "#8b6ff0", eye: "#ffd75e" },
    hp: foeHp, maxHp: 26, atk: foeAtk, def: 3, spd: 6, xp: 14, coins: 12,
    enemyId: "sombriza", phase: "player" };
  if (pending === undefined) pending = { id: "enc-abas", enemyId: "sombriza", floor: 1, region: "normal",
    returnPos: { x: 6, y: 5 }, template };
  store.set(SAVE_KEY, JSON.stringify({
    v: 1, lineId: "brumim", name: "Brumim", stage: 0, level: 1, xp: 0, coins,
    hp, maxHp: 42, atk: 9, def: 6, spd: 10,
    hunger: 80, happy: 70, energy: 90, bond: 10, clean: 85, poops: 0,
    inv: { fruta: 3, pocao: 2 }, floor: 1, wins: 0, chestsOpened: 0,
    sleep: null, lastSeenAt: Date.now(),
    logs: { dungeon: [], battle: [] }, pet: { day: "", count: 0 },
    encounter: { pressure, protection: 0, pending, lastResolvedId: null },
    dungeonRun: { dungeon, player: { x: 6, y: 5, px: 6, py: 5 } },
    battleRun: withBattleRun && pending ? { foeIndex: -1, ...template, encounterId: pending.id, returnPos: pending.returnPos } : null,
  }));
}
async function twoTabs(opts) {
  if (opts && opts.encounterSeed) seedEncounter(opts); else seed(opts);
  const A = await boot("A"); const B = await boot("B");
  if (lockManager.async) { await settle(); flush(A); flush(B); await settle(); }
  pump(); // estabiliza a abertura das duas
  A.timers = []; B.timers = [];
  return { A, B };
}
const report = (id, extra) => console.log(
  `${id} OK saves A=${instances.A.saves} B=${instances.B.saves} ` +
  `eventos A=${instances.A.events} B=${instances.B.events} rev=${readSave()._rev} ${extra}`);

// E1 — adoção sem recursão: A ataca, B adota e NÃO republica revisão
{
  const { A, B } = await twoTabs();
  const before = snap();
  activate(A, () => A.battleBtns.attack.click());
  const delivered = pump();
  const s = readSave();
  assert.equal(s.battleRun.phase, "enemy-pending", "E1: fase pendente salva por A");
  assert.ok(s.battleRun.hp < 26, "E1: dano de A aplicado");
  assert.equal(B.saves, before.B, "E1: B não gravou nada só por adotar");
  assert.ok(delivered <= 2, `E1: eventos estabilizam (${delivered})`);
  assert.equal(queue.length, 0, "E1: fila vazia, sem alternância de revisões");
  report("E1 adoção sem recursão", `eventos=${delivered} foeHp=${s.battleRun.hp}`);
}
// E2 — ação legítima após adoção sincroniza nos dois sentidos
// foeHp alto: dois críticos matariam o inimigo e B resolveria a vitória
// ao adotar (gravação legítima), quebrando a premissa do cenário.
{
  const { A, B } = await twoTabs({ foeHp: 60 });
  activate(A, () => A.battleBtns.attack.click()); pump();
  const bBefore = B.saves;
  flush(B); // foeTurn agendado na adoção de B: mudança produzida, pode gravar
  assert.ok(B.saves > bBefore, "E2: ação legítima de B gera revisão nova");
  const aBefore = A.saves;
  pump();
  assert.equal(A.saves, aBefore, "E2: A adota a revisão de B sem republicar");
  assert.equal(readSave().battleRun.phase, "player", "E2: turno de volta ao jogador");
  activate(A, () => A.battleBtns.attack.click()); // e A volta a agir
  const bBefore2 = B.saves; pump();
  assert.equal(B.saves, bBefore2, "E2: B adota de novo sem republicar");
  assert.equal(readSave().battleRun.phase, "enemy-pending");
  report("E2 ação após adoção", "sincroniza A->B e B->A");
}
// E3 — resposta inimiga exatamente uma vez entre abas + reload
{
  const { A, B } = await twoTabs();
  activate(A, () => A.battleBtns.attack.click()); pump();
  flush(A); pump(); // A executa a resposta
  const hpAfter = readSave().hp;
  assert.ok(hpAfter < 42, "E3: resposta aplicada");
  flush(B); pump(); // timer velho de B não pode repetir o dano
  assert.equal(readSave().hp, hpAfter, "E3: timer da outra aba não duplica dano");
  await boot("B"); pump(); flush(instances.B); pump(); // reload de B
  assert.equal(readSave().hp, hpAfter, "E3: reload não repete resposta");
  assert.equal(readSave().battleRun.phase, "player", "E3: sem retorno indevido de turno");
  report("E3 resposta única", `HP 42->${hpAfter}`);
}
// E4 — vitória fatal entre abas: recompensa única, sem resposta atrasada
{
  const { A, B } = await twoTabs({ foeHp: 1 });
  activate(A, () => A.battleBtns.attack.click()); pump();
  flush(A); flush(B); pump();
  await boot("A"); pump(); flush(instances.A); pump();
  const s = readSave();
  assert.equal(s.wins, 1, "E4: vitória uma vez");
  assert.equal(s.coins, 112, "E4: recompensa única");
  assert.equal(s.hp, 42, "E4: sem resposta inimiga atrasada");
  assert.equal(s.battleRun, null, "E4: batalha encerrada nas duas");
  report("E4 vitória fatal", "wins=1 coins=112");
}
// E5 — instância antiga desatualizada não sobrescreve save mais novo
// foeHp alto pelo mesmo motivo do E2 (críticos não podem matar aqui).
{
  const { A, B } = await twoTabs({ foeHp: 60 });
  activate(A, () => A.battleBtns.attack.click()); // eventos p/ B ficam na fila
  flush(A);                                        // resposta inimiga em A
  activate(A, () => A.battleBtns.attack.click()); // A avança de novo
  const revBefore = readSave()._rev, foeBefore = readSave().battleRun.hp;
  const bBefore = B.saves;
  pump(); // B volta e adota a versão mais recente
  assert.equal(B.saves, bBefore, "E5: B não sobrescreve ao adotar");
  assert.equal(readSave()._rev, revBefore, "E5: sem regressão de revisão");
  assert.equal(readSave().battleRun.hp, foeBefore, "E5: estado final é o de A");
  report("E5 aba antiga", `rev estável=${revBefore}`);
}

// E6 — log de batalha/masmorra espelhado entre abas, sem loop de revisões
{
  const { A, B } = await twoTabs();
  const blogOf = inst => inst.document.querySelector("#battle-log").innerHTML;
  const dlogOf = inst => inst.document.querySelector("#dungeon-log").innerHTML;
  assert.equal(blogOf(B), blogOf(A), "E6: log inicial igual nas duas abas");
  assert.ok(dlogOf(B).includes("Linha da masmorra"), "E6: log da masmorra adotado");
  const bBefore = B.saves;
  activate(A, () => A.battleBtns.attack.click()); pump();
  assert.equal(B.saves, bBefore, "E6: adotar o log não republica revisão");
  assert.equal(blogOf(B), blogOf(A), "E6: ataque de A aparece no log de B");
  assert.ok(blogOf(B).includes("ataca"), "E6: linha do ataque espelhada");
  assert.deepEqual(readSave().logs.battle.length, 2, "E6: log persistido no save");
  flush(B); pump(); // resposta inimiga produzida em B
  assert.equal(blogOf(A), blogOf(B), "E6: resposta de B aparece no log de A");
  assert.ok(blogOf(A).includes("Sombriza ataca"), "E6: linha da resposta espelhada");
  assert.equal(dlogOf(A), dlogOf(B), "E6: log da masmorra continua igual");
  assert.equal(queue.length, 0, "E6: fila vazia, sem loop");
  report("E6 log espelhado", `linhas=${readSave().logs.battle.length}`);
}

// E7 — Fase 1A: duas instâncias resolvem o mesmo encounterId (vitória):
// uma recompensa, uma proteção, um retorno; a outra adota sem reprocessar
{
  const { A, B } = await twoTabs({ encounterSeed: true, foeHp: 1 });
  activate(A, () => A.battleBtns.attack.click()); pump();
  flush(A); pump(); // A resolve a vitória
  let s = readSave();
  assert.deepEqual([s.wins, s.coins, s.encounter.protection, s.encounter.pending,
    s.encounter.lastResolvedId, s.dungeonRun.player.x, s.dungeonRun.player.y],
    [1, 112, 4, null, "enc-abas", 6, 5], "E7: resolução única de A");
  const revAfter = s._rev, bSaves = B.saves;
  flush(B); pump(); // timer/aba velha de B não resolve de novo
  activate(B, () => B.battleBtns.attack.click()); pump();
  s = readSave();
  assert.deepEqual([s.wins, s.coins, s.encounter.protection, s._rev], [1, 112, 4, revAfter],
    "E7: B não duplica recompensa nem rearma proteção");
  assert.equal(B.saves, bSaves, "E7: B adota sem gravar por cima");
  report("E7 resolução duplicada vitória", "wins=1 coins=112 proteção=4");
}
// E8 — Fase 1A: derrota entre abas: penalidade e proteção uma vez só
{
  const { A, B } = await twoTabs({ encounterSeed: true, hp: 3, foeAtk: 60 });
  activate(A, () => A.battleBtns.attack.click()); pump();
  flush(A); pump(); flush(A); pump(); // resposta fatal + timer da derrota
  let s = readSave();
  assert.deepEqual([s.hp, s.coins, s.encounter.protection, s.encounter.pending,
    s.encounter.lastResolvedId], [11, 80, 4, null, "enc-abas"],
    "E8: penalidade única de A (25% HP, -20 moedas)");
  const revAfter = s._rev;
  flush(B); pump();
  activate(B, () => B.battleBtns.attack.click()); pump();
  s = readSave();
  assert.deepEqual([s.hp, s.coins, s.encounter.protection, s._rev], [11, 80, 4, revAfter],
    "E8: B não repete penalidade nem proteção");
  report("E8 resolução duplicada derrota", "hp=11 coins=80 proteção=4");
}

// F — sincronização VISUAL da batalha entre abas (DOM + estado).
const modalOf = inst => inst.document.querySelector("#battle-modal");
const transitionOf = inst => inst.document.querySelector("#encounter-transition");
const foeNameOf = inst => inst.document.querySelector("#battle-foe-name").textContent;
async function settle(rounds = 8) {
  for (let i = 0; i < rounds; i++) { pump(); await new Promise(r => setImmediate(r)); }
  pump();
}
async function settleAll(A, B) {
  for (let i = 0; i < 10; i++) { await settle(); flush(A); flush(B); }
  await settle();
}
// v40: transição exige "Sim" explícito; cenários H/H2 confirmam pelo botão real
async function confirmFloor(inst) {
  if (!inst.bridge.floorConfirm) return false;
  activate(inst, () => inst.els.get("#floor-confirm-yes").click());
  await settleAll(inst, inst);
  return true;
}
function assertBattleVisible(A, B, id, label) {
  const s = readSave();
  assert.equal(s.encounter.pending?.id, id, `${label}: pending id`);
  assert.equal(s.battleRun?.encounterId, id, `${label}: battleRun id`);
  for (const [name, inst] of [["A", A], ["B", B]]) {
    assert.equal(modalOf(inst).classList.contains("hidden"), false,
      `${label}: modal visível na aba ${name}`);
    assert.equal(transitionOf(inst).classList.contains("hidden"), true,
      `${label}: transição não bloqueia aba ${name}`);
    assert.equal(foeNameOf(inst), s.battleRun.enemyLevel ? `${s.battleRun.name} · Nv. ${s.battleRun.enemyLevel}` : s.battleRun.name, `${label}: mesmo inimigo aba ${name}`);
    assert.equal(inst.battleBtns.attack.disabled, s.battleRun.phase !== "player",
      `${label}: botões coerentes com fase aba ${name}`);
  }
  assert.equal(foeNameOf(A), foeNameOf(B), `${label}: inimigo igual nas duas`);
}
// F1/F2 — encontro criado por movimento numa aba abre nas duas (e invertido)
for (const moverName of ["A", "B"]) {
  lockManager.async = true;
  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false,
    pending: null, pressure: 100 });
  assert.equal(modalOf(A).classList.contains("hidden"), true, "F: modal nasce oculto A");
  assert.equal(modalOf(B).classList.contains("hidden"), true, "F: modal nasce oculto B");
  const mover = moverName === "A" ? A : B;
  const realRandom = Math.random;
  Math.random = () => 0.01; // sorteio do encontro determinístico
  activate(mover, () => mover.dirBtns.right.click());
  await settle(3); Math.random = realRandom; // intenção assíncrona já sorteou
  await settleAll(A, B); // transição termina
  const id = readSave().encounter.pending?.id;
  assert.ok(id, `F${moverName}: encontro criado`);
  assertBattleVisible(A, B, id, `F movimento ${moverName}`);
  // exploração bloqueada nas duas: seta não move nem grava revisão nova
  const rev = readSave()._rev, pos = { ...readSave().dungeonRun.player };
  activate(A, () => A.dirBtns.right.click());
  activate(B, () => B.dirBtns.right.click());
  await settle();
  assert.equal(readSave()._rev, rev, "F: seta em batalha não grava");
  assert.deepEqual([readSave().dungeonRun.player.x, readSave().dungeonRun.player.y],
    [pos.x, pos.y], "F: seta em batalha não move");
  assertBattleVisible(A, B, id, `F movimento ${moverName} pós-seta`);
  report(`F encontro por movimento ${moverName}`, `id=${id} modal nas duas`);
  lockManager.async = false;
}
// F3 — ambas recuperam o mesmo pendente (sem battleRun inicial)
{
  lockManager.async = true;
  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false });
  await settleAll(A, B);
  assertBattleVisible(A, B, "enc-abas", "F3 recuperação dupla");
  report("F3 recuperação dupla", "modal nas duas");
  lockManager.async = false;
}
// F4 — evento chega com a outra aba ocupada: entrega só depois das gravações
{
  lockManager.async = true;
  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false,
    pending: null, pressure: 100 });
  const realRandom = Math.random; Math.random = () => 0.01;
  activate(A, () => A.dirBtns.right.click());
  // não entrega nada a B até A confirmar pendente + battleRun
  for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r));
  Math.random = realRandom;
  assert.ok(queue.length >= 1, "F4: eventos aguardando B ocupada/atrasada");
  await settleAll(A, B);
  assertBattleVisible(A, B, readSave().encounter.pending.id, "F4 aba atrasada");
  report("F4 aba atrasada", "convergiu");
  lockManager.async = false;
}
// F5 — segundo plano e retorno visível durante a batalha
{
  lockManager.async = true;
  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false,
    pending: null, pressure: 100 });
  B.document.hidden = true;
  const realRandom = Math.random; Math.random = () => 0.01;
  activate(A, () => A.dirBtns.right.click());
  await settle(3); Math.random = realRandom;
  await settle();
  B.document.hidden = false;
  activate(B, () => { for (const fn of B.docListeners.visibilitychange || []) fn(); });
  await settleAll(A, B);
  assertBattleVisible(A, B, readSave().encounter.pending.id, "F5 retorno visível");
  report("F5 segundo plano", "modal ao voltar");
  lockManager.async = false;
}
// F6 — reload de uma aba durante a batalha
{
  lockManager.async = true;
  const { A, B } = await twoTabs({ encounterSeed: true, withBattleRun: false });
  await settleAll(A, B);
  assertBattleVisible(A, B, "enc-abas", "F6 antes reload");
  const B2 = await boot("B"); await settleAll(A, B2);
  assertBattleVisible(A, B2, "enc-abas", "F6 reload");
  report("F6 reload", "modal nas duas");
  lockManager.async = false;
}


// F7 — ambas agem/resolvem o mesmo encontro: uma resolução, modal fecha nas duas
{
  lockManager.async = true;
  const { A, B } = await twoTabs({ encounterSeed: true, foeHp: 1 });
  await settleAll(A, B);
  assertBattleVisible(A, B, "enc-abas", "F7 antes");
  activate(A, () => A.battleBtns.attack.click());
  activate(B, () => B.battleBtns.attack.click());
  await settleAll(A, B);
  const s = readSave();
  assert.deepEqual([s.wins, s.coins, s.encounter.protection, s.encounter.pending,
    s.encounter.lastResolvedId, s.battleRun], [1, 112, 4, null, "enc-abas", null],
    "F7: resolução exatamente uma vez");
  assert.equal(modalOf(A).classList.contains("hidden"), true, "F7: modal fechado A");
  assert.equal(modalOf(B).classList.contains("hidden"), true, "F7: modal fechado B");
  report("F7 resolução dupla", "wins=1 coins=112 modal fechado nas duas");
  lockManager.async = false;
}


// F8 — recuperação adiada durante txBusy e adoção pós-fila
{
  lockManager.async = true;
  const { A, B } = await twoTabs({ encounterSeed: true });
  await settleAll(A, B);
  assertBattleVisible(A, B, "enc-abas", "F8 antes");
  const storedBefore = readSave();
  const oldSnap = JSON.parse(JSON.stringify(storedBefore));
  oldSnap.battleRun = null;
  oldSnap._rev = (storedBefore._rev || 1) - 1;
  activate(B, () => B.bridge.adoptSnapshot(oldSnap, JSON.stringify(oldSnap)));
  assert.equal(B.bridge.state.inBattle, false, "F8: B fora de batalha");
  assert.equal(B.bridge.state.battleRun, null, "F8: B sem battleRun local");
  assert.equal(B.bridge.state.pending?.id, "enc-abas", "F8: B com pendente");
  assert.equal(modalOf(B).classList.contains("hidden"), true, "F8: modal B oculto");
  assert.equal(readSave().battleRun.encounterId, "enc-abas", "F8: storage com battleRun");
  // lock compartilhado ocupado por promessa controlada; transação real de B espera
  let releaseLock;
  const hold = lockManager.request("hold", () => new Promise(r => { releaseLock = r; }));
  await new Promise(r => setImmediate(r));
  let noopDone = false;
  activate(B, () => { B.bridge.transactNoop().then(() => { noopDone = true; }); });
  await new Promise(r => setImmediate(r));
  assert.equal(B.bridge.txBusy, true, "F8: txBusy real aguardando lock");
  const revBefore = readSave()._rev, savesBefore = A.saves + B.saves;
  const ret = activate(B, () => B.bridge.recoverPendingEncounter());
  assert.equal(ret, "deferred", "F8: retorno deferred durante txBusy");
  assert.equal(B.bridge.txBusy, true, "F8: ainda ocupado");
  assert.equal(B.bridge.state.battleRun, null, "F8: sem battleRun local após recover");
  assert.equal(B.bridge.state.inBattle, false, "F8: sem batalha local após recover");
  assert.equal(modalOf(B).classList.contains("hidden"), true, "F8: modal segue oculto");
  assert.equal(readSave().battleRun.encounterId, "enc-abas", "F8: battleRun original intacto");
  assert.equal(readSave()._rev, revBefore, "F8: recover não gravou");
  assert.equal(A.saves + B.saves, savesBefore, "F8: nenhuma escrita do recover");
  assert.equal(B.bridge.state.persistBlocked, null, "F8: sem falha de persistência");
  releaseLock(); await hold;
  for (let i = 0; i < 20 && !noopDone; i++) await new Promise(r => setImmediate(r));
  await settleAll(A, B);
  assertBattleVisible(A, B, "enc-abas", "F8 convergência pós-fila");
  const s = readSave();
  assert.equal(s._rev, revBefore, "F8: apresentação sem nova revisão");
  assert.equal(s.coins, storedBefore.coins, "F8: sem recompensa duplicada");
  assert.equal(s.encounter.protection, storedBefore.encounter.protection, "F8: proteção intacta");
  assert.equal(s.hp, storedBefore.hp, "F8: HP jogador igual");
  assert.equal(s.battleRun.hp, storedBefore.battleRun.hp, "F8: HP inimigo igual");
  assert.equal(queue.length, 0, "F8: fila vazia sem loop");
  report("F8 deferred txBusy", "deferred -> adoção pós-fila, modal nas duas");
  lockManager.async = false;
}
// F9 — resolução remota: aba atrasada não ressuscita batalha resolvida
{
  lockManager.async = true;
  const { A, B } = await twoTabs({ encounterSeed: true, foeHp: 1 });
  await settleAll(A, B);
  assertBattleVisible(A, B, "enc-abas", "F9 antes");
  activate(A, () => A.battleBtns.attack.click());
  // deixa A resolver sem entregar eventos a B (B atrasada com estado antigo)
  for (let i = 0; i < 12; i++) { await new Promise(r => setImmediate(r)); flush(A); }
  let s = readSave();
  assert.deepEqual([s.wins, s.coins, s.encounter.pending, s.battleRun,
    s.encounter.lastResolvedId], [1, 112, null, null, "enc-abas"], "F9: A resolveu");
  queue.length = 0; // eventos não entregues: B tenta recuperar atrasada
  const ret = activate(B, () => B.bridge.recoverPendingEncounter());
  assert.equal(ret, "resolved", "F9: recover reconhece resolução remota");
  await settleAll(A, B);
  s = readSave();
  assert.deepEqual([s.wins, s.coins, s.encounter.protection, s.encounter.pending,
    s.battleRun, s.encounter.lastResolvedId], [1, 112, 4, null, null, "enc-abas"],
    "F9: sem duplicar vitória/moedas/proteção");
  assert.equal(modalOf(B).classList.contains("hidden"), true, "F9: modal B fechado");
  assert.equal(modalOf(A).classList.contains("hidden"), true, "F9: modal A fechado");
  report("F9 resolução remota", "resolved, sem ressuscitar");
  lockManager.async = false;
}

// G — Guardião real: pending.template -> batalha -> reload -> vitória -> conclusão única
{
  lockManager.async = true;
  seed({ coins: 100 }); instances = {}; queue = [];
  const exp = createExpedition(42, 1000); ensureFloor(exp, 2); ensureFloor(exp, 3);
  const f3 = exp.floors.find(f=>f.floor===3);
  f3.player = { x:f3.dungeon.exit.x, y:f3.dungeon.exit.y, px:f3.dungeon.exit.x, py:f3.dungeon.exit.y };
  exp.boss = { status:"fighting", attempts:1 };
  const template = guardianTemplate(()=>0);
  const save = JSON.parse(store.get(SAVE_KEY));
  save.atk = 999; save.floor = 3; save.devForceStoneDrop = true; save.dungeonRun = exp; save.battleRun = null;
  save.encounter = { pressure:0, protection:0, lastResolvedId:null,
    pending:{ id:"boss-g", enemyId:template.enemyId, floor:3, region:"dangerous",
      returnPos:{x:f3.dungeon.exit.x,y:f3.dungeon.exit.y}, guardian:true, template } };
  store.set(SAVE_KEY, JSON.stringify(save));
  let A = await boot("A"); await settleAll(A, A);
  assert.equal(A.bridge.battle?.guardian, true, "G: batalha consome guardian do pending");
  assert.deepEqual([A.bridge.battle.name,A.bridge.battle.hp,A.bridge.battle.atk,A.bridge.battle.coins],
    [template.name,template.hp,template.atk,template.coins], "G: atributos do template");
  assert.equal(readSave().battleRun.guardian, true, "G: battleRun persiste guardian");
  const B = await boot("B"); await settleAll(A, B); // reload/nova aba restaura
  assert.deepEqual([B.bridge.battle?.guardian,B.bridge.battle?.hp,B.bridge.battle?.enemyId],
    [true,template.hp,"guardiao_cripta"], "G: reload restaura Guardião");
  activate(B, () => B.battleBtns.attack.click()); // derruba a forma Normal
  await settleAll(A, B); for (let i=0;i<6;i++){pump(); await settleAll(A,B);}
  assert.notEqual(readSave().dungeonRun.status, "completed", "G: Normal zerado não conclui");
assert.equal(readSave().battleRun?.bossState, "RAGE_ACTIVE", "G: transformação obrigatória p/ Rage");
  const realRandomG = Math.random; Math.random = () => 0.99; // sem itens aleatórios no cenário
  activate(B, () => B.battleBtns.attack.click()); // derruba a forma Rage
  await settleAll(A, B); Math.random = realRandomG;
  const s = readSave();
  assert.equal(s.dungeonRun.status, "completed", "G: expedição concluída");
  assert.equal(s.dungeonRun.rewards.completionClaimed, true, "G: recompensa reivindicada");
  assert.equal(s.coins, 100 + 210, "G: primeira vitória 10x referência (21) uma vez");
  // V45.1 XP integrado persistido: nível1/xp0 +260 -> nível3/xp90
  // (xpNeed 70+100 consumidos), sem XP de conclusão duplicado.
  assert.deepEqual([s.level, s.xp], [3, 90], "G: +260 XP efetivos no save");
  assert.equal(s.bossProgress.guardiao_cripta.victories, 1, "G: primeira vitória persistida");
  assert.equal(s.inv.pocao, 3, "G: poção garantida da tabela do chefe");
  assert.equal(s.wins, 1, "G: uma vitória");
  assert.equal(s.inv.gema_santuario, 1, "G: pedra forçada (admin) dropa uma vez");
  // Dissolução do Vigia roda nas duas abas; a resolução é uma só e a
  // aba B converge ao voltar ao primeiro plano (evento de storage).
  for (let i = 0; i < 6; i++) { pump(); await settleAll(A, B); }
  assert.equal(modalOf(B).classList.contains("hidden"), true, "G: modal fechado");
  console.log("G guardião real", "template/reload/vitória/conclusão única");
  lockManager.async = false;
}

// G4 — V45.1: vitória posterior integrada = +78 XP/+63 ouro persistidos
{
  lockManager.async = true;
  seed({ coins: 100 }); instances = {}; queue = [];
  const exp = createExpedition(43, 1000); ensureFloor(exp, 2); ensureFloor(exp, 3);
  const f3 = exp.floors.find(f=>f.floor===3);
  f3.player = { x:f3.dungeon.exit.x, y:f3.dungeon.exit.y, px:f3.dungeon.exit.x, py:f3.dungeon.exit.y };
  exp.boss = { status:"fighting", attempts:1 };
  const template = guardianTemplate(()=>0);
  const save = JSON.parse(store.get(SAVE_KEY));
  save.atk = 999; save.floor = 3; save.level = 5; save.xp = 10;
  save.bossProgress = { guardiao_cripta: { firstVictoryClaimed: true,
    firstVictoryAt: 1, victories: 1, resolvedEncounterIds: ["boss-g"],
    resolvedEncounters: { "boss-g": { encounterId: "boss-g", xp: 260, coins: 210 } } } };
  save.dungeonRun = exp; save.battleRun = null;
  save.encounter = { pressure:0, protection:0, lastResolvedId:null,
    pending:{ id:"boss-g4", enemyId:template.enemyId, floor:3, region:"dangerous",
      returnPos:{x:f3.dungeon.exit.x,y:f3.dungeon.exit.y}, guardian:true, template } };
  store.set(SAVE_KEY, JSON.stringify(save));
  const A = await boot("A"); const B = await boot("B"); await settleAll(A, B);
  activate(B, () => B.battleBtns.attack.click()); // Normal
  await settleAll(A, B); for (let i=0;i<6;i++){pump(); await settleAll(A,B);}
  assert.equal(readSave().battleRun?.bossState, "RAGE_ACTIVE", "G4: Rage obrigatório");
  assert.deepEqual([readSave().level, readSave().xp, readSave().coins], [5, 10, 100],
    "G4: Normal/transformação sem recompensa");
  const realRandom = Math.random; Math.random = () => 0.99;
  activate(B, () => B.battleBtns.attack.click()); // Rage
  await settleAll(A, B); Math.random = realRandom;
  for (let i = 0; i < 6; i++) { pump(); await settleAll(A, B); }
  const s = readSave();
  assert.deepEqual([s.level, s.xp], [5, 88], "G4: +78 XP efetivos no save");
  assert.equal(s.coins, 100 + 63, "G4: +63 ouro (3x) uma vez, duas abas");
  assert.equal(s.bossProgress.guardiao_cripta.victories, 2);
  assert.deepEqual(s.bossProgress.guardiao_cripta.resolvedEncounterIds,
    ["boss-g", "boss-g4"], "G4: registro permanente preserva id antigo");
  assert.equal(s.wins, 1, "G4: uma vitória nesta expedição");
  console.log("G4 vitória posterior", "+78 XP/+63 ouro persistidos, sem duplicar");
  lockManager.async = false;
}
// H — escada de volta: andar 2 -> 1 pela sala inicial, e descer de novo pelo portal
{
  lockManager.async = true;
  seed({ coins: 100 }); instances = {}; queue = [];
  const exp = createExpedition(123, 1000); ensureFloor(exp, 2);
  const f2 = exp.floors.find(f=>f.floor===2), d2 = f2.dungeon;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const nb = dirs.map(([dx,dy])=>({x:d2.start.x+dx,y:d2.start.y+dy,dx,dy}))
    .find(p=>d2.grid[p.y]?.[p.x]===0 && !(d2.structures||[]).some(st=>st.collision.some(c=>c.x===p.x&&c.y===p.y)));
  assert.ok(nb, "H: vizinho da escada");
  f2.player = { x:nb.x, y:nb.y, px:nb.x, py:nb.y };
  const save = JSON.parse(store.get(SAVE_KEY));
  save.floor = 2; save.dungeonRun = exp; save.battleRun = null;
  save.encounter = { pressure:0, protection:4, lastResolvedId:null, pending:null };
  store.set(SAVE_KEY, JSON.stringify(save));
  const A = await boot("A"); await settleAll(A, A); await confirmFloor(A);
  activate(A, () => A.bridge.move(-nb.dx, -nb.dy));
  await settleAll(A, A); await confirmFloor(A);
  assert.equal(A.bridge.expedition.currentFloor, 1, "H: voltou ao andar 1");
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],
    [A.bridge.dungeon.exit.x,A.bridge.dungeon.exit.y], "H: chega na saída do andar 1");
  assert.equal(readSave().dungeonRun.currentFloor, 1, "H: volta persistida");
  // sai do portal e volta a ele: desce de novo, estado do andar 2 preservado
  const d1=A.bridge.dungeon;
  const off = dirs.map(([dx,dy])=>({x:d1.exit.x+dx,y:d1.exit.y+dy,dx,dy}))
    .find(p=>d1.grid[p.y]?.[p.x]===0);
  activate(A, () => A.bridge.move(off.dx, off.dy)); await settleAll(A, A); await confirmFloor(A);
  activate(A, () => A.bridge.move(-off.dx, -off.dy)); await settleAll(A, A); await confirmFloor(A);
  assert.equal(A.bridge.expedition.currentFloor, 2, "H: desceu de novo ao andar 2");
  assert.equal(readSave().dungeonRun.floors.length, 2, "H: andares preservados sem regenerar");
  console.log("H escada volta", "2->1 pela inicial, 1->2 pelo portal");
  lockManager.async = false;
}

// G2 — Guardião pela entrada real: pisar no centro gera pendente+batalha;
// fuga, derrota e nova tentativa; vitória conclui uma vez.
{
  lockManager.async = true;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const neighbor=(d,c)=>dirs.map(([dx,dy])=>({x:c.x+dx,y:c.y+dy,dx,dy}))
    .find(p=>d.grid[p.y]?.[p.x]===0 && !(d.structures||[]).some(st=>st.collision.some(q=>q.x===p.x&&q.y===p.y)));
  async function seedGuardian({hp=42,atk=999,spd=999}={}){
    seed({coins:100}); instances={}; queue=[];
    const exp=createExpedition(42,1000); ensureFloor(exp,2); ensureFloor(exp,3);
    const f3=exp.floors.find(f=>f.floor===3), nb=neighbor(f3.dungeon,f3.dungeon.exit);
    assert.ok(nb,"G2: vizinho do centro do Guardião");
    f3.player={x:nb.x,y:nb.y,px:nb.x,py:nb.y};
    const save=JSON.parse(store.get(SAVE_KEY));
    save.hp=hp; save.atk=atk; save.spd=spd; save.floor=3; save.dungeonRun=exp; save.battleRun=null;
    save.encounter={pressure:0,protection:4,lastResolvedId:null,pending:null};
    store.set(SAVE_KEY,JSON.stringify(save));
    const A=await boot("A"); await settleAll(A,A); await confirmFloor(A);
    assert.equal(A.bridge.battle,null,"G2: sem batalha antes de entrar");
    activate(A,()=>A.bridge.move(-nb.dx,-nb.dy)); await settleAll(A,A); await confirmFloor(A);
    const s=readSave();
    assert.equal(s.encounter.pending?.guardian,true,"G2: entrada real gera pendente do Guardião");
    assert.equal(s.dungeonRun.boss.attempts,1,"G2: tentativa 1");
    assert.equal(A.bridge.battle?.enemyId,"guardiao_cripta","G2: batalha do Guardião abre");
    assert.equal(modalOf(A).classList.contains("hidden"),false,"G2: modal visível");
    return {A,exp,nb,pendingId:s.encounter.pending.id};
  }
  // fuga -> volta ao centro -> nova tentativa -> vitória
  {
    const {A,pendingId}=await seedGuardian();
    const realRandom=Math.random; Math.random=()=>0;
    activate(A,()=>A.battleBtns.flee.click()); await settleAll(A,A); await confirmFloor(A);
    Math.random=realRandom;
    let s=readSave();
    assert.equal(s.dungeonRun.boss.status,"pending","G2 fuga: boss volta a pending");
    assert.equal(s.dungeonRun.status,"active","G2 fuga: expedição não conclui");
    assert.equal(s.encounter.pending,null,"G2 fuga: pendente resolvido");
    assert.equal(modalOf(A).classList.contains("hidden"),true,"G2 fuga: modal fechado");
    // sai do centro e entra de novo: nova tentativa, novo id
    const d=A.bridge.dungeon, off=neighbor(d,d.exit);
    A.bridge.S.encounter.protection=99;
    activate(A,()=>A.bridge.move(off.dx,off.dy)); await settleAll(A,A); await confirmFloor(A);
    activate(A,()=>A.bridge.move(-off.dx,-off.dy)); await settleAll(A,A); await confirmFloor(A);
    s=readSave();
    assert.equal(s.dungeonRun.boss.attempts,2,"G2 retry pós-fuga: tentativa 2");
    assert.notEqual(s.encounter.pending?.id,pendingId,"G2 retry: novo id");
    assert.equal(A.bridge.battle?.guardian,true,"G2 retry: batalha reabre");
    activate(A,()=>A.battleBtns.attack.click()); await settleAll(A,A); await confirmFloor(A);
    for(let i=0;i<6;i++){pump(); await settleAll(A,A);}
    assert.equal(readSave().battleRun?.bossState,"RAGE_ACTIVE","G2: Rage obrigatório");
    activate(A,()=>A.battleBtns.attack.click()); await settleAll(A,A); await confirmFloor(A);
    s=readSave();
    assert.equal(s.dungeonRun.status,"completed","G2 vitória: conclui");
    assert.equal(s.dungeonRun.rewards.completionClaimed,true,"G2 vitória: recompensa uma vez");
    assert.equal(s.wins,1,"G2 vitória: uma vitória");
  }
  // derrota -> acorda no início do andar 3 -> nova tentativa pela entrada real
  {
    const {A}=await seedGuardian({hp:1,atk:1,spd:1});
    activate(A,()=>A.battleBtns.attack.click()); await settleAll(A,A); await confirmFloor(A);
    let s=readSave();
    assert.equal(s.dungeonRun.boss.status,"pending","G2 derrota: boss pending");
    assert.equal(s.dungeonRun.status,"active","G2 derrota: expedição preservada");
    assert.equal(s.encounter.pending,null,"G2 derrota: pendente resolvido");
    // derrota sai da masmorra; reentra retomando a expedição no andar 3
    activate(A,()=>A.bridge.enterDungeon()); await settleAll(A,A); await confirmFloor(A);
    assert.equal(A.bridge.expedition.currentFloor,3,"G2 derrota: retoma andar 3");
    // caminho real do início ao centro (BFS), proteção alta p/ sem encontro aleatório
    const d=A.bridge.dungeon, start={x:A.bridge.player.x,y:A.bridge.player.y};
    assert.deepEqual([start.x,start.y],[d.start.x,d.start.y],"G2 derrota: volta ao início");
    const prev=new Map([[`${start.x},${start.y}`,null]]), q=[start];
    while(q.length){const p=q.shift(); if(p.x===d.exit.x&&p.y===d.exit.y)break;
      for(const[dx,dy]of dirs){const x=p.x+dx,y=p.y+dy,k=`${x},${y}`;
        if(prev.has(k)||d.grid[y]?.[x]!==0||(d.structures||[]).some(st=>st.collision.some(c=>c.x===x&&c.y===y)))continue;
        prev.set(k,{x:p.x,y:p.y,dx,dy}); q.push({x,y});}}
    const path=[]; let cur={x:d.exit.x,y:d.exit.y};
    while(prev.get(`${cur.x},${cur.y}`)){const st=prev.get(`${cur.x},${cur.y}`); path.unshift(st); cur=st;}
    assert.ok(path.length,"G2 derrota: caminho ao Guardião existe");
    A.bridge.S.encounter.protection=999; A.bridge.S.hp=42; A.bridge.S.atk=999;
    for(const st of path){A.bridge.S.encounter.protection=4; A.bridge.S.encounter.pressure=0; activate(A,()=>A.bridge.move(st.dx,st.dy)); await settleAll(A,A); await confirmFloor(A);}
    s=readSave();
    assert.equal(s.dungeonRun.boss.attempts,2,"G2 retry pós-derrota: tentativa 2");
    assert.equal(A.bridge.battle?.guardian,true,"G2 retry pós-derrota: batalha reabre");
  }
  console.log("G2 guardião entrada real","fuga/derrota/retry/vitória");
  lockManager.async=false;
}
// H2 — ciclo completo 1->2->1->2->3->2->3 com posição exata de cada andar,
// incluindo retry após falha de gravação na transição.
{
  lockManager.async=true;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const neighbor=(d,c)=>dirs.map(([dx,dy])=>({x:c.x+dx,y:c.y+dy,dx,dy}))
    .find(p=>d.grid[p.y]?.[p.x]===0 && !(d.structures||[]).some(st=>st.collision.some(q=>q.x===p.x&&q.y===p.y)));
  const floorPlayer=(s,n)=>{const f=s.dungeonRun.floors.find(x=>x.floor===n);return [f.player.x,f.player.y];};
  seed({coins:100}); instances={}; queue=[];
  const exp=createExpedition(123,1000);
  const d1=exp.floors[0].dungeon, nb1=neighbor(d1,d1.exit);
  exp.floors[0].player={x:nb1.x,y:nb1.y,px:nb1.x,py:nb1.y};
  const save=JSON.parse(store.get(SAVE_KEY));
  save.floor=1; save.dungeonRun=exp; save.battleRun=null;
  save.encounter={pressure:0,protection:999,lastResolvedId:null,pending:null};
  store.set(SAVE_KEY,JSON.stringify(save));
  const A=await boot("A"); await settleAll(A,A); await confirmFloor(A);
  A.bridge.S.encounter.protection=999;
  // 1 -> 2 pelo portal
  activate(A,()=>A.bridge.move(-nb1.dx,-nb1.dy)); await settleAll(A,A); await confirmFloor(A);
  let s=readSave();
  assert.equal(s.dungeonRun.currentFloor,2,"H2: 1->2");
  assert.deepEqual(floorPlayer(s,1),[d1.exit.x,d1.exit.y],"H2: andar 1 salvo na posição exata do portal");
  const d2=A.bridge.dungeon;
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],[d2.start.x,d2.start.y],"H2: chega no início do 2");
  // 2 -> 1 pela sala inicial (sai e volta ao tile inicial)
  let off=neighbor(d2,d2.start);
  activate(A,()=>A.bridge.move(off.dx,off.dy)); await settleAll(A,A); await confirmFloor(A);
  activate(A,()=>A.bridge.move(-off.dx,-off.dy)); await settleAll(A,A); await confirmFloor(A);
  s=readSave();
  assert.equal(s.dungeonRun.currentFloor,1,"H2: 2->1");
  assert.deepEqual(floorPlayer(s,2),[d2.start.x,d2.start.y],"H2: andar 2 salvo na posição exata da escada");
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],[d1.exit.x,d1.exit.y],"H2: retorno exato ao portal do 1");
  // 1 -> 2 de novo (sai do portal e volta)
  off=neighbor(A.bridge.dungeon,A.bridge.dungeon.exit);
  activate(A,()=>A.bridge.move(off.dx,off.dy)); await settleAll(A,A); await confirmFloor(A);
  activate(A,()=>A.bridge.move(-off.dx,-off.dy)); await settleAll(A,A); await confirmFloor(A);
  s=readSave();
  assert.equal(s.dungeonRun.currentFloor,2,"H2: 1->2 de novo");
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],[d2.start.x,d2.start.y],"H2: retorno exato ao início do 2");
  // anda até a saída do 2 (BFS) e desce ao 3; saída dos Selos exige
  // os 4 símbolos (gate testado em selos-layout), ativa no setup
  A.bridge.dungeon.symbols={arquivo:true,reliquia:true,guardiao:true,vigia:true};
  const d=A.bridge.dungeon, start={x:A.bridge.player.x,y:A.bridge.player.y};
  const prev=new Map([[`${start.x},${start.y}`,null]]), q=[start];
  while(q.length){const p=q.shift(); if(p.x===d.exit.x&&p.y===d.exit.y)break;
    for(const[dx,dy]of dirs){const x=p.x+dx,y=p.y+dy,k=`${x},${y}`;
      if(prev.has(k)||d.grid[y]?.[x]!==0||(d.structures||[]).some(st=>st.collision.some(c=>c.x===x&&c.y===y)))continue;
      prev.set(k,{x:p.x,y:p.y,dx,dy}); q.push({x,y});}}
  const path=[]; let cur={x:d.exit.x,y:d.exit.y};
  while(prev.get(`${cur.x},${cur.y}`)){const st=prev.get(`${cur.x},${cur.y}`); path.unshift(st); cur=st;}
  A.bridge.S.encounter.protection=999;
  for(const st of path){A.bridge.S.encounter.protection=4; A.bridge.S.encounter.pressure=0; activate(A,()=>A.bridge.move(st.dx,st.dy)); await settleAll(A,A); await confirmFloor(A);}
  s=readSave();
  assert.equal(s.dungeonRun.currentFloor,3,"H2: 2->3");
  assert.deepEqual(floorPlayer(s,2),[d.exit.x,d.exit.y],"H2: andar 2 salvo na posição exata do portal");
  const d3=A.bridge.dungeon;
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],[d3.start.x,d3.start.y],"H2: chega no início do 3");
  // 3 -> 2 -> 3
  off=neighbor(d3,d3.start);
  activate(A,()=>A.bridge.move(off.dx,off.dy)); await settleAll(A,A); await confirmFloor(A);
  activate(A,()=>A.bridge.move(-off.dx,-off.dy)); await settleAll(A,A); await confirmFloor(A);
  s=readSave();
  assert.equal(s.dungeonRun.currentFloor,2,"H2: 3->2");
  assert.deepEqual(floorPlayer(s,3),[d3.start.x,d3.start.y],"H2: andar 3 salvo na posição exata da escada");
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],[d.exit.x,d.exit.y],"H2: retorno exato ao portal do 2");
  off=neighbor(A.bridge.dungeon,A.bridge.dungeon.exit);
  activate(A,()=>A.bridge.move(off.dx,off.dy)); await settleAll(A,A); await confirmFloor(A);
  activate(A,()=>A.bridge.move(-off.dx,-off.dy)); await settleAll(A,A); await confirmFloor(A);
  s=readSave();
  assert.equal(s.dungeonRun.currentFloor,3,"H2: 2->3 de novo");
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],[d3.start.x,d3.start.y],"H2: retorno exato ao início do 3");
  assert.equal(s.dungeonRun.floors.length,3,"H2: três andares, sem regenerar");
  console.log("H2 ciclo andares","1-2-1-2-3-2-3 posição exata");
  // retry: falha de gravação na transição, depois retry preserva origem exata
  seed({coins:100}); instances={}; queue=[];
  const exp2=createExpedition(123,1000);
  const e1=exp2.floors[0].dungeon, enb=neighbor(e1,e1.exit);
  exp2.floors[0].player={x:enb.x,y:enb.y,px:enb.x,py:enb.y};
  const save2=JSON.parse(store.get(SAVE_KEY));
  save2.floor=1; save2.dungeonRun=exp2; save2.battleRun=null;
  save2.encounter={pressure:0,protection:999,lastResolvedId:null,pending:null};
  store.set(SAVE_KEY,JSON.stringify(save2));
  const B=await boot("B"); await settleAll(B,B); await confirmFloor(B);
  const realSet=B.localStorage.setItem; let failOnce=true;
  B.localStorage.setItem=(k,v)=>{ if(failOnce&&k===SAVE_KEY){failOnce=false; throw new Error("quota");} return realSet(k,v); };
  activate(B,()=>B.bridge.move(-enb.dx,-enb.dy)); await settleAll(B,B); await confirmFloor(B);
  assert.equal(B.bridge.expedition.currentFloor,1,"H2 retry: falha não troca de andar");
  assert.ok(B.bridge.state.persistBlocked,"H2 retry: intenção preservada");
  B.localStorage.setItem=realSet;
  activate(B,()=>B.bridge.move(1,0)); await settleAll(B,B); await confirmFloor(B); // seta dispara retry
  s=readSave();
  assert.equal(s.dungeonRun.currentFloor,2,"H2 retry: transição reaplicada");
  assert.deepEqual(floorPlayer(s,1),[e1.exit.x,e1.exit.y],"H2 retry: origem salva na posição exata");
  console.log("H2 retry transição","falha de gravação -> origem exata");
  lockManager.async=false;
}

// G3 — falha de gravação ao entrar no Guardião: retry idempotente
// (mesmo id, attempts=1, status fighting), reload e resolução única
// em fuga, derrota e vitória.
{
  lockManager.async=true;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const neighbor=(d,c)=>dirs.map(([dx,dy])=>({x:c.x+dx,y:c.y+dy,dx,dy}))
    .find(p=>d.grid[p.y]?.[p.x]===0 && !(d.structures||[]).some(st=>st.collision.some(q=>q.x===p.x&&q.y===p.y)));
  async function g3Scenario(kind, opts){
    seed({coins:100}); instances={}; queue=[];
    const exp=createExpedition(42,1000); ensureFloor(exp,2); ensureFloor(exp,3);
    const f3=exp.floors.find(f=>f.floor===3), nb=neighbor(f3.dungeon,f3.dungeon.exit);
    assert.ok(nb,`G3 ${kind}: vizinho do centro`);
    f3.player={x:nb.x,y:nb.y,px:nb.x,py:nb.y};
    const save=JSON.parse(store.get(SAVE_KEY));
    Object.assign(save,opts); save.floor=3; save.dungeonRun=exp; save.battleRun=null;
    save.encounter={pressure:0,protection:4,lastResolvedId:null,pending:null};
    store.set(SAVE_KEY,JSON.stringify(save));
    const A=await boot("A"); await settleAll(A,A); await confirmFloor(A);
    assert.equal(A.bridge.battle,null,`G3 ${kind}: sem batalha antes`);
    const realSet=A.localStorage.setItem; let failOnce=true;
    A.localStorage.setItem=(k,v)=>{ if(failOnce&&k===SAVE_KEY){failOnce=false; throw new Error("quota");} return realSet(k,v); };
    activate(A,()=>A.bridge.move(-nb.dx,-nb.dy)); await settleAll(A,A); await confirmFloor(A);
    A.localStorage.setItem=realSet;
    assert.equal(failOnce,false,`G3 ${kind}: falha injetada na transação de entrada`);
    assert.equal(A.bridge.battle,null,`G3 ${kind}: batalha não abre antes de persistir`);
    assert.equal(modalOf(A).classList.contains("hidden"),true,`G3 ${kind}: modal oculto após falha`);
    let s=readSave();
    assert.equal(s.encounter.pending,null,`G3 ${kind}: pendente não persistiu na falha`);
    assert.deepEqual([s.dungeonRun.boss.attempts,s.dungeonRun.boss.status],[0,"pending"],
      `G3 ${kind}: rollback desfaz tentativa`);
    const blocked=A.bridge.state.persistBlocked;
    assert.ok(blocked?.outcome?.pending?.guardian,`G3 ${kind}: intenção do Guardião capturada`);
    const pendingId=blocked.outcome.pending.id;
    assert.deepEqual(blocked.outcome.guardianAttempt,
      {encounterId:pendingId,attempts:1,status:"fighting"},`G3 ${kind}: estado esperado capturado`);
    // retry pela seta (fluxo real)
    activate(A,()=>A.bridge.move(1,0)); await settleAll(A,A); await confirmFloor(A);
    s=readSave();
    assert.equal(s.encounter.pending?.id,pendingId,`G3 ${kind}: mesmo id após retry`);
    assert.deepEqual([s.dungeonRun.boss.attempts,s.dungeonRun.boss.status],[1,"fighting"],
      `G3 ${kind}: attempts=1 e fighting após retry`);
    assert.equal(A.bridge.battle?.enemyId,"guardiao_cripta",`G3 ${kind}: batalha abre após retry`);
    assert.equal(A.bridge.battle?.encounterId,pendingId,`G3 ${kind}: batalha com mesmo id`);
    assert.equal(modalOf(A).classList.contains("hidden"),false,`G3 ${kind}: modal visível`);
    const coinsAfterRetry=s.coins;
    // repetir recuperação/retry: idempotente
    activate(A,()=>A.bridge.retryPersistBlocked()); await settleAll(A,A); await confirmFloor(A);
    activate(A,()=>A.bridge.recoverPendingEncounter()); await settleAll(A,A); await confirmFloor(A);
    s=readSave();
    assert.deepEqual([s.dungeonRun.boss.attempts,s.dungeonRun.boss.status,s.encounter.pending?.id,s.coins],
      [1,"fighting",pendingId,coinsAfterRetry],`G3 ${kind}: retry repetido não duplica`);
    // reload: nova instância restaura a mesma batalha
    const B=await boot("B"); await settleAll(A,B);
    assert.equal(B.bridge.battle?.encounterId,pendingId,`G3 ${kind}: reload mesma batalha`);
    assert.equal(B.bridge.battle?.guardian,true,`G3 ${kind}: reload Guardião`);
    s=readSave();
    assert.deepEqual([s.dungeonRun.boss.attempts,s.dungeonRun.boss.status],[1,"fighting"],
      `G3 ${kind}: reload sem nova tentativa`);
    return {A,B,pendingId,coinsBefore:coinsAfterRetry};
  }
  // fuga
  {
    const {B}=await g3Scenario("fuga",{hp:42,atk:999,spd:999});
    const realRandom=Math.random; Math.random=()=>0;
    activate(B,()=>B.battleBtns.flee.click()); await settleAll(B,B); await confirmFloor(B);
    Math.random=realRandom;
    const s=readSave();
    assert.deepEqual([s.dungeonRun.boss.attempts,s.dungeonRun.boss.status,s.dungeonRun.status,
      s.encounter.pending,s.battleRun,s.wins,s.coins],[1,"pending","active",null,null,0,100],
      "G3 fuga: resolução única sem recompensa/conclusão");
    assert.equal(modalOf(B).classList.contains("hidden"),true,"G3 fuga: modal fechado");
  }
  // derrota
  {
    const {B}=await g3Scenario("derrota",{hp:1,atk:1,spd:1});
    activate(B,()=>B.battleBtns.attack.click()); await settleAll(B,B); await confirmFloor(B);
    const s=readSave();
    assert.deepEqual([s.dungeonRun.boss.attempts,s.dungeonRun.boss.status,s.dungeonRun.status,
      s.encounter.pending,s.battleRun,s.wins,s.coins],[1,"pending","active",null,null,0,80],
      "G3 derrota: penalidade existente uma vez, resolução única sem recompensa/conclusão");
  }
  // vitória
  {
    const {B,pendingId}=await g3Scenario("vitória",{hp:42,atk:999,spd:999});
    const battleCoins=B.bridge.battle.coins;
    activate(B,()=>B.battleBtns.attack.click()); await settleAll(B,B); await confirmFloor(B);
    for(let i=0;i<6;i++){pump(); await settleAll(B,B);}
    assert.equal(readSave().battleRun?.bossState,"RAGE_ACTIVE","G3 vitória: Rage obrigatório");
    const realRandomV=Math.random; Math.random=()=>0.99;
    activate(B,()=>B.battleBtns.attack.click()); await settleAll(B,B); await confirmFloor(B);
    Math.random=realRandomV;
    let s=readSave();
    assert.deepEqual([s.dungeonRun.boss.attempts,s.dungeonRun.boss.status,s.dungeonRun.status,
      s.dungeonRun.rewards.completionClaimed,s.encounter.pending,s.battleRun,s.wins],
      [1,"defeated","completed",true,null,null,1],"G3 vitória: conclusão única");
    assert.equal(s.coins,100+210,"G3 vitória: primeira vitória 10x uma vez");
    assert.equal(s.inv.pocao,3,"G3 vitória: poção uma vez");
    // repetir recuperação após resolução não ressuscita nem duplica
    activate(B,()=>B.bridge.retryPersistBlocked()); await settleAll(B,B); await confirmFloor(B);
    activate(B,()=>B.bridge.recoverPendingEncounter()); await settleAll(B,B); await confirmFloor(B);
    s=readSave();
    assert.deepEqual([s.coins,s.wins,s.encounter.pending,s.encounter.lastResolvedId],
      [310,1,null,pendingId],"G3 vitória: sem duplicar após retry/recover");
  }
  console.log("G3 retry guardião","falha gravação/idempotente/reload/fuga/derrota/vitória");
  lockManager.async=false;
}


// I — navegação v40: confirmação, cancelamento sem gravar, anti-redisparo
{
  lockManager.async = true;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const neighbor=(d,c)=>dirs.map(([dx,dy])=>({x:c.x+dx,y:c.y+dy,dx,dy}))
    .find(p=>d.grid[p.y]?.[p.x]===0 && !(d.structures||[]).some(st=>st.collision.some(q=>q.x===p.x&&q.y===p.y)));
  seed({coins:100}); instances={}; queue=[];
  const exp=createExpedition(777,1000);
  const f1=exp.floors[0], nb=neighbor(f1.dungeon,f1.dungeon.exit);
  assert.ok(nb,"I: vizinho do portal");
  f1.player={x:nb.x,y:nb.y,px:nb.x,py:nb.y};
  const save=JSON.parse(store.get(SAVE_KEY));
  save.floor=1; save.dungeonRun=exp; save.battleRun=null;
  save.encounter={pressure:0,protection:4,lastResolvedId:null,pending:null};
  store.set(SAVE_KEY,JSON.stringify(save));
  const A=await boot("A"); await settleAll(A,A);
  const rev0=readSave()._rev, raw0=store.get(SAVE_KEY);
  // aproximar abre a pergunta, sem mover/gravar/trocar de andar; repetir não duplica
  activate(A,()=>A.bridge.move(-nb.dx,-nb.dy)); await settle();
  activate(A,()=>A.bridge.move(-nb.dx,-nb.dy)); await settle();
  activate(A,()=>A.bridge.move(1,0)); await settle();
  assert.ok(A.bridge.floorConfirm,"I: confirmação aberta");
  assert.equal(A.bridge.floorConfirm.kind,"down","I: pergunta de descida");
  assert.equal(A.els.get("#floor-confirm").classList.contains("hidden"),false,"I: modal visível");
  assert.match(A.els.get("#floor-confirm-text").textContent,/descer para o próximo andar/,"I: texto descida");
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],[nb.x,nb.y],"I: não moveu antes do Sim");
  assert.equal(A.bridge.expedition.currentFloor,1,"I: continua no andar 1");
  assert.equal(store.get(SAVE_KEY),raw0,"I: abrir/cancelar pergunta não grava");
  // Não: fecha, estado intacto, mesma tentativa não reabre desta posição
  activate(A,()=>A.els.get("#floor-confirm-no").click()); await settle();
  assert.equal(A.bridge.floorConfirm,null,"I: Não fecha");
  assert.equal(store.get(SAVE_KEY),raw0,"I: Não não grava");
  activate(A,()=>A.bridge.move(-nb.dx,-nb.dy)); await settle();
  assert.equal(A.bridge.floorConfirm,null,"I: suprimido após Não na mesma posição");
  assert.equal(A.bridge.expedition.currentFloor,1,"I: sem transição após Não");
  // sair da posição e voltar rearma; Sim desce uma vez só
  const off=neighbor(A.bridge.dungeon,{x:nb.x,y:nb.y});
  // passo para longe do portal (não em direção a ele)
  const away=dirs.map(([dx,dy])=>({x:nb.x+dx,y:nb.y+dy,dx,dy}))
    .find(p=>A.bridge.dungeon.grid[p.y]?.[p.x]===0 && !(p.x===f1.dungeon.exit.x&&p.y===f1.dungeon.exit.y));
  activate(A,()=>A.bridge.move(away.dx,away.dy)); await settleAll(A,A);
  activate(A,()=>A.bridge.move(-away.dx,-away.dy)); await settleAll(A,A);
  activate(A,()=>A.bridge.move(-nb.dx,-nb.dy)); await settle();
  assert.ok(A.bridge.floorConfirm,"I: rearmou após sair e voltar");
  activate(A,()=>A.els.get("#floor-confirm-yes").click());
  activate(A,()=>A.els.get("#floor-confirm-yes").click()); // clique duplo não duplica
  await settleAll(A,A);
  assert.equal(A.bridge.expedition.currentFloor,2,"I: Sim desce ao andar 2 uma vez");
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],
    [A.bridge.dungeon.start.x,A.bridge.dungeon.start.y],"I: chega na escada do andar 2");
  // chegada desarmada: sair e voltar à escada pergunta (não sobe sozinho)
  const d2=A.bridge.dungeon, off2=neighbor(d2,d2.start);
  activate(A,()=>A.bridge.move(off2.dx,off2.dy)); await settleAll(A,A);
  activate(A,()=>A.bridge.move(-off2.dx,-off2.dy)); await settle();
  assert.ok(A.bridge.floorConfirm,"I: voltar à escada pergunta antes de subir");
  assert.equal(A.bridge.floorConfirm.kind,"up","I: pergunta de subida");
  assert.equal(A.bridge.expedition.currentFloor,2,"I: não subiu sem Sim");
  activate(A,()=>A.els.get("#floor-confirm-no").click()); await settle();
  assert.equal(A.bridge.expedition.currentFloor,2,"I: Não mantém andar 2");
  console.log("I navegação confirmação","pergunta/Não sem gravar/Sim uma vez/anti-redisparo");
  lockManager.async=false;
}

// J — v40 pós-auditoria: movimento durante a transação suspensa do Sim
// (teclado e toque reais, repetição) não entra; exatamente uma transição.
{
  lockManager.async = true;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const neighbor=(d,c)=>dirs.map(([dx,dy])=>({x:c.x+dx,y:c.y+dy,dx,dy}))
    .find(p=>d.grid[p.y]?.[p.x]===0 && !(d.structures||[]).some(st=>st.collision.some(q=>q.x===p.x&&q.y===p.y)));
  seed({coins:100}); instances={}; queue=[];
  const exp=createExpedition(888,1000);
  const f1=exp.floors[0], nb=neighbor(f1.dungeon,f1.dungeon.exit);
  assert.ok(nb,"J: vizinho do portal");
  f1.player={x:nb.x,y:nb.y,px:nb.x,py:nb.y};
  const save=JSON.parse(store.get(SAVE_KEY));
  save.floor=1; save.dungeonRun=exp; save.battleRun=null;
  save.encounter={pressure:0,protection:4,lastResolvedId:null,pending:null};
  store.set(SAVE_KEY,JSON.stringify(save));
  const A=await boot("A"); await settleAll(A,A);
  const keyFor=(dx,dy)=>dx>0?"ArrowRight":dx<0?"ArrowLeft":dy>0?"ArrowDown":"ArrowUp";
  const dirFor=(dx,dy)=>dx>0?"right":dx<0?"left":dy>0?"down":"up";
  const keydown=(key)=>activate(A,()=>{ for(const fn of A.docListeners.keydown||[])
    fn({key,preventDefault(){}}); });
  const touch=(dir)=>activate(A,()=>A.dirBtns[dir].click()); // joystick substituiu setas; clique fake = teclado
  // evento real de teclado em direção ao portal abre a confirmação
  keydown(keyFor(-nb.dx,-nb.dy)); await settle();
  assert.ok(A.bridge.floorConfirm,"J: teclado real abre confirmação");
  // segura o Web Lock: a transação do Sim fica deliberadamente suspensa
  let releaseLock; const held=lockManager.request("test-hold",
    ()=>new Promise(r=>{releaseLock=r;}));
  await settle();
  const raw0=store.get(SAVE_KEY);
  activate(A,()=>A.els.get("#floor-confirm-yes").click());
  await settle();
  assert.equal(A.bridge.floorTransitionBusy,true,"J: transição ocupada durante suspensão");
  assert.equal(A.bridge.floorConfirm,null,"J: modal fechado após Sim");
  // repetição de tecla, toque e chamadas diretas durante a janela suspensa
  for(let i=0;i<3;i++){ keydown("ArrowLeft"); keydown("ArrowRight");
    keydown("ArrowUp"); keydown("ArrowDown"); }
  for(const d of ["left","right","up","down"]) touch(d);
  activate(A,()=>{ A.bridge.move(1,0); A.bridge.move(-1,0); A.bridge.move(0,1); });
  await settle();
  assert.equal(A.bridge.expedition.currentFloor,1,"J: sem troca de andar durante suspensão");
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],[nb.x,nb.y],
    "J: nenhum movimento adicional durante suspensão");
  assert.equal(A.bridge.floorConfirm,null,"J: nenhuma nova confirmação durante suspensão");
  assert.equal(store.get(SAVE_KEY),raw0,"J: nada gravado durante suspensão");
  A.timers.length=0; // holdDelay fake não deve virar intervalo real no flush
  // libera: exatamente uma transição, chegada correta e bloqueio liberado
  releaseLock(); await held; await settleAll(A,A);
  assert.equal(A.bridge.floorTransitionBusy,false,"J: bloqueio liberado após conclusão");
  assert.equal(A.bridge.expedition.currentFloor,2,"J: exatamente uma descida");
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],
    [A.bridge.dungeon.start.x,A.bridge.dungeon.start.y],"J: chegada na escada do andar 2");
  assert.equal(A.bridge.floorConfirm,null,"J: chegada desarmada, sem redisparo");
  // toque real sai da escada; teclado real volta e pergunta; Esc cancela
  const off=neighbor(A.bridge.dungeon,A.bridge.dungeon.start);
  touch(dirFor(off.dx,off.dy)); A.timers.length=0; await settleAll(A,A);
  assert.deepEqual([A.bridge.player.x,A.bridge.player.y],[off.x,off.y],
    "J: toque real move após liberação");
  keydown(keyFor(-off.dx,-off.dy)); await settle();
  assert.ok(A.bridge.floorConfirm,"J: voltar à escada pergunta (teclado real)");
  assert.equal(A.bridge.floorConfirm.kind,"up","J: pergunta de subida");
  keydown("Escape"); await settle();
  assert.equal(A.bridge.floorConfirm,null,"J: Esc cancela");
  assert.equal(A.bridge.expedition.currentFloor,2,"J: cancelamento mantém andar 2");
  console.log("J transição suspensa","teclado/toque repetidos bloqueados/uma transição/bloqueio liberado");
  lockManager.async=false;
}


// K D14 aba ativa única + D15 failpoint
{
  seed({coins:100}); instances={}; queue=[]; lockManager.enforceD14=true; lockManager.activeHeld=false; lockManager.activeWaiters=[];
  const A=await boot("A"); await settleAll(A,A);
  const B=await boot("B"); await settle();
  assert.equal(A.bridge.activeTabState,"owner","K A dona");
  assert.equal(B.bridge.activeTabState,"blocked","K B bloqueada");
  assert.equal(B.els.get("#other-tab-warning").classList.contains("hidden"),false,"K mensagem visível");
  const raw0=store.get(SAVE_KEY);
  const r=await activate(B,()=>B.bridge.transactNoop());
  assert.equal(r.reason,"other-tab","K B não grava");
  assert.equal(store.get(SAVE_KEY),raw0,"K save intacto");
  // D15 failpoint before-write na dona: checkpoint falha, bytes intactos; retry ok
  activate(A,()=>A.bridge.setFailpoint({point:"before-write",times:1}));
  const rf=await activate(A,()=>A.bridge.transactNoop());
  assert.equal(store.get(SAVE_KEY),raw0,"K D15 bytes preservados");
  // fecha A (pagehide libera hold) -> B assume
  activate(A,()=>{ for(const fn of A.listeners.pagehide||[]) fn(); });
  await settle(); await settleAll(B,B);
  assert.equal(B.bridge.activeTabState,"owner","K B assume após A fechar");
  lockManager.enforceD14=false;
  console.log("K D14 aba única + D15 failpoint OK");
}

console.log("INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/G4/H/H2/I/J fase1b");
rmSync(tmp, { recursive: true, force: true });
