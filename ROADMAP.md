# Roadmap — Umbra Pals

> Este documento é o plano e o registro das decisões aprovadas. Fase 0
> estabilizada e aprovada pelo dono; **Fase 1A (encontros aleatórios por
> pressão invisível, batalha por turnos) aprovada e promovida ao principal
> na v38**; Fase 1B (base 2.5D + masmorras finitas) em desenvolvimento no
> teste (v39, aguardando auditoria). Sem inimigos em tempo real perseguindo
> o jogador. A aventura principal é de masmorras finitas; a torre infinita
> é modo de endgame separado, futuro. Cada marco exige implementação,
> auditoria e testes reais.

## Direção de arte (decisão do dono)

Visual parecido com o anime **Digimon Tamers** (3ª temporada) misturado com
**Kingdom Hearts**, na arte de **Tetsuya Nomura**: traço de anime expressivo,
monstros com silhuetas marcantes, roupas/acessórios com fivelas, zíperes e
detalhes exagerados, clima sombrio e melancólico com cores vivas pontuais.

- **Monstros sempre originais**: inspiração de clima e de linguagem visual pode;
  copiar personagens, nomes, designs ou arte de Digimon, Kingdom Hearts ou
  qualquer franquia, não.
- A direção vale para monstros, NPCs, cenários e interface, e entra a partir da
  próxima fase de arte — não foi aplicada nesta rodada de estabilização.
- **Progressão visual com sentido**: o design de cada estágio é uma versão
  maior e mais fantástica do mesmo ser (ver regra na Fase 1) — silhueta,
  traços e tema evoluem de forma reconhecível, nunca trocam de criatura.

## Loop central

Cuidar na base (a casinha do Tamer e do monstro) > arriscar na masmorra >
recrutar e colecionar > evoluir ou renascer mais forte.

## Agora (antes de qualquer fase)

- Desenvolvimento e auditoria acontecem no repositório de teste
  `tamadatchitst`, branch `main` (endereço de teste próprio,
  save separado), antes de qualquer promoção ao projeto principal
  `tamadatchi`. Nada entra no principal sem auditoria independente e
  aprovação do dono.
- Arte: sprites aprovados da IA de arte já integrados (parceiros, inimigos,
  arena e tiles básicos v11). Restam estágios evolutivos, poses de cuidado,
  Tamer, baú aberto e o segundo lote de tiles.
- Revisar as linhas atuais pela regra de progressão (ex.: Brumim é um impzinho
  e Vesperro é um cão).

## Fase 1 — Exploração e dungeons

**Direção aprovada pelo dono (28/12/2026):** dungeons não devem ser concebidas como uma torre infinita única. A aventura principal será composta por masmorras com começo, meio e fim, objetivos claros e conclusão. A torre infinita será preservada como modo separado de endgame.

**Regra de design:** construir a arquitetura desde já para suportar dungeons finitas, mesmo quando uma etapa inicial ainda estiver implementando apenas parte das mecânicas. Não presumir que todo andar pertence a uma expedição infinita.

### Fase 1A — Encontros e exploração básica

- Encontros aleatórios durante movimentos válidos do jogador; inimigos não caminham, perseguem ou fogem em tempo real.
- Sistema oculto de **Pressão de Encontro**: acumula conforme exploração válida, não avança parado nem por movimento inválido, usa chance progressiva limitada por passo e reinicia quando um encontro começa.
- Proteção pós-batalha por quantidade configurável de passos para evitar encontros consecutivos frustrantes.
- Modificadores por região: zonas perigosas acumulam pressão mais rapidamente; zonas seguras podem reduzir ou suspender o acúmulo; salas de descanso podem zerá-la.
- Tabelas de encontro configuráveis por dungeon, andar e região, com seleção coerente de inimigos e raridade.
- Transição visual para batalha por turnos existente e retorno à mesma posição da dungeon.
- Persistência transacional do encontro e do resultado, sem batalhas, dano, itens ou recompensas duplicados.
- Ficar parado não gera encontro. Menus, reload, troca de aba e tempo offline não podem aumentar pressão.

**Pronta quando:** encontros são justos, variados e persistentes; o jogador consegue explorar e voltar da batalha sem perda ou duplicação de estado.

### Fase 1B — Dungeons finitas e salas especiais

- Cada dungeon tem identidade, tema, entrada, objetivo, progressão e condição explícita de conclusão.
- Uma dungeon pode ser composta por vários andares conectados, mas tem um destino final definido.
- Estrutura típica: começo (entrada e apresentação), meio (exploração, encontros, baús, escolhas e desafios), fim (boss, puzzle final ou prova especial).
- Nem toda dungeon precisa ter boss: algumas podem terminar com puzzle, mecanismo, resgate, descoberta ou outro objetivo narrativo.
- Conclusão concede recompensa principal uma única vez, registra a dungeon como concluída e oferece saída/retorno ao mundo principal.
- Salas especiais configuráveis: tesouro, armadilha, recuperação/descanso, NPC, evento misterioso e puzzle.
- Geração procedural deve respeitar requisitos de conectividade, acessibilidade, caminho possível até o objetivo e ausência de bloqueios irreversíveis.
- Estado de salas, baús, portas, objetivos e recompensas persiste ao sair, voltar ou recarregar.

**Pronta quando:** existe ao menos uma dungeon finita completa, com começo, meio, fim, objetivo e recompensa, que pode ser concluída e revisitada segundo regras definidas.

### Fase 1C — Puzzles e exploração avançada

- Puzzles iniciais: sequência de interruptores/símbolos, chave e porta, mecanismo conectado e interação com objeto/aptidão do parceiro.
- Pistas suficientes para deduzir a solução; tentativas erradas têm consequência recuperável e nunca bloqueiam permanentemente a conclusão.
- Itens encontrados podem exigir backtracking por caminhos reais, sem botão de teleporte para resolver o puzzle.
- Salas e caminhos não descobertos permanecem ocultos; mapa revela áreas conforme exploração (fog of war).
- Perspectiva mais próxima e exploração passo a passo, inspirada em dungeon crawlers como Etrian Odyssey, mantendo a identidade própria de Umbra Pals.
- Andares conectados permitem ida e volta; estado dos andares visitados persiste e não permite farm infinito de baús ou eventos.
- Cura dentro da expedição é limitada por regras explícitas de recurso/expedição.

**Pronta quando:** puzzles são solucionáveis, recuperáveis e persistentes; a exploração recompensa observação, planejamento e backtracking.

### Fase 1D — Validação e balanceamento

- Balancear pressão e frequência de encontros por tipo de região, duração da dungeon e nível esperado.
- Simular grande quantidade de percursos para detectar sequências frustrantes, ausência excessiva de encontros ou frequência abusiva.
- Validar geração procedural com testes de conectividade, caminho até saída/objetivo, salas alcançáveis e puzzles solucionáveis.
- Regressão de batalha, save/reload, múltiplas abas, offline, mobile e recompensas únicas.
- Testes manuais em dispositivos reais antes de aprovar cada marco.

**Pronta quando:** uma dungeon completa pode ser iniciada, explorada, concluída, abandonada/retomada conforme regras e finalizada sem perda ou duplicação de progresso.

### Fase 1E — Mundo 2.5D e profundidade

**Prioridade estratégica aprovada pelo dono (28/12/2026):** evoluir a apresentação e a estrutura espacial do jogo, hoje essencialmente 2D plano, para um mundo 2.5D. A intenção não é migrar para um jogo 3D: é usar arte 2D organizada em planos/camadas e regras espaciais para criar profundidade, oclusão e diferentes perspectivas de exploração.

- Definir primeiro uma especificação visual e técnica conjunta: projeção/câmera, escala, grade, convenções de profundidade, camadas, colisões e regras de oclusão. Não deixar a IA de arte ou o agente de código inventarem padrões incompatíveis.
- Separar visualmente e tecnicamente fundo, plano jogável, elementos elevados e primeiro plano; ordenar personagens e objetos pela profundidade adequada, com regras consistentes de sobreposição.
- Permitir que o personagem passe **por baixo, por trás e à frente** de estruturas, como pontes, arcos, passarelas, árvores e construções, com oclusão correta e sem bloquear caminhos que deveriam ser transitáveis.
- Suportar desníveis, escadas, plataformas, passagens elevadas e conexões entre níveis quando o design da área exigir; distinguir altura visual de colisão e de posição lógica.
- Permitir mudanças controladas de perspectiva/enquadramento entre ambientes ou áreas, mantendo legibilidade, orientação espacial e identidade visual.
- Definir como mapas, caminhos, áreas caminháveis, colisões, encontros, interação e navegação funcionam em ambientes com profundidade; preservar posição e estado ao trocar de camada, perspectiva, sala ou retornar de batalha.
- Padronizar a produção da IA de arte: folhas/camadas separadas quando necessário, elementos de primeiro plano e fundo, versões de estruturas para passagem por cima/baixo, pontos de ancoragem, escala, margens, transparência e nomenclatura. Criar um guia visual e exemplos aprovados antes de produzir lotes grandes.
- Fazer protótipos pequenos e aprováveis — por exemplo, uma ponte atravessável por baixo e por cima, com o personagem corretamente oculto — antes de converter dungeons inteiras.
- Garantir desempenho em dispositivos móveis, compatibilidade com saves existentes e funcionamento offline; evitar exigir renderização 3D ou aumentar desnecessariamente o custo de produção de arte.

**Ordem e dependências:** a definição de arquitetura e o protótipo visual/técnico devem acontecer cedo, antes de produzir em escala os mapas e salas da Fase 1B/1C. A implementação completa pode ser fatiada e validada sem bloquear a Fase 1A de encontros, desde que a estrutura de mapas futura não seja consolidada em um formato incompatível com 2.5D.

**Pronta quando:** uma área demonstrativa 2.5D permite caminhar em diferentes planos, passar por baixo/atrás de pelo menos uma estrutura, respeita oclusão e colisões, e mantém navegação, interação, salvamento e desempenho estáveis.

## Fase 2 — Cuidado e evolução

**Pronta quando:** cuidar de jeitos diferentes gera monstros diferentes, em **uma** linha.

- **Progressão evolutiva com sentido (regra de design do dono).** Diferente de
  Digimon, onde qualquer um pode virar qualquer outro conforme a influência
  dos dados, aqui cada linha evolui de forma biologicamente/tematicamente
  coerente: cada estágio é uma versão maior, mais madura e mais fantástica do
  mesmo ser — por exemplo, cachorro → lobo → cerberus. Ramificações por
  afinidade e formas de erro de cuidado continuam existindo, mas dentro da
  mesma criatura/tema (o lobo treinado demais, o lobo negligenciado), nunca
  uma troca arbitrária de espécie. E com imaginação: progressões que façam
  sentido sem repetir as linhas de milhões de jogos que já existem.
- Histórico de cuidado salvo; evolução por afinidade ponderada (atributos,
  disciplina, vínculo, peso, dieta, erros de cuidado, histórico de batalhas,
  descobertas na masmorra).
- "Pronto para evoluir" separado do gatilho da evolução (lugar, comida rara,
  inimigo alfa, crise de vida baixa).
- Formas de erro de cuidado com utilidade própria: treinado demais (canhão de
  vidro), alimentado demais (tanque pesado), sujo (imune a veneno), negligenciado
  (selvagem/feral).
- Doença, machucado, remédio, elogio e bronca, peso, idade.
- Diário de linhagem, silhuetas parciais, bússola de afinidade, sinais visuais
  no corpo antes de evoluir, boatos.
- **Evoluções especiais por item e por condição (pedido do dono).** Além da
  progressão natural, itens e condições especiais abrem ramificações novas —
  sempre dentro do tema da criatura, nunca troca arbitrária de espécie:
  - **Item especial:** usar um item raro numa linha abre um ramo novo dela —
    por exemplo, um item androide no cachorro faz ele virar um cachorro robô
    (e dali uma linha mecânica do mesmo ser); uma pedra do fogo no lagartinho
    faz ele virar um dragão e **abre a linha de dragão** a partir dele.
    O item é o gatilho; a forma nova continua sendo aquela criatura, transformada
    pelo item, com estágios seguintes próprios.
  - **Condição emocional:** o estado da relação com o Tamer também evolui —
    muito feliz e vinculado ao Tamer pode abrir a forma luminosa/companheira da
    linha; muito triste, negligenciado ou com vínculo baixo pode abrir a forma
    sombria/feral da mesma criatura. Felicidade, tristeza e vínculo alto/baixo
    entram como condições de evolução, ao lado de atributos e cuidado.
  - Essas ramificações são descobertas (boatos, silhuetas parciais, diário de
    linhagem), não uma lista entregue de bandeja: o jogador experimenta itens e
    jeitos de cuidar e descobre caminhos novos da mesma linha.

## Fase 3 — Risco e recompensa

**Pronta quando:** o jogador hesita antes de descer mais um andar ou entrar numa sala perigosa.

Princípio da exploração: **risco × recompensa**. A masmorra deve inspirar o jogador a tomar riscos calculados — entrar na sala perigosa, descer mais um andar, gastar um recurso agora para ganhar algo melhor depois — sabendo que recuar também é uma decisão válida. Recompensa boa atrás de perigo de verdade; nada de risco sem recompensa à altura, nem tesouro bom de graça.

- Fome e cansaço como relógio da expedição, mochila limitada, descer mais fundo ou recuar.
- Fogueiras: cozinhar (buffs, atrai emboscadas), dormir (cura, custa tempo), conversar/cuidar (baixa o estresse, constrói disciplina).
- Saque: ingredientes, pergaminhos de técnica, materiais de construção, comida perecível e conservação.
- Necessidades ligadas: frio, veneno, fome severa, peso.
- Armadilhas, chaves e portas, mini-chefes, temas por andar.
- Risco, custo de recursos e recompensa precisam ser definidos por dungeon; não transformar toda expedição em uma sequência obrigatória de punições.

## Fase 4 — Combate tático avançado

**Pronta quando:** há mais de uma boa estratégia por luta e chefes exigem compreender e responder às suas mecânicas.

Esta fase expande o combate por turnos existente; não deve ser antecipada como requisito para a primeira dungeon finita.

- Buffs e debuffs com duração, regras de acumulação, prioridade, remoção e persistência bem definidas.
- Efeitos de estado: veneno, queimadura, congelamento, paralisia e outros, cada um com gatilhos, duração, contrajogo e imunidades/resistências.
- Habilidades especiais e efeitos visuais/feedback legível.
- Tipos, papéis claros (tanque, controle, canhão de vidro, suporte), silhuetas distintas.
- Resistências, fraquezas e interações elementais.
- Recurso de atenção para dar ordens; chamados no tempo certo diante dos sinais (telegraphs) do inimigo.
- Aprender habilidades observando ou sobrevivendo a elas; espaços de habilidade anatômicos.
- Reações elementais do terreno e chefes com padrões/mecânicas próprios.
- Temperamento a partir de disciplina × vínculo (veterano, guardião, mercenário, caótico); desobediência sempre mostra o motivo.

## Fase 5 — Tamer e casinha

**Pronta quando:** o jogador se vê no jogo e tem para onde voltar.

- **O Tamer como personagem visível.** O cuidador/dono do monstro não é só uma
  mão invisível apertando botões: ele aparece no jogo — no lar, ao lado do
  parceiro e explorando a masmorra com ele — com visual próprio na direção de
  arte registrada acima. É o avatar do jogador no mundo, e a relação dele com o
  monstro (cuidar, treinar, chamar, elogiar) se vê em cena, não só em menus.
- **Casinha/base do Tamer.** O lar vira um lugar de verdade, não só um fundo:
  a casinha do Tamer e do monstro, que pode crescer e ser decorada (móveis,
  itens de conforto, troféus das expedições), com efeito no cuidado — um lar
  melhor deixa o monstro mais feliz/descansado. É a "base" do loop central e o
  ponto de partida das expedições.
- **Centro de treinamento.** Um lugar dedicado a treinar, além do minigame de
  treino no lar: aparelhos e estações de treino que o Tamer compra e melhora,
  e **equipamentos melhores compráveis que fazem o treino render mais rápido**
  (mais atributo por sessão, sessões mais curtas ou treino mais seguro, com
  custo de moedas e manutenção). Progressão de equipamento do centro é um
  sumidouro de economia de longo prazo — sem pay-to-win: equipamento bom se
  conquista jogando; dinheiro real, se um dia entrar, fica no cosmético.
- Equipamentos e acessórios que mudam o visual — do monstro **e do Tamer**.

## Fase 6 — Cidade e história

**Pronta quando:** alguém termina o capítulo 1 e quer continuar.

- Cidade: chefes e resgates trazem moradores (restaurante, academia, banco,
  arena, ferreiro, cartógrafo, clínica, loja).
- Recrutas desbloqueiam áreas; habilidades de campo abrem rotas.
- Capítulos de história com NPCs, masmorras desenhadas à mão e escolhas.
- Sumidouros de economia: comida, equipamento (do monstro, do Tamer e do
  centro de treinamento), contratos de expedição, manutenção da cidade e da
  casinha.
- Atrito entre moradores.

## Fase 7 — Pós-jornada e endgame

**Pronta quando:** concluir a jornada principal de uma criatura abre uma escolha clara entre iniciar outra jornada ou continuar com ela em desafios de endgame.

- Após concluir os objetivos principais definidos para a criatura/jornada, apresentar duas rotas: iniciar a jornada de uma nova criatura ou continuar com a criatura atual no endgame.
- A escolha não deve apagar a criatura concluída nem seu histórico. Definir arquivo/coleção e retomada segura antes de implementar.
- **Torre infinita como modo separado de endgame**, não como substituta das dungeons finitas da aventura principal.
- Andares progressivamente mais difíceis, encontros e chefes com combinações/mecânicas avançadas, modificadores e desafios de sobrevivência.
- Recompensas de endgame devem ser superiores ou exclusivas em valor/progressão, mas balanceadas para não tornar o conteúdo principal irrelevante nem permitir exploração abusiva.
- Recompensas, recordes, desbloqueios e progresso da torre persistem e não podem ser duplicados por reload ou múltiplas abas.
- A torre deve reutilizar sistemas de dungeon e combate sem forçar dungeons finitas a se comportarem como conteúdo infinito.

## Fase 8 — Gerações e coleção

**Pronta quando:** recomeçar de um ovo dá vontade, não raiva.

- Fases da vida: jovem, adulto, ancião.
- Morte e renascimento em ovo; traços latentes e hábitos herdados.
- Ovo aprendiz orientado pelo ancião.
- Cicatrizes com um lado ruim e um lado bom.
- Um parceiro ativo (no máximo dois), ajudantes no santuário, arquivo.
- Mais linhas, monstros recrutáveis, álbum/enciclopédia.

## Depois

- Dia/noite e tipos circadianos, encontros só noturnos, estações.
- O tempo nunca passa em menus ou diálogos.
- Comportamento em vez de barrinhas, microrreações, som conforme o humor.
- Automação de cuidado para adultos.
- Online: contas, save na nuvem, anti-trapaça, visitar lares, cooperativo,
  PvP, ranking, eventos, missões diárias.
- Loja só cosmética (sem pay-to-win): **cosméticos do Tamer e do monstro** —
  roupas, acessórios e visuais alternativos para os dois, além de decoração da
  casinha. Como o Tamer é personagem visível, ele é uma segunda vitrine de
  cosméticos, não só o bichinho.
- Domínio próprio, empacotamento para lojas de aplicativo.

## Contínuo

- Balanceamento, testes com pessoas de verdade, exportação/versionamento do save.
- Arquétipos de monstro orientados a dados; script simulando milhares de vidas
  para nenhuma evolução ser inalcançável.
- Somente nomes e arte originais.

## Primeiro marco (fatia vertical, atravessando as Fases 1–6)

1 base, 3 moradores, 1 bioma com 3 andares, 1 linha (1 bebê, 2 jovens,
4 adultos, 1 mutação de falha). Nenhum conteúdo extra antes de isso ser divertido.

## Registro v39 — Fase 1B no teste (aguardando auditoria)

- Câmera aproximada 9×7, névoa de guerra com linha de visão e descoberta
  persistente, oclusão 2.5D demonstrativa.
- Cripta do Lume: masmorra finita de 3 andares, salas especiais, regiões
  segura/normal/perigosa, Guardião e recompensa de conclusão uma única vez.
- Andares conectados com ida e volta (escada de retorno pela sala inicial;
  descer de novo pelo portal), estado de cada andar persistido.
- Fase 1C (puzzles) e torre infinita (endgame) seguem futuras, conforme as
  fases 1A–1E acima, que permanecem como decisões aprovadas.
