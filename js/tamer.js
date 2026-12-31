// Tamers jogáveis (masculino/feminina) — arte pixel aprovada em
// 2026-12-31, 116 quadros por gênero. Sprites em módulos preguiçosos
// por gênero: só baixa o gênero escolhido, fora do boot/precache.
// Ressalvas aceitas pelo diretor: idle e andar frente/costas têm
// quadros quase cópias — compensados com balanço vertical de 1–2px
// no ritmo; escala já normalizada no corte dos quadros.
import { createFrameAnimator } from "./animacao.js?v=491";

export const TAMER_IDS = ["masculino", "feminina"];
export const TAMER_LABELS = { masculino: "Tamer (ele)", feminina: "Tamer (ela)" };
export function normalizeTamerChoice(v) {
  return TAMER_IDS.includes(v) ? v : "masculino"; // save antigo: default
}

const DIRS = ["frente", "costas", "esquerda", "direita"];
const seq = (prefix, n) =>
  Array.from({ length: n }, (_, i) => `${prefix}_${String(i + 1).padStart(2, "0")}`);

export function tamerDefs() {
  const defs = {};
  for (const d of DIRS) {
    defs[`idle-${d}`] = { frames: seq(`01-idle_${d}`, 4), fps: 3, loop: true, refHeight: 200 };
    defs[`andar-${d}`] = { frames: seq(`02-andar_${d}`, 6), fps: 8, loop: true, refHeight: 200 };
    defs[`correr-${d}`] = { frames: seq(`03-correr_${d}`, 6), fps: 11, loop: true, refHeight: 200 };
  }
  for (const a of ["pegar-item", "abrir-bau", "examinar"])
    defs[a] = { frames: seq(`04-interacao_${a}`, 4), fps: 6, loop: false, refHeight: 200, priority: 5 };
  for (const a of ["dano", "vitoria", "derrota"])
    defs[a] = { frames: seq(`05-emocoes_${a}`, 4), fps: 6, loop: false, refHeight: 200, priority: 5 };
  for (const a of ["invocar", "comandar", "reacao-magica"])
    defs[a] = { frames: seq(`06-magia_${a}`, 4), fps: 7, loop: false, refHeight: 200, priority: 5 };
  for (const a of ["frente-costas", "costas-frente", "esquerda-direita", "direita-esquerda"])
    defs[`virada-${a}`] = { frames: seq(`07-viradas_${a}`, 4), fps: 10, loop: false, refHeight: 200, priority: 4 };
  return defs;
}
export const TAMER_FRAME_COUNT = Object.values(tamerDefs())
  .reduce((n, d) => n + d.frames.length, 0); // 116

// Direção do jogo (vista 2.5D) -> direção das folhas do Tamer.
export function tamerDirFromFacing(facing) {
  return { frente: "frente", costas: "costas",
    frente34: "direita", "frente34-esq": "esquerda" }[facing] || "frente";
}
export function turnAnim(from, to) {
  const key = `virada-${from}-${to}`;
  return tamerDefs()[key] ? key : null;
}
// Balanço compensatório (px no canvas): idle respira devagar; andar
// frente/costas balança no ritmo do passo. Laterais já têm passo real.
export function tamerBobPx(action, dir, tSec, tileH = 60) {
  const amp = Math.max(1, Math.min(2, tileH * 0.03));
  if (action === "idle") return Math.abs(Math.sin(tSec * 2.2)) * amp;
  if (action === "andar" && (dir === "frente" || dir === "costas"))
    return Math.abs(Math.sin(tSec * 11)) * amp * 1.4;
  return 0;
}

const spriteCache = {};   // genero -> {chave: dataURI}
const loading = {};
export function ensureTamerSprites(genero) {
  const g = normalizeTamerChoice(genero);
  if (spriteCache[g]) return Promise.resolve(true);
  if (!loading[g]) {
    const parts = g === "feminina"
      ? [import("./sprites-tamer-feminina-a.js?v=491"), import("./sprites-tamer-feminina-b.js?v=491")]
      : [import("./sprites-tamer-masculino-a.js?v=491"), import("./sprites-tamer-masculino-b.js?v=491")];
    loading[g] = Promise.all(parts)
      .then(mods => { spriteCache[g] = Object.assign({}, ...mods.map(m => m.SPRITES)); return true; })
      .catch(() => { loading[g] = null; return false; });
  }
  return loading[g];
}
export function tamerSpritesLoaded(genero) {
  return !!spriteCache[normalizeTamerChoice(genero)];
}

// Um tocador por contexto (lar, masmorra, batalha) para não brigarem.
export function createTamerAnimator() {
  let genero = "masculino";
  const animator = createFrameAnimator({
    defs: tamerDefs(),
    cacheNamespace: () => genero, // V49.1: sem colisão entre gêneros
    loadImage: key => {
      const src = spriteCache[genero]?.[key];
      if (!src || typeof Image === "undefined") return null;
      const im = new Image(); im.src = src; return im;
    },
  });
  return {
    setGenero(g) { genero = normalizeTamerChoice(g); ensureTamerSprites(genero); },
    get genero() { return genero; },
    play(name, opts) { return animator.play(name, opts); },
    draw(ctx, x, baseY, targetH, opts) { return animator.draw(ctx, x, baseY, targetH, opts); },
    get currentName() { return animator.currentName; },
    get currentToken() { return animator.currentToken; },
  };
}

// V49.1: altura visual do Tamer como fração da altura da criatura
// (metas da spec, calibráveis): lar 50–60%, masmorra 55–65%,
// batalha 45–55%. Criatura é o foco; Tamer complementa.
export const TAMER_SCALE = { lar: 0.55, masmorra: 0.60, batalha: 0.50 };
export function tamerTargetHeight(contexto, creatureH) {
  return creatureH * (TAMER_SCALE[contexto] ?? TAMER_SCALE.lar);
}
