// Vigia do Santuário — máquina de estados Normal -> Rage e recompensas.
// Lógica pura (sem DOM/localStorage): app.js persiste via transact().
// Regra aprovada (Prompt Mestre 2026-12-30): Rage é obrigatório; a
// vitória final só existe depois de derrotar a fase Rage; drop da
// Spectral Mystical Stone = 10%, uma rolagem por vitória definitiva.
import { STONE_DROP_CHANCE, STONE_ID } from "./rules.js?v=491";
import { getGuardianDungeonRewardReference, bossProgressOf,
  BOSS_FIRST_MULTIPLIER, BOSS_REPEAT_MULTIPLIER } from "./economy.js?v=491";

export const BOSS_STATES = [
  "NORMAL_ACTIVE", "NORMAL_DEFEATED", "TRANSFORMATION",
  "RAGE_ACTIVE", "FINAL_DEFEATED", "REWARD_RESOLVED",
];

// Recompensa definitiva: XP/ouro = referência normal da própria
// masmorra (economy.js) x10 na 1ª vitória, x3 nas posteriores (V45).
// Tabela de itens DEFINITIVA (V48, aprovada pelo proprietário):
// 1 pocao garantida + rolagens independentes pocao extra 50% (1-2,
// uniforme), fruta 30%, elixir 15%, pedra 10% — idêntica na 1ª e nas
// repetições; probabilidades nunca multiplicadas nem normalizadas.
export const BOSS_REWARD_CONFIG = {
  approved: { stoneDropChance: STONE_DROP_CHANCE,
    firstMultiplier: BOSS_FIRST_MULTIPLIER, repeatMultiplier: BOSS_REPEAT_MULTIPLIER },
  items: {
    guaranteedItems: [{ item: "pocao", min: 1, max: 1 }],
    randomItems: [
      { item: "pocao", chance: 0.5, min: 1, max: 2 },
      { item: "fruta", chance: 0.3, min: 1, max: 1 },
      { item: "elixir", chance: 0.15, min: 1, max: 1 },
    ],
  },
};

// Atributos da fase Rage: multiplicadores sobre a fase Normal.
// PROVISÓRIO de teste (diretor/auditoria definem o definitivo).
export const RAGE_STAT_MULT = { hp: 1, atk: 1.25, def: 1.1, spd: 1, provisional: true };

export function bossStateOf(battle) {
  if (!battle || !(battle.guardian || battle.enemyId === "guardiao_cripta")) return null;
  if (BOSS_STATES.includes(battle.bossState)) return battle.bossState;
  // Save antigo (v43-): só havia form normal/rage.
  return battle.form === "rage" ? "RAGE_ACTIVE" : "NORMAL_ACTIVE";
}

// Normaliza/migra o estado do chefe numa batalha (nova ou retomada).
// Nunca regride: transformação interrompida por reload retoma em
// TRANSFORMATION (apresentação pode reiniciar; lógica não volta).
export function normalizeBossBattle(battle) {
  if (!battle || !(battle.guardian || battle.enemyId === "guardiao_cripta")) return battle;
  battle.guardian = true;
  battle.bossState = bossStateOf(battle);
  battle.form = ["RAGE_ACTIVE", "FINAL_DEFEATED", "REWARD_RESOLVED"].includes(battle.bossState)
    ? "rage" : "normal";
  if (battle.bossState === "TRANSFORMATION") battle.form = "normal"; // vira rage ao concluir
  if (!Number.isFinite(battle.rageHpMax) || battle.rageHpMax <= 0)
    battle.rageHpMax = Math.max(1, Math.round((battle.maxHp || 1) * RAGE_STAT_MULT.hp));
  return battle;
}

// Dano fatal na fase Normal NÃO é vitória: entra em transformação.
// Retorna "transform" | "final" | null (sem efeito fora do chefe).
export function onBossHpDepleted(battle) {
  const st = bossStateOf(battle);
  if (!st || battle.hp > 0) return null;
  if (st === "NORMAL_ACTIVE") {
    battle.bossState = "NORMAL_DEFEATED";
    battle.busy = true; battle.phase = "player";
    return "transform";
  }
  if (st === "RAGE_ACTIVE") {
    battle.bossState = "FINAL_DEFEATED";
    battle.busy = true;
    return "final";
  }
  return null; // já transformando/resolvido: repetição sem efeito
}

export function beginTransformation(battle) {
  if (bossStateOf(battle) !== "NORMAL_DEFEATED") return false;
  battle.bossState = "TRANSFORMATION";
  battle.busy = true;
  return true;
}

// Conclui a transformação (transação persistida em app.js): mesma
// batalha/encounterId, atributos Rage, HP da 2ª fase, comandos livres.
export function completeTransformation(battle) {
  const st = bossStateOf(battle);
  if (st !== "TRANSFORMATION" && st !== "NORMAL_DEFEATED") return false;
  normalizeBossBattle(battle);
  battle.bossState = "RAGE_ACTIVE";
  battle.form = "rage";
  battle.maxHp = battle.rageHpMax;
  battle.hp = battle.rageHpMax;
  battle.atk = Math.max(1, Math.round(battle.atk * RAGE_STAT_MULT.atk));
  battle.def = Math.max(0, Math.round(battle.def * RAGE_STAT_MULT.def));
  battle.busy = false; battle.phase = "player";
  return true;
}

export const bossCommandsLocked = battle =>
  ["NORMAL_DEFEATED", "TRANSFORMATION", "FINAL_DEFEATED", "REWARD_RESOLVED"]
    .includes(bossStateOf(battle));

// Resolve recompensas UMA vez por encounterId, atomicamente sobre o
// estado (quem chama persiste na mesma transação; apresentação depois).
// rolls: { stone: number, items: number[] } capturados p/ retry idêntico.
// Pedra: sucesso sse roll < 0.10 (roll == 0.10 NÃO dropa).
export function resolveBossRewards(state, battle, rolls = {}, { forceStone = false, now = Date.now() } = {}) {
  if (!state || !battle) return { resolved: false, reason: "missing" };
  const encounterId = battle.encounterId;
  if (!encounterId) return { resolved: false, reason: "no-encounter" };
  const progress = bossProgressOf(state);
  if (progress.resolvedEncounterIds.includes(encounterId) ||
      progress.resolvedEncounters[encounterId] ||
      state.lastBossReward?.encounterId === encounterId)
    return { resolved: false, repeated: true,
      result: progress.resolvedEncounters[encounterId] ||
        state.lastBossReward?.result || null };
  if (bossStateOf(battle) !== "FINAL_DEFEATED")
    return { resolved: false, reason: "not-final" }; // Normal nunca recompensa
  const reference = getGuardianDungeonRewardReference();
  const firstVictory = !progress.firstVictoryClaimed;
  const multiplier = firstVictory ? BOSS_FIRST_MULTIPLIER : BOSS_REPEAT_MULTIPLIER;
  const coins = reference.coins * multiplier;
  const xp = reference.xp * multiplier;
  if (!state.inv || typeof state.inv !== "object") state.inv = {};
  const items = {};
  const grant = (item, n) => { if (n > 0) { items[item] = (items[item] || 0) + n; state.inv[item] = (state.inv[item] || 0) + n; } };
  const cfg = BOSS_REWARD_CONFIG.items;
  for (const row of cfg.guaranteedItems) grant(row.item, row.min);
  cfg.randomItems.forEach((row, i) => {
    const roll = rolls.items?.[i];
    if (typeof roll === "number" && roll < row.chance)
      grant(row.item, row.min + Math.floor((roll / row.chance) * (row.max - row.min + 1)));
  });
  const stoneRoll = typeof rolls.stone === "number" ? rolls.stone : null;
  const stone = forceStone || (stoneRoll !== null && stoneRoll < BOSS_REWARD_CONFIG.approved.stoneDropChance);
  if (stone) grant(STONE_ID, 1);
  state.coins = (state.coins || 0) + coins;
  progress.firstVictoryClaimed = true;
  if (firstVictory) progress.firstVictoryAt = now;
  progress.victories += 1;
  battle.bossState = "REWARD_RESOLVED";
  const result = { encounterId, coins, xp, items, stone, stoneRoll,
    firstVictory, multiplier, reference, victories: progress.victories };
  // V45.1: idempotência permanente — sem slice/janela móvel; o id e o
  // resultado ficam no registro durável na mesma escrita das recompensas.
  progress.resolvedEncounterIds.push(encounterId);
  progress.resolvedEncounters[encounterId] = result;
  state.lastBossReward = { encounterId, result };
  state.lastStoneDrop = { encounterId, dropped: stone }; // compat. v42
  return { resolved: true, result };
}
