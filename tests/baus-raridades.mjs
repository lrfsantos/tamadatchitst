// Baús por raridade: categoria/orientação, sprites 48, default de
// save antigo, categorias do salão, loot inalterado (proposta
// aguardando aprovação), idempotência preservada.
import assert from "node:assert/strict";
import { CHEST_CATEGORIES, CHEST_ORIENTATIONS, chestCategory,
  chestOrientation, chestSpriteKey, chestName, normalizeChest } from "../js/baus.js";
import { BAU_SPRITES } from "../js/sprites-baus.js";
import { generateDesignedFloor, ensureThroneHall, chestLocked } from "../js/expedition.js";
import { chestCoins } from "../js/rules.js";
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
    } else assert.equal(c.category, "comum");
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

// 5. Loot inalterado nesta etapa: chestCoins segue a fórmula atual
//    e app.js não tem tabela por categoria (proposta não aprovada)
assert.equal(chestCoins(1, false, () => 0), Math.round(18 * 1.12));
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
assert.doesNotMatch(app, /lootTable|CHEST_LOOT|categoria.*multiplic/i,
  "sem tabela de loot por categoria antes da aprovação");
assert.match(app, /chestName\(chest\)/, "log nomeia a categoria");
const dun = readFileSync(new URL("../js/dungeon.js", import.meta.url), "utf8");
assert.match(dun, /ensureBauSprites/, "sprites preguiçosos");
assert.match(dun, /chestSpriteKey/, "desenho por categoria/orientação");
const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
assert.match(sw, /js\/baus\.js/, "baus.js no precache");
assert.doesNotMatch(sw, /sprites-baus/, "sprites fora do precache");
console.log("5 loot inalterado + lazy OK");

console.log("BAUS-RARIDADES OK — suporte visual/dados, loot aguardando aprovação");
