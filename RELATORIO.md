# RELATÓRIO CONSOLIDADO — UMBRA PALS (para auditoria independente)

Data: 2026-12-28. Repositório de teste: `lrfsantos/tamadatchitst`, branch `main`
(publicado em https://lrfsantos.github.io/tamadatchitst/). Repositório principal
`lrfsantos/tamadatchi` **não foi tocado** em nenhuma rodada abaixo.

**A Fase 0 NÃO está declarada aprovada.** A decisão final pertence ao proprietário,
após esta auditoria independente. A Fase 1A (mundo vivo) não foi iniciada.

## Linha do tempo e SHAs

| Etapa | SHA | Onde |
|---|---|---|
| Base do teste (arte integrada, CACHE v8) | `67b794f` | main tamadatchitst |
| Estabilização final (3 commits) | `c46e512`, `dd908e4`, `79aa040` | branch `fix/test-baseline` |
| Testes fortalecidos + documentação | `31fabfb` | branch `fix/test-baseline` |
| Teste A3 bater-e-sair | `cb0bfd1` | branch `fix/test-baseline` |
| Merge autorizado pelo dono (PR #1) | `aed3a40` | main tamadatchitst |
| Rede-primeiro + parede×chão (v10) | `748d29e` | main |
| Tiles integrados (v11) | `99c356d` | main |
| Layout log no topo + setas maiores (v12) | `87ab54a` | main |
| Ferramentas de teste/admin (v13) | `7194d4c` | main |
| Dormindo × masmorra (v14) | `b4e8340` | main |
| Toast sem bloquear movimentação (v15) | `71c4498` | main |
| Relatório consolidado | `0bfa2ba` | main |
| Batalha retoma com aba velha (v16) | `d2eab86` | main |

Versão atual publicada: assets `?v=16`, CACHE `umbra-pals-test-v16`.

## 1. Estabilização final do ambiente de teste (branch `fix/test-baseline`)

### Correção A — turno de batalha após recarregar
Fases `player` / `enemy-pending` / `flee-pending` salvas em `S.battleRun` com HPs,
identidade e recompensas. Recarregar após agir retoma travado e a resposta inimiga
executa uma vez via `claimEnemyTurn`; golpe fatal resolve vitória sem resposta;
saves antigos sem fase retomam no turno do jogador; trava contra recompensa dupla.

### Correção B — poção em batalha
Reutiliza a regra pura `applyItemUse` (`js/rules.js`): HP cheio não consome, não
provoca resposta e avisa; sem poções não executa; HP parcial/baixo cura.

### Correção C — isolamento do service worker
Namespace exclusivo `umbra-pals-test-*`; limpeza apaga só caches com esse prefixo,
nunca os do projeto principal; fetch só no próprio cache; `js/sprites.js` no precache.

### Identidade do teste
README/CONTRIBUTING/manifest identificam ambiente de teste, save próprio
`umbra-pals-test-save-v1`, título `[TESTE]`. Arte aprovada preservada integralmente;
`js/sprites.js` intacto nessa rodada; mapeamento Vigília de Lume com id interno
`olhudo` preservado.

Regras preservadas: `OFFLINE_RATE=0` (necessidades congelam com jogo fechado),
sono real de 10 minutos, teto offline de 12 horas, persistência do andar,
portal uma vez, treino um resultado por abertura.

## 2. Testes fortalecidos (`31fabfb`)

Dano extraído para regras puras em `js/rules.js` (`battleDamage`,
`applyPlayerAttack`, `applyEnemyTurn`, rng injetável) e `js/app.js` passou a
usá-las — o teste exercita o dano real, não só `phase`/`busy`. Seção A2 em
`tests/test-baseline.mjs` com rng fixo: resposta inimiga de 9 aplicada exatamente
uma vez após recarga antes dela e sem duplicar ao recarregar depois; golpe fatal
do jogador (19) com vitória e nenhuma resposta inimiga mesmo recarregando; dano
fatal do inimigo com derrota sem dano duplicado; golpe não fatal + recarga mantém
HP do inimigo e a resposta vem uma vez.

Documentação: `CONTRIBUTING.md` corrigido (regras puras em `js/rules.js`);
`ROADMAP.md` seção "Agora" atualizada para o fluxo atual (desenvolvimento e
auditoria no `tamadatchitst` antes de qualquer promoção ao principal), demais
itens preservados.

## 3. Validação de integração A–D (sem commit)

Executado o `js/app.js` real em Node com DOM, `localStorage` e timers controlados,
módulos reais injetados; "recarregar" = descartar contexto/timers e subir o app de
novo sobre o mesmo save. Arte stubada (não era o objeto). Todos aprovados:

- **A** ataque normal + reload: HP 48→45, exatamente 1 resposta, novo reload sem ataque.
- **B** vitória fatal + reload: moedas 100→112, wins=1, sem resposta atrasada.
- **C** derrota fatal + reload: HP final 12, moedas 80, sem repetir dano/penalidade.
- **D** poção válida cura e agenda resposta; HP cheio não consome nem provoca
  resposta; quantidade sobrevive ao reload.

## 4. Bug do turno infinito — causa e correção

O dono reproduziu no Motorola: bater, sair/recarregar e o turno voltava ao jogador
(2 hits, 2 turnos dele, vitória). Causa confirmada em duas camadas:

1. O aparelho recebia a `main` do teste (CACHE v8), que **não tinha** a correção de
   turno — ela existia só na branch `fix/test-baseline`, aguardando auditoria sem
   merge. O harness da branch passava; o aparelho falhava.
2. Após o merge autorizado (`aed3a40`, PR #1), o bug persistiu no aparelho: o
   service worker antigo era cache-first e o cache HTTP segurava o `sw.js` velho
   no Brave. A correção existia no servidor, mas não no Motorola.

Correção na marra (v10, `748d29e`): service worker **rede-primeiro para código**
(nunca serve `app.js` velho havendo internet; cache só como reserva offline),
assets versionados `?v=10`, registro do SW forçando atualização, fase
`enemy-pending` gravada **antes** do dano, save ao fechar/esconder a aba, resposta
pendente retomada mais rápido. Seção A3 em `tests/test-baseline.mjs` simula o loop
exato do dono (ataque → save JSON → reload → ataque extra bloqueado → resposta,
3 ciclos com HP caindo).

**Validação no aparelho:** o dono confirmou no Motorola, após a v10: "O bug foi
corrigido." Golpe fatal também confirmado por ele antes (inimigo some, volta à
masmorra); observação dele: HP negativo exibido no último pixel (cosmético).

Junto na v10: parede × chão no desenho procedural (chão mais claro com grade,
parede quase preta com topo claro) e registro de tiles no roadmap.

## 5. Tiles integrados (v11, `99c356d`)

9 imagens da IA de arte (chão claro/escuro, parede tijolo, parede pedra escura,
canto 2.5D, porta/arco, escada descendo, escada subindo, portal) processadas em
WebP 256px, embutidas como data URI em `js/sprites.js` (~65 KB total), cópias em
`art-processed/tile-*.webp`. No mapa: chão de lajotas repetível com variação
escura; parede com face de tijolo, canto 2.5D nas quinas, topo claro e miolo de
pedra escura; portal girando devagar sobre a escada descendo com brilho pulsante;
escada subindo no tile inicial; porta/arco decorativa rara. Fallback procedural
preservado. O dono confirmou visualmente por print (tiles no mapa, portal visível).

## 6. Layout da masmorra (v12, `87ab54a`)

Pedido do dono com print anotado: caixa de mensagens/log movida de baixo para cima,
logo abaixo do HUD e antes do mapa, sempre visível; setas de navegação bem maiores
(de 58×46px para até 104px de largura, 62–86px de altura, fonte maior). Painel
continua em `100dvh` sem rolagem; canvas flexível encolhe o necessário.

## 7. Ferramentas de teste/admin (v13, `7194d4c`)

Somente no repo de teste, Menu → Ferramentas de teste, marcado como só-teste:
+1000 moedas, energia cheia, HP cheio, necessidades cheias (limpa cocôs), +100 XP,
subir 1 nível, evoluir agora, acordar agora com energia cheia, pular 1 andar,
todos os itens ×5, vínculo 100, limpar save com confirmação. Painel mostra estado
atual. Não vai para o repo principal.

## 8. Dormindo × masmorra (v14, `b4e8340`)

Bug do dono: monstro dormindo abria a masmorra e ficava flutuando sem andar.
Correção na alternativa dele: tentar masmorra dormindo mostra animação zZz e
mensagem de que precisa acordar para se mover, sem entrar. Treinar/brincar
dormindo conferidos já bloqueados.

## 9. Toast sem bloquear movimentação (v15, `71c4498`)

Bug do dono: mensagem de nível concluído aparecia sobre os comandos e impedia
speedrun (esperar sumir para andar). Correção: toast com `pointer-events: none`
e fora da área dos controles; movimento liberado durante a exibição.

## 10. Batalha cancelada ao sair — aba velha sobrescrevendo o save (v16, `d2eab86`)

No roteiro manual, item 4: ao bater e reiniciar/sair da tela, a batalha cancelava
e o dono voltava à masmorra como se ela nunca tivesse começado. Causa: outra
aba/instância do jogo aberta no celular salvava a cada segundo por cima do estado
novo, com `battleRun: null`, apagando a batalha em andamento. O harness de aba
única nunca pegaria isso.

Correção: cada save leva revisão (`_rev`) + id da instância; instância velha, ao
tentar salvar, adota o estado mais novo em vez de sobrescrever, retomando a
batalha com a resposta pendente; sincronização ao voltar para a tela (`pageshow`,
`visibilitychange` visível, evento `storage`); guarda no `battleAction` para
nenhum golpe extra se o estado for adotado no meio do clique.

## 11. Roteiro manual no Motorola — 6/6 aprovado pelo dono

Executado pelo proprietário no aparelho real (2026-12-27/28), link de teste:

1. **Ferramentas de teste** — aprovadas, todas funcionam.
2. **Sono** — tentar masmorra dormindo bloqueia com zZz e mensagem. Aprovado.
3. **Toast** — concluir andar e andar com a mensagem na tela, sem travar. Aprovado.
4. **Batalha** — inicialmente reprovado (batalha cancelava ao sair; causa na
   seção 10). Após a correção v16 e fechar abas antigas, retestado pelo dono:
   "Deu certo, ele volta na batalha." Aprovado.
5. **Vitória fatal** — matou, saiu, voltou e o inimigo tinha sumido, sem
   contra-ataque. Aprovado.
6. **PWA/offline** — abrir, modo avião, reabrir e carregar sem internet. Aprovado.

## 12. Harness de integração versionado e documentação da rodada final

O harness que antes vivia fora do repositório foi versionado como
`tests/integration-battle.mjs`: executa o `js/app.js` real em Node com DOM,
`localStorage` e timers controlados; "recarregar" descarta timers e sobe o app de
novo sobre o mesmo save. Cenários A–E (ataque+reload, vitória fatal, derrota
fatal, poções, aba velha adotando batalha pendente), todos verdes.

Documentação corrigida na rodada final: `ROADMAP.md` seção "Agora" reflete a
branch atual `main` do teste e tiles básicos já integrados (v11);
`CONTRIBUTING.md` com exemplo de cache atual e harness na lista de testes.
README/RELATORIO consistentes: correção de turno integrada, Fase 1A não iniciada,
promoção ao principal só com auditoria e aprovação explícita do proprietário.

## Testes executados (rodada atual, todos verdes)

```
$ node tests/smoke.mjs
smoke OK — dados e 200 masmorras conectadas

$ node tests/fase0.mjs
1 treino OK / 2 andar salvo OK / 3 portal OK / 4 sono OK / 5 tempo fechado OK
A1 offline congelado OK / A2 derrota volta ao início OK
A3 batalha retomada OK / A4 usar item OK

$ node tests/integration-battle.mjs
A OK ataque normal+reload (1 resposta)
B OK vitória fatal+reload (coins 100->112, wins=1)
C OK derrota fatal+reload (HP final 11, coins 80)
D OK poção válida/sem efeito/sem estoque+reload
E OK aba velha adota batalha pendente (1 resposta)
INTEGRATION OK cenários A-E

$ node tests/test-baseline.mjs
A turno de batalha OK / B poção em batalha OK
C service worker isolado OK (simulação)
A2 dano real exatamente uma vez OK
A3 bater-e-sair sem turno infinito OK
D ferramentas de teste OK
E dormindo sem masmorra (zZz + mensagem) OK
F toast sem bloquear movimentação OK
```

Publicado verificado a cada rodada: Pages servindo a versão nova (não só workflow
verde), conferindo CACHE e marcadores no código servido.

## Limitações que permanecem

- **Service worker:** o isolamento continua comprovado **só em simulação Node** —
  **não** foi testado com dois service workers reais na mesma origem. Não declarar
  comprovado sem teste real (abrir teste e principal no mesmo navegador e confirmar
  que um não apaga o cache do outro).
- **Aparelho real:** roteiro manual 6/6 aprovado pelo dono no Motorola (seção 11),
  incluindo ferramentas, sono, toast, batalha retomando após a v16, vitória fatal
  e offline. Não testado: sono de 10 minutos em tempo real de ponta a ponta.
- **Navegador automatizado:** não há Chromium/Playwright neste ambiente; integração
  foi via `app.js` real em Node com DOM/timers controlados, não clique real.
- HP negativo exibido no último pixel do inimigo (cosmético, relatado pelo dono).
- Evoluções sem sprite próprio (sprite base escalado); poses de cuidado estáticas;
  Tamer ainda desenhado por código (bonequinho amarelo); baú aberto procedural;
  sprite antigo pisca nos primeiros instantes e durante a evolução (5s).

## Pendências e decisões

1. **Fase 0:** decisão de aprovação do proprietário após esta auditoria. Não declarada aprovada.
2. **Fase 1A (mundo vivo):** não iniciada; pré-condições e especificação já registradas
   (inimigos em tempo real, parceiro seguindo, pausas corretas, save compatível).
3. **Promoção ao principal:** nada foi transferido ao `lrfsantos/tamadatchi`; fluxo
   atual é desenvolver/auditar no teste antes de qualquer promoção.
4. **Arte faltante** (pacote citado pela IA de arte, nunca recebido): Pedra de Alma,
   estágios evolutivos 36→56→84, evoluções por item (MetalFox, Cerberus, Hellfire
   Imp, Nobody Jester), poses de cuidado, Tamer. Regra registrada: uma imagem por
   monstro, fundo transparente/removível, quem tem pernas apoiado no chão, flutuar
   só quem faz sentido, sombra separada, progressão visual com sentido.
5. **Tiles segundo lote** (pedido registrado): água, lava/brasa, grama/musgo, ponte
   de madeira, baú fechado/aberto, armadilha de espinhos, fonte/altar de
   restauração, tocha na parede — um tile por imagem, seamless, mesma paleta.
6. **Progressão Brumim→Vesperro** (imp→cão) contra a regra de progressão com
   sentido: revisão fica para a Fase 2, sem alteração agora.
7. Fog of war/câmera próxima, andares com ida e volta por portal/porta, salas
   especiais risco×recompensa: registrados no `ROADMAP.md`, não implementados.
