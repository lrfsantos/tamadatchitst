// Vigia do Santuário — registro de animações e carregamento preguiçoso.
//
// Os quadros aprovados (157 registros, branch auditoria-artes-cripta-lume,
// commit 32bf80a) vivem como PNG data URI (bytes idênticos aos aprovados)
// em módulos separados por forma, importados dinamicamente SÓ quando a
// forma aparece: normal (50+10), rage (38+38+11), transformação (10).
// Nada disso entra no carregamento inicial do jogo.
import { createFrameAnimator } from "./animacao.js?v=41";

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
      refHeight: 186, next: loop ? null : "normal:idle",
    };
  for (const [group, count, fps, loop, priority, flip] of RAGE_GROUPS)
    defs[`rage:${group}`] = {
      frames: frameKeys("rage", group, count), fps, loop, priority, flip,
      refHeight: 256, next: loop ? null : "rage:idle_breathing_three_quarter",
    };
  defs["transformacao"] = {
    frames: frameKeys("transformacao", "transformacao", 10),
    fps: 7, loop: false, priority: 100, flip: false, refHeight: 256, next: null,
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
    import("./sprites-vigia-normal.js?v=41"),
    import("./sprites-vigia-normal-extra.js?v=41")]),
  rage: () => Promise.all([
    import("./sprites-vigia-rage.js?v=41"),
    import("./sprites-vigia-rage-b.js?v=41"),
    import("./sprites-vigia-rage-extra.js?v=41")]),
  transformacao: () => Promise.all([
    import("./sprites-vigia-transformacao.js?v=41")]),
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
