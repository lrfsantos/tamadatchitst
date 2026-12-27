// Testes rápidos da lógica pura (rodar: node tests/smoke.mjs)
import assert from "node:assert";
import { LINES, ENEMIES, ITEMS } from "../js/data.js";
import { generateDungeon, isWalkable } from "../js/dungeon.js";

assert.equal(LINES.length, 3, "3 linhas iniciais");
for (const l of LINES) assert.equal(l.stages.length, 3, `${l.id} tem 3 estágios`);
assert.ok(ENEMIES.length >= 5, "inimigos variados");
assert.ok(Object.keys(ITEMS).length >= 5, "itens da lojinha");

// 200 masmorras: conectividade total, portal e entidades em chão válido
for (let i = 0; i < 200; i++) {
  const d = generateDungeon(1 + (i % 8));
  assert.ok(isWalkable(d, d.start.x, d.start.y), "início em chão");
  assert.ok(isWalkable(d, d.exit.x, d.exit.y), "portal em chão");
  assert.ok(d.enemies.length >= 4, "inimigos presentes");
  assert.equal(d.chests.length, 3, "3 baús");
  for (const e of d.enemies) assert.ok(isWalkable(d, e.x, e.y), "inimigo em chão");
  // BFS: todo chão alcançável a partir do início
  const seen = new Set([`${d.start.x},${d.start.y}`]);
  const queue = [d.start];
  while (queue.length) {
    const { x, y } = queue.pop();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (isWalkable(d, nx, ny) && !seen.has(k)) { seen.add(k); queue.push({ x: nx, y: ny }); }
    }
  }
  let floorTiles = 0;
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) if (d.grid[y][x] === 0) floorTiles++;
  assert.equal(seen.size, floorTiles, `masmorra ${i} totalmente conectada`);
  assert.ok(seen.has(`${d.exit.x},${d.exit.y}`), "portal alcançável");
}
console.log("smoke OK — dados e 200 masmorras conectadas");
