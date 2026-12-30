# Umbra Pals v40 — evidências para auditoria (navegação portais/escadas)

Sem commit do código, sem publicação, main do teste e principal intocados.
Esta branch contém somente este documento e o patch.

- Base: `lrfsantos/tamadatchitst` main v39 `8be573ce9195dd4994f86f2b4da7c3e724260342`
- Implementação v40: somente local (`~/workspace/monster-game-test/`, sem git local)
- Patch: `AUDITORIA-V40-DIFF-v39-v40.patch`, 684 linhas, SHA-256 `b450f0086ac86ab4da4ba38d7ad5a9d5160442cdfd2404500bbf4e73ba6b767b`
- Verificação do patch: `git apply --check` + `git apply` sobre clone limpo da v39, reproduzindo byte a byte os 9 arquivos locais.
- Diffstat: 9 arquivos, 255 inserções, 64 deleções. Modificados: `index.html`, `js/app.js`, `js/art.js`, `js/dungeon.js`, `js/expedition.js`, `sw.js`, `tests/fase1a.mjs`, `tests/integration-tabs.mjs`, `tests/test-baseline.mjs`. Novos/removidos: nenhum. `art.js`/`dungeon.js`/`expedition.js`/`sw.js`/`test-baseline` são só bump v39→v40/cache.

## Implementação

- Detecção: em `move()` (`js/app.js`), passo cujo destino é `dungeon.exit` (descer, andares 1/2) ou `dungeon.start` (subir, andares 2/3) não move: abre confirmação antes de qualquer gravação. Exit do andar 3 é o Guardião, não portal. Portal legado também confirma.
- Confirmação: modal `#floor-confirm` em `index.html` ("Deseja descer para o próximo andar (andar N)?" / "Deseja subir para o andar anterior (andar N)?"), botões Sim/Não, Enter/Esc no teclado, foco no Sim.
- Não: fecha sem mover e sem gravar (teste I compara o save byte a byte); a mesma passagem fica suprimida daquela posição até sair e voltar (rearma).
- Sim: executa o passo real pela transação existente (`saveFloorState`, posição exata, retry de persistência e Guardião da v39 preservados). Clique duplo não duplica; confirmação obsoleta de outra aba é descartada.
- Bloqueio: `floorConfirm`/`floorTransitionBusy` bloqueiam movimento e novas perguntas; abrir a pergunta para o hold-repeat da seta/toque.
- Anti-redisparo: chegada sobre o tile oposto nasce desarmada (`arrivalDisarm`) até o jogador sair dele; voltar à escada pergunta antes, nunca troca sozinho.

## Testes

Novo cenário I em `tests/integration-tabs.mjs`: pergunta abre sem mover/gravar, repetição não duplica janela, Não sem gravar e suprimido na posição, sair/voltar rearma, Sim desce uma vez, chegada desarmada, voltar à escada pergunta de subida, Não mantém andar. H/H2 e portal legado em `fase1a` atualizados para confirmar pelo botão real Sim.

Suíte completa e 10 execuções de integration-tabs reexecutadas nesta rodada, saída integral abaixo. Limitação: sem teste em aparelho/navegador real; validação no Motorola depende de publicar no teste com autorização.

## Saída integral — suíte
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
1 encontro+reload OK (id=enc-my9f3fqk-i, inimigo=sombriza, retorno=6,5)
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
E2-2 criação simultânea de encontro OK (id=enc-my9f3fzy-i)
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
C recuperação do mesmo encontro OK (id=enc-my9f3g70-i)
resolução bloqueada/retry exatamente-uma-vez OK
D estado remoto mais recente OK
FASE1A-PERSISTENCIA OK — A/B/C/D + resolução bloqueada (E em integration-tabs E7/E8)
exit=0
=== node tests/integration-battle.mjs ===
A OK ataque normal+reload (HP 42->39, 1 resposta)
B OK vitória fatal+reload (coins 100->112, wins=1)
C OK derrota fatal+reload (HP final 11, coins 80)
D OK poção válida/sem efeito/sem estoque+reload
E OK aba velha adota batalha pendente (HP 30->26, 1 resposta)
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
oclusão passagem/colisão gerada OK 547 arcos
saveFloorState origem exata OK
exit=0
```

## Saída integral — integration-tabs 10 execuções
```
=== integration-tabs run 1/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->40
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3i52-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3i62-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
=== integration-tabs run 2/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=17
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3j0v-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3j1z-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
=== integration-tabs run 3/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3jy9-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3jzl-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
=== integration-tabs run 4/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3kuu-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3kvr-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
=== integration-tabs run 5/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3lq4-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3lr1-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
=== integration-tabs run 6/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=17
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->37
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3mky-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3mly-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
=== integration-tabs run 7/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=10
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->35
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3ng9-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3nh8-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
=== integration-tabs run 8/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=17
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->40
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3oam-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3obl-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
=== integration-tabs run 9/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3p52-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3p5y-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
=== integration-tabs run 10/10 ===
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=17
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->38
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3pzv-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9f3q0v-0cyk5rcy modal nas duas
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
I navegação confirmação pergunta/Não sem gravar/Sim uma vez/anti-redisparo
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I fase1b
exit=0
```
