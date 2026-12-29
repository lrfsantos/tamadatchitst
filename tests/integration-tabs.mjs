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
const lockManager = { held: false, waiters: [],
  request(name, cb) {
    if (this.held) return new Promise(res => this.waiters.push({ cb, res }));
    this.held = true;
    try { return Promise.resolve(cb()); }
    finally {
      this.held = false;
      const next = this.waiters.shift();
      if (next) queueMicrotask(() => this.request(name, next.cb).then(next.res));
    }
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
  const inst = { name, timers: [], listeners: {}, els: new Map(), battleBtns: {},
    saves: 0, events: 0, adoptionsSeen: 0 };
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
      return [];
    },
    createElement() { return makeEl(); },
    addEventListener() {},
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
function seedEncounter({ hp = 42, foeHp = 26, foeAtk = 6, coins = 100 } = {}) {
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
  const pending = { id: "enc-abas", enemyId: "sombriza", floor: 1, region: "normal",
    returnPos: { x: 6, y: 5 }, template };
  store.set(SAVE_KEY, JSON.stringify({
    v: 1, lineId: "brumim", name: "Brumim", stage: 0, level: 1, xp: 0, coins,
    hp, maxHp: 42, atk: 9, def: 6, spd: 10,
    hunger: 80, happy: 70, energy: 90, bond: 10, clean: 85, poops: 0,
    inv: { fruta: 3, pocao: 2 }, floor: 1, wins: 0, chestsOpened: 0,
    sleep: null, lastSeenAt: Date.now(),
    logs: { dungeon: [], battle: [] }, pet: { day: "", count: 0 },
    encounter: { pressure: 0, protection: 0, pending, lastResolvedId: null },
    dungeonRun: { dungeon, player: { x: 6, y: 5, px: 6, py: 5 } },
    battleRun: { foeIndex: -1, ...template, encounterId: pending.id, returnPos: pending.returnPos },
  }));
}
async function twoTabs(opts) {
  if (opts && opts.encounterSeed) seedEncounter(opts); else seed(opts);
  const A = await boot("A"); const B = await boot("B");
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

rmSync(tmp, { recursive: true, force: true });
console.log("INTEGRATION-TABS OK cenários E1-E8");
