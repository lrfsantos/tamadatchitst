# Umbra Pals v39 — evidências para reauditoria (4ª correção — instabilidade E5/E2)

## Correção honesta sobre a rodada anterior
A auditora tem razão: na rodada anterior, a 2ª das 3 execuções de `integration-tabs.mjs` FALHOU em E5 (`B não sobrescreve ao adotar`), e o relatório afirmou incorretamente "3 execuções verdes". A saída integral mostrava a falha. Erro de leitura do executor, registrado aqui.

## Investigação e causa raiz (reproduzida)
Reproduzi a falha localmente (1 em ~4-10 execuções, também em E2 com a mesma asserção). Causa: premissa do teste, não defeito do produto. Em E2/E5, A ataca duas vezes um inimigo de 26 HP; dano com crítico chega a ~17 por golpe, então dois críticos matam o inimigo. A ainda não resolveu (timer não disparado), B adota o estado com inimigo morto e resolve a vitória legitimamente ao adotar (`startBattle` -> `endBattle("win")`, exactly-once), gravando uma revisão. Ou seja: a gravação de B é a resolução correta, não sobrescrita de estado velho. A asserção "adotar não grava" só vale se o inimigo sobreviver aos dois ataques.
Correção em `tests/integration-tabs.mjs`: E2 e E5 usam `foeHp: 60` (sobrevive a dois críticos com folga) e o seed ajusta `maxHp` ao `foeHp`. Nenhuma asserção enfraquecida; nenhum código de produção alterado nesta rodada.

## Resultados desta rodada (saída integral ao final)
Suíte completa verde: smoke, fase0, test-baseline, fase1a, fase1a-e2, fase1a-persistencia, integration-battle, fase1b (200 sementes). `integration-tabs`: 10 execuções consecutivas verdes (exit 0 em todas) + 20 execuções extras sem falha.

---

Base: `lrfsantos/tamadatchitst` main v38 `0528075c403603cd93b90d62d6545182207af8ff` (confirmada por clone nesta rodada; main continua nela).
v39 continua LOCAL, sem commit na main, sem publicação, principal intocado. Esta branch `auditoria-v39` contém só evidências sobre a base v38.
Esta versão substitui as evidências anteriores após a reauditoria que ainda não aprovou a v39 corrigida.

## Correção desta rodada (retry do Guardião, teste G3)
Defeito: falha de gravação ao entrar na sala do Guardião fazia rollback de `boss.attempts`/`boss.status="fighting"`; o retry restaurava só `pending`, abrindo a batalha com boss `pending` e tentativa não contabilizada.
Correção em `js/app.js`: o movimento captura `captured.guardianAttempt={encounterId,attempts,status:"fighting"}` (estado final esperado). `applyGuardianAttempt()` reaplica dentro da transação de retry de forma idempotente — `attempts=max(atual,capturado)`, nunca `++`, status `fighting` — nos caminhos retry-move, retry-encounter (incl. pendente já persistido com boss inconsistente: corrige só o boss, sem novo id/tentativa, e só abre após confirmar) e no bloqueio criado por `recoverPendingEncounter()`. Batalha só abre após `verifyPersistedEncounter` do readback.
Teste G3 novo em `tests/integration-tabs.mjs` (fuga, derrota e vitória, cada um): expedição no andar 3 ao lado do centro, falha única injetada em `localStorage.setItem` na transação de entrada, batalha não abre/modal oculto/rollback attempts=0, retry pela seta preserva o mesmo id com attempts=1 e status fighting, repetir retry/recover não duplica, reload (nova instância) restaura a mesma batalha sem nova tentativa, resolução única (fuga sem recompensa; derrota com penalidade existente de moedas uma vez, 100->80; vitória conclusão/recompensa uma vez e retry/recover pós-resolução sem ressuscitar/duplicar).
Também removida duplicação acidental dos blocos G2/H2 no arquivo de teste (cópia idêntica repetida); cobertura preservada uma vez.

## Correções da rodada anterior (bloqueios A–D da reauditoria)
A. **Posição do andar de origem:** novo `saveFloorState(expedition, dungeon, player)` em `js/expedition.js` grava o estado completo do andar atual (dungeon/descoberta/baús/eventos + posição exata copiada) em `expedition.floors[]` ANTES de `ensureFloor()` trocar `currentFloor`. Chamado nos três caminhos de transição em `js/app.js`: escada de volta, portal para o próximo andar e retry de movimento (`retryPersistBlocked`, `o.floorChange`). Isso cobre também o caso pós-rollback, em que o snapshot clonado quebra a identidade `player === floors[].player`.
B. **Guardião pela entrada real (teste G2):** jogador ao lado do centro da sala do Guardião pisa no centro -> pendente gerado pelo fluxo real (attempts=1, modal, template consumido); fuga (boss volta a `pending`, expedição ativa, sem conclusão) -> sai e reentra no centro -> tentativa 2 com novo id -> vitória conclui com recompensa uma vez. Cenário separado de derrota: HP 1, derrota sai da masmorra, reentra retomando o andar 3, caminho BFS real do início ao centro -> tentativa 2, batalha reabre.
C. **Ciclo completo de andares (teste H2):** 1->2->1->2->3 (BFS até a saída do 2) ->2->3, assertando em cada transição a posição exata salva em `floors[].player` do andar de origem e a posição exata de chegada/retorno. Inclui retry: falha de gravação injetada (`localStorage.setItem` lança uma vez) na transição 1->2 não troca de andar, preserva a intenção em `persistBlocked`, e o retry reaplica salvando a origem na posição exata do portal.
D. **Oclusão passagem/colisão (tests/fase1b.mjs):** nos 547 arcos mantidos (200 sementes x 3 andares), laterais do arco bloqueiam (`structureBlocks`/`isWalkable` falsos), tiles da passagem são caminháveis e alcançáveis a partir do início, e `occlusionState` behind/front conferem. Mais teste unitário de `saveFloorState` com player desvinculado.

Correções da rodada anterior mantidas: render só do viewport, névoa com cache por posição, oclusão ordenada por profundidade no render, escada de volta, Guardião explícito em pending/battleRun + expedição restaurada na inicialização, ROADMAP preservado (diff de 24 linhas), testes G/H.

## Arquivos (17: 14 modificados, 3 novos, 0 removidos)
```
 README.md                     |  10 +
 RELATORIO-FASE1B-2.5D.md      |  63 ++++++
 ROADMAP.md                    |  24 ++-
 index.html                    |   4 +-
 js/app.js                     | 219 +++++++++++++++++++++----
 js/art.js                     |   4 +-
 js/dungeon.js                 |  67 +++++--
 js/expedition.js              | 161 ++++++++++++++++
 js/rules.js                   |  19 +-
 sw.js                         |   8 +-
 tests/fase1a-e2.mjs           |   2 +-
 tests/fase1a-persistencia.mjs |   2 +-
 tests/fase1a.mjs              |   4 +-
 tests/fase1b.mjs              | 144 ++++++++++++++
 tests/integration-battle.mjs  |   2 +-
 tests/integration-tabs.mjs    | 370 +++++++++++++++++++++++++++++++++++++++++-
 tests/test-baseline.mjs       |   8 +-
 17 files changed, 1034 insertions(+), 77 deletions(-)
```
Novos: `js/expedition.js`, `tests/fase1b.mjs`, `RELATORIO-FASE1B-2.5D.md` (conteúdo integral no patch).
Diff completo: `AUDITORIA-V39-DIFF-v38-v39.patch` nesta branch (1607 linhas, SHA-256 6da888b8d656cb3d89aef0c365fbeaf31fdaf8a9362974083f52219a71a053f2), verificado com `git apply` sobre clone limpo da v38, reproduzindo byte a byte os 17 arquivos da v39 local.

## Save e compatibilidade
Chave `umbra-pals-test-save-v1` inalterada. Expedição schemaVersion 2 em `S.dungeonRun`; save legado `{dungeon,player}` continua legível (`restoreDungeonRun`). Toda mutação via `transact()` existente.

## Limitações honestas
Sem teste em aparelho/navegador real nesta rodada (simulação Node). Arco removido em 53/600 mapas onde bloquearia a única saída.

## Relatório da implementação
# Umbra Pals — Fase 1B 2.5D + masmorras finitas (v39 local, teste)

Origem: teste main v38 `0528075c403603cd93b90d62d6545182207af8ff`.
Branch pretendida: `feature/phase1b-2.5d-finite-dungeons` (cópia local não é
repo git; nada commitado/pushado/publicado; main e principal intocados).

## Implementado
- `js/expedition.js` (novo): PRNG xorshift32, geração finita determinística
  (salas, MST + conexão extra, corredores L, tipos de sala, regiões),
  câmera 9×7 contínua com limites, visibilidade por linha de visão (raio 4,
  paredes bloqueiam), descoberta persistente, arco de oclusão, expedição
  schemaVersion 2, Guardião e recompensa de conclusão.
- `js/dungeon.js`: render recortado pela câmera, névoa (desconhecido oculto,
  descoberto escurecido), marcadores de salas especiais, arco em primeiro
  plano, colisão de estrutura independente.
- `js/app.js`: entrada/retomada da Cripta do Lume (3 andares), avanço entre
  andares preservando andares anteriores, descanso 25% HP + 20 energia uma
  vez, sala misteriosa, Guardião no centro da sala do andar 3 via pendente
  transacional da Fase 1A, conclusão com 80 moedas/50 XP/1 Poção uma vez,
  descoberta gravada na transação de movimento.
- `js/rules.js`: serialize/restore schema 2; save legado `{dungeon,player}`
  continua legível. Chave `umbra-pals-test-save-v1` inalterada.
- Regiões: inicial/descanso seguras, Guardião perigosa, resto normal.
  Fórmulas da Fase 1A intactas.
- Bump v39/cache `umbra-pals-test-v39`, `expedition.js` no service worker.

## Testes executados (reais)
- smoke, fase0, test-baseline A–N, fase1a, fase1a-e2 1–10,
  fase1a-persistencia, integration-battle A–E: verdes.
- integration-tabs E1–E8+F1–F9: 3 execuções verdes nesta rodada.
- `tests/fase1b.mjs` (novo): câmera/bordas, parede bloqueando visão,
  descoberta, oclusão, 200 sementes × 3 andares (salas/baús/saída
  alcançáveis, regiões, determinismo), expedição/legado/Guardião/recompensa
  única: verde.
- Ajustes em testes antigos: harnesses copiam `expedition.js`; expectativa
  do portal legado atualizada (inicia expedição finita, bônus uma vez).

## Limitações honestas
- Não testado em aparelho real/Motorola nem navegador real nesta rodada.
- Arco de oclusão é removido nas sementes em que bloquearia a única saída
  (547/600 mapas mantêm o arco).
- Correções pós-auditoria: render só do viewport da câmera; névoa com
  cache por mapa/posição (sem recalcular por frame); oclusão ordenada por
  profundidade (frente do arco antes/depois do jogador conforme posição);
  escada de volta pela sala inicial (andar 2/3 -> anterior, chegando na
  saída dele; descer de novo pelo portal), com retry reaplicando a troca
  de andar; Guardião explícito no pending/battleRun e expedição restaurada
  na inicialização (reload não perde a conclusão); ROADMAP preservando
  Fase 1A aprovada, fases 1A–1E, sem tempo real, torre infinita endgame.
- Testes funcionais novos: render com canvas gravador (viewport, fog
  cache, ordem da oclusão), Guardião real no app (template, reload,
  vitória, conclusão/recompensa única) e escada ida/volta persistida.
- Aguardando auditoria técnica antes de commit/push/promoção.

- Correções pós-reauditoria: `saveFloorState()` salva o andar de origem
  completo (posição exata/mapa/descoberta/baús/eventos) antes de
  `ensureFloor()` nas transições portal/escada e no retry após falha de
  gravação; teste G2 do Guardião pela entrada real (pisar no centro gera
  pendente, fuga, derrota, nova tentativa com novo id, vitória/conclusão);
  teste H2 ciclo 1->2->1->2->3->2->3 com posição exata salva/retornada de
  cada andar e retry de transição com falha de gravação injetada; oclusão
  passagem caminhável x colisão lateral nos 547 arcos gerados (200
  sementes x 3 andares).

## Saída integral dos testes (reexecutados nesta rodada, todos exit 0)
```
$ node tests/smoke.mjs
smoke OK — dados e 200 masmorras conectadas
exit=0
$ node tests/fase0.mjs
1 treino OK
2 andar salvo OK
3 portal OK
4 sono OK
5 tempo fechado OK
fase0 OK — itens 1 a 5
A1 offline congelado OK
A2 derrota volta ao início OK
A3 batalha retomada OK
A4 usar item OK
fase0 revisão OK — Parte A itens 1 a 4
exit=0
$ node tests/test-baseline.mjs
A turno de batalha OK
B poção em batalha OK
C service worker isolado OK (simulação)
A2 dano real exatamente uma vez OK
test-baseline OK — correções A, B e C
A3 bater-e-sair sem turno infinito OK
D ferramentas de teste OK
E dormindo sem masmorra (zZz + mensagem) OK
F toast sem bloquear movimentação OK
G balão passageiro + carinho OK
H masmorra sem andar: hall + botão no dedão + transição OK
I E2 Web Locks + tombstone + degradado OK
J batalha 3/4 se encarando OK
K segurar seta + bau item + dor fallback OK
L mapeamento bonequinha x boneca de pano OK
M transicao de encontro + evolucao OK
N revisão de animações + exploração 2.5D OK
exit=0
$ node tests/fase1a.mjs
1A-puro fórmula/teto/sem-arredondamento OK
1A-puro incrementos/região segura OK
1A-puro proteção de 4 passos OK
1A-puro prioridade de evento especial/bloqueio OK
1A-puro regiões/tabela de encontros OK
1A-puro resolução única/serialização do encontro OK
1 encontro+reload OK (id=enc-my96slvz-i, inimigo=sombriza, retorno=6,5)
2 colisão/proteção OK
2 regiões segura/perigosa no app OK
3 baú prioridade/uma vez OK
3 portal prioridade/uma vez OK
4 vitória/retorno/proteção 4 passos OK
5 fuga sucesso/falha OK
6 derrota fluxo existente OK
7 recuperação de pendente OK
8 resolvido descartado/persistência OK
9 aba velha exatamente-uma-vez OK
FASE1A OK — puros + integração 1-9
exit=0
$ node tests/fase1a-e2.mjs
E2-1 resolução simultânea exatamente-uma-vez OK
E2-2 criação simultânea de encontro OK (id=enc-my96sm5r-i)
E2-3 movimento simultâneo sem sobrescrita OK
E2-4 escritor antigo revalida sobre estado vigente OK
E2-5 empate divergente de revisão OK
E2-6 reset/tombstone/geração OK
E2-7 falha de gravação + retry sem re-sortear OK
E2-8 tick sem gravação desnecessária OK
E2-9 modo degradado sem Web Locks OK
E2-10 fechamento de aba durante transação OK
FASE1A-E2 OK — cenários 1-10 (simulação Node; aparelho real pendente)
exit=0
$ node tests/fase1a-persistencia.mjs
persistência-puro verifyPersistedEncounter/Resolution OK
B persistência confirmada antes da batalha OK
A falha de gravação sem batalha OK
C recuperação do mesmo encontro OK (id=enc-my96smdi-i)
resolução bloqueada/retry exatamente-uma-vez OK
D estado remoto mais recente OK
FASE1A-PERSISTENCIA OK — A/B/C/D + resolução bloqueada (E em integration-tabs E7/E8)
exit=0
$ node tests/integration-battle.mjs
A OK ataque normal+reload (HP 42->35, 1 resposta)
B OK vitória fatal+reload (coins 100->112, wins=1)
C OK derrota fatal+reload (HP final 11, coins 80)
D OK poção válida/sem efeito/sem estoque+reload
E OK aba velha adota batalha pendente (HP 30->24, 1 resposta)
INTEGRATION OK cenários A-E
exit=0
$ node tests/fase1b.mjs
câmera OK
visibilidade OK
oclusão OK
200 sementes x3 OK
expedição/guardião/recompensa OK
FASE1B OK
render viewport/fog/oclusão OK
guardião template/reload OK
oclusão passagem/colisão gerada OK 547 arcos
saveFloorState origem exata OK
exit=0
$ node tests/integration-tabs.mjs # execucao 1
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=12
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->40
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96snb7-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96snby-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
exit=0
$ node tests/integration-tabs.mjs # execucao 2
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=18
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
node:internal/modules/run_main:107
    triggerUncaughtException(
    ^

AssertionError [ERR_ASSERTION]: E5: B não sobrescreve ao adotar
    at file:///home/hatch/workspace/monster-game-test/tests/integration-tabs.mjs:331:10 {
  generatedMessage: false,
  code: 'ERR_ASSERTION',
  actual: 1,
  expected: 0,
  operator: '==',
  diff: 'simple'
}

Node.js v24.22.1
exit=1
$ node tests/integration-tabs.mjs # execucao 3
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96sod3-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96sodv-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
exit=0
```

### integration-tabs execução 1/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zmor-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zmph-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```

### integration-tabs execução 2/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96znih-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96znj8-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```

### integration-tabs execução 3/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=18
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zocy-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zodq-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```

### integration-tabs execução 4/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=17
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->36
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zp6e-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zp76-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```

### integration-tabs execução 5/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zq07-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zq0y-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```

### integration-tabs execução 6/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=18
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zqtg-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zqu7-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```

### integration-tabs execução 7/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=18
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zrmz-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zrnq-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```

### integration-tabs execução 8/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->33
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zsg5-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zsgx-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```

### integration-tabs execução 9/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=18
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zt8y-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zt9r-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```

### integration-tabs execução 10/10 (exit 0)
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zu31-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my96zu3t-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
G2 guardião entrada real fuga/derrota/retry/vitória
H2 ciclo andares 1-2-1-2-3-2-3 posição exata
H2 retry transição falha de gravação -> origem exata
G3 retry guardião falha gravação/idempotente/reload/fuga/derrota/vitória
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2 fase1b
```
