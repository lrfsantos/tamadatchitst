// Vigia do Santuário como chefe da Cripta do Lume (v42 pixel, teste).
// Rodar: node tests/vigia-chefe.mjs
import assert from "node:assert";
import { createFrameAnimator, frameIndexAt, animationDurationMs } from "../js/animacao.js";
import {
  VIGIA_DEFS, VIGIA_GROUP_COUNTS, VIGIA_BATTLE_ANIM, vigiaBattleAnim,
  createVigiaAnimator, ensureVigiaSprites, vigiaSpriteSource,
} from "../js/vigia.js";
import { guardianTemplate, claimCompletion, createExpedition, ensureFloor } from "../js/expedition.js";
import { serializeBattle, restoreBattle, applyItemUse, grantKeyItemOnce } from "../js/rules.js";
import { ITEMS } from "../js/data.js";
import { drawDungeon, resetDungeonCamera } from "../js/dungeon.js";
import { CHAR_BY_ENEMY } from "../js/art.js";

const fakeImg = (w = 100, h = 200) => ({ complete: true, naturalWidth: w, naturalHeight: h });

// 1-6,10: tocador — ordem, avanço, loop, única, transição, prioridade, sem reinício
{
  const defs = {
    idle: { frames: ["a", "b"], fps: 10, loop: true, priority: 0, refHeight: 200 },
    attack: { frames: ["c", "d", "e"], fps: 10, loop: false, priority: 5, refHeight: 200, next: "idle" },
    hurt: { frames: ["f"], fps: 10, loop: false, priority: 4, refHeight: 200 },
  };
  const an = createFrameAnimator({ defs, loadImage: () => fakeImg() });
  assert.equal(an.play("idle", { now: 0 }), true);
  assert.equal(an.currentFrame(0).key, "a");
  assert.equal(an.currentFrame(100).key, "b", "avanço temporal");
  assert.equal(an.currentFrame(200).key, "a", "loop volta ao início");
  assert.equal(an.play("idle", { now: 150 }), false, "play repetido não reinicia");
  assert.equal(an.currentFrame(250).key, "a", "relógio original: se reiniciasse seria b");
  assert.equal(an.play("attack", { now: 300 }), true);
  assert.equal(an.play("hurt", { now: 350 }), false, "prioridade menor não interrompe");
  assert.equal(an.currentFrame(350).name, "attack");
  let ends = 0;
  an.play("attack", { now: 1000, force: true, onEnd: () => ends++ });
  an.update(1000 + animationDurationMs(defs.attack));
  assert.equal(ends, 1, "onEnd uma vez");
  assert.equal(an.currentName, "idle", "transição next ao terminar");
  an.update(5000);
  assert.equal(ends, 1, "onEnd não repete");
  assert.equal(frameIndexAt(defs.attack, 99999), 2, "única segura último quadro");
  console.log("tocador OK");
}

// 8-9: âncora na base/escala por refHeight + imagem ausente/inválida
{
  const calls = [];
  const ctx = {
    save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {},
    translate() {}, scale() {},
    drawImage(im, x, y, w, h) { calls.push({ x, y, w, h }); },
  };
  const defs = {
    tall: { frames: ["t"], fps: 10, loop: true, refHeight: 200 },
    short: { frames: ["s"], fps: 10, loop: true, refHeight: 200 },
    missing: { frames: ["nope"], fps: 10, loop: true, refHeight: 200 },
  };
  const an = createFrameAnimator({
    defs, loadImage: k => k === "nope" ? null : fakeImg(50, k === "t" ? 200 : 100),
  });
  an.play("tall", { now: 0 });
  assert.equal(an.draw(ctx, 100, 300, 200, { now: 0, shadow: false }), true);
  assert.deepEqual(calls.at(-1), { x: 75, y: 100, w: 50, h: 200 }, "base ancorada");
  an.play("short", { now: 0, force: true });
  an.draw(ctx, 100, 300, 200, { now: 0, shadow: false });
  assert.deepEqual(calls.at(-1), { x: 75, y: 200, w: 50, h: 100 },
    "mesma escala, quadro baixo não estica nem salta");
  an.play("missing", { now: 0, force: true });
  assert.equal(an.draw(ctx, 100, 300, 200, { now: 0 }), false, "ausente = fallback, sem travar");
  const broken = createFrameAnimator({ defs, loadImage: () => { throw new Error("x"); } });
  broken.play("tall", { now: 0 });
  assert.equal(broken.draw(ctx, 0, 0, 100, { now: 0 }), false, "erro de carga tratado");
  console.log("âncora/falha OK");
}

// Registro: contagens exatas do pacote aprovado
{
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  assert.equal(sum(VIGIA_GROUP_COUNTS.normal), 50);
  assert.equal(sum(VIGIA_GROUP_COUNTS.rage), 76);
  assert.equal(VIGIA_GROUP_COUNTS.transformacao, 10);
  assert.equal(VIGIA_DEFS["transformacao"].frames.length, 10);
  assert.deepEqual(VIGIA_DEFS["transformacao"].frames.map(k => k.split("_").at(-1)),
    ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"], "ordem da transformação");
  assert.equal(vigiaBattleAnim("rage", "idle"), "rage:idle_breathing_three_quarter",
    "estado final da transformação = Rage idle");
  assert.equal(vigiaBattleAnim("rage", "derrota"), null, "Rage sem defeat: não inventar");
  assert.equal(VIGIA_DEFS["normal:attack"].flip, true, "ataque direcional espelha p/ encarar jogador");
  assert.equal(VIGIA_DEFS["rage:idle_breathing_front"].flip, false, "frontal não espelha (chifre quebrado)");
  assert.equal(VIGIA_DEFS["transformacao"].priority, 100);
  console.log("registro/orientação OK");
}

// Módulos de sprites: 157 registros, PNG válido, chaves completas
{
  assert.equal(await ensureVigiaSprites("normal"), true);
  assert.equal(await ensureVigiaSprites("rage"), true);
  assert.equal(await ensureVigiaSprites("transformacao"), true);
  const keys = [];
  for (const def of Object.values(VIGIA_DEFS)) keys.push(...def.frames);
  for (const f of ["forma1","forma2","forma3","pedra"]) assert.equal(await ensureVigiaSprites(f), true);
  assert.equal(new Set(keys).size, 286, "286 quadros únicos (136 Vigia + 150 linhagem)");
  for (const k of keys) {
    const src = vigiaSpriteSource(k);
    assert.ok(src?.startsWith("data:image/webp;base64,"), `fonte ${k}`);
    const buf = Buffer.from(src.split(",")[1], "base64");
    assert.equal(buf.subarray(0, 4).toString(), "RIFF", `WebP ${k}`);
    assert.equal(buf.subarray(8, 12).toString(), "WEBP", `WebP ${k}`);
  }
  for (const k of ["normal/poses/neutral_standing", "normal/turnaround/front",
                   "rage/poses/threatening_standing", "rage/turnaround/back",
                   "referencias/rage_pixel", "pedra/spectral_mystical_stone",
                   "linhagem/forma1/poses/neutral_standing", "linhagem/forma3/turnaround/back"])
    assert.ok(vigiaSpriteSource(k), `extra ${k}`);
  console.log("sprites pixel OK");
}

// Chefe: identidade, forma inicial, recompensa e gema única
{
  const t = guardianTemplate(() => 0.5, false);
  assert.equal(t.name, "Vigia do Santuário");
  assert.equal(t.enemyId, "guardiao_cripta", "id interno preservado p/ saves");
  assert.equal(t.guardian, true);
  assert.equal(t.form, "normal");

  const exp = createExpedition(123, 1000);
  const reward = claimCompletion(exp);
  assert.equal(reward.gem, undefined, "pedra não é recompensa garantida");
  assert.equal(claimCompletion(exp), null, "conclusão uma vez por expedição");

  const state = { inv: { gema_santuario: 1 }, hp: 10, maxHp: 10 };
  const reloaded = JSON.parse(JSON.stringify(state));
  assert.equal(reloaded.inv.gema_santuario, 1, "save antigo com gema persiste");
  assert.equal(ITEMS.gema_santuario.keyItem, true);
  assert.deepEqual(applyItemUse(reloaded, "gema_santuario"), { ok: false, reason: "permanent" });
  assert.equal(reloaded.inv.gema_santuario, 1, "item-chave não consome");
  console.log("pedra item OK");
}

// Forma persiste na batalha salva; save antigo sem forma = Normal
{
  const dungeon = { enemies: [] };
  const battle = {
    foe: { alive: true }, name: "Vigia do Santuário", kind: "vigia", colors: {},
    hp: 30, maxHp: 68, atk: 14, def: 6, spd: 12, xp: 56, coins: 50,
    enemyId: "guardiao_cripta", encounterId: "boss-1", guardian: true,
    form: "rage", phase: "player", returnPos: { x: 1, y: 1 },
  };
  const back = restoreBattle(JSON.parse(JSON.stringify(serializeBattle(battle, dungeon))), dungeon);
  assert.equal(back.form, "rage", "Rage retoma após reload");
  const old = serializeBattle({ ...battle, form: undefined }, dungeon);
  assert.equal(restoreBattle(old, dungeon).form, "normal", "save antigo = Normal");
  console.log("forma persistida OK");
}

// Exploração andar 3: Vigia desenhado, sem portal na sala do chefe
{
  const exp = createExpedition(42, 1000);
  const f = ensureFloor(exp, 3);
  const boss = f.dungeon.rooms.find(r => r.type === "boss");
  assert.ok(boss);
  const texts = [];
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get: (o, p) => p === "canvas" ? { width: 630, height: 490 }
      : p === "createRadialGradient" ? () => grad
      : p === "fillText" ? (txt) => texts.push(txt)
      : typeof p === "string" ? (() => {}) : undefined,
    set: () => true,
  });
  globalThis.Image = class { constructor() { this.complete = false; this.naturalWidth = 0; } };
  resetDungeonCamera();
  // jogador ao lado do chefe: sala visível
  const player = { x: boss.cx, y: boss.cy, px: boss.cx, py: boss.cy };
  drawDungeon(ctx, f.dungeon, player, { kind: "imp", colors: {}, stage: 0 }, [], 1, "frente",
    { bossStatus: "pending", bossForm: "normal" });
  assert.ok(texts.includes("Vigia do Santuário"), "rótulo do chefe");
  assert.ok(!texts.includes("portal"), "sem portal falso na sala do chefe");
  console.log("exploração chefe OK");
}

// Compatibilidade: personagens antigos intactos
{
  assert.equal(CHAR_BY_ENEMY.olhudo, "olho");
  assert.equal(CHAR_BY_ENEMY.guardiao_cripta, undefined, "chefe não usa sprite de outro bicho");
  const an = createVigiaAnimator();
  assert.equal(an.play("normal:idle", { now: 0 }), true);
  console.log("compatibilidade OK");
}

console.log("VIGIA-CHEFE OK — tocador, registro, sprites pixel, pedra, forma, exploração");
