# RELATÓRIO CONSOLIDADO — UMBRA PALS (para auditoria independente)

Data: 2026-12-28. Repositório de teste: `lrfsantos/tamadatchitst`, branch `main`
(publicado em https://lrfsantos.github.io/tamadatchitst/). Repositório principal
`lrfsantos/tamadatchi` **não foi tocado** em nenhuma rodada abaixo.

**O proprietário aprovou a Fase 0 em 2026-12-28** ("Eu aprovo, tem que ver com o
auditor, ele vai analisar seu código"), **aguardando esta auditoria independente**
antes de qualquer promoção ao principal. A Fase 1A não foi iniciada e mudou de
direção por decisão do dono (seção 18): encontro aleatório tipo Pokémon +
masmorra mais detalhada com puzzles, sem inimigo andando em tempo real.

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
| Relatório 6/6 + harness versionado | `d460de4` | main |
| Adoção remota sem republicação (v17) | `50676d8` | main |
| Log espelhado entre abas (v18) | `754cf3e` | main |
| Relatório até v18 | `b170c4b` | main |
| Sono enche energia + necessidades param dormindo (v19) | `2640acf` | main |
| Arte: ícones, fundo do lar, dpad, flutuação (v20) | `50c2827` | main |
| Ícones simplificados + loja conferida (v21) | `5a93c00` | main |
| Defringe: contorno branco removido (v22) | `584f67b` | main |
| Ícones PNG da artista, lote 1 (v23) | `82d26e5` | main |
| Arte completa PNG + tiles + folhas (v24) | `0f52b28` | main |
| Bolsões brancos, fome/vínculo, balão e carinho (v25) | `d3789f0` | main |

Versão atual publicada: assets `?v=25`, CACHE `umbra-pals-test-v25`.
Pages verificado servindo v25 (`app.js?v=25`, cache `umbra-pals-test-v25`,
arquivos servidos idênticos aos locais por hash, segunda leitura, HTTP 200).
Principal `lrfsantos/tamadatchi` main confirmado intocado em
`d7ec2637b79078301155665dc8b574383952312f`.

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

## 13. Concorrência entre abas — adoção sem republicação (v17, `50676d8`)

A auditoria independente identificou recursão potencial: adotar estado de outra
aba restaurava a batalha via `startBattle()`, que chamava `save()` e republicava
uma revisão nova; a outra aba adotava e republicava de volta. O harness de duas
instâncias reproduziu o loop antes da correção (mais de 60 eventos `storage`
sem estabilizar, 31 saves de cada lado).

Correção: origem explícita em `save(origin)` — `"remote"` durante a adoção
(sem revisão nova, sem `setItem`, sem evento de volta) e `"local"` para ação
legítima/resolução produzida na instância. `adoptStored()` protegido por
`try/finally`. Harness `tests/integration-tabs.mjs` com duas instâncias
independentes do `js/app.js` real, storage compartilhado e eventos propagados
só para a instância oposta; cenários E1–E5 aprovados (adoção sem recursão,
ação após adoção nos dois sentidos, resposta inimiga única com timers das duas
instâncias e reload, vitória fatal com recompensa única, aba antiga sem
sobrescrever). Limitação: simulação Node de duas instâncias, não duas abas
reais de navegador — limitação depois coberta pela validação manual abaixo.

**Validação manual em duas abas reais, aprovada pelo dono (2026-12-28):**
save novo, duas abas do mesmo navegador; a aba 2 acompanhou completamente a
aba 1 (andar numa refletia na outra e vice-versa), recarregar as abas no meio
da batalha manteve tela/HP/estado, recompensa uma vez, sem alternância
infinita. Único detalhe observado: o log de batalha só aparecia na aba onde a
batalha aconteceu — corrigido na v18 (seção 14). O dono aprovou a validação
em duas abas e autorizou a correção do log seguida deste relatório.

## 14. Log de batalha/masmorra espelhado entre abas (v18, `754cf3e`)

Causa: `dlog()`/`blog()` escreviam só no DOM da aba local; quem adotava o
estado reconstruía a batalha com log vazio/linha de retomada, sem o histórico.

Correção: as últimas 30 linhas de cada log vivem no save (`S.logs.dungeon` /
`S.logs.battle`, normalizadas na carga e na adoção, saves antigos ganham o
campo sem perda). `dlog()`/`blog()` anexam ao save e renderizam (com escape de
HTML); adoção e carga inicial apenas renderizam o log recebido — adotar
continua sendo leitura, sem revisão nova nem evento de volta. Batalha nova
limpa o log de batalha e grava a linha inicial; batalha retomada preserva o
histórico espelhado (linha de retomada só em save antigo sem log). Andar novo
limpa o log da masmorra; vitória/fuga/derrota registram no log da masmorra
antes do save local da resolução.

Novo cenário E6 no harness de duas instâncias: log inicial igual nas duas,
ataque de A aparece no log de B sem B republicar revisão, resposta produzida
em B aparece no log de A, log da masmorra igual, fila de eventos vazia.

## 15. Sono real: bug do dono e correção (v19, `2640acf`)

O dono testou o sono real de 10 minutos no Motorola: funcionou, mas a energia
não encheu e, durante o sono, o monstro pediu limpeza. Causas: o sono recuperava
só +55 de energia no total (partindo de energia baixa, 10 minutos completos não
enchiam) e as necessidades andavam dormindo (felicidade/limpeza caíam, cocô podia
ser gerado dormindo, inclusive o cocô pós-comida agendado).

Correção: cada trecho do sono fecha a fração correspondente da distância até
100 — sono completo = energia 100, acordar antes continua proporcional.
Necessidades só andam acordado; cocô pós-comida espera acordar;
alimentar/banho/limpar bloqueados dormindo, igual a brincar/treinar. Também
corrigido o resíduo `data.js?v=13` em `js/rules.js` apontado na auditoria pós-v18.

**Reteste manual da v19 aguardando o dono:** em 2026-12-28 ele pôs o monstro
para dormir e avisou que mandaria o resultado em 10 minutos. Até este relatório,
sem veredito registrado.

**Log espelhado aprovado pelo dono (2026-12-28):** "log espelhado funciona" —
fecha o reteste manual pendente da v18.

## 16. Decisão sobre cache/service worker

Auditoria pós-v18 confirmou por inspeção: o SW do principal (`umbra-pals-v2`),
ao ativar, apaga todos os caches diferentes do dele na mesma origem
(`lrfsantos.github.io`), incluindo o do teste — quebra o offline do teste até a
próxima visita online, sem apagar save/`localStorage`. Não é contínuo: só quando
o SW principal instala/atualiza naquele navegador.

**Decisão do dono (2026-12-28), aceitando a recomendação:** corrigir a limpeza
de cache do principal **junto da promoção da Fase 0**, quando ele receber o
código novo já respeitando caches do teste/outros projetos. Sem mexer no
principal antes disso; sem mudar o teste de origem (quebraria link e save dos
testadores).

## 17. Arte v20–v25 (ícones, fundo, tiles, sprites, balão, carinho)

Pedido do dono: emojis nativos mudam por aparelho (Windows/Android/iPhone), sem
padronização. Regra de flutuação definida por ele: só flutua quem voa de asas
abertas ou é sobrenatural (lanterna, olho, sombra, imp); pássaro de asas
fechadas, boneca, raposa e cachorro apoiados no chão, com sombra. Sombra e
posição são do código; arte é da artista.

- **v20 (`50c2827`):** 33 imagens (28 ícones, fundo do lar com cidade estrelada,
  lua e casinha, 4 setas do dpad), fundo preto removido por flood-fill com
  feather; emojis substituídos em cuidar, necessidades, carteira/preços, HP,
  HUD, menu, mochila, loja e navegação; fundo do lar atrás do monstro também na
  criação, apoiado no quintal com sombra; dpad com setas da artista mantendo
  toque grande; regra de flutuação aplicada no lar, criação, batalha e masmorra.
- **v21 (`5a93c00`):** dono testou no Motorola e reprovou vínculo, masmorra,
  menu, fome, banho (informação demais), raio (capenga) e treinar
  (explosão+halter); quer navegar só pelo ícone, sem depender do nome. Ícones
  reprovados redesenhados simples por código (`tools/simple-icons.py`),
  conferidos em 28px; rótulos mantidos por acessibilidade. Loja/mochila
  conferidas item a item — Bolo Estelar era frango assado, virou bolo; cada
  item com ícone que combina; vitrine premium saiu do emoji.
- **v22 (`584f67b`):** contorno branco dos personagens (franja do fundo branco
  das folhas, agravada por JPEG do WhatsApp) removido reprocessando os 14
  sprites com alpha matting por distância ao branco, descontaminação de cor e
  erosão leve (`tools/defringe-sprites.py`), conferido sobre fundo escuro/claro
  e em zoom. Nenhum sprite precisou de arte nova pelo contorno. Orientação ao
  dono: enviar PNG como documento no WhatsApp preserva o original (sem
  conversão para JPG) — ele passou a enviar assim.
- **v23/v24 (`82d26e5`, `0f52b28`):** lote completo da artista em PNG com fundo
  transparente integrado: ícones de cuidado, necessidades, menu, navegação,
  loja/mochila (bolo, carne, maçã, poções, novelo, gema), raio, moeda, coração,
  dpad novo e fundo do lar; tiles JPG substituindo os 9 (chão, parede, canto,
  porta, escadas, portal); folhas overworld 4×2 e batalha idle+ação
  reprocessadas sem halo. Limpeza pedida pelo dono: removidos os reprovados,
  mantidos assets futuros (premium, saco de moedas, chave, variantes das
  folhas). Ressalva: push por snapshot não deleta arquivo remoto;
  `art-processed/sprites.json` obsoleto continua no GitHub, sem uso no jogo.
- **v25 (`d3789f0`):** dono aprovou o contorno corrigido, mas achou pedaço de
  fundo branco entre as pernas do Cinzarel, ícone de fome ainda ruim e vínculo
  ainda nas mãos. Correções: bolsões brancos limpos nos 14 sprites (pernas do
  Cinzarel, braço da costurinha/sombra de batalha, argolas das lanternas;
  painéis da vigília viraram vidro ciano translúcido; partes claras legítimas
  preservadas); fome virou osso grande legível em 24px; vínculo virou coração
  simples. **Balão de diálogo passageiro:** antes constante ("vamos para a
  masmorra"), agora começa escondido, aparece só em reação/ação/necessidade,
  fala e some em ~4s, com 90+ frases variadas por contexto sem repetir em
  seguida; necessidade baixa avisa no máximo 1×/90s por tipo, só no lar e
  acordado — tela limpa para apreciar arte, fundo e estrelas. **Carinho:**
  tocar no bichinho dá coração no ponto do toque, frase de reação, +1 vínculo
  e +2 felicidade, anti-farm (máx. 5 bônus/dia, 4s entre bônus; dormindo só
  reação sonolenta); funciona com Enter/Espaço.

**Validação do dono (2026-12-28):** testou a v25 no Motorola e confirmou "deu
certo" (contorno, ícones, balão, carinho). Amigo pre-alpha tester Wallace
aprovou antes em iPhone 16e/Safari, com leve delay no treinar e sem ir à
masmorra porque o monstro precisava dormir 10 minutos — causa do sono precoce
(energia acabou rápido × apertou Descansar) ainda não confirmada.

## 18. Mudança de direção da Fase 1A (decisão do dono, 2026-12-28)

A especificação anterior da Fase 1A (inimigos em tempo real perseguindo/vagando/
fugindo, parceiro seguindo o caminho do Tamer) **foi substituída pelo dono**:
batalha por turnos não precisa de inimigo andando pelo mundo. Nova direção,
a detalhar com a auditora antes de implementar qualquer coisa:

- **Encontros aleatórios tipo Pokémon** andando na masmorra, com tela de
  "inimigo encontrado" combinando com a estética do jogo, seguida da batalha
  por turnos existente.
- **Geração de masmorra mais detalhada**, com mais elementos: puzzlezinhos para
  resolver, salas de tesouro/armadilha/restauração e risco × recompensa já
  registrados no roadmap.
- NPC aleatório pelo mapa pode entrar como elemento de exploração, sem exigir
  inimigos em tempo real.
- Parceiro/Tamer continua desenhado por código (bonequinho amarelo) até arte
  própria; sem sprite novo nesta rodada.

Nada disso foi implementado; aguarda especificação detalhada com a auditoria,
após aprovação formal da Fase 0 e promoção.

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
G balão passageiro + carinho OK

$ node tests/integration-tabs.mjs
E1 adoção sem recursão OK
E2 ação após adoção OK (sincroniza A->B e B->A)
E3 resposta única OK
E4 vitória fatal OK (wins=1 coins=112)
E5 aba antiga OK (rev estável)
E6 log espelhado OK
INTEGRATION-TABS OK cenários E1-E6
```

Publicado verificado a cada rodada: Pages servindo a versão nova (não só workflow
verde), conferindo CACHE e marcadores no código servido.

## Limitações que permanecem

- **Service worker:** o isolamento do teste continua comprovado **só em simulação
  Node** e a deleção cruzada pelo SW do principal foi confirmada por inspeção do
  código dos dois repos (seção 16), sem demonstração com dois SWs reais na mesma
  origem. Decisão do dono: corrigir na promoção; até lá, ativar/atualizar o
  principal pode apagar o cache do teste (offline quebra até abrir online; save
  não é apagado).
- **Aparelho real:** roteiro manual 6/6 aprovado pelo dono no Motorola (seção 11).
  Duas abas reais aprovadas na v17 (seção 13); log espelhado aprovado pelo dono
  em 2026-12-28 (seção 15); arte v20–v25 testada por ele no Motorola, com
  correções pedidas e v25 confirmada ("deu certo"). Sono real de 10 minutos
  testado por ele e achou o bug da v19; **reteste da correção v19 aguardando**
  (monstro posto para dormir em 2026-12-28, resultado em 10 minutos).
- **Navegador automatizado:** não há Chromium/Playwright neste ambiente; integração
  foi via `app.js` real em Node com DOM/timers controlados, não clique real.
  O harness de duas instâncias simula a semântica de `storage`, não substitui
  duas abas reais — essa parte foi coberta manualmente pelo dono (seção 13).
- HP negativo exibido no último pixel do inimigo (cosmético, relatado pelo dono).
- Evoluções sem sprite próprio (sprite base escalado); poses de cuidado estáticas;
  Tamer ainda desenhado por código (bonequinho amarelo); baú aberto procedural;
  sprite antigo pisca nos primeiros instantes e durante a evolução (5s).

## Pendências e decisões

1. **Fase 0:** **aprovada pelo proprietário em 2026-12-28, aguardando esta
   auditoria independente** antes da promoção. Pendente só o reteste manual do
   sono v19 (em andamento) como evidência final.
2. **Fase 1A (nova direção):** implementada (v26, seção 19) conforme
   especificação da auditora e publicada no teste com autorização explícita,
   aguardando auditoria e reteste no aparelho. Masmorra detalhada/puzzles
   seguem fora desta fase.
3. **Promoção ao principal:** nada foi transferido ao `lrfsantos/tamadatchi`
   (main intocada em `d7ec263`); na promoção, corrigir junto a limpeza de cache
   do SW principal (seção 16), por decisão do dono.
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

## 19. Fase 1A — encontros aleatórios (v26, publicado no teste)

Publicado somente em `lrfsantos/tamadatchitst` (main) com autorização
explícita, aguardando auditoria. Repositório principal não tocado.

- **Pressão invisível** em `S.encounter` (`pressure`, `protection`, `pending`,
  `lastResolvedId`), regra pura em `js/rules.js`: normal +8, perigosa +12,
  segura +0 e zera; `chance = min(30, 2 + 0,28 × pressão)`, sem arredondar,
  um sorteio por movimento válido elegível, pressão zera no disparo.
- **Ordem exata**: movimento válido confirmado (colisão não conta) ->
  proteção (consome 1, inclusive em segura/especial) -> região segura ->
  incremento -> evento especial (baú/portal tem prioridade, sem sorteio) ->
  sorteio único.
- **Regiões**: classificação lógica explícita apenas (`regionTypeAt`);
  sem configuração, "normal". Nenhuma região segura/perigosa foi inventada
  na geração atual.
- **Inimigos visíveis removidos**: geração não cria, render não desenha,
  vagância e colisão-encontro removidas; saves antigos têm `enemies`
  migrado para vazio e batalha antiga em andamento se recupera pelos
  campos do `battleRun`. Assets/dados de inimigos preservados.
- **Pendente antes da batalha**: id único, inimigo da tabela existente por
  andar, andar, região, posição de retorno (após o movimento) e molde da
  batalha persistidos antes de `startBattle`; reload/adoção recupera o
  mesmo encontro sem novo sorteio.
- **Exatamente uma vez**: `claimEncounterResolution` marca
  `lastResolvedId`, limpa o pendente, zera a pressão e arma proteção de 4
  movimentos; recompensas/penalidades gravam na mesma escrita final
  `save("local")`, respeitando `_rev`/instância/adoção remota existentes.
- **Resultados**: vitória e fuga bem-sucedida retornam à posição registrada;
  fuga falha mantém a batalha sem proteção; derrota preserva o fluxo
  existente (início do andar + acordar no lar). Proteção de 4 movimentos
  válidos após qualquer batalha concluída.
- **Versão v26** (`?v=26`, cache `umbra-pals-test-v26`). Sistemas congelados intactos
  (`OFFLINE_RATE=0`, sono 10 min, teto offline 12h, portal uma vez, treino
  um resultado por sessão, layout/arte, ferramentas de teste).
- **Testes**: novo `tests/fase1a.mjs` (puros + integração com `app.js` real:
  disparo/reload, colisão, regiões, baú/portal, vitória/proteção, fuga
  sucesso/falha, derrota, recuperação de pendente, resolvido descartado,
  aba velha). Suíte completa verde: smoke, fase0, integration-battle A–E,
  test-baseline, integration-tabs E1–E6, fase1a. Servidor local respondeu
  `index.html` 200 com `app.js?v=26`. Não testado em aparelho real nem em
  duas abas reais nesta rodada; harness é simulação Node.

## 20. Fase 1A — correção de persistência e concorrência (v27)

Publicado somente em `lrfsantos/tamadatchitst` (main) com autorização
explícita, aguardando nova auditoria. Repositório principal não tocado.

- **`save()` com resultado explícito e readback**: gravação local retorna
  `{ok, reason, rev, instance, stored}` e só é `ok` depois de `setItem` +
  leitura de volta conferindo `_rev`, `_instance` e conteúdo idêntico ao
  serializado. Exceção de `setItem`, leitura divergente ou estado remoto
  mais novo retornam `ok:false` (adotando o remoto quando ele prevalece).
  Demais chamadores ignoram o retorno, como antes; nenhum sistema paralelo.
- **Batalha só após confirmação**: `beginRandomEncounter` grava o pendente
  e verifica no readback (`verifyPersistedEncounter`: mesmo id, inimigo,
  posição de retorno, andar/região, molde, pressão 0, sem batalha ainda)
  antes de `startPendingBattle`. Recuperação de pendente (reload/adoção)
  exige a mesma confirmação no armazenamento.
- **Falha bloqueia sem novo sorteio**: se a gravação falha, a batalha não
  começa, o mesmo encontro (id/inimigo/posição) fica em memória, a
  movimentação bloqueia com mensagem ao jogador e tocar numa seta é o
  retry controlado da mesma gravação — sem outro sorteio/id/inimigo e sem
  consumir o movimento que disparou. O mesmo bloqueio vale para a
  resolução: efeito aplicado em memória sem confirmação bloqueia até o
  retry gravar aquela resolução (`verifyPersistedResolution`), para um
  reload não reprocessar recompensa/penalidade.
- **Concorrência auditada**: `endBattle`/`foeTurn` conferem o armazenamento
  antes de aplicar efeitos — revisão mais nova ou `lastResolvedId` já
  gravado por outra instância faz a aba velha adotar e não reaplicar.
  Sequência real leitura→verificação→gravação: `_rev` sozinho não é
  exclusão mútua (não há CAS/lock no `localStorage`); na janela simultânea
  em que duas instâncias resolvem a partir da mesma revisão, ambas gravam
  o estado completo (não um delta), então exatamente um resultado persiste
  — uma recompensa/penalidade, uma proteção de 4, um retorno — com o
  último escritor prevalecendo e a outra aba adotando na próxima leitura.
  Nenhum mecanismo improvisado foi adicionado.
- **Testes novos**: `tests/fase1a-persistencia.mjs` (A falha de gravação,
  B confirmação antes do modal, C recuperação do mesmo encontro, D remoto
  mais recente, resolução bloqueada/retry) e E7/E8 em
  `tests/integration-tabs.mjs` (duas instâncias, vitória e derrota:
  recompensa/penalidade/proteção uma vez). Suíte completa verde: smoke,
  fase0, integration-battle A–E, test-baseline, integration-tabs E1–E8,
  fase1a, fase1a-persistencia. Não testado em aparelho real nem em duas
  abas reais nesta rodada; harness é simulação Node.
- **Versão v27** (`?v=27`, cache `umbra-pals-test-v27`). Fórmula, pressão,
  regiões, prioridades, proteção, combate/economia e sistemas congelados
  intactos.

## 21. Masmorra sem andar ativo — estado vazio (v28)

- Screenshot do Motorola (aba Masmorra, botão "Entrar num andar novo",
  mapa preto vazio, dpad visível) investigado: não era andar ativo sem
  renderizar. O rótulo do botão só aparece quando `dungeon` e
  `S.dungeonRun` estão nulos; `frame()` só desenha o canvas com andar
  ativo, então o fundo `#0d0b1a` do canvas aparecia como caixa preta, e
  log vazio + dpad (sem função sem andar) ocupavam a tela.
- Correção cosmética: sem andar ativo, canvas/log/dpad ficam escondidos
  e aparece só o botão de entrada com a instrução "Nenhum andar em
  andamento. Toque no botão acima para entrar na masmorra." Com andar
  ativo (inclusive portal resgatado), mapa/log/dpad voltam como antes.
  Nenhuma regra, save ou sistema congelado alterado.
- Teste novo H em `tests/test-baseline.mjs`; suíte completa verde
  (smoke, fase0, integration-battle, test-baseline, integration-tabs,
  fase1a, fase1a-persistencia). Versão v28 (`?v=28`, cache
  `umbra-pals-test-v28`). Não testado em aparelho real nesta rodada;
  aguardando reteste do dono no Motorola.

## 22. Entrada da masmorra — hall, botão no dedão e transição (v29)

- Pedido do dono após a v28: a tela continuava mal aproveitada, com o
  botão de entrada longe do dedão e a área central vazia. Melhoria
  cosmética sobre a v28, sem mudar mecânica, save ou sistemas congelados.
- Sem andar ativo, a área central vira o hall da masmorra: arte da arena
  em tela cheia com névoa animada, andar atual e estado do progresso.
  O botão de entrada desceu para logo acima da navegação inferior,
  grande (64px), com o ícone da masmorra — no alcance do dedão, onde
  ficaria o dpad. Com portal resgatado, o botão de descer também fica
  embaixo do mapa.
- Ao entrar/retomar um andar, transição curta (0,65s): véu escuro que
  abre e mapa que assenta do zoom. É só apresentação — a entrada é
  imediata, sem atraso nem mudança de regra; movimento reduzido do
  sistema desliga as animações.

## 23. Fase 1A — arquitetura E2 com Web Locks (v30)

Base: v29 (`e1f49be`), incluindo a mudança cosmética da entrada da
masmorra registrada nas seções 21 (v28: sem andar ativo some a caixa
preta/log/dpad vazios) e 22 (v29: hall com névoa, botão de entrar
grande no alcance do dedão e transição curta de 0,65s). A E2 não altera
essa apresentação, fórmulas, pressão/proteção, combate, recompensas ou
sistemas congelados.

### O que mudou

- **Intenções dentro do lock.** Toda operação que altera o save
  (movimento/encontro, batalha/resolução, cuidado, loja, itens, treino,
  evolução, carinho, masmorra, ferramentas de teste, tick, criação,
  reset) executa como intenção em `transact()`: fila local na aba,
  `navigator.locks.request("umbra-pals-test-save-v1:write")` (nome
  namespaced pela chave, porque principal e teste dividem a origem
  `lrfsantos.github.io`), releitura do armazenamento, adoção do estado
  vencedor se divergiu, revalidação das pré-condições sobre o estado
  vigente, mutação, gravação e readback conferindo conteúdo/revisão/
  instância. Não basta travar o `setItem`: mutar antes do lock gravaria
  estado obsoleto de forma serializada.
- **UI só depois do commit.** Efeitos de UI da intenção (toast, balão,
  render, modal) são enfileirados e só aparecem após a confirmação; em
  rollback são descartados com a mutação. Adoção é dividida em trocar
  estado (dentro do lock) e reconstruir UI/batalha (depois), porque Web
  Lock não é reentrante.
- **Movimento + encontro na mesma transação.** Passo, pressão/proteção,
  evento especial (baú/portal) e criação do pendente gravam numa escrita
  só; a batalha só abre depois do commit confirmado e verificado
  (`verifyPersistedEncounter`). Resolução idem: claim, recompensa/
  penalidade, proteção de 4 e retorno na mesma escrita; quem perde a
  disputa adota o vencedor sem efeitos.
- **Falha de gravação.** Snapshot restaurado e intenção capturada
  preservada para retry idêntico (movimento/baú/portal/encontro, ação de
  batalha com dano/fuga já sorteados, resolução com sorteio da fruta),
  sem re-sortear, sem outro id/inimigo e sem consumir movimento/proteção.
  Falha nunca é sucesso.
- **Reset/wipe com tombstone e geração.** Nada de `removeItem()`:
  grava `{_deleted:true, _generation:n+1, _rev, _instance, _savedAt}`
  sob o mesmo lock. Outras abas reconhecem o apagamento e voltam ao
  starter; intenção de geração antiga adota o estado novo e aborta sem
  tocar o monstro novo. Novo personagem só nasce reconhecendo o
  tombstone (ou a ausência de save) e carrega a geração dele; se outra
  aba já criou, adota o dela.
- **Tick material.** O tick de 1s é uma intenção que só grava com
  mudança material (inteiro exibido de necessidade/HP, cocô, acordar);
  sem mudança, rollback e nenhuma revisão por rotina. Nenhum estado
  sujo fora de transação.
- **`pagehide`/`visibilitychange` não escrevem.** Nenhuma mutação é
  reconhecida na UI antes do commit, então não há o que checkpointar:
  fechar no meio de uma transação descarta a ação não reconhecida (o
  navegador libera o lock, sem lock órfão); depois do `setItem`, o
  estado é íntegro. Ao voltar a ficar visível, só sincroniza/adoção.
- **Desempate de revisão.** Ordem total (geração, revisão, horário,
  instância) para convergência fora do lock e no empate divergente:
  vencedor remoto é adotado antes da intenção; perdedor remoto é
  reparado regravando o estado vencedor.
- **Sem Web Locks: somente leitura visível.** Banner permanente
  (`#locks-warning`), botão de começar desabilitado e toda operação que
  alteraria o save bloqueada com aviso. Sem lock artesanal, sem
  BroadcastChannel como lock e sem reivindicar garantia de concorrência
  nesse modo. IndexedDB segue como alternativa futura se a garantia
  precisar valer em navegador sem Web Locks.
- Saves existentes: mesma chave e campos, com `_generation` novo
  (legado = 0). Versão v30 (`?v=30`, cache `umbra-pals-test-v30`).

### Testes

Automatizados (simulação Node, lock manager manual determinístico em
`tests/fase1a-e2.mjs`, duas instâncias do `app.js` real com intenções
enfileiradas antes de qualquer gravação):

- E2-1 resolução simultânea do mesmo `encounterId`: uma recompensa, uma
  proteção, um retorno.
- E2-2 criação simultânea de encontro: um pendente, um inimigo, uma
  batalha, um passo.
- E2-3 movimento simultâneo: segundo passo revalida sobre a posição
  adotada, sem sobrescrita.
- E2-4 escritor antigo (cuidado) × escritor novo (dev coins): ambos
  preservados.
- E2-5 empate divergente de revisão: vencedor adotado, perdedor reparado.
- E2-6 reset com outra aba aberta, novo personagem após tombstone e
  intenção de geração antiga abortada.
- E2-7 falha de gravação na ação de batalha: retry idêntico sem
  re-sortear (contagem de RNG).
- E2-8 tick sem mudança material: nenhuma escrita/revisão.
- E2-9 sem Web Locks: banner visível e nenhuma escrita.
- E2-10 fechamento de aba durante a disputa: lock liberado, só a aba
  sobrevivente grava.

Suíte completa verde: smoke, fase0, integration-battle A–E,
test-baseline A–I, integration-tabs E1–E8, fase1a, fase1a-persistencia
e fase1a-e2 1–10. Harnesses existentes ganharam Web Locks falso
síncrono/compartilhado; o cenário de resolução bloqueada passou a falhar
só na gravação da resolução (antes falhava já na ação, que agora também
é transacional e tem retry próprio coberto em E2-7).

Não testado nesta rodada: aparelho real (Motorola), duas abas reais,
Safari/iOS e fechamento real de aba no meio de uma transação — a
simulação Node não substitui essas evidências. Fase 1A segue aguardando
auditoria independente; nada promovido ao principal.

## 24. Pendência anotada — transição de encontro aleatório

- Observação do dono (2026-12-28): ainda não há tela de transição
  quando um inimigo aleatório é encontrado; a batalha abre direto.
- Decisão pendente do dono/auditoria sobre se e como essa transição
  entra (apresentação, duração e relação com a garantia de persistir o
  encontro antes da batalha). Não implementar agora; apenas registrado
  para não se perder entre as rodadas.
- Também faltam animações de luta para os personagens principais.
  Pendente de arte/decisão do dono e da artista (quais personagens,
  quais movimentos e formato de entrega); não implementar agora,
  apenas registrado junto desta pendência.

## 25. Artes do Drive integradas (v31)

- Refeitas conferidas no Drive em 2026-12-29: folhas de ângulos 2.5D
  dos 8 personagens (JPG, algumas nomeadas .png) e poses já baixadas.
  Processamento em `tools/process-drive-art.py` (flood-fill de fundo,
  separação das 6 vistas, WebP embutido em `js/sprites-drive.js`,
  cópias em `art-processed/`): 64 sprites.
- Uso só de apresentação, sem mudar regra/save/economia: masmorra usa
  a vista pela direção do passo e o baú novo; lar/inicial usam 3/4 e
  poses feliz/dor quando existem; batalha usa ataque/especial/dor;
  galeria completa em Ferramentas de teste. Mapeamento provisório e
  faltantes (16 poses; boneca capuz e lanterna sem entidade) e
  imperfeições aceitas pelo dono estão em
  `RELATORIO-AUDITORA-2026-12-29.md`.
- Suíte completa verde em Node; aparelho real e duas abas reais não
  testados nesta rodada. Principal intocado, nada promovido.

## 26. Batalha espelhada (v32)

- Correcao de apresentacao pedida pelo dono apos teste no aparelho:
  os dois sprites da batalha olhavam para o mesmo lado. Agora o nosso
  monstro (esquerda) usa o perfil "dir" e as poses originais, e o
  inimigo (direita) usa o perfil "esq" com as poses de ataque/dor
  espelhadas (`flip`), de modo que sempre se encaram e o golpe sai na
  direcao do oponente. Pose faltante cai para o perfil do lado certo;
  fallbacks (sprite antigo e desenho procedural) do inimigo tambem
  sao espelhados. Nenhuma regra, save ou economia alterado.

## 27. Segurar seta, bau de item e dor do olho (v33)

- Navegacao moderna: segurar a seta do dpad anda sem parar (toque =
  1 passo; segurar repete apos 300ms, a cada 175ms). Soltar, sair do
  botao, cancelar, perder foco ou ocultar a aba para; batalha, portal
  e bloqueio de persistencia tambem param a repeticao. Teclado no
  botao focado continua 1 passo. Cada passo continua sendo a mesma
  transacao de movimento da Fase 1A/E2.
- Bau de ITEM diferenciado do bau MONSTRO: o item nao usa mais o
  sprite do personagem bau (olhos/dentes/pernas); e um bau classico
  de madeira desenhado, com cadeado dourado e brilho enquanto
  interagivel. Ao abrir, a tampa gira com clarão (650ms, `openedAt`)
  e o estado aberto fica apagado, interior escuro, sem brilho —
  claramente nao interagivel. Regra/recompensa inalteradas: abrir
  continua uma vez so, na mesma transacao do passo.
- Fallback de dor: personagem sem pose "dor" (olho e demais poses
  faltantes) nao fica parado apanhando — tremida forte, achatamento
  e flash vermelho via `drawSprite(..., { hurt })`, nos dois lados
  da batalha. Quando a arte da pose chegar, ela assume sozinha.
- So apresentacao/controle; nenhuma regra, save ou economia alterado.

## 28. Mapeamento do terceiro boneco (v34)

- Correcao pedida pelo dono: o terceiro inicial (linha Vazino, kind
  doll) estava com o sprite da boneca de pano — o mesmo da inimiga
  Costurinha. Restaurado: inicial doll usa a bonequinha de capuz
  (`boneca_capuz`) e a boneca de pano (`boneca_pano`, costuras e
  coracao) fica so para a Costurinha. Jogador e inimiga nao dividem
  mais o mesmo sprite.
- Observacao: a bonequinha de capuz ainda nao tem poses
  feliz/dor/ataque/especial (entre as 16 faltantes); ate a arte
  chegar, usa os angulos 2.5D e o fallback de dor da v33.

## 29. Transicao de encontro + animacao de evolucao (v35)

- Pedido do dono (2026-12-29): nao havia tela de transicao da
  masmorra para a batalha (a batalha so aparecia) e a evolucao
  precisava parecer especial, no espirito da digievolucao.
- Encontro: ao disparar encontro aleatorio confirmado, um veu cobre
  a tela por ~1,25s — cortes dourados, o inimigo surge primeiro como
  sombra e depois revelado com o nome ("Um X selvagem bloqueia o
  caminho!"), usando o sprite existente do inimigo. A batalha abre
  embaixo da transicao, com os botoes travados ate ela sair; tocar
  pula. Retomada de batalha apos reload/aba nao repete a cena.
  Persistencia, pendente, turnos e exatamente-uma-vez intactos: a
  transicao e so apresentacao, depois do commit.
- Evolucao: overlay em tres fases — carga (aneis expandindo, raios
  girando, sprite tremendo e brilhando), clarao (silhueta branca) e
  revelacao (sprite maior em outro angulo, pose especial quando
  existir, nome e titulo do novo estagio, particulas). Tocar pula.
  Somente os estagios ja existentes (Brumim->Vesperro->Noctivane,
  Cinzarel->Fumbra->Eclipsia, Vazino->Ecoante->Requiem; niveis 5 e
  10 + vinculo 25): nenhuma evolucao nova foi inventada.
- Limitacao registrada: ainda nao ha arte propria por estagio, entao
  a revelacao usa o mesmo sprite do personagem, maior e em outro
  angulo. Quando a artista entregar os estagios 36->56->84, a troca
  de imagem entra no mesmo ponto da animacao.
- Movimento reduzido do sistema encurta as duas animacoes.
- So apresentacao; nenhuma regra, save ou economia alterado.

## 30. Revisao de animacoes: batalha 3/4, idle vivo, carinho e 2.5D (v36)

- Batalha sem perfil completo (ficava feio, dono 2026-12-29): idle
  dos dois lados em vista 3/4 se encarando — a frente34 olha para a
  direita, entao o nosso lado vai sem espelhar e o inimigo espelhado
  olhando para a esquerda. Ataque basico avanca com inclinacao,
  especial avanca mais, cresce e brilha dourado, dor recua com
  tremida e estrela de impacto no alvo, pocao pula com brilho verde,
  fuga recua. Pose real (ataque/especial/dor/feliz) quando existe;
  faltante usa o 3/4 com o mesmo movimento — nunca outro personagem
  e nunca perfil completo. Animacao dura ~0,7s (antes a pose piscava
  por ~0,13s pelo decaimento do shake).
- Idle vivo em todo lugar: respiracao ancorada nos pes e balanco
  leve no lar, na tela inicial, na batalha e na masmorra parado;
  quem flutua continua flutuando, quem tem patas fica no chao.
- Lar: carinho tem pose propria (pulo + brilho rosa + coracoes),
  brincar pula, comer acena, banho/limpar balancam, treinar avanca,
  triste murcha, dormindo respira devagar. Feliz/dor so usam a pose
  quando ela existe de verdade; sem pose, 3/4 animado (antes caia
  para a vista de frente parada).
- Exploracao 2.5D: andar para os lados usa 3/4 (espelhado para a
  esquerda), para baixo frente, para cima costas; escala do monstro
  cresce ao descer no mapa (profundidade), passo balanca enquanto
  anda e o treinador fica do lado oposto ao passo. Paredes
  extrudadas e ordem por linha ja existiam e foram mantidas.
- So apresentacao; nenhuma regra, save ou economia alterado. As 16
  poses faltantes continuam faltando e entram sozinhas quando a
  arte chegar, sem mudar este codigo.

## 27. v37 — sincronização visual de batalha entre abas

Causa raiz reproduzida com Web Lock assíncrono (como no navegador):
quando a transação `start-battle` adotava um estado mais novo de outra
aba, `executeTx` rodava os efeitos de UI enfileirados (modal visível) e
em seguida `rebuildAdopted()` escondia o modal e enfileirava outro
`startBattle`; esse segundo caía no ramo "já em batalha" e não
reexibia o modal. Resultado: batalha persistida e reconhecida, mas a
aba parada visualmente na exploração. Os testes anteriores não viam
porque o harness concedia o lock sincronamente, semeava a batalha já
pronta e não inicializava `#battle-modal`/`#encounter-transition`
como ocultos nem assertava o DOM.

Correção mínima, só apresentação: `presentBattleUi()` idempotente por
encounterId (reexibe modal/título/botões sem repetir transição,
sorteio ou gravação), ramo "já em batalha" garante o modal,
`rebuildAdopted()` não esconde o modal quando há batalha/pendente para
apresentar e `recoverPendingEncounter()` converge para o `battleRun`
já confirmado em vez de declarar falha de gravação. Nenhuma regra,
fórmula, save ou economia alterado.

Testes: `integration-tabs` ganhou F1–F7 com lock assíncrono, modal e
transição nascendo ocultos e asserções de DOM nas duas instâncias
(encontro por movimento A e B, recuperação dupla, aba atrasada,
segundo plano/retorno, reload, resolução dupla exactly-once com
modal fechado nas duas). Antes da correção, F1 falhava com modal
oculto na aba que criou o encontro; depois, 10/10 repetições de
`integration-tabs` verdes e suíte completa verde (smoke, fase0,
integration-battle A–E, test-baseline A–N, integration-tabs E1–E8 +
F1–F7, fase1a, fase1a-persistencia, fase1a-e2 1–10). A instabilidade
intermitente anterior (E5/E2) não se repetiu nessas 10 execuções, mas
continua não declarada resolvida sem evidência em navegador real.
Não testado em aparelho real nesta rodada.

## 28. v38 local — contrato de recuperação entre abas (não publicada)

- `recoverPendingEncounter()` retorna somente `"active" | "starting" | "deferred" | "none" | "blocked" | "resolved"`. Durante `txBusy/inTx/adopting/fila`, battleRun confirmado só no armazenamento retorna `"deferred"` sem chamar `syncFromStorage()`, sem gravar e sem declarar falha; convergência fica com `pumpTx()` pós-fila. Resolução remota tem precedência sobre apresentar batalha ativa antiga, para aba atrasada não ressuscitar combate resolvido.
- `rebuildAdopted()` interpreta o retorno: active/starting/deferred não abrem outra batalha nem escondem modal; none/blocked/resolved renderizam com modal fechado.
- Testes F8 (deferred durante txBusy real + adoção pós-fila; falha na v37 com retorno `true`) e F9 (resolução remota) em `tests/integration-tabs.mjs`, ponte só na cópia temporária do harness.
- Suíte completa verde e `integration-tabs` 10/10 execuções verdes. Bump v38/cache. Sem commit, push ou publicação; principal intocado. Aparelho real pendente.
