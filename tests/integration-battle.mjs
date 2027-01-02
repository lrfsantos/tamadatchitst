// Harness de integração da batalha — executa js/app.js REAL em Node com
// DOM/localStorage/timers controlados. "Recarregar" = descartar timers e
// importar o app de novo sobre o mesmo save. Arte é stubada (fora do escopo).
// Uso: node tests/integration-battle.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = join(root, "tests", ".integration-tmp");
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
const realSetTimeout = setTimeout;
globalThis.setTimeout = (fn, ms) => { timers.push(fn); return timers.length; };
globalThis.clearTimeout = () => {};
globalThis.requestAnimationFrame = () => {};
globalThis.cancelAnimationFrame = () => {};
function flushTimers() { const t = timers; timers = []; for (const fn of t) fn(); }

const store = new Map();
globalThis.localStorage = {
  getItem: k => store.has(k) ? store.get(k) : null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};
globalThis.window = { addEventListener() {}, devicePixelRatio: 1 };
// Web Locks síncrono determinístico: callback roda na hora (E2 v30)
Object.defineProperty(globalThis, "navigator", { value: { locks: { request: (name, a, b) => Promise.resolve((b || a)({ name })) } }, configurable: true });
globalThis.location = { protocol: "file:" };
globalThis.confirm = () => true;

function makeEl() {
  const el = {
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
  return el;
}
let els, battleBtns;
function installDom() {
  els = new Map(); battleBtns = {};
  for (const a of ["attack", "skill", "potion", "flee"]) {
    const b = makeEl(); b.dataset.battle = a; battleBtns[a] = b;
  }
  globalThis.document = {
    hidden: false,
    querySelector(sel) {
      if (!els.has(sel)) els.set(sel, makeEl());
      return els.get(sel);
    },
    querySelectorAll(sel) {
      if (sel === "[data-battle]") return Object.values(battleBtns);
      return [];
    },
    createElement() { return makeEl(); },
    addEventListener() {},
  };
}

const SAVE_KEY = "umbra-pals-test-save-v1";
function seed({ hp = 42, foeHp = 26, foeAtk = 6, potions = 2, coins = 100 } = {}) {
  const dungeon = {
    floor: 1, grid: Array.from({ length: 15 }, () => Array(21).fill(0)),
    start: { x: 1, y: 1 }, exit: { x: 19, y: 13 }, chests: [],
    enemies: [{ x: 3, y: 3, px: 3, py: 3, alive: true,
      kind: { id: "sombriza", name: "Sombriza", kind: "blob",
        colors: { body: "#1c1836", belly: "#2e2760", accent: "#8b6ff0", eye: "#ffd75e" },
        hp: 26, atk: 6, def: 3, spd: 6, xp: 14, coins: [6, 14] } }],
    portalClaimed: false,
  };
  const save = {
    v: 1, lineId: "brumim", name: "Brumim", stage: 0, level: 1, xp: 0, coins,
    hp, maxHp: 42, atk: 9, def: 6, spd: 10,
    hunger: 80, happy: 70, energy: 90, bond: 10, clean: 85, poops: 0,
    inv: potions ? { fruta: 3, pocao: potions } : { fruta: 3 },
    floor: 1, wins: 0, chestsOpened: 0, sleep: null, lastSeenAt: Date.now(),
    dungeonRun: { dungeon, player: { x: 3, y: 3, px: 3, py: 3 } },
    battleRun: { foeIndex: 0, name: "Sombriza", kind: "blob",
      colors: dungeon.enemies[0].kind.colors, hp: foeHp, maxHp: 26,
      atk: foeAtk, def: 3, spd: 6, xp: 14, coins: 12, enemyId: "sombriza", phase: "player" },
  };
  store.set(SAVE_KEY, JSON.stringify(save));
}
const readSave = () => JSON.parse(store.get(SAVE_KEY));
let bootSeq = 0;
async function boot() {
  timers = []; installDom();
  await import(pathToFileURL(join(tmp, "app.js")).href + `?boot=${++bootSeq}`);
}

// A — ataque normal + recarga: resposta exatamente uma vez
seed(); await boot();
battleBtns.attack.click();
let s = readSave();
assert.equal(s.battleRun.phase, "enemy-pending", "A: fase pendente salva");
assert.ok(s.battleRun.hp < 26, "A: dano aplicado");
const hpBefore = s.hp;
await boot(); // recarrega antes da resposta
flushTimers();
s = readSave();
assert.ok(s.hp < hpBefore, "A: resposta inimiga aplicada uma vez");
const hpAfter = s.hp;
await boot(); flushTimers();
assert.equal(readSave().hp, hpAfter, "A: nova recarga não repete ataque");
console.log(`A OK ataque normal+reload (HP ${hpBefore}->${hpAfter}, 1 resposta)`);

// B — vitória fatal + recarga sem resposta nem recompensa dupla
seed({ foeHp: 1 }); await boot();
battleBtns.attack.click();
await boot(); flushTimers();
s = readSave();
assert.equal(s.wins, 1, "B: vitória processada");
assert.equal(s.coins, 112, "B: recompensa uma vez");
assert.equal(s.hp, 42, "B: sem resposta inimiga");
await boot(); flushTimers();
s = readSave();
assert.equal(s.wins, 1); assert.equal(s.coins, 112);
console.log("B OK vitória fatal+reload (coins 100->112, wins=1)");

// C — derrota fatal + recarga sem repetir dano/penalidade
seed({ hp: 3, foeAtk: 60 }); await boot();
battleBtns.attack.click();
await boot(); flushTimers(); flushTimers();
s = readSave();
assert.equal(s.hp, 11, "C: acorda no lar com 25% HP"); // ceil(42*.25)=11
assert.equal(s.coins, 80, "C: penalidade uma vez");
await boot(); flushTimers();
s = readSave();
assert.equal(s.hp, 11); assert.equal(s.coins, 80);
console.log("C OK derrota fatal+reload (HP final 11, coins 80)");

// D — poção válida / HP cheio / sem poções, consistente após recarga
seed({ hp: 20 }); await boot();
battleBtns.potion.click();
s = readSave();
assert.equal(s.inv.pocao, 1, "D: poção consumida");
assert.ok(s.hp > 20, "D: HP recuperado");
assert.equal(s.battleRun.phase, "enemy-pending", "D: resposta agendada");
await boot(); flushTimers();
assert.equal(readSave().inv.pocao, 1, "D: quantidade consistente após recarga");

seed({ hp: 42 }); await boot();
battleBtns.potion.click();
s = readSave();
assert.equal(s.inv.pocao, 2, "D: HP cheio não consome");
assert.equal(s.battleRun.phase, "player", "D: HP cheio não agenda resposta");

seed({ hp: 20, potions: 0 }); await boot();
battleBtns.potion.click();
s = readSave();
assert.equal(s.hp, 20, "D: sem poções não cura");
assert.equal(s.battleRun.phase, "player", "D: sem poções não avança turno");
console.log("D OK poção válida/sem efeito/sem estoque+reload");

// E — outra aba/instância velha não apaga a batalha (bug do Motorola:
// bater, sair e voltar cancelava a batalha). A aba velha adota o estado
// novo com resposta pendente, sem golpe extra, resposta uma vez só.
seed(); await boot(); // aba velha, batalha no turno do jogador
s = readSave();
s._rev = 999; s._instance = "outra-aba"; s.hp = 30;
s.battleRun.phase = "enemy-pending"; s.battleRun.hp = 20;
store.set(SAVE_KEY, JSON.stringify(s)); // aba nova bateu e saiu
battleBtns.attack.click(); // aba velha tenta salvar/agir por cima
s = readSave();
assert.equal(s.battleRun.hp, 20, "E: aba velha não deu golpe extra nem apagou a batalha");
assert.equal(s._rev, 999, "E: adotar não cria uma revisão nova");
assert.equal(s._instance, "outra-aba", "E: adoção não republica como instância local");
flushTimers();
s = readSave();
assert.ok(s.hp < 30, "E: resposta inimiga pendente executada uma vez");
assert.equal(s.battleRun.phase, "player", "E: turno volta ao jogador após a resposta");
assert.equal(s._rev, 1000, "E: a resolução local da resposta cria uma revisão");
assert.notEqual(s._instance, "outra-aba", "E: progresso local é sincronizado após adoção");
const hpE = s.hp;
await boot(); flushTimers();
assert.equal(readSave().hp, hpE, "E: recarregar não repete a resposta");
console.log(`E OK aba velha adota batalha pendente (HP 30->${hpE}, 1 resposta)`);

rmSync(tmp, { recursive: true, force: true });
console.log("INTEGRATION OK cenários A-E");
