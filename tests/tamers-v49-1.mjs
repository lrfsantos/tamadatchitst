// V49.1 fases 1, 2, 4, 5: cache por gênero, token de ação, escala,
// troca de companheiro (lógica existente preservada).
import assert from "node:assert";
import { createFrameAnimator } from "../js/animacao.js";
import { TAMER_SCALE, tamerTargetHeight } from "../js/tamer.js";
import { swapRosterMonster } from "../js/rules.js";

// --- Fase 1: mesmo nome de frame, fontes diferentes, sem colisão ---
{
  let genero = "masculino";
  const defs = { "idle-frente": { frames: ["01-idle_frente_01"], fps: 3, loop: true } };
  const anim = createFrameAnimator({
    defs, cacheNamespace: () => genero,
    loadImage: key => ({ complete: true, naturalWidth: 10, naturalHeight: 10, src: `${genero}:${key}` }),
  });
  anim.play("idle-frente", { now: 0 });
  assert.equal(anim.currentFrame(0).image.src, "masculino:01-idle_frente_01");
  genero = "feminina";
  anim.play("idle-frente", { now: 100, force: true });
  assert.equal(anim.currentFrame(100).image.src, "feminina:01-idle_frente_01",
    "troca de gênero não pode reusar sprite do gênero anterior");
  genero = "masculino";
  anim.play("idle-frente", { now: 200, force: true });
  assert.equal(anim.currentFrame(200).image.src, "masculino:01-idle_frente_01");
}

// --- Fase 2: ação única por token ---
{
  const defs = {
    comandar: { frames: ["a", "b"], fps: 10, loop: false, priority: 5 },
    "idle-direita": { frames: ["i"], fps: 3, loop: true },
  };
  const anim = createFrameAnimator({
    defs, loadImage: () => ({ complete: true, naturalWidth: 10, naturalHeight: 10 }),
  });
  assert.equal(anim.play("comandar", { now: 0, token: "cmd-101" }), true);
  assert.equal(anim.play("comandar", { now: 50, token: "cmd-101" }), false, "sem reinício em execução");
  anim.update(500); // termina (200ms)
  assert.equal(anim.play("comandar", { now: 600, token: "cmd-101" }), false,
    "estado externo ativo não reinicia ação concluída");
  assert.equal(anim.play("comandar", { now: 700, token: "cmd-102" }), true,
    "nova ação do mesmo tipo executa");
  anim.update(1200);
  assert.equal(anim.play("idle-direita", { now: 1300 }), true, "retorno ao idle");
  assert.equal(anim.play("comandar", { now: 1400, token: "cmd-101" }), false,
    "token antigo continua concluído mesmo após idle");
}

// --- Fase 4: metas de escala da spec ---
assert.ok(TAMER_SCALE.lar >= 0.50 && TAMER_SCALE.lar <= 0.60);
assert.ok(TAMER_SCALE.masmorra >= 0.55 && TAMER_SCALE.masmorra <= 0.65);
assert.ok(TAMER_SCALE.batalha >= 0.45 && TAMER_SCALE.batalha <= 0.55);
assert.equal(tamerTargetHeight("lar", 200), 200 * TAMER_SCALE.lar);

// --- Fase 5: troca preserva dados, sem duplicar/perder ---
{
  const core = (name, level) => ({ lineId: "vazino", name, stage: 1, level, xp: 5,
    hp: 30, maxHp: 40, atk: 8, def: 9, spd: 7, hunger: 50, happy: 50,
    energy: 50, bond: 30, clean: 90, poops: 0, sleep: null });
  const S = { ...core("Ativo", 9), coins: 100, roster: [core("Guardado", 5)] };
  const r = swapRosterMonster(S, 0);
  assert.equal(r.ok, true); assert.equal(S.name, "Guardado"); assert.equal(S.level, 5);
  assert.equal(S.roster[0].name, "Ativo"); assert.equal(S.roster.length, 1);
  assert.equal(S.coins, 100, "dados fora do núcleo preservados");
  const r2 = swapRosterMonster(S, 0);
  assert.equal(r2.ok, true); assert.equal(S.name, "Ativo");
  assert.equal(swapRosterMonster(S, 7).ok, false, "índice inválido não troca");
}
console.log("tamers-v49-1: ok");
