// Prompt Mestre V45: progressão fixa, economia, Vigia 10x/3x, pedra 10%.
import assert from "node:assert/strict";
import { ENEMIES } from "../js/data.js";
import { progressionFor, buildNormalEnemyTemplate, getNormalMonsterReward,
  getGuardianDungeonRewardReference, guardianTemplate, bossProgressOf,
  WORLD_PROGRESSION } from "../js/economy.js";
import { resolveBossRewards, onBossHpDepleted, beginTransformation,
  completeTransformation, BOSS_REWARD_CONFIG } from "../js/boss.js";
import { serializeBattle, restoreBattle, stepEncounter } from "../js/rules.js";
import { generateDesignedFloor } from "../js/expedition.js";
import { readFileSync } from "node:fs";

// Progressão fixa: nível vem do andar, nunca do jogador.
for (const [floor, level] of [[1,1],[2,2],[3,3]])
  for (const e of ENEMIES)
    assert.equal(progressionFor({ floor, enemyId: e.id }).level, level);
assert.equal(WORLD_PROGRESSION.masmorra_inicial.bossLevel, 3);

// Jogador nv1 x nv10: mesmo monstro, mesmos atributos/recompensa.
const base = ENEMIES[0];
const t1 = buildNormalEnemyTemplate(base, { floor: 2, rng: () => 0.5 });
const playerLevel10 = 10; // não é parâmetro de nenhuma função de economia
const t2 = buildNormalEnemyTemplate(base, { floor: 2, rng: () => 0.5 });
assert.deepEqual(t1, t2); assert.equal(t1.enemyLevel, 2);
assert.equal(getNormalMonsterReward("sombriza", 2).xp, Math.round(14 * 1.22));
assert.ok(playerLevel10 > t1.enemyLevel);

// Nível persistido na batalha (reload não re-sorteia).
const dungeon = { enemies: [], floor: 2 };
const battleN = { ...t1, foe: { alive: true }, encounterId: "enc-v45" };
const saved = serializeBattle(battleN, dungeon);
assert.equal(saved.enemyLevel, 2); assert.equal(saved.dungeonId, "masmorra_inicial");
assert.equal(restoreBattle(saved, dungeon).enemyLevel, 2);

// Referência canônica única.
const ref = getGuardianDungeonRewardReference();
assert.deepEqual([ref.referenceLevel, ref.xp, ref.coins], [3, 26, 21]);
assert.deepEqual(ref.enemyIds, ["sombriza","olhudo","costurinha","gargulino"]);

// Guardian sem depender do último ENEMIES: números próprios preservados.
const gt = guardianTemplate();
assert.deepEqual([gt.hp, gt.atk, gt.def, gt.spd, gt.enemyLevel], [68, 14, 5, 12, 3]);
assert.ok(!readFileSync(new URL("../js/expedition.js", import.meta.url), "utf8")
  .includes("ENEMIES[ENEMIES.length"));
assert.ok(!readFileSync(new URL("../js/economy.js", import.meta.url), "utf8")
  .includes("ENEMIES[ENEMIES.length"));

// Fluxo completo: Normal não recompensa; Rage sim, 10x depois 3x/3x.
function bossBattle(id) {
  const b = { ...guardianTemplate(), foe: { alive: true }, encounterId: id };
  b.hp = 0; assert.equal(onBossHpDepleted(b), "transform");
  const st = { coins: 0, inv: {} };
  assert.equal(resolveBossRewards(st, b, { stone: 0 }).resolved, false);
  assert.equal(st.coins, 0);
  beginTransformation(b); completeTransformation(b);
  b.hp = 0; assert.equal(onBossHpDepleted(b), "final");
  return b;
}
const state = { coins: 100, inv: {}, level: 1 };
const r1 = resolveBossRewards(state, bossBattle("boss-1"), { stone: 0.05, items: [0.9, 0.9] }, { now: 111 });
assert.equal(r1.resolved, true);
assert.deepEqual([r1.result.multiplier, r1.result.coins, r1.result.xp], [10, 210, 260]);
assert.equal(r1.result.stone, true); assert.equal(state.coins, 310);
assert.deepEqual([state.bossProgress.guardiao_cripta.firstVictoryClaimed,
  state.bossProgress.guardiao_cripta.firstVictoryAt,
  state.bossProgress.guardiao_cripta.victories], [true, 111, 1]);
// Repetição do mesmo encontro: nada duplica.
assert.equal(resolveBossRewards(state, bossBattle("boss-1"), { stone: 0 }).resolved, false);
assert.equal(state.coins, 310);
// Jogador sobe de nível: referência e multiplicador não mudam.
state.level = 20;
const r2 = resolveBossRewards(state, bossBattle("boss-2"), { stone: 0.10, items: [0.9, 0.9] });
assert.deepEqual([r2.result.multiplier, r2.result.coins, r2.result.xp], [3, 63, 78]);
assert.equal(r2.result.stone, false, "roll == 0.10 não dropa");
const r3 = resolveBossRewards(state, bossBattle("boss-3"), { stone: 0.99, items: [0.9, 0.9] });
assert.deepEqual([r3.result.multiplier, r3.result.coins, r3.result.xp], [3, 63, 78]);
assert.equal(state.bossProgress.guardiao_cripta.victories, 3);
assert.equal(BOSS_REWARD_CONFIG.approved.stoneDropChance, 0.10);

// Migração: evidência antiga -> primeira já reivindicada; sem evidência -> disponível.
assert.equal(bossProgressOf({ inv: {}, dungeonRun: { rewards: { completionClaimed: true } } })
  .firstVictoryClaimed, true);
assert.equal(bossProgressOf({ inv: { gema_santuario: 1 } }).firstVictoryClaimed, true);
assert.equal(bossProgressOf({ inv: {} }).firstVictoryClaimed, false);
// Save migrado com evidência recebe 3x, nunca 10x de novo.
const legacy = { coins: 0, inv: {}, lastBossReward: { encounterId: "old", result: {} } };
const rl = resolveBossRewards(legacy, bossBattle("boss-legacy"), { stone: 0.5, items: [0.9,0.9] });
assert.equal(rl.result.multiplier, 3);

// BOSS_ROOM preservado (v44): nenhum tile gera encontro.
const map3 = generateDesignedFloor({ seed: 1, floor: 3 });
let bossTiles = 0;
for (const [k, type] of Object.entries(map3.regions)) {
  if (type !== "boss_room") continue; bossTiles++;
  const enc = { pressure: 50, protection: 2, pending: null, lastResolvedId: null };
  const out = stepEncounter(enc, { region: type }, () => { throw new Error("sorteio proibido"); });
  assert.equal(out.encounter, false); assert.equal(enc.pressure, 50); assert.equal(enc.protection, 2);
}
assert.equal(bossTiles, 137);

console.log("PROGRESSAO-V45 OK — fixo, 10x/3x mesma referência, pedra 10%, migração");
