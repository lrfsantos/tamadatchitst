# RELATÓRIO — FASE 0 (estabilização)

Branch: `fix/fase-0` (sem merge na `main`). Escopo respeitado: nenhuma funcionalidade
nova, arte nova ou tempo real na masmorra. Cada problema foi confirmado no código
antes de corrigir; o item 6 não se confirmou (detalhe abaixo) e não foi alterado.

## O que mudou, item a item

### 1. Treino repetido — confirmado e corrigido
`hitTrain` aplicava ganho/custo/XP a cada clique e o `setTimeout(closeTrain, 1300)`
fechava qualquer modal aberto. Agora cada abertura cria uma sessão
(`createTrainSession`/`resolveTrain` em `js/rules.js`): só o primeiro clique resolve,
os seguintes retornam `null`; o botão "Parar!" é desabilitado após resolver; e o
fechamento agendado só fecha se o id da sessão ainda for o atual
(`closeTrain(sessionId)`), então não fecha um treino novo. Cancelar invalida a sessão.

### 2. Baús infinitos — confirmado e corrigido
"Gerar outro andar", sair e entrar, ou recarregar recriava o andar com baús novos.
Agora o estado do andar (mapa, baús abertos, inimigos vencidos, posição) é salvo em
`S.dungeonRun` (dentro do mesmo save `umbra-pals-save-v1`) a cada `save()` e restaurado
ao entrar/recarregar, até cruzar o portal. O botão vira "Continuar o andar N" /
"Andar N em andamento" (desabilitado) em vez de "Gerar outro andar". Derrota e fuga
também preservam o andar.

### 3. Portal repetindo bônus — confirmado e corrigido
Com energia < 10 ou HP ≤ 5, `enterDungeon` retornava cedo, o andar antigo ficava
aberto e pisar de novo no portal repetia o bônus e pulava andares. Agora
`claimPortal` marca `portalClaimed` no andar e devolve o bônus uma única vez
(inclusive após salvar/recarregar); o andar sobe uma vez só. Se não puder descer,
o portal fica inerte e o botão vira "Descer ao andar N" para tentar de novo depois
de descansar/usar poção, sem bônus novo.

### 4. Descansar grátis e ilimitado — confirmado e corrigido
Virou sono com duração real: `SLEEP_DURATION_MS = 10 minutos` em `js/data.js`.
Recuperação gradual e proporcional (+55 de energia, +50% do HP máximo, −10 de fome
ao longo do sono), aplicada pela mesma função de tempo do item 5. Dormindo, treino,
brincadeira e masmorra (entrar e mover) são bloqueados; os botões de brincar/treinar
ficam desabilitados e o botão vira "Acordar (N min)". Acordar antes mantém a
recuperação proporcional; o sono completo acorda sozinho, inclusive com o jogo fechado.

### 5. Tempo com o jogo fechado — confirmado e corrigido
O save agora guarda `lastSeenAt`; ao carregar, `applyElapsed` aplica o decaimento do
tempo fora, com teto de 12 horas (`MAX_ELAPSED_MS` em `js/data.js`), sem matar
(HP não cai; necessidades param em 0) e relógio atrasado contando zero sem voltar o
marcador. A mesma função roda com o jogo aberto (1× por segundo no laço de animação),
substituindo o decaimento antigo. Save antigo sem `lastSeenAt` começa a contar da
primeira abertura, sem punição retroativa.

### 6. Frase do Modo História — NÃO confirmado, nada alterado
Na cópia local (e no `index.html` atual), o parágrafo já está completo e fechado:
"…seu progresso já vale para quando a história abrir.</p>". Não há frase terminando
em "para quando" sem fechamento, então nenhuma alteração foi feita neste item.

## Organização
- Regras puras movidas para `js/rules.js` (sem DOM): treino, recompensas
  (`chestCoins`), portal, serialização do andar, gate de entrada, sono e
  decaimento/tempo. `js/app.js` só liga essas regras à interface.
- Testes dos itens 1 a 5 em `tests/fase0.mjs`; `tests/smoke.mjs` intacto.
- Sem build e sem dependências. Saves `umbra-pals-save-v1` continuam funcionando
  (campos novos `sleep`, `lastSeenAt`, `dungeonRun` ganham padrão na leitura).
- `js/rules.js` adicionado ao `sw.js` e `CACHE` subiu para `umbra-pals-v3`.
- Estrutura atualizada no `README.md`.

## Saída dos testes (executado)
```
$ node tests/fase0.mjs
1 treino OK
2 andar salvo OK
3 portal OK
4 sono OK
5 tempo fechado OK
fase0 OK — itens 1 a 5

$ node tests/smoke.mjs
smoke OK — dados e 200 masmorras conectadas
```
Também executado: `node --check` em `js/app.js`, `js/rules.js` e `js/data.js` (sem
erros); servidor local respondendo 200 para `index.html`, `style.css`,
`manifest.webmanifest`, `sw.js`, `icon.svg` e todos os JS (incl. `js/rules.js`);
conferência automática de que os IDs usados no JS existem no HTML.

## Auditoria

### O que não foi testado no navegador
- Clique a clique real (treino, sono, portal, retomar andar) em navegador ou no
  Motorola — esta sessão não tem navegador ao vivo. A lógica está coberta pelos
  testes em Node e pela conferência de IDs/arquivos servidos, mas o comportamento
  visual (botão "Acordar", contagem de minutos, modal) precisa do teste do dono.
- Service worker/PWA com o cache novo (`umbra-pals-v3`) em aparelho real.
- Sono de 10 minutos de ponta a ponta em tempo real (testado com relógio simulado).

### Decisões tomadas sozinho
- Mantidos os valores sugeridos: sono de 10 minutos e teto de 12 horas.
- Recuperação do sono preserva os números antigos (+55 energia, +50% HP, −10 fome),
  agora proporcionais; durante o sono, fome só cai pelo custo do sono, sem o
  decaimento normal por cima. Felicidade e limpeza decaem normalmente dormindo.
- Retomar um andar já aberto não exige o gate de HP/energia (é o mesmo andar, não
  um novo); o gate vale para andar novo e para descer pelo portal. Dormindo,
  porém, entrar e mover na masmorra são bloqueados.
- Alimentar, banho e limpar continuam permitidos durante o sono (o pedido só
  bloqueava treino, brincadeira e masmorra).
- Chance de cocô no decaimento virou probabilidade composta pelo tempo
  (`1 - 0,95^minutos`), para a mesma função servir em intervalos de 1 segundo e
  de 12 horas sem mudar muito o ritmo antigo.
- Botão da masmorra renomeado conforme o estado ("Continuar o andar N",
  "Descer ao andar N") em vez de manter "Gerar outro andar".

### Riscos
- Save cresce com o andar salvo (mapa 21×15 + entidades): poucos KB, sem risco
  prático de estourar o `localStorage`.
- Se o jogador fechar o jogo no meio de uma batalha, volta ao andar salvo com o
  inimigo vivo (a batalha não é salva) — comportamento aceitável, não pior que antes.
- Relógio adiantado manualmente pelo jogador ainda rende decaimento até o teto de
  12h (e sono completo); sem servidor, não há como impedir — impacto limitado ao
  próprio save.
- `applyElapsed` roda a cada segundo e salva/renderiza: custo pequeno, mas vale
  observar bateria em aparelho fraco no teste real.

---

# REVISÃO DA FASE 0 — Parte A (correções) + Parte B (ROADMAP.md)

Continuação no mesmo branch `fix/fase-0`, **sem merge na `main`**. O dono revisou
o branch, confirmou que as correções anteriores se sustentam e os dois arquivos
de teste passam, mas pediu para não mergear ainda por causa dos pontos abaixo.
Também confirmou que estava errado sobre a frase do Modo História (está completa;
a vista dele estava truncada) — nada a fazer ali, como já registrado no item 6.

## Parte A — o que mudou

### A1. Necessidades zerando em ~3h fora do jogo — corrigido
Nova constante `OFFLINE_RATE = 0` em `js/data.js`: com o jogo fechado, fome,
felicidade, limpeza, energia (acordado) e cocô **congelam**. `applyElapsed`
ganhou a opção `{ offline: true }`, usada só na carga do save; com o jogo aberto
o decaimento segue igual. A recuperação do sono **não** é escalada: dormir e
fechar o jogo completa o sono e acorda recuperado (só o custo de −10 de fome do
próprio sono é aplicado). Para voltar a ter pressão estilo Tamagotchi fora do
jogo, basta subir `OFFLINE_RATE` (1 = mesmo ritmo do jogo aberto).

### A2. Derrota deixando o jogador no tile do inimigo — corrigido
`returnToFloorStart` em `js/rules.js`: ao perder (e também ao fugir), o jogador
volta ao início do andar — posição lógica e interpolada — antes de acordar no
lar, então o andar salvo já guarda a posição segura.

### A3. Recarregar no meio da batalha permitia sair andando — corrigido
A batalha em andamento é salva em `S.battleRun` (índice do inimigo no andar,
nome/tipo/cores, HPs e atributos) a cada `save()` durante a batalha, e retomada
na abertura: mesmo inimigo, mesmos HPs, modal reaberto na aba da masmorra.
`busy` sempre volta `false` (o timeout do turno não sobrevive ao reload). Se o
reload acontecer depois do golpe fatal (inimigo ou monstro com HP ≤ 0), a
batalha resolve na retomada (vitória/derrota) em vez de travar. Save antigo sem
`battleRun` ganha o campo como `null`, sem perder nada.

### A4. Elixir inutilizável e poção só em batalha — corrigido
Botão **"Usar"** em cada item consumível do inventário (Status/mochila); itens
permanentes (novelo, amuleto) mostram o selo "Permanente". Regra pura
`applyItemUse` em `js/rules.js`: poção cura 40 fora de batalha, elixir enche a
energia, fruta/bolo matam a fome como no Alimentar. Sem efeito (vida, energia ou
fome já cheias) o item **não** é consumido e o jogo avisa o motivo.

### A5. Testes, saves e cache
Testes A1–A4 adicionados a `tests/fase0.mjs`; saves `umbra-pals-save-v1`
compatíveis (campos novos ganham padrão); `CACHE` do `sw.js` subiu para
`umbra-pals-v4`.

## Parte B — ROADMAP.md

Criado `ROADMAP.md` em português com **todos** os itens pedidos, sem dropar
nenhum: loop central, Fases 1 a 5 (cuidado/evolução, masmorra viva, combate,
mundo, gerações/coleção), seção "Depois", seção "Contínuo" e o primeiro marco
(fatia vertical: 1 base, 3 moradores, 1 bioma com 3 andares, 1 linha com
1 bebê, 2 jovens, 4 adultos e 1 mutação de falha). A seção de roadmap do
`README.md` foi substituída por um link para o `ROADMAP.md`. **Nada do roadmap
foi implementado.**

### Direção de arte registrada (decisão do dono, para a próxima fase)
Visual parecido com o anime **Digimon Tamers** (3ª temporada) misturado com
**Kingdom Hearts**, na arte de **Tetsuya Nomura** — monstros originais, sem
copiar personagens. Registrada em seção própria no `ROADMAP.md` e aqui; **não
implementada nesta rodada**, que é só Parte A + B.

## Saída dos testes (executado nesta revisão)
```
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

$ node tests/smoke.mjs
smoke OK — dados e 200 masmorras conectadas
```
Também executado: `node --check` em todos os JS e no `sw.js` (sem erros);
servidor local respondendo 200 para `index.html`, `style.css`,
`manifest.webmanifest`, `sw.js`, `icon.svg`, todos os JS, `ROADMAP.md` e
`RELATORIO.md`; conferência automática de que os IDs usados no JS existem no HTML.

## Auditoria da revisão

### O que não foi testado no navegador
- Clique a clique real (botão "Usar", derrota voltando ao início, recarregar no
  meio da batalha e retomar, fechar/reabrir com necessidades congeladas) em
  navegador ou no Motorola — esta sessão não tem navegador ao vivo. A lógica está
  coberta pelos testes em Node; o comportamento visual precisa do teste do dono
  antes do merge.
- Service worker/PWA com o cache novo (`umbra-pals-v4`) em aparelho real.

### Decisões tomadas sozinho
- `OFFLINE_RATE = 0` congela também a regeneração de energia acordado e o cocô
  novo fora do jogo; só o sono anda com o jogo fechado (recuperação e o custo de
  −10 de fome do próprio sono).
- Item sem efeito não é consumido (poção com vida cheia, elixir com energia
  cheia, comida com fome cheia), com aviso do motivo.
- Comer pelo inventário reaproveita os números do Alimentar (fruta +45/+8,
  bolo +70/+25, vínculo +2, +4 de vida), sem a chance de cocô do Alimentar.
- Batalha retomada após reload reabre o modal na aba da masmorra, com o log
  recomeçando ("A batalha continua…"); o histórico de turnos anterior não é salvo.
- A seção "Arquitetura preparada para o online" do README foi mantida (só a
  seção de roadmap virou link, como pedido).

### Riscos
- Fechar o jogo durante o turno do inimigo (janela de ~0,65s) retoma a batalha
  com o jogador podendo agir de novo — vantagem pequena e aceitável, sem travar.
- O risco antigo "fechar no meio da batalha volta ao andar com o inimigo vivo"
  está resolvido pela retomada; o risco do relógio adiantado agora se limita a
  completar o sono, já que as necessidades congelam offline.
- `battleRun` guarda o índice do inimigo: se um save for editado à mão com
  índice inválido, a retomada é recusada e o campo é limpo, sem quebrar o jogo.

---

# PEDIDOS DO DONO REGISTRADOS NO ROADMAP (27/12/2026, pós-teste)

O dono testou o jogo publicado e relatou: está funcionando, os status se mexem,
mas (1) os monstros da masmorra ainda só se mexem quando ele se mexe; (2) cada
andar não conecta com o próximo no sentido de ida e volta — entra num andar,
teleporta e não tem como voltar caso tenha esquecido algum item; (3) quer salas
aleatórias de tesouro, armadilha, puzzle/quebra-cabeça e restauração para a
exploração ficar mais dinâmica, com a sala de armadilha podendo guardar um
tesouro bom que exige o jogador se arriscar. Quer um dungeon crawler que inspire
o jogador a tomar riscos (risco × recompensa).

O que foi feito nesta rodada: **só documentação, nada implementado.**

- `ROADMAP.md`, Fase 2 — Masmorra viva:
  - Princípio de exploração "risco × recompensa" registrado no topo da fase.
  - Inimigos em tempo real reforçados como **prioridade percebida no teste do
    dono**, antes do resto da fase (hoje o movimento é por turno).
  - Novo item: andares conectados com ida e volta (escadas/portal de retorno
    ao andar anterior, estado de cada andar persistindo durante a expedição,
    sem teleporte sem volta e sem farm ao voltar).
  - Novo item: salas especiais aleatórias — tesouro, armadilha (podendo guardar
    tesouro bom atrás do risco), puzzle/quebra-cabeça e restauração — na
    geração aleatória do andar, sem travar a expedição.
  - Nenhum item anterior do roadmap foi removido ou alterado fora da Fase 2;
    dentro dela, os itens existentes foram mantidos (armadilhas/chaves/portas/
    mini-chefes/temas continuam como item próprio, além das salas especiais).

Próximos passos sugeridos ao dono (aguardando decisão dele, nesta ordem):
1. Revisar e aprovar o merge do branch `fix/fase-0` na `main` (correções da
   Fase 0 + roadmap), testando antes no aparelho.
2. Começar a Fase 2 pelo item prioritário: inimigos em tempo real + parceiro
   seguindo o jogador.
3. Depois, andares conectados com ida e volta e salas especiais aleatórias,
   dentro da fatia vertical (1 bioma, 3 andares) do primeiro marco.

Auditoria desta rodada: alteração só em `ROADMAP.md` e neste `RELATORIO.md`;
nenhum código do jogo foi tocado, então nenhum comportamento mudou. Testes do
jogo não foram reexecutados por não haver mudança de código (os últimos
resultados verdes estão na seção da revisão acima).

---

# PEDIDO DO DONO REGISTRADO NO ROADMAP (27/12/2026, o Tamer)

O dono pediu, depois de ver as artes de conceito: também a **visão do
cuidador**, o dono do monstrinho, o **Tamer**, como personagem visível — porque
aí dá para vender cosméticos dele também, não só do bichinho. Quer ainda uma
**casinha**, um **centro de treinamento** e poder comprar **equipamentos
melhores para treinar mais rápido**.

O que foi feito nesta rodada: **só documentação, nada implementado.**

- `ROADMAP.md`, Fase 4 — Mundo, novos itens no topo da fase:
  - **O Tamer como personagem visível**: avatar do jogador em cena (lar, ao
    lado do parceiro, na masmorra), visual próprio na direção de arte
    registrada; a relação com o monstro se vê em cena, não só em menus.
  - **Casinha/base do Tamer**: lar como lugar de verdade, que cresce e é
    decorado, com efeito no cuidado; é a "base" do loop central (o loop foi
    anotado para dizer isso).
  - **Centro de treinamento**: lugar dedicado, aparelhos/estações compráveis e
    melhoráveis, equipamentos melhores que fazem o treino render mais rápido
    (mais atributo por sessão, sessões mais curtas ou mais seguras), como
    sumidouro de economia de longo prazo, sem pay-to-win.
  - Itens existentes ajustados sem remoção: sumidouros de economia agora citam
    equipamento do monstro, do Tamer e do centro, e manutenção da casinha;
    equipamentos/acessórios que mudam o visual valem para o monstro e o Tamer.
- `ROADMAP.md`, seção "Depois": a loja só cosmética agora explicita
  **cosméticos do Tamer e do monstro** (roupas, acessórios, visuais
  alternativos dos dois) e decoração da casinha — o Tamer visível é uma segunda
  vitrine de cosméticos.

Auditoria desta rodada: alteração só em `ROADMAP.md` e neste `RELATORIO.md`;
nenhum código do jogo foi tocado, então nenhum comportamento mudou e os testes
do jogo não foram reexecutados (últimos resultados verdes na seção da revisão
acima). Decisão tomada sozinho: encaixar Tamer/casinha/centro na Fase 4 (mundo/
base/economia) e os cosméticos vendáveis na loja cosmética da seção "Depois",
mantendo a regra sem pay-to-win para equipamento de treino.

---

# REGRA DE DESIGN REGISTRADA NO ROADMAP (27/12/2026, progressão evolutiva)

O dono pediu que os designs dos bichinhos tenham **progressão com sentido**:
diferente de Digimon, onde cada um pode se transformar em qualquer outro
conforme a influência dos dados, aqui a linha evolui de forma coerente —
exemplo dele: cachorro → lobo → cerberus. Cada estágio é uma versão maior e
mais fantástica do mesmo ser, usando imaginação para não repetir o que já
existe em milhões de jogos.

O que foi feito nesta rodada: **só documentação, nada implementado.**

- `ROADMAP.md`, Fase 1 — Cuidado e evolução, novo item no topo da fase:
  **progressão evolutiva com sentido (regra de design do dono)** — coerência
  biológica/temática da linha, ramificações por afinidade e formas de erro de
  cuidado dentro da mesma criatura/tema, nunca troca arbitrária de espécie.
- `ROADMAP.md`, Direção de arte, novo item: **progressão visual com sentido**
  — silhueta, traços e tema evoluem de forma reconhecível entre estágios.

Auditoria desta rodada: alteração só em `ROADMAP.md` e neste `RELATORIO.md`;
nenhum código do jogo foi tocado, nenhum comportamento mudou e os testes do
jogo não foram reexecutados (últimos resultados verdes na seção da revisão
acima). Nenhum item anterior do roadmap foi removido.

---

# EVOLUÇÕES ESPECIAIS REGISTRADAS NO ROADMAP (27/12/2026)

O dono pediu, para mais para frente: **evoluções especiais por item/condição**
que abrem ramificações novas — exemplo dele: dar um item androide para o
cachorro e ele virar um cachorro robô; pegar o lagartinho, dar uma pedra do
fogo e ele virar um dragão, abrindo novas evoluções de dragão. E **condições
de evolução emocionais**: estar muito feliz com o Tamer, muito triste, vínculo
alto/baixo.

O que foi feito nesta rodada: **só documentação, nada implementado.**

- `ROADMAP.md`, Fase 1 — Cuidado e evolução, novo item logo depois da regra de
  progressão com sentido: **evoluções especiais por item e por condição** —
  item raro como gatilho que abre ramo novo dentro do tema da criatura (item
  androide → cachorro robô e linha mecânica; pedra do fogo → dragão e linha de
  dragão), condição emocional (muito feliz/vinculado → forma
  luminosa/companheira; muito triste/negligenciado/vínculo baixo → forma
  sombria/feral da mesma criatura) e descoberta por experimentação (boatos,
  silhuetas, diário de linhagem), sem lista entregue de bandeja.

Auditoria desta rodada: alteração só em `ROADMAP.md` e neste `RELATORIO.md`;
nenhum código do jogo foi tocado, nenhum comportamento mudou e os testes do
jogo não foram reexecutados (últimos resultados verdes na seção da revisão
acima). Nenhum item anterior do roadmap foi removido. Decisão tomada sozinho:
encaixar na Fase 1 junto da progressão com sentido, mantendo a regra de que a
ramificação especial continua sendo a mesma criatura transformada, nunca troca
arbitrária de espécie.

---

# REVISÃO DO ROADMAP PELO DONO/AUDITORIA (27/12/2026)

O dono enviou a versão revisada completa do `ROADMAP.md`, e o arquivo foi
substituído exatamente por esse texto, sem dropar nem reordenar itens.
As fases foram reorganizadas assim:

- **Agora (antes de qualquer fase)** — testar o branch `fix/fase-0` no celular
  antes do merge, decidir como a arte será feita testando um monstro em sprite
  e revisar as linhas atuais pela regra de progressão.
- **Fase 1 — Mundo vivo** — inimigos em tempo real, parceiro seguindo o
  jogador, andares conectados com ida e volta e pausa em batalha/menus.
- **Fase 2 — Cuidado e evolução** — progressão evolutiva com sentido,
  histórico/afinidade, formas de erro de cuidado, doença/disciplina/peso/idade
  e evoluções especiais por item e condição emocional.
- **Fase 3 — Risco e recompensa** — salas especiais aleatórias (tesouro,
  armadilha, puzzle e restauração), relógio da expedição, fogueiras, saque,
  necessidades ligadas, armadilhas/chaves/portas/mini-chefes/temas.
- **Fase 4 — Combate** — tipos/papéis, temperamento, atenção/ordens,
  aprendizado de habilidades, reações elementais e chefes.
- **Fase 5 — Tamer e casinha** — Tamer visível, casinha/base decorável,
  centro de treinamento com equipamentos melhores e acessórios visuais dos dois.
- **Fase 6 — Cidade e história** — moradores/serviços, recrutas/áreas,
  capítulos de história, sumidouros de economia e atrito entre moradores.
- **Fase 7 — Gerações e coleção** — fases da vida, morte/renascimento em ovo,
  ovo aprendiz, cicatrizes, parceiro ativo/ajudantes/arquivo e mais linhas/álbum.

Também foram mantidos, na ordem enviada: direção de arte, loop central, seção
"Depois", seção "Contínuo" e o primeiro marco (fatia vertical atravessando as
Fases 1–6).

Auditoria desta rodada: alteração só em `ROADMAP.md` e neste `RELATORIO.md`;
nenhum código do jogo foi tocado, nenhum comportamento mudou e nada do roadmap
foi implementado. Publicação somente no branch `fix/fase-0`, sem merge na
`main`.


---

# MASMORRA NO CELULAR + PERSPECTIVA COM NÉVOA (27/12/2026)

Relato do dono: no celular a tela da dungeon não cabia — precisava rolar
para ver quanto de gold ganhou e quanto de dano deu no monstro. E pedido de
outra perspectiva: câmera mais perto do bonequinho, fog of war, sem saber
onde estão monstros/ouro, mistério a cada sala/passo.

## Correção (layout)

- `index.html`: painel da masmorra troca `scroll-panel` por `dungeon-panel`.
- `style.css`: painel com `overflow:hidden` em 100dvh, cabeçalho/HUD
  compactos, canvas flexível ocupando o espaço restante, dica de controles
  oculta no painel, d-pad menor (46px), log da masmorra com altura fixa
  visível; modal de batalha limitado a `100dvh` sem rolagem, canvas
  flexível e log de batalha (dano/ouro) sempre visível.
- `sw.js`: CACHE `umbra-pals-v4` → `umbra-pals-v5`.

## Roadmap

- `ROADMAP.md`, Fase 1 — Mundo vivo: novo item **perspectiva próxima com
  névoa de guerra** (câmera perto, fog of war, mistério/surpresa por sala e
  passo), sem dropar nenhum item. Não implementado nesta rodada.

## Testes executados

```
$ node tests/fase0.mjs
fase0 OK — itens 1 a 5 / fase0 revisão OK — Parte A itens 1 a 4
$ node tests/smoke.mjs
smoke OK — dados e 200 masmorras conectadas
```

Orçamento de altura conferido por cálculo: em viewport 360×740 sobram
~388px para o canvas e em 320×568 ~216px, sem rolagem (canvas flexível).

Auditoria: sem navegador headless neste ambiente, o layout **não foi
testado clique a clique em viewport móvel real** — precisa do teste do dono
no Motorola antes do merge. Decisão sozinha: esconder a dica de controles
dentro do painel da masmorra para ganhar altura (controles continuam
óbvios pelo d-pad). Risco: em telas muito baixas o canvas fica pequeno,
mas HUD, log e controles permanecem visíveis.

## Rodada 27/12/2026 (noite) — UI da masmorra enxuta + repo de teste

Relato do dono testando no celular: a masmorra já cabe na tela, mas botões
sem necessidade ocupavam espaço (descer/continuar, voltar ao lar duplicado
com a navegação inferior Lar/Masmorra/Loja/Menu, cabeçalho repetindo o HUD).

- `index.html`: removidos o cabeçalho da masmorra e o botão "Voltar ao lar"
  (voltar é pela aba Lar). Resta um único botão contextual.
- `js/app.js`: durante o andar, nenhum botão de teleporte aparece — descer é
  pelo portal no mapa. O botão só surge fora do andar (entrar/continuar) ou
  com o portal já resgatado e falta descer. HUD compacto ganhou energia e
  vitórias (andar · HP · energia · moedas · vitórias), sem linha separada.
- `style.css`: respiro superior do painel; canvas fica com o espaço ganho.
- `sw.js`: CACHE `umbra-pals-v5` → `umbra-pals-v6`.
- `ROADMAP.md` (Fase 1): referência Etrian Odyssey V (3DS) para o dungeon
  crawling mantendo o elemento Pokémon; backtracking por portal/porta dentro
  da masmorra em vez de botão de teleporte, incluindo puzzle que exige item
  de mais à frente e voltar; curar dentro da masmorra com item/energia e
  limite contra exploração infinita. Nada disso implementado ainda.
- Repo de teste próprio `lrfsantos/tamadatchitst` (criado pelo dono) recebe
  a cópia do branch com título [TESTE] e save separado
  (`umbra-pals-test-save-v1`), para testar no celular sem site de terceiros
  e sem misturar o progresso do jogo principal.

Testes executados: `node --check js/app.js`, `node tests/fase0.mjs` verde
(itens 1–5 + Parte A 1–4), `node tests/smoke.mjs` verde (200 masmorras).
Não testado clique a clique no Motorola — é o teste do dono neste endereço.
Decisão sozinha: esconder o botão durante o andar em vez de só desabilitá-lo.

## Arte da outra IA integrada (27/12/2026, noite)

- Folhas recebidas: overworld 4×2 (imp, fox, doll, eye / costurinha, sombra_rastejante, vigilia_de_lume, mimico), inimigos de batalha 3 pares idle+ação, arena Masmorra da Penumbra.
- Pós-processamento (`tools/process-art.py`): fundo branco removido por flood-fill nas bordas, recorte por bounding box, sem sombra assada (elipse do canvas), `imageSmoothingEnabled=false`. Embutido como WebP data URI em `js/sprites.js` (~321 KB) porque binários não sobem pelo push-files.
- Uso: arena como fundo exclusivo da batalha; sprites overworld nos tiles (parceiro, inimigos, baú fechado como mímico); inimigos idle/ação na batalha (ação quando atacam), parceiro espelhado à esquerda; lar e tela inicial também usam o sprite da linhagem, com `bgScale` dinâmico por estágio (1.00/0.85/0.70). Fallback para o desenho procedural se a imagem não carregar.
- Mapeamento de inimigos existentes: costurinha→Costurinha, sombriza/gargulino→sombra, olhudo→vigilia, raposombra→fox overworld.
- CACHE `umbra-pals-v7`, `js/sprites.js` nos assets do SW. Testes: `node --check` em todos os JS, `tests/fase0.mjs` e `tests/smoke.mjs` verdes.
- Auditoria: não testado clique a clique no Motorola; pacote anterior citado pela outra IA (Pedra de Alma, linhagens 36→56→84, evoluções por item) não foi recebido nesta entrega, só as 3 peças novas. Evoluções seguem com o sprite base escalado até chegarem as artes dos estágios.

## Estabilização final do ambiente de teste (27/12/2026, noite — branch `fix/test-baseline`)

Escopo: somente `lrfsantos/tamadatchitst`, a partir da `main`
(`67b794f`), sem merge e sem tocar no projeto principal
`lrfsantos/tamadatchi`. Arte aprovada, `OFFLINE_RATE = 0`, sono de
10 minutos, teto offline de 12h e save `umbra-pals-test-save-v1`
preservados.

### Problemas confirmados e correções

- **A — Turno de batalha após recarregar.** `serializeBattle()` não
  salvava a fase do turno e `restoreBattle()` forçava `busy = false`:
  atacar e recarregar nos ~650 ms antes da resposta inimiga dava uma
  ação extra. Agora a batalha tem fases explícitas (`player`,
  `enemy-pending`, `flee-pending`) salvas em `S.battleRun` junto com
  HPs/identidade/recompensas. Ao retomar com resposta pendente, os
  controles ficam travados e a resposta executa uma única vez
  (`claimEnemyTurn` em `js/rules.js`) antes de liberar. Golpe fatal do
  jogador resolve a vitória sem ataque inimigo; derrota preserva a
  lógica existente; `endBattle` ganhou trava contra recompensa dupla.
  Saves antigos sem fase retomam no turno do jogador.
- **B — Poção durante a batalha.** O fluxo de combate consumia a poção
  sem checar efeito. Agora usa a mesma regra pura do inventário
  (`applyItemUse`): HP cheio não consome, não provoca resposta inimiga
  e mostra a mensagem; sem poções não executa; HP parcial/baixo cura
  normalmente. Fim das duas implementações contraditórias.
- **C — Isolamento do service worker.** O cache era `umbra-pals-v8` e a
  ativação apagava todos os caches diferentes — perigoso na mesma
  origem `github.io` do projeto principal. Agora o namespace é
  `umbra-pals-test-v9`, a limpeza só apaga caches `umbra-pals-test-*`
  antigos, o fetch consulta só o próprio cache (sem `caches.match`
  global) e `js/sprites.js` entrou no precache (todos os módulos
  importados conferidos: app, data, art, sprites, dungeon, rules).
- **D — Identidade do repositório de teste.** README com links do teste
  e aviso de ambiente de teste; CONTRIBUTING identificando o teste,
  save `umbra-pals-test-save-v1`, regras de isolamento e regras puras
  em `js/rules.js`; manifest com nome `[TESTE] Umbra Pals — Monstros &
  Masmorras` e short name `[TESTE] Umbra Pals` (ícones/cores/start_url/
  scope relativos preservados); título do `index.html` já era
  `[TESTE] Umbra Pals` e foi mantido, sem mexer na interface.

### Arquivos alterados

`js/rules.js`, `js/app.js`, `sw.js`, `README.md`, `CONTRIBUTING.md`,
`manifest.webmanifest`, `tests/fase0.mjs` (teste A3 corrigido: não
aceita mais `busy` simplesmente falso), `tests/test-baseline.mjs`
(novo) e este `RELATORIO.md`. `js/sprites.js` intacto.

### Testes executados (resultados reais)

```
$ node --check js/app.js js/rules.js js/data.js js/art.js js/dungeon.js js/sprites.js sw.js
(ok, sem saída)
$ node tests/smoke.mjs
smoke OK — dados e 200 masmorras conectadas
$ node tests/fase0.mjs
1 treino OK / 2 andar salvo OK / 3 portal OK / 4 sono OK /
5 tempo fechado OK / A1 offline congelado OK /
A2 derrota volta ao início OK / A3 batalha retomada OK /
A4 usar item OK
$ node tests/test-baseline.mjs
A turno de batalha OK
B poção em batalha OK
C service worker isolado OK (simulação)
test-baseline OK — correções A, B e C
```

Cobertura nova: recarga antes/depois da ação do jogador, retomada com
resposta pendente executada uma vez, vitória antes da resposta,
derrota sem resposta extra, turno do jogador disponível, fuga
pendente, save antigo sem fase; poção com HP cheio/parcial/perto de
zero/sem poções, quantidade preservada em uso inválido; SW simulado
em Node (instalação, precache com arte, limpeza só do namespace de
teste, preservação de caches externos e do principal, offline do
próprio cache). IDs HTML × JS conferidos (58 ids, nenhum faltando) e
servidor local respondendo 200 em todos os arquivos do jogo.

### Limitações e riscos restantes

- **Isolamento do SW não comprovado em navegador real**: o teste é uma
  simulação determinística em Node. Não houve ambiente para rodar dois
  service workers reais (teste + principal) na mesma origem, nem
  teste clique a clique no Motorola nesta rodada.
- A resposta inimiga retomada usa o mesmo atraso de 650 ms; fechar o
  jogo repetidamente nesse intervalo só adia a resposta, não a evita.
- Fase 0 **não** está marcada como aprovada: depende da auditoria
  independente. Fase 1A não foi iniciada.
- Decisões sem autorização explícita: fase extra `flee-pending` (mesma
  classe de exploração da fuga bem-sucedida) e trava `ended` em
  `endBattle` contra recompensa dupla.

## Ajustes da auditoria do commit 79aa040 (fix/test-baseline)

- **Testes de batalha fortalecidos (A2 em tests/test-baseline.mjs):**
  dano extraído para regras puras em `js/rules.js`
  (`battleDamage`/`applyPlayerAttack`/`applyEnemyTurn`, rng injetável)
  e `js/app.js` passou a usar essas funções. Com rng fixo, os testes
  conferem o dano real: resposta inimiga de 9 aplicada exatamente uma
  vez após recarga antes dela, sem duplicar ao recarregar depois;
  golpe fatal do jogador (19) com vitória e nenhuma resposta inimiga,
  mesmo recarregando; dano fatal do inimigo com derrota e sem dano
  duplicado; golpe não fatal + recarga mantém HP do inimigo e a
  resposta vem uma vez.
- **Documentação:** `CONTRIBUTING.md` corrigido (regras puras em
  `js/rules.js`); `ROADMAP.md` seção "Agora" atualizada para o fluxo
  atual — desenvolvimento e auditoria no `tamadatchitst`, branch
  `fix/test-baseline`, antes de qualquer promoção ao principal.
  Demais itens do roadmap preservados.

Testes executados nesta rodada:

```
$ node --check js/rules.js && node --check js/app.js   (sem erros)
$ node tests/test-baseline.mjs
A turno de batalha OK
B poção em batalha OK
C service worker isolado OK (simulação)
A2 dano real exatamente uma vez OK
test-baseline OK — correções A, B e C
$ node tests/fase0.mjs   (itens 1 a 5 + Parte A 1 a 4, verde)
$ node tests/smoke.mjs   (200 masmorras conectadas, verde)
```

Limitação mantida explícita: o isolamento do service worker ainda
**não** foi testado com dois service workers reais na mesma origem —
só simulação determinística em Node. Fase 0 **não** está declarada
aprovada; aguarda nova auditoria independente. Fase 1A não iniciada.

## Bug do dono (Motorola): bater e sair devolvia o turno

Causa confirmada: o celular abre o endereço publicado, que serve a `main`
do tamadatchitst (CACHE `umbra-pals-v8`, sem fase de turno salva). A correção
está só na branch `fix/test-baseline` (CACHE `umbra-pals-test-v9`), ainda
não mergeada — por isso o aparelho reproduz o bug que os testes da branch
não reproduzem. Não é bug novo no código da branch.

Regressão adicionada em `tests/test-baseline.mjs` (seção A3): loop
ataque -> save -> reload -> ataque extra bloqueado -> resposta inimiga,
repetido 3 ciclos. Para o dono testar a correção no aparelho, é preciso
merge da branch na main do teste (decisão do dono/auditoria) — Fase 0 não
declarada aprovada.

## Turno infinito no aparelho + contraste parede/chão (27/12/2026, noite)

- Dono reproduziu no Motorola mesmo após merge v9: bater e sair devolvia o
  turno. Causa: service worker antigo cache-first + cache HTTP do sw.js
  segurando código velho no Brave; a correção existia no servidor, não no
  aparelho.
- Correção na marra: SW rede-primeiro para código (cache só offline),
  CACHE umbra-pals-test-v10, assets versionados ?v=10, registro do SW com
  updateViaCache none + update(), fase enemy-pending gravada antes do dano,
  save em pagehide/visibilitychange, resposta pendente retomada em 350ms.
- Parede x chão: chão mais claro com grade, parede quase preta com topo
  claro. Tiles da IA de arte registrados no ROADMAP.
- Testes: test-baseline, fase0, smoke e node --check verdes.

## Tiles da masmorra (arte da outra IA)

Integrados os 9 tiles enviados pelo dono: chão claro/escuro, parede de tijolo,
parede de pedra escura, canto 2.5D, porta/arco, escada descendo/subindo e portal.
Processados em WebP 256px (art-processed/tile-*.webp) e embutidos como data URI
em js/sprites.js (tile_*). Mapa: chão com padrão repetível espelhado sem emenda
+ variação escura determinística; face da parede com tijolo (canto nas quinas)
e topo claro; miolo da parede com pedra escura escurecida; portal com imagem
girando sobre a escada descendo; escada subindo no início; arco decorativo raro
em parede frontal. Fallback procedural preservado se a imagem não carregar.
Versão v11 / CACHE umbra-pals-test-v11. Testes smoke, fase0 e test-baseline
verdes; renderização simulada em Node com 269 drawImage. Não testado clique a
clique no Motorola nesta rodada.
