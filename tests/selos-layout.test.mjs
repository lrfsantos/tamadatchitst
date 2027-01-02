import assert from "node:assert/strict";
import { buildSealFloor, validateSealFloor, SEAL_LAYOUT_ID, SEAL_DOORS, SEAL_SECTORS, SEAL_CIRCUITS } from "../js/selos-layout.js";

const map = buildSealFloor({ seed: 12345 });
const report = validateSealFloor(map);
assert.equal(map.layoutId, SEAL_LAYOUT_ID);
assert.equal(map.W, 112); assert.equal(map.H, 88);
assert.equal(map.grid.length, 88); assert(map.grid.every(row => row.length === 112));
assert.equal(SEAL_SECTORS.length, 8);
assert.equal(SEAL_DOORS.length, 10);
assert.equal(report.doorCells, 60);
assert.equal(report.ok, true, report.errors.join("\n"));
assert.equal(SEAL_CIRCUITS.length, 4);
assert.deepEqual(map.start, { x: 70, y: 86 });
assert.deepEqual(map.exit, { x: 42, y: 45 });
assert.equal(map.chests.length, 10);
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
console.log("Domínio dos Selos — regressões dos circuitos: OK");
