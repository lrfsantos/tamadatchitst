// Regras puras da Fase 0 — sem DOM, sem localStorage, testáveis em Node.
import { SLEEP_DURATION_MS, MAX_ELAPSED_MS, OFFLINE_RATE, ITEMS } from "./data.js?v=21";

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
export function portalBonus(floor) { return 15 + floor * 5; }
// Bônus do portal uma única vez por andar: marca o andar e devolve o bônus,
// ou null se já foi resgatado.
export function claimPortal(dungeon) {
  if (!dungeon || dungeon.portalClaimed) return null;
  dungeon.portalClaimed = true;
  return portalBonus(dungeon.floor);
}
// Estado do andar salvo até cruzar o portal (inclusive recarregar a página).
export function serializeDungeonRun(dungeon, player) {
  if (!dungeon || !player) return null;
  return JSON.parse(JSON.stringify({ dungeon, player }));
}
export function restoreDungeonRun(run) {
  if (!run || typeof run !== "object") return null;
  const { dungeon, player } = run;
  if (!dungeon || !player) return null;
  if (!Array.isArray(dungeon.grid) || !Array.isArray(dungeon.enemies) ||
      !Array.isArray(dungeon.chests) || !dungeon.start || !dungeon.exit) return null;
  if (typeof player.x !== "number" || typeof player.y !== "number") return null;
  if (typeof dungeon.portalClaimed !== "boolean") dungeon.portalClaimed = false;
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
  const foeIndex = dungeon.enemies.indexOf(battle.foe);
  if (foeIndex < 0) return null;
  const { name, kind, colors, hp, maxHp, atk, def, spd, xp, coins, enemyId } = battle;
  const phase = BATTLE_PHASES.includes(battle.phase) ? battle.phase : "player";
  return JSON.parse(JSON.stringify({ foeIndex, name, kind, colors, hp, maxHp, atk, def, spd, xp, coins, enemyId, phase }));
}
export function restoreBattle(saved, dungeon) {
  if (!saved || typeof saved !== "object" || !dungeon) return null;
  const foe = dungeon.enemies[saved.foeIndex];
  if (!foe || !foe.alive) return null;
  for (const k of ["hp", "maxHp", "atk", "def", "spd", "xp", "coins"])
    if (typeof saved[k] !== "number" || !Number.isFinite(saved[k])) return null;
  if (typeof saved.name !== "string" || typeof saved.kind !== "string") return null;
  // Saves antigos sem fase retomam no turno do jogador. Com resposta
  // inimiga pendente, retoma travada até ela ser executada uma vez.
  const phase = BATTLE_PHASES.includes(saved.phase) ? saved.phase : "player";
  return { ...saved, foe, shakeMine: 0, shakeFoe: 0, phase, busy: phase !== "player" };
}

/* ---------- usar item do inventário ---------- */
// Poção/elixir/comida fora de batalha. Permanentes (brinquedo/amuleto) não são
// consumíveis. Sem efeito (vida/energia/fome já cheias) não consome o item.
export function applyItemUse(state, itemId) {
  const item = ITEMS[itemId];
  if (!item || !(state.inv && state.inv[itemId] > 0)) return { ok: false, reason: "missing" };
  if (item.use === "toy" || item.use === "charm") return { ok: false, reason: "permanent" };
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
