// Umbra Pals — lógica principal (pet virtual + masmorra + batalha + lojinha).
import { LINES, ENEMIES, ITEMS, PREMIUM, EVOLVE_LEVELS, SAVE_KEY } from "./data.js?v=29";
import { drawMonster, drawHomeScene, drawPoop, drawSprite, drawArena, bgScale, OW_BY_KIND, BT_BY_ENEMY, FLOAT_KINDS, FLOAT_ENEMIES, iconUri } from "./art.js?v=29";
import { generateDungeon, isWalkable, drawDungeon } from "./dungeon.js?v=29";
import {
  createTrainSession, resolveTrain, applyTrainResult,
  chestCoins, claimPortal, serializeDungeonRun, restoreDungeonRun, canEnterFreshFloor,
  isSleeping, startSleep, wakeUp, sleepRemainingMs, applyElapsed,
  returnToFloorStart, serializeBattle, restoreBattle, applyItemUse,
  setBattlePhase, applyPlayerAttack, applyEnemyTurn,
  normalizeEncounter, regionTypeAt, stepEncounter, pickEncounterEnemy,
  claimEncounterResolution, verifyPersistedEncounter, verifyPersistedResolution,
} from "./rules.js?v=29";

const $ = s => document.querySelector(s);
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
// ícones próprios da artista (emoji muda por aparelho); fallback: texto vazio
const ico = (key, cls = "ico-img") => { const u = iconUri(key); return u ? `<img class="${cls}" src="${u}" alt="" aria-hidden="true">` : ""; };
const ITEM_ICON = { fruta: "icon_item_fruta", bolo: "icon_item_bolo", pocao: "icon_item_pocao", elixir: "icon_item_elixir", novelo: "icon_item_novelo", amuleto: "icon_item_amuleto" };
const itemIco = id => ico(ITEM_ICON[id]) || ITEMS[id].icon;

let S = null;            // estado salvo
let mood = "ok", moodUntil = 0;
let pose = null, poseUntil = 0;
let particles = [];
let dungeon = null, player = null, enemyArts = [], inBattle = false, battle = null;
let lastTick = 0;

/* Logs espelhados entre abas: as últimas linhas vivem no save (S.logs),
   então quem adota o estado de outra aba renderiza o mesmo log. Adotar
   continua sendo leitura — renderizar não grava nem gera revisão. */
const LOG_LIMIT = 30;
function normalizeLogs(state = S) {
  if (!state) return { dungeon: [], battle: [] };
  if (!state.logs || typeof state.logs !== "object") state.logs = {};
  for (const kind of ["dungeon", "battle"]) {
    const lines = Array.isArray(state.logs[kind]) ? state.logs[kind] : [];
    state.logs[kind] = lines.filter(x => typeof x === "string").slice(-LOG_LIMIT);
  }
  return state.logs;
}
const escapeLog = msg => String(msg).replace(/[&<>"']/g,
  c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function renderLog(kind) {
  const el = $(kind === "battle" ? "#battle-log" : "#dungeon-log");
  if (!el) return;
  el.innerHTML = normalizeLogs()[kind].map(m => `<p>${escapeLog(m)}</p>`).join("");
  el.scrollTop = el.scrollHeight;
}
function renderLogs() { renderLog("dungeon"); renderLog("battle"); }
function appendLog(kind, msg) {
  if (!S) return;
  const logs = normalizeLogs();
  logs[kind].push(String(msg));
  logs[kind] = logs[kind].slice(-LOG_LIMIT);
  renderLog(kind);
}
function clearLog(kind) {
  if (!S) return;
  normalizeLogs()[kind] = [];
  renderLog(kind);
}
function dlog(msg) { appendLog("dungeon", msg); }
function blog(msg) { appendLog("battle", msg); }

function line() { return LINES.find(l => l.id === S.lineId); }
function species() { return line().stages[S.stage]; }
function monsterArt() { const l = line(); return { kind: l.kind, colors: l.colors, stage: S.stage }; }
function xpNeed(level) { return 40 + level * 30; }

function newGame(lineId, name) {
  const l = LINES.find(x => x.id === lineId);
  return {
    v: 1, lineId, name: name || l.stages[0].name, stage: 0,
    level: 1, xp: 0, coins: 60,
    hp: l.base.hp, maxHp: l.base.hp, atk: l.base.atk, def: l.base.def, spd: l.base.spd,
    hunger: 80, happy: 70, energy: 90, bond: 10, clean: 85, poops: 0,
    inv: { fruta: 3, pocao: 2 },
    floor: 1, wins: 0, chestsOpened: 0,
    sleep: null, lastSeenAt: Date.now(), dungeonRun: null, battleRun: null,
    logs: { dungeon: [], battle: [] }, pet: { day: "", count: 0 },
    encounter: { pressure: 0, protection: 0, pending: null, lastResolvedId: null },
  };
}
/* Outra aba/instância do jogo aberta (comum no celular) salvava a cada
   segundo por cima do estado novo e apagava o battleRun: a batalha
   "cancelava" ao sair e voltar. Cada save leva revisão + instância;
   quem está velho adota o estado novo em vez de sobrescrever. */
const INSTANCE_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);
let lastRev = 0, adopting = false;
/* Persistência do encontro/resolução não confirmada (setItem falhou):
   o estado fica em memória, a movimentação bloqueia e tentar andar de
   novo repete a gravação do MESMO encontro/resolução — sem novo sorteio,
   sem outro id/inimigo e sem consumir o movimento que disparou. */
let persistBlocked = null; // { kind: "encounter" | "resolution", id }
function peekStored() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const s = raw ? JSON.parse(raw) : null;
    return (s && LINES.some(l => l.id === s.lineId)) ? s : null;
  } catch { return null; }
}
function newerFromOther(stored) {
  return !!(stored && stored._instance && stored._instance !== INSTANCE_ID &&
    (stored._rev || 0) > lastRev);
}
function adoptStored(stored) {
  adopting = true;
  try {
  persistBlocked = null; // estado remoto mais novo prevalece sobre o bloqueio local
  S = stored; lastRev = stored._rev || 0;
  if (typeof S.clean !== "number") S.clean = 85;
  if (typeof S.poops !== "number") S.poops = 0;
  if (!("sleep" in S)) S.sleep = null;
  if (!("dungeonRun" in S)) S.dungeonRun = null;
  if (!("battleRun" in S)) S.battleRun = null;
  if (!S.pet || typeof S.pet !== "object") S.pet = { day: "", count: 0 };
  S.encounter = normalizeEncounter(S.encounter);
  normalizeLogs(S);
  const restored = restoreDungeonRun(S.dungeonRun);
  dungeon = restored ? restored.dungeon : null;
  player = restored ? restored.player : null;
  enemyArts = []; // Fase 1A: sem inimigos visíveis
  inBattle = false; battle = null;
  $("#battle-modal").classList.add("hidden");
  showGame(false);
  renderLogs();
  const savedBattle = dungeon ? restoreBattle(S.battleRun, dungeon) : null;
  if (savedBattle) { switchTab("dungeon"); startBattle(savedBattle.foe, savedBattle); }
  else if (!recoverPendingEncounter()) render();
  } finally {
    // Adotar é leitura, não alteração local: mesmo se a reconstrução
    // falhar, a flag não pode ficar presa bloqueando saves legítimos.
    adopting = false;
  }
}
function syncFromStorage() {
  if (!S || adopting) return;
  const stored = peekStored();
  if (newerFromOther(stored)) adoptStored(stored);
}
/* Origem explícita da gravação:
   - "local": ação do usuário ou mudança produzida pela lógica nesta
     instância; gera revisão nova e avisa as outras abas.
   - "remote": restauração de estado produzido por outra instância
     (adoção). NÃO republica: sem revisão nova, sem setItem, sem evento
     de volta — senão as abas alternam revisões para sempre
     (adoptStored -> startBattle -> save -> storage -> adoptStored...).
   Resolução produzida durante a adoção (vitória/derrota já decidida no
   estado adotado) é mudança local e grava via save("local") no endBattle. */
/* Retorna resultado explícito: { ok, reason, rev, instance, stored }.
   "local" só é ok depois de gravar E ler de volta conferindo revisão,
   instância e conteúdo idêntico ao serializado. Falha de setItem, leitura
   divergente ou estado remoto mais novo retornam ok:false — quem depende
   da gravação (encontro pendente, resolução) não pode presumir sucesso.
   Os demais chamadores ignoram o retorno, como antes. */
function save(origin = adopting ? "remote" : "local") {
  if (!S) return { ok: false, reason: "no-state" };
  if (origin === "remote") {
    // só mantém a serialização em memória coerente com o estado adotado
    if (dungeon && player) S.dungeonRun = serializeDungeonRun(dungeon, player);
    if (inBattle && battle && dungeon) S.battleRun = serializeBattle(battle, dungeon);
    return { ok: true, reason: "remote", rev: lastRev, instance: INSTANCE_ID };
  }
  const stored = peekStored();
  if (newerFromOther(stored)) {
    adoptStored(stored);
    return { ok: false, reason: "newer-remote", rev: lastRev, stored };
  }
  if (dungeon && player) S.dungeonRun = serializeDungeonRun(dungeon, player);
  S.battleRun = (inBattle && battle && dungeon) ? serializeBattle(battle, dungeon) : null;
  lastRev = Math.max(lastRev, S._rev || 0) + 1;
  S._rev = lastRev; S._instance = INSTANCE_ID; S._savedAt = Date.now();
  const raw = JSON.stringify(S);
  try { localStorage.setItem(SAVE_KEY, raw); }
  catch { return { ok: false, reason: "storage-error", rev: lastRev, instance: INSTANCE_ID }; }
  // Readback: confirma que o que ficou gravado é exatamente esta escrita.
  let readBack = null, readRaw = null;
  try {
    readRaw = localStorage.getItem(SAVE_KEY);
    readBack = readRaw ? JSON.parse(readRaw) : null;
  } catch { return { ok: false, reason: "readback-error", rev: lastRev, instance: INSTANCE_ID }; }
  if (!readBack || readBack._rev !== lastRev || readBack._instance !== INSTANCE_ID || readRaw !== raw) {
    // Outra instância gravou entre o setItem e a leitura: o estado dela
    // prevalece; nunca sobrescrever silenciosamente um estado mais recente.
    if (newerFromOther(readBack)) adoptStored(readBack);
    return { ok: false, reason: "superseded", rev: lastRev, instance: INSTANCE_ID, stored: readBack };
  }
  return { ok: true, reason: "saved", rev: lastRev, instance: INSTANCE_ID, stored: readBack };
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !LINES.some(l => l.id === s.lineId)) return null;
    // saves antigos ganham os campos novos sem perder nada
    if (typeof s.clean !== "number") s.clean = 85;
    if (typeof s.poops !== "number") s.poops = 0;
    if (!("sleep" in s)) s.sleep = null;
    if (!("dungeonRun" in s)) s.dungeonRun = null;
    if (!("battleRun" in s)) s.battleRun = null;
    if (!s.pet || typeof s.pet !== "object") s.pet = { day: "", count: 0 };
    s.encounter = normalizeEncounter(s.encounter);
    normalizeLogs(s);
    // tempo com o jogo fechado: necessidades congeladas (OFFLINE_RATE),
    // mas o sono completa; save antigo sem lastSeenAt não é punido
    applyElapsed(s, Date.now(), Math.random, { offline: true });
    lastRev = s._rev || 0;
    return s;
  } catch { return null; }
}

let toastTimer;
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
}
/* Balão passageiro: só aparece em reação/ação/necessidade, fala e some,
   deixando apreciar a arte, o fundo e as estrelas. Sem convite em loop. */
const PHRASES = {
  greet: ["Oi! Que bom te ver.", "Olá! Dormiu bem?", "Oi! O céu está bonito hoje.", "Que bom que você voltou!", "Oi! Senti sua falta.", "Olá! Vamos cuidar de mim?"],
  feed: ["Nhac! Obrigado!", "Mmm… que gostoso!", "Nhac, nhac… adoro!", "Barriga feliz!", "Obrigado! Estava com fome.", "Que delícia! Tem mais depois?"],
  feed_cake: ["BOLO ESTELAR! Melhor dia!", "Bolo! Bolo! Bolo!", "Mmm… sabor de estrela!", "Esse bolo brilha de gostoso!"],
  feed_full: ["Estou cheio… guarda pra depois?", "Ufa… não cabe mais nada.", "Barriga cheia, obrigado!", "Depois eu como, prometo."],
  feed_none: ["Não tem comida na mochila…", "A mochila está vazia de comida.", "Tem alguma frutinha aí?"],
  poop: ["Ops… fiz cocô. Limpa pra mim?", "Desculpa… sujou aqui.", "Eca… pode limpar, por favor?", "Fiz cocô. Foi mal!"],
  play: ["De novo, de novo!", "Haha! Adoro brincar!", "Mais uma vez, vai!", "Que divertido!", "Pula, pula, pula!", "Você brinca muito bem!"],
  play_toy: ["O novelo infinito nunca acaba!", "Novelo! Meu favorito!", "Rola, rola, rola…", "Esse novelo é mágico!"],
  play_tired: ["Tô exausto… preciso descansar.", "Sem fôlego… um cochilo?", "Cansado demais pra brincar agora."],
  sleep_start: ["Vou dormir 10 minutinhos… zZ", "Boa noite… me acorda se precisar.", "Cochilo agora. zZz", "Olhos pesando… até já."],
  wake_early: ["Acordei! Já deu pra recuperar um pouco.", "Oi de novo! Cochilo bom.", "Acordei… ainda meio sonolento.", "Pronto, voltei!"],
  wake_full: ["Acordei! Cochilo completo, energia de volta!", "Energia total! Que sono bom!", "Acordei novinho em folha!", "Dormi tudo! Pronto pra tudo!"],
  sleep_blocked: ["ZzZ… estou dormindo.", "ZzZ… depois do cochilo.", "ZzZ… me acorda se precisar.", "ZzZ… só mais um pouquinho."],
  bath: ["Espuma! Bolhas! Adoro banho!", "Bolhas por todo lado!", "Que banho gostoso!", "Plim, plim… limpinho!", "Água quentinha, que delícia!"],
  bath_clean: ["Já estou limpinho e cheiroso!", "Banho de novo? Já estou limpo!", "Cheiroso que só eu!"],
  clean_done: ["Obrigado! Agora sim, cheiroso de novo.", "Lar limpinho, coração feliz!", "Obrigado por limpar!", "Agora sim, tudo cheiroso!"],
  clean_none: ["Está tudo limpinho por aqui!", "Nada pra limpar, está tudo bem!", "O chão está brilhando!"],
  clean_want_bath: ["O chão está limpo… mas eu queria um banho.", "Limpar não precisa… banho, sim!", "Que tal um banho em vez disso?"],
  train_tired: ["Sem energia pra treinar. Descanso ou elixir?", "Cansado demais pra treinar agora.", "Primeiro descanso, depois treino."],
  train_hungry: ["Barriga vazia não treina ninguém…", "Com fome não dá pra treinar.", "Um lanchinho antes do treino?"],
  train_good: ["Bom treino! Estou mais forte!", "Isso! Senti a força crescer!", "Treino feito! Ufa!", "Cada dia mais forte!"],
  train_perfect: ["PERFEITO! Que treino!", "Acertei em cheio! Estou voando!", "Treino perfeito! Obrigado!"],
  train_miss: ["Errei… mas valeu o esforço.", "Quase! Na próxima eu acerto.", "Ops… tenta de novo comigo?"],
  item_potion: ["Aaaah, melhorou.", "Poção boa… obrigado!", "Já estou me sentindo melhor."],
  item_elixir: ["Energia total!", "Uau! Energia de sobra!", "Elixir poderoso! Obrigado!"],
  need_hunger: ["Minha barriga está roncando…", "Estou com fome… tem comida?", "Fome… uma frutinha cairia bem."],
  need_happy: ["Estou meio tristinho… brinca comigo?", "Preciso de um carinho…", "Que tal brincarmos um pouco?"],
  need_energy: ["Estou ficando com sono…", "Energia acabando… um descanso?", "Olhos pesando por aqui…"],
  need_clean: ["Estou me sentindo sujinho…", "Um banho cairia bem…", "Eca, preciso me limpar."],
  need_poop: ["Tem cocô aqui… limpa pra mim?", "O cheiro está ruim… pode limpar?"],
  levelup: ["Subi de nível! Estou mais forte!", "Nível novo! Obrigado por cuidar de mim!", "Cresci um pouquinho!"],
  pet: ["Hehe… carinho bom!", "Mmm… adoro carinho!", "Isso, aí mesmo!", "Ronron… digo, obrigado!", "Carinho é meu favorito!", "Hehe, faz cócegas!", "Te amo também!", "Mais um pouquinho?"],
  pet_enough: ["Hehe, já ganhei carinho bastante hoje!", "Obrigado! Agora deixa eu apreciar as estrelas.", "Carinho guardado no coração!"],
};
let speechTimer = null, lastPhrase = {};
function say(msg, secs = 4.2) {
  const el = $("#speech");
  el.textContent = msg;
  el.classList.add("show");
  el.setAttribute("aria-hidden", "false");
  clearTimeout(speechTimer);
  speechTimer = setTimeout(() => {
    el.classList.remove("show");
    el.setAttribute("aria-hidden", "true");
  }, secs * 1000);
}
function sayPhrase(key, secs) {
  const list = PHRASES[key] || [];
  if (!list.length) return;
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && i === lastPhrase[key]) i = (i + 1) % list.length;
  lastPhrase[key] = i;
  say(list[i], secs);
}
/* Necessidade baixa fala uma vez, com pausa longa entre avisos do mesmo
   tipo — nada de balão constante. Só no lar e acordado. */
const needNudgeAt = {};
function nudgeNeeds() {
  if (!S || isSleeping(S)) return;
  if ($("#tab-home").classList.contains("hidden")) return;
  if ($("#speech").classList.contains("show")) return;
  const now = Date.now();
  const checks = [
    ["need_poop", S.poops >= 2], ["need_hunger", S.hunger < 22],
    ["need_energy", S.energy < 18], ["need_clean", S.clean < 22],
    ["need_happy", S.happy < 22],
  ];
  for (const [key, low] of checks) {
    if (low && now - (needNudgeAt[key] || 0) > 90000) {
      needNudgeAt[key] = now;
      sayPhrase(key);
      return;
    }
  }
}
let lastSleepNudge = 0;
// Dormindo não explora: fica no lar, zZz balança e a mensagem diz o que fazer.
function blockedBySleep() {
  applyTab("home");
  const zzz = $("#sleep-zzz");
  if (zzz) { zzz.classList.remove("hidden", "nudge"); void zzz.offsetWidth; zzz.classList.add("nudge"); }
  const mins = Math.max(1, Math.ceil(sleepRemainingMs(S) / 60000));
  say(`zZz… estou dormindo. Toque em Acordar ou espere ${mins} min.`, 5);
  toast(`${S.name} está dormindo — acorde ele para explorar a masmorra.`);
  lastSleepNudge = Date.now();
}
function setMood(m, secs = 2.5) { mood = m; moodUntil = performance.now() + secs * 1000; }
function setPose(p, secs = 2.8) { pose = p; poseUntil = performance.now() + secs * 1000; }
function burst(kind, n = 14, cx = 0.5, cy = 0.48) {
  for (let i = 0; i < n; i++) particles.push({
    kind, x: cx + rand(-0.15, 0.15), y: cy + rand(-0.13, 0.12),
    vx: rand(-0.05, 0.05), vy: rand(-0.16, -0.05), life: 1,
  });
}
/* Carinho: tocar no bichinho sobe o vínculo um pouquinho, com coração e
   frase. Anti-farm: bônus no máximo 5x por dia (+1 vínculo e +2
   felicidade cada), com 4s entre bônus; depois disso só reação. */
let lastPetBonusAt = 0, lastPetPhraseAt = 0;
function petMonster(x = 0.5, y = 0.55) {
  if (!S) return;
  if (isSleeping(S)) { sayPhrase("sleep_blocked"); return; }
  const now = Date.now();
  const day = new Date(now).toDateString();
  if (!S.pet || typeof S.pet !== "object") S.pet = { day: "", count: 0 };
  if (S.pet.day !== day) S.pet = { day, count: 0 };
  const bonus = S.pet.count < 5 && now - lastPetBonusAt >= 4000;
  setMood("happy", 2.2); setPose("play", 1.2);
  burst("heart", bonus ? 14 : 6, x, y);
  if (bonus) {
    lastPetBonusAt = now; lastPetPhraseAt = now;
    S.pet.count++;
    S.bond = clamp(S.bond + 1);
    S.happy = clamp(S.happy + 2);
    sayPhrase("pet");
    save(); render();
  } else if (now - lastPetPhraseAt > 20000) {
    lastPetPhraseAt = now;
    sayPhrase(S.pet.count >= 5 ? "pet_enough" : "pet");
  }
}

function gainXp(n) {
  S.xp += n;
  while (S.xp >= xpNeed(S.level)) {
    S.xp -= xpNeed(S.level); S.level++;
    S.maxHp += 4; S.hp = Math.min(S.maxHp, S.hp + 10);
    S.atk += 1; S.def += 1; if (S.level % 2 === 0) S.spd += 1;
    toast(`⭐ ${S.name} subiu para o nível ${S.level}!`);
    burst("star", 20); sayPhrase("levelup");
  }
}
function canEvolve() {
  return S.stage < 2 && S.level >= EVOLVE_LEVELS[S.stage] && S.bond >= 25;
}

/* ---------- renderização da interface ---------- */
function render() {
  if (!S) return;
  $("#coins").textContent = S.coins;
  $("#monster-title").textContent = `${S.name}`;
  $("#monster-stage").textContent = `${species().name} · ${species().title}`;
  $("#monster-level").textContent = `Nv. ${S.level}`;
  $("#xp-fill").style.width = `${(S.xp / xpNeed(S.level)) * 100}%`;
  $("#xp-text").textContent = `XP ${S.xp} / ${xpNeed(S.level)}`;
  $("#evolve-btn").classList.toggle("hidden", !canEvolve());
  if (S.stage < 2 && !canEvolve()) {
    $("#care-hint").textContent =
      `Para evoluir: nível ${EVOLVE_LEVELS[S.stage]} e vínculo 25 (atual: nível ${S.level}, vínculo ${Math.floor(S.bond)}).`;
  } else $("#care-hint").textContent = "";

  const needs = [
    ["Fome", S.hunger, "hunger", "icon_hunger"], ["Felicidade", S.happy, "happy", "icon_happy"],
    ["Energia", S.energy, "energy", "icon_energy"], ["Limpeza", S.clean, "clean", "icon_bubbles"],
    ["Vínculo", S.bond, "bond", "icon_bond"],
  ];
  $("#needs-mini").innerHTML = needs.map(([label, v, k, ic]) => `
    <div class="need-mini ${v < 25 ? "low" : ""}" title="${label}: ${Math.floor(v)}">
      <div class="ico">${ico(ic)}</div>
      <div class="track"><div class="fill-${k}" style="width:${clamp(v)}%"></div></div>
    </div>`).join("");
  const badge = $("#poop-badge");
  badge.textContent = S.poops;
  badge.classList.toggle("hidden", S.poops <= 0);
  $("#needs").innerHTML = needs.map(([label, v, k, ic]) => `
    <div class="need"><div class="need-head"><span>${ico(ic)} ${label}</span><span>${Math.floor(v)}</span></div>
    <div class="bar"><div class="fill-${k}" style="width:${clamp(v)}%"></div></div></div>`).join("");
  $("#stats").innerHTML = [
    [`${ico("icon_heart")} Vida`, `${Math.ceil(S.hp)}/${S.maxHp}`], ["⚔️ Ataque", S.atk],
    ["🛡️ Defesa", S.def], ["💨 Veloc.", S.spd],
  ].map(([k, v]) => `<div><b>${v}</b><small>${k}</small></div>`).join("");

  const inv = Object.entries(S.inv).filter(([, q]) => q > 0);
  $("#inventory").innerHTML = inv.length
    ? inv.map(([id, q]) => {
        const permanent = ITEMS[id].use === "toy" || ITEMS[id].use === "charm";
        return `<li><span>${itemIco(id)} ${ITEMS[id].name} <b>×${q}</b></span>` +
          (permanent ? `<span class="chip">Permanente</span>`
                     : `<button class="btn" data-use="${id}">Usar</button>`) + `</li>`;
      }).join("")
    : `<li><span>Mochila vazia — passe na lojinha.</span></li>`;
  document.querySelectorAll("[data-use]").forEach(b =>
    b.addEventListener("click", () => useFromInventory(b.dataset.use)));
  const sleeping = isSleeping(S);
  const restBtn = document.querySelector('[data-action="rest"]');
  if (restBtn) restBtn.innerHTML = sleeping
    ? `<span>${ico("icon_bell", "ico-img lg")}</span>Acordar (${Math.ceil(sleepRemainingMs(S) / 60000)} min)`
    : `<span>${ico("icon_rest", "ico-img lg")}</span>Descansar`;
  document.querySelectorAll('[data-action="play"], [data-action="train"], [data-action="feed"], [data-action="bath"], [data-action="clean"]')
    .forEach(b => { b.disabled = sleeping; });
  const zzz = $("#sleep-zzz");
  if (zzz) zzz.classList.toggle("hidden", !sleeping);
  const devInfo = $("#dev-info");
  if (devInfo) devInfo.textContent =
    `Moedas ${S.coins} · HP ${Math.ceil(S.hp)}/${S.maxHp} · Energia ${Math.round(S.energy)} · Nv. ${S.level} (XP ${S.xp}/${xpNeed(S.level)}) · estágio ${S.stage + 1}/3 · andar ${S.floor}${isSleeping(S) ? " · dormindo" : ""}`;
  renderShop();
  updateHud();
  updateDungeonButton();
}

function renderShop() {
  $("#shop-list").innerHTML = Object.entries(ITEMS).map(([id, it]) => {
    const owned = S.inv[id] || 0;
    const permanent = it.use === "toy" || it.use === "charm";
    return `<article class="shop-item">
      <span class="icon">${itemIco(id)}</span><h3>${it.name}</h3><p>${it.desc}</p>
      <span class="price">${ico("icon_coin")} ${it.price}${owned ? ` · você tem ${owned}` : ""}</span>
      <button class="btn" data-buy="${id}" ${S.coins < it.price || (permanent && owned) ? "disabled" : ""}>
        ${permanent && owned ? "Já é seu" : "Comprar"}</button></article>`;
  }).join("");
  $("#premium-list").innerHTML = PREMIUM.map(p => `
    <article class="shop-item"><span class="icon">${ico(p.iconKey) || p.icon}</span><h3>${p.name}</h3><p>${p.desc}</p>
    <button class="btn" disabled>Em breve</button></article>`).join("");
  document.querySelectorAll("[data-buy]").forEach(b =>
    b.addEventListener("click", () => buy(b.dataset.buy)));
}
function buy(id) {
  const it = ITEMS[id];
  if (S.coins < it.price) return toast("Moedas insuficientes — explore uma masmorra!");
  S.coins -= it.price; S.inv[id] = (S.inv[id] || 0) + 1;
  toast(`${it.name} na mochila!`);
  save(); render();
}

function useFromInventory(id) {
  const r = applyItemUse(S, id);
  if (!r.ok) {
    toast({ "full-hp": "A vida já está cheia — guarda a poção.",
            "full-energy": "A energia já está cheia — guarda o elixir.",
            "full-hunger": "Barriga cheia — guarda a comida." }[r.reason]
          || "Esse item não dá para usar assim.");
    return;
  }
  const it = ITEMS[id];
  toast(`${it.name} usado!`);
  sayPhrase(id === "elixir" ? "item_elixir" : id === "pocao" ? "item_potion" : "feed");
  setMood("happy", 2.5); burst("heart", 10);
  save(); render();
}

/* ---------- cuidar ---------- */
function useItem(id) {
  if (!S.inv[id]) return false;
  S.inv[id]--; if (S.inv[id] <= 0) delete S.inv[id];
  return true;
}
const care = {
  feed() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.hunger > 92) return sayPhrase("feed_full");
    const id = S.inv.bolo && S.hunger < 45 ? "bolo" : (S.inv.fruta ? "fruta" : (S.inv.bolo ? "bolo" : null));
    if (!id) { sayPhrase("feed_none"); return toast("Compre Fruta da Penumbra na lojinha (15 moedas)."); }
    useItem(id);
    S.hunger = clamp(S.hunger + (id === "bolo" ? 70 : 45));
    S.happy = clamp(S.happy + (id === "bolo" ? 25 : 8));
    S.bond = clamp(S.bond + 2); S.hp = Math.min(S.maxHp, S.hp + 4);
    setMood("happy", 3.2); setPose("eat", 3.2); burst("heart");
    sayPhrase(id === "bolo" ? "feed_cake" : "feed");
    if (Math.random() < 0.45 && S.poops < 3) {
      const poopLater = () => {
        if (!S || S.poops >= 3) return;
        if (isSleeping(S)) { // dormindo não faz cocô nem pede limpeza: espera acordar
          setTimeout(poopLater, Math.min(sleepRemainingMs(S) + 500, 30000));
          return;
        }
        S.poops++; S.clean = clamp(S.clean - 12);
        sayPhrase("poop");
        save(); render();
      };
      setTimeout(poopLater, 3400);
    }
  },
  play() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.energy < 10) return sayPhrase("play_tired");
    const toy = !!S.inv.novelo;
    S.energy = clamp(S.energy - 12); S.hunger = clamp(S.hunger - 6);
    S.happy = clamp(S.happy + (toy ? 26 : 16));
    S.bond = clamp(S.bond + (toy ? 6 : 4));
    gainXp(4); setMood("happy", 3.5); setPose("play", 3.5); burst("heart", 18);
    sayPhrase(toy ? "play_toy" : "play");
  },
  rest() {
    if (S.sleep) {
      wakeUp(S);
      setMood("ok", 2); sayPhrase("wake_early");
      return;
    }
    startSleep(S);
    setMood("sleep", 4);
    sayPhrase("sleep_start");
  },
  bath() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.clean > 94) return sayPhrase("bath_clean");
    S.clean = clamp(S.clean + 55); S.happy = clamp(S.happy + 10);
    S.bond = clamp(S.bond + 3); S.energy = clamp(S.energy - 4);
    setMood("happy", 3.5); setPose("bath", 3.5); burst("bubble", 18);
    sayPhrase("bath");
  },
  clean() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.poops <= 0) {
      if (S.clean < 60) return sayPhrase("clean_want_bath");
      setPose("clean", 2); return sayPhrase("clean_none");
    }
    S.poops = 0; S.clean = clamp(S.clean + 25);
    S.happy = clamp(S.happy + 8); S.bond = clamp(S.bond + 3);
    setMood("happy", 3); setPose("clean", 3); burst("sparkle", 16);
    sayPhrase("clean_done");
  },
  train() {
    if (isSleeping(S)) return sayPhrase("sleep_blocked");
    if (S.energy < 18) return sayPhrase("train_tired");
    if (S.hunger < 15) return sayPhrase("train_hungry");
    openTrain();
  },
};

/* treino: minigame de reflexo */
let trainAnim = null, trainPos = 0, trainDir = 1, trainSession = null, trainCloseTimer = null;
function openTrain() {
  trainSession = createTrainSession();
  clearTimeout(trainCloseTimer);
  $("#train-hit").disabled = false;
  $("#train-modal").classList.remove("hidden");
  $("#train-result").textContent = "";
  trainPos = 0; trainDir = 1;
  cancelAnimationFrame(trainAnim);
  const step = () => {
    trainPos += trainDir * 1.7;
    if (trainPos > 100 || trainPos < 0) trainDir *= -1;
    trainPos = clamp(trainPos);
    $("#train-needle").style.left = `calc(${trainPos}% - 3px)`;
    trainAnim = requestAnimationFrame(step);
  };
  step();
}
function closeTrain(sessionId) {
  if (sessionId !== undefined && (!trainSession || trainSession.id !== sessionId)) return;
  cancelAnimationFrame(trainAnim);
  clearTimeout(trainCloseTimer);
  trainSession = null;
  $("#train-modal").classList.add("hidden");
}
function hitTrain() {
  const result = resolveTrain(trainSession, trainPos, $("#train-stat").value);
  if (!result) return; // um resultado só por abertura do modal
  cancelAnimationFrame(trainAnim);
  $("#train-hit").disabled = true;
  applyTrainResult(S, result);
  gainXp(result.xp);
  if (result.gain > 0) {
    $("#train-result").textContent = result.gain === 3 ? "🎯 PERFEITO! Atributo +3!" : `Bom treino! Atributo +${result.gain}.`;
    setMood("happy", 3); setPose("train", 3); burst("star", 16);
    sayPhrase(result.gain === 3 ? "train_perfect" : "train_good");
  } else {
    $("#train-result").textContent = "Errou a zona… mas valeu o esforço (+2 XP).";
    setMood("sad", 1.6); sayPhrase("train_miss");
  }
  save(); render();
  const id = result.sessionId;
  trainCloseTimer = setTimeout(() => closeTrain(id), 1300);
}
function evolve(force = false) {
  if (!force && !canEvolve()) return;
  if (S.stage >= 2) return;
  const before = species().name;
  S.stage++;
  S.maxHp += 14; S.hp = S.maxHp; S.atk += 4; S.def += 3; S.spd += 2;
  S.happy = 100; S.bond = clamp(S.bond + 10);
  setMood("happy", 5); setPose("evolve", 5); burst("star", 42); burst("heart", 22);
  say(`Eu era ${before}… agora sou ${species().name}, ${species().title}!`, 6);
  toast(`✨ ${before} evoluiu para ${species().name}!`);
  save(); render();
}

/* ---------- masmorra ---------- */
function updateHud() {
  const hud = $("#dungeon-hud");
  if (!dungeon || !S) { hud.classList.add("hidden"); return; }
  hud.classList.remove("hidden");
  hud.innerHTML = `Andar ${dungeon.floor} · ${ico("icon_heart")} ${Math.ceil(S.hp)}/${S.maxHp} · ${ico("icon_energy")} ${Math.round(S.energy)} · ${ico("icon_coin")} ${S.coins} · ${ico("icon_trophy")} ${S.wins}`;
}
function playDungeonTransition() {
  const wrap = $("#dungeon-wrap");
  if (!wrap) return;
  wrap.classList.remove("entering");
  void wrap.offsetWidth; // reinicia a animação cosmética a cada entrada
  wrap.classList.add("entering");
  setTimeout(() => wrap.classList.remove("entering"), 700);
}
function updateDungeonButton() {
  const btn = $("#enter-dungeon");
  if (!btn || !S) return;
  let label, gateFloor = S.floor, gateText = "Nenhum andar em andamento. Desça quando estiver pronto.";
  if (dungeon && dungeon.portalClaimed) {
    label = `Descer ao andar ${S.floor}`;
    btn.disabled = false;
    gateFloor = S.floor; gateText = "Portal aberto. Desça quando estiver pronto.";
  } else if (dungeon) {
    label = `Andar ${dungeon.floor} em andamento`;
    btn.disabled = true;
    gateFloor = dungeon.floor;
  } else if (S.dungeonRun && S.dungeonRun.dungeon.portalClaimed) {
    label = `Descer ao andar ${S.floor}`;
    btn.disabled = false;
    gateText = "Portal aberto. Desça quando estiver pronto.";
  } else if (S.dungeonRun) {
    label = `Continuar o andar ${S.dungeonRun.dungeon.floor}`;
    btn.disabled = false;
    gateFloor = S.dungeonRun.dungeon.floor;
    gateText = "Seu progresso neste andar está guardado.";
  } else {
    label = "Entrar num andar novo";
    btn.disabled = false;
  }
  btn.innerHTML = `${ico("icon_dungeon")}<span>${label}</span>`;
  const gateFloorEl = $("#dungeon-gate-floor"), gateTextEl = $("#dungeon-empty-text");
  if (gateFloorEl) gateFloorEl.textContent = `Andar ${gateFloor}`;
  if (gateTextEl) gateTextEl.textContent = gateText;
  // durante o andar, nenhum botão de teleporte: voltar é pela aba Lar,
  // descer é pelo portal no mapa. O botão só aparece fora do andar
  // ou quando o portal já foi resgatado e falta descer.
  $("#dungeon-btns").classList.toggle("hidden", !!dungeon && !dungeon.portalClaimed);
  // Sem andar ativo, canvas/log/dpad não têm função: o hall da masmorra
  // ocupa a área e o botão fica embaixo, no alcance do dedão (v29).
  $("#dungeon-empty").classList.toggle("hidden", !!dungeon);
  $("#dungeon-log").classList.toggle("hidden", !dungeon);
  $("#dungeon-wrap").classList.toggle("hidden", !dungeon);
  $("#dungeon-dpad").classList.toggle("hidden", !dungeon);
}
function gateMessage(reason) {
  toast(reason === "hp"
    ? "Seu monstro está muito machucado — descanse ou use uma poção."
    : "Sem energia para explorar — descanse no lar.");
}
function startFloor() {
  dungeon = generateDungeon(S.floor);
  player = { x: dungeon.start.x, y: dungeon.start.y, px: dungeon.start.x, py: dungeon.start.y };
  enemyArts = []; // Fase 1A: encontros invisíveis, nada vagando no mapa
  clearLog("dungeon");
  dlog(`🗝️ Você e ${S.name} descem ao andar ${dungeon.floor}. Ache o portal, abra baús — sombras podem surgir a qualquer passo.`);
  save(); updateHud(); updateDungeonButton(); playDungeonTransition();
}
function enterDungeon() {
  if (persistBlocked) { retryPersistBlocked(); render(); return; }
  if (isSleeping(S)) { blockedBySleep(); return; }
  // andar aberto com portal já resgatado: tentar descer (sem repetir bônus)
  if (dungeon && dungeon.portalClaimed) {
    const gate = canEnterFreshFloor(S);
    if (!gate.ok) { gateMessage(gate.reason); return; }
    startFloor(); return;
  }
  if (dungeon) return; // andar em andamento não é recriado
  // retomar o andar salvo (baús/inimigos como estavam) até cruzar o portal
  const restored = restoreDungeonRun(S.dungeonRun);
  if (restored && !restored.dungeon.portalClaimed) {
    dungeon = restored.dungeon; player = restored.player;
    enemyArts = [];
    dlog(`🗝️ De volta ao andar ${dungeon.floor}, do jeitinho que vocês deixaram.`);
    save(); updateHud(); updateDungeonButton(); playDungeonTransition(); return;
  }
  const gate = canEnterFreshFloor(S);
  if (!gate.ok) { gateMessage(gate.reason); return; }
  startFloor();
}
function leaveDungeon(msg) {
  save(); // o estado do andar fica salvo até cruzar o portal
  dungeon = null; player = null;
  updateDungeonButton();
  if (msg) toast(msg);
  switchTab("home"); render();
}
function move(dx, dy) {
  if (persistBlocked) { retryPersistBlocked(); render(); return; }
  if (!dungeon || inBattle) return;
  if (S && isSleeping(S)) {
    if (Date.now() - lastSleepNudge > 2500) blockedBySleep();
    return;
  }
  // Encontro pendente sem batalha (reload entre registrar e batalhar):
  // recupera a mesma batalha em vez de andar e gerar outra.
  if (S.encounter && S.encounter.pending) { recoverPendingEncounter(); return; }
  const nx = player.x + dx, ny = player.y + dy;
  if (!isWalkable(dungeon, nx, ny)) return; // colisão: nada muda
  player.x = nx; player.y = ny; // movimento válido confirmado
  S.energy = clamp(S.energy - 0.35); S.hunger = clamp(S.hunger - 0.2);

  const chest = dungeon.chests.find(c => !c.opened && c.x === nx && c.y === ny);
  const portal = nx === dungeon.exit.x && ny === dungeon.exit.y;
  const region = regionTypeAt(dungeon, nx, ny);
  // Proteção -> região segura -> pressão -> evento especial -> sorteio.
  const step = stepEncounter(S.encounter, { region, special: !!(chest || portal) });

  if (chest) {
    chest.opened = true; S.chestsOpened++;
    const coins = chestCoins(dungeon.floor, !!S.inv.amuleto);
    S.coins += coins;
    if (Math.random() < 0.45) { const it = Math.random() < 0.5 ? "pocao" : "fruta"; S.inv[it] = (S.inv[it] || 0) + 1; dlog(`Baú! +${coins} moedas e ${ITEMS[it].name}.`); }
    else dlog(`Baú! +${coins} moedas.`);
    gainXp(5);
  }
  if (portal) {
    const bonus = claimPortal(dungeon); // uma vez só, mesmo se não puder descer
    if (bonus !== null) {
      S.coins += bonus; S.floor++;
      dlog(`Portal! +${bonus} moedas de bônus. Próximo andar: ${S.floor}.`);
      toast(`Andar concluído! +${bonus} moedas.`);
    }
    save(); enterDungeon(); render(); return;
  }
  if (step.encounter) { beginRandomEncounter(region); render(); return; }
  save(); render();
}

/* Fase 1A: registra e persiste o encontro pendente (id, inimigo sorteado
   da tabela existente, andar, região, posição de retorno = posição após
   o movimento e o molde da batalha) ANTES de iniciar a batalha, para um
   reload recuperar o mesmo encontro sem novo sorteio. */
function encounterTemplate(base, floor) {
  const scale = 1 + (floor - 1) * 0.22;
  return {
    name: base.name, kind: base.kind, colors: base.colors, enemyId: base.id,
    hp: Math.round(base.hp * scale), maxHp: Math.round(base.hp * scale),
    atk: Math.round(base.atk * scale), def: base.def, spd: base.spd,
    xp: Math.round(base.xp * scale),
    coins: Math.round(randInt(base.coins[0], base.coins[1]) * scale * (S.inv.amuleto ? 1.25 : 1)),
    phase: "player",
  };
}
function beginRandomEncounter(region) {
  const base = pickEncounterEnemy(dungeon.floor);
  const id = `enc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const pending = {
    id, enemyId: base.id, floor: dungeon.floor, region,
    returnPos: { x: player.x, y: player.y },
    template: encounterTemplate(base, dungeon.floor),
  };
  S.encounter.pending = pending;
  S.encounter.pressure = 0;
  // Ordem obrigatória: pendente gravado E confirmado no readback antes
  // de a batalha começar. Sem confirmação, não há batalha.
  const result = save();
  if (!result.ok || !verifyPersistedEncounter(result.stored, pending)) {
    if (S.encounter && S.encounter.pending && S.encounter.pending.id === id) {
      // Falha de gravação: mantém o mesmo encontro em memória e bloqueia
      // a movimentação até o retry persistir este mesmo id/inimigo.
      persistBlocked = { kind: "encounter", id };
      dlog("Não foi possível salvar o encontro. Toque numa seta para tentar de novo.");
      toast("Não foi possível salvar o encontro. Toque numa seta para tentar de novo.");
    }
    return; // outra aba assumiu ou gravação falhou: batalha não começa
  }
  startPendingBattle(pending);
}
/* Retry controlado da gravação bloqueada: mesmo encontro/resolução, sem
   novo sorteio, sem outro id/inimigo e sem consumir movimento. */
function retryPersistBlocked() {
  if (!persistBlocked || !S) return false;
  const { kind, id } = persistBlocked;
  // Já pode ter sido gravado por um save posterior (tick/cuidado) ou por
  // outra instância: confirma no armazenamento antes de gravar de novo.
  const stored = peekStored();
  if (kind === "encounter") {
    const pending = S.encounter && S.encounter.pending;
    if (!pending || pending.id !== id) { persistBlocked = null; return false; }
    if (verifyPersistedEncounter(stored, pending)) {
      persistBlocked = null;
      startPendingBattle(pending);
      return true;
    }
    if (newerFromOther(stored)) { adoptStored(stored); return false; }
    const result = save();
    if (result.ok && verifyPersistedEncounter(result.stored, pending)) {
      persistBlocked = null;
      startPendingBattle(pending);
      return true;
    }
    if (S.encounter && S.encounter.pending && S.encounter.pending.id === id)
      toast("Ainda não foi possível salvar o encontro. Toque numa seta para tentar de novo.");
    return false;
  }
  // resolution: recompensa/penalidade já aplicada em memória; só falta
  // confirmar a gravação para um reload não reprocessar o resultado.
  if (verifyPersistedResolution(stored, id)) { persistBlocked = null; return true; }
  if (newerFromOther(stored)) { adoptStored(stored); return false; }
  const result = save();
  if (result.ok && verifyPersistedResolution(result.stored, id)) {
    persistBlocked = null;
    return true;
  }
  if (persistBlocked && persistBlocked.id === id)
    toast("Ainda não foi possível salvar o resultado da batalha. Toque numa seta para tentar de novo.");
  return false;
}
function startPendingBattle(pending) {
  const t = pending.template || {};
  const foe = { alive: true, encounterId: pending.id,
    kind: { id: pending.enemyId, name: t.name, kind: t.kind, colors: t.colors } };
  switchTab("dungeon");
  startBattle(foe, { ...t, foe, encounterId: pending.id,
    returnPos: pending.returnPos, shakeMine: 0, shakeFoe: 0, busy: false });
}
// Reload/adoção com pendente e sem battleRun: retoma o mesmo encontro,
// somente se o pendente estiver confirmado no armazenamento. Pendente só
// em memória (gravação falhou) entra no bloqueio/retry, sem batalha.
function recoverPendingEncounter() {
  if (!S || !dungeon || inBattle) return false;
  S.encounter = normalizeEncounter(S.encounter);
  const pending = S.encounter.pending;
  if (!pending || S.battleRun) return false;
  if (!verifyPersistedEncounter(peekStored(), pending)) {
    persistBlocked = { kind: "encounter", id: pending.id };
    toast("Não foi possível salvar o encontro. Toque numa seta para tentar de novo.");
    return false;
  }
  startPendingBattle(pending);
  return true;
}

/* ---------- batalha ---------- */
function startBattle(foe, saved = null) {
  inBattle = true;
  if (saved) {
    battle = saved; // retomada após recarregar: mesmo inimigo, mesmos HPs
  } else {
    const scale = 1 + (dungeon.floor - 1) * 0.22;
    const base = foe.kind;
    battle = {
      foe, shakeMine: 0, shakeFoe: 0, busy: false, phase: "player",
      name: base.name, kind: base.kind, colors: base.colors, enemyId: base.id,
      hp: Math.round(base.hp * scale), maxHp: Math.round(base.hp * scale),
      atk: Math.round(base.atk * scale), def: base.def, spd: base.spd,
      xp: Math.round(base.xp * scale),
      coins: Math.round(randInt(base.coins[0], base.coins[1]) * scale * (S.inv.amuleto ? 1.25 : 1)),
    };
  }
  battle.encounterId = battle.encounterId || foe.encounterId || null;
  battle.returnPos = battle.returnPos || foe.returnPos || null;
  $("#battle-title").textContent = `Um ${battle.name} selvagem bloqueia o caminho!`;
  $("#battle-modal").classList.remove("hidden");
  if (!saved) {
    clearLog("battle");
    blog(`⚔️ ${S.name} (Nv.${S.level}) contra ${battle.name} do andar ${dungeon.floor}.`);
  } else if (!normalizeLogs().battle.length) {
    // save antigo sem log persistido: linha de retomada local, sem
    // apagar histórico espelhado quando ele existe
    blog(`⚔️ A batalha continua: ${S.name} contra ${battle.name} do andar ${dungeon.floor}.`);
  } else renderLog("battle");
  renderBattle();
  save(); // batalha em andamento fica salva desde o primeiro instante
  if (saved) {
    // Retomada consistente: golpe fatal já dado resolve sem resposta;
    // resposta pendente executa uma vez antes de liberar os controles.
    if (battle.hp <= 0) endBattle("win");
    else if (S.hp <= 0) endBattle("lose");
    else if (battle.phase === "enemy-pending") setTimeout(foeTurn, 350);
    else if (battle.phase === "flee-pending") setTimeout(() => endBattle("flee"), 500);
  }
}
function renderBattle() {
  $("#battle-mine-name").textContent = `${S.name} · Nv.${S.level}`;
  $("#battle-foe-name").textContent = battle.name;
  $("#battle-mine-fill").style.width = `${clamp(S.hp / S.maxHp * 100)}%`;
  $("#battle-foe-fill").style.width = `${clamp(battle.hp / battle.maxHp * 100)}%`;
  $("#battle-mine-text").innerHTML = `${ico("icon_heart")} ${Math.ceil(S.hp)}/${S.maxHp} · ${ico("icon_potion")} poções: ${S.inv.pocao || 0}`;
  $("#battle-foe-text").innerHTML = `${ico("icon_heart")} ${Math.ceil(battle.hp)}/${battle.maxHp}`;
  document.querySelectorAll("[data-battle]").forEach(b => b.disabled = battle.busy);
}
function endBattle(result) {
  if (!battle || battle.ended) return; // recompensa/derrota uma vez só
  /* Concorrência: se outra instância já resolveu este encontro (revisão
     mais nova ou lastResolvedId gravado), adota o estado dela e não
     aplica recompensa/penalidade/proteção de novo nesta aba velha. */
  const encounterIdEarly = battle.encounterId ||
    (S.encounter && S.encounter.pending && S.encounter.pending.id) || null;
  const storedEarly = peekStored();
  if (newerFromOther(storedEarly) ||
      (encounterIdEarly && storedEarly && storedEarly.encounter &&
       storedEarly.encounter.lastResolvedId === encounterIdEarly &&
       storedEarly._instance !== INSTANCE_ID)) {
    if (storedEarly) adoptStored(storedEarly);
    return;
  }
  battle.ended = true;
  inBattle = false;
  if (S) S.battleRun = null;
  $("#battle-modal").classList.add("hidden");
  // Resolução exatamente uma vez: reivindica o encontro (marca resolvido,
  // limpa o pendente, zera a pressão e arma 4 movimentos de proteção).
  // Recompensas/penalidades e essa marca gravam na mesma escrita final.
  S.encounter = normalizeEncounter(S.encounter);
  const encounterId = battle.encounterId || (S.encounter.pending && S.encounter.pending.id) || null;
  const returnPos = battle.returnPos ||
    (S.encounter.pending && S.encounter.pending.returnPos) || null;
  if (!claimEncounterResolution(S.encounter, encounterId)) {
    battle = null; save("local"); render(); return; // já processado: nada repete
  }
  if (result === "win") {
    battle.foe.alive = false; S.wins++;
    S.coins += battle.coins; S.bond = clamp(S.bond + 3); S.happy = clamp(S.happy + 6);
    gainXp(battle.xp);
    dlog(`Vitória sobre ${battle.name}! +${battle.coins} moedas, +${battle.xp} XP.`);
    if (Math.random() < 0.3) { S.inv.fruta = (S.inv.fruta || 0) + 1; dlog("A sombra derrubou uma Fruta da Penumbra."); }
    if (returnPos && player) { player.x = returnPos.x; player.y = returnPos.y; player.px = returnPos.x; player.py = returnPos.y; }
  } else if (result === "flee") {
    dlog(`🏃 Vocês recuaram do ${battle.name}.`);
    // Fuga bem-sucedida de encontro: volta à posição registrada.
    // Batalha antiga sem registro mantém o retorno ao início do andar.
    if (returnPos && player) { player.x = returnPos.x; player.y = returnPos.y; player.px = returnPos.x; player.py = returnPos.y; }
    else returnToFloorStart(dungeon, player);
  } else if (result === "lose") {
    returnToFloorStart(dungeon, player); // derrota: fluxo existente preservado
    S.hp = Math.max(1, Math.ceil(S.maxHp * 0.25)); S.happy = clamp(S.happy - 15);
    const lost = Math.min(S.coins, 20); S.coins -= lost;
    leaveDungeon(`${S.name} desmaiou e acordou no lar. Perdeu ${lost} moedas. Descanse e tente de novo.`);
  }
  battle = null;
  const saved = save("local"); // resolução é mudança produzida aqui
  if (encounterId && !saved.ok &&
      !verifyPersistedResolution(peekStored(), encounterId) &&
      S.encounter && S.encounter.lastResolvedId === encounterId) {
    // Efeito aplicado em memória sem confirmação: bloqueia a movimentação
    // até o retry gravar esta mesma resolução (reload não reprocessa).
    persistBlocked = { kind: "resolution", id: encounterId };
    toast("Não foi possível salvar o resultado da batalha. Toque numa seta para tentar de novo.");
  }
  render();
}
function foeTurn() {
  if (!battle || battle.ended) return;
  const stored = peekStored();
  if (newerFromOther(stored)) { adoptStored(stored); return; } // outra aba avançou/resolveu
  if (battle.hp <= 0) return endBattle("win");
  const r = applyEnemyTurn(battle, S); // resposta pendente: dano uma vez só
  if (!r.acted) return;
  const { dmg, crit } = r;
  battle.shakeMine = 1;
  blog(`${battle.name} ataca: ${dmg} de dano${crit ? " CRÍTICO!" : ""}.`);
  renderBattle();
  if (S.hp <= 0) { S.hp = 0; battle.busy = true; renderBattle(); save(); setTimeout(() => endBattle("lose"), 700); return; }
  renderBattle(); save();
}
function battleAction(action) {
  if (!battle || battle.busy || battle.phase !== "player") return;
  const mine = battle;
  battle.busy = true;
  setBattlePhase(battle, "enemy-pending"); save();
  if (battle !== mine) return; // outra instância avançou: estado adotado, sem golpe extra
  renderBattle();
  const after = () => { setBattlePhase(battle, "enemy-pending"); save(); setTimeout(foeTurn, 650); };
  const invalid = msg => { blog(msg); setBattlePhase(battle, "player"); renderBattle(); save(); };
  if (action === "attack" || action === "skill") {
    if (action === "skill" && S.energy < 12) return invalid("Sem energia para a habilidade!");
    if (action === "skill") S.energy = clamp(S.energy - 12);
    const { dmg, crit } = applyPlayerAttack(battle, S.atk, action === "skill" ? 1.65 : 1);
    battle.shakeFoe = 1;
    blog(action === "skill"
      ? `✨ ${line().skill}! ${dmg} de dano${crit ? " CRÍTICO!" : ""}.`
      : `⚔️ ${S.name} ataca: ${dmg} de dano${crit ? " CRÍTICO!" : ""}.`);
    renderBattle(); after();
  } else if (action === "potion") {
    // Mesma regra pura do inventário: sem efeito, não consome nem provoca resposta.
    const r = applyItemUse(S, "pocao");
    if (!r.ok) return invalid(r.reason === "full-hp"
      ? "🧪 A vida já está cheia — guarda a poção."
      : "🧪 Sem poções na mochila!");
    blog("🧪 Poção de Lume: +40 de vida."); renderBattle(); after();
  } else if (action === "flee") {
    const chance = clamp(0.45 + (S.spd - battle.spd) * 0.04, 0.15, 0.9);
    if (Math.random() < chance) {
      blog("🏃 Fugiram!");
      setBattlePhase(battle, "flee-pending"); renderBattle(); save();
      setTimeout(() => endBattle("flee"), 500);
    } else { blog("🏃 Não conseguiu fugir!"); renderBattle(); after(); }
  }
}

/* ---------- telas / abas ---------- */
const SCREENS = ["home", "dungeon", "shop", "menu", "status", "story", "settings", "dev"];
function switchTab(name) {
  if (name === "dungeon" && S && isSleeping(S) && !inBattle) { blockedBySleep(); return; }
  applyTab(name);
}
function applyTab(name) {
  const navName = ["status", "story", "settings", "dev"].includes(name) ? "menu" : name;
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === navName));
  for (const n of SCREENS)
    $(`#tab-${n}`).classList.toggle("hidden", n !== name);
}
function showGame(greet = true) {
  $("#starter-screen").classList.add("hidden");
  $("#game-screen").classList.remove("hidden");
  if (greet) sayPhrase("greet");
  render();
}
let starterChoice = LINES[0].id;
const STARTER_ICON = { brumim: "🌑", cinzarel: "🦊", vazino: "🪆" };
function showStarter() {
  $("#game-screen").classList.add("hidden");
  $("#starter-screen").classList.remove("hidden");
  const list = $("#starter-list");
  list.innerHTML = "";
  for (const l of LINES) {
    const btn = document.createElement("button");
    btn.className = "starter" + (l.id === starterChoice ? " selected" : "");
    btn.type = "button"; btn.dataset.line = l.id;
    btn.innerHTML = `<span>${STARTER_ICON[l.id] || "👾"}</span>${l.stages[0].name}`;
    btn.addEventListener("click", () => {
      starterChoice = l.id;
      list.querySelectorAll(".starter").forEach(x => x.classList.toggle("selected", x === btn));
      renderStarterInfo();
    });
    list.appendChild(btn);
  }
  renderStarterInfo();
  $("#start-btn").disabled = false;
  $("#start-btn").onclick = () => {
    S = newGame(starterChoice, $("#monster-name").value.trim());
    save(); showGame();
    toast(`🎉 ${S.name} agora é seu companheiro! Alimente, brinque, treine — depois explore a masmorra.`);
  };
}
function renderStarterInfo() {
  const l = LINES.find(x => x.id === starterChoice);
  $("#starter-info").innerHTML =
    `<strong>${l.stages[0].name}</strong> <span class="chip">${l.stages[0].title}</span>
     <p>${l.stages[0].desc}</p>
     <p>${ico("icon_heart")} ${l.base.hp} · ⚔️${l.base.atk} 🛡️${l.base.def} 💨${l.base.spd} · Evolui: ${l.stages.map(x => x.name).join(" → ")}</p>`;
}

/* ---------- laço de animação ---------- */
function fitCanvas(cv) {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(200, Math.round(r.width * dpr));
  const h = Math.max(200, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}
function frame(now) {
  const t = now / 1000;
  if (!$("#starter-screen").classList.contains("hidden")) {
    const sc = $("#starter-canvas"), sctx = sc.getContext("2d");
    fitCanvas(sc);
    drawHomeScene(sctx, sc.width, sc.height, t);
    const l = LINES.find(x => x.id === starterChoice);
    const size = Math.min(sc.width * 0.78, sc.height * 0.6);
    if (!drawSprite(sctx, OW_BY_KIND[l.kind], sc.width / 2, sc.height * 0.80, size * 0.92, { t, bob: size * 0.02, float: FLOAT_KINDS.has(l.kind) }))
      drawMonster(sctx, sc.width / 2, sc.height * 0.80, size,
        { kind: l.kind, colors: l.colors, stage: 0, t, mood: "happy", pose: "play" });
  }
  if (S && !$("#game-screen").classList.contains("hidden")) {
    // tempo real (mesma regra do jogo fechado), 1x por segundo
    if (now - lastTick >= 1000) {
      lastTick = now;
      const { woke } = applyElapsed(S, Date.now());
      if (woke) sayPhrase("wake_full");
      nudgeNeeds();
      save(); render();
    }
    const m = isSleeping(S) ? "sleep"
      : performance.now() < moodUntil ? mood
      : S.hunger < 20 || S.happy < 20 || S.clean < 20 || S.poops >= 2 ? "sad"
      : S.energy < 15 ? "sleep" : "ok";
    const activePose = performance.now() < poseUntil ? pose : null;
    const hc = $("#home-canvas"), hctx = hc.getContext("2d");
    fitCanvas(hc);
    drawHomeScene(hctx, hc.width, hc.height, t);
    const groundY = hc.height * 0.90;
    const monsterSize = Math.min(hc.width * 0.82, hc.height * 0.74);
    // cocôs espalhados no chão
    const poopSpots = [[0.16, 0.915], [0.84, 0.905], [0.68, 0.93]];
    for (let i = 0; i < Math.min(S.poops, 3); i++)
      drawPoop(hctx, hc.width * poopSpots[i][0], hc.height * poopSpots[i][1], monsterSize * 0.34, t + i * 2);
    if (activePose === "evolve" || !drawSprite(hctx, OW_BY_KIND[monsterArt().kind], hc.width / 2, groundY,
        monsterSize * 0.94 * bgScale(S.stage) * (1 + S.stage * 0.18), { t, bob: monsterSize * 0.015, float: FLOAT_KINDS.has(monsterArt().kind) }))
      drawMonster(hctx, hc.width / 2, groundY, monsterSize, { ...monsterArt(), t, mood: m, pose: activePose });
    particles = particles.filter(p => p.life > 0);
    for (const p of particles) {
      p.x += p.vx * 0.016; p.y += p.vy * 0.016; p.vy -= 0.0012; p.life -= 0.012;
      hctx.globalAlpha = clamp(p.life, 0, 1);
      hctx.font = `${Math.max(20, hc.width * 0.055)}px system-ui`;
      const icon = { heart: "💗", star: "⭐", bubble: "🫧", sparkle: "✨" }[p.kind] || "⭐";
      hctx.fillText(icon, p.x * hc.width, p.y * hc.height);
    }
    hctx.globalAlpha = 1;

    if (dungeon && player) {
      // interpolação suave do movimento
      for (const e of [player]) {
        e.px += (e.x - e.px) * 0.22; e.py += (e.y - e.py) * 0.22;
      }
      const dc = $("#dungeon-canvas");
      drawDungeon(dc.getContext("2d"), dungeon, player, monsterArt(), [], t);
    }
    if (inBattle && battle) {
      const bc = $("#battle-canvas"), bctx = bc.getContext("2d");
      drawArena(bctx, bc.width, bc.height);
      battle.shakeMine *= 0.85; battle.shakeFoe *= 0.85;
      const bh = Math.min(bc.height * 0.62, 230);
      const mineX = bc.width * 0.24 + Math.sin(t * 40) * 9 * battle.shakeMine;
      const foeX = bc.width * 0.76 + Math.sin(t * 40) * 9 * battle.shakeFoe;
      const ground = bc.height * 0.92;
      if (!drawSprite(bctx, OW_BY_KIND[monsterArt().kind], mineX, ground,
          bh * bgScale(S.stage) * (1 + S.stage * 0.18), { flip: true, t, bob: bh * 0.02, float: FLOAT_KINDS.has(monsterArt().kind) }))
        drawMonster(bctx, mineX, ground, bh, { ...monsterArt(), t, mood: "ok" });
      const bt = BT_BY_ENEMY[battle.enemyId] || BT_BY_ENEMY[battle.foe?.kind?.id];
      const foeKey = bt ? bt[battle.shakeMine > 0.25 ? 1 : 0] : null;
      if (!foeKey || !drawSprite(bctx, foeKey, foeX, ground, bh, { t: t + 2, bob: bh * 0.015, float: FLOAT_ENEMIES.has(battle.enemyId) }))
        drawMonster(bctx, foeX, ground, bh,
          { kind: battle.kind, colors: battle.colors, stage: 0, t: t + 2, mood: "sad" });
      bctx.fillStyle = "#fff"; bctx.font = "700 26px system-ui"; bctx.textAlign = "center";
      bctx.fillText("VS", bc.width / 2, bc.height / 2);
      bctx.textAlign = "left";
    }
  }
  requestAnimationFrame(frame);
}


/* ---------- ferramentas de teste (SÓ no endereço de teste) ---------- */
const devTools = {
  coins() { S.coins += 1000; toast("🧪 +1000 moedas"); },
  energy() { S.energy = 100; toast("🧪 Energia cheia"); },
  hp() { S.hp = S.maxHp; toast("🧪 HP cheio"); },
  needs() {
    S.hunger = S.happy = S.energy = S.clean = S.bond = 100; S.poops = 0;
    toast("🧪 Necessidades cheias");
  },
  xp() { gainXp(100); toast("🧪 +100 XP"); },
  level() { gainXp(xpNeed(S.level) - S.xp); toast(`🧪 Nível ${S.level}`); },
  evolve() {
    if (S.stage >= 2) return toast("🧪 Já está no estágio final");
    evolve(true);
  },
  wake() {
    wakeUp(S); S.energy = 100;
    setMood("ok", 2); sayPhrase("wake_full");
    toast("🧪 Acordado, energia cheia");
  },
  floor() {
    if (inBattle || (S.encounter && S.encounter.pending)) return toast("🧪 Termine a batalha antes de pular o andar");
    S.floor++;
    S.dungeonRun = null;
    if (dungeon) startFloor();
    toast(`🧪 Andar ${S.floor}`);
  },
  items() {
    for (const [id, it] of Object.entries(ITEMS))
      S.inv[id] = (it.use === "toy" || it.use === "charm") ? 1 : (S.inv[id] || 0) + 5;
    toast("🧪 Mochila cheia: todos os itens");
  },
  bond() { S.bond = 100; toast("🧪 Vínculo 100"); },
  wipe() {
    if (!confirm("Limpar o save de teste? Monstro, moedas e progresso serão apagados deste aparelho.")) return;
    localStorage.removeItem(SAVE_KEY); S = null; dungeon = null; player = null;
    inBattle = false; battle = null; $("#battle-modal").classList.add("hidden");
    $("#coins").textContent = "0"; showStarter();
  },
};

/* ---------- eventos ---------- */
document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => switchTab(t.dataset.tab)));
document.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.goto)));
document.querySelectorAll("[data-action]").forEach(b =>
  b.addEventListener("click", () => { care[b.dataset.action](); save(); render(); }));
$("#evolve-btn").addEventListener("click", () => evolve());
$("#home-canvas").addEventListener("pointerdown", e => {
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  // só no bichinho (centro do palco), não no fundo inteiro
  if (((x - 0.5) / 0.36) ** 2 + ((y - 0.62) / 0.36) ** 2 <= 1) petMonster(x, y);
});
$("#home-canvas").addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); petMonster(); }
});
document.querySelectorAll("[data-dev]").forEach(b =>
  b.addEventListener("click", () => {
    if (!S && b.dataset.dev !== "wipe") return;
    devTools[b.dataset.dev]();
    if (S) { save(); render(); }
  }));
$("#enter-dungeon").addEventListener("click", () => { enterDungeon(); render(); });
document.querySelectorAll("[data-dir]").forEach(b => b.addEventListener("click", () => {
  const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[b.dataset.dir];
  move(d[0], d[1]);
}));
document.addEventListener("keydown", e => {
  if (!dungeon || $("#tab-dungeon").classList.contains("hidden")) return;
  const map = { ArrowUp: [0,-1], w: [0,-1], ArrowDown: [0,1], s: [0,1],
                ArrowLeft: [-1,0], a: [-1,0], ArrowRight: [1,0], d: [1,0] };
  const d = map[e.key] || map[e.key.toLowerCase()];
  if (d) { e.preventDefault(); move(d[0], d[1]); }
});
$("#train-hit").addEventListener("click", hitTrain);
$("#train-cancel").addEventListener("click", closeTrain);
document.querySelectorAll("[data-battle]").forEach(b =>
  b.addEventListener("click", () => battleAction(b.dataset.battle)));
$("#story-teaser").addEventListener("click", () => {
  const el = $("#story-line");
  el.textContent = "“Dizem que a porta só abre para quem tem um monstro que confia de verdade no dono. Vínculo, sabe? Ninguém da vila conseguiu ainda…” — Dona Coruja, lojista.";
  el.classList.remove("hidden");
});
$("#reset-btn").addEventListener("click", () => {
  if (!confirm("Recomeçar do zero? Seu monstro, moedas e progresso serão apagados deste aparelho.")) return;
  localStorage.removeItem(SAVE_KEY); S = null; dungeon = null; player = null;
  inBattle = false; battle = null; $("#battle-modal").classList.add("hidden");
  $("#dungeon-log").innerHTML = ""; $("#battle-log").innerHTML = "";
  $("#coins").textContent = "0"; showStarter();
});

/* ícones estáticos do HTML: <span data-icon="icon_coin"> vira a imagem da artista */
document.querySelectorAll("[data-icon]").forEach(el => {
  const u = iconUri(el.dataset.icon);
  if (u) el.innerHTML = `<img class="ico-img ${el.dataset.iconCls || ""}" src="${u}" alt="" aria-hidden="true">`;
});

/* ---------- início ---------- */
S = load();
if (S) {
  const restored = restoreDungeonRun(S.dungeonRun);
  if (restored) {
    dungeon = restored.dungeon; player = restored.player;
    enemyArts = [];
  }
  showGame(false);
  renderLogs();
  const savedBattle = dungeon ? restoreBattle(S.battleRun, dungeon) : null;
  if (savedBattle) {
    switchTab("dungeon");
    startBattle(savedBattle.foe, savedBattle);
  } else if (S.battleRun) { S.battleRun = null; if (!recoverPendingEncounter()) save(); }
  else recoverPendingEncounter();
} else showStarter();
requestAnimationFrame(frame);

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js?v=29", { updateViaCache: "none" }).then(r => r.update()).catch(() => {});
}

window.addEventListener("pagehide", () => { if (S) save(); });
window.addEventListener("pageshow", syncFromStorage);
window.addEventListener("storage", e => { if (e.key === SAVE_KEY) syncFromStorage(); });
document.addEventListener("visibilitychange", () => {
  if (!S) return;
  if (document.hidden) save(); else syncFromStorage();
});
