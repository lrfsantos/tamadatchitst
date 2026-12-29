# Umbra Pals v39 — evidências para auditoria (Fase 1B 2.5D + masmorras finitas)

Base: `lrfsantos/tamadatchitst` main v38 `0528075c403603cd93b90d62d6545182207af8ff` (confirmada por clone nesta rodada).
v39 continua LOCAL, sem commit na main, sem publicação. Esta branch `auditoria-v39` contém só evidências sobre a base v38; main e principal intocados.

## Arquivos (17: 14 modificados, 3 novos, 0 removidos)
```
 README.md                     |  10 ++
 RELATORIO-FASE1B-2.5D.md      |  46 ++++++++++
 ROADMAP.md                    | 208 ++++++++++++++++++++----------------------
 index.html                    |   4 +-
 js/app.js                     | 126 +++++++++++++++++++------
 js/art.js                     |   4 +-
 js/dungeon.js                 |  34 ++++++-
 js/expedition.js              | 150 ++++++++++++++++++++++++++++++
 js/rules.js                   |  19 +++-
 sw.js                         |   8 +-
 tests/fase1a-e2.mjs           |   2 +-
 tests/fase1a-persistencia.mjs |   2 +-
 tests/fase1a.mjs              |   4 +-
 tests/fase1b.mjs              |  60 ++++++++++++
 tests/integration-battle.mjs  |   2 +-
 tests/integration-tabs.mjs    |   2 +-
 tests/test-baseline.mjs       |   8 +-
 17 files changed, 528 insertions(+), 161 deletions(-)
```
Novos: `js/expedition.js`, `tests/fase1b.mjs`, `RELATORIO-FASE1B-2.5D.md` (conteúdo integral no patch).
Diff completo: `AUDITORIA-V39-DIFF-v38-v39.patch` nesta branch (1084 linhas, SHA-256 c95c9b5bb29042604b52454c5734b02dc3fdb18daed1099b9d61f8066f8d5919), aplicável com `git apply` sobre a v38.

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
- Voltar a andar anterior: estado preservado na expedição, mas não há
  escada de retorno no mapa ainda (sair e retomar volta ao andar atual).
- Retry de movimento após falha de gravação no passo de avanço de andar
  reaplica o passo, não o avanço (limitação conhecida).
- Aguardando auditoria técnica antes de commit/push/promoção.


## Save e compatibilidade
- Chave inalterada: `umbra-pals-test-save-v1` (`js/data.js:68`).
- Expedição nova: `schemaVersion:2, mode:"finite", runId, dungeonId:"cripta_lume", seed, status, currentFloor, floors[], objective, boss, rewards.completionClaimed` (`js/expedition.js:119`); cada andar guarda mapa/salas/regiões/baús/descoberta/posição.
- Legado `{dungeon,player}` sem schemaVersion continua legível (`js/rules.js:49,59` distingue schema 2); coberto em `tests/fase1b.mjs`.

## Verificação funcional (evidência em teste, não aparelho real)
- Câmera 9×7 contínua com limites: `tests/fase1b.mjs` "câmera OK".
- Visão bloqueada por parede + descoberta persistente: "visibilidade OK".
- Oclusão arco/colisão independente: "oclusão OK".
- 200 sementes × 3 andares alcançáveis/regiões/determinismo: "200 sementes x3 OK" (547/600 mapas mantêm arco; removido onde bloquearia saída).
- Guardião/recompensa única 80/50/1 Poção: "expedição/guardião/recompensa OK".
- Limitações: sem aparelho/navegador real; sem escada de retorno a andar anterior; retry do avanço de andar reaplica passo.

## Testes executados nesta rodada (comandos e saída integral)
Comandos: `node tests/{smoke,fase0,test-baseline,fase1a,fase1a-e2,fase1a-persistencia,integration-battle,fase1b}.mjs` e `node tests/integration-tabs.mjs` ×3. Todos exit 0.

```
=== node tests/smoke.mjs
smoke OK — dados e 200 masmorras conectadas
exit=0
=== node tests/fase0.mjs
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
=== node tests/test-baseline.mjs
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
=== node tests/fase1a.mjs
1A-puro fórmula/teto/sem-arredondamento OK
1A-puro incrementos/região segura OK
1A-puro proteção de 4 passos OK
1A-puro prioridade de evento especial/bloqueio OK
1A-puro regiões/tabela de encontros OK
1A-puro resolução única/serialização do encontro OK
1 encontro+reload OK (id=enc-my94yifx-i, inimigo=sombriza, retorno=6,5)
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
=== node tests/fase1a-e2.mjs
E2-1 resolução simultânea exatamente-uma-vez OK
E2-2 criação simultânea de encontro OK (id=enc-my94yipt-i)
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
=== node tests/fase1a-persistencia.mjs
persistência-puro verifyPersistedEncounter/Resolution OK
B persistência confirmada antes da batalha OK
A falha de gravação sem batalha OK
C recuperação do mesmo encontro OK (id=enc-my94yix2-i)
resolução bloqueada/retry exatamente-uma-vez OK
D estado remoto mais recente OK
FASE1A-PERSISTENCIA OK — A/B/C/D + resolução bloqueada (E em integration-tabs E7/E8)
exit=0
=== node tests/integration-battle.mjs
A OK ataque normal+reload (HP 42->34, 1 resposta)
B OK vitória fatal+reload (coins 100->112, wins=1)
C OK derrota fatal+reload (HP final 11, coins 80)
D OK poção válida/sem efeito/sem estoque+reload
E OK aba velha adota batalha pendente (HP 30->26, 1 resposta)
INTEGRATION OK cenários A-E
exit=0
=== node tests/fase1b.mjs
câmera OK
visibilidade OK
oclusão OK
200 sementes x3 OK
expedição/guardião/recompensa OK
FASE1B OK
exit=0

=== integration-tabs run 1
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=18
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my94ykqn-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my94ykrd-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 sincronização visual
exit=0
=== integration-tabs run 2
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=18
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->40
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my94yl4r-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my94yl5g-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 sincronização visual
exit=0
=== integration-tabs run 3
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=17
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->38
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my94ylix-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my94yljr-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 sincronização visual
exit=0

```
