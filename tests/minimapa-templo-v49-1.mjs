// V49.1 fases 6-8 — piso do salão (material único), minimapa puro +
// desenho opcional, 3º andar do Templo Esquecido (aproximação ao
// trono, baús laterais, Draughen em pé, baús atrás do trono selados
// até FINAL_DEFEATED). Geometria atual preservada: salão 17x8,
// 137 tiles boss_room, id masmorra_inicial, sem 4º andar.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateDesignedFloor, buildMinimap, syncThroneGate, chestLocked,
  ensureThroneHall, reachable, structureBlocks, visualSolidTiles,
  BOSS_HALL_CHESTS, DUNGEON_CONFIG } from "../js/expedition.js";
import { drawDungeon, drawMinimap, isWalkable, resetDungeonCamera } from "../js/dungeon.js";

globalThis.Image ??= class { constructor() { this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0; } };
const log = [];
const MONSTER = { kind: "imp", colors: { body: "#2b2350", belly: "#4a3d8f", accent: "#f5c451", eye: "#ffd75e" }, stage: 0 };
function recorder(w, h) {
  const ops = [];
  const ctx = { canvas: { width: w, height: h }, fillStyle: "#000", strokeStyle: "#000",
    lineWidth: 1, globalAlpha: 1, font: "", textAlign: "left" };
  ctx.fillRect = (x, y, w2, h2) => ops.push({ op: "fillRect", x, y, w: w2, h: h2, style: ctx.fillStyle, alpha: ctx.globalAlpha });
  ctx.strokeRect = (x, y, w2, h2) => ops.push({ op: "strokeRect", x, y, w: w2, h: h2, style: ctx.strokeStyle });
  ctx.createRadialGradient = () => ({ addColorStop() {} });
  ctx.createPattern = () => null;
  return { ctx: new Proxy(ctx, { get: (t, k) => (k in t ? t[k] : () => {}) }), ops };
}
const fresh3 = () => generateDesignedFloor({ seed: 1, floor: 3 });
const discoverAll = d => { d.discovered = [];
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) d.discovered.push(`${x},${y}`); return d; };

/* 1. Piso do salão: material único, sem camada translúcida/eixo/estrelas */
{
  const src = readFileSync(new URL("../js/dungeon.js", import.meta.url), "utf8");
  assert.ok(!src.includes('rgba(108,229,232,.16)'), "sem eixo luminoso");
  assert.ok(!src.includes('rgba(20,14,48,.28)'), "sem segunda camada translúcida");
  assert.ok(!src.includes('rgba(38,28,74,.55)'), "sem tinta translúcida antiga");
  const d = discoverAll(fresh3());
  const gridBefore = JSON.stringify(d.grid);
  resetDungeonCamera();
  const { ctx, ops } = recorder(900, 726);
  drawDungeon(ctx, d, { x: 10, y: 12, px: 10, py: 12 }, MONSTER, [], 0, "frente", {});
  // fallback pedra opaca alinhada à grade cobre o salão (sem textura no Node)
  const stone = ops.filter(o => o.op === "fillRect" && ["#453e73", "#3f3870"].includes(o.style));
  assert.ok(stone.length >= 17 * 8, `pedra do salão tile a tile (${stone.length})`);
  assert.equal(JSON.stringify(d.grid), gridBefore, "desenho não muda mapa/colisão");
  log.push("piso material único OK (sem eixo/camada translúcida; grade intacta)");
}

/* 2. Minimapa: grade pura, sem revelar desconhecido */
{
  const d = fresh3(); // descoberto só ao redor do início (10,12)
  const player = { x: d.start.x, y: d.start.y };
  const mm = buildMinimap(d, player);
  assert.deepEqual([mm.W, mm.H, mm.cells.length, mm.cells[0].length], [21, 15, 15, 21]);
  assert.equal(mm.cells[player.y][player.x].kind, "player");
  // chefe e baús longe: desconhecidos, kind não vaza
  assert.deepEqual([mm.cells[3][10].visibility, mm.cells[3][10].kind], ["unknown", "unknown"], "chefe oculto");
  assert.equal(mm.cells[4][3].kind, "unknown", "baú lateral oculto");
  assert.equal(mm.cells[1][7].kind, "unknown", "baú do trono oculto");
  for (const row of mm.cells) for (const c of row)
    if (c.visibility === "unknown") assert.equal(c.kind, "unknown", `sem vazamento ${c.x},${c.y}`);
  // tudo descoberto: kinds completos
  discoverAll(d);
  const mm2 = buildMinimap(d, player);
  assert.equal(mm2.cells[3][10].kind, "boss", "chefe descoberto aparece");
  assert.equal(mm2.cells[4][3].kind, "chest");
  assert.equal(mm2.cells[1][13].kind, "chest", "baú selado descoberto aparece como baú");
  assert.equal(mm2.cells[8][10].kind, "door", "passagem do arco = porta");
  assert.equal(mm2.cells[d.start.y][d.start.x].kind, "player", "jogador sobre a escada");
  assert.equal(mm2.cells[0][0].kind, "wall");
  assert.equal(mm2.cells[1][10].kind, "wall", "trono sólido = parede no minimapa");
  assert.ok(["visible", "discovered"].includes(mm2.cells[3][10].visibility));
  // chefe derrotado some do minimapa
  assert.notEqual(buildMinimap(d, player, { bossStatus: "defeated" }).cells[3][10].kind, "boss");
  assert.notEqual(buildMinimap(d, player, { bossState: "FINAL_DEFEATED" }).cells[3][10].kind, "boss");
  // baú aberto muda de kind; escada de descida nos andares 1/2
  d.chests.find(c => c.id === "chest-3-lateral-1").opened = true;
  assert.equal(buildMinimap(d, player).cells[4][3].kind, "chest-opened");
  const d1 = discoverAll(generateDesignedFloor({ seed: 1, floor: 1 }));
  const mm1 = buildMinimap(d1, { x: 2, y: 12 });
  assert.equal(mm1.cells[d1.exit.y][d1.exit.x].kind, "stairs-down");
  assert.equal(mm1.cells[d1.start.y][d1.start.x].kind, "stairs-up");
  // desenho compacto + canvas opcional no drawDungeon (sem quebrar o resto)
  const mini = recorder(210, 150);
  const drawn = drawMinimap(mini.ctx, d, player, {});
  assert.equal(drawn.cells.length, 15);
  assert.ok(mini.ops.filter(o => o.op === "fillRect").length >= 21 * 15, "minimapa desenha a grade");
  resetDungeonCamera();
  const main = recorder(900, 726), mini2 = recorder(210, 150);
  drawDungeon(main.ctx, d, { x: 10, y: 12, px: 10, py: 12 }, MONSTER, [], 0, "frente",
    { minimapCtx: mini2.ctx, bossStatus: "pending" });
  assert.ok(mini2.ops.length > 0, "opts.minimapCtx desenha");
  log.push("minimapa OK (unknown não vaza; chefe/baú só descobertos; desenho opcional)");
}

/* 3. Salão: geometria preservada + trono/braseros/baús/selo */
{
  const d = fresh3();
  const boss = d.rooms.find(r => r.type === "boss");
  assert.deepEqual([boss.width, boss.height, boss.cx, boss.cy], [17, 8, 10, 3], "salão 17x8, chefe no altar");
  assert.equal(Object.values(d.regions).filter(t => t === "boss_room").length, 137, "137 tiles boss_room");
  assert.equal(d.dungeonId, "masmorra_inicial");
  assert.equal(DUNGEON_CONFIG.floors, 3, "sem 4º andar");
  assert.equal(d.structures.filter(s => s.type === "column").length, 8, "colunas preservadas");
  assert.deepEqual(d.bossHall.draughen, { x: 10, y: 3, facing: "sul" }, "Draughen em pé frente ao trono");
  assert.deepEqual([d.bossHall.throne.x, d.bossHall.throne.y, d.bossHall.throne.width], [9, 1, 3]);
  for (const t of [{ x: 9, y: 1 }, { x: 10, y: 1 }, { x: 11, y: 1 }, { x: 8, y: 6 }, { x: 12, y: 6 }])
    assert.equal(isWalkable(d, t.x, t.y), false, `sólido ${t.x},${t.y} (trono/brasero)`);
  assert.equal(isWalkable(d, 10, 3), true, "tile do chefe andável (inicia batalha)");
  assert.equal(isWalkable(d, 10, 6), true, "aproximação pelo eixo livre");
  assert.equal(isWalkable(d, 10, 8), true, "passagem do arco livre");

  const side = d.chests.filter(c => c.zone === "side");
  const sealed = d.chests.filter(c => c.zone === "behind-throne");
  assert.equal(side.length, BOSS_HALL_CHESTS.side, "mínimo declarado: 2 laterais");
  assert.equal(sealed.length, BOSS_HALL_CHESTS.behindThrone, "mínimo declarado: 2 atrás do trono");
  const reach = reachable(d, d.start.x, d.start.y);
  for (const c of side) {
    assert.ok(reach.has(`${c.x},${c.y}`), `baú lateral acessível antes do chefe ${c.id}`);
    assert.equal(chestLocked(d, c), false);
  }
  for (const c of sealed) {
    assert.equal(chestLocked(d, c), true, `selado ${c.id}`);
    assert.equal(isWalkable(d, c.x, c.y), false, "tile do baú selado bloqueado");
    assert.ok(!reach.has(`${c.x},${c.y}`), "inalcançável antes de FINAL_DEFEATED");
    assert.ok(visualSolidTiles(d).has(`${c.x},${c.y}`), "selo desenhado sólido = colisão");
  }
  // nenhum estado anterior à vitória final abre o selo
  for (const st of ["pending", "fighting", "NORMAL_ACTIVE", "NORMAL_DEFEATED",
      "TRANSFORMATION", "RAGE_ACTIVE", null, undefined])
    assert.equal(syncThroneGate(d, st), false, `selo fechado em ${st}`);
  assert.ok(!reachable(d, d.start.x, d.start.y).has("7,1"));
  // FINAL_DEFEATED abre, idempotente, sem voltar a fechar
  assert.equal(syncThroneGate(d, "FINAL_DEFEATED"), true);
  assert.equal(syncThroneGate(d, "FINAL_DEFEATED"), true, "idempotente");
  assert.equal(syncThroneGate(d, "pending"), true, "não refecha");
  const reach2 = reachable(d, d.start.x, d.start.y);
  for (const c of sealed) {
    assert.equal(chestLocked(d, c), false);
    assert.ok(reach2.has(`${c.x},${c.y}`), `liberado ${c.id}`);
  }
  assert.equal(isWalkable(d, 10, 1), false, "trono continua sólido depois");
  // abrir persiste no mapa (save) e não duplica: opened sobrevive roundtrip
  sealed[0].opened = true;
  const back = JSON.parse(JSON.stringify(d));
  assert.equal(back.chests.find(c => c.id === sealed[0].id).opened, true);
  assert.equal(back.throneGateUnlocked, true, "desbloqueio persiste no save do mapa");
  assert.equal(syncThroneGate(back, "defeated"), true);
  log.push("salão OK (2 laterais antes do chefe; 2 selados até FINAL_DEFEATED; idempotente)");
}

/* 4. Save antigo do 3º andar ganha o conteúdo sem duplicar/resetar */
{
  const d = fresh3();
  d.structures = d.structures.filter(s => !["throne", "throne-gate", "brazier"].includes(s.type));
  d.objects = (d.objects || []).filter(o => !["throne", "throne-seal", "brazier"].includes(o.type));
  d.chests = [];
  delete d.bossHall.throne; delete d.throneGateUnlocked;
  resetDungeonCamera();
  const { ctx } = recorder(900, 726);
  drawDungeon(ctx, d, { x: 10, y: 12, px: 10, py: 12 }, MONSTER, [], 0, "frente", { bossStatus: "pending" });
  assert.equal(d.chests.length, 4, "save antigo ganha os 4 baús");
  assert.ok(structureBlocks(d, 10, 1), "trono sólido no save antigo");
  d.chests.find(c => c.id === "chest-3-lateral-1").opened = true;
  ensureThroneHall(d); ensureThroneHall(d);
  assert.equal(d.chests.length, 4, "sem duplicar baús");
  assert.equal(d.chests.find(c => c.id === "chest-3-lateral-1").opened, true, "sem resetar aberto");
  // chefe já derrotado no save antigo: selo abre na renderização
  resetDungeonCamera();
  drawDungeon(ctx, d, { x: 10, y: 12, px: 10, py: 12 }, MONSTER, [], 0, "frente", { bossStatus: "defeated" });
  assert.equal(d.throneGateUnlocked, true);
  log.push("save antigo OK (conteúdo garantido, sem duplicar, selo abre se derrotado)");
}

console.log(log.join("\n"));
console.log("MINIMAPA-TEMPLO-V49-1 OK — piso único, minimapa, trono/selo/baús");
