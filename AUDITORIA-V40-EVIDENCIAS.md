# Auditoria v40 — evidências (correção pós-auditoria)

Base v39 `8be573ce9195dd4994f86f2b4da7c3e724260342`. Main do teste segue v39; principal intocado; v40 só local.

## Correção pontual
`move()` agora bloqueia qualquer movimento externo enquanto `floorTransitionBusy` está ativo (só a chamada interna `confirmedTransition` executa), com `stopHold()`; o intervalo de hold também para. O bloqueio cai no `finally` de `answerFloorConfirm`, inclusive em falha de persistência, preservando o retry existente.

## Teste novo J (transação suspensa)
Web Lock segurado por promessa controlada; Sim clicado com a transação pendente; repetição de teclado (eventos keydown reais), toque (pointerdown/pointerup reais nos botões data-dir) e chamadas diretas não movem, não gravam, não abrem nova confirmação. Liberado o lock: exatamente uma descida, chegada na escada do andar 2, bloqueio liberado, chegada desarmada. Depois: toque real sai da escada, teclado real volta e pergunta subida, Esc cancela mantendo o andar.

Patch: 760 linhas, 9 arquivos, 331 inserções, 64 deleções, SHA-256 `69d6c462ee260442c04f7bf323fdcffd07f2b48452f7f5223d3f1462bd0dc413`. Verificado com `git apply` em clone limpo da v39, reproduzindo byte a byte a v40 local.

## Testes (exit 0, saída integral abaixo)
Suíte completa + integration-tabs 10 execuções consecutivas.


### smoke
```
smoke OK — dados e 200 masmorras conectadas
```

### fase0
```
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
```

### test-baseline
```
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
```

### fase1a
```
1A-puro fórmula/teto/sem-arredondamento OK
1A-puro incrementos/região segura OK
1A-puro proteção de 4 passos OK
1A-puro prioridade de evento especial/bloqueio OK
1A-puro regiões/tabela de encontros OK
1A-puro resolução única/serialização do encontro OK
1 encontro+reload OK (id=enc-my9gghp5-i, inimigo=sombriza, retorno=6,5)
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
```

### fase1a-e2
```
E2-1 resolução simultânea exatamente-uma-vez OK
E2-2 criação simultânea de encontro OK (id=enc-my9ggi2c-i)
E2-3 movimento simultâneo sem sobrescrita OK
E2-4 escritor antigo revalida sobre estado vigente OK
E2-5 empate divergente de revisão OK
E2-6 reset/tombstone/geração OK
E2-7 falha de gravação + retry sem re-sortear OK
E2-8 tick sem gravação desnecessária OK
E2-9 modo degradado sem Web Locks OK
E2-10 fechamento de aba durante transação OK
FASE1A-E2 OK — cenários 1-10 (simulação Node; aparelho real pendente)
```

### fase1a-persistencia
```
persistência-puro verifyPersistedEncounter/Resolution OK
B persistência confirmada antes da batalha OK
A falha de gravação sem batalha OK
C recuperação do mesmo encontro OK (id=enc-my9ggic0-i)
resolução bloqueada/retry exatamente-uma-vez OK
D estado remoto mais recente OK
FASE1A-PERSISTENCIA OK — A/B/C/D + resolução bloqueada (E em integration-tabs E7/E8)
```

### integration-battle
```
A OK ataque normal+reload (HP 42->38, 1 resposta)
B OK vitória fatal+reload (coins 100->112, wins=1)
C OK derrota fatal+reload (HP final 11, coins 80)
D OK poção válida/sem efeito/sem estoque+reload
E OK aba velha adota batalha pendente (HP 30->28, 1 resposta)
INTEGRATION OK cenários A-E
```

### fase1b
```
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
```

### integration-tabs execução 1
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->34
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggjik-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggjjo-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

### integration-tabs execução 2
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->40
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggkm6-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggkn9-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

### integration-tabs execução 3
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9gglqc-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9gglrh-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

### integration-tabs execução 4
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->40
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggmwr-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggmxm-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

### integration-tabs execução 5
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=19
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggo1z-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggo3l-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

### integration-tabs execução 6
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=14
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggp87-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggp9a-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

### integration-tabs execução 7
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggqev-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggqg0-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

### integration-tabs execução 8
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggrpq-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggrqv-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

### integration-tabs execução 9
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->38
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggsxa-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggsyo-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

### integration-tabs execução 10
```
E1 adoção sem recursão OK saves A=3 B=0 eventos A=0 B=1 rev=3 eventos=1 foeHp=20
E2 ação após adoção OK saves A=4 B=1 eventos A=1 B=2 rev=5 sincroniza A->B e B->A
E3 resposta única OK saves A=4 B=0 eventos A=0 B=0 rev=4 HP 42->39
E4 vitória fatal OK saves A=0 B=1 eventos A=0 B=1 rev=4 wins=1 coins=112
E5 aba antiga OK saves A=5 B=0 eventos A=0 B=3 rev=5 rev estável=5
E6 log espelhado OK saves A=3 B=1 eventos A=1 B=1 rev=4 linhas=3
E7 resolução duplicada vitória OK saves A=2 B=1 eventos A=1 B=1 rev=3 wins=1 coins=112 proteção=4
E8 resolução duplicada derrota OK saves A=3 B=1 eventos A=1 B=2 rev=4 hp=11 coins=80 proteção=4
F encontro por movimento A OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggu48-0cyk5rcy modal nas duas
F encontro por movimento B OK saves A=1 B=1 eventos A=1 B=1 rev=2 id=enc-my9ggu5d-0cyk5rcy modal nas duas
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
J transição suspensa teclado/toque repetidos bloqueados/uma transição/bloqueio liberado
INTEGRATION-TABS OK cenários E1-E8 + F1-F9 + G/G2/G3/H/H2/I/J fase1b
```

Limitação: sem aparelho/navegador real nesta rodada.
