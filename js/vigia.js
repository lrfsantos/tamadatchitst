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
import { createFrameAnimator } from "./animacao.js?v=49";

export const VIGIA_ID = "guardiao_cripta"; // id interno antigo: compat. de save
export const VIGIA_NAME = "Vigia do Santuário";
export const VIGIA_FORMS = ["normal", "rage"];

// [grupo, quadros, fps, loop, prioridade, espelhar-na-batalha]
// Espelhar só grupos direcionais (ataque/deslocamento desenhados para a
// direita): o Vigia fica à direita e precisa encarar o jogador à
// esquerda. Grupos frontais NÃO espelham, para não trocar o lado do
// chifre quebrado do Rage. Tradeoff documentado no relatório v41.
const NORMAL_GROUPS = [
  ["idle", 4, 6, true, 0, false],
  ["walk", 4, 8, true, 1, true],
  ["run", 4, 10, true, 1, true],
  ["attack", 5, 10, false, 5, true],
  ["hit", 3, 10, false, 4, true],
  ["hurt", 4, 8, false, 4, true],
  ["happy", 4, 6, true, 2, false],
  ["affection", 4, 6, true, 2, false],
  ["sleep", 5, 3, true, 1, false],
  ["wake", 4, 6, false, 2, false],
  ["victory", 4, 7, false, 6, false],
  ["defeat", 5, 5, false, 6, false],
];
const RAGE_GROUPS = [
  ["idle_breathing_front", 5, 6, true, 0, false],
  ["idle_breathing_three_quarter", 5, 6, true, 0, false],
  ["floating_hover_front", 5, 6, true, 1, false],
  ["floating_hover_three_quarter", 5, 6, true, 1, false],
  ["energy_pulse_front", 5, 7, true, 2, false],
  ["energy_pulse_three_quarter", 5, 7, true, 2, false],
  ["locomotion", 6, 9, true, 1, true],
  ["spectral_glide", 6, 9, true, 1, true],
  ["dash", 6, 12, false, 5, true],
  ["dodge", 6, 10, false, 5, true],
  ["combat_attack_combo", 6, 11, false, 5, true],
  ["rage_burst", 6, 9, false, 6, false],
  ["hit_reaction", 5, 10, false, 4, true],
  ["recovery", 5, 7, false, 3, false],
];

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
  for (const [group, count, fps, loop, priority, flip] of NORMAL_GROUPS)
    defs[`normal:${group}`] = {
      frames: frameKeys("normal", group, count), fps, loop, priority, flip,
      faces: flip ? "right" : "front", // direcional p/ direita; frontal não espelha
      refHeight: 160, next: loop ? null : "normal:idle",
    };
  for (const [group, count, fps, loop, priority, flip] of RAGE_GROUPS)
    defs[`rage:${group}`] = {
      frames: frameKeys("rage", group, count), fps, loop, priority, flip,
      faces: flip ? "right" : "front",
      refHeight: 160, next: loop ? null : "rage:idle_breathing_three_quarter",
    };
  // Linhagem jogável (formas 1-3 pixel; forma 4 = normal acima).
  const LINEAGE = [["forma1",132],["forma2",144],["forma3",144]];
  for (const [form, refHeight] of LINEAGE)
    for (const [group, count, fps, loop, priority, flip] of NORMAL_GROUPS)
      defs[`linhagem:${form}:${group}`] = {
        frames: Array.from({length: count}, (_, i) =>
          `linhagem/${form}/animacoes/${group}_${String(i+1).padStart(2,"0")}`),
        fps, loop, priority, flip, faces: flip ? "right" : "front", refHeight,
        next: loop ? null : `linhagem:${form}:idle`,
      };
  for (const [form] of LINEAGE) {
    defs[`linhagem:${form}:defeat`].next = null;
    defs[`linhagem:${form}:victory`].next = null;
  }
  defs["transformacao"] = {
    frames: frameKeys("transformacao", "transformacao", 10),
    fps: 7, loop: false, priority: 100, flip: false, refHeight: 160, next: null,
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
    dor: "rage:hit_reaction", feliz: "rage:energy_pulse_three_quarter",
    derrota: null, fuga: "rage:dash",
  },
};
export const vigiaBattleAnim = (form, state) =>
  (VIGIA_BATTLE_ANIM[form] || VIGIA_BATTLE_ANIM.normal)[state] ?? null;
export const vigiaIdleAnim = form =>
  form === "rage" ? "rage:idle_breathing_front" : "normal:idle";

/* ---------- fontes (data URI) com import dinâmico por forma ---------- */
const sources = {};          // chave -> data URI (só do que já carregou)
const loading = {};          // forma -> Promise
const MODULES = {
  normal: () => Promise.all([
    import("./sprites-vigia-normal.js?v=49"),
    import("./sprites-vigia-normal-extra.js?v=49")]),
  rage: () => Promise.all([
    import("./sprites-vigia-rage.js?v=49"),
    import("./sprites-vigia-rage-b.js?v=49"),
    import("./sprites-vigia-rage-extra.js?v=49")]),
  transformacao: () => Promise.all([
    import("./sprites-vigia-transformacao.js?v=49")]),
  forma1: () => Promise.all([import("./sprites-vigia-forma1.js?v=49")]),
  forma2: () => Promise.all([import("./sprites-vigia-forma2.js?v=49")]),
  forma3: () => Promise.all([import("./sprites-vigia-forma3.js?v=49")]),
  pedra: () => Promise.all([import("./sprites-vigia-pedra.js?v=49")]),
  eclosao: () => Promise.all([import("./sprites-vigia-eclosao.js?v=49")]),
  eclosao_generica: () => Promise.all([import("./sprites-pedra-generica.js?v=49")]),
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
