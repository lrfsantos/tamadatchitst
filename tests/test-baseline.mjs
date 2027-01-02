// Testes da estabilização final do ambiente de teste (correções A, B e C).
// Rodar: node tests/test-baseline.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { generateDungeon } from "../js/dungeon.js";
import {
  serializeBattle, restoreBattle, setBattlePhase, claimEnemyTurn, applyItemUse,
  applyPlayerAttack, applyEnemyTurn,
} from "../js/rules.js";

const mkBattle = (d, over = {}) => ({
  foe: d.enemies[0] || (d.enemies[0] = { x: 3, y: 3, alive: true }), shakeMine: 0, shakeFoe: 0, busy: false, phase: "player",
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
  assert.match(src, /umbra-pals-test-v49\.1/, "namespace de teste");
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
    console, URL,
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
  const testCache = stores.get("umbra-pals-test-v49.1");
  assert.ok(testCache, "cache de teste criado na instalação");
  for (const a of ["index.html", "js/app.js?v=491", "js/sprites.js?v=491", "js/rules.js?v=491",
                   "js/art.js?v=491", "js/data.js?v=491", "js/dungeon.js?v=491", "style.css?v=491",
                   "manifest.webmanifest", "icon.svg"])
    assert.ok(testCache.has(a), `precache inclui ${a} (arte embutida inclusa)`);
  await run("activate");
  assert.ok(!stores.has("umbra-pals-test-v8"), "cache antigo do próprio teste apagado");
  assert.ok(stores.has("umbra-pals-v8"), "cache do projeto principal preservado");
  assert.ok(stores.has("outro-app-v1"), "cache externo preservado");
  assert.equal(stores.get("umbra-pals-v8").get("index.html"), "de:umbra-pals-v8");
  // offline depois da instalação: responde do próprio cache
  let responded;
  handlers.fetch({ request: { method: "GET", url: "https://lrfsantos.github.io/tamadatchitst/index.html", mode: "navigate" },
    respondWith: p => { responded = p; } });
  assert.equal(await responded, "asset:index.html", "offline serve do cache de teste");
  // navegação offline sem hit cai para o index do próprio cache
  handlers.fetch({ request: { method: "GET", url: "https://lrfsantos.github.io/tamadatchitst/rota-qualquer", mode: "navigate" },
    respondWith: p => { responded = p; } });
  assert.equal(await responded, "asset:index.html");
  console.log("C service worker isolado OK (simulação)");
}

// A2) Dano real aplicado exatamente uma vez (rng fixo: sem crítico,
// fator 1.025; inimigo atk10 x def2 = 9 de dano; jogador atk20 x def2 = 19)
{
  const d = generateDungeon(2);
  const rng = () => 0.5;
  const player = () => ({ hp: 42, maxHp: 42, def: 2 });

  // recarga ANTES da resposta: dano cai uma vez, nem antes nem duplicado
  let b = mkBattle(d); setBattlePhase(b, "enemy-pending");
  let pl = player();
  b = reload(b, d);
  assert.equal(pl.hp, 42, "antes da resposta, nenhum dano ainda");
  let r = applyEnemyTurn(b, pl, rng);
  assert.deepEqual([r.acted, r.dmg, r.defeated], [true, 9, false]);
  assert.equal(pl.hp, 33, "dano inimigo aplicado de verdade");
  r = applyEnemyTurn(b, pl, rng);
  assert.equal(r.acted, false); assert.equal(pl.hp, 33, "sem segunda resposta");
  // recarga DEPOIS da resposta: pendência não ressuscita, HP não cai de novo
  b = reload(b, d);
  r = applyEnemyTurn(b, pl, rng);
  assert.equal(r.acted, false); assert.equal(pl.hp, 33, "reload pós-resposta não duplica dano");

  // golpe fatal do jogador: vitória sem resposta inimiga, mesmo recarregando
  b = mkBattle(d, { hp: 10 }); pl = player();
  r = applyPlayerAttack(b, 20, 1, rng);
  assert.deepEqual([r.dmg, r.victory], [19, true]);
  assert.ok(b.hp <= 0);
  setBattlePhase(b, "enemy-pending"); // mesmo se o fluxo agendar a resposta
  b = reload(b, d);
  r = applyEnemyTurn(b, pl, rng);
  assert.equal(r.acted, false, "inimigo morto não responde");
  assert.equal(pl.hp, 42, "vitória sem dano inimigo");

  // dano fatal do inimigo: derrota uma vez, sem resposta duplicada
  b = mkBattle(d); setBattlePhase(b, "enemy-pending");
  pl = { hp: 5, maxHp: 42, def: 2 };
  b = reload(b, d);
  r = applyEnemyTurn(b, pl, rng);
  assert.deepEqual([r.acted, r.dmg, r.defeated], [true, 9, true]);
  assert.equal(pl.hp, -4);
  r = applyEnemyTurn(b, pl, rng);
  assert.equal(r.acted, false); assert.equal(pl.hp, -4, "derrota sem dano duplicado");
  b = reload(b, d);
  assert.equal(applyEnemyTurn(b, pl, rng).acted, false);
  assert.equal(pl.hp, -4, "reload após derrota não reaplica dano");

  // golpe não fatal do jogador + recarga: resposta ainda vem, uma vez
  b = mkBattle(d, { hp: 26 }); pl = player();
  r = applyPlayerAttack(b, 20, 1, rng);
  assert.deepEqual([r.dmg, r.victory], [19, false]); assert.equal(b.hp, 7);
  setBattlePhase(b, "enemy-pending");
  b = reload(b, d); assert.equal(b.hp, 7, "HP do inimigo salvo junto");
  assert.equal(applyEnemyTurn(b, pl, rng).dmg, 9); assert.equal(pl.hp, 33);
  console.log("A2 dano real exatamente uma vez OK");
}

console.log("test-baseline OK — correções A, B e C");

// A3) Regressão do dono no Motorola: bater e sair/recarregar não pode
// devolver o turno ao jogador (ataques infinitos). Simula o loop exato:
// ataque -> save JSON -> reload -> tentar atacar de novo (bloqueado) ->
// resposta inimiga uma vez -> repetir; HP do jogador cai a cada ciclo.
{
  const d = generateDungeon(2);
  const rng = () => 0.5;
  let b = mkBattle(d, { hp: 100, maxHp: 100 });
  const pl = { hp: 100, maxHp: 100, def: 2 };
  for (let ciclo = 0; ciclo < 3; ciclo++) {
    assert.equal(b.phase, "player");
    applyPlayerAttack(b, 20, 1, rng);
    setBattlePhase(b, "enemy-pending"); // after() em app.js salva aqui
    b = reload(b, d); // sair/recarregar antes da resposta
    assert.equal(b.phase, "enemy-pending", "turno não volta ao jogador");
    assert.equal(b.busy, true, "ataque extra bloqueado após reload");
    const hpAntes = pl.hp;
    assert.equal(applyEnemyTurn(b, pl, rng).acted, true);
    assert.ok(pl.hp < hpAntes, "inimigo responde a cada ciclo");
  }
  console.log("A3 bater-e-sair sem turno infinito OK");
}

// D ferramentas de teste (só tamadatchitst): painel presente e ligado
{
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(html, /id="tab-dev"/, "painel dev no HTML");
  assert.match(html, /Ferramentas de teste/, "marcado como teste");
  for (const a of ["coins","energy","hp","needs","xp","level","evolve","wake","floor","items","wipe"])
    assert.ok(html.includes(`data-dev="${a}"`), `botão dev ${a}`);
  assert.match(app, /const devTools = \{/, "ações dev em app.js");
  assert.match(app, /S\.coins \+= 1000/, "+1000 moedas");
  assert.match(app, /"dev", "companions"\]/, "telas dev/companheiros registradas");
  console.log("D ferramentas de teste OK");
}

// E) Dormindo não abre a masmorra: aba bloqueada com zZz + mensagem,
// treinar/brincar continuam bloqueados.
{
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
  assert.match(html, /id="sleep-zzz"/, "zZz sobre o monstro no HTML");
  assert.match(css, /@keyframes zzz-float/, "animação zZz no CSS");
  assert.match(app, /name === "dungeon" && S && isSleeping\(S\)/, "aba Masmorra barrada dormindo");
  assert.match(app, /estou dormindo\. Toque em Acordar/, "mensagem clara ao tentar explorar dormindo");
  assert.match(app, /data-action="play"\], \[data-action="train"\], \[data-action="feed"\], \[data-action="bath"\], \[data-action="clean"\]/, "cuidados desabilitados dormindo");
  assert.match(app, /care = \{[\s\S]*play\(\) \{\s*if \(isSleeping\(S\)\)/, "brincar bloqueado na ação");
  assert.match(app, /train\(\) \{\s*if \(isSleeping\(S\)\)/, "treinar bloqueado na ação");
  assert.match(app, /feed\(\) \{\s*if \(isSleeping\(S\)\)/, "alimentar bloqueado dormindo");
  assert.match(app, /clean\(\) \{\s*if \(isSleeping\(S\)\)/, "limpar bloqueado dormindo");
  assert.match(app, /poopLater[\s\S]*isSleeping\(S\)/, "cocô pós-comida espera acordar");
  console.log("E dormindo sem masmorra (zZz + mensagem) OK");
}

// F) Toast (ex.: andar concluído) não bloqueia as setas: pointer-events
// none e longe dos controles de movimentação.
{
  const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
  const toastRule = css.match(/\.toast\{[^}]*\}/)[0];
  assert.match(toastRule, /pointer-events:none/, "toast não captura toque/clique");
  assert.match(toastRule, /top:/, "toast no topo, longe das setas");
  assert.doesNotMatch(toastRule, /bottom:/, "toast fora da área dos controles");
  console.log("F toast sem bloquear movimentação OK");
}

// G) Balão passageiro + carinho: fala em reação/ação/necessidade e some;
// tocar no bichinho dá mini bônus de vínculo com limite anti-farm.
{
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
  assert.match(html, /id="speech" class="speech" aria-live="polite" aria-hidden="true"><\/div>/,
    "balão começa escondido, sem texto constante");
  assert.match(css, /\.speech\{[^}]*opacity:0/, "balão invisível por padrão");
  assert.match(css, /\.speech\.show\{opacity:1\}/, "balão só aparece com .show");
  assert.match(app, /speechTimer = setTimeout\(\(\) => \{\s*el\.classList\.remove\("show"\)/,
    "balão some sozinho após alguns segundos");
  assert.ok(!app.includes("A gente vai explorar hoje?"), "sem convite de masmorra em loop");
  for (const k of ["greet","feed","play","bath","clean_done","train_good","need_hunger","pet"])
    assert.match(app, new RegExp(`${k}: \\[`), `frases variadas: ${k}`);
  assert.match(app, /function nudgeNeeds\(\)/, "necessidade baixa avisa");
  assert.match(app, /90000/, "aviso de necessidade com pausa longa");
  assert.match(html, /Toque nele para fazer carinho/, "carinho anunciado no canvas");
  assert.match(app, /function petMonster\(/, "carinho implementado");
  assert.match(app, /S\.pet\.count < 5/, "anti-farm: bônus no máximo 5x/dia");
  assert.match(app, /now - lastPetBonusAt >= 4000/, "anti-farm: 4s entre bônus");
  assert.match(app, /S\.bond = clamp\(S\.bond \+ 1\)/, "carinho sobe vínculo");
  assert.match(app, /burst\("heart", bonus \? 14 : 6, x, y\)/, "coração no ponto do toque");
  console.log("G balão passageiro + carinho OK");
}

// H) Masmorra sem andar ativo: hall de entrada, botão no dedão, transição (v28/v29)
{
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(html, /id="dungeon-empty"/, "instrução de estado vazio existe");
  assert.match(html, /id="dungeon-wrap" class="dungeon-wrap hidden"/, "canvas começa escondido sem andar");
  assert.match(html, /id="dungeon-joystick" class="joystick hidden"/, "joystick começa escondido sem andar");
  assert.match(app, /\$\("#dungeon-empty"\)\.classList\.toggle\("hidden", !!dungeon\)/,
    "instrução some quando há andar");
  assert.match(app, /\$\("#dungeon-wrap"\)\.classList\.toggle\("hidden", !dungeon\)/,
    "mapa só aparece com andar ativo");
  assert.match(app, /\$\("#dungeon-joystick"\)\.classList\.toggle\("hidden", !dungeon\)/,
    "joystick só aparece com andar ativo");
  const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
  assert.match(html, /class="dungeon-gate-art" data-icon="arena"/, "hall usa a arte da masmorra");
  assert.ok(html.indexOf('id="dungeon-empty"') < html.indexOf('id="enter-dungeon"'),
    "botão de entrada fica abaixo do hall, perto do dedão");
  assert.match(css, /\.dungeon-panel \.dungeon-empty\{[^}]*flex:1 1 auto/, "hall preenche a área vazia");
  assert.match(css, /\.dungeon-enter\{[^}]*min-height:64px/, "botão grande para o dedão");
  assert.match(html, /id="dungeon-transition"/, "véu de transição existe");
  assert.match(app, /function playDungeonTransitionNow\(\)/, "transição ao entrar implementada");
  console.log("H masmorra sem andar: hall + botão no dedão + transição OK");
}

// I) E2 Web Locks (v30): intenções transacionais, tombstone, degradado
{
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(html, /id="locks-warning"/, "banner de modo degradado existe");
  assert.match(app, /navigator\.locks\.request\(LOCK_NAME/, "Web Lock por save");
  assert.match(app, /const LOCK_NAME = `\$\{SAVE_KEY\}:write`/, "lock namespaced pela chave");
  assert.match(app, /_deleted: true/, "reset grava tombstone");
  assert.doesNotMatch(app, /localStorage\.removeItem/, "sem removeItem como reset");
  assert.match(app, /addEventListener\("pagehide", \(\) => \{ if \(releaseActiveTabHold\) releaseActiveTabHold\(\); \}\)/, "pagehide só libera aba ativa, não escreve");
  assert.match(app, /locks-unavailable/, "sem Web Locks bloqueia escrita");
  console.log("I E2 Web Locks + tombstone + degradado OK");
}

// J) Batalha 3/4 se encarando (v32): nunca perfil completo
{
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(app, /angleKey\(char, "frente34"\)/, "idle de batalha em 3/4");
  assert.doesNotMatch(app, /angleKey\((?:mineChar|foeChar), "(?:dir|esq)"\)/,
    "sem perfil completo dir/esq na batalha");
  assert.match(app, /dir: 1, flip: false/, "nosso lado olha para a direita");
  assert.match(app, /dir: -1, flip: true/, "inimigo espelhado olha para a esquerda");
  console.log("J batalha 3/4 se encarando OK");
}

// K) v33: segurar seta anda, bau de item != bau monstro, dor fallback
{
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const dun = readFileSync(new URL("../js/dungeon.js", import.meta.url), "utf8");
  const art = readFileSync(new URL("../js/art.js", import.meta.url), "utf8");
  assert.match(app, /dungeon-joystick/, "joystick substitui as setas");
  assert.match(app, /StepAccumulator/, "joystick repete o passo por acumulador");
  assert.match(app, /pointercancel/, "soltar/cancelar para");
  assert.match(app, /claimChest\(chest\)/, "abertura do bau marca animacao (claim unico)");
  assert.doesNotMatch(dun, /pose_bau|ang_bau/, "bau de item nao usa sprite do bau monstro");
  assert.match(dun, /openP/, "animacao de abertura do bau");
  assert.match(app, /fx\.type === "dor" && !pose/, "fallback de dor na batalha");
  assert.match(art, /hurt > 0/, "drawSprite aplica efeito de dor");
  console.log("K segurar seta + bau item + dor fallback OK");
}

// L) v34: terceiro inicial e a bonequinha de capuz; boneca de pano e a Costurinha
{
  const reg = readFileSync(new URL("../js/registry.js", import.meta.url), "utf8");
  assert.match(reg, /doll: "boneca_capuz"/, "inicial doll = bonequinha de capuz (registro central)");
  assert.match(reg, /costurinha: \{ char: "boneca_pano"/, "Costurinha = boneca de pano (registro central)");
  console.log("L mapeamento bonequinha x boneca de pano OK");
}

// M) v35: transicao de encontro + animacao de evolucao (so apresentacao)
{
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");
  const data = readFileSync(new URL("../js/data.js", import.meta.url), "utf8");
  assert.match(html, /id="encounter-transition"/, "overlay de encontro existe");
  assert.match(html, /id="encounter-foe-img"/, "sprite do inimigo na transicao");
  assert.match(html, /id="evolve-overlay"/, "overlay de evolucao existe");
  assert.match(html, /id="evolve-img"/, "sprite na evolucao");
  assert.match(app, /function showEncounterTransition\(name, enemyId\)/, "transicao implementada");
  assert.match(app, /\{ encounterTransition: true \}\)/, "encontro novo pede a transicao");
  assert.match(app, /presentBattleUi\(!!opts\.encounterTransition\)/,
    "transicao so no encontro novo, nao na retomada");
  assert.match(app, /presentBattleUi\(false\); \/\/ já em batalha/,
    "apresentacao idempotente reexibe o modal sem repetir transicao");
  assert.match(app, /battle\.busy \|\| encounterFxActive/, "botoes travados durante a transicao");
  assert.match(app, /function showEvolution\(evo\)/, "animacao de evolucao implementada");
  assert.match(app, /uiEffect\(\(\) => showEvolution\(evo\)\)/, "evolucao anima so depois do commit");
  assert.match(app, /phase-charge[\s\S]*phase-flash[\s\S]*phase-reveal/, "carga, clarão e revelação");
  assert.match(css, /@keyframes encounter-foe-in/, "inimigo surge da sombra");
  assert.match(css, /@keyframes evolve-charge/, "carga da evolucao");
  assert.match(css, /@keyframes evolve-reveal/, "revelacao da evolucao");
  // nenhuma evolucao nova inventada: mesmos estagios e niveis de antes
  assert.match(data, /EVOLVE_LEVELS = \[5, 10, 15\]/, "niveis de evolucao intactos");
  for (const n of ["Brumim", "Vesperro", "Noctivane", "Cinzarel", "Fumbra", "Eclipsia", "Vazino", "Ecoante", "Requiem"])
    assert.ok(data.includes(n), `estagio existente preservado: ${n}`);
  console.log("M transicao de encontro + evolucao OK");
}

// N) v36: revisão de animações — idle, dano, ataque, especial, carinho, 2.5D
{
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const art = readFileSync(new URL("../js/art.js", import.meta.url), "utf8");
  const dun = readFileSync(new URL("../js/dungeon.js", import.meta.url), "utf8");
  assert.match(art, /breathe = 0, lean = 0, glow = null/, "drawSprite respira/inclina/brilha");
  assert.match(app, /setPose\("pet", 1\.6\)/, "carinho tem pose própria");
  assert.match(app, /glow: activePose === "pet"/, "carinho brilha rosa");
  assert.match(app, /moodPose\?\.startsWith\("pose_"\)/, "feliz/dor só com pose real, senão 3/4");
  assert.match(app, /setBattleFx\("mine", "ataque"/, "ataque básico anima");
  assert.match(app, /setBattleFx\("mine", "especial"/, "especial anima diferente");
  assert.match(app, /setBattleFx\("foe", "ataque"[\s\S]*setBattleFx\("mine", "dor"/, "inimigo ataca, nosso sente dor");
  assert.match(app, /fx\.type === "especial" \? dir \* bh \* 0\.46/, "especial avança mais que o básico");
  assert.match(app, /impacto no alvo/, "estrela de impacto no alvo");
  assert.match(app, /facing = dx > 0 \? "frente34" : dx < 0 \? "frente34-esq"/,
    "exploração horizontal em 3/4, sem perfil completo");
  assert.match(dun, /const depth = 1\.42/, "escala por profundidade 2.5D");
  assert.match(dun, /stepBob/, "passo balança ao andar");
  console.log("N revisão de animações + exploração 2.5D OK");
}
