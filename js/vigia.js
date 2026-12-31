// Vigia do Santuário — registro de animações e carregamento preguiçoso.
//
// Pacote PIXEL aprovado em 2026-12-30 (358 sprites WebP transparentes
// em data URI, módulos separados por forma, importados dinamicamente SÓ
// quando a forma aparece): forma1/2/3 (60 cada), normal (50+10),
// rage (38+38+11), transformação (10), pedra/eclosões (21).
// As artes ilustradas antigas do Vigia (v41) foram substituídas e
// removidas da main do teste. Nada disso entra no carregamento inicial.
// Pranchas visíveis p/ auditoria: branch auditoria-assets-v42,
// pasta auditoria-assets-v42/ (INDICE.md).
import { createFrameAnimator } from "./animacao.js?v=491";

export const VIGIA_ID = "guardiao_cripta"; // id interno antigo: compat. de save
export const VIGIA_NAME = "Vigia do Santuário";
export const VIGIA_FORMS = ["normal", "rage"];

// [grupo, quadros, fps, loop, prioridade, faces]
// faces = orientação intrínseca REAL dos quadros, classificada
// visualmente (V49.1 fase 3): "front" | "front-right" | "right".
// Nenhum grupo do Vigia é de costas. Correções vs. flags antigas:
// walk é FRONTAL (andando p/ o espectador, não p/ a direita) e hurt
// é frontal — os dois eram espelhados à toa; energy_pulse_three_
// quarter dispara p/ a DIREITA (não é frontal).
//
// Espelhamento (def.flip = padrão do chefe à direita encarando o
// jogador à esquerda): só grupo que já encara um lado pode espelhar.
// RAGE NUNCA espelha: o chifre quebrado fica sempre do lado esquerdo
// do espectador; espelhar combo/dash/hit_reaction trocava o chifre
// de lado (bug). Sem espelho, o combo do Rage golpeia p/ a direita —
// limitação de arte registrada em VIGIA_ORIENTATION_LIMITATIONS e
// devolvida por vigiaBattleOrientation() com alternativa frontal.
const NORMAL_GROUPS = [
  ["idle", 4, 6, true, 0, "front"],
  ["walk", 4, 8, true, 1, "front"],
  ["run", 4, 10, true, 1, "right"],
  ["attack", 5, 10, false, 5, "right"],
  ["hit", 3, 10, false, 4, "front-right"],
  ["hurt", 4, 8, false, 4, "front"],
  ["happy", 4, 6, true, 2, "front"],
  ["affection", 4, 6, true, 2, "front"],
  ["sleep", 5, 3, true, 1, "front"],
  ["wake", 4, 6, false, 2, "front"],
  ["victory", 4, 7, false, 6, "front"],
  ["defeat", 5, 5, false, 6, "front"],
];
const RAGE_GROUPS = [
  ["idle_breathing_front", 5, 6, true, 0, "front"],
  // "three_quarter" no nome, mas os quadros são quase frontais, sem
  // direção legível: classificado front (não espelhar, chifre intacto).
  ["idle_breathing_three_quarter", 5, 6, true, 0, "front"],
  ["floating_hover_front", 5, 6, true, 1, "front"],
  ["floating_hover_three_quarter", 5, 6, true, 1, "front"],
  ["energy_pulse_front", 5, 7, true, 2, "front"],
  ["energy_pulse_three_quarter", 5, 7, true, 2, "right"],
  ["locomotion", 6, 9, true, 1, "right"],
  ["spectral_glide", 6, 9, true, 1, "right"],
  ["dash", 6, 12, false, 5, "right"],
  ["dodge", 6, 10, false, 5, "front-right"],
  ["combat_attack_combo", 6, 11, false, 5, "right"],
  ["rage_burst", 6, 9, false, 6, "front"],
  ["hit_reaction", 5, 10, false, 4, "front-right"],
  ["recovery", 5, 7, false, 3, "front"],
];
// Linhagem jogável (formas 1-3): mesmos nomes de grupo, orientação
// própria onde difere do Normal (classificado visualmente).
const LINEAGE_FACES = {
  forma1: { attack: "right", run: "front-right" },
  forma2: { attack: "right", run: "right", walk: "front-right",
            hurt: "front-right", defeat: "front-right" },
  forma3: { attack: "right", run: "right", walk: "right" },
};

// Chaves = caminho no pacote aprovado (normal/animacoes/idle_01 etc.)
const frameKeys = (form, group, count) =>
  Array.from({ length: count }, (_, i) =>
    form === "transformacao"
      ? `transformacao/transformacao_${String(i + 1).padStart(2, "0")}`
      : `${form}/animacoes/${group}_${String(i + 1).padStart(2, "0")}`);

function buildDefs() {
  const defs = {};
  // refHeight = altura da forma na folha de origem. Normal ~186px,
  // Rage/transformação 256px: as duas formas ocupam a mesma altura
  // de destino na tela sem salto de escala entre quadros.
  // flip padrão = chefe à direita encarando a esquerda. Exceção:
  // run/dash são a fuga do chefe — fugir é p/ a direita, sem espelho
  // (antes espelhava e ele fugia em direção ao jogador).
  const bossFlip = (group, faces) =>
    group !== "run" && group !== "dash" && faces !== "front";
  for (const [group, count, fps, loop, priority, faces] of NORMAL_GROUPS)
    defs[`normal:${group}`] = {
      frames: frameKeys("normal", group, count), fps, loop, priority,
      flip: bossFlip(group, faces), faces, asymmetric: false,
      refHeight: 160, next: loop ? null : "normal:idle",
    };
  for (const [group, count, fps, loop, priority, faces] of RAGE_GROUPS)
    defs[`rage:${group}`] = {
      frames: frameKeys("rage", group, count), fps, loop, priority,
      // Rage NUNCA espelha: chifre quebrado sempre à esquerda do
      // espectador. Grupo direcional fica encarando a direita
      // (limitação registrada; alternativa frontal na função pura).
      flip: false, faces, asymmetric: true,
      refHeight: 160, next: loop ? null : "rage:idle_breathing_three_quarter",
    };
  // Linhagem jogável (formas 1-3 pixel; forma 4 = normal acima).
  // flip padrão false: é o monstro do jogador (lar/batalha à esquerda
  // encaram a direita sem espelho); exploração/batalha passam flip
  // explícito quando precisam — o padrão não troca cajado de mão.
  const LINEAGE = [["forma1",132],["forma2",144],["forma3",144]];
  for (const [form, refHeight] of LINEAGE)
    for (const [group, count, fps, loop, priority, faces] of NORMAL_GROUPS)
      defs[`linhagem:${form}:${group}`] = {
        frames: Array.from({length: count}, (_, i) =>
          `linhagem/${form}/animacoes/${group}_${String(i+1).padStart(2,"0")}`),
        fps, loop, priority, flip: false,
        faces: LINEAGE_FACES[form]?.[group] || faces, asymmetric: false,
        refHeight, next: loop ? null : `linhagem:${form}:idle`,
      };
  for (const [form] of LINEAGE) {
    defs[`linhagem:${form}:defeat`].next = null;
    defs[`linhagem:${form}:victory`].next = null;
  }
  defs["transformacao"] = {
    // Frontal nos 10 quadros; o chifre quebra do lado esquerdo do
    // espectador no meio da sequência: nunca espelhar.
    frames: frameKeys("transformacao", "transformacao", 10),
    fps: 7, loop: false, priority: 100, flip: false,
    faces: "front", asymmetric: true, refHeight: 160, next: null,
  };
  // Derrota/vitória seguram o último quadro (dissolução / pose final).
  defs["normal:defeat"].next = null;
  defs["normal:victory"].next = null;
  return defs;
}

export const VIGIA_DEFS = buildDefs();
export const VIGIA_GROUP_COUNTS = {
  normal: Object.fromEntries(NORMAL_GROUPS.map(([g, n]) => [g, n])),
  rage: Object.fromEntries(RAGE_GROUPS.map(([g, n]) => [g, n])),
  transformacao: 10,
};

// Mapeamento estado-de-batalha -> animação, por forma. null = o pacote
// não tem esse estado (Rage não tem defeat/happy/sleep): quem chama
// usa fallback de apresentação, sem reaproveitar quadro inadequado.
export const VIGIA_BATTLE_ANIM = {
  normal: {
    idle: "normal:idle", ataque: "normal:attack", especial: "normal:attack",
    dor: "normal:hurt", feliz: "normal:victory", derrota: "normal:defeat",
    fuga: "normal:run",
  },
  rage: {
    idle: "rage:idle_breathing_three_quarter",
    ataque: "rage:combat_attack_combo", especial: "rage:rage_burst",
    dor: "rage:hit_reaction",
    // feliz: pulse FRONTAL (o three_quarter dispara p/ a direita,
    // para longe do jogador, e espelhar trocaria o chifre quebrado).
    feliz: "rage:energy_pulse_front",
    derrota: null, fuga: "rage:dash",
  },
};
export const vigiaBattleAnim = (form, state) =>
  (VIGIA_BATTLE_ANIM[form] || VIGIA_BATTLE_ANIM.normal)[state] ?? null;
export const vigiaIdleAnim = form =>
  form === "rage" ? "rage:idle_breathing_front" : "normal:idle";

/* ---------- decisão pura de orientação do Vigia (V49.1 fase 3) ----
   vigiaBattleOrientation(form, state, side="right") -> {
     anim,        // animação a tocar (null = pacote não tem o estado)
     faces,       // orientação intrínseca dos quadros
     flip,        // espelhar? Rage/transformação: NUNCA (chifre)
     facesAfter,  // orientação resultante na tela
     limitation,  // limitação de arte em PT, ou null
     alternative, // {anim, flip} frontal sem espelho, quando houver
   }
   form: "normal"|"rage"; state: idle|ataque|especial|dor|feliz|
   derrota|fuga; side: "right" = chefe encarando a esquerda (fuga
   encara a direita), "left" = linhagem do jogador encarando a
   direita (fuga encara a esquerda). Quem desenha passa `flip`
   explícito ao animator.draw(); sem isso vale def.flip (chefe). */
const facesSideOf = faces =>
  faces === "right" || faces === "front-right" ? "right"
  : faces === "left" || faces === "front-left" ? "left" : null;
export function vigiaBattleOrientation(form, state, side = "right") {
  const anim = vigiaBattleAnim(form, state);
  if (!anim) return { anim: null, faces: null, flip: false, facesAfter: null,
    limitation: `pacote ${form} não tem estado "${state}" (sem inventar quadro)`,
    alternative: null };
  const def = VIGIA_DEFS[anim];
  const intrinsic = facesSideOf(def.faces);
  const want = state === "fuga"
    ? (side === "left" ? "left" : "right")
    : (side === "left" ? "right" : "left");
  let flip = !!intrinsic && intrinsic !== want;
  let limitation = null, alternative = null;
  if (flip && def.asymmetric) {
    // Espelhar trocaria o chifre quebrado de lado: proibido. Mantém
    // sem espelho (encara o lado "errado") e oferece frontal.
    flip = false;
    limitation = `${anim} encara ${intrinsic} e não pode espelhar (chifre quebrado mudaria de lado): fica encarando ${intrinsic}`;
    const frontal = form === "rage"
      ? (state === "dor" ? "rage:recovery" : "rage:rage_burst") : null;
    if (frontal) alternative = { anim: frontal, flip: false };
  }
  const facesAfter = flip
    ? (def.faces === "right" ? "left" : def.faces === "front-right" ? "front-left" : def.faces)
    : def.faces;
  return { anim, faces: def.faces, flip, facesAfter, limitation, alternative };
}
export const vigiaGroupOrientation = anim => {
  const def = VIGIA_DEFS[anim];
  return def ? { faces: def.faces, asymmetric: !!def.asymmetric, flip: !!def.flip } : null;
};
export const VIGIA_ORIENTATION_LIMITATIONS = [
  "rage ataque (combat_attack_combo encara a direita): sem espelho p/ preservar o chifre quebrado, o chefe à direita golpeia p/ longe do jogador; alternativa frontal rage_burst (mesma do especial)",
  "rage dor (hit_reaction 3/4-direita): idem, reação vira p/ a direita; alternativa frontal recovery",
  "rage derrota: pacote não tem defeat/happy/sleep do Rage (derrota = null, fallback de quem chama)",
  "rage idle/hover three_quarter: quadros quase frontais, sem direção legível — tratados como front, sem espelho",
  "normal/linhagem: nenhum grupo de costas; walk é frontal (anda p/ o espectador), run/attack encaram a direita",
];

/* ---------- fontes (data URI) com import dinâmico por forma ---------- */
const sources = {};          // chave -> data URI (só do que já carregou)
const loading = {};          // forma -> Promise
const MODULES = {
  normal: () => Promise.all([
    import("./sprites-vigia-normal.js?v=491"),
    import("./sprites-vigia-normal-extra.js?v=491")]),
  rage: () => Promise.all([
    import("./sprites-vigia-rage.js?v=491"),
    import("./sprites-vigia-rage-b.js?v=491"),
    import("./sprites-vigia-rage-extra.js?v=491")]),
  transformacao: () => Promise.all([
    import("./sprites-vigia-transformacao.js?v=491")]),
  forma1: () => Promise.all([import("./sprites-vigia-forma1.js?v=491")]),
  forma2: () => Promise.all([import("./sprites-vigia-forma2.js?v=491")]),
  forma3: () => Promise.all([import("./sprites-vigia-forma3.js?v=491")]),
  pedra: () => Promise.all([import("./sprites-vigia-pedra.js?v=491")]),
  eclosao: () => Promise.all([import("./sprites-vigia-eclosao.js?v=491")]),
  eclosao_generica: () => Promise.all([import("./sprites-pedra-generica.js?v=491")]),
};

export function vigiaSpriteSource(key) { return sources[key] || null; }
export function vigiaFormLoaded(form) { return !!loading[form]; }

export function ensureVigiaSprites(form) {
  if (!MODULES[form]) return Promise.resolve(false);
  if (!loading[form]) {
    loading[form] = MODULES[form]()
      .then(mods => { for (const m of mods) Object.assign(sources, m.SPRITES || {}); return true; })
      .catch(() => { delete loading[form]; return false; });
  }
  return loading[form];
}

function loadVigiaImage(key) {
  const src = sources[key];
  if (!src || typeof Image === "undefined") return null;
  const im = new Image();
  im.src = src;
  return im;
}

// Dois tocadores independentes: exploração (sala do chefe) e batalha.
export const createVigiaAnimator = () =>
  createFrameAnimator({ defs: VIGIA_DEFS, loadImage: loadVigiaImage });

// Estágio do jogador (0-3) -> forma/animação da linhagem pixel.
export const LINEAGE_FORMS = ["forma1", "forma2", "forma3", "normal"];
export const lineageFormForStage = stage => LINEAGE_FORMS[Math.max(0, Math.min(3, stage|0))];
export const lineageAnim = (stage, group) => {
  const form = lineageFormForStage(stage);
  return form === "normal" ? `normal:${group}` : `linhagem:${form}:${group}`;
};
export const STONE_SPRITE_KEY = "pedra/spectral_mystical_stone";
export const HATCH_FRAMES = Array.from({length:10},(_,i)=>`pedra/eclosao_${String(i+1).padStart(2,"0")}`);

// Estrutura reutilizável de eclosão (decisão do diretor 2026-12-30):
// cada boss tem pedra especial própria (cor/silhueta dele); monstros
// normais usam a genérica, cuja bola de luz vira o bebê no código.
export const HATCH_ANIMATIONS = {
  especial_vigia: { module: "eclosao", frames: HATCH_FRAMES, babyInFrames: true },
  generica: { module: "eclosao_generica", babyInFrames: false,
    frames: Array.from({length:10},(_,i)=>`pedra/generica_eclosao_${String(i+1).padStart(2,"0")}`) },
};
