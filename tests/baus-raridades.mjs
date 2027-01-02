// Baús por raridade — consolidação 2026-12-31: categoria/orientação,
// sprites 48, default de save antigo, categorias do salão, loot
// IDÊNTICO p/ todas as categorias (decisão definitiva), claim
// único, persistência e selo do trono.
import assert from "node:assert/strict";
import { CHEST_CATEGORIES, CHEST_ORIENTATIONS, CHEST_RARITY_ORDER, chestCategory,
  chestOrientation, chestSpriteKey, chestName, normalizeChest, claimChest } from "../js/baus.js";
import { BAU_SPRITES } from "../js/sprites-baus.js";
import { generateDesignedFloor, ensureThroneHall, chestLocked, syncThroneGate } from "../js/expedition.js";
import { chestCoins, chestReward, CHEST_ITEM_CHANCE, CHEST_XP,
  serializeDungeonRun, restoreDungeonRun } from "../js/rules.js";
import { readFileSync } from "node:fs";

// 1. Registro: 4 categorias, 6 orientações, 48 sprites presentes
assert.deepEqual(Object.keys(CHEST_CATEGORIES), ["comum", "raro", "lendario", "secreto"]);
assert.equal(CHEST_ORIENTATIONS.length, 6);
for (const cat of Object.keys(CHEST_CATEGORIES))
  for (const ori of CHEST_ORIENTATIONS)
    for (const st of ["fechado", "aberto"]) {
      const k = `bau_${cat}_${ori}_${st}`;
      assert.ok(BAU_SPRITES[k]?.startsWith("data:image/webp;base64,"), k);
      assert.ok(BAU_SPRITES[k].length > 1000, `${k} não vazio`);
    }
assert.equal(Object.keys(BAU_SPRITES).length, 48);
console.log("1 registro + 48 sprites OK");

// 2. Default: baú antigo sem categoria/orientação = comum/frente;
//    valor inválido também cai no default; normalize preserva o resto
const antigo = { id: "x", x: 1, y: 2, opened: true, lockedUntil: "FINAL_DEFEATED" };
assert.equal(chestCategory(antigo), "comum");
assert.equal(chestOrientation(antigo), "frente");
assert.equal(chestSpriteKey(antigo), "bau_comum_frente_aberto");
assert.equal(chestCategory({ category: "mitico" }), "comum");
normalizeChest(antigo);
assert.equal(antigo.category, "comum"); assert.equal(antigo.opened, true);
assert.equal(antigo.lockedUntil, "FINAL_DEFEATED");
assert.equal(chestName({ category: "lendario" }), "Baú Lendário");
console.log("2 default/normalize OK");

// 3. Mapa: baús normais = comum; laterais = raro; trono = lendário
//    selado; nenhum secreto distribuído automaticamente
for (const floor of [1, 2, 3]) {
  const d = generateDesignedFloor({ seed: 7, floor });
  for (const c of d.chests) {
    assert.ok(CHEST_CATEGORIES[c.category], `categoria válida ${c.id}`);
    assert.notEqual(c.category, "secreto", "secreto nunca automático");
    if (c.zone === "side") assert.equal(c.category, "raro");
    else if (c.zone === "behind-throne") {
      assert.equal(c.category, "lendario");
      assert.equal(chestLocked(d, c), true, "lendário selado até FINAL_DEFEATED");
    } else if (floor === 2) assert.ok(["comum", "raro", "lendario"].includes(c.category), `Selos ${c.id}`);
    else assert.equal(c.category, "comum");
  }
}
console.log("3 distribuição declarada OK");

// 4. Save antigo do 3º andar: baús do salão sem categoria ganham
//    raro/lendário sem duplicar nem resetar aberto
const d3 = generateDesignedFloor({ seed: 7, floor: 3 });
for (const c of d3.chests) { delete c.category; delete c.orientation; }
d3.chests.find(c => c.id === "chest-3-lateral-1").opened = true;
const antes = d3.chests.length;
ensureThroneHall(d3);
assert.equal(d3.chests.length, antes, "sem duplicar");
assert.equal(d3.chests.find(c => c.id === "chest-3-lateral-1").category, "raro");
assert.equal(d3.chests.find(c => c.id === "chest-3-lateral-1").opened, true, "sem resetar");
assert.equal(d3.chests.find(c => c.id === "chest-3-trono-1").category, "lendario");
console.log("4 upgrade save antigo OK");

// 5. Loot IDÊNTICO p/ todas as categorias (decisão definitiva):
//    chestReward nem recebe categoria; mesma sequência de rng =>
//    mesmo resultado, e os valores são os atuais de sempre.
assert.deepEqual(CHEST_RARITY_ORDER, ["comum", "raro", "lendario", "secreto"]);
assert.equal(CHEST_ITEM_CHANCE, 0.45); assert.equal(CHEST_XP, 5);
assert.equal(chestCoins(1, false, () => 0), Math.round(18 * 1.12));
assert.equal(chestCoins(3, true, () => 0.999), Math.round(40 * 1.25 * 1.36));
const seq = vals => { let i = 0; return () => vals[i++ % vals.length]; };
for (const floor of [1, 2, 3]) for (const charm of [false, true]) {
  const esperado = chestReward(floor, charm, seq([0.3, 0.2, 0.7]));
  // "por categoria": o app chama a mesma função sem passar a
  // categoria — simula as 4 aberturas com o mesmo rng.
  for (const cat of CHEST_RARITY_ORDER)
    assert.deepEqual(chestReward(floor, charm, seq([0.3, 0.2, 0.7])), esperado,
      `loot igual p/ ${cat}`);
  assert.equal(esperado.xp, 5);
  assert.ok(esperado.item === "pocao" || esperado.item === "fruta" || esperado.item === null);
}
// fronteiras da chance atual: 0,45 exato não dá item; item 50/50
assert.equal(chestReward(1, false, seq([0, 0.45])).item, null);
assert.equal(chestReward(1, false, seq([0, 0.449, 0.49])).item, "pocao");
assert.equal(chestReward(1, false, seq([0, 0.449, 0.5])).item, "fruta");
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
assert.doesNotMatch(app, /lootTable|CHEST_LOOT|multiplicador|category.*chestReward|chestReward\([^)]*categor/i,
  "sem tabela/multiplicador de loot por categoria");
assert.match(app, /chestReward\(dungeon\.floor, !!S\.inv\.amuleto\)/, "loot único no app");
assert.match(app, /chestName\(chest\)/, "log nomeia a categoria");
const bausSrc = readFileSync(new URL("../js/baus.js", import.meta.url), "utf8")
  .replace(/^\/\/.*$/gm, ""); // sem comentários: só código
assert.doesNotMatch(bausSrc, /multiplic|\bchance\b|probabil|\bloot\b|\bcoins\b|\bxp\b/i,
  "baus.js sem valores de loot/probabilidade inventados");
const dun = readFileSync(new URL("../js/dungeon.js", import.meta.url), "utf8");
assert.match(dun, /ensureBauSprites/, "sprites preguiçosos");
assert.match(dun, /chestSpriteKey/, "desenho por categoria/orientação");
const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
assert.match(sw, /js\/baus\.js/, "baus.js no precache");
assert.doesNotMatch(sw, /sprites-baus/, "sprites fora do precache");
console.log("5 loot idêntico todas as categorias + lazy OK");

// 6. Claim único: primeira abertura true, reinteração/simultânea
//    false; aberto persiste serialize->restore sem reabrir.
const c1 = { id: "c1", x: 1, y: 1, opened: false, category: "secreto", orientation: "direita" };
assert.equal(claimChest(c1, 1000), true);
assert.equal(claimChest(c1, 2000), false, "segunda chamada não concede");
assert.equal(c1.openedAt, 1000);
const mapa = { grid: [[0]], enemies: [], chests: [c1,
  { id: "velho", x: 0, y: 0, opened: true }],
  start: { x: 0, y: 0 }, exit: { x: 0, y: 0 }, portalClaimed: false };
const restaurado = restoreDungeonRun(serializeDungeonRun(mapa, { x: 0, y: 0 }));
const rc = restaurado.dungeon.chests.find(c => c.id === "c1");
assert.equal(rc.opened, true); assert.equal(rc.category, "secreto");
assert.equal(rc.orientation, "direita");
assert.equal(claimChest(rc), false, "recarregado não reabre");
const velho = restaurado.dungeon.chests.find(c => c.id === "velho");
assert.equal(velho.category, "comum", "save antigo normaliza no restore");
assert.equal(velho.orientation, "frente"); assert.equal(velho.opened, true);
console.log("6 claim único + persistência OK");

// 7. Selo do trono: lendário bloqueado antes, liberado só com
//    FINAL_DEFEATED (não com estados anteriores), idempotente.
const d3b = generateDesignedFloor({ seed: 7, floor: 3 });
const trono = d3b.chests.find(c => c.id === "chest-3-trono-1");
assert.equal(chestLocked(d3b, trono), true);
for (const st of ["NORMAL_ACTIVE", "NORMAL_DEFEATED", "TRANSFORMATION", "RAGE_ACTIVE"])
  assert.equal(syncThroneGate(d3b, st), false, `selo não abre em ${st}`);
assert.equal(chestLocked(d3b, trono), true);
assert.equal(syncThroneGate(d3b, "FINAL_DEFEATED"), true);
assert.equal(chestLocked(d3b, trono), false);
assert.equal(syncThroneGate(d3b, "NORMAL_ACTIVE"), true, "uma vez aberto, nunca refechar");
console.log("7 selo FINAL_DEFEATED OK");

console.log("BAUS-RARIDADES OK — loot idêntico p/ todas as categorias, claim único, selo OK");
