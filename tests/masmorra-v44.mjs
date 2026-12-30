// Prompt Mestre v44: nova masmorra, BOSS_ROOM, identidade/orientação,
// Vigia Normal->Rage obrigatório, recompensas/drop 10% idempotentes.
import assert from "node:assert";
import { generateDesignedFloor, createExpedition, ensureFloor, reachable, structureBlocks, guardianTemplate, dungeonFloorPlan } from "../js/expedition.js";
import { stepEncounter, regionTypeAt, serializeBattle, restoreBattle, STONE_DROP_CHANCE } from "../js/rules.js";
import { isWalkable } from "../js/dungeon.js";
import { ENEMY_REGISTRY, LINE_REGISTRY, battleFlip, resolveSprite, poseSprite } from "../js/registry.js";
import { SPRITE_KEYS } from "../js/art.js";
import { ENEMIES, LINES } from "../js/data.js";
import { normalizeBossBattle, onBossHpDepleted, beginTransformation, completeTransformation, resolveBossRewards, bossStateOf, BOSS_REWARD_CONFIG } from "../js/boss.js";

// Andares desenhados: alcançabilidade, colisão, regiões
for (const floor of [1, 2, 3]) {
  const d = generateDesignedFloor({ seed: 7, floor });
  const reach = reachable(d, d.start.x, d.start.y);
  assert.ok(reach.has(`${d.exit.x},${d.exit.y}`), `andar ${floor} saída alcançável`);
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
    if (d.grid[y][x] === 1) assert.equal(isWalkable(d, x, y), false, "parede sólida");
    if (structureBlocks(d, x, y)) assert.equal(isWalkable(d, x, y), false, "estrutura sólida");
    if (isWalkable(d, x, y)) assert.ok(reach.has(`${x},${y}`), `tile andável alcançável ${floor} ${x},${y}`);
  }
  assert.deepEqual(generateDesignedFloor({ seed: 99, floor }).grid, d.grid, "determinístico");
  console.log(`andar ${floor} OK`, dungeonFloorPlan(floor).regionCounts);
}
// BOSS_ROOM: nenhum tile produz encontro, sem consumir nada
{
  const d = generateDesignedFloor({ seed: 1, floor: 3 });
  const boss = d.rooms.find(r => r.type === "boss");
  assert.ok(boss && d.bossHall, "salão do chefe");
  let checked = 0;
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
    if (regionTypeAt(d, x, y) !== "boss_room") continue;
    const enc = { pressure: 90, protection: 3, pending: null, lastResolvedId: null };
    const r = stepEncounter(enc, { region: "boss_room" }, () => 0);
    assert.deepEqual([r.encounter, r.rolled, enc.pressure, enc.protection],
      [false, false, 90, 3], `boss_room ${x},${y} sem sorteio/pressão/proteção`);
    checked++;
  }
  assert.ok(checked >= boss.width * boss.height, "sala inteira protegida");
  // entrada/cantos/atrás do chefe inclusos
  for (const [x, y] of [[boss.x, boss.y], [boss.x + boss.width - 1, boss.y],
      [10, 8], [10, 9], [boss.cx, boss.cy - 1]])
    assert.equal(regionTypeAt(d, x, y), "boss_room", `tile ${x},${y}`);
  console.log("BOSS_ROOM OK", checked, "tiles");
}
// Identidade: registro completo, sprites do mesmo ser, fallback neutro
{
  for (const e of ENEMIES) {
    const r = ENEMY_REGISTRY[e.id];
    assert.ok(r && r.name === e.name && r.char, `registro ${e.id}`);
    for (const ctx of ["overworld", "encounter", "battle"]) {
      const k = resolveSprite(r, ctx, SPRITE_KEYS);
      assert.ok(k && k.includes(r.char), `${e.id} ${ctx} = ${k} do mesmo personagem`);
    }
    assert.ok(!r.legacyKeys.includes(r.battleSprite), "legado de outro não é batalha");
    assert.equal(r.fallback.type, "placeholder");
  }
  for (const l of LINES.filter(x => !x.unlockOnly))
    assert.ok(LINE_REGISTRY[l.id]?.char, `linha ${l.id}`);
  assert.equal(resolveSprite(ENEMY_REGISTRY.olhudo, "battle", new Set()), null,
    "arte ausente = null/placeholder, nunca lanterna de outro");
  assert.equal(poseSprite(ENEMY_REGISTRY.sombriza, "attack", SPRITE_KEYS),
    "pose_demonio_sombra_ataque");
  console.log("identidade OK");
}
// Orientação: centro da tela, exceção demônio, frontal sem espelhar
{
  assert.equal(battleFlip("right", "left"), false);
  assert.equal(battleFlip("right", "right"), true);
  assert.equal(battleFlip("left", "right"), false);
  assert.equal(battleFlip("front", "right"), false, "frontal/chifre quebrado não espelha");
  assert.equal(ENEMY_REGISTRY.sombriza.poseFaces.attack, "left");
  assert.equal(battleFlip(ENEMY_REGISTRY.sombriza.poseFaces.attack, "right"), false,
    "Sombriza ataca para a esquerda sem flip");
  assert.equal(battleFlip(ENEMY_REGISTRY.sombriza.poseFaces.special, "right"), true);
  console.log("orientação OK");
}
// Vigia: máquina de estados completa + persistência + recompensas
{
  assert.equal(STONE_DROP_CHANCE, 0.10);
  assert.equal(BOSS_REWARD_CONFIG.approved.stoneDropChance, 0.10);
  const t = guardianTemplate(() => 0.5, false);
  const battle = { ...t, foe: { alive: true }, encounterId: "boss-v44", phase: "player" };
  normalizeBossBattle(battle);
  assert.equal(bossStateOf(battle), "NORMAL_ACTIVE");
  battle.hp = 0;
  assert.equal(onBossHpDepleted(battle), "transform", "Normal zerado não vence");
  const state = { coins: 0, inv: {} };
  assert.equal(resolveBossRewards(state, battle, { stone: 0 }).resolved, false,
    "sem recompensa na fase Normal");
  assert.equal(beginTransformation(battle), true);
  // reload durante transformação: estado persiste, não regride
  const saved = serializeBattle(battle, { enemies: [] });
  const back = restoreBattle(JSON.parse(JSON.stringify(saved)), { enemies: [] });
  normalizeBossBattle(back);
  assert.equal(bossStateOf(back), "TRANSFORMATION");
  assert.equal(completeTransformation(back), true);
  assert.equal(bossStateOf(back), "RAGE_ACTIVE");
  assert.equal(back.hp, back.rageHpMax, "HP da 2ª fase");
  assert.equal(completeTransformation(back), false, "transformação uma vez");
  back.hp = 0;
  assert.equal(onBossHpDepleted(back), "final");
  assert.equal(onBossHpDepleted(back), null, "repetição sem efeito");
  const r1 = resolveBossRewards(state, back, { stone: 0.05, items: [0.1, 0.9] });
  assert.equal(r1.resolved, true);
  assert.equal(r1.result.stone, true, "roll <10% dropa");
  assert.equal(state.inv.gema_santuario, 1);
  const coinsAfter = state.coins;
  const r2 = resolveBossRewards(state, back, { stone: 0 });
  assert.equal(r2.repeated, true, "recompensa uma vez");
  assert.equal(state.coins, coinsAfter, "sem duplicar ouro");
  assert.equal(state.inv.gema_santuario, 1, "sem duplicar pedra");
  // roll >=10% não dropa (outro encontro)
  const b2 = { ...t, foe: { alive: true }, encounterId: "boss-v44-b", phase: "player" };
  normalizeBossBattle(b2); b2.hp = 0; onBossHpDepleted(b2);
  beginTransformation(b2); completeTransformation(b2); b2.hp = 0; onBossHpDepleted(b2);
  const state2 = { coins: 0, inv: {} };
  assert.equal(resolveBossRewards(state2, b2, { stone: 0.10 }).result.stone, false,
    "roll =10% não dropa (chance exata)");
  // save antigo sem bossState migra por form
  assert.equal(bossStateOf({ guardian: true, form: "rage" }), "RAGE_ACTIVE");
  assert.equal(bossStateOf({ guardian: true }), "NORMAL_ACTIVE");
  console.log("Vigia duas fases/recompensas OK");
}
// Expedição nova usa masmorra desenhada; andar 3 tem salão
{
  const exp = createExpedition(42, 1000);
  assert.equal(exp.dungeonId, "masmorra_inicial");
  const f3 = ensureFloor(exp, 3);
  assert.ok(f3.dungeon.bossHall && f3.dungeon.rooms.some(r => r.type === "boss"));
  console.log("expedição OK");
}
console.log("MASMORRA-V44 OK");
