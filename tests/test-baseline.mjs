// Testes da estabilização final do ambiente de teste (correções A, B e C).
// Rodar: node tests/test-baseline.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { generateDungeon } from "../js/dungeon.js";
import {
  serializeBattle, restoreBattle, setBattlePhase, claimEnemyTurn, applyItemUse,
} from "../js/rules.js";

const mkBattle = (d, over = {}) => ({
  foe: d.enemies[0], shakeMine: 0, shakeFoe: 0, busy: false, phase: "player",
  name: "Vigília de Lume", kind: "eye", colors: { body: "#241d45" },
  hp: 12, maxHp: 26, atk: 10, def: 2, spd: 9, xp: 19, coins: 12,
  enemyId: "olhudo", ...over,
});
const reload = (battle, d) =>
  restoreBattle(JSON.parse(JSON.stringify(serializeBattle(battle, d))), d);

// A) Turno de batalha após recarregar
{
  const d = generateDungeon(2);

  // turno do jogador disponível: retoma destravada, sem resposta pendente
  let back = reload(mkBattle(d), d);
  assert.equal(back.phase, "player");
  assert.equal(back.busy, false);
  assert.equal(claimEnemyTurn(back), false, "sem pendência, inimigo não ataca");

  // jogador agiu e recarregou antes da resposta: pendente, travada, HPs juntos
  const acted = mkBattle(d, { hp: 5 });
  setBattlePhase(acted, "enemy-pending");
  back = reload(acted, d);
  assert.equal(back.phase, "enemy-pending", "recarga após ação mantém a pendência");
  assert.equal(back.busy, true, "sem ação extra do jogador");
  assert.equal(back.hp, 5, "HP do inimigo salvo junto com a fase");
  assert.equal(back.enemyId, "olhudo", "identidade do inimigo preservada");
  assert.equal(back.coins, 12); assert.equal(back.xp, 19);
  // resposta executada uma única vez
  assert.equal(claimEnemyTurn(back), true, "resposta pendente é consumida");
  assert.equal(back.phase, "player"); assert.equal(back.busy, false);
  assert.equal(claimEnemyTurn(back), false, "não há segunda resposta do mesmo turno");
  // e o estado já consumido, se salvo/recarregado, não ressuscita a pendência
  back = reload(back, d);
  assert.equal(back.phase, "player");
  assert.equal(claimEnemyTurn(back), false);

  // golpe fatal do jogador: fase pendente com HP<=0 resolve vitória sem
  // resposta (app.js checa hp<=0 antes de agendar foeTurn; aqui a fase
  // continua serializável e a pendência não vira ataque se já morreu)
  const fatal = mkBattle(d, { hp: 0 });
  setBattlePhase(fatal, "enemy-pending");
  back = reload(fatal, d);
  assert.equal(back.hp, 0, "vitória antes da resposta: HP zerado preservado");

  // derrota na resposta: jogador com HP<=0 e fase já consumida retoma sem
  // nova pendência (app.js resolve a derrota na retomada)
  const lost = mkBattle(d);
  setBattlePhase(lost, "enemy-pending");
  assert.equal(claimEnemyTurn(lost), true);
  back = reload(lost, d);
  assert.equal(back.phase, "player", "derrota não gera resposta extra ao recarregar");

  // fuga bem-sucedida pendente sobrevive ao reload
  const fled = mkBattle(d);
  setBattlePhase(fled, "flee-pending");
  back = reload(fled, d);
  assert.equal(back.phase, "flee-pending");
  assert.equal(back.busy, true);

  // save antigo sem fase: turno do jogador, sem punir nem travar
  const old = JSON.parse(JSON.stringify(serializeBattle(mkBattle(d), d)));
  delete old.phase; delete old.enemyId;
  back = restoreBattle(old, d);
  assert.equal(back.phase, "player", "save antigo compatível");
  assert.equal(back.busy, false);
  // fase inválida também cai para o turno do jogador
  back = restoreBattle({ ...old, phase: "banana" }, d);
  assert.equal(back.phase, "player");
  console.log("A turno de batalha OK");
}

// B) Poção durante a batalha (mesma regra pura do inventário)
{
  const base = () => ({ hp: 42, maxHp: 42, energy: 50, hunger: 50, happy: 50,
    bond: 10, inv: { pocao: 1 } });
  // HP cheio: não consome, quantidade preservada (app.js não chama a
  // resposta inimiga nesse caminho — ação inválida)
  let s = base();
  assert.deepEqual(applyItemUse(s, "pocao"), { ok: false, reason: "full-hp" });
  assert.equal(s.inv.pocao, 1, "poção preservada com HP cheio");
  assert.equal(s.hp, 42);
  // HP parcial: consome e cura 40 com teto
  s = { ...base(), hp: 30 };
  assert.equal(applyItemUse(s, "pocao").ok, true);
  assert.equal(s.hp, 42); assert.equal(s.inv.pocao, undefined);
  // HP perto de zero: consome e cura normalmente
  s = { ...base(), hp: 1 };
  assert.equal(applyItemUse(s, "pocao").ok, true);
  assert.equal(s.hp, 41);
  // sem poções: não executa
  s = { ...base(), hp: 10, inv: {} };
  assert.deepEqual(applyItemUse(s, "pocao"), { ok: false, reason: "missing" });
  assert.equal(s.hp, 10);
  console.log("B poção em batalha OK");
}

// C) Isolamento do service worker (simulação determinística em Node;
// não substitui testar dois SWs reais na mesma origem — ver RELATORIO)
{
  const src = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  assert.match(src, /umbra-pals-test-v9/, "namespace de teste");
  assert.ok(!src.includes('"umbra-pals-v'), "sem nome de cache de produção");
  assert.match(src, /js\/sprites\.js/, "sprites.js no precache");

  const stores = new Map(); // nome -> Map(url -> resposta)
  const mkCache = name => ({
    addAll: async urls => { for (const u of urls) stores.get(name).set(u, `asset:${u}`); },
    match: async req => stores.get(name).get(typeof req === "string" ? req : req.url),
    put: async (req, res) => stores.get(name).set(typeof req === "string" ? req : req.url, res),
  });
  for (const n of ["umbra-pals-v8", "umbra-pals-test-v8", "outro-app-v1"])
    stores.set(n, new Map([["index.html", `de:${n}`]]));
  const handlers = {};
  const sandbox = {
    console,
    fetch: async () => { throw new Error("offline"); },
    caches: {
      open: async name => { if (!stores.has(name)) stores.set(name, new Map()); return mkCache(name); },
      keys: async () => [...stores.keys()],
      delete: async name => stores.delete(name),
      match: async () => { throw new Error("consulta global proibida neste SW"); },
    },
    self: {
      addEventListener: (ev, fn) => { handlers[ev] = fn; },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  const run = async ev => {
    let p; handlers[ev]({ waitUntil: x => { p = x; } }); await p;
  };
  await run("install");
  const testCache = stores.get("umbra-pals-test-v9");
  assert.ok(testCache, "cache de teste criado na instalação");
  for (const a of ["index.html", "js/app.js", "js/sprites.js", "js/rules.js",
                   "js/art.js", "js/data.js", "js/dungeon.js", "style.css",
                   "manifest.webmanifest", "icon.svg"])
    assert.ok(testCache.has(a), `precache inclui ${a} (arte embutida inclusa)`);
  await run("activate");
  assert.ok(!stores.has("umbra-pals-test-v8"), "cache antigo do próprio teste apagado");
  assert.ok(stores.has("umbra-pals-v8"), "cache do projeto principal preservado");
  assert.ok(stores.has("outro-app-v1"), "cache externo preservado");
  assert.equal(stores.get("umbra-pals-v8").get("index.html"), "de:umbra-pals-v8");
  // offline depois da instalação: responde do próprio cache
  let responded;
  handlers.fetch({ request: { method: "GET", url: "index.html" },
    respondWith: p => { responded = p; } });
  assert.equal(await responded, "asset:index.html", "offline serve do cache de teste");
  // navegação offline sem hit cai para o index do próprio cache
  handlers.fetch({ request: { method: "GET", url: "rota-qualquer" },
    respondWith: p => { responded = p; } });
  assert.equal(await responded, "asset:index.html");
  console.log("C service worker isolado OK (simulação)");
}

console.log("test-baseline OK — correções A, B e C");
