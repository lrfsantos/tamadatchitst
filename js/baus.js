// Baús por raridade (spec 2026-12-31): categoria + orientação no
// registro do baú, reutilizando interação/abertura/persistência/
// idempotência existentes. DECISÃO DEFINITIVA (2026-12-31): loot
// atual IDÊNTICO para todas as categorias — sem multiplicador,
// chance ou XP por categoria (rules.js chestReward, sem parâmetro
// de categoria). Categoria é identidade visual/dados; a raridade
// de ITENS é sistema futuro conceitual, sem valores definidos.
export const CHEST_CATEGORIES = {
  comum:    { id: "comum",    name: "Baú Comum",    glow: "#ffe9a3" },
  raro:     { id: "raro",     name: "Baú Raro",     glow: "#7fe7f2" },
  lendario: { id: "lendario", name: "Baú Lendário", glow: "#e8c8ff" },
  secreto:  { id: "secreto",  name: "Baú Secreto",  glow: "#c99aff" },
};
// Orientações da folha aprovada (6 por categoria, fechado/aberto):
// nenhum espelhamento — cada vista é arte própria, assimetrias
// (fechadura, dobradiças, ornamentos) preservadas.
export const CHEST_ORIENTATIONS = [
  "frente", "costas", "esquerda", "direita", "frente34-dir", "frente34-esq",
];
// Hierarquia conceitual p/ o futuro sistema de raridade de itens
// (secreto > lendário > raro > comum em probabilidade). Só ordem:
// nenhum percentual/tabela existe ou deve ser inventado aqui.
export const CHEST_RARITY_ORDER = ["comum", "raro", "lendario", "secreto"];
export const DEFAULT_CHEST_CATEGORY = "comum";
export const DEFAULT_CHEST_ORIENTATION = "frente";

// Baú antigo (save/geração anterior, sem category) = comum.
export function chestCategory(chest) {
  return CHEST_CATEGORIES[chest?.category] ? chest.category : DEFAULT_CHEST_CATEGORY;
}
export function chestOrientation(chest) {
  return CHEST_ORIENTATIONS.includes(chest?.orientation)
    ? chest.orientation : DEFAULT_CHEST_ORIENTATION;
}
export function chestSpriteKey(chest, opened = !!chest?.opened) {
  return `bau_${chestCategory(chest)}_${chestOrientation(chest)}_${opened ? "aberto" : "fechado"}`;
}
export function chestName(chest) {
  return CHEST_CATEGORIES[chestCategory(chest)].name;
}
// Normaliza um registro de baú sem apagar nada: garante category/
// orientation válidas (default comum/frente) e preserva id/posição/
// opened/lockedUntil/zone. Retorna o próprio objeto.
export function normalizeChest(chest) {
  if (!chest || typeof chest !== "object") return chest;
  chest.category = chestCategory(chest);
  chest.orientation = chestOrientation(chest);
  return chest;
}

// Abertura uma única vez: marca opened/openedAt e retorna true só
// na primeira chamada; reinteração/retry/chamada simultânea sobre o
// mesmo registro retorna false e não concede recompensa de novo.
// (A serialização entre abas continua sendo o transact do app.)
export function claimChest(chest, now = Date.now()) {
  if (!chest || chest.opened) return false;
  chest.opened = true; chest.openedAt = now;
  return true;
}
