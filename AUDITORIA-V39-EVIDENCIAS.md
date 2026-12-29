# Umbra Pals v39 CORRIGIDA — evidências para reauditoria (Fase 1B 2.5D + masmorras finitas)

Base: `lrfsantos/tamadatchitst` main v38 `0528075c403603cd93b90d62d6545182207af8ff` (confirmada nesta rodada; main continua nela).
v39 continua LOCAL, sem commit na main, sem publicação, principal intocado. Esta branch `auditoria-v39` contém só evidências sobre a base v38.
Esta versão substitui as evidências anteriores após a auditoria que não aprovou a primeira v39.

## Correções pós-auditoria (bloqueios apontados)
1. **Câmera/desempenho:** render percorre só o viewport da câmera (+1 tile de margem), não o mapa inteiro (`js/dungeon.js`, vx0..vx1/vy0..vy1).
2. **Névoa:** `visibleTiles()` com cache por mapa/posição lógica (`cachedVisible`/`fogCacheStats`); não recalcula a cada frame.
3. **Oclusão:** `occlusionState()` participa da renderização; frente do arco desenhada antes/depois do jogador conforme posição (atrás/na passagem/à frente), fundo antes.
4. **Andares:** escada de volta pela sala inicial (andar 2/3 -> anterior, chegando na saída dele; descer de novo pelo portal), estado persistido.
5. **Guardião:** template explícito em pending/battleRun; fluxo de batalha consome `pending.template`; reload restaura atributos; expedição restaurada na inicialização.
6. **Conclusão:** teste G em `integration-tabs` percorre Guardião real (template, reload, vitória, conclusão e recompensa única); teste H cobre escada ida/volta persistida.
7. **ROADMAP:** reescrita revertida. Base v38 restaurada integralmente (fases 1A–1E, torre infinita endgame, sem tempo real); só o cabeçalho de status foi atualizado (Fase 1A aprovada/promovida na v38) e um registro v39 foi acrescentado ao final. Diff do ROADMAP: 24 linhas.
8. **Testes funcionais:** render com canvas gravador (viewport, fog cache, ordem da oclusão) em `tests/fase1b.mjs`; Guardião real e escada em `tests/integration-tabs.mjs` (G/H).

## Arquivos (17: 14 modificados, 3 novos, 0 removidos)
```
 README.md                     |  10 +++
 RELATORIO-FASE1B-2.5D.md      |  53 +++++++++++++++
 ROADMAP.md                    |  24 +++++--
 index.html                    |   4 +-
 js/app.js                     | 151 ++++++++++++++++++++++++++++++++++--------
 js/art.js                     |   4 +-
 js/dungeon.js                 |  67 ++++++++++++++++---
 js/expedition.js              | 150 +++++++++++++++++++++++++++++++++++++++++
 js/rules.js                   |  19 ++++--
 sw.js                         |   8 +--
 tests/fase1a-e2.mjs           |   2 +-
 tests/fase1a-persistencia.mjs |   2 +-
 tests/fase1a.mjs              |   4 +-
 tests/fase1b.mjs              | 111 +++++++++++++++++++++++++++++++
 tests/integration-battle.mjs  |   2 +-
 tests/integration-tabs.mjs    |  77 ++++++++++++++++++++-
 tests/test-baseline.mjs       |   8 +--
 17 files changed, 629 insertions(+), 67 deletions(-)
```
Novos: `js/expedition.js`, `tests/fase1b.mjs`, `RELATORIO-FASE1B-2.5D.md` (conteúdo integral no patch).
Diff completo: `AUDITORIA-V39-DIFF-v38-v39.patch` nesta branch (1134 linhas, SHA-256 8ed5085b52400ada204aa17115642084e65e36e349828f88fa1efbc49369f519), verificado com `git apply --check` + `git apply` sobre clone limpo da v38, reproduzindo byte a byte a árvore v39 corrigida.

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

## Save e compatibilidade
- Chave `umbra-pals-test-save-v1` inalterada; cache `umbra-pals-test-v39`.
- Expedição `schemaVersion: 2` (mode finite, dungeonId cripta_lume, seed, currentFloor, floors[], objective, boss, rewards.completionClaimed).
- Save legado `{dungeon,player}` sem schemaVersion continua legível; não é reinterpretado como expedição finita.

## Saída integral dos testes (reexecutados nesta rodada, todos exit 0)
```
=== node tests/smoke.mjs ===
smoke OK — dados e 200 masmorras conectadas
exit=0
=== node tests/fase0.mjs ===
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
=== node tests/test-baseline.mjs ===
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
=== node tests/fase1a.mjs ===
1A-puro fórmula/teto/sem-arredondamento OK
1A-puro incrementos/região segura OK
1A-puro proteção de 4 passos OK
1A-puro prioridade de evento especial/bloqueio OK
1A-puro regiões/tabela de encontros OK
1A-puro resolução única/serialização do encontro OK
1 encontro+reload OK (id=enc-my95g148-i, inimigo=sombriza, retorno=6,5)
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
=== node tests/fase1a-e2.mjs ===
E2-1 resolução simultânea exatamente-uma-vez OK
E2-2 criação simultânea de encontro OK (id=enc-my95g1fe-i)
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
=== node tests/fase1a-persistencia.mjs ===
persistência-puro verifyPersistedEncounter/Resolution OK
B persistência confirmada antes da batalha OK
A falha de gravação sem batalha OK
C recuperação do mesmo encontro OK (id=enc-my95g1pg-i)
resolução bloqueada/retry exatamente-uma-vez OK
D estado remoto mais recente OK
FASE1A-PERSISTENCIA OK — A/B/C/D + resolução bloqueada (E em integration-tabs E7/E8)
exit=0
=== node tests/integration-battle.mjs ===
A OK ataque normal+reload (HP 42->40, 1 resposta)
B OK vitória fatal+reload (coins 100->112, wins=1)
C OK derrota fatal+reload (HP final 11, coins 80)
D OK poção válida/sem efeito/sem estoque+reload
E OK aba velha adota batalha pendente (HP 30->28, 1 resposta)
INTEGRATION OK cenários A-E
exit=0
=== node tests/fase1b.mjs ===
câmera OK
visibilidade OK
oclusão OK
200 sementes x3 OK
expedição/guardião/recompensa OK
FASE1B OK
render viewport/fog/oclusão OK
guardião template/reload OK
exit=0
=== node tests/integration-tabs.mjs (execução 1) ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->40
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my95g2q8-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my95g2r2-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/H fase1b
exit=0
=== node tests/integration-tabs.mjs (execução 2) ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my95g3am-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my95g3bg-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/H fase1b
exit=0
=== node tests/integration-tabs.mjs (execução 3) ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=18
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my95g3wf-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my95g3xa-0cyk5rcy modal nas duas
F3 recuperação dupla OK saves A=0 B=1 eventos A=1 B=0 rev=1 modal nas duas
F4 aba atrasada OK saves A=2 B=0 eventos A=0 B=2 rev=2 convergiu
F5 segundo plano OK saves A=1 B=1 eventos A=1 B=1 rev=2 modal ao voltar
F6 reload OK saves A=0 B=0 eventos A=1 B=0 rev=1 modal nas duas
F7 resolução dupla OK saves A=1 B=2 eventos A=2 B=1 rev=3 wins=1 coins=112 modal fechado nas duas
F8 deferred txBusy OK saves A=0 B=1 eventos A=1 B=0 rev=1 deferred -> adoção pós-fila, modal nas duas
F9 resolução remota OK saves A=2 B=1 eventos A=1 B=0 rev=3 resolved, sem ressuscitar
G guardião real template/reload/vitória/conclusão única
H escada volta 2->1 pela inicial, 1->2 pelo portal
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/H fase1b
exit=0
```

## Limitações honestas
- Não testado em aparelho real/Motorola nem navegador real nesta rodada; prova é simulação Node.
- Arco de oclusão removido nas sementes em que bloquearia a única saída (547/600 mapas mantêm).
- Retry do passo de troca de andar reaplica a troca (idempotente pelo estado persistido).
- Aguardando reauditoria antes de commit/push na main/promoção.
