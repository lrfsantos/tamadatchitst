import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SELOS_SPRITES } from "../js/sprites-selos.js?v=491";
import { generateFiniteFloor, NEW_DUNGEON_ID } from "../js/expedition.js?v=491";
import { serializeDungeonRun, restoreDungeonRun, stepSealEncounterDistance, SEAL_ENCOUNTER_WARMUP_STEPS, SEAL_ENCOUNTER_CHANCE } from "../js/rules.js?v=491";
import { buildSealFloor, validateSealFloor, SEAL_LAYOUT_ID, SEAL_DOORS, SEAL_SECTORS, SEAL_CIRCUITS, rotateSealMirror, evaluateSealCircuit, activateSealCircuit, claimSealSymbolReward, SEAL_SYMBOL_REWARDS, canUseSealExit } from "../js/selos-layout.js";

for (const assetPath of Object.values(SELOS_SPRITES)) {
  const localUrl = new URL(assetPath.replace(/^\.\//, "../"), import.meta.url);
  assert.equal(existsSync(fileURLToPath(localUrl)), true, "asset ausente: " + assetPath);
}
const map = buildSealFloor({ seed: 12345 });
const report = validateSealFloor(map);
assert.equal(map.layoutId, SEAL_LAYOUT_ID);
assert.equal(map.W, 112); assert.equal(map.H, 88);
assert.equal(map.grid.length, 88); assert(map.grid.every(row => row.length === 112));
assert.equal(SEAL_SECTORS.length, 8);
assert.equal(SEAL_DOORS.length, 10);
assert.equal(report.doorCells, 60);
assert.equal(report.ok, true, report.errors.join("\n"));
// As divisórias são paredes contínuas com vãos reais de três tiles;
// evita regressão para o antigo layout quase totalmente aberto.
assert.equal(map.grid[3][9], 1, "parede vertical do setor não foi construída");
assert.equal(map.grid[7][9], 0, "vão vertical de três tiles não foi aberto");
assert.equal(map.grid[14][2], 1, "parede horizontal do setor não foi construída");
assert.equal(map.grid[14][5], 0, "vão horizontal de três tiles não foi aberto");
const solidCells = new Set(map.structures.flatMap(s => s.collision.map(p => p.x + "," + p.y)));
const expectedReachable = map.grid.flatMap((row,y) => row.map((cell,x) =>
  cell === 0 && !solidCells.has(x + "," + y) ? 1 : 0)).reduce((a,b) => a+b, 0);
assert.equal(report.reachable, expectedReachable,
  "há piso transitável isolado em alguma câmara do mapa");
// A auditoria deve detectar mecanismos sem posição ortogonal alcançável,
// incluindo fontes e receptores (não apenas espelhos).
const blockedSourceMap = JSON.parse(JSON.stringify(map));
const source = blockedSourceMap.circuits[0].source;
const sourceStructure = blockedSourceMap.structures.find(s =>
  s.type === "seal-source" && s.circuitId === blockedSourceMap.circuits[0].id);
sourceStructure.collision.push(
  { x: source.x + 1, y: source.y }, { x: source.x - 1, y: source.y },
  { x: source.x, y: source.y + 1 }, { x: source.x, y: source.y - 1 });
const blockedSourceReport = validateSealFloor(blockedSourceMap);
assert.equal(blockedSourceReport.ok, false);
assert.ok(blockedSourceReport.errors.some(e => e.includes("mecanismo sem aproximação acessível") &&
  e.includes("seal-source")), blockedSourceReport.errors.join("\n"));
const missingReceiverMap = JSON.parse(JSON.stringify(map));
missingReceiverMap.structures = missingReceiverMap.structures.filter(s =>
  !(s.type === "seal-receiver" && s.circuitId === missingReceiverMap.circuits[0].id));
const missingReceiverReport = validateSealFloor(missingReceiverMap);
assert.equal(missingReceiverReport.ok, false);
assert.ok(missingReceiverReport.errors.some(e => e.includes("mecanismo sem estrutura de colisão") &&
  e.includes("seal-receiver")), missingReceiverReport.errors.join("\n"));
assert.equal(SEAL_CIRCUITS.length, 4);
assert.deepEqual(map.start, { x: 70, y: 86 });
assert.deepEqual(map.exit, { x: 42, y: 45 });
assert.equal(map.chests.length, 10);
assert.equal(map.structures.filter(s => s.type === "seal-source").length, 4);
assert.equal(map.structures.filter(s => s.type === "seal-mirror").length, 10);
assert.equal(map.structures.filter(s => s.type === "seal-receiver").length, 4);
for (const circuit of map.circuits) for (const mirror of circuit.mirrors) {
  const mechanism = map.structures.find(s => s.type === "seal-mirror" &&
    s.circuitId === circuit.id && s.x === mirror.x && s.y === mirror.y);
  assert.ok(mechanism, circuit.id + " espelho sem estrutura");
  assert.deepEqual(mechanism.collision, [{ x: mirror.x, y: mirror.y }]);
}

assert.equal(map.symbols.arquivo, false);
assert.equal(map.symbols.reliquia, false);
assert.equal(map.symbols.guardiao, false);
assert.equal(map.symbols.vigia, false);
// Todas as portas e objetivos continuam dentro da área de piso.
for (const d of map.doors) for (let y=d.y; y<d.y+d.height; y++) for (let x=d.x; x<d.x+d.width; x++) assert.equal(map.grid[y][x], 0);
console.log("Domínio dos Selos — Etapa 1: OK", report);

// Regressões geométricas: orientação deve ser exatamente um caractere.
const backslash = String.fromCharCode(92);
for (const circuit of SEAL_CIRCUITS) {
  assert.ok(circuit.mirrors.length > 0, circuit.id + " sem espelhos");
  for (const mirror of circuit.mirrors)
    assert.ok(mirror.orientation === "/" || mirror.orientation === backslash,
      circuit.id + " tem orientação inválida: " + JSON.stringify(mirror.orientation));
  for (const [x,y] of circuit.ray)
    assert.equal(map.grid[y][x], 0, circuit.id + " feixe sobre parede em " + x + "," + y);
}
// Nenhum obstáculo pode ocupar uma célula do feixe.
const rayCells = new Set(SEAL_CIRCUITS.flatMap(c => c.ray.map(([x,y]) => x + "," + y)));
for (const obstacle of map.obstacles)
  assert.ok(!rayCells.has(obstacle.x + "," + obstacle.y), "obstáculo bloqueia feixe");
// Todas as posições dos setores têm classificação explícita de encontro.
for (const sector of SEAL_SECTORS) {
  const x = sector.x + 1, y = sector.y + 1;
  assert.equal(map.regions[x + "," + y], sector.encounter, "região ausente: " + sector.id);
}
// Os quatro circuitos começam desalinhados. Cada espelho gira 90°
// por interação; só a orientação correta alcança o receptor.
for (const circuit of map.circuits) {
  assert.equal(!!evaluateSealCircuit(map, circuit.id).hitReceiver, false,
    circuit.id + " começou resolvido");
  for (let i = 0; i < circuit.mirrors.length; i++) {
    const rotated = rotateSealMirror(map, circuit.id, i);
    assert.equal(rotated.ok, true);
  }
  const solved = evaluateSealCircuit(map, circuit.id);
  assert.equal(solved.hitReceiver, true, circuit.id + " não alcançou o receptor: " + solved.reason);
  const first = activateSealCircuit(map, circuit.id);
  assert.equal(first.ok, true);
  assert.equal(first.activated, true);
  const duplicate = activateSealCircuit(map, circuit.id);
  assert.equal(duplicate.ok, true);
  assert.equal(duplicate.activated, false, "ativação duplicada concederia nova recompensa");
  const reward = claimSealSymbolReward(map, circuit.symbol);
  assert.equal(reward.ok, true);
  assert.equal(reward.claimed, true);
  assert.deepEqual(reward.reward, SEAL_SYMBOL_REWARDS[circuit.symbol]);
  const rewardDuplicate = claimSealSymbolReward(map, circuit.symbol);
  assert.equal(rewardDuplicate.ok, true);
  assert.equal(rewardDuplicate.claimed, false, "recompensa individual foi duplicada");

}
assert.equal(canUseSealExit(map), true, "saída não liberou após os quatro símbolos");
const savedRun = serializeDungeonRun(map, { x: 70, y: 86, px: 70, py: 86 });
const restoredRun = restoreDungeonRun(savedRun);
assert.ok(restoredRun, "expedição não foi restaurada");
assert.deepEqual(restoredRun.dungeon.symbols, map.symbols);
assert.deepEqual(restoredRun.dungeon.symbolRewardClaims, map.symbolRewardClaims,
  "claims de recompensa não sobreviveram ao save");
assert.deepEqual(restoredRun.dungeon.circuits, map.circuits,
  "orientações dos espelhos não sobreviveram ao save");
assert.equal(canUseSealExit(restoredRun.dungeon), true,
  "símbolos persistidos não mantiveram a saída liberada");

const freshRun = buildSealFloor({ seed: 12345 });
assert.equal(canUseSealExit(freshRun), false, "nova expedição herdou símbolos antigos");
for (const circuit of freshRun.circuits) {
  for (const mirror of circuit.mirrors) mirror.orientation = mirror.solutionOrientation;
  const expected = circuit.receiver.direction;
  circuit.receiver.direction = ({ N: "S", S: "N", E: "W", W: "E" })[expected];
  const wrongEntry = evaluateSealCircuit(freshRun, circuit.id);
  assert.equal(wrongEntry.hitReceiver, undefined);
  assert.equal(wrongEntry.reason, "wrong-receiver-direction",
    circuit.id + " aceitou entrada pela direção errada");
}

console.log("Domínio dos Selos — rotação, feixes, ativação idempotente e saída: OK");
// Encontros por distância: 60 passos de aquecimento e 0,4% por
// passo elegível depois disso; proteção/salas seguras/transições não contam.
const encounterState = { pressure: 0, protection: 0, pending: null, lastResolvedId: null };
const distanceState = { stepsSinceEncounter: 0 };
for (let i = 0; i < SEAL_ENCOUNTER_WARMUP_STEPS; i++) {
  const r = stepSealEncounterDistance(encounterState, distanceState, { region: "normal" }, () => 0);
  assert.equal(r.rolled, false);
}
assert.equal(distanceState.stepsSinceEncounter, 60);
const firstRoll = stepSealEncounterDistance(encounterState, distanceState, { region: "normal" }, () => 0.0039);
assert.equal(firstRoll.rolled, true);
assert.equal(firstRoll.encounter, true);
assert.equal(firstRoll.chance, SEAL_ENCOUNTER_CHANCE);
assert.equal(distanceState.stepsSinceEncounter, 0, "encontro não zerou a distância");

distanceState.stepsSinceEncounter = 17;
encounterState.protection = 4;
for (let i = 0; i < 4; i++) {
  const r = stepSealEncounterDistance(encounterState, distanceState, { region: "normal" }, () => 0);
  assert.equal(r.reason, "protection");
}
assert.equal(encounterState.protection, 0);
assert.equal(distanceState.stepsSinceEncounter, 17, "proteção alterou a distância acumulada");
stepSealEncounterDistance(encounterState, distanceState, { region: "safe" }, () => 0);
assert.equal(distanceState.stepsSinceEncounter, 17, "zona segura contou passo");
stepSealEncounterDistance(encounterState, distanceState, { region: "normal", transition: true }, () => 0);
assert.equal(distanceState.stepsSinceEncounter, 17, "transição contou passo");
const special = stepSealEncounterDistance(encounterState, distanceState, { region: "normal", special: true }, () => 0);
assert.equal(special.rolled, false);
assert.equal(distanceState.stepsSinceEncounter, 18, "evento especial não contou deslocamento");
distanceState.stepsSinceEncounter = 60;
const bossProtected = stepSealEncounterDistance(encounterState, distanceState, { region: "boss_room" }, () => 0);
assert.equal(bossProtected.reason, "boss_room");
assert.equal(distanceState.stepsSinceEncounter, 60);
console.log("Domínio dos Selos — regressões dos circuitos: OK");

// Integração: o gerador oficial da expedição deve entregar esta planta no andar 2.
const integrated = generateFiniteFloor({ seed: 9876, dungeonId: NEW_DUNGEON_ID, floor: 2 });
assert.equal(integrated.layoutId, SEAL_LAYOUT_ID);
assert.equal(integrated.floor, 2);
assert.equal(integrated.W, 112); assert.equal(integrated.H, 88);
assert.ok(integrated.discovered.length > 0, "visibilidade inicial não foi descoberta");
assert.deepEqual(integrated.start, { x: 70, y: 86 });
assert.equal(validateSealFloor(integrated).ok, true);
// Os andares vizinhos continuam no gerador anterior e não são substituídos.
const floor1 = generateFiniteFloor({ seed: 9876, dungeonId: NEW_DUNGEON_ID, floor: 1 });
const floor3 = generateFiniteFloor({ seed: 9876, dungeonId: NEW_DUNGEON_ID, floor: 3 });
assert.equal(floor1.W, 21); assert.equal(floor1.H, 15);
assert.equal(floor3.W, 21); assert.equal(floor3.H, 15);
console.log("Integração do andar 2 ao gerador oficial: OK");

// Render real do andar 2 (regressão: key indefinida quebrava o frame;
// feixe era coberto pelo piso). Contexto gravador mínimo.
{
  globalThis.Image = class { constructor(){ this.complete=false; this.naturalWidth=0; } };
  const { drawDungeon, drawMinimap } = await import("../js/dungeon.js");
  const grad = { addColorStop() {} };
  const ctx = new Proxy({ canvas: { width: 420, height: 640 },
    measureText: () => ({ width: 10 }), createLinearGradient: () => grad,
    createRadialGradient: () => grad, createPattern: () => null },
    { get: (o, k) => k in o ? o[k] : () => {}, set: () => true });
  const player = { x: 70, y: 86, px: 70, py: 86 };
  drawDungeon(ctx, integrated, player, { kind: "imp", colors: {}, stage: 0 }, [], 0);
  const mmCtx = new Proxy({ canvas: { width: 210, height: 150 } },
    { get: (o, k) => k in o ? o[k] : () => {}, set: () => true });
  drawMinimap(mmCtx, integrated, player);
  console.log("Render andar 2 + minimapa: OK");
}
