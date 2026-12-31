// Registro central de identidade dos monstros (Prompt Mestre §4/§5).
// Fonte única: id -> nome, personagem de arte, sprites por contexto,
// orientação intrínseca e fallback. Nenhum sistema deve mapear nome de
// um monstro para a arte de outro; arte ausente = placeholder neutro
// identificado (nunca o sprite de outra criatura).
import { ENEMIES, LINES } from "./data.js?v=491";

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

// Orientação intrínseca REAL de cada sprite, classificada visualmente
// folha a folha (V49.1 fase 3) — NÃO presumir pela chave: a vista
// "frente34" da maioria encara 3/4 para a DIREITA, mas a do olho
// encara 3/4 para a ESQUERDA (olho/pupila deslocados p/ esquerda,
// zíper no flanco direito). Com o registro genérico antigo
// (faces=right p/ todos), o Olhudo no lado direito era espelhado e
// passava a encarar para longe do jogador. Poses idem: só
// demonio_sombra e boneca_pano têm poses; olho/capuz_chifres/
// cachorro_fogo/boneca_capuz NÃO têm pose_* (null = arte ausente,
// nunca inventar nem reusar a de outro).
export const FACES = {
  LEFT: "left", RIGHT: "right", FRONT: "front", BACK: "back",
  FRONT_LEFT: "front-left", FRONT_RIGHT: "front-right",
  BACK_LEFT: "back-left", BACK_RIGHT: "back-right",
};
// Lado para o qual o sprite encara; null = frontal/costas (sem lado).
export function facesSide(faces) {
  if (faces === FACES.LEFT || faces === FACES.FRONT_LEFT) return "left";
  if (faces === FACES.RIGHT || faces === FACES.FRONT_RIGHT) return "right";
  return null;
}
export const isBackFacing = faces =>
  faces === FACES.BACK || faces === FACES.BACK_LEFT || faces === FACES.BACK_RIGHT;
// Orientação depois de espelhar (frontal continua frontal; costas
// continua costas — espelho NUNCA transforma costas em frente).
export function mirroredFaces(faces) {
  const swap = {
    [FACES.LEFT]: FACES.RIGHT, [FACES.RIGHT]: FACES.LEFT,
    [FACES.FRONT_LEFT]: FACES.FRONT_RIGHT, [FACES.FRONT_RIGHT]: FACES.FRONT_LEFT,
    [FACES.BACK_LEFT]: FACES.BACK_RIGHT, [FACES.BACK_RIGHT]: FACES.BACK_LEFT,
  };
  return swap[faces] || faces;
}

// Batalha: esquerda olha p/ direita, direita olha p/ esquerda (centro).
// Só espelha sprite que já encara um lado (perfil ou 3/4); frontal e
// costas nunca espelham — costas espelhado continua de costas.
export function battleFlip(faces, side) {
  const intrinsic = facesSide(faces);
  if (!intrinsic) return false;
  const want = side === "left" ? "right" : "left";
  return intrinsic !== want;
}

// Classificação por personagem de arte (sprites-drive.js).
// views: os 6 ângulos; poses: pose_* ou null se a arte não existe.
// asymmetric: detalhe de um lado só que o espelho troca de lado
// (registrado; a proibição dura de espelhar é a do Rage do Vigia,
// em vigia.js — aqui o 3/4 espelhado é a vista de batalha pedida).
export const CHAR_ORIENTATION = {
  demonio_sombra: {
    views: { frente: "front", frente34: "front-right", dir: "right", esq: "left", costas34: "back", costas: "back" },
    poses: { attack: "left", special: "right", hurt: "front", happy: "front" },
    asymmetric: null,
  },
  olho: {
    // frente34 encara 3/4 p/ ESQUERDA (exceção); sem nenhuma pose.
    views: { frente: "front", frente34: "front-left", dir: "right", esq: "left", costas34: "back", costas: "back" },
    poses: { attack: null, special: null, hurt: null, happy: null },
    asymmetric: "zíper num flanco só",
  },
  boneca_pano: {
    views: { frente: "front", frente34: "front-right", dir: "right", esq: "left", costas34: "back", costas: "back" },
    poses: { attack: "right", special: "right", hurt: "front", happy: "front" },
    asymmetric: "coração no peito de um lado só",
  },
  capuz_chifres: {
    views: { frente: "front", frente34: "front-right", dir: "right", esq: "left", costas34: "back", costas: "back" },
    poses: { attack: null, special: null, hurt: null, happy: null },
    asymmetric: null,
  },
  cachorro_fogo: {
    // frente34: corpo de perfil, cabeça virada p/ o espectador-direita.
    views: { frente: "front", frente34: "front-right", dir: "right", esq: "left", costas34: "back", costas: "back" },
    poses: { attack: null, special: null, hurt: null, happy: null },
    asymmetric: "brinco numa orelha só",
  },
  boneca_capuz: {
    views: { frente: "front", frente34: "front-right", dir: "right", esq: "left", costas34: "back", costas: "back" },
    poses: { attack: null, special: null, hurt: null, happy: null },
    asymmetric: "laço de um lado só do cabelo",
  },
  // Sem registro de monstro hoje (objeto/mímico futuros): classificados
  // para ninguém presumir orientação quando entrarem no jogo.
  lanterna: {
    views: { frente: "front", frente34: "front-right", dir: "right", esq: "left", costas34: "back", costas: "back" },
    poses: { attack: "right", special: "right", hurt: "front", happy: "front" },
    asymmetric: null,
  },
  bau: {
    views: { frente: "front", frente34: "front-right", dir: "right", esq: "left", costas34: "back", costas: "back" },
    poses: { attack: "right", special: "right", hurt: "front-right", happy: "front-right" },
    asymmetric: null,
  },
};
export const orientationForChar = char => CHAR_ORIENTATION[char] || null;

function entry(base, char, legacyKeys = []) {
  const ori = orientationForChar(char);
  const poseKeyOrNull = pose =>
    ori?.poses?.[pose] ? `pose_${char}_${{ attack: "ataque", special: "especial", hurt: "dor", happy: "feliz" }[pose]}` : null;
  return {
    id: base.id, name: base.name, kind: base.kind, char,
    overworldSprite: `ang_${char}_frente34`,
    encounterSprite: `ang_${char}_frente34`,
    battleSprite: `ang_${char}_frente34`,
    animations: {
      idle: `ang_${char}_frente34`,
      attack: poseKeyOrNull("attack"), special: poseKeyOrNull("special"),
      hurt: poseKeyOrNull("hurt"), happy: poseKeyOrNull("happy"),
    },
    // Orientação real do frente34 e de cada pose (null = pose ausente).
    faces: ori?.views?.frente34 || FACES.FRONT,
    poseFaces: { ...(ori?.poses || { attack: null, special: null, hurt: null, happy: null }) },
    orientation: ori,
    sharedWith: [],
    legacyKeys,
    fallback: { type: "placeholder", label: base.name }, // neutro, identificado
  };
}

const SHARED_ART = { gargulino: ["brumim"], raposombra: ["cinzarel"] };
export const ENEMY_REGISTRY = Object.fromEntries(
  ENEMIES.map(e => { const r = entry(e, ENEMY_ART[e.id]?.char, ENEMY_ART[e.id]?.legacyKeys);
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

/* ---------- decisão pura de orientação em batalha (V49.1 fase 3) ----
   battleOrientation(monstro, animação, lado) -> {
     key,         // chave do sprite a desenhar (nunca vista de costas)
     animation,   // animação normalizada pedida
     faces,       // orientação intrínseca do sprite escolhido
     flip,        // espelhar? só se o sprite já encara um lado e é o
                  // lado oposto ao desejado; frontal/costas: nunca
     facesAfter,  // orientação resultante na tela
     fallback,    // true se caiu p/ frente34 por falta de pose
     limitation,  // texto PT da limitação de arte, ou null
     notes,       // avisos (ex.: detalhe assimétrico troca de lado)
   }
   monstro: entrada do registro OU id de inimigo/linha ("olhudo"...).
   animação: idle|attack|special|hurt|happy|victory|defeat|flee
             (aceita ataque|especial|dor|feliz|vitoria|derrota|fuga).
   lado: "left" (jogador, encara a direita) | "right" (inimigo,
         encara a esquerda). Em "flee" o desejado inverte: fugir é
         encarar para longe do centro. opts.want ("left"|"right"|
         "front") sobrescreve o lado desejado.
   Monstro desconhecido -> null (quem chama desenha placeholder). */
const ANIM_ALIASES = {
  idle: "idle", attack: "attack", ataque: "attack",
  special: "special", especial: "special",
  hurt: "hurt", dor: "hurt", happy: "happy", feliz: "happy",
  victory: "victory", vitoria: "victory", "vitória": "victory",
  defeat: "defeat", derrota: "defeat", flee: "flee", fuga: "flee",
};
export function battleOrientation(monster, animation = "idle", side = "right", opts = {}) {
  const reg = typeof monster === "string"
    ? ENEMY_REGISTRY[monster] || LINE_REGISTRY[monster] || null
    : monster;
  if (!reg?.char) return null;
  const anim = ANIM_ALIASES[animation] || null;
  const notes = [];
  let limitation = anim ? null : `animação desconhecida "${animation}": usando idle`;
  const want = opts.want || (anim === "flee"
    ? (side === "left" ? "left" : "right")       // fugir: longe do centro
    : (side === "left" ? "right" : "left"));     // encarar o oponente

  // Escolha do sprite: pose da animação se existir; vitória usa a pose
  // feliz e derrota a pose de dor quando existem; senão frente34.
  // Vista de costas NUNCA é candidata em batalha.
  const poseFor = { attack: "attack", special: "special", hurt: "hurt",
                    happy: "happy", victory: "happy", defeat: "hurt" }[anim || "idle"];
  let key = reg.battleSprite, faces = reg.faces, fallback = false;
  if (poseFor && reg.animations[poseFor]) {
    key = reg.animations[poseFor];
    faces = reg.poseFaces[poseFor];
    if (anim === "victory" || anim === "defeat")
      limitation = `sem pose própria de ${anim === "victory" ? "vitória" : "derrota"}: usando pose de ${anim === "victory" ? "feliz" : "dor"}`;
  } else if (poseFor) {
    fallback = true;
    limitation = `sem pose de ${anim} (${reg.char}): usando frente34; avanço/recuo/brilho ficam com quem desenha`;
  }

  // Espelho: só sprite que já encara um lado, e só p/ trocar esse lado.
  const intrinsic = facesSide(faces);
  const flip = !!intrinsic && want !== "front" && intrinsic !== want;
  if (isBackFacing(faces)) // não deve acontecer: candidato de costas é bug
    limitation = `sprite de costas (${key}) nunca é espelhado p/ fingir frente`;
  if (flip && reg.orientation?.asymmetric)
    notes.push(`espelho troca o lado do detalhe assimétrico (${reg.orientation.asymmetric})`);
  return {
    key, animation: anim || "idle", faces, flip,
    facesAfter: flip ? mirroredFaces(faces) : faces,
    fallback, limitation, notes,
  };
}

// Limitações de arte por monstro (p/ relatório/diretor): quem não tem
// pose cai no frente34; ninguém aqui só tem sprite de costas.
export const ORIENTATION_LIMITATIONS = [
  ...Object.values({ ...ENEMY_REGISTRY, ...LINE_REGISTRY })
    .filter(r => Object.values(r.poseFaces).some(f => !f))
    .map(r => `${r.id} (${r.char}): sem poses de ataque/especial/dor/feliz — batalha usa frente34 (${r.faces}) com avanço/brilho`),
  "olhudo (olho): frente34 encara 3/4 p/ esquerda; no lado direito NÃO espelhar (já encara o jogador)",
];
