// Spectral Mystical Stone + linhagem do Vigia (v42). node tests/pedra-linhagem.mjs
import assert from "node:assert";
import { LINES, ITEMS, EVOLVE_LEVELS } from "../js/data.js";
import { STONE_DROP_CHANCE, resolveStoneDrop, hatchStone, swapRosterMonster, applyTrainResult } from "../js/rules.js";
import { VIGIA_DEFS, lineageAnim, lineageFormForStage } from "../js/vigia.js";

assert.equal(STONE_DROP_CHANCE, 0.10, "chance provisória documentada");
assert.equal(ITEMS.gema_santuario.name, "Spectral Mystical Stone");
assert.equal(LINES.filter(l => l.unlockOnly).length, 1, "linhagem não é starter");
assert.deepEqual(EVOLVE_LEVELS, [5, 10, 15]);
assert.equal(lineageFormForStage(3), "normal");
assert.equal(lineageAnim(0, "idle"), "linhagem:forma1:idle");
for (const s of [0,1,2,3]) assert.ok(VIGIA_DEFS[lineageAnim(s, "idle")], `idle estágio ${s}`);

// drop: rola uma vez por batalha, reload não rerola nem duplica
{
  const st = { inv: {} };
  assert.equal(resolveStoneDrop(st, "boss-1", 0.5).dropped, false, "roll alto não dropa");
  assert.equal(resolveStoneDrop(st, "boss-1", 0.0).repeated, true, "mesma batalha não rerola");
  assert.equal(st.inv.gema_santuario, undefined);
  const reloaded = JSON.parse(JSON.stringify(st));
  assert.equal(resolveStoneDrop(reloaded, "boss-1", 0.0).dropped, false, "reload mantém resultado");
  assert.equal(resolveStoneDrop(reloaded, "boss-2", 0.05).dropped, true, "nova vitória pode dropar");
  assert.equal(resolveStoneDrop(reloaded, "boss-2", 0.05).repeated, true);
  assert.equal(reloaded.inv.gema_santuario, 1, "sem duplicar na mesma resolução");
  assert.equal(resolveStoneDrop(reloaded, "boss-3", 0.99, { force: true }).dropped, true, "admin força drop");
  assert.equal(reloaded.inv.gema_santuario, 2, "drop repetível entre vitórias");
  console.log("drop OK");
}
// eclosão: sem pedra nada; com pedra consome 1, bebê ativo e treinável, antigo guardado
{
  const st = { lineId: "brumim", name: "Bento", stage: 1, level: 7, xp: 3, hp: 30, maxHp: 50,
    atk: 12, def: 8, spd: 11, hunger: 70, happy: 70, energy: 80, bond: 40, clean: 90, poops: 0,
    sleep: null, pet: { day: "", count: 0 }, inv: {}, coins: 123 };
  assert.equal(hatchStone(st).ok, false, "sem pedra não eclode");
  assert.equal(st.lineId, "brumim");
  st.inv.gema_santuario = 1;
  const r = hatchStone(st);
  assert.equal(r.ok, true);
  assert.equal(st.inv.gema_santuario, undefined, "pedra consumida");
  assert.equal(st.lineId, "vigia_linhagem"); assert.equal(st.stage, 0); assert.equal(st.level, 1);
  assert.equal(st.coins, 123, "progresso do jogador preservado");
  assert.equal(st.roster[0].name, "Bento", "monstro anterior guardado, não apagado");
  assert.equal(hatchStone(st).ok, false, "segunda eclosão sem pedra não duplica bebê");
  const before = st.atk;
  applyTrainResult(st, { gain: 2, stat: "atk", xp: 12 });
  assert.equal(st.atk, before + 2, "bebê treinável como monstro normal");
  assert.equal(swapRosterMonster(st).name, "Bento", "troca com guardado");
  assert.equal(swapRosterMonster(st).name, "Bebê do Vigia");
  console.log("eclosão OK");
}
console.log("PEDRA-LINHAGEM OK — drop idempotente, eclosão única por pedra, bebê treinável");
