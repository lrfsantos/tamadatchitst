// V48: tabela definitiva do Vigia + nome Templo Esquecido.
// RNG controlado (rolls capturados), sem estatística.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveBossRewards, onBossHpDepleted, beginTransformation,
  completeTransformation, BOSS_REWARD_CONFIG } from "../js/boss.js";
import { guardianTemplate } from "../js/economy.js";
import { DUNGEON_CONFIG, NEW_DUNGEON_ID } from "../js/expedition.js";
import { ITEMS } from "../js/data.js";
import { STONE_ID } from "../js/rules.js";

function finalBattle(id) {
  const b = { ...guardianTemplate(), foe: { alive: true }, encounterId: id };
  b.hp = 0; assert.equal(onBossHpDepleted(b), "transform");
  beginTransformation(b); completeTransformation(b);
  b.hp = 0; assert.equal(onBossHpDepleted(b), "final");
  return b;
}
const fresh = () => ({ coins: 0, inv: {} });

// Config definitiva exata.
assert.deepEqual(BOSS_REWARD_CONFIG.items.guaranteedItems,
  [{ item: "pocao", min: 1, max: 1 }]);
assert.deepEqual(BOSS_REWARD_CONFIG.items.randomItems, [
  { item: "pocao", chance: 0.5, min: 1, max: 2 },
  { item: "fruta", chance: 0.3, min: 1, max: 1 },
  { item: "elixir", chance: 0.15, min: 1, max: 1 },
]);
assert.equal(BOSS_REWARD_CONFIG.approved.stoneDropChance, 0.10);
for (const id of ["pocao", "fruta", "elixir"]) assert.ok(ITEMS[id], `item existente ${id}`);

// Tudo falha: só a poção garantida; 1ª vitória 260/210.
{
  const st = fresh();
  const r = resolveBossRewards(st, finalBattle("v48-none"),
    { stone: 0.99, items: [0.99, 0.99, 0.99] });
  assert.deepEqual([r.result.xp, r.result.coins], [260, 210]);
  assert.deepEqual(r.result.items, { pocao: 1 });
  assert.equal(r.result.stone, false);
  assert.deepEqual(st.inv, { pocao: 1 }); assert.equal(st.coins, 210);
}
// Tudo sucede ao mesmo tempo (independência): 1+2 poções, fruta, elixir, pedra.
{
  const st = fresh();
  const r = resolveBossRewards(st, finalBattle("v48-all"),
    { stone: 0.0, items: [0.49, 0.0, 0.0] });
  assert.deepEqual(r.result.items, { pocao: 3, fruta: 1, elixir: 1, [STONE_ID]: 1 });
  assert.equal(r.result.stone, true);
  // retry com rolls diferentes: nada muda nem duplica
  const again = resolveBossRewards(st, finalBattle("v48-all"),
    { stone: 0.99, items: [0.99, 0.99, 0.99] });
  assert.equal(again.resolved, false); assert.equal(again.repeated, true);
  assert.deepEqual(st.inv, { pocao: 3, fruta: 1, elixir: 1, [STONE_ID]: 1 });
  assert.equal(st.coins, 210);
  // repetição: 78/63, MESMA tabela de itens
  const r2 = resolveBossRewards(st, finalBattle("v48-repeat"),
    { stone: 0.99, items: [0.49, 0.0, 0.0] });
  assert.deepEqual([r2.result.xp, r2.result.coins], [78, 63]);
  assert.deepEqual(r2.result.items, { pocao: 3, fruta: 1, elixir: 1 });
}
// Fronteiras exatas (roll < chance sucede; roll == chance falha) e
// quantidade extra uniforme 1|2 (metades do intervalo de sucesso).
for (const [roll, total] of [[0, 2], [0.2499, 2], [0.25, 3], [0.4999, 3], [0.5, 1], [0.99, 1]]) {
  const st = fresh();
  const r = resolveBossRewards(st, finalBattle(`v48-p-${roll}`),
    { stone: 0.99, items: [roll, 0.99, 0.99] });
  assert.equal(r.result.items.pocao, total, `pocao roll ${roll} -> ${total}`);
}
for (const [idx, chance, item] of [[1, 0.3, "fruta"], [2, 0.15, "elixir"]]) {
  for (const [roll, n] of [[chance - 0.0001, 1], [chance, 0]]) {
    const st = fresh(); const items = [0.99, 0.99, 0.99]; items[idx] = roll;
    const r = resolveBossRewards(st, finalBattle(`v48-${item}-${roll}`),
      { stone: 0.99, items });
    assert.equal(r.result.items[item] || 0, n, `${item} roll ${roll}`);
  }
}
// Pedra: fronteira 0.10 e nunca antes do FINAL_DEFEATED.
{
  const st = fresh();
  assert.equal(resolveBossRewards(st, finalBattle("v48-stone-eq"),
    { stone: 0.10, items: [0.99, 0.99, 0.99] }).result.stone, false);
  const b = { ...guardianTemplate(), foe: { alive: true }, encounterId: "v48-normal" };
  b.hp = 0; onBossHpDepleted(b);
  assert.equal(resolveBossRewards(st, b, { stone: 0, items: [0, 0, 0] }).resolved, false,
    "Normal derrotado não recompensa");
  beginTransformation(b);
  assert.equal(resolveBossRewards(st, b, { stone: 0, items: [0, 0, 0] }).resolved, false,
    "transformação não recompensa");
  assert.deepEqual(st.inv, { pocao: 1 }, "só a vitória definitiva anterior concedeu");
}
// Nome oficial; id/save inalterados; UI sem rótulo provisório.
assert.equal(DUNGEON_CONFIG.name, "Templo Esquecido");
assert.equal(DUNGEON_CONFIG.id, NEW_DUNGEON_ID);
assert.equal(NEW_DUNGEON_ID, "masmorra_inicial");
const appSrc = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
assert.ok(!appSrc.includes("Nova masmorra inicial"));
assert.ok(appSrc.includes("Templo Esquecido concluído. Comece uma nova expedição quando quiser."),
  "mensagem de conclusão usa o nome oficial (v48.1)");
assert.ok(!appSrc.includes("Cripta concluída"), "mensagem antiga removida da interface (v48.1)");
assert.ok(!appSrc.includes("provisionalLabel"));
assert.ok(appSrc.includes("items: [Math.random(), Math.random(), Math.random()]"),
  "app captura 3 rolagens de itens p/ retry idêntico");
// Escopo excluído: nenhum consumível/temporizador 2x criado.
for (const f of ["data.js", "boss.js", "economy.js", "rules.js"]) {
  const src = readFileSync(new URL(`../js/${f}`, import.meta.url), "utf8");
  assert.ok(!/xp_2x|ouro_2x|doubleXp|doubleCoins|bonusEndsAt/.test(src), `sem 2x em ${f}`);
}
console.log("recompensas-v48 OK: tabela definitiva, fronteiras, independência, nome");
