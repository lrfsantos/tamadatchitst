// E2 Web Locks — concorrência determinística entre duas instâncias do
// js/app.js real: lock manager manual compartilhado (a concessão é
// controlada pelo teste, então duas intenções podem estar enfileiradas
// antes de qualquer gravação — o interleaving que E7/E8 não cobriam),
// localStorage compartilhado e eventos storage só para a outra aba.
// Limitação: simulação Node, não navegador/aparelho real.
// Uso: node tests/fase1a-e2.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = join(root, "tests", ".fase1a-e2-tmp");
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

const SAVE_KEY = "umbra-pals-test-save-v1";
let store, events, instances, failSet = false;
let rngQueue = [], rngDefault = 0.99, rngCalls = 0;
const realRandom = Math.random;
Math.random = () => { rngCalls++; return rngQueue.length ? rngQueue.shift() : rngDefault; };
const setRng = (q, d = 0.99) => { rngQueue = [...q]; rngDefault = d; };

/* Lock manager manual: request só enfileira; o teste concede um por vez,
   ativando os globais da instância dona antes de rodar a intenção. */
const lockManager = {
  heldBy: null, queue: [],
  request(owner, name, cb) {
    assert.equal(name, `${SAVE_KEY}:write`, "lock namespaced pela chave do save");
    return new Promise(resolve => this.queue.push({ owner, cb, resolve }));
  },
  grantNext() {
    const job = this.queue.shift();
    if (!job) return false;
    this.heldBy = job.owner;
    const result = activate(instances[job.owner], job.cb);
    this.heldBy = null;
    job.resolve(result);
    return true;
  },
  grantAll(limit = 50) {
    let n = 0;
    while (this.queue.length) {
      if (++n > limit) throw new Error("LOOP de transações sem estabilizar");
      this.grantNext();
    }
    return n;
  },
  // Fechar a aba libera o lock dela e descarta pedidos dela (semântica
  // do navegador); a fila das outras continua.
  close(owner) {
    if (this.heldBy === owner) this.heldBy = null;
    this.queue = this.queue.filter(j => j.owner !== owner);
  },
  reset() { this.heldBy = null; this.queue = []; },
};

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
    setAttribute() {},
    click() { for (const fn of this._listeners.click || []) fn(); if (this.onclick) this.onclick(); },
  };
}

function makeInstance(name, { locks = true } = {}) {
  const inst = { name, timers: [], listeners: {}, els: new Map(), saves: 0, frameCb: null };
  inst.docListeners = {}; inst.battleBtns = {}; inst.dirBtns = {}; inst.careBtns = {}; inst.devBtns = {};
  for (const a of ["attack", "skill", "potion", "flee"]) {
    const b = makeEl(); b.dataset.battle = a; inst.battleBtns[a] = b;
  }
  for (const d of ["up", "down", "left", "right"]) {
    const b = makeEl(); b.dataset.dir = d; inst.dirBtns[d] = b; b.click = () => { const k = {up:"ArrowUp",down:"ArrowDown",left:"ArrowLeft",right:"ArrowRight"}[d]; for (const fn of (inst.docListeners.keydown || [])) fn({ key: k, preventDefault() {} }); }; 
  }
  for (const a of ["feed", "play", "train", "bath", "clean", "rest"]) {
    const b = makeEl(); b.dataset.action = a; inst.careBtns[a] = b;
  }
  for (const a of ["coins", "energy", "hp", "needs", "xp", "level", "evolve", "wake", "floor", "items", "bond", "wipe"]) {
    const b = makeEl(); b.dataset.dev = a; inst.devBtns[a] = b;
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
      if (sel === "[data-action]") return Object.values(inst.careBtns);
      if (sel === "[data-dev]") return Object.values(inst.devBtns);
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
      if (failSet) throw new Error("QuotaExceededError simulado");
      const old = store.has(k) ? store.get(k) : null;
      store.set(k, String(v));
      if (k !== SAVE_KEY) return;
      inst.saves++;
      for (const other of Object.values(instances))
        if (other !== inst) events.push({ to: other.name, key: k, oldValue: old, newValue: String(v) });
    },
    removeItem: k => store.delete(k),
  };
  inst.navigator = locks
    ? { locks: { request: (n, a, b) => n.endsWith(":active-tab") ? Promise.resolve((b || a)({ name: n })) : lockManager.request(name, n, b || a) } }
    : {};
  return inst;
}

function activate(inst, fn) {
  globalThis.document = inst.document;
  globalThis.window = inst.window;
  globalThis.localStorage = inst.localStorage;
  Object.defineProperty(globalThis, "navigator", { value: inst.navigator, configurable: true });
  globalThis.setTimeout = f => { inst.timers.push(f); return inst.timers.length; };
  globalThis.clearTimeout = () => {};
  globalThis.requestAnimationFrame = cb => { inst.frameCb = cb; };
  globalThis.cancelAnimationFrame = () => {};
  globalThis.location = { protocol: "file:" };
  globalThis.confirm = () => true;
  return fn();
}
function pumpEvents() {
  let n = 0;
  while (events.length) {
    if (++n > 60) throw new Error("LOOP de eventos storage");
    const ev = events.shift();
    const to = instances[ev.to];
    if (to) activate(to, () => { for (const fn of to.listeners.storage || []) fn(ev); });
  }
}
async function settle() {
  for (let i = 0; i < 30; i++) {
    lockManager.grantAll(); pumpEvents();
    await Promise.resolve(); // drena microtasks do scheduler das instâncias
    if (!lockManager.queue.length && !events.length) break;
  }
  assert.equal(lockManager.queue.length + events.length, 0, "settle estabiliza");
}
function flushTimers(inst) {
  const t = inst.timers; inst.timers = [];
  activate(inst, () => { for (const fn of t) fn(); });
}
let bootSeq = 0;
async function boot(name, opts) {
  const inst = makeInstance(name, opts);
  instances[name] = inst;
  await activate(inst, () =>
    import(pathToFileURL(join(tmp, "app.js")).href + `?inst=${name}&seq=${++bootSeq}`));
  return inst;
}
function baseSave(extra = {}) {
  return {
    v: 1, lineId: "brumim", name: "Brumim", stage: 0, level: 1, xp: 0, coins: 100,
    hp: 42, maxHp: 42, atk: 9, def: 6, spd: 10,
    hunger: 80, happy: 70, energy: 90, bond: 10, clean: 85, poops: 0,
    inv: { fruta: 3, pocao: 2 }, floor: 1, wins: 0, chestsOpened: 0,
    sleep: null, lastSeenAt: Date.now(),
    logs: { dungeon: [], battle: [] }, pet: { day: "", count: 0 },
    encounter: { pressure: 0, protection: 0, pending: null, lastResolvedId: null },
    dungeonRun: null, battleRun: null, ...extra,
  };
}
function dungeonRun({ x = 5, y = 5 } = {}) {
  const dungeon = {
    floor: 1, W: 21, H: 15, grid: Array.from({ length: 15 }, () => Array(21).fill(0)),
    start: { x: 1, y: 1 }, exit: { x: 19, y: 13 }, chests: [], enemies: [],
    portalClaimed: false,
  };
  return { dungeon, player: { x, y, px: x, py: y } };
}
function seed(save) {
  store = new Map(); events = []; instances = {}; failSet = false;
  lockManager.reset();
  if (save) store.set(SAVE_KEY, JSON.stringify(save));
}
const readSave = () => JSON.parse(store.get(SAVE_KEY));
async function twoTabs(save) {
  seed(save);
  const A = await boot("A"); const B = await boot("B");
  await settle();
  A.timers = []; B.timers = [];
  return { A, B };
}
function encounterSeed({ foeHp = 1, hp = 42 } = {}) {
  const template = { name: "Sombriza", kind: "blob",
    colors: { body: "#1c1836", belly: "#2e2760", accent: "#8b6ff0", eye: "#ffd75e" },
    hp: foeHp, maxHp: 26, atk: 6, def: 3, spd: 6, xp: 14, coins: 12,
    enemyId: "sombriza", phase: "player" };
  const pending = { id: "enc-e2", enemyId: "sombriza", floor: 1, region: "normal",
    returnPos: { x: 6, y: 5 }, template };
  return baseSave({ hp,
    encounter: { pressure: 0, protection: 0, pending, lastResolvedId: null },
    dungeonRun: dungeonRun({ x: 6, y: 5 }),
    battleRun: { foeIndex: -1, ...template, encounterId: pending.id, returnPos: pending.returnPos } });
}

// 1) Resolução simultânea do mesmo encounterId: as duas intenções de
// ataque estão enfileiradas antes de qualquer gravação; só uma resolve.
{
  const { A, B } = await twoTabs(encounterSeed({ foeHp: 1 }));
  setRng([], 0.99);
  activate(A, () => A.battleBtns.attack.click());
  activate(B, () => B.battleBtns.attack.click());
  assert.equal(lockManager.queue.length, 2, "1: duas intenções antes de gravar");
  lockManager.grantNext(); // A ataca: golpe fatal, fase pendente
  let s = readSave();
  assert.ok(s.battleRun.hp <= 0, "1: golpe fatal de A gravado");
  lockManager.grantNext(); // B adota e não dá golpe extra
  s = readSave();
  assert.equal(s.wins, 0, "1: B não resolveu por cima");
  flushTimers(A); flushTimers(B); // foeTurn das duas enfileirado
  await settle();
  s = readSave();
  assert.deepEqual([s.wins, s.coins, s.encounter.protection, s.encounter.pending,
    s.encounter.lastResolvedId, s.dungeonRun.player.x],
    [1, 112, 4, null, "enc-e2", 6], "1: uma recompensa, uma proteção, um retorno");
  console.log("E2-1 resolução simultânea exatamente-uma-vez OK");
}

// 2) Criação simultânea de encontro: dois movimentos enfileirados,
// um único pendente/inimigo/batalha.
{
  const save = baseSave({ dungeonRun: dungeonRun(),
    encounter: { pressure: 100, protection: 0, pending: null, lastResolvedId: null } });
  const { A, B } = await twoTabs(save);
  setRng([0, 0, 0.5], 0.99); // sorteio dispara, inimigo, moedas do molde
  activate(A, () => A.dirBtns.right.click());
  activate(B, () => B.dirBtns.right.click());
  assert.equal(lockManager.queue.length, 2, "2: dois movimentos antes de gravar");
  await settle();
  const s = readSave();
  assert.ok(s.encounter.pending, "2: pendente criado");
  assert.equal(s.battleRun.encounterId, s.encounter.pending.id, "2: uma batalha, do mesmo encontro");
  assert.deepEqual([s.dungeonRun.player.x, s.encounter.pressure], [6, 0],
    "2: um passo só, pressão zerada");
  console.log(`E2-2 criação simultânea de encontro OK (id=${s.encounter.pending.id})`);
}

// 3) Movimento simultâneo sem encontro: o segundo revalida sobre a
// posição adotada em vez de sobrescrever o primeiro.
{
  const { A, B } = await twoTabs(baseSave({ dungeonRun: dungeonRun() }));
  setRng([], 0.99);
  const rev0 = readSave()._rev || 0;
  activate(A, () => A.dirBtns.right.click());
  activate(B, () => B.dirBtns.right.click());
  await settle();
  const s = readSave();
  assert.equal(s.dungeonRun.player.x, 7, "3: dois passos sequenciais, nenhum perdido");
  assert.equal(s.encounter.pressure, 16, "3: pressão dos dois passos");
  assert.ok(s._rev >= rev0 + 2, "3: revisões distintas");
  console.log("E2-3 movimento simultâneo sem sobrescrita OK");
}

// 4) Escritor antigo (cuidado) enfileirado antes de escritor novo
// (dev coins): ao executar, aplica sobre o estado vigente.
{
  const { A, B } = await twoTabs(baseSave());
  activate(B, () => B.careBtns.feed.click());
  activate(A, () => A.devBtns.coins.click());
  lockManager.grantNext(); // B alimenta sobre o estado inicial
  lockManager.grantNext(); // A adota e soma moedas sem apagar o cuidado
  await settle();
  const s = readSave();
  assert.equal(s.coins, 1100, "4: moedas do escritor novo preservadas");
  assert.ok(s.hunger > 80, "4: cuidado do escritor antigo preservado");
  console.log("E2-4 escritor antigo revalida sobre estado vigente OK");
}

// 5) Empate divergente de revisão: desempate por horário/instância;
// vencedor remoto é adotado, perdedor remoto é reparado.
{
  const { A, B } = await twoTabs(baseSave());
  let s = readSave();
  const rev = s._rev || 0;
  s = { ...s, _instance: "outra-aba", _savedAt: Date.now() + 100000, coins: 555 };
  store.set(SAVE_KEY, JSON.stringify(s)); // mesmo _rev, conteúdo divergente vencedor
  activate(B, () => B.devBtns.coins.click());
  await settle();
  s = readSave();
  assert.equal(s.coins, 1555, "5: intenção aplicada sobre o vencedor do empate");
  assert.ok(s._rev > rev, "5: revisão avança a partir do empate");

  const rev2 = s._rev || 0;
  const stale = { ...s, _instance: "aba-atrasada", _savedAt: 1, coins: 1 };
  store.set(SAVE_KEY, JSON.stringify(stale)); // empate perdedor
  activate(A, () => A.careBtns.feed.click());
  await settle();
  s = readSave();
  assert.equal(s.coins, 1555, "5: empate perdedor não regride o estado");
  assert.ok(s._rev > rev2, "5: armazenamento reparado com revisão nova");
  console.log("E2-5 empate divergente de revisão OK");
}

// 6) Reset com outra aba aberta + novo personagem + aba antiga:
// tombstone com geração impede ressurreição em qualquer ordem.
{
  const { A, B } = await twoTabs(baseSave());
  activate(B, () => B.careBtns.feed.click()); // intenção antiga enfileirada
  activate(A, () => A.document.querySelector("#reset-btn").click());
  lockManager.grantNext(); // B alimenta primeiro (ainda válido)
  lockManager.grantNext(); // A reseta: tombstone geração 1
  await settle();
  let s = readSave();
  assert.deepEqual([s._deleted, s._generation], [true, 1], "6: tombstone gravado");
  // B tenta agir depois do reset: adota o apagamento, não ressuscita
  activate(B, () => B.careBtns.feed.click());
  await settle();
  s = readSave();
  assert.equal(s._deleted, true, "6: aba antiga não ressuscita o save");
  assert.equal(B.document.querySelector("#starter-screen").classList.contains("hidden"),
    false, "6: aba antiga volta ao starter");
  // Novo personagem em B reconhece o tombstone e nasce na geração 1
  B.document.querySelector("#monster-name").value = "Novo";
  activate(B, () => B.document.querySelector("#start-btn").click());
  lockManager.grantAll(); await Promise.resolve();
  events.length = 0; // A suspensa: não recebeu o evento do novo save
  s = readSave();
  assert.deepEqual([s.name, s.coins, s._generation], ["Novo", 60, 1],
    "6: novo personagem após reset, mesma geração do tombstone");
  // A (geração antiga) tenta agir sobre o monstro novo: adota e aborta
  activate(A, () => A.devBtns.coins.click());
  await settle();
  s = readSave();
  assert.equal(s.coins, 60, "6: intenção de geração antiga não toca o novo save");
  console.log("E2-6 reset/tombstone/geração OK");
}

// 7) Falha de gravação na ação de batalha: retry idêntico, sem re-sortear.
{
  const { A } = await twoTabs(encounterSeed({ foeHp: 26 }));
  setRng([], 0.5);
  failSet = true;
  const calls0 = rngCalls;
  activate(A, () => A.battleBtns.attack.click());
  await settle();
  let s = readSave();
  assert.equal(s.battleRun.hp, 26, "7: nada persistido com setItem falhando");
  assert.ok(A.document.querySelector("#toast").textContent.includes("salvar a ação"),
    "7: mensagem de retry ao jogador");
  const callsAfterFail = rngCalls;
  assert.ok(callsAfterFail > calls0, "7: dano sorteado uma vez");
  failSet = false;
  activate(A, () => A.battleBtns.attack.click()); // retry da intenção capturada
  await settle();
  s = readSave();
  assert.ok(s.battleRun.hp < 26, "7: retry aplica o golpe capturado");
  assert.equal(rngCalls, callsAfterFail, "7: retry não re-sorteia dano/crítico");
  console.log("E2-7 falha de gravação + retry sem re-sortear OK");
}

// 8) Tick sem mudança material não grava nem cria revisão.
{
  const { A } = await twoTabs(baseSave({ hunger: 80.5, happy: 70.5, energy: 90.5, clean: 85.5, bond: 10.5 }));
  const before = store.get(SAVE_KEY);
  activate(A, () => { A.frameCb(2000); });
  await settle();
  activate(A, () => { A.frameCb(3000); });
  await settle();
  assert.equal(store.get(SAVE_KEY), before, "8: tick fracionário não escreve");
  console.log("E2-8 tick sem gravação desnecessária OK");
}

// 9) Sem Web Locks: somente leitura visível, nenhuma escrita.
{
  seed(baseSave({ dungeonRun: dungeonRun() }));
  const A = await boot("A", { locks: false });
  const before = store.get(SAVE_KEY);
  assert.equal(A.document.querySelector("#locks-warning").classList.contains("hidden"),
    false, "9: aviso de modo degradado visível");
  activate(A, () => A.dirBtns.right.click());
  activate(A, () => A.careBtns.feed.click());
  activate(A, () => A.document.querySelector("#reset-btn").click());
  assert.equal(store.get(SAVE_KEY), before, "9: nenhuma operação altera o save");
  assert.ok(A.document.querySelector("#toast").textContent.includes("somente leitura"),
    "9: indisponibilidade informada");
  console.log("E2-9 modo degradado sem Web Locks OK");
}

// 10) Aba fecha durante a disputa: lock liberado, fila da outra anda.
{
  const { A, B } = await twoTabs(baseSave());
  activate(A, () => A.devBtns.coins.click());
  activate(B, () => B.devBtns.coins.click());
  assert.equal(lockManager.queue.length, 2, "10: disputa enfileirada");
  lockManager.close("A"); // A fecha antes de executar: pedido descartado
  await settle();
  const s = readSave();
  assert.equal(s.coins, 1100, "10: só a aba sobrevivente grava, uma vez");
  console.log("E2-10 fechamento de aba durante transação OK");
}

Math.random = realRandom;
rmSync(tmp, { recursive: true, force: true });
console.log("FASE1A-E2 OK — cenários 1-10 (simulação Node; aparelho real pendente)");
