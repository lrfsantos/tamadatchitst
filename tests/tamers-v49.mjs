// V49: Tamers jogáveis — escolha persistida, 116 quadros por gênero,
// módulos preguiçosos fora do precache, compensação de balanço.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeTamerChoice, tamerDefs, TAMER_FRAME_COUNT,
  tamerDirFromFacing, turnAnim, tamerBobPx } from "../js/tamer.js";
import { SPRITES as MASC_A } from "../js/sprites-tamer-masculino-a.js";
import { SPRITES as MASC_B } from "../js/sprites-tamer-masculino-b.js";
import { SPRITES as FEM_A } from "../js/sprites-tamer-feminina-a.js";
import { SPRITES as FEM_B } from "../js/sprites-tamer-feminina-b.js";

// Save antigo / valor inválido cai no default masculino.
assert.equal(normalizeTamerChoice(undefined), "masculino");
assert.equal(normalizeTamerChoice("feminina"), "feminina");
assert.equal(normalizeTamerChoice("masculino"), "masculino");
assert.equal(normalizeTamerChoice("outro"), "masculino");

// 116 quadros por gênero, todos referenciados e presentes nos módulos.
assert.equal(TAMER_FRAME_COUNT, 116);
const defs = tamerDefs();
const needed = new Set(Object.values(defs).flatMap(d => d.frames));
assert.equal(needed.size, 116);
for (const [nome, sprites] of [["masculino", { ...MASC_A, ...MASC_B }],
                               ["feminina", { ...FEM_A, ...FEM_B }]]) {
  assert.equal(Object.keys(sprites).length, 116, nome);
  for (const key of needed) {
    assert.ok(sprites[key]?.startsWith("data:image/webp;base64,"), `${nome}:${key}`);
    assert.ok(sprites[key].length > 1000, `${nome}:${key} não vazio`);
  }
}
// Idle/andar/correr nas 4 direções + interação/emoções/magia/viradas.
for (const d of ["frente", "costas", "esquerda", "direita"]) {
  assert.equal(defs[`idle-${d}`].frames.length, 4);
  assert.equal(defs[`andar-${d}`].frames.length, 6);
  assert.equal(defs[`correr-${d}`].frames.length, 6);
}
for (const a of ["pegar-item", "abrir-bau", "examinar", "dano", "vitoria",
                 "derrota", "invocar", "comandar", "reacao-magica"])
  assert.equal(defs[a].frames.length, 4, a);
assert.equal(turnAnim("direita", "esquerda"), "virada-direita-esquerda");
assert.equal(turnAnim("frente", "direita"), null); // sem folha: sem inventar
assert.equal(tamerDirFromFacing("frente34-esq"), "esquerda");
assert.equal(tamerDirFromFacing("costas"), "costas");

// Balanço compensatório: existe no idle e no andar frente/costas,
// não nas laterais (passo real) nem no correr.
assert.ok(tamerBobPx("idle", "frente", 0.7) > 0);
assert.ok(tamerBobPx("andar", "costas", 0.14) > 0);
assert.equal(tamerBobPx("andar", "direita", 0.14), 0);
assert.equal(tamerBobPx("correr", "frente", 0.14), 0);
assert.ok(tamerBobPx("andar", "frente", 0.14, 400) <= 2.81);

// Persistência e UI ligadas; sprites fora do precache inicial.
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
assert.ok(app.includes('transact("choose-tamer"'));
assert.ok(app.includes("s.tamer = normalizeTamerChoice(s.tamer)"));
assert.ok(html.includes('id="tamer-masculino"') && html.includes('id="tamer-feminina"'));
assert.ok(sw.includes("umbra-pals-test-v49"));
assert.ok(!sw.includes("sprites-tamer"), "sprites do Tamer fora do precache");
assert.ok(app.includes("?v=49") && !app.includes("?v=48"));

console.log("tamers-v49: OK (116+116 quadros, escolha, balanço, precache)");
