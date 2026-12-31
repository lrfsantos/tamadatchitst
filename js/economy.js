// Progressão fixa do mundo + economia central (Prompt Mestre V45).
// O nível do jogador NUNCA entra nestas funções: nível/atributos/loot
// do inimigo vêm da configuração fixa da masmorra/andar/região.
// Fórmulas herdadas do comportamento existente (sem valores novos):
// escala por nível = 1 + (nível-1)*0.22 (era escala por andar; agora o
// nível fixo do andar é o próprio andar: 1, 2, 3 — números idênticos).
import { ENEMIES } from "./data.js?v=491";

export const LEVEL_SCALE_STEP = 0.22;
export const levelScale = level => 1 + (Math.max(1, level || 1) - 1) * LEVEL_SCALE_STEP;

// Registro central de progressão. Suporta faixa global, por andar, por
// região e exceção por encontro; só a masmorra do Vigia (nova + legada
// cripta_lume, mesmo chefe) está configurada — masmorras futuras não
// são inventadas. Faixas atuais são pontuais (min=max=andar) para
// preservar exatamente atributos/recompensas já existentes.
const floorsFixed = { 1: { minEnemyLevel: 1, maxEnemyLevel: 1 },
                      2: { minEnemyLevel: 2, maxEnemyLevel: 2 },
                      3: { minEnemyLevel: 3, maxEnemyLevel: 3 } };
export const WORLD_PROGRESSION = {
  masmorra_inicial: { dungeonId: "masmorra_inicial", floors: floorsFixed,
    regions: {}, encounters: {}, bossLevel: 3 },
  cripta_lume: { dungeonId: "cripta_lume", floors: floorsFixed,
    regions: {}, encounters: {}, bossLevel: 3 },
};
export const GUARDIAN_DUNGEON_ID = "masmorra_inicial";
export const GUARDIAN_ID = "guardiao_cripta";

// Resolve o nível fixo: exceção de encontro > região > andar > global.
// Dentro de uma faixa, o nível é determinístico pelo índice do inimigo
// na tabela (nunca pelo jogador, nunca re-sorteado em batalha retomada:
// quem cria o encontro persiste enemyLevel no pendente/template).
export function progressionFor({ dungeonId = GUARDIAN_DUNGEON_ID, floor = 1,
                                 region = "normal", enemyId = null } = {}) {
  const cfg = WORLD_PROGRESSION[dungeonId] || WORLD_PROGRESSION[GUARDIAN_DUNGEON_ID];
  const range = cfg.encounters?.[enemyId] || cfg.regions?.[region] ||
    cfg.floors?.[floor] || { minEnemyLevel: floor, maxEnemyLevel: floor };
  const min = Math.max(1, range.minEnemyLevel), max = Math.max(min, range.maxEnemyLevel);
  const idx = Math.max(0, ENEMIES.findIndex(e => e.id === enemyId));
  const level = min + (idx % (max - min + 1));
  return { dungeonId: cfg.dungeonId, floor, region, enemyId,
           minEnemyLevel: min, maxEnemyLevel: max, level };
}

// Pool de encontros existente por andar (tabela herdada): andares 1-2
// três tipos, 3-4 quatro, 5+ todos. Fonte única aqui; rules.js delega.
export function enemyPoolForFloor(floor, enemies = ENEMIES) {
  const n = Math.min(enemies.length, 2 + Math.ceil(Math.max(1, floor || 1) / 2));
  return enemies.slice(0, n);
}

// Recompensa normal canônica. XP = round(xpBase * escala(nível)).
// Ouro-base determinístico = round(ponto médio da faixa * escala);
// a faixa rolável vai separada em coinsRange. Amuleto NÃO entra aqui
// (é bônus do jogador, aplicado uma vez na rolagem do encontro).
export function getNormalMonsterReward(enemyId, enemyLevel, dungeonId = GUARDIAN_DUNGEON_ID, floor = enemyLevel) {
  const base = ENEMIES.find(e => e.id === enemyId);
  if (!base) return null;
  const scale = levelScale(enemyLevel);
  return {
    enemyId, enemyLevel, dungeonId, floor, category: "normal",
    xp: Math.round(base.xp * scale),
    coins: Math.round(((base.coins[0] + base.coins[1]) / 2) * scale),
    coinsRange: [Math.round(base.coins[0] * scale), Math.round(base.coins[1] * scale)],
    items: [{ item: "fruta", chance: 0.3, min: 1, max: 1 }], // drop normal existente
    source: "normal-monster",
  };
}

// Molde de batalha de monstro normal: atributos e recompensa pelo nível
// fixo. Ouro rolado na faixa existente; amuleto +25% uma única vez.
export function buildNormalEnemyTemplate(base, { dungeonId = GUARDIAN_DUNGEON_ID,
    floor = 1, region = "normal", rng = Math.random, hasCharm = false } = {}) {
  const prog = progressionFor({ dungeonId, floor, region, enemyId: base.id });
  const scale = levelScale(prog.level);
  const reward = getNormalMonsterReward(base.id, prog.level, prog.dungeonId, floor);
  const rolled = base.coins[0] + Math.floor(rng() * (base.coins[1] - base.coins[0] + 1));
  return {
    name: base.name, kind: base.kind, colors: base.colors, enemyId: base.id,
    enemyLevel: prog.level, dungeonId: prog.dungeonId, floor, region,
    hp: Math.round(base.hp * scale), maxHp: Math.round(base.hp * scale),
    atk: Math.round(base.atk * scale), def: base.def, spd: base.spd,
    xp: reward.xp,
    coins: Math.round(rolled * scale * (hasCharm ? 1.25 : 1)),
    rewardBase: reward, phase: "player",
  };
}

// Vigia: configuração própria, sem depender de ENEMIES (antes usava o
// último da tabela, Raposombra). Números preservam o template atual:
// HP 68, ATK 14, DEF 5, SPD 12, nível fixo 3. Rage multiplica em boss.js.
export const GUARDIAN_CONFIG = {
  id: GUARDIAN_ID, name: "Vigia do Santuário", dungeonId: GUARDIAN_DUNGEON_ID,
  level: 3, hp: 68, atk: 14, def: 5, spd: 12,
  colors: { body: "#1e222b", belly: "#14171f", accent: "#6ce5e8", eye: "#6ce5e8" },
};
export function guardianTemplate() {
  const c = GUARDIAN_CONFIG;
  return { name: c.name, kind: "vigia", colors: { ...c.colors }, enemyId: c.id,
    guardian: true, form: "normal", enemyLevel: c.level, dungeonId: c.dungeonId,
    floor: 3, region: "boss_room",
    hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def, spd: c.spd,
    xp: 0, coins: 0, // recompensa só via resolveBossRewards (10x/3x)
    bossState: "NORMAL_ACTIVE", rageHpMax: c.hp, phase: "player" };
}

// Referência econômica ÚNICA do Vigia: média (arredondada uma vez) da
// recompensa-base dos monstros normais elegíveis no andar do chefe
// (andar 3, nível fixo 3, pool existente de 4). Não consulta o jogador.
// XP: (20+23+26+35)/4 = 26. Ouro: (14+17+22+29)/4 = 20,5 -> 21.
export function getGuardianDungeonRewardReference() {
  const cfg = WORLD_PROGRESSION[GUARDIAN_DUNGEON_ID];
  const floor = 3, level = cfg.floors[floor].minEnemyLevel;
  const pool = enemyPoolForFloor(floor);
  const rewards = pool.map(e => getNormalMonsterReward(e.id, level, GUARDIAN_DUNGEON_ID, floor));
  const avg = k => Math.round(rewards.reduce((a, r) => a + r[k], 0) / rewards.length);
  return { dungeonId: GUARDIAN_DUNGEON_ID, floor, referenceLevel: level,
    enemyIds: pool.map(e => e.id), xp: avg("xp"), coins: avg("coins"),
    method: "media da recompensa-base dos monstros normais do andar do chefe, arredondada uma vez",
    source: "guardian-dungeon-reference" };
}

export const BOSS_FIRST_MULTIPLIER = 10;
export const BOSS_REPEAT_MULTIPLIER = 3;

// Progresso permanente do chefe + migração de save antigo.
// Evidências históricas de vitória anterior: lastBossReward, conclusão
// da expedição, pedra no inventário/eclodida ou linhagem do Vigia no
// roster/ativa. Sem evidência: primeira vitória disponível UMA vez e
// depois persiste — ambiguidade documentada no relatório v45.
export function bossProgressOf(state) {
  if (!state || typeof state !== "object") return null;
  if (!state.bossProgress || typeof state.bossProgress !== "object") state.bossProgress = {};
  let p = state.bossProgress[GUARDIAN_ID];
  if (!p || typeof p !== "object") {
    const run = state.dungeonRun;
    const evidence = !!(state.lastBossReward?.encounterId ||
      run?.rewards?.completionClaimed || run?.boss?.status === "defeated" ||
      run?.objective?.status === "completed" ||
      (state.inv && state.inv.gema_santuario > 0) || state.hatchedStone > 0 ||
      state.lineId === "vigia_linhagem" ||
      (Array.isArray(state.roster) && state.roster.some(m => m?.lineId === "vigia_linhagem")));
    p = { firstVictoryClaimed: evidence, firstVictoryAt: null,
          victories: evidence ? 1 : 0, resolvedEncounterIds: [],
          resolvedEncounters: {},
          migratedFromLegacy: true, migrationEvidence: evidence };
    state.bossProgress[GUARDIAN_ID] = p;
  }
  p.firstVictoryClaimed = !!p.firstVictoryClaimed;
  p.victories = Number.isFinite(p.victories) ? Math.max(0, Math.floor(p.victories)) : 0;
  // V45.1: registro PERMANENTE de resoluções do chefe (sem janela
  // móvel): ids nunca são descartados; resolvedEncounters guarda o
  // resultado por encounterId p/ retry estável. Migração: ids antigos
  // da lista (<=50) e lastBossReward entram no registro; resultados
  // desconhecidos de ids migrados ficam marcados, nunca re-concedidos.
  if (!Array.isArray(p.resolvedEncounterIds)) p.resolvedEncounterIds = [];
  if (!p.resolvedEncounters || typeof p.resolvedEncounters !== "object" ||
      Array.isArray(p.resolvedEncounters)) p.resolvedEncounters = {};
  const seen = new Set();
  p.resolvedEncounterIds = p.resolvedEncounterIds.filter(id =>
    typeof id === "string" && id && !seen.has(id) && seen.add(id));
  for (const id of Object.keys(p.resolvedEncounters))
    if (!seen.has(id)) { seen.add(id); p.resolvedEncounterIds.push(id); }
  const last = state.lastBossReward;
  if (last?.encounterId && !seen.has(last.encounterId)) {
    p.resolvedEncounterIds.push(last.encounterId); seen.add(last.encounterId);
  }
  if (last?.encounterId && last.result &&
      !p.resolvedEncounters[last.encounterId])
    p.resolvedEncounters[last.encounterId] = last.result;
  for (const id of p.resolvedEncounterIds)
    if (!p.resolvedEncounters[id])
      p.resolvedEncounters[id] = { encounterId: id, migrated: true };
  return p;
}
