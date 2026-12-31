// V49.1 fase 3: orientação correta em batalha.
// Classificação visual folha a folha; espelho só em sprite que já
// encara um lado; costas nunca vira frente; Rage nunca espelha
// (chifre quebrado sempre à esquerda do espectador).
// Rodar: node tests/orientacao-v49-1.mjs
import assert from "node:assert";
import {
  FACES, facesSide, isBackFacing, mirroredFaces, battleFlip,
  CHAR_ORIENTATION, ENEMY_REGISTRY, LINE_REGISTRY, battleOrientation,
  ORIENTATION_LIMITATIONS,
} from "../js/registry.js";
import { SPRITE_KEYS, battleDrawSpec, BT_BY_ENEMY } from "../js/art.js";
import {
  VIGIA_DEFS, VIGIA_BATTLE_ANIM, vigiaBattleOrientation,
  vigiaGroupOrientation, VIGIA_ORIENTATION_LIMITATIONS,
} from "../js/vigia.js";

// --- classificação real por personagem ---
{
  assert.equal(CHAR_ORIENTATION.olho.views.frente34, "front-left",
    "olho frente34 encara 3/4 p/ ESQUERDA (exceção ao genérico)");
  for (const c of ["demonio_sombra", "boneca_pano", "capuz_chifres",
                   "cachorro_fogo", "boneca_capuz"])
    assert.equal(CHAR_ORIENTATION[c].views.frente34, "front-right", `${c} frente34 3/4-direita`);
  for (const [c, o] of Object.entries(CHAR_ORIENTATION)) {
    assert.equal(o.views.frente, "front", `${c} frente`);
    assert.equal(o.views.dir, "right", `${c} dir`);
    assert.equal(o.views.esq, "left", `${c} esq`);
    assert.ok(isBackFacing(o.views.costas) && isBackFacing(o.views.costas34),
      `${c} costas/costas34 são costas`);
  }
  // poses: só demonio_sombra e boneca_pano (dos monstros) têm
  assert.equal(CHAR_ORIENTATION.demonio_sombra.poses.attack, "left");
  assert.equal(CHAR_ORIENTATION.demonio_sombra.poses.special, "right");
  assert.equal(CHAR_ORIENTATION.boneca_pano.poses.attack, "right");
  for (const c of ["olho", "capuz_chifres", "cachorro_fogo", "boneca_capuz"])
    assert.ok(Object.values(CHAR_ORIENTATION[c].poses).every(p => p === null),
      `${c} sem poses (arte ausente, não inventada)`);
  // registro reflete a classificação, sem genérico FACES.RIGHT
  assert.equal(ENEMY_REGISTRY.olhudo.faces, "front-left");
  assert.equal(ENEMY_REGISTRY.sombriza.poseFaces.attack, "left");
  assert.equal(ENEMY_REGISTRY.gargulino.animations.attack, null, "sem pose = null");
  assert.equal(LINE_REGISTRY.vazino.faces, "front-right");
  console.log("classificação OK");
}

// --- battleFlip: só espelha quem já encara um lado ---
{
  assert.equal(battleFlip("right", "left"), false);
  assert.equal(battleFlip("right", "right"), true);
  assert.equal(battleFlip("front-right", "right"), true);
  assert.equal(battleFlip("front-left", "right"), false, "Olhudo já encara o jogador");
  assert.equal(battleFlip("front-left", "left"), true);
  assert.equal(battleFlip("front", "right"), false, "frontal não espelha");
  assert.equal(battleFlip("back", "right"), false, "costas espelhado continua costas");
  assert.equal(battleFlip("back-left", "left"), false);
  assert.equal(mirroredFaces("back-left"), "back-right", "espelho de costas é costas");
  assert.equal(facesSide("front"), null);
  console.log("battleFlip OK");
}

// --- battleOrientation: inimigo à direita encara a esquerda ---
{
  // Olhudo: idle SEM espelho (era o bug: espelhava e olhava p/ longe)
  const olho = battleOrientation("olhudo", "idle", "right");
  assert.deepEqual([olho.key, olho.flip, olho.facesAfter],
    ["ang_olho_frente34", false, "front-left"]);
  // Sombriza: ataque já encara a esquerda; especial espelha
  assert.equal(battleOrientation("sombriza", "ataque", "right").flip, false);
  const esp = battleOrientation("sombriza", "especial", "right");
  assert.deepEqual([esp.key, esp.flip, esp.facesAfter],
    ["pose_demonio_sombra_especial", true, "left"]);
  // Costurinha: pose direita espelha; dor frontal não espelha
  assert.equal(battleOrientation("costurinha", "attack", "right").flip, true);
  const dor = battleOrientation("costurinha", "dor", "right");
  assert.deepEqual([dor.key, dor.flip], ["pose_boneca_pano_dor", false]);
  // Sem pose: frente34 + fallback + limitação nomeada
  for (const id of ["olhudo", "gargulino", "raposombra"]) {
    const a = battleOrientation(id, "attack", "right");
    assert.equal(a.key, ENEMY_REGISTRY[id].battleSprite, `${id} cai no frente34`);
    assert.equal(a.fallback, true);
    assert.match(a.limitation, /sem pose/);
    assert.equal(facesSide(a.facesAfter), "left", `${id} encara o jogador`);
  }
  // Jogador à esquerda encara a direita; fuga encara p/ longe
  assert.equal(battleOrientation("brumim", "idle", "left").flip, false);
  assert.equal(battleOrientation("cinzarel", "idle", "left").facesAfter, "front-right");
  const fuga = battleOrientation("raposombra", "fuga", "right");
  assert.deepEqual([fuga.flip, fuga.facesAfter], [false, "front-right"],
    "inimigo fugindo encara a direita (longe do centro)");
  assert.equal(battleOrientation("brumim", "flee", "left").flip, true,
    "jogador fugindo espelha p/ encarar a esquerda");
  // Vitória/derrota sem pose própria: feliz/dor quando existem
  assert.equal(battleOrientation("sombriza", "vitoria", "right").key,
    "pose_demonio_sombra_feliz");
  assert.match(battleOrientation("sombriza", "derrota", "right").limitation, /sem pose própria/);
  // Nunca vista de costas, em nenhum monstro/animação/lado
  for (const id of [...Object.keys(ENEMY_REGISTRY), ...Object.keys(LINE_REGISTRY)])
    for (const anim of ["idle", "attack", "special", "hurt", "happy", "victory", "defeat", "flee"])
      for (const side of ["left", "right"]) {
        const s = battleOrientation(id, anim, side);
        assert.ok(s.key && !s.key.includes("costas"), `${id}/${anim}/${side} sem costas`);
        assert.ok(!isBackFacing(s.facesAfter), `${id}/${anim}/${side} não fica de costas`);
        if (s.flip) assert.ok(facesSide(s.faces), "só espelha quem encara um lado");
      }
  assert.equal(battleOrientation("desconhecido", "idle", "right"), null);
  assert.match(battleOrientation("olhudo", "dançar", "right").limitation, /desconhecida/);
  // art.js confere disponibilidade; BT sem chave nula
  assert.equal(battleDrawSpec("olhudo", "idle", "right").key, "ang_olho_frente34");
  assert.ok(SPRITE_KEYS.has(battleDrawSpec("gargulino", "attack", "right").key));
  for (const [id, pair] of Object.entries(BT_BY_ENEMY))
    assert.ok(pair.every(k => k && SPRITE_KEYS.has(k)), `BT ${id} chaves reais`);
  assert.ok(ORIENTATION_LIMITATIONS.some(l => l.includes("olhudo")));
  console.log("battleOrientation OK");
}

// --- Vigia: faces reais, Rage nunca espelha, fuga p/ longe ---
{
  assert.equal(VIGIA_DEFS["normal:walk"].faces, "front", "walk é frontal");
  assert.equal(VIGIA_DEFS["normal:walk"].flip, false, "walk não espelha mais à toa");
  assert.equal(VIGIA_DEFS["normal:hurt"].faces, "front");
  assert.equal(VIGIA_DEFS["normal:hurt"].flip, false);
  assert.equal(VIGIA_DEFS["normal:attack"].flip, true, "chefe Normal espelha p/ encarar jogador");
  assert.equal(VIGIA_DEFS["normal:run"].flip, false, "fuga do chefe é p/ a direita");
  assert.equal(VIGIA_DEFS["transformacao"].faces, "front");
  assert.equal(VIGIA_DEFS["transformacao"].flip, false);
  // Rage: nenhum grupo espelha (chifre quebrado nunca muda de lado)
  for (const [name, def] of Object.entries(VIGIA_DEFS))
    if (name.startsWith("rage:") || name === "transformacao") {
      assert.equal(def.flip, false, `${name} nunca espelha`);
      assert.equal(def.asymmetric, true, `${name} assimétrico`);
    }
  assert.equal(VIGIA_DEFS["rage:energy_pulse_three_quarter"].faces, "right",
    "pulse three_quarter dispara p/ a direita (não é frontal)");
  assert.equal(VIGIA_BATTLE_ANIM.rage.feliz, "rage:energy_pulse_front",
    "feliz usa pulse frontal, sem disparar p/ longe nem espelhar");
  // linhagem do jogador: padrão sem espelho (cajado não troca de mão)
  for (const [name, def] of Object.entries(VIGIA_DEFS))
    if (name.startsWith("linhagem:")) assert.equal(def.flip, false, name);
  assert.equal(vigiaGroupOrientation("linhagem:forma3:walk").faces, "right");
  assert.equal(vigiaGroupOrientation("nada"), null);

  const nAtk = vigiaBattleOrientation("normal", "ataque", "right");
  assert.deepEqual([nAtk.anim, nAtk.flip, nAtk.facesAfter],
    ["normal:attack", true, "left"]);
  assert.equal(vigiaBattleOrientation("normal", "idle", "right").flip, false);
  assert.equal(vigiaBattleOrientation("normal", "fuga", "right").facesAfter, "right");
  assert.equal(vigiaBattleOrientation("normal", "ataque", "left").flip, false,
    "linhagem à esquerda ataca p/ a direita sem espelho");
  assert.equal(vigiaBattleOrientation("normal", "fuga", "left").flip, true,
    "linhagem fugindo espelha p/ a esquerda (Normal pode)");

  const rAtk = vigiaBattleOrientation("rage", "ataque", "right");
  assert.deepEqual([rAtk.anim, rAtk.flip, rAtk.facesAfter],
    ["rage:combat_attack_combo", false, "right"],
    "combo Rage sem espelho: chifre preservado, golpe p/ a direita");
  assert.match(rAtk.limitation, /chifre quebrado/);
  assert.deepEqual(rAtk.alternative, { anim: "rage:rage_burst", flip: false });
  const rDor = vigiaBattleOrientation("rage", "dor", "right");
  assert.equal(rDor.flip, false);
  assert.deepEqual(rDor.alternative, { anim: "rage:recovery", flip: false });
  assert.equal(vigiaBattleOrientation("rage", "especial", "right").limitation, null);
  assert.equal(vigiaBattleOrientation("rage", "fuga", "right").facesAfter, "right",
    "dash de fuga já encara p/ longe, sem espelho");
  const rDerrota = vigiaBattleOrientation("rage", "derrota", "right");
  assert.equal(rDerrota.anim, null, "Rage sem defeat: não inventar");
  assert.ok(VIGIA_ORIENTATION_LIMITATIONS.length >= 4);
  console.log("vigia orientação OK");
}

console.log("ORIENTACAO-V49-1 OK — classificação, espelho seguro, Rage sem espelho");
