# UMBRA PALS V46.1 — Correção da validação arte × colisão

## Genealogia e isolamento

- Repositório: `lrfsantos/tamadatchitst`
- Branch de origem: `implementacao-v46-cripta-fechamento`
- HEAD de origem confirmado antes de qualquer alteração:
  `b1460e8c3d22a816b54869c7aab3500ab77af47b` (exato, sem divergência)
- Branch criada: `correcao-v46-1-validacao-arte-colisao`, a partir desse commit
- Main do repositório de testes conferida intacta: v43
  `071704fb980e7721acd2c764cecbb106cb229d88`
- Main do repositório principal `lrfsantos/tamadatchi` conferida intacta:
  `619bb1cc21b587359029e599f3a53422aabb8218`
- Sem merge, sem publicação, sem deploy. Branch V46 original não alterada.
- SHA final: é o head desta branch após o push desta entrega (informado
  na mensagem de entrega; um arquivo não pode conter o hash do commit
  que o contém).

## 1. Diagnóstico do problema

Na V46, `visualSolidTiles()` (`js/expedition.js`) constrói o conjunto de
tiles "visualmente sólidos" copiando `structures[].collision`. O teste
`tests/cripta-v46.mjs` verificava que cada tile de colisão estava nesse
conjunto — ou seja, comparava a colisão com uma cópia derivada dela
mesma. Se `drawDungeon()` (`js/dungeon.js`) pintasse um pilar uma linha
ou coluna fora do tile de colisão, nenhum teste falharia.

Mapa do que determina cada lado:

- **Colisão**: `structures[].collision` (lista de tiles), consumida por
  `structureBlocks()`/`isWalkable()`. Arco do salão: pilares em
  (9,8) e (11,8), passagem em (10,8) com altura 2. Colunas: 8 tiles
  simétricos (4/7/13/16 × 2/5), um tile cada.
- **Desenho**: `drawArchBack()` pinta base/fuste/capitel dos pilares a
  partir de `arch.x`/`arch.x+2`/`arch.y`; `drawArchFront()` pinta a
  viga (verga) e o fecho a partir de `arch.x`/`arch.y`; colunas são
  pintadas a partir de `st.x`/`st.y`; o altar é moldura (`strokeRect`)
  a partir de `bossHall.altar`. Coordenadas de tela:
  `X(x)=(x-cam.x)*tw`, `Y(y)=26+(y-cam.y)*th`, `wallH=0.95*th`,
  câmera 9×7 (`cameraFor`). Pilares/viga/colunas/altar são desenho
  procedural (`fillRect`/`strokeRect`), sem sprite — transparência de
  sprite não interfere nesses elementos.
- Ou seja: desenho e colisão liam campos vizinhos (`arch.x/y` ×
  `collision`) sem nenhuma verificação de que coincidem na tela.

## 2. Arquivos examinados

`js/dungeon.js`, `js/expedition.js`, `js/art.js`, `tests/cripta-v46.mjs`,
`RELATORIO-V46-FECHAMENTO-CRIPTA.md` (genealogia/valores preservados).

## 3. Arquivos modificados

- **Nenhum arquivo de produção modificado.** Diff contra a cópia local
  da V46 (conferida byte a byte contra a branch nos arquivos-chave):
  apenas arquivos novos.
- Novos: `tests/arte-colisao-v46-1.mjs`, `RELATORIO-V46-1-ARTE-COLISAO.md`,
  `EVIDENCIAS-V46-1-ARTE-COLISAO.md`.
- Nenhum asset removido/substituído, nenhuma dependência nova, nenhuma
  mudança de geometria, economia, persistência ou gameplay.

## 4. Estratégia técnica escolhida

Abordagem A — instrumentação do renderer, sem tocar produção (menor
complexidade com evidência real; a Abordagem B exigiria refatorar o
desenho sem necessidade).

`tests/arte-colisao-v46-1.mjs` executa o `drawDungeon()` real com um
contexto 2D gravador que registra cada `fillRect`/`strokeRect` com
estilo e retângulo de destino já com transformações
(translate/scale/rotate/save/restore) aplicadas. Um stub de `Image`
(sem imagens carregadas) faz texturas caírem nos fallbacks procedurais
do próprio jogo — mesmo caminho de um navegador com sprite carregando;
os elementos arquitetônicos validados são procedurais de qualquer forma.

## 5. Como a validação observa a renderização real

O validador compara a geometria **gravada das operações reais de
desenho** com a geometria esperada ancorada **na colisão e na
passagem** (nunca em `arch.x/arch.y`, que é o que o desenho consome):

- base/fuste/capitel de cada pilar exatamente no tile de colisão, e
  nenhuma base de pilar desenhada fora dos tiles de colisão;
- viga na posição/largura aprovadas, fundo acima da abertura;
- nenhum retângulo opaco da paleta arquitetônica intersectando o
  interior da passagem central; passagem sem colisão e andável;
- plinto/fuste/capitel de cada coluna no tile de colisão, nenhum
  plinto fora dos tiles de colisão;
- altar só com moldura plana, sem preenchimento opaco, atravessável.

Quadros renderizados: jogador ao sul (viga na frente), na passagem
(behind), ao norte (before), panorâmicas oeste/leste das 8 colunas e
quatro escalas (900×726, 450×376, 720×500, 360×640).

## 6. Resultado de cada caso obrigatório

Todos aprovados (saída completa em `EVIDENCIAS-V46-1-ARTE-COLISAO.md`):

- 5.1 Pilares em (9,8)/(11,8) = tiles de colisão, sem deslocamento.
- 5.2 Passagem central (10,8) visualmente livre e sem colisão, em
  todas as escalas/posições testadas.
- 5.3 Viga acima da abertura, sem preencher a passagem, sem colisão.
- 5.4 8 colunas com plinto no tile sólido; sem bloqueio invisível nem
  coluna sobre espaço livre.
- 5.5 Altar como incrustação plana, sem sólido nem colisão nova.

## 7. Resultado dos testes negativos

10 mutações, todas detectadas (detalhe nas evidências):

Dados (só teste): pilar +1 coluna; pilar +1 linha; parede sólida na
passagem; viga na abertura; coluna +1 coluna; colisão do pilar −1
coluna; colisão da coluna −1 coluna.

Código do renderer (cópia temporária de `js/`, produção intacta):
base do pilar deslocada +1 coluna só no desenho; viga baixada para a
abertura só no desenho; plinto da coluna +1 coluna só no desenho.

Critério essencial cumprido nos dois sentidos: deslocar só o desenho
falha; deslocar só a colisão falha.

## 8. Resultado da regressão completa

Comando: `for f in tests/*.mjs; do node "$f"; done`

- Suítes: 16 (15 anteriores + 1 nova), 16 aprovadas, 0 reprovadas.
- Nova suíte: 19 casos (8 quadros positivos/escalas, 1 conferência de
  geometria/137 tiles, 7 mutações de dados, 3 mutações de código).
- Preservados e revalidados pelas suítes existentes: progressão fixa,
  economia 26/21 → 260/210 → 78/63, pedra 10%, idempotência permanente,
  migração, Normal→Rage, salão 17×8 com 137 tiles `boss_room`,
  integração de duas abas, carregamento preguiçoso.
- **Não testado**: Motorola, navegador real, PWA, FPS. Nenhuma
  validação física é afirmada.

## 9. Comparação do escopo antes/depois

Antes: validação arte×colisão apenas entre estruturas de dados.
Depois: mesma geometria/economia/comportamento, com evidência
automatizada da geometria efetivamente desenhada. Nenhum ajuste de
produção foi necessário — o desenho da V46 já estava alinhado; o que
faltava era a prova.

## 10. Limitações conhecidas

- A instrumentação observa retângulos procedurais; texturas de sprite
  (paredes/chão) não são validadas pixel a pixel — fora do escopo
  desta correção (pilares/viga/colunas/altar são procedurais).
- A viga não tem offset independente no renderer (deriva de
  `arch.y`); por isso a mutação "viga na abertura" é coberta por
  mutação de dados do arco e, isoladamente, por mutação de código.
- Identificação dos elementos usa a paleta arquitetônica atual
  (`#17142c`/`#241d45`/`#8f7fe8`); trocar a paleta sem atualizar o
  teste faz a suíte falhar (comportamento desejado: força revisão).

## 11/12. SHA e genealogia

Base `b1460e8c3d22a816b54869c7aab3500ab77af47b`
(`implementacao-v46-cripta-fechamento`) → esta branch
`correcao-v46-1-validacao-arte-colisao` (head informado na entrega).
Sem merge/publicação/deploy; main de teste v43 e principal intactos.

**Classificação: pronta para auditoria técnica; não publicar.**
