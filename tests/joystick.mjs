// Joystick virtual: deadzone, histerese, 8 direções, velocidade
// sustentada 20s simulados sem aceleração acumulada.
import assert from "node:assert/strict";
import { joystickInput, StepAccumulator, resolveDiagonalStep, WALK_TILES_PER_SEC, RUN_MULTIPLIER } from "../js/joystick.js";
import { JOYSTICK_SPRITES } from "../js/sprites-joystick.js";
import { readFileSync } from "node:fs";

assert.deepEqual(Object.keys(JOYSTICK_SPRITES).sort(),
  ["base-normal", "base-pressed", "knob-normal", "knob-pressed"]);
for (const v of Object.values(JOYSTICK_SPRITES))
  assert.ok(v.startsWith("data:image/webp;base64,") && v.length > 1000);

// deadzone / limiares / histerese (raio 100)
assert.equal(joystickInput("caminhada", 15, 0, 100).mode, "neutro");
assert.equal(joystickInput("caminhada", 16, 0, 100).mode, "caminhada");
assert.equal(joystickInput("caminhada", 69, 0, 100).mode, "caminhada");
assert.equal(joystickInput("caminhada", 70, 0, 100).mode, "corrida");
assert.equal(joystickInput("corrida", 61, 0, 100).mode, "corrida");
assert.equal(joystickInput("corrida", 60, 0, 100).mode, "caminhada");
assert.equal(joystickInput("corrida", 10, 0, 100).mode, "neutro");
// knob limitado ao raio, direção preservada
const far = joystickInput("caminhada", 300, 400, 100);
assert.ok(Math.abs(Math.hypot(far.knobX, far.knobY) - 100) < 1e-9);
assert.deepEqual([far.stepX, far.stepY], [1, 1]);

function simulate(input, seconds = 20) {
  const acc = new StepAccumulator(); let steps = 0, dist = 0;
  acc.update(0, input, () => {});
  for (let t = 16; t <= seconds * 1000; t += 16)
    acc.update(t, input, (dx, dy) => { steps++; dist += Math.hypot(dx, dy); });
  return { steps, tilesPerSec: dist / seconds };
}
const walk = simulate(joystickInput("caminhada", 50, 0, 100));
const run = simulate(joystickInput("corrida", 100, 0, 100));
const diag = simulate(joystickInput("corrida", 71, 71, 100));
console.log(`20s caminhada ${walk.tilesPerSec.toFixed(3)} tiles/s (base ${WALK_TILES_PER_SEC.toFixed(3)})`);
console.log(`20s corrida   ${run.tilesPerSec.toFixed(3)} tiles/s (esperado ${(WALK_TILES_PER_SEC * RUN_MULTIPLIER).toFixed(3)})`);
console.log(`20s diagonal  ${diag.tilesPerSec.toFixed(3)} tiles/s`);
assert.ok(Math.abs(walk.tilesPerSec - WALK_TILES_PER_SEC) < 0.06);
assert.ok(Math.abs(run.tilesPerSec - WALK_TILES_PER_SEC * 1.5) < 0.06);
assert.ok(Math.abs(diag.tilesPerSec - run.tilesPerSec) < 0.06);
// neutro não anda; soltar (speed 0) zera sem resíduo
assert.equal(simulate(joystickInput("caminhada", 5, 0, 100)).steps, 0);


// colisão diagonal: desliza pelo eixo livre, sem cortar canto
for (const [dx,dy] of [[1,-1],[1,1],[-1,1],[-1,-1]]) {
  const free = set => (ox,oy) => set.has(`${ox},${oy}`);
  assert.deepEqual(resolveDiagonalStep(dx,dy,dx,dy,free(new Set([`${dx},0`,`0,${dy}`,`${dx},${dy}`]))),[dx,dy],"diagonal livre");
  assert.deepEqual(resolveDiagonalStep(dx,dy,dx,dy,free(new Set([`${dx},0`]))),[dx,0],"horizontal livre");
  assert.deepEqual(resolveDiagonalStep(dx,dy,dx,dy,free(new Set([`0,${dy}`]))),[0,dy],"vertical livre");
  assert.deepEqual(resolveDiagonalStep(dx,dy,dx,dy,free(new Set())),[0,0],"ambos bloqueados");
  // ortogonais livres, destino bloqueado: desliza pelo dominante, não corta canto
  assert.deepEqual(resolveDiagonalStep(dx,dy,dx*2,dy,free(new Set([`${dx},0`,`0,${dy}`]))),[dx,0]);
  assert.deepEqual(resolveDiagonalStep(dx,dy,dx,dy*2,free(new Set([`${dx},0`,`0,${dy}`]))),[0,dy]);
}
assert.deepEqual(resolveDiagonalStep(1,0,1,0,()=>false),[1,0],"cardinal intacto");

// HTML/app: joystick substitui setas, teclado preservado, fonte única
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
assert.match(html, /id="dungeon-joystick"/);
assert.doesNotMatch(html, /data-dir=/);
assert.match(app, /ArrowUp/); assert.match(app, /joyPointer !== null\) return/);
assert.match(app, /pointercancel/); assert.match(app, /lostpointercapture/);
console.log("joystick OK");

// listeners únicos (companheiros/minimapa não duplicados)
assert.equal((app.match(/closest\?\.\("\[data-companion\]"\)/g)||[]).length,1);
assert.equal((app.match(/minimap-toggle/g)||[]).length,2); // addEventListener + aria
assert.match(app,/resolveDiagonalStep/);
