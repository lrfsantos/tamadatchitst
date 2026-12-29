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

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = join(root, "tests", ".integration-tabs-tmp");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
for (const f of ["data.js", "rules.js", "dungeon.js", "app.js"]) {
  let src = readFileSync(join(root, "js", f), "utf8").replace(/\?v=\d+/g, "");
  if (f === "app.js") src += `
;globalThis.__testBridge = {
  recoverPendingEncounter,
  get txBusy() { return txBusy; },
  get state() { return { inBattle, battleRun: S?.battleRun || null,
    pending: S?.encounter?.pending || null, persistBlocked }; },
  transactNoop: () => transact("test-noop", () => ({ noop: true })),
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
export function drawMonster(){} export function drawHomeScene(){}
export function drawPoop(){} export function drawSprite(){return true;}
export function drawArena(){} export function drawTexture(){}
export function floorPattern(){return null;} export function tileImg(){return null;}
`);

const SAVE_KEY = "umbra-pals-test-save-v1";
const EVENT_LIMIT = 60; // teto anti-loop: passar disso = recursão adoção↔save
let store, queue, instances, log;
// Web Locks compartilhado entre instâncias: exclusão mútua real com fila;
// callback síncrono quando livre (determinístico), enfileira quando ocupado.
const lockManager = { held: false, waiters: [], async: false,
  request(name, cb) {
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
    const b = makeEl(); b.dataset.dir = d; inst.dirBtns[d] = b;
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
      colors: dungeon.enemies[0].kind.colors, hp: foeHp, maxHp: 26,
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
{
  const { A, B } = await twoTabs();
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
{
  const { A, B } = await twoTabs();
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
function assertBattleVisible(A, B, id, label) {
  const s = readSave();
  assert.equal(s.encounter.pending?.id, id, `${label}: pending id`);
  assert.equal(s.battleRun?.encounterId, id, `${label}: battleRun id`);
  for (const [name, inst] of [["A", A], ["B", B]]) {
    assert.equal(modalOf(inst).classList.contains("hidden"), false,
      `${label}: modal visível na aba ${name}`);
    assert.equal(transitionOf(inst).classList.contains("hidden"), true,
      `${label}: transição não bloqueia aba ${name}`);
    assert.equal(foeNameOf(inst), s.battleRun.name, `${label}: mesmo inimigo aba ${name}`);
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

rmSync(tmp, { recursive: true, force: true });
console.log("INTEGRATION-TABS OK cenários E1-E8 + F1-F9 sincronização visual");
