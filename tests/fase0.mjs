// Testes da Fase 0 (itens 1 a 5) — rodar: node tests/fase0.mjs
import assert from "node:assert";
import { generateDungeon } from "../js/dungeon.js";
import { SLEEP_DURATION_MS } from "../js/data.js";
import {
  createTrainSession, resolveTrain, applyTrainResult,
  claimPortal, portalBonus, serializeDungeonRun, restoreDungeonRun, canEnterFreshFloor,
  isSleeping, startSleep, wakeUp, applyElapsed,
} from "../js/rules.js";

const base = () => ({
  hp: 30, maxHp: 42, atk: 9, hunger: 80, happy: 70, energy: 90,
  bond: 10, clean: 85, poops: 0, sleep: null, lastSeenAt: 1_000_000,
});
const noPoop = () => 0.99;

// 1) Treino: um resultado por abertura; sessão nova não é resolvida pela antiga
{
  const s = base();
  const a = createTrainSession();
  const r1 = resolveTrain(a, 50, "atk");
  assert.equal(r1.gain, 3);
  assert.equal(resolveTrain(a, 50, "atk"), null, "segundo clique não aplica de novo");
  assert.equal(resolveTrain(a, 50, "atk"), null);
  applyTrainResult(s, r1);
  assert.equal(s.atk, 12, "ganho aplicado uma vez");
  assert.equal(s.energy, 72, "custo de energia uma vez");
  const b = createTrainSession();
  assert.notEqual(b.id, a.id, "sessões têm ids distintos (fechamento agendado confere o id)");
  assert.equal(resolveTrain(b, 90, "atk").gain, 0, "treino novo resolve normalmente");
  console.log("1 treino OK");
}

// 2) Andar salvo: baús abertos sobrevivem a sair/recarregar; inimigos
// visíveis de save antigo são migrados para fora (Fase 1A)
{
  const d = generateDungeon(3);
  const player = { x: d.start.x, y: d.start.y, px: d.start.x, py: d.start.y };
  d.chests[0].opened = true;
  d.enemies.push({ x: 1, y: 1, alive: true }); // save antigo com inimigo visível
  const saved = JSON.parse(JSON.stringify(serializeDungeonRun(d, player))); // como no localStorage
  const back = restoreDungeonRun(saved);
  assert.equal(back.dungeon.chests[0].opened, true, "baú continua aberto");
  assert.deepEqual(back.dungeon.enemies, [], "inimigo visível migrado para fora do mapa");
  assert.deepEqual(back.dungeon.grid, d.grid, "mesmo mapa");
  assert.equal(back.dungeon.floor, 3);
  assert.equal(restoreDungeonRun(null), null);
  assert.equal(restoreDungeonRun({ dungeon: {}, player: {} }), null, "estado inválido é recusado");
  console.log("2 andar salvo OK");
}

// 3) Portal: bônus uma vez só; gate de energia/HP não repete nem pula andar
{
  const d = generateDungeon(2);
  assert.equal(claimPortal(d), portalBonus(2));
  assert.equal(claimPortal(d), null, "pisar de novo não repete o bônus");
  assert.equal(claimPortal(d), null);
  const tired = { ...base(), energy: 5 };
  assert.deepEqual(canEnterFreshFloor(tired), { ok: false, reason: "energy" });
  const hurt = { ...base(), hp: 5 };
  assert.deepEqual(canEnterFreshFloor(hurt), { ok: false, reason: "hp" });
  assert.deepEqual(canEnterFreshFloor(base()), { ok: true });
  // portal resgatado continua marcado depois de salvar/recarregar
  const back = restoreDungeonRun(JSON.parse(JSON.stringify(
    serializeDungeonRun(d, { x: 1, y: 1, px: 1, py: 1 }))));
  assert.equal(claimPortal(back.dungeon), null, "bônus não volta ao recarregar");
  console.log("3 portal OK");
}

// 4) Sono: duração real, recuperação gradual/proporcional, bloqueios via isSleeping
{
  const t0 = 2_000_000;
  const s = { ...base(), energy: 20, hp: 10, lastSeenAt: t0 };
  assert.equal(startSleep(s, t0), true);
  assert.equal(startSleep(s, t0 + 1000), false, "não dorme duas vezes");
  assert.equal(isSleeping(s, t0 + 60_000), true);
  // metade do sono: metade do caminho até energia cheia (+50% HP)
  applyElapsed(s, t0 + SLEEP_DURATION_MS / 2, noPoop);
  assert.ok(Math.abs(s.energy - 60) < 0.6, `energia proporcional: ${s.energy}`);
  assert.ok(Math.abs(s.hp - (10 + Math.ceil(42 * 0.5) / 2)) < 0.6, `HP proporcional: ${s.hp}`);
  // acordar antes mantém o proporcional e encerra
  assert.equal(wakeUp(s, t0 + SLEEP_DURATION_MS / 2, noPoop), true);
  assert.equal(s.sleep, null);
  assert.equal(isSleeping(s, t0 + SLEEP_DURATION_MS / 2), false);
  // sono completo acorda sozinho com recuperação cheia
  const s2 = { ...base(), energy: 20, hp: 10, lastSeenAt: t0 };
  startSleep(s2, t0);
  const { woke } = applyElapsed(s2, t0 + SLEEP_DURATION_MS + 60_000, noPoop);
  assert.equal(woke, true);
  assert.equal(s2.energy, 100, "sono completo enche a energia");
  assert.equal(s2.sleep, null);
  // dormindo não gera cocô nem anda necessidade (rng 0 forçaria cocô acordado)
  const s3 = { ...base(), energy: 5, lastSeenAt: t0 };
  startSleep(s3, t0);
  applyElapsed(s3, t0 + SLEEP_DURATION_MS, () => 0);
  assert.equal(s3.energy, 100, "10 min completos = energia cheia mesmo partindo de 5");
  assert.equal(s3.poops, 0, "sem cocô durante o sono");
  assert.equal(s3.clean, 85, "limpeza não cai dormindo");
  assert.equal(s3.happy, 70, "felicidade não cai dormindo");
  console.log("4 sono OK");
}

// 5) Tempo fechado: decaimento com teto de 12h, sem matar, relógio atrasado = 0
{
  const t0 = 3_000_000;
  const s = { ...base(), lastSeenAt: t0 };
  applyElapsed(s, t0 + 60 * 60_000, noPoop); // 1h
  assert.ok(Math.abs(s.hunger - (80 - 36)) < 0.01, `fome após 1h: ${s.hunger}`);
  // 48h fora = teto de 12h, necessidades param em 0 e HP intacto
  const s2 = { ...base(), lastSeenAt: t0 };
  const { minutes } = applyElapsed(s2, t0 + 48 * 60 * 60_000, noPoop);
  assert.equal(minutes, 12 * 60, "teto de 12 horas");
  assert.equal(s2.hunger, 0);
  assert.equal(s2.hp, 30, "não mata");
  // relógio atrasado conta zero e não volta o marcador
  const s3 = { ...base(), lastSeenAt: t0 };
  assert.equal(applyElapsed(s3, t0 - 3_600_000, noPoop).minutes, 0);
  assert.equal(s3.hunger, 80);
  assert.equal(s3.lastSeenAt, t0);
  // save antigo sem lastSeenAt: começa a contar sem punir
  const s4 = base(); delete s4.lastSeenAt;
  assert.equal(applyElapsed(s4, t0, noPoop).minutes, 0);
  assert.equal(s4.hunger, 80);
  assert.equal(s4.lastSeenAt, t0);
  console.log("5 tempo fechado OK");
}

console.log("fase0 OK — itens 1 a 5");

/* ---------- revisão da Fase 0 (Parte A) ---------- */
import { OFFLINE_RATE } from "../js/data.js";
import { returnToFloorStart, serializeBattle, restoreBattle, applyItemUse } from "../js/rules.js";

// A1) OFFLINE_RATE = 0: necessidades congelam fechado; sono completa fechado
{
  assert.equal(OFFLINE_RATE, 0);
  const t0 = 4_000_000;
  const s = { ...base(), poops: 2, lastSeenAt: t0 };
  applyElapsed(s, t0 + 3 * 60 * 60_000, () => 0, { offline: true }); // 3h fora
  assert.equal(s.hunger, 80, "fome congelada offline");
  assert.equal(s.happy, 70, "felicidade congelada offline");
  assert.equal(s.clean, 85, "limpeza congelada offline");
  assert.equal(s.energy, 90, "energia congelada offline");
  assert.equal(s.poops, 2, "sem cocô novo offline");
  // dormindo e fechado: o sono completa e recupera
  const s2 = { ...base(), energy: 20, hp: 10, lastSeenAt: t0 };
  startSleep(s2, t0);
  const { woke } = applyElapsed(s2, t0 + 3 * 60 * 60_000, noPoop, { offline: true });
  assert.equal(woke, true, "sono completa com o jogo fechado");
  assert.equal(s2.sleep, null);
  assert.equal(s2.energy, 100, "sono completo offline enche a energia");
  assert.equal(s2.hunger, 70, "só o custo do sono (−10), sem decaimento offline");
  console.log("A1 offline congelado OK");
}

// A2) Derrota: volta ao início do andar, não fica no tile do inimigo
{
  const d = generateDungeon(1);
  const player = { x: d.exit.x, y: d.exit.y, px: d.exit.x, py: d.exit.y };
  assert.equal(returnToFloorStart(d, player), true);
  assert.deepEqual([player.x, player.y, player.px, player.py],
    [d.start.x, d.start.y, d.start.x, d.start.y]);
  assert.equal(returnToFloorStart(null, player), false);
  console.log("A2 derrota volta ao início OK");
}

// A3) Batalha salva e retomada após recarregar (mesmo inimigo e HPs)
{
  const d = generateDungeon(2);
  const foe = { x: 3, y: 3, alive: true }; d.enemies.push(foe); // batalha antiga com inimigo no mapa
  const battle = { foe, shakeMine: 1, shakeFoe: 0, busy: true, phase: "enemy-pending", name: "Vigília de Lume",
    kind: "eye", colors: { body: "#241d45" }, hp: 7, maxHp: 26, atk: 10,
    def: 2, spd: 9, xp: 19, coins: 12 };
  const saved = JSON.parse(JSON.stringify(serializeBattle(battle, d))); // como no localStorage
  const back = restoreBattle(saved, d);
  assert.equal(back.foe, foe, "mesmo inimigo do andar");
  assert.equal(back.hp, 7, "HP do inimigo preservado");
  assert.equal(back.phase, "enemy-pending", "fase do turno sobrevive ao reload");
  assert.equal(back.busy, true, "retoma travada até a resposta inimiga (sem ação extra)");
  foe.alive = false;
  assert.equal(restoreBattle(saved, d), null, "inimigo já vencido não retoma");
  assert.equal(restoreBattle(null, d), null);
  assert.equal(restoreBattle({ foeIndex: 99 }, d), null);
  assert.equal(serializeBattle(battle, generateDungeon(2)), null, "inimigo de outro andar não salva");
  console.log("A3 batalha retomada OK");
}

// A4) Usar item do inventário: elixir, poção fora de batalha, comida, permanentes
{
  const s = { ...base(), hp: 10, energy: 30, inv: { elixir: 1, pocao: 2, fruta: 1, novelo: 1 } };
  assert.equal(applyItemUse(s, "elixir").ok, true);
  assert.equal(s.energy, 100, "elixir enche a energia");
  assert.equal(s.inv.elixir, undefined, "elixir consumido");
  assert.equal(applyItemUse(s, "pocao").ok, true);
  assert.equal(s.hp, 42, "poção cura 40 (com teto) fora de batalha");
  assert.equal(applyItemUse(s, "pocao").reason, "full-hp", "não consome com vida cheia");
  assert.equal(s.inv.pocao, 1, "poção preservada");
  assert.equal(applyItemUse(s, "fruta").ok, true);
  assert.equal(s.hunger, 100, "fruta mata a fome (teto)");
  assert.equal(applyItemUse(s, "novelo").reason, "permanent");
  assert.equal(s.inv.novelo, 1, "permanente não é consumido");
  assert.equal(applyItemUse(s, "amuleto").reason, "missing");
  console.log("A4 usar item OK");
}

console.log("fase0 revisão OK — Parte A itens 1 a 4");
