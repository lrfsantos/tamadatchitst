// Registro central de identidade dos monstros (Prompt Mestre §4/§5).
// Fonte única: id -> nome, personagem de arte, sprites por contexto,
// orientação intrínseca e fallback. Nenhum sistema deve mapear nome de
// um monstro para a arte de outro; arte ausente = placeholder neutro
// identificado (nunca o sprite de outra criatura).
import { ENEMIES, LINES } from "./data.js?v=45";

// Personagem de arte atribuído a cada inimigo (mapeamento existente
// CHAR_BY_ENEMY, agora centralizado). Chaves legadas ow_*/bt_* que
// apontavam para outra criatura ficam registradas como legacyKeys e
// NÃO são usadas em encontro/batalha (ver relatório v44).
const ENEMY_ART = {
  sombriza:   { char: "demonio_sombra", legacyKeys: ["ow_sombra", "bt_sombra_idle", "bt_sombra_action"] },
  olhudo:     { char: "olho",           legacyKeys: ["ow_vigilia", "bt_vigilia_idle", "bt_vigilia_action"] },
  costurinha: { char: "boneca_pano",    legacyKeys: ["ow_costurinha", "bt_costurinha_idle", "bt_costurinha_action"] },
  gargulino:  { char: "capuz_chifres",  legacyKeys: ["ow_sombra", "bt_sombra_idle", "bt_sombra_action"] },
  raposombra: { char: "cachorro_fogo",  legacyKeys: ["ow_fox"] },
};
const LINE_ART = { imp: "capuz_chifres", fox: "cachorro_fogo", doll: "boneca_capuz", eye: "olho", blob: "demonio_sombra" };

// Orientação intrínseca: a vista frente34 dos ângulos 2.5D olha para a
// DIREITA (convenção já documentada em app.js). Poses de ação idem.
// Grupos frontais do Vigia: faces "front" (não espelhar: chifre quebrado).
export const FACES = { LEFT: "left", RIGHT: "right", FRONT: "front", BACK: "back" };

// Batalha: esquerda olha p/ direita, direita olha p/ esquerda (centro).
export function battleFlip(faces, side) {
  if (faces === FACES.FRONT || faces === FACES.BACK) return false;
  const want = side === "left" ? FACES.RIGHT : FACES.LEFT;
  return faces !== want;
}

function entry(base, char, legacyKeys = []) {
  return {
    id: base.id, name: base.name, kind: base.kind, char,
    overworldSprite: `ang_${char}_frente34`,
    encounterSprite: `ang_${char}_frente34`,
    battleSprite: `ang_${char}_frente34`,
    animations: {
      idle: `ang_${char}_frente34`,
      attack: `pose_${char}_ataque`, special: `pose_${char}_especial`,
      hurt: `pose_${char}_dor`, happy: `pose_${char}_feliz`,
    },
    faces: FACES.RIGHT, // frente34/poses (exceções abaixo)
    poseFaces: { attack: FACES.RIGHT, special: FACES.RIGHT, hurt: FACES.FRONT, happy: FACES.FRONT },
    sharedWith: [],
    legacyKeys,
    fallback: { type: "placeholder", label: base.name }, // neutro, identificado
  };
}

// Exceção visual auditada: pose de ataque do demônio sombra golpeia
// para a ESQUERDA (especial, para a direita). Flip é calculado por pose.
const POSE_FACE_EXCEPTIONS = { sombriza: { attack: FACES.LEFT } };
const SHARED_ART = { gargulino: ["brumim"], raposombra: ["cinzarel"] };
export const ENEMY_REGISTRY = Object.fromEntries(
  ENEMIES.map(e => { const r = entry(e, ENEMY_ART[e.id]?.char, ENEMY_ART[e.id]?.legacyKeys);
    Object.assign(r.poseFaces, POSE_FACE_EXCEPTIONS[e.id] || {});
    r.sharedWith = SHARED_ART[e.id] || []; return [e.id, r]; }));

export const LINE_REGISTRY = Object.fromEntries(
  LINES.filter(l => !l.unlockOnly).map(l =>
    [l.id, entry({ id: l.id, name: l.stages[0].name, kind: l.kind }, LINE_ART[l.kind])]));

export const enemyArt = id => ENEMY_REGISTRY[id] || null;
export const lineArt = lineId => LINE_REGISTRY[lineId] || null;

// Resolve a chave de sprite de um contexto; se a arte não existir no
// conjunto disponível, devolve null (quem chama desenha placeholder
// neutro com o nome) — nunca substitui por outro monstro.
export function resolveSprite(regEntry, context, available) {
  if (!regEntry) return null;
  const key = context === "overworld" ? regEntry.overworldSprite
    : context === "encounter" ? regEntry.encounterSprite
    : regEntry.battleSprite;
  if (available && !available.has(key)) return null;
  return key;
}
export function poseSprite(regEntry, pose, available) {
  if (!regEntry) return null;
  const key = regEntry.animations[pose];
  if (!key || (available && !available.has(key))) return null;
  return key;
}
