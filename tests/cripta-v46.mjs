// V46 — fechamento integrado da Cripta: geometria/colisão/arte, salão,
// Vigia Normal->Rage, economia preservada, saves/migração, idempotência.
// Cada bloco: objetivo / estado inicial / ação / esperado (assert).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateDesignedFloor, generateFiniteFloor, createExpedition, ensureFloor,
  reachable, structureBlocks, visualSolidTiles, occlusionState, DUNGEON_CONFIG } from "../js/expedition.js";
import { isWalkable, ensureCriptaAmbiente } from "../js/dungeon.js";
import { stepEncounter, regionTypeAt, serializeBattle, restoreBattle } from "../js/rules.js";
import { guardianTemplate, getGuardianDungeonRewardReference, bossProgressOf,
  progressionFor, buildNormalEnemyTemplate } from "../js/economy.js";
import { normalizeBossBattle, onBossHpDepleted, beginTransformation,
  completeTransformation, resolveBossRewards, bossStateOf, BOSS_REWARD_CONFIG } from "../js/boss.js";
import { ENEMIES, ITEMS } from "../js/data.js";
import { AMBIENTE_CRIPTA_SPRITES } from "../js/sprites-cripta-ambiente.js";
import { registerSprites, SPRITE_KEYS } from "../js/art.js";

const log = [];

// 1. Geometria/colisão/arte: sólido visual == colisão; passagem aberta.
for (const floor of [1, 2, 3]) {
  const d = generateDesignedFloor({ seed: 3, floor });
  const reach = reachable(d, d.start.x, d.start.y);
  assert.ok(reach.has(`${d.exit.x},${d.exit.y}`), `andar ${floor} saída alcançável`);
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
    if (d.grid[y][x] === 1) assert.equal(isWalkable(d, x, y), false);
    if (structureBlocks(d, x, y)) assert.equal(isWalkable(d, x, y), false);
    if (isWalkable(d, x, y)) assert.ok(reach.has(`${x},${y}`), `andável alcançável ${x},${y}`);
  }
  const visual = visualSolidTiles(d);
  for (const s of d.structures) {
    for (const c of s.collision) assert.ok(visual.has(`${c.x},${c.y}`), "colisão desenhada sólida");
    if (s.type === "arch") { // abertura central livre e andável, pilares não
      assert.equal(isWalkable(d, s.passage.x, s.passage.y), true, "passagem do arco aberta");
      assert.equal(visual.has(`${s.passage.x},${s.passage.y}`), false, "abertura não é parede visual");
      assert.equal(occlusionState(s, s.passage.x, s.passage.y), "behind");
    }
  }
  for (const o of d.objects || []) {
    if (o.solid) assert.equal(isWalkable(d, o.x, o.y), false, "objeto sólido bloqueia");
    if (o.type === "altar-inlay") { assert.equal(o.flat, true); assert.equal(isWalkable(d, o.x, o.y), true, "incrustação plana atravessável"); }
  }
}
log.push("geometria/colisão/arte OK (pilares=colisão, abertura livre, altar plano)");

// 2. Salão 17x8, 137 tiles boss_room, nenhum encontro/consumo.
{
  const d = generateDesignedFloor({ seed: 1, floor: 3 });
  const boss = d.rooms.find(r => r.type === "boss");
  assert.deepEqual([boss.width, boss.height], [17, 8]);
  let n = 0;
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
    if (regionTypeAt(d, x, y) !== "boss_room") continue;
    const enc = { pressure: 100, protection: 4, pending: null, lastResolvedId: null };
    let rolled = false;
    const r = stepEncounter(enc, { region: "boss_room" }, () => { rolled = true; return 0; });
    assert.deepEqual([r.encounter, r.rolled, rolled, enc.pressure, enc.protection], [false, false, false, 100, 4]);
    n++;
  }
  assert.equal(n, 137, "137 tiles protegidos");
  assert.equal(d.structures.filter(s => s.type === "column").length, 8, "colunas simétricas");
  log.push("salão OK 17x8, 137 tiles sem encontro aleatório");
}

// 3. Transições de andar e retorno à posição (estado da expedição).
{
  const exp = createExpedition(42, 1000);
  const f1 = ensureFloor(exp, 1); f1.player.x = 3; f1.player.y = 12;
  ensureFloor(exp, 2); ensureFloor(exp, 3);
  const back = ensureFloor(exp, 1);
  assert.deepEqual([back.player.x, back.player.y], [3, 12], "posição do andar preservada");
  assert.equal(exp.dungeonId, "masmorra_inicial");
  assert.equal(DUNGEON_CONFIG.name, null, "nome definitivo segue pendente, não inventado");
  log.push("transições/retorno OK; nome pendente preservado");
}

// 4. Progressão fixa: jogador alto revisita, inimigos/recompensa iguais.
{
  for (const [floor, level] of [[1, 1], [2, 2], [3, 3]])
    for (const e of ENEMIES) assert.equal(progressionFor({ floor, enemyId: e.id }).level, level);
  const a = buildNormalEnemyTemplate(ENEMIES[0], { floor: 1, rng: () => 0.5 });
  const b = buildNormalEnemyTemplate(ENEMIES[0], { floor: 1, rng: () => 0.5 }); // jogador nv20: não é parâmetro
  assert.deepEqual(a, b); assert.equal(a.enemyLevel, 1);
  log.push("progressão fixa OK");
}

// 5. Vigia: estados, persistência em cada etapa, recompensa só no Rage.
function bossBattle(id, form) {
  const b = { ...guardianTemplate(), foe: { alive: true }, encounterId: id };
  if (form) { delete b.bossState; b.form = form; }
  normalizeBossBattle(b); return b;
}
function roundTrip(b) {
  const s = serializeBattle(b, { enemies: [] });
  const r = restoreBattle(JSON.parse(JSON.stringify(s)), { enemies: [] });
  normalizeBossBattle(r); return r;
}
{
  const state = { coins: 100, inv: {} };
  let b = bossBattle("v46-a");
  assert.equal(bossStateOf(roundTrip(b)), "NORMAL_ACTIVE");
  b.hp = 0; assert.equal(onBossHpDepleted(b), "transform");
  assert.equal(resolveBossRewards(state, b, { stone: 0 }).resolved, false, "Normal sem recompensa");
  assert.equal(bossStateOf(roundTrip(b)), "NORMAL_DEFEATED");
  beginTransformation(b);
  assert.equal(resolveBossRewards(state, b, { stone: 0 }).resolved, false, "transformação sem recompensa");
  b = roundTrip(b); assert.equal(bossStateOf(b), "TRANSFORMATION", "reload não regride");
  completeTransformation(b); assert.equal(bossStateOf(roundTrip(b)), "RAGE_ACTIVE");
  b.hp = 0; assert.equal(onBossHpDepleted(b), "final");
  const r = resolveBossRewards(state, b, { stone: 0.05, items: [0.1, 0.1] });
  assert.deepEqual([r.result.xp, r.result.coins, r.result.stone], [260, 210, true], "1ª vitória 10x + pedra");
  assert.equal(state.coins, 310);
  assert.equal(resolveBossRewards(state, b, { stone: 0 }).repeated, true, "retry sem duplicar");
  assert.equal(state.coins, 310);
  // posteriores 3x, pedra =0.10 não dropa
  for (const id of ["v46-b", "v46-c"]) {
    const bb = bossBattle(id); bb.hp = 0; onBossHpDepleted(bb);
    beginTransformation(bb); completeTransformation(bb); bb.hp = 0; onBossHpDepleted(bb);
    const rr = resolveBossRewards(state, bb, { stone: 0.10, items: [0.9, 0.9] });
    assert.deepEqual([rr.result.xp, rr.result.coins, rr.result.stone], [78, 63, false], "posterior 3x");
  }
  assert.equal(state.coins, 310 + 63 + 63);
  assert.equal(bossProgressOf(state).victories, 3);
  log.push("Vigia Normal->Rage/recompensas OK 260/210 depois 78/63");
}

// 6. Idempotência longa: >100 encontros, replay antigo não concede.
{
  const state = { coins: 0, inv: {}, bossProgress: { guardiao_cripta: {
    firstVictoryClaimed: true, firstVictoryAt: 1, victories: 150,
    resolvedEncounterIds: Array.from({ length: 150 }, (_, i) => `old-${i}`),
    resolvedEncounters: {} } } };
  const b = bossBattle("old-0"); b.bossState = "FINAL_DEFEATED"; b.form = "rage";
  const r = resolveBossRewards(state, b, { stone: 0 });
  assert.equal(r.repeated, true); assert.equal(state.coins, 0);
  assert.equal(bossProgressOf(state).resolvedEncounterIds.length, 150, "sem janela móvel");
  log.push("idempotência >100 OK");
}

// 7. Migração de saves: evidências históricas nunca viram 1ª vitória.
{
  const cases = [
    [{}, false], // sem bossProgress e sem evidência: 10x disponível uma vez
    [{ lastBossReward: { encounterId: "x", result: { coins: 210 } } }, true],
    [{ dungeonRun: { rewards: { completionClaimed: true } } }, true],
    [{ inv: { gema_santuario: 1 } }, true],
    [{ hatchedStone: 1 }, true],
    [{ lineId: "vigia_linhagem" }, true],
    [{ roster: [{ lineId: "vigia_linhagem" }] }, true],
  ];
  for (const [save, claimed] of cases) {
    const p = bossProgressOf(save);
    assert.equal(p.firstVictoryClaimed, claimed, JSON.stringify(save));
  }
  // batalha antiga só com form migra; chefe derrotado sem resolver resolve 1x
  assert.equal(bossStateOf(bossBattle("old-n", "normal")), "NORMAL_ACTIVE");
  assert.equal(bossStateOf(bossBattle("old-r", "rage")), "RAGE_ACTIVE");
  log.push("migração de saves OK");
}

// 8. Economia de itens (proposta, sem alterar): valor esperado confere.
{
  const cfg = BOSS_REWARD_CONFIG.provisional;
  assert.equal(cfg.publishBlocked, true, "tabela segue bloqueada p/ decisão");
  let ev = 0;
  for (const row of cfg.guaranteedItems) ev += ITEMS[row.item].price * row.min;
  for (const row of cfg.randomItems) {
    // quantidade: min + floor((roll/chance)*(max-min+1)), roll<chance
    let q = 0; const N = 10000;
    for (let i = 0; i < N; i++) { const roll = i / N; if (roll < row.chance) q += row.min + Math.floor((roll / row.chance) * (row.max - row.min + 1)); }
    ev += ITEMS[row.item].price * q / N;
  }
  assert.ok(Math.abs(ev - 57) < 0.1, `EV itens ~57 (obtido ${ev.toFixed(2)})`);
  assert.deepEqual([getGuardianDungeonRewardReference().xp, getGuardianDungeonRewardReference().coins], [26, 21]);
  log.push("itens EV=57 moedas equiv.; referência 26/21 preservada");
}

// 9. Ambiente integrado: módulo preguiçoso, chave registrável, sem boot.
{
  assert.ok(AMBIENTE_CRIPTA_SPRITES.tile_cripta_veios.startsWith("data:image/webp;base64,"));
  registerSprites(AMBIENTE_CRIPTA_SPRITES);
  assert.ok(SPRITE_KEYS.has("tile_cripta_veios"));
  assert.equal(await ensureCriptaAmbiente(), true, "import preguiçoso resolve");
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.ok(!app.includes("sprites-cripta-ambiente"), "ambiente fora do carregamento inicial");
  const dun = readFileSync(new URL("../js/dungeon.js", import.meta.url), "utf8");
  assert.ok(dun.includes('import("./sprites-cripta-ambiente.js?v=46")'), "lazy no salão");
  assert.ok(!dun.includes("tile_door"), "sem porta decorativa");
  log.push("ambiente preguiçoso OK; sem porta falsa");
}

console.log(log.join("\n"));
console.log("CRIPTA-V46 OK — geometria, salão, Vigia, economia, saves, idempotência");
