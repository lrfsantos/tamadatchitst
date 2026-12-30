// V45.1 — idempotência permanente (>100 encontros) + migração.
// XP integrado no save real é coberto em integration-tabs (G/G4).
import assert from "node:assert/strict";
import { guardianTemplate, bossProgressOf } from "../js/economy.js";
import { resolveBossRewards, onBossHpDepleted, beginTransformation,
  completeTransformation } from "../js/boss.js";

function finalBattle(id) {
  const b = { ...guardianTemplate(), foe: { alive: true }, encounterId: id };
  b.hp = 0; assert.equal(onBossHpDepleted(b), "transform");
  beginTransformation(b); completeTransformation(b);
  b.hp = 0; assert.equal(onBossHpDepleted(b), "final");
  return b;
}
const snap = st => JSON.stringify({ coins: st.coins, inv: st.inv,
  victories: st.bossProgress.guardiao_cripta.victories,
  first: st.bossProgress.guardiao_cripta.firstVictoryClaimed });

// Encontro A + 150 posteriores: A continua protegido para sempre.
const state = { coins: 0, inv: {} };
const rA = resolveBossRewards(state, finalBattle("boss-A"),
  { stone: 0.05, items: [0.9, 0.9] }, { now: 1 });
assert.deepEqual([rA.result.xp, rA.result.coins, rA.result.stone], [260, 210, true]);
for (let i = 0; i < 150; i++) {
  const r = resolveBossRewards(state, finalBattle(`boss-${i}`),
    { stone: 0.99, items: [0.9, 0.9] });
  assert.deepEqual([r.result.xp, r.result.coins], [78, 63]);
}
const prog = state.bossProgress.guardiao_cripta;
assert.equal(prog.resolvedEncounterIds.length, 151, "sem janela móvel");
assert.equal(prog.victories, 151);
const before = snap(state);
// Reapresentar A (estado antigo restaurado/retry/reload simulado por
// serialização): nenhuma recompensa, resultado estável devolvido.
const restored = JSON.parse(JSON.stringify(state));
const again = resolveBossRewards(restored, finalBattle("boss-A"),
  { stone: 0, items: [0, 0] });
assert.equal(again.resolved, false); assert.equal(again.repeated, true);
assert.deepEqual([again.result.xp, again.result.coins, again.result.stone],
  [260, 210, true], "resultado original estável, sem novo sorteio");
assert.equal(snap(restored), before, "XP/ouro/itens/vitórias intactos");
// Id do meio também protegido.
assert.equal(resolveBossRewards(restored, finalBattle("boss-75"),
  { stone: 0 }).resolved, false);
assert.equal(snap(restored), before);

// Migração: save v45 com lista antiga (60 ids, duplicata) + lastBossReward.
const legacy = { coins: 500, inv: { pocao: 1 },
  lastBossReward: { encounterId: "velho-59", result: { encounterId: "velho-59", xp: 78, coins: 63 } },
  bossProgress: { guardiao_cripta: { firstVictoryClaimed: true, victories: 60,
    resolvedEncounterIds: [...Array.from({ length: 60 }, (_, i) => `velho-${i}`), "velho-0"] } } };
const lp = bossProgressOf(legacy);
assert.equal(lp.resolvedEncounterIds.length, 60, "dedupe sem descartar");
assert.equal(lp.resolvedEncounters["velho-59"].xp, 78);
assert.equal(lp.resolvedEncounters["velho-0"].migrated, true);
const lb = snap(legacy);
assert.equal(resolveBossRewards(legacy, finalBattle("velho-0"),
  { stone: 0 }).resolved, false, "id migrado antigo não re-concede");
assert.equal(snap(legacy), lb);
// Save só com lastBossReward (pré-v45): id entra no registro.
const old = { coins: 0, inv: {}, lastBossReward: { encounterId: "pre-v45", result: { xp: 260 } } };
assert.ok(bossProgressOf(old).resolvedEncounterIds.includes("pre-v45"));
assert.equal(resolveBossRewards(old, finalBattle("pre-v45"),
  { stone: 0 }).resolved, false);
assert.equal(old.coins, 0);

console.log("IDEMPOTENCIA-XP-V45-1 OK — permanente >100, migração, resultado estável");
