// Regras puras da Fase 0 — sem DOM, sem localStorage, testáveis em Node.
import { SLEEP_DURATION_MS, MAX_ELAPSED_MS, OFFLINE_RATE, ITEMS, ENEMIES, LINES } from "./data.js?v=491";
import { enemyPoolForFloor as economyPool, bossProgressOf } from "./economy.js?v=491";
import { normalizeChest } from "./baus.js?v=491";
export { bossProgressOf };

export const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));

/* ---------- treino (item 1) ---------- */
let trainSeq = 0;
export function createTrainSession() {
  return { id: ++trainSeq, resolved: false };
}
export function trainGain(pos) {
  const dist = Math.abs(pos - 50);
  return dist <= 3 ? 3 : dist <= 8 ? 2 : dist <= 18 ? 1 : 0;
}
// Retorna o resultado uma única vez por sessão; cliques seguintes retornam null.
export function resolveTrain(session, pos, stat) {
  if (!session || session.resolved) return null;
  session.resolved = true;
  const gain = trainGain(pos);
  return { sessionId: session.id, stat, gain, xp: gain > 0 ? 6 + gain * 3 : 2 };
}
export function applyTrainResult(state, result) {
  if (!result) return false;
  state.energy = clamp(state.energy - 18);
  state.hunger = clamp(state.hunger - 10);
  state.bond = clamp(state.bond + 2);
  if (result.gain > 0) {
    if (result.stat === "hp") { state.maxHp += result.gain * 2; state.hp += result.gain * 2; }
    else state[result.stat] += result.gain;
  }
  return true;
}

/* ---------- recompensas / portal (itens 2 e 3) ---------- */
export function chestCoins(floor, hasCharm, rng = Math.random) {
  const base = 18 + Math.floor(rng() * 23); // 18..40
  return Math.round(base * (hasCharm ? 1.25 : 1) * (1 + floor * 0.12));
}
// Loot ÚNICO de baú (decisão definitiva 2026-12-31): comum, raro,
// lendário e secreto compartilham exatamente estas regras — por
// isso a função nem recebe categoria. Moedas chestCoins; 45% de
// item (poção/fruta 50/50); +5 XP. Não adicionar multiplicador/
// chance/XP por categoria sem nova decisão de design aprovada.
export const CHEST_ITEM_CHANCE = 0.45;
export const CHEST_XP = 5;
export function chestReward(floor, hasCharm, rng = Math.random) {
  const coins = chestCoins(floor, hasCharm, rng);
  const item = rng() < CHEST_ITEM_CHANCE ? (rng() < 0.5 ? "pocao" : "fruta") : null;
  return { coins, item, xp: CHEST_XP };
}
export function portalBonus(floor) { return 15 + floor * 5; }
// Bônus do portal uma única vez por andar: marca o andar e devolve o bônus,
// ou null se já foi resgatado.
export function claimPortal(dungeon) {
  if (!dungeon || dungeon.portalClaimed) return null;
  dungeon.portalClaimed = true;
  return portalBonus(dungeon.floor);
}
// Estado do andar salvo até cruzar o portal (inclusive recarregar a página).
export function serializeDungeonRun(dungeon, player, expedition=null) {
  if (expedition && expedition.schemaVersion===2) {
    const f=expedition.floors.find(x=>x.floor===expedition.currentFloor);
    if(f&&dungeon&&player){f.dungeon=dungeon;f.player=player;}
    return JSON.parse(JSON.stringify(expedition));
  }
  if (!dungeon || !player) return null;
  return JSON.parse(JSON.stringify({ dungeon, player }));
}
export function restoreDungeonRun(run) {
  if (!run || typeof run !== "object") return null;
  if (run.schemaVersion===2 && Array.isArray(run.floors)) {
    const f=run.floors.find(x=>x.floor===run.currentFloor);
    if(!f) return null;
    const inner=restoreDungeonRun({dungeon:f.dungeon,player:f.player});
    return inner ? {...inner, expedition:run} : null;
  }
  const { dungeon, player } = run;
  if (!dungeon || !player) return null;
  if (!Array.isArray(dungeon.grid) || !Array.isArray(dungeon.enemies) ||
      !Array.isArray(dungeon.chests) || !dungeon.start || !dungeon.exit) return null;
  if (typeof player.x !== "number" || typeof player.y !== "number") return null;
  if (typeof dungeon.portalClaimed !== "boolean") dungeon.portalClaimed = false;
  // Fase 1A: encontros são aleatórios e invisíveis. Inimigos visíveis de
  // saves antigos são descartados na migração (assets/dados preservados);
  // uma batalha antiga em andamento se recupera pelos campos do battleRun.
  dungeon.enemies = [];
  // Baús de save antigo sem category/orientation (ou inválidas)
  // normalizam p/ comum/frente sem tocar opened/posição/selo.
  for (const c of dungeon.chests) normalizeChest(c);
  return { dungeon, player };
}
export function canEnterFreshFloor(state) {
  if (state.hp <= 5) return { ok: false, reason: "hp" };
  if (state.energy < 10) return { ok: false, reason: "energy" };
  return { ok: true };
}

/* ---------- sono (item 4) ---------- */
export function isSleeping(state, now = Date.now()) {
  return !!(state.sleep && now < state.sleep.endsAt);
}
export function startSleep(state, now = Date.now(), durationMs = SLEEP_DURATION_MS) {
  if (state.sleep && now < state.sleep.endsAt) return false;
  state.sleep = { startedAt: now, endsAt: now + durationMs, applied: 0 };
  return true;
}
export function sleepRemainingMs(state, now = Date.now()) {
  return state.sleep ? Math.max(0, state.sleep.endsAt - now) : 0;
}
// Acordar antes: aplica a recuperação proporcional até agora e encerra o sono.
export function wakeUp(state, now = Date.now(), rng = Math.random) {
  const wasSleeping = !!state.sleep;
  applyElapsed(state, now, rng);
  state.sleep = null;
  return wasSleeping;
}

/* ---------- tempo / decaimento (item 5) ---------- */
// Mesma função para jogo aberto e fechado. Teto de 12h, relógio atrasado = 0,
// nunca mata (HP só sobe dormindo; necessidades param em 0).
export function applyElapsed(state, now = Date.now(), rng = Math.random, { offline = false } = {}) {
  if (typeof state.lastSeenAt !== "number") {
    state.lastSeenAt = now; // save antigo: começa a contar daqui, sem punir
    return { minutes: 0, woke: false };
  }
  const rawMs = now - state.lastSeenAt;
  if (rawMs <= 0) return { minutes: 0, woke: false }; // relógio atrasado
  const elapsedMs = Math.min(rawMs, MAX_ELAPSED_MS);
  const windowStart = now - elapsedMs;
  const mins = elapsedMs / 60000;

  // trecho dormindo dentro da janela
  let sleepMins = 0, woke = false;
  if (state.sleep) {
    const sStart = Math.max(state.sleep.startedAt, windowStart);
    const sEnd = Math.min(state.sleep.endsAt, now);
    if (sEnd > sStart) sleepMins = (sEnd - sStart) / 60000;
    // recuperação gradual proporcional ao progresso total do sono
    const total = state.sleep.endsAt - state.sleep.startedAt;
    const progress = total > 0
      ? clamp((Math.min(now, state.sleep.endsAt) - state.sleep.startedAt) / total, 0, 1)
      : 1;
    const prevApplied = state.sleep.applied || 0;
    const delta = Math.max(0, progress - prevApplied);
    if (delta > 0) {
      // Sono completo enche a energia: cada trecho fecha a fração
      // correspondente da distância até 100 (acordar antes = proporcional).
      const gapFraction = prevApplied >= 1 ? 1 : delta / (1 - prevApplied);
      state.energy = clamp(state.energy + (100 - state.energy) * gapFraction);
      state.hp = Math.min(state.maxHp, state.hp + Math.ceil(state.maxHp * 0.5) * delta);
      state.hunger = clamp(state.hunger - 10 * delta);
      state.sleep.applied = progress;
    }
    if (now >= state.sleep.endsAt) { state.sleep = null; woke = true; }
  }
  const awakeMins = Math.max(0, mins - sleepMins);
  // Com o jogo fechado, as necessidades andam a OFFLINE_RATE (0 = congeladas).
  // A recuperação do sono, acima, não é escalada: o sono completa fechado.
  const rate = offline ? OFFLINE_RATE : 1;
  const awakeNeedMins = awakeMins * rate;

  // Necessidades só andam acordado: dormindo não gera cocô, não suja,
  // não entristece e não gasta energia.
  state.hunger = clamp(state.hunger - awakeNeedMins * 0.6);
  state.happy = clamp(state.happy - awakeNeedMins * 0.4 -
    (state.poops > 0 || state.clean < 25 ? awakeNeedMins * 0.8 : 0));
  state.energy = clamp(state.energy + awakeNeedMins * 0.5);
  state.clean = clamp(state.clean - awakeNeedMins * (0.5 + (state.poops || 0) * 0.7));
  if ((state.poops || 0) < 3 && state.hunger > 35 &&
      rng() < 1 - Math.pow(0.95, awakeNeedMins)) state.poops = (state.poops || 0) + 1;

  state.lastSeenAt = now;
  return { minutes: mins, woke };
}

/* ---------- derrota / batalha salva (revisão da Fase 0) ---------- */
// Derrota (ou fuga): o jogador volta ao início do andar, nunca fica no tile do inimigo.
export function returnToFloorStart(dungeon, player) {
  if (!dungeon || !dungeon.start || !player) return false;
  player.x = dungeon.start.x; player.y = dungeon.start.y;
  player.px = dungeon.start.x; player.py = dungeon.start.y;
  return true;
}
// Batalha em andamento salva no save: recarregar retoma a mesma batalha,
// com o mesmo inimigo e HPs, em vez de deixar o jogador sair andando.
export const BATTLE_PHASES = ["player", "enemy-pending", "flee-pending"];
export function setBattlePhase(battle, phase) {
  if (!battle || !BATTLE_PHASES.includes(phase)) return false;
  battle.phase = phase;
  battle.busy = phase !== "player";
  return true;
}
// Consome a resposta pendente uma única vez: quem chama executa o ataque
// inimigo em seguida, já com a fase de volta ao jogador (sem ação extra
// nem resposta duplicada após recarregar).
export function claimEnemyTurn(battle) {
  if (!battle || battle.phase !== "enemy-pending") return false;
  battle.phase = "player";
  battle.busy = false;
  return true;
}
// Dano puro e determinístico com rng injetável (testes usam rng fixo).
export function battleDamage(atk, def, mult = 1, rng = Math.random) {
  const crit = rng() < 0.12;
  const raw = atk * mult * (0.85 + rng() * 0.35) * (crit ? 1.7 : 1);
  return { dmg: Math.max(1, Math.round(raw - def * 0.55)), crit };
}
// Golpe do jogador: aplica o dano real; vitória não agenda resposta.
export function applyPlayerAttack(battle, playerAtk, mult = 1, rng = Math.random) {
  const { dmg, crit } = battleDamage(playerAtk, battle.def, mult, rng);
  battle.hp -= dmg;
  const victory = battle.hp <= 0;
  if (victory) setBattlePhase(battle, "player");
  return { dmg, crit, victory };
}
// Resposta inimiga: consome a pendência e aplica o dano real uma única vez.
export function applyEnemyTurn(battle, player, rng = Math.random) {
  if (!battle || battle.hp <= 0) return { acted: false, victory: !!battle && battle.hp <= 0 };
  if (!claimEnemyTurn(battle)) return { acted: false };
  const { dmg, crit } = battleDamage(battle.atk, player.def, 1, rng);
  player.hp -= dmg;
  return { acted: true, dmg, crit, defeated: player.hp <= 0 };
}
export function serializeBattle(battle, dungeon) {
  if (!battle || !dungeon || !battle.foe) return null;
  const foeIndex = Array.isArray(dungeon.enemies) ? dungeon.enemies.indexOf(battle.foe) : -1;
  // Batalha de encontro aleatório não tem inimigo no mapa: persiste pelo
  // encounterId (batalha antiga restaurada, pelo enemyId). Sem índice e
  // sem identidade, não é batalha recuperável.
  if (foeIndex < 0 && !battle.encounterId && !battle.enemyId) return null;
  const { name, kind, colors, hp, maxHp, atk, def, spd, xp, coins, enemyId, enemyLevel = null, dungeonId = null, floor = null, region = null, rewardBase = null,
          encounterId = null, returnPos = null, guardian = false,
          bossState = null, rageHpMax = null } = battle;
  const form = battle.form === "rage" ? "rage" : "normal";
  const phase = BATTLE_PHASES.includes(battle.phase) ? battle.phase : "player";
  return JSON.parse(JSON.stringify({ foeIndex, name, kind, colors, hp, maxHp, atk, def, spd, xp, coins, enemyId, enemyLevel, dungeonId, floor, region, rewardBase, phase, encounterId, returnPos, guardian, form, bossState, rageHpMax }));
}
export function restoreBattle(saved, dungeon) {
  if (!saved || typeof saved !== "object" || !dungeon) return null;
  for (const k of ["hp", "maxHp", "atk", "def", "spd", "xp", "coins"])
    if (typeof saved[k] !== "number" || !Number.isFinite(saved[k])) return null;
  if (typeof saved.name !== "string" || typeof saved.kind !== "string") return null;
  let foe = Array.isArray(dungeon.enemies) ? dungeon.enemies[saved.foeIndex] : null;
  if (foe && !foe.alive) return null; // inimigo visível já vencido (save antigo)
  if (!foe) {
    // Encontro aleatório (ou batalha antiga cujo inimigo visível foi
    // migrado para fora do mapa): reconstrói o oponente pelos campos
    // persistidos, sem sortear outro inimigo.
    if (!saved.encounterId && !saved.enemyId) return null;
    foe = { alive: true, encounterId: saved.encounterId || null,
            kind: { id: saved.enemyId || null, name: saved.name, kind: saved.kind, colors: saved.colors } };
  }
  const returnPos = (saved.returnPos && typeof saved.returnPos.x === "number" &&
    typeof saved.returnPos.y === "number") ? saved.returnPos : null;
  // Saves antigos sem fase retomam no turno do jogador. Com resposta
  // inimiga pendente, retoma travada até ela ser executada uma vez.
  const phase = BATTLE_PHASES.includes(saved.phase) ? saved.phase : "player";
  return { ...saved, foe, returnPos, encounterId: saved.encounterId || null,
           form: saved.form === "rage" ? "rage" : "normal",
           shakeMine: 0, shakeFoe: 0, phase, busy: phase !== "player" };
}

/* ---------- Fase 1A: encontros aleatórios (pressão invisível) ---------- */
// Regras puras, sem DOM/localStorage, RNG injetável. A ordem de
// stepEncounter é a da especificação: proteção -> região segura ->
// incremento -> prioridade do evento especial -> sorteio único.
export const ENCOUNTER_PRESSURE_MAX = 100;
export const ENCOUNTER_INCREMENT = { normal: 8, dangerous: 12, safe: 0 };
export const POST_BATTLE_PROTECTION_STEPS = 4;
export const REGION_TYPES = ["normal", "dangerous", "safe", "boss_room"];

export function normalizeEncounter(enc) {
  const e = (enc && typeof enc === "object") ? enc : {};
  e.pressure = Number.isFinite(e.pressure) ? clamp(e.pressure, 0, ENCOUNTER_PRESSURE_MAX) : 0;
  e.protection = Number.isFinite(e.protection)
    ? Math.max(0, Math.min(POST_BATTLE_PROTECTION_STEPS, Math.floor(e.protection))) : 0;
  if (!e.pending || typeof e.pending !== "object" || typeof e.pending.id !== "string") e.pending = null;
  if (typeof e.lastResolvedId !== "string") e.lastResolvedId = null;
  // Pendente já resolvido (ex.: outra aba concluiu) nunca reprocessa.
  if (e.pending && e.pending.id === e.lastResolvedId) e.pending = null;
  return e;
}
export function encounterChance(pressure) {
  const p = Number.isFinite(pressure) ? clamp(pressure, 0, ENCOUNTER_PRESSURE_MAX) : 0;
  return Math.min(30, 2 + 0.28 * p); // porcentagem, sem arredondar
}
// Classificação lógica explícita apenas: sem configuração, "normal".
// Aceita dungeon.regionType, dungeon.regions como mapa "x,y"->tipo ou
// lista de {x,y,type}. Nunca infere pela aparência/dificuldade.
export function regionTypeAt(dungeon, x, y) {
  if (!dungeon) return "normal";
  let type = null;
  if (Array.isArray(dungeon.regions)) {
    const hit = dungeon.regions.find(r => r && r.x === x && r.y === y);
    type = hit && hit.type;
  } else if (dungeon.regions && typeof dungeon.regions === "object") {
    type = dungeon.regions[`${x},${y}`];
  }
  if (!REGION_TYPES.includes(type) && REGION_TYPES.includes(dungeon.regionType))
    type = dungeon.regionType;
  return REGION_TYPES.includes(type) ? type : "normal";
}
// Domínio dos Selos: encontros por distância, isolados do modelo de
// pressão legado dos andares 1 e 3. O primeiro sorteio ocorre após 60
// passos elegíveis; depois, 0,4% por passo elegível.
export const SEAL_ENCOUNTER_WARMUP_STEPS = 60;
export const SEAL_ENCOUNTER_CHANCE = 0.004;
export function normalizeEncounterDistance(value) {
  const state = value && typeof value === "object" ? value : {};
  state.stepsSinceEncounter = Number.isFinite(state.stepsSinceEncounter)
    ? Math.max(0, Math.floor(state.stepsSinceEncounter)) : 0;
  return state;
}
export function stepSealEncounterDistance(enc, distance, {
  region = "normal", special = false, transition = false, blocked = false,
} = {}, rng = Math.random) {
  normalizeEncounter(enc);
  normalizeEncounterDistance(distance);
  const type = REGION_TYPES.includes(region) ? region : "normal";
  if (blocked) return { encounter: false, rolled: false, reason: "blocked", steps: distance.stepsSinceEncounter };
  if (type === "boss_room") return { encounter: false, rolled: false, reason: "boss_room", steps: distance.stepsSinceEncounter };
  // Os quatro passos pós-batalha são consumidos exatamente como nos
  // outros andares, mas não incrementam nem zeram a distância acumulada.
  if (enc.protection > 0) {
    enc.protection = Math.max(0, enc.protection - 1);
    enc.pressure = 0;
    return { encounter: false, rolled: false, reason: "protection", steps: distance.stepsSinceEncounter };
  }
  if (type === "safe") return { encounter: false, rolled: false, reason: "safe", steps: distance.stepsSinceEncounter };
  if (transition) return { encounter: false, rolled: false, reason: "transition", steps: distance.stepsSinceEncounter };
  distance.stepsSinceEncounter++;
  if (distance.stepsSinceEncounter <= SEAL_ENCOUNTER_WARMUP_STEPS)
    return { encounter: false, rolled: false, reason: "warmup", steps: distance.stepsSinceEncounter };
  // Eventos especiais contam como deslocamento elegível, mas preservam
  // a prioridade visual do evento: nenhum sorteio no mesmo passo.
  if (special) return { encounter: false, rolled: false, reason: "special", steps: distance.stepsSinceEncounter };
  const roll = rng();
  const encounter = roll < SEAL_ENCOUNTER_CHANCE;
  if (encounter) {
    distance.stepsSinceEncounter = 0;
    enc.pressure = 0;
  }
  return { encounter, rolled: true, reason: encounter ? "encounter" : "none",
    chance: SEAL_ENCOUNTER_CHANCE, roll, steps: distance.stepsSinceEncounter };
}

// Um movimento válido (posição realmente mudou) por chamada.
// blocked=true: já existe encontro pendente/batalha — nada muda.
// Retorna {encounter, rolled, reason, chance?, roll?} e muta `enc`.
export function stepEncounter(enc, { region = "normal", special = false, blocked = false } = {}, rng = Math.random) {
  normalizeEncounter(enc);
  const type = REGION_TYPES.includes(region) ? region : "normal";
  if (blocked) return { encounter: false, rolled: false, reason: "blocked" };
  // Sala do chefe (regra absoluta): cancela ANTES de qualquer cálculo —
  // sem sorteio, sem consumir proteção/passos, sem alterar pressão.
  if (type === "boss_room") return { encounter: false, rolled: false, reason: "boss_room" };
  // Proteção pós-batalha: todo movimento válido consome 1, inclusive em
  // região segura ou tile especial; pressão fica em zero, sem sorteio.
  if (enc.protection > 0) {
    enc.protection = Math.max(0, enc.protection - 1);
    enc.pressure = 0;
    return { encounter: false, rolled: false, reason: "protection" };
  }
  if (type === "safe") {
    enc.pressure = 0;
    return { encounter: false, rolled: false, reason: "safe" };
  }
  enc.pressure = Math.min(ENCOUNTER_PRESSURE_MAX, enc.pressure + ENCOUNTER_INCREMENT[type]);
  // Evento especial (baú/portal) tem prioridade: pressão já atualizada,
  // mas nenhum sorteio neste movimento.
  if (special) return { encounter: false, rolled: false, reason: "special" };
  const chance = encounterChance(enc.pressure);
  const roll = rng(); // exatamente um sorteio por movimento elegível
  const encounter = roll * 100 < chance;
  if (encounter) enc.pressure = 0; // zera no disparo
  return { encounter, rolled: true, reason: encounter ? "encounter" : "none", chance, roll };
}
// Tabela de encontros: fonte única em economy.js (progressão fixa V45).
export function enemyPoolForFloor(floor, enemies = ENEMIES) {
  return economyPool(floor, enemies);
}
export function pickEncounterEnemy(floor, rng = Math.random, enemies = ENEMIES) {
  const pool = enemyPoolForFloor(floor, enemies);
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}
// Reivindica a resolução de um encontro exatamente uma vez. Na primeira
// vez: marca resolvido, limpa o pendente, zera pressão e arma a proteção
// de 4 movimentos (o chamador grava recompensas e isto na mesma escrita).
// Repetição do mesmo id retorna false sem tocar em nada.
// Confirma, no estado LIDO DE VOLTA do armazenamento, que o encontro
// pendente gravado é exatamente o pretendido: mesmo id, inimigo, posição
// de retorno, andar/região, molde da batalha, pressão zerada e nenhuma
// batalha iniciada ainda. Existir "algum pending" não basta.
export function verifyPersistedEncounter(stored, pending) {
  if (!stored || !pending || !stored.encounter) return false;
  const enc = stored.encounter, p = enc.pending;
  if (!p || p.id !== pending.id || p.enemyId !== pending.enemyId) return false;
  if (enc.pressure !== 0) return false;
  if (!p.returnPos || !pending.returnPos ||
      p.returnPos.x !== pending.returnPos.x || p.returnPos.y !== pending.returnPos.y) return false;
  if (p.floor !== pending.floor || p.region !== pending.region) return false;
  if (JSON.stringify(p.template || null) !== JSON.stringify(pending.template || null)) return false;
  if (stored.battleRun) return false; // batalha ainda não pode ter começado
  return true;
}
// Confirma, no estado lido de volta, que a resolução já está gravada:
// mesmo id resolvido, sem pendente, sem batalha, pressão zero e proteção
// de 4 movimentos armada uma única vez.
export function verifyPersistedResolution(stored, encounterId) {
  if (!stored || !encounterId || !stored.encounter) return false;
  const enc = stored.encounter;
  return enc.lastResolvedId === encounterId && !enc.pending &&
    enc.pressure === 0 && enc.protection === POST_BATTLE_PROTECTION_STEPS &&
    !stored.battleRun;
}
export function claimEncounterResolution(enc, encounterId) {
  normalizeEncounter(enc);
  if (encounterId && enc.lastResolvedId === encounterId) return false;
  if (encounterId) enc.lastResolvedId = encounterId;
  if (enc.pending && (!encounterId || enc.pending.id === encounterId)) enc.pending = null;
  enc.pressure = 0;
  enc.protection = POST_BATTLE_PROTECTION_STEPS;
  return true;
}

/* ---------- usar item do inventário ---------- */
// Poção/elixir/comida fora de batalha. Permanentes (brinquedo/amuleto) não são
// consumíveis. Sem efeito (vida/energia/fome já cheias) não consome o item.
export function applyItemUse(state, itemId) {
  const item = ITEMS[itemId];
  if (!item || !(state.inv && state.inv[itemId] > 0)) return { ok: false, reason: "missing" };
  if (item.use === "toy" || item.use === "charm" || item.use === "key" || item.keyItem) return { ok: false, reason: "permanent" };
  if (item.use === "heal" && state.hp >= state.maxHp) return { ok: false, reason: "full-hp" };
  if (item.use === "energy" && state.energy >= 100) return { ok: false, reason: "full-energy" };
  if (item.use === "food" && state.hunger >= 100) return { ok: false, reason: "full-hunger" };
  state.inv[itemId]--;
  if (state.inv[itemId] <= 0) delete state.inv[itemId];
  if (item.use === "heal") state.hp = Math.min(state.maxHp, state.hp + 40);
  else if (item.use === "energy") state.energy = 100;
  else if (item.use === "food") {
    state.hunger = clamp(state.hunger + (itemId === "bolo" ? 70 : 45));
    state.happy = clamp(state.happy + (itemId === "bolo" ? 25 : 8));
    state.bond = clamp(state.bond + 2);
    state.hp = Math.min(state.maxHp, state.hp + 4);
  }
  return { ok: true, itemId };
}

/* ---------- item-chave único (gema do Vigia) ---------- */
// Concede no máximo 1, para sempre: reentrada, reload, repetição de
// evento ou nova expedição nunca duplicam. Retorna true só na concessão.
export function grantKeyItemOnce(state, itemId) {
  if (!state || !itemId) return false;
  if (!state.inv || typeof state.inv !== "object") state.inv = {};
  if ((state.inv[itemId] || 0) > 0) return false;
  state.inv[itemId] = 1;
  return true;
}

/* ---------- Spectral Mystical Stone: drop + eclosão (v42) ---------- */
// Decisão do diretor 2026-12-30: loot de chance baixa ao derrotar o
// Vigia. Número PROVISÓRIO de teste (10%); diretor/auditoria definem.
export const STONE_DROP_CHANCE = 0.10;
export const STONE_ID = "gema_santuario"; // id antigo: compat. de save
// Rola uma vez por batalha resolvida: mesmo encounterId nunca rerola
// nem duplica (reload/2 abas/retry). Vitórias novas podem dropar de novo.
export function resolveStoneDrop(state, encounterId, roll, { force = false } = {}) {
  if (!state || !encounterId) return { dropped: false, repeated: false };
  if (state.lastStoneDrop?.encounterId === encounterId)
    return { dropped: !!state.lastStoneDrop.dropped, repeated: true };
  const dropped = force || (typeof roll === "number" && roll < STONE_DROP_CHANCE);
  state.lastStoneDrop = { encounterId, dropped };
  if (dropped) {
    if (!state.inv || typeof state.inv !== "object") state.inv = {};
    state.inv[STONE_ID] = (state.inv[STONE_ID] || 0) + 1;
  }
  return { dropped, repeated: false };
}
const MONSTER_CORE = ["lineId","name","stage","level","xp","hp","maxHp","atk","def","spd",
  "hunger","happy","energy","bond","clean","poops","sleep","pet"];
export const monsterCore = state => Object.fromEntries(MONSTER_CORE.map(k => [k, state[k]]));
// Eclosão: consome 1 pedra, guarda o monstro atual em S.roster e o bebê
// vira o monstro ativo (cuidado/treino/batalha normais). Sem pedra: nada.
// Quests prévias ainda não definidas: gancho documentado, liberado no teste.
export function hatchStone(state) {
  if (!state?.inv || !(state.inv[STONE_ID] > 0)) return { ok: false, reason: "missing" };
  const babyLine = LINES.find(l => l.id === "vigia_linhagem");
  state.inv[STONE_ID]--;
  if (state.inv[STONE_ID] <= 0) delete state.inv[STONE_ID];
  if (!Array.isArray(state.roster)) state.roster = [];
  state.roster.push(monsterCore(state));
  Object.assign(state, {
    lineId: babyLine.id, name: babyLine.stages[0].name, stage: 0, level: 1, xp: 0,
    hp: babyLine.base.hp, maxHp: babyLine.base.hp, atk: babyLine.base.atk,
    def: babyLine.base.def, spd: babyLine.base.spd,
    hunger: 80, happy: 85, energy: 90, bond: 25, clean: 100, poops: 0, sleep: null,
  });
  state.hatchedStone = (state.hatchedStone || 0) + 1;
  return { ok: true, name: state.name, rosterSize: state.roster.length };
}
// Troca o ativo com um guardado (admin/teste; sem inventar sistema de party).
export function swapRosterMonster(state, index = 0) {
  if (!Array.isArray(state?.roster) || !state.roster[index]) return { ok: false };
  const current = monsterCore(state);
  Object.assign(state, state.roster[index]);
  state.roster[index] = current;
  return { ok: true, name: state.name };
}
