# RELATÓRIO PARA AUDITORIA — Umbra Pals (Fase 0 + arte)

Data: 27/12/2026. Repositório principal: `lrfsantos/tamadatchi`, branch
`fix/fase-0` (sem merge na `main`). Teste no celular:
https://lrfsantos.github.io/tamadatchitst/ (repo `lrfsantos/tamadatchitst`,
save separado `umbra-pals-test-save-v1`). Jogo publicado (main, sem estas
mudanças): https://lrfsantos.github.io/tamadatchi/

## O que mudou

### Fase 0 — estabilização (itens confirmados no código antes de corrigir)
1. **Treino repetido**: sessão por abertura do modal; só o primeiro "Parar!"
   aplica ganho/custo/XP; fechamento agendado confere o id da sessão e não
   fecha treino novo.
2. **Baús infinitos**: estado do andar (mapa, baús abertos, inimigos vencidos,
   posição) salvo em `S.dungeonRun` até cruzar o portal, inclusive ao
   recarregar a página.
3. **Portal repetindo bônus**: `claimPortal` dá o bônus uma vez só; com
   energia < 10 ou HP ≤ 5 o portal fica inerte e não pula andares.
4. **Descansar grátis/ilimitado** virou sono real de 10 minutos
   (`SLEEP_DURATION_MS` em `js/data.js`), recuperação gradual/proporcional,
   bloqueia treino, brincadeira e masmorra; acordar antes mantém o
   proporcional; sono completo acorda sozinho, inclusive com o jogo fechado.
5. **Tempo com o jogo fechado**: `lastSeenAt` no save, `applyElapsed` com teto
   de 12h, sem matar, relógio atrasado = zero; mesma função com o jogo aberto.
6. **Frase do Modo História**: não confirmado (já estava completa); nada alterado.

Regras puras movidas para `js/rules.js` (sem DOM); testes em `tests/fase0.mjs`.
Saves `umbra-pals-save-v1` compatíveis (campos novos com padrão na leitura).

### Revisão da Fase 0 (auditoria do dono)
- `OFFLINE_RATE = 0`: necessidades congelam com o jogo fechado (3h fora
  zerava fome/felicidade/limpeza); o sono ainda completa fechado.
- Derrota e fuga voltam ao início do andar, nunca no tile do inimigo.
- Batalha em andamento salva em `S.battleRun` e retomada ao recarregar
  (mesmo inimigo e HPs; golpe fatal antes do reload resolve na retomada).
- Botão **"Usar"** no inventário: elixir utilizável, poção fora de batalha,
  comida; item sem efeito não é consumido.
- `ROADMAP.md` criado (fases reorganizadas pelo dono: Agora; 1 Mundo vivo;
  2 Cuidado e evolução; 3 Risco e recompensa; 4 Combate; 5 Tamer e casinha;
  6 Cidade e história; 7 Gerações e coleção; Depois; Contínuo; fatia
  vertical). Direção de arte registrada: Digimon Tamers + Kingdom Hearts /
  Tetsuya Nomura, monstros originais, progressão evolutiva com sentido
  (mesma criatura crescendo; ex. cachorro → lobo → cerberus), evoluções
  especiais por item/condição emocional, Tamer visível com cosméticos,
  casinha/base, centro de treinamento.

### UI da masmorra no celular
- Masmorra e batalha cabem em 100dvh sem rolagem: HUD compacto único
  (andar · HP · energia · moedas · vitórias), log de dano/ouro sempre visível.
- Removidos cabeçalho e "Voltar ao lar" duplicado; durante o andar nenhum
  botão de teleporte (descer é pelo portal no mapa); um único botão contextual
  fora do andar.

### Arte integrada (outra IA, 27/12 à noite)
- Arena Masmorra da Penumbra como fundo exclusivo da batalha; sprites
  overworld nos tiles (parceiro, inimigos, baú como mímico); inimigos
  idle/ação na batalha; lar e tela inicial com sprite da linhagem;
  `bgScale` dinâmico por estágio. Fundo branco removido por flood-fill,
  recorte por bounding box, sem sombra assada, pixel nítido; embutido como
  WebP data URI em `js/sprites.js` (~321 KB), fallback procedural.
- **Correção nome/sprite (27/12, após print do dono)**: o inimigo chamado
  "Olhudo" aparecia como lanterna na batalha e como olho no mapa. Alinhado:
  nome **Vigília de Lume**, sprite overworld `ow_vigilia` e batalha
  `bt_vigilia_idle/action` — mesmo ser nos dois lugares. Id interno `olhudo`
  mantido para compatibilidade de save. CACHE `umbra-pals-v8`.

## Testes executados
- `node tests/fase0.mjs` — verde (itens 1–5 + revisão A1–A4).
- `node tests/smoke.mjs` — verde (200 masmorras conectadas).
- `node --check` nos JS alterados; servidor local 200; IDs HTML×JS conferidos.
- Teste real do dono no Motorola (27/12): jogo abre, masmorra cabe na tela,
  batalha e lar com arte nova funcionando (prints). Foi desse teste que saiu
  a correção nome/sprite acima.

Não testado: clique a clique completo (treino/sono/portal/retomada) em
aparelho real; PWA/offline com cache novo; sono de 10 min ponta a ponta em
tempo real (testado com relógio simulado); desempenho/bateria em aparelho fraco.

## O que falta corrigir / implementar (pendências reais)
1. **Merge da Fase 0 na `main`** — aguarda aprovação do dono/auditoria.
   Pré-condição da Fase 1A.
2. **Pacote de arte anterior não recebido**: Pedra de Alma (48×48, 4 estados),
   linhagens imp/fox/doll/eye nos estágios 36→56→84 px e evoluções por item
   (MetalFox, Cerberus, Hellfire Imp, Nobody Jester) citados pela outra IA
   não chegaram; evoluções usam o sprite base escalado. Também faltam poses
   eat/sleep/train e o sprite do Tamer.
3. **Linhas atuais × regra de progressão**: Brumim (imp) → Vesperro (cão)
   quebra a regra "mesma criatura"; revisar linhas antes da Fase 2.
4. **Fase 1A — Mundo vivo** (especificação pronta, aguardando pré-condições):
   inimigos em tempo real perseguindo/fugindo/vagando, contato iniciado pelo
   inimigo, parceiro seguindo o Tamer com atraso, pausas corretas
   (batalha/menus/aba/sono), testes determinísticos próprios.
5. **Perspectiva com fog of war / câmera próxima** (pedido do dono; Etrian
   Odyssey V como referência, mantendo elemento Pokémon) — Fase 1, depois da 1A.
6. **Andares com ida e volta** (portal/porta dentro da masmorra, backtracking,
   puzzle que exige item de mais à frente) — Fase 1B.
7. **Salas especiais** (tesouro, armadilha com tesouro bom, puzzle,
   restauração) e curar dentro da masmorra com limite — Fase 3.
8. Demais fases do `ROADMAP.md` (cuidado/evolução, combate, Tamer/casinha,
   cidade/história, gerações/coleção, online, loja cosmética).

## Decisões tomadas sem aprovação explícita
- Sono 10 min e teto offline 12h mantidos; depois `OFFLINE_RATE=0` por
  recomendação da auditoria (necessidades congelam fechado).
- Retomar andar aberto não exige gate de HP/energia; alimentar/banho/limpar
  permitidos dormindo; item sem efeito não consome; comer pelo inventário sem
  chance de cocô; log da batalha recomeça na retomada.
- Botão contextual escondido durante o andar (não só desabilitado); dica de
  controles escondida no painel para ganhar altura.
- Arte embutida como data URI (binários não sobem pelo caminho de publicação);
  mapeamento de inimigos existentes aos sprites novos, incluindo renomear
  Olhudo → Vigília de Lume mantendo o id interno.

## Riscos
- Fechar durante o turno do inimigo (~0,65s) retoma podendo agir de novo,
  sem travar.
- Relógio adiantado rende no máximo o teto de 12h/sono completo; sem servidor
  não há como impedir — impacto só no próprio save.
- `js/sprites.js` ~321 KB em data URI: primeiro carregamento mais pesado;
  observar em rede fraca. Save cresce poucos KB com andar/batalha salvos.
- Arte nova sem poses de cuidado: animações de comer/brincar/treinar/banho
  sobre sprite estático podem parecer pobres até chegarem as poses.
