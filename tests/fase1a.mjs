// Testes da Fase 1A — encontros aleatórios e exploração básica.
// Parte 1: regras puras (pressão, fórmula, regiões, proteção, prioridades).
// Parte 2: integração com js/app.js REAL em Node (DOM/localStorage/timers
// controlados, RNG controlado). "Recarregar" = importar o app de novo
// sobre o mesmo save. Uso: node tests/fase1a.mjs
import assert from "node:assert";
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ENEMIES } from "../js/data.js";
import { generateDungeon } from "../js/dungeon.js";
import {
  normalizeEncounter, encounterChance, regionTypeAt, stepEncounter,
  enemyPoolForFloor, pickEncounterEnemy, claimEncounterResolution,
  serializeBattle, restoreBattle,
} from "../js/rules.js";

const enc = (over = {}) => normalizeEncounter({ pressure: 0, protection: 0, pending: null, lastResolvedId: null, ...over });
const rngSeq = (...vals) => { let i = 0; const f = () => vals[Math.min(i++, vals.length - 1)]; f.calls = () => i; return f; };

/* ---------- Parte 1: regras puras ---------- */
{
  // fórmula e teto, sem arredondamento
  assert.equal(encounterChance(0), 2);
  assert.equal(encounterChance(8), 4.24);
  assert.equal(encounterChance(16), 6.48);
  assert.equal(encounterChance(24), 8.72);
  assert.equal(encounterChance(32), 10.96);
  assert.equal(encounterChance(50), 16);
  assert.ok(Math.abs(encounterChance(75) - 23) < 1e-9, "75 -> 23% (float da fórmula literal)");
  assert.equal(encounterChance(100), 30);
  assert.equal(encounterChance(250), 30, "pressão acima do limite normaliza");
  assert.equal(encounterChance(-5), 2);
  // fronteira exata: 4.2399% encontra, 4.24% não (sem arredondar antes)
  let e = enc(); let r = stepEncounter(e, { region: "normal" }, () => 0.042399);
  assert.equal(e.pressure, 0, "pressão zera no disparo"); assert.equal(r.encounter, true);
  e = enc(); r = stepEncounter(e, { region: "normal" }, () => 0.0424);
  assert.equal(r.encounter, false); assert.equal(e.pressure, 8);
  console.log("1A-puro fórmula/teto/sem-arredondamento OK");
}
{
  // incrementos por região + exatamente um sorteio por movimento elegível
  let e = enc(); let rng = rngSeq(0.99);
  stepEncounter(e, { region: "normal" }, rng);
  assert.equal(e.pressure, 8); assert.equal(rng.calls(), 1, "um sorteio só");
  rng = rngSeq(0.99); stepEncounter(e, { region: "dangerous" }, rng);
  assert.equal(e.pressure, 20, "perigosa +12"); assert.equal(rng.calls(), 1);
  e = enc({ pressure: 96 }); stepEncounter(e, { region: "dangerous" }, () => 0.99);
  assert.equal(e.pressure, 100, "pressão nunca passa de 100");
  // região segura: zera e não sorteia
  e = enc({ pressure: 80 }); rng = rngSeq(0);
  r: { const out = stepEncounter(e, { region: "safe" }, rng);
    assert.equal(out.encounter, false); assert.equal(out.rolled, false); }
  assert.equal(e.pressure, 0); assert.equal(rng.calls(), 0, "segura não sorteia");
  console.log("1A-puro incrementos/região segura OK");
}
{
  // proteção: 4 movimentos válidos, consome também em segura/especial,
  // pressão em zero, sem sorteio, sem sorteio retroativo no 4º
  const e = enc({ pressure: 50, protection: 4 });
  const rng = rngSeq(0);
  const regions = ["normal", "safe", "normal", "dangerous"];
  for (let i = 0; i < 4; i++) {
    const out = stepEncounter(e, { region: regions[i], special: i === 2 }, rng);
    assert.equal(out.encounter, false); assert.equal(out.rolled, false);
    assert.equal(e.protection, 3 - i); assert.equal(e.pressure, 0);
  }
  assert.equal(rng.calls(), 0, "proteção nunca sorteia");
  const out = stepEncounter(e, { region: "normal" }, () => 0.99);
  assert.equal(out.rolled, true, "5º movimento volta ao normal");
  assert.equal(e.pressure, 8);
  console.log("1A-puro proteção de 4 passos OK");
}
{
  // evento especial: prioridade sobre o sorteio, pressão atualizada
  let e = enc({ pressure: 10 }); let rng = rngSeq(0);
  let out = stepEncounter(e, { region: "normal", special: true }, rng);
  assert.equal(out.encounter, false); assert.equal(out.rolled, false);
  assert.equal(e.pressure, 18, "pressão sobe mesmo sem sorteio"); assert.equal(rng.calls(), 0);
  e = enc({ pressure: 10 });
  out = stepEncounter(e, { region: "dangerous", special: true }, rngSeq(0));
  assert.equal(e.pressure, 22);
  // bloqueado (pendente/batalha): nada muda
  e = enc({ pressure: 33, protection: 2 });
  out = stepEncounter(e, { region: "normal", blocked: true }, rngSeq(0));
  assert.deepEqual([e.pressure, e.protection, out.rolled], [33, 2, false]);
  console.log("1A-puro prioridade de evento especial/bloqueio OK");
}
{
  // classificação de região: padrão normal, explícita apenas
  const d = generateDungeon(1);
  assert.equal(regionTypeAt(d, d.start.x, d.start.y), "normal", "sem configuração = normal");
  assert.equal(regionTypeAt({ regions: { "3,4": "safe" } }, 3, 4), "safe");
  assert.equal(regionTypeAt({ regions: { "3,4": "safe" } }, 3, 5), "normal");
  assert.equal(regionTypeAt({ regions: [{ x: 1, y: 2, type: "dangerous" }] }, 1, 2), "dangerous");
  assert.equal(regionTypeAt({ regions: { "3,4": "banana" } }, 3, 4), "normal", "tipo inválido não infere");
  assert.equal(regionTypeAt(null, 0, 0), "normal");
  // tabela de encontros existente por andar
  assert.deepEqual(enemyPoolForFloor(1).map(x => x.id), ENEMIES.slice(0, 3).map(x => x.id));
  assert.equal(enemyPoolForFloor(3).length, 4);
  assert.equal(enemyPoolForFloor(9).length, ENEMIES.length);
  assert.equal(pickEncounterEnemy(1, () => 0).id, ENEMIES[0].id);
  assert.equal(pickEncounterEnemy(1, () => 0.999).id, ENEMIES[2].id);
  console.log("1A-puro regiões/tabela de encontros OK");
}
{
  // resolução exatamente uma vez + proteção armada só na conclusão
  const e = enc({ pressure: 70, pending: { id: "enc-1" } });
  assert.equal(claimEncounterResolution(e, "enc-1"), true);
  assert.deepEqual([e.pressure, e.protection, e.pending, e.lastResolvedId], [0, 4, null, "enc-1"]);
  e.protection = 2; // dois passos protegidos depois
  assert.equal(claimEncounterResolution(e, "enc-1"), false, "mesmo id não reprocessa");
  assert.equal(e.protection, 2, "repetição não rearma proteção");
  // pendente já resolvido é descartado na normalização
  assert.equal(normalizeEncounter({ pending: { id: "x" }, lastResolvedId: "x" }).pending, null);
  // batalha de encontro serializa/restaura sem inimigo no mapa
  const dungeon = generateDungeon(2);
  const battle = { foe: { alive: true }, encounterId: "enc-9", returnPos: { x: 6, y: 5 },
    name: "Sombriza", kind: "blob", colors: {}, hp: 9, maxHp: 26, atk: 6, def: 3,
    spd: 6, xp: 14, coins: 12, enemyId: "sombriza", phase: "enemy-pending" };
  const saved = JSON.parse(JSON.stringify(serializeBattle(battle, dungeon)));
  assert.equal(saved.foeIndex, -1); assert.equal(saved.encounterId, "enc-9");
  const back = restoreBattle(saved, dungeon);
  assert.equal(back.hp, 9); assert.equal(back.enemyId, "sombriza");
  assert.deepEqual(back.returnPos, { x: 6, y: 5 }); assert.equal(back.phase, "enemy-pending");
  console.log("1A-puro resolução única/serialização do encontro OK");
}

/* ---------- Parte 2: integração com o app real ---------- */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = join(root, "tests", ".fase1a-tmp");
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

// RNG controlável: fila de valores, depois valor padrão
let rngQueue = [], rngDefault = 0.99;
const realRandom = Math.random;
Math.random = () => rngQueue.length ? rngQueue.shift() : rngDefault;
const setRng = (queue = [], def = 0.99) => { rngQueue = [...queue]; rngDefault = def; };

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
function seed({ hp = 42, coins = 100, player = { x: 5, y: 5 }, walls = [], chests = [],
                exit = { x: 19, y: 13 }, regions, encounter, battleRun = null } = {}) {
  const grid = Array.from({ length: 15 }, () => Array(21).fill(0));
  for (const [x, y] of walls) grid[y][x] = 1;
  const dungeon = { floor: 1, W: 21, H: 15, grid, start: { x: 1, y: 1 }, exit,
    chests, enemies: [], portalClaimed: false, ...(regions ? { regions } : {}) };
  const save = {
    v: 1, lineId: "brumim", name: "Brumim", stage: 0, level: 1, xp: 0, coins,
    hp, maxHp: 42, atk: 9, def: 6, spd: 10,
    hunger: 80, happy: 70, energy: 90, bond: 10, clean: 85, poops: 0,
    inv: { fruta: 3, pocao: 2 }, floor: 1, wins: 0, chestsOpened: 0,
    sleep: null, lastSeenAt: Date.now(), logs: { dungeon: [], battle: [] },
    pet: { day: "", count: 0 },
    encounter: encounter || { pressure: 0, protection: 0, pending: null, lastResolvedId: null },
    dungeonRun: { dungeon, player: { ...player, px: player.x, py: player.y } },
    battleRun,
  };
  store.set(SAVE_KEY, JSON.stringify(save));
  return save;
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

// 1 — movimento válido dispara encontro; pendente persistido antes da
// batalha; reload recupera o mesmo encontro/inimigo/posição
seed({ encounter: { pressure: 92, protection: 0, pending: null, lastResolvedId: null } });
await boot();
setRng([0.1, 0, 0.5]); // sorteio acerta, inimigo=1º da tabela, moedas
dirBtns.right.click();
let s = readSave();
assert.ok(s.encounter.pending, "1: encontro pendente registrado");
assert.equal(s.encounter.pending.enemyId, "sombriza", "1: inimigo da tabela do andar 1");
assert.deepEqual(s.encounter.pending.returnPos, { x: 6, y: 5 }, "1: retorno = posição após o movimento");
assert.equal(s.encounter.pressure, 0, "1: pressão zerada no disparo");
assert.equal(s.battleRun.encounterId, s.encounter.pending.id, "1: batalha é a do pendente");
assert.deepEqual([s.dungeonRun.player.x, s.dungeonRun.player.y], [6, 5]);
const encId = s.encounter.pending.id, foeHp = s.battleRun.hp;
setRng([], 0.99); await boot(); flushTimers();
s = readSave();
assert.equal(s.encounter.pending.id, encId, "1: reload não gera outro encontro");
assert.equal(s.battleRun.hp, foeHp, "1: mesmo inimigo/HP após reload");
console.log(`1 encontro+reload OK (id=${encId}, inimigo=sombriza, retorno=6,5)`);

// 2 — colisão não conta; proteção consome só movimento válido; segura/perigosa
seed({ walls: [[4, 5]], encounter: { pressure: 0, protection: 2, pending: null, lastResolvedId: null } });
setRng([], 0); await boot(); dirBtns.left.click(); // parede, mesmo com RNG 0
s = readSave();
assert.deepEqual([s.encounter.protection, s.dungeonRun.player.x], [2, 5], "2: colisão não consome proteção");
dirBtns.right.click(); s = readSave();
assert.equal(s.encounter.protection, 1, "2: movimento válido consome 1");
assert.equal(s.battleRun, null, "2: sem sorteio durante proteção");
console.log("2 colisão/proteção OK");

seed({ regions: { "6,5": "safe" }, encounter: { pressure: 80, protection: 1, pending: null, lastResolvedId: null } });
setRng([], 0); await boot(); dirBtns.right.click();
s = readSave();
assert.deepEqual([s.encounter.protection, s.encounter.pressure, s.battleRun], [0, 0, null],
  "2: segura durante proteção consome proteção, sem encontro");
seed({ regions: { "6,5": "dangerous" } });
setRng([], 0.99); await boot(); dirBtns.right.click();
assert.equal(readSave().encounter.pressure, 12, "2: perigosa +12 no app");
seed({ regions: { "6,5": "safe" }, encounter: { pressure: 80, protection: 0, pending: null, lastResolvedId: null } });
setRng([], 0); await boot(); dirBtns.right.click();
s = readSave();
assert.deepEqual([s.encounter.pressure, s.battleRun], [0, null], "2: segura zera sem sorteio");
console.log("2 regiões segura/perigosa no app OK");

// 3 — baú e portal: prioridade do evento especial, uma vez só
seed({ chests: [{ x: 6, y: 5, opened: false }],
       encounter: { pressure: 10, protection: 0, pending: null, lastResolvedId: null } });
setRng([], 0); await boot(); dirBtns.right.click();
s = readSave();
assert.equal(s.battleRun, null, "3: baú não sorteia encontro");
assert.equal(s.encounter.pressure, 18, "3: pressão atualizada no tile especial");
assert.equal(s.chestsOpened, 1); const coinsAfterChest = s.coins;
setRng([], 0.99); dirBtns.right.click(); dirBtns.left.click(); // volta ao baú aberto
s = readSave();
assert.equal(s.chestsOpened, 1, "3: baú não reabre"); assert.equal(s.coins, coinsAfterChest);
console.log("3 baú prioridade/uma vez OK");

seed({ exit: { x: 6, y: 5 }, encounter: { pressure: 10, protection: 0, pending: null, lastResolvedId: null } });
setRng([], 0); await boot(); dirBtns.right.click(); // v40: abre confirmação
els.get("#floor-confirm-yes").click(); // Sim: transição pelo fluxo real
s = readSave();
assert.equal(s.battleRun, null, "3: portal não sorteia encontro");
assert.equal(s.floor, 1, "3: portal legado inicia expedição finita no andar 1"); assert.equal(s.dungeonRun.schemaVersion, 2, "3: expedição schema 2"); assert.equal(s.coins, 120, "3: bônus do portal uma vez");
assert.equal(s.encounter.pressure, 18, "3: pressão mantida ao trocar de andar");
console.log("3 portal prioridade/uma vez OK");

// 4 — vitória: retorno exato, recompensa uma vez, proteção de 4 passos
seed(pendingBattle({ hp: 1 }));
setRng([], 0.99); await boot(); battleBtns.attack.click(); flushTimers();
s = readSave();
assert.deepEqual([s.wins, s.coins, s.encounter.protection, s.encounter.pressure], [1, 112, 4, 0]);
assert.equal(s.encounter.pending, null); assert.equal(s.encounter.lastResolvedId, "enc-teste");
assert.deepEqual([s.dungeonRun.player.x, s.dungeonRun.player.y], [6, 5], "4: retorno à posição exata");
await boot(); flushTimers(); s = readSave();
assert.deepEqual([s.wins, s.coins], [1, 112], "4: reload não repete recompensa");
setRng([], 0); // RNG 0 encontraria — proteção tem que impedir
for (let i = 0; i < 4; i++) { dirBtns.right.click(); s = readSave();
  assert.equal(s.encounter.protection, 3 - i); assert.equal(s.battleRun, null); }
setRng([], 0.99); dirBtns.right.click(); s = readSave();
assert.equal(s.encounter.pressure, 8, "4: 5º movimento volta ao sistema normal");
console.log("4 vitória/retorno/proteção 4 passos OK");

// 5 — fuga bem-sucedida retorna exato + proteção; fuga falha mantém batalha
seed(pendingBattle());
await boot(); setRng([0], 0.99); battleBtns.flee.click(); flushTimers();
s = readSave();
assert.deepEqual([s.dungeonRun.player.x, s.dungeonRun.player.y], [6, 5], "5: fuga retorna à posição registrada");
assert.deepEqual([s.encounter.protection, s.encounter.pending, s.coins, s.wins], [4, null, 100, 0]);
seed(pendingBattle());
await boot(); setRng([0.99, 0.99, 0.5], 0.99); battleBtns.flee.click(); flushTimers();
s = readSave();
assert.ok(s.battleRun, "5: fuga falha mantém batalha ativa");
assert.ok(s.encounter.pending, "5: pendente intacto");
assert.equal(s.encounter.protection, 0, "5: sem proteção antes do resultado final");
assert.ok(s.hp < 42, "5: resposta inimiga após fuga falha");
console.log("5 fuga sucesso/falha OK");

// 6 — derrota preserva fluxo existente + proteção, uma vez só
seed({ hp: 3, ...pendingBattle({ atk: 60 }) });
setRng([], 0.5); await boot(); battleBtns.attack.click(); flushTimers(); flushTimers();
s = readSave();
assert.deepEqual([s.hp, s.coins, s.encounter.protection, s.encounter.pending], [11, 80, 4, null],
  "6: derrota acorda no lar (25% HP, -20 moedas) com proteção");
await boot(); flushTimers(); s = readSave();
assert.deepEqual([s.hp, s.coins], [11, 80], "6: reload não repete penalidade");
console.log("6 derrota fluxo existente OK");

// 7 — pendente sem battleRun (reload entre registrar e batalhar) recupera
{
  const pb = pendingBattle({ hp: 20 });
  seed({ encounter: pb.encounter, player: pb.player, battleRun: null });
  setRng([], 0.99); await boot();
  s = readSave();
  assert.equal(s.battleRun.encounterId, "enc-teste", "7: batalha recriada do pendente");
  assert.equal(s.battleRun.enemyId, "sombriza"); assert.equal(s.battleRun.hp, 20);
  await boot(); s = readSave();
  assert.equal(s.battleRun.encounterId, "enc-teste", "7: reload mantém o mesmo encontro");
  console.log("7 recuperação de pendente OK");
}

// 8 — pendente já resolvido não reprocessa; pressão/proteção persistem
seed({ encounter: { pressure: 37, protection: 0,
  pending: { id: "enc-velho", enemyId: "sombriza", floor: 1, region: "normal",
             returnPos: { x: 5, y: 5 }, template: TEMPLATE },
  lastResolvedId: "enc-velho" } });
setRng([], 0.99); await boot(); await boot(); // reload não altera pressão
dirBtns.right.click(); s = readSave();
assert.equal(s.battleRun, null, "8: resolvido não vira batalha de novo");
assert.equal(s.encounter.pending, null);
assert.equal(s.encounter.pressure, 45, "8: pressão persistiu (37) e subiu no movimento (+8)");
console.log("8 resolvido descartado/persistência OK");

// 9 — aba velha não reprocessa resultado já resolvido por outra instância
seed(pendingBattle({ hp: 1 }));
setRng([], 0.99); await boot();
s = readSave();
s._rev = 999; s._instance = "outra-aba"; s.coins = 112; s.wins = 1;
s.battleRun = null; s.encounter = { pressure: 0, protection: 4, pending: null, lastResolvedId: "enc-teste" };
store.set(SAVE_KEY, JSON.stringify(s));
battleBtns.attack.click(); // aba velha tenta agir/salvar por cima
s = readSave();
assert.deepEqual([s.coins, s.wins, s._rev], [112, 1, 999],
  "9: aba velha adota o resolvido, sem recompensa dupla nem revisão nova");
console.log("9 aba velha exatamente-uma-vez OK");

Math.random = realRandom;
rmSync(tmp, { recursive: true, force: true });
console.log("FASE1A OK — puros + integração 1-9");
