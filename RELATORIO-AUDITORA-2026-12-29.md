# Umbra Pals — relatório para a auditora (2026-12-29)

Repositório de teste: `lrfsantos/tamadatchitst`, branch `main`.
Repositório principal `lrfsantos/tamadatchi`: protegido, intocado
(última referência conhecida `d7ec2637b79078301155665dc8b574383952312f`).
Nada aqui é aprovação de fase nem autorização de promoção.

## Estado atual

- **v31 publicada no teste** (esta rodada): artes do Drive integradas.
- v30: arquitetura E2 com Web Locks (intenções dentro do lock, tombstone
  de reset com geração, tick só com mudança material, modo degradado
  somente-leitura sem Web Locks).
- v28/v29: hall da masmorra sem andar ativo, botão de entrar perto do
  dedão, transição curta de entrada.
- v26/v27: Fase 1A encontros aleatórios invisíveis (pressão, proteção
  de 4 passos, pendente persistido e confirmado antes da batalha).
- Sistemas congelados intactos: `OFFLINE_RATE=0`, sono real de
  10 minutos, teto offline de 12h, portal uma vez, um resultado de
  treino por sessão, batalha por turnos, layout/arte mobile aprovados,
  ferramentas de teste só no teste.

## Artes integradas na v31 (Drive, refeitas conferidas em 2026-12-29)

Fonte: pasta do Drive indicada pelo dono. Conferência: as refeitas de
ângulos chegaram como JPG (algumas nomeadas `.png` mas JPEG por dentro),
folhas limpas de 6 vistas sem rótulo; baú, lanterna e capuz em fundo
preto, demais em fundo branco. Processamento reproduzível em
`tools/process-drive-art.py`: remoção de fundo por flood-fill das
bordas, separação das 6 vistas por projeção, WebP embutido em
`js/sprites-drive.js` (binários não sobem pelo push; +~1,1 MB de
data URI, cacheado pelo service worker) e cópias em `art-processed/`.

Total: **64 sprites** — ângulos 2.5D dos 8 personagens (frente, 3/4
frente, perfil direito, perfil esquerdo, 3/4 costas, costas) e poses
feliz/dor/ataque/especial de baú, boneca de pano, demônio sombra e
lanterna.

Onde entra no jogo (só apresentação; nenhuma regra, save ou economia
mudou):

- **Masmorra:** o monstro usa a vista conforme a direção do último
  passo (frente/costas/perfis). Baú fechado usa o ângulo de frente do
  baú; aberto, a pose de dor.
- **Lar e tela inicial:** vista 3/4 de frente; humor feliz usa a pose
  feliz e humor triste a pose de dor, quando existem.
- **Batalha:** quem ataca mostra pose de ataque (especial na
  habilidade), quem apanha mostra pose de dor; parado, 3/4 de frente.
  Vale para o monstro do jogador e para o inimigo.
- **Galeria de teste:** Menu → Ferramentas de teste mostra os 64
  sprites nomeados, para conferência visual no aparelho.

Mapeamento provisório personagem → jogo (nomes e designs do jogo não
foram alterados; decisão de design pendente):

| Arte | kind / inimigo atual |
|---|---|
| capuz com chifres | kind `imp` (Brumim) / Gargulino |
| cachorro de fogo | kind `fox` (Cinzarel) / Raposombra |
| boneca de pano | kind `doll` (Vazino) / Costurinha |
| olho flutuante | kind `eye` / Vigília de Lume (olhudo) |
| demônio sombra | kind `blob` / Sombriza |
| baú | baús da masmorra |
| boneca capuz | sem entidade própria ainda (só galeria) |
| lanterna flutuante | sem entidade própria ainda (só galeria) |

Pose faltante cai automaticamente para o ângulo de frente do mesmo
personagem — nunca para outro personagem.

## Faltando / imperfeições conhecidas (aceitas por ora pelo dono)

O dono encerrou a rodada de arte por limite de geração de imagem e
mandou trabalhar com o que existe; correções ficam para depois.

Faltando:

- **16 poses**: feliz/dor/ataque/especial de capuz com chifres,
  cachorro de fogo, boneca capuz e olho flutuante.
- Entidade/design para boneca capuz e lanterna (NPC? parceiro?
  inimigo novo? — decisão do dono/auditoria, não inventar).
- Tela de transição ao encontrar inimigo aleatório (anotado na
  seção 24 do `RELATORIO.md`).
- Animações de luta dos personagens principais além das poses
  estáticas (idem).

Imperfeições registradas na análise imagem a imagem
(`ANALISE_SIMETRIA.md` na pasta de trabalho das artes):

- Cachorro: remendos aparecem dos dois lados do corpo (referência é
  um lado só); brincos nas duas orelhas estão corretos.
- Olho: zíper de um flanco só ainda não perfeito nos perfis/costas
  nas refeitas.
- Boneca capuz: remendos do moletom mudam de manga entre vistas.
- Capuz: cauda de fumaça muda de lado entre vistas.
- Boneca de pano: coração espia no perfil em que devia estar escondido.
- Baú especial cortado na borda direita; feliz/dor parecidos.
- Demônio especial em escala menor e cauda trocada de lado.
- Lanterna feliz/dor quase idênticas (diferenciar pela chama);
  especiais com glow semitransparente, pixel menos duro.
- Folhas de ângulos em JPG: recorte pequeno (~180px por vista) e
  franja possível do fundo; próximas entregas pedir PNG individual
  transparente, sem rótulo, como documento.

## Testes desta rodada

Suíte completa verde (Node, simulação — não substitui aparelho real):
smoke, fase0, integration-battle A–E, test-baseline A–I,
integration-tabs E1–E8, fase1a, fase1a-persistencia, fase1a-e2 1–10.
Stubs de arte dos harnesses ganharam os novos exports. Servidor local
respondeu 200 servindo `index.html` e `js/sprites-drive.js` da v31.

Não testado nesta rodada: Motorola real, duas abas reais, Safari/iOS.
Roteiro para o dono: fechar abas antigas, abrir
https://lrfsantos.github.io/tamadatchitst/ uma vez, conferir lar,
masmorra andando nas 4 direções, uma batalha (ataque, habilidade e
apanhar) e a galeria em Menu → Ferramentas de teste.

## Decisões pendentes para continuar o projeto

1. **Conflito de design (bloqueia a próxima fase):** a especificação
   de câmera local/névoa/minimapa pede inimigos físicos visíveis com
   batalha por contato — o contrário da Fase 1A publicada
   (encontros invisíveis por pressão, sistema único). Substituir,
   coexistir ou híbrido? Recomendação técnica anterior, não aprovada:
   substituir. A especificação também chegou truncada na seção 9.6;
   falta o restante.
2. **Auditoria da Fase 1A/E2:** v30 aguarda auditoria independente e
   teste em duas abas reais/Motorola antes de qualquer aprovação.
   Fase 0: dono aprovou, aprovação formal depende da auditora.
3. **Promoção ao principal:** só após aprovação formal e autorização
   explícita; na promoção, corrigir a limpeza de cache do service
   worker do principal para respeitar o teste (decisão já aceita).
4. **Arte:** completar as 16 poses e decidir boneca capuz/lanterna
   quando o limite de geração voltar; corrigir imperfeições acima.
5. **Transição de encontro e animações de luta:** escopo e formato
   a definir com dono/artista.

## Arquivos desta rodada

`js/sprites-drive.js` (novo), `js/art.js`, `js/app.js`, `js/dungeon.js`,
`index.html`, `style.css`, `sw.js`, `js/rules.js` (só versão),
`tools/process-drive-art.py` (novo), `art-processed/` (64 WebP +
manifesto), testes com stub de arte atualizado, `RELATORIO.md`
(seção 25) e este arquivo.
