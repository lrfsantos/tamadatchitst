# The Sanctuary Watcher — Relatório Técnico Final (2026-12-30)

## Conclusão: PACOTE DE ASSETS APROVADO — 157/157, sem ressalvas pendentes

Pacote validado para uma futura integração, que **não** foi feita nesta missão.
Nenhum código do jogo foi alterado, nenhuma versão foi publicada e o repositório
principal não foi tocado. O commit autorizado pelo proprietário contém apenas
este relatório, a validação individual, as folhas de contato e o visualizador
isolado, na branch de artes do repositório de teste.

## A. Inventário e estado conferido

- Repositório de teste: `lrfsantos/tamadatchitst`, branch `auditoria-artes-cripta-lume`,
  head conferido antes do trabalho: `4ef35d7828b42dd85936dd3c623e43ba5fc7f86f`.
- `main` do teste conferida: `e8b877aede38de6ac268a2b1ee77123dcbfe4dfe` (v40).
- Principal `lrfsantos/tamadatchi` conferido: `619bb1cc21b587359029e599f3a53422aabb8218` (v38).
- Registros: **157** = 156 de produção + 1 referência (ilustração Rage aprovada).
  Normal: 50 animação + 6 turnaround + 4 poses. Rage: 76 animação + 6 turnaround
  + 4 poses. Transformação: 10. Total dos PNGs: 3.035.955 bytes.
- Nenhum arquivo ausente, adicional ou duplicado: 157 SHA-256 distintos,
  todos conferindo com o `manifest.json` existente.

## B. Conversão Base64 → PNG binário

Os 157 conteúdos foram materializados como PNG binários reais, byte a byte
idênticos ao conteúdo Base64 guardado na branch (SHA-256 conferido por arquivo),
na estrutura `artes-novas/vigia-final/` (normal/rage × animacoes/turnaround/poses,
transformacao/, referencias/). Sem redimensionar, sem filtro, sem perda.
Limite conhecido: o conector do GitHub só publica texto UTF-8, então os PNG
binários **não** sobem pelo conector; na branch eles continuam como
`.png.b64.txt` em `artes-novas/vigia-completo/**`, e o pacote binário vai no zip
entregue ao proprietário. Os originais Base64 foram preservados.

## C. Integridade individual (157/157)

Validação arquivo a arquivo em `validacao-individual.json` / `.csv`:
assinatura PNG, chunks (IHDR, PLTE, tRNS, IDAT, IEND), CRC de todos os chunks,
IEND presente, zero bytes após o IEND e decodificação completa com Pillow.
Resultado: **157/157 íntegros, 0 falhas**. Todos são PNG indexados (tipo de cor 3,
profundidade 8) com transparência via tRNS — formato que navegador e canvas
decodificam normalmente.

## D. Transparência

Transparência verdadeira nos 157: todos têm pixels totalmente transparentes
(15,55% a 65,99% da área) e nenhum tem fundo branco/preto/quadriculado incorporado.
Nenhum halo branco detectado (pixels semitransparentes quase brancos: 0% em todos).
Fechamento das duas ressalvas (inspeção individual posterior): 
`normal/animacoes/defeat_03.png` (94×113, alfa máximo 241, 28,29% totalmente
transparente) e `defeat_05.png` (75×44, alfa máximo 228, 15,55% totalmente
transparente) foram examinados nos PNGs originais e na sequência completa
defeat_01→05, compostos sobre fundo escuro e claro. A progressão é coerente e
intencional: personagem sólido, ajoelhado, desbotado ainda reconhecível
(defeat_03), fumaça azul (defeat_04) e resíduo espectral no chão (defeat_05).
Zero pixels semitransparentes quase brancos nos dois (sem halo), nenhum fundo
incorporado, cor visível azul-espectral. Ambos **APROVADOS** sem tratamento
adicional; a semitransparência é o efeito de dissolução, não defeito.
Todos os recortes são justos (bounding box sem margem): na integração, a âncora
precisa ser normalizada pela base/altura do personagem, não presumir margem.

## E. Auditoria visual

Folhas de contato separadas por forma/categoria em `auditoria-preview/`
(Normal animação/turnaround/poses, Rage animação/turnaround/poses, transformação),
inspecionadas sobre fundo escuro. Identidade preservada nas duas formas: máscara
prateada, chifres (esquerdo quebrado no Rage, a pedido do diretor), núcleo circular
no peito, armadura gótica com dourado, manto espectral sem pernas. Normal só azul;
Rage azul+violeta, armadura rachada, fragmentos flutuantes, sem vermelho dominante.
Turnarounds: 6 ângulos cada, altura uniforme de 256 px, construção coerente
frente/perfis/costas. Poses individuais: 4+4, altura 512 px, corpo inteiro.
Transformação: 10 quadros progressivos, começo Normal e fim Rage reconhecíveis;
o erro de rótulo do quadro 8 na folha original não existe nos recortes.
Observações honestas: `attack_05` Normal é vista de costas (recuperação do golpe);
no Rage, `dash_04` vira chama e `dodge_03` vira vórtice — o personagem some por
um quadro no meio do movimento, o que funciona como efeito, mas deve ser
confirmado jogando. Não é pixel art verdadeira: é ilustração detalhada, uso já
aprovado como está; em tamanho pequeno o detalhe fino some.

Classificação final: **157 APROVADO, 0 com ressalvas, 0 REPROVADO.**

## F. Animações

| Forma | Grupo | Quadros | Largura px | Altura px | Ordem | Resultado |
|---|---|---:|---|---|---|---|
| normal | affection | 4 | 85-110 | 172-180 | 01, 02, 03, 04 | OK |
| normal | attack | 5 | 75-138 | 149-175 | 01, 02, 03, 04, 05 | OK |
| normal | defeat | 5 | 74-98 | 44-170 | 01, 02, 03, 04, 05 | OK |
| normal | happy | 4 | 114-119 | 180-182 | 01, 02, 03, 04 | OK |
| normal | hit | 3 | 108-112 | 164-170 | 01, 02, 03 | OK |
| normal | hurt | 4 | 107-114 | 157-168 | 01, 02, 03, 04 | OK |
| normal | idle | 4 | 98-104 | 184-190 | 01, 02, 03, 04 | OK |
| normal | run | 4 | 121-142 | 149-152 | 01, 02, 03, 04 | OK |
| normal | sleep | 5 | 96-104 | 100-104 | 01, 02, 03, 04, 05 | OK |
| normal | victory | 4 | 99-110 | 176-182 | 01, 02, 03, 04 | OK |
| normal | wake | 4 | 98-110 | 175-180 | 01, 02, 03, 04 | OK |
| normal | walk | 4 | 89-103 | 170-179 | 01, 02, 03, 04 | OK |
| rage | combat_attack_combo | 6 | 191-381 | 224-248 | 01, 02, 03, 04, 05, 06 | OK |
| rage | dash | 6 | 187-322 | 132-256 | 01, 02, 03, 04, 05, 06 | OK |
| rage | dodge | 6 | 166-282 | 218-256 | 01, 02, 03, 04, 05, 06 | OK |
| rage | energy_pulse_front | 5 | 174-178 | 256-256 | 01, 02, 03, 04, 05 | OK |
| rage | energy_pulse_three_quarter | 5 | 165-169 | 256-256 | 01, 02, 03, 04, 05 | OK |
| rage | floating_hover_front | 5 | 154-157 | 256-256 | 01, 02, 03, 04, 05 | OK |
| rage | floating_hover_three_quarter | 5 | 152-156 | 256-256 | 01, 02, 03, 04, 05 | OK |
| rage | hit_reaction | 5 | 168-286 | 227-252 | 01, 02, 03, 04, 05 | OK |
| rage | idle_breathing_front | 5 | 146-147 | 256-256 | 01, 02, 03, 04, 05 | OK |
| rage | idle_breathing_three_quarter | 5 | 148-151 | 256-256 | 01, 02, 03, 04, 05 | OK |
| rage | locomotion | 6 | 164-241 | 256-256 | 01, 02, 03, 04, 05, 06 | OK |
| rage | rage_burst | 6 | 172-296 | 237-256 | 01, 02, 03, 04, 05, 06 | OK |
| rage | recovery | 5 | 166-261 | 192-256 | 01, 02, 03, 04, 05 | OK |
| rage | spectral_glide | 6 | 187-290 | 245-256 | 01, 02, 03, 04, 05, 06 | OK |
| transformacao | transformacao | 10 | 139-212 | 256-256 | 01, 02, 03, 04, 05, 06, 07, 08, 09, 10 | OK |

Ordem sequencial completa em todos os grupos, sem duplicados nem faltantes.
Variações de altura dentro do grupo são de pose (sleep/defeat encolhem; dash/dodge
esticam), não erro de escala — mas exigem âncora pela base ao animar, senão o
personagem "pula" entre quadros. Escalas de origem diferentes: Normal ~150–190 px
de altura, Rage 256 px, poses 512 px; normalizar pela altura exibida.
Rage não tem happy/affection/sleep/wake/victory/defeat: é conjunto de
combate/movimento. Se a forma Rage precisar de estados de cuidado, falta gerar.

## G. Pipeline real do jogo (investigado no código de teste, v40)

- Renderização: canvas 2D (`home-canvas` 640×640, `dungeon-canvas` 720×620,
  `battle-canvas` 560×300, `starter-canvas` 640×560), loop `requestAnimationFrame`.
- Sprites atuais: imagens individuais embutidas como data URI WebP em
  `js/sprites.js` e `js/sprites-drive.js`, mescladas em `js/art.js` num mapa
  chave → URI. Não há spritesheet nem sistema de quadros de animação: cada
  estado usa **uma** pose (`poseKey(char, pose)` / `angleKey(char, view)`,
  com fallback para o ângulo de frente) e o movimento vem de efeitos procedurais
  (respiração, balanço, inclinação, tremida/flash de dano) em `drawSprite`.
- `drawSprite(ctx, key, x, y, h, {flip, float, hurt, breathe, lean, glow})` ancora
  nos pés (x, y = base), escala pela altura `h` mantendo proporção, desenha sombra
  elíptica e usa `imageSmoothingEnabled = false` (pensado para pixel art — para a
  ilustração detalhada do Vigia, suavização ligada tende a ficar melhor; decidir
  testando). Espelhamento existe (`flip`), mas exige conferir assimetrias
  (chifre quebrado do Rage trocaria de lado).
- Personagens: `js/data.js` define linhagens com `id`, `kind`, cores e 3 estágios
  (`stages`), sem campo de forma alternativa. Batalha e lar escolhem sprite por
  `kind`/inimigo (`CHAR_BY_KIND`, `CHAR_BY_ENEMY`, `OW_BY_*`); masmorra usa ângulos.
  Não existe suporte a duas formas do mesmo personagem nem a sequência de
  transformação — isso é trabalho futuro de código, com auditoria.
- Carregamento/cache: módulos ES com `?v=40`; service worker rede-primeiro para
  código, cache só dos assets listados. Sprites embutidos em JS entram no cache
  junto com o código; arquivos PNG soltos exigiriam entrar na lista do SW.

## H. Especificação de integração recomendada (proposta, não executada)

1. Converter os PNGs finais para WebP data URI (como o pipeline atual) num módulo
   próprio, ex. `js/sprites-vigia.js`, chaves `vigia_normal_<grupo>_<nn>` e
   `vigia_rage_<grupo>_<nn>`; manter os PNGs como fonte. Estimativa: o pacote PNG
   tem 3,0 MB; em WebP no tamanho exibido cai muito — medir na integração, porque
   embutir tudo aumenta o JS inicial. Alternativa futura: PNG/WebP soltos no repo
   de teste com entrada no service worker (exige rota de upload binário, que o
   conector atual não faz).
2. Criar um tocador de quadros simples sobre o `drawSprite` (índice por tempo,
   fps por grupo, âncora na base, altura-alvo única por forma) — sistema novo,
   pequeno, mas é mudança de código: plano + auditoria antes.
3. Associação proposta: Normal idle/walk/run → lar e exploração; attack/hit/hurt →
   batalha; happy/affection → carinho/alimentar; sleep/wake → sono; victory/defeat
   → fim de batalha; poses 512 → apresentação/diálogo/evento; turnaround → ângulos
   de masmorra (frente34/perfis/costas). Rage: idle_breathing/floating_hover →
   idle; locomotion/spectral_glide/dash/dodge → movimento; combat_attack_combo/
   rage_burst/energy_pulse → ataque/especial; hit_reaction/recovery → dano;
   poses → apresentação. Transformação: sequência única de 10 quadros ao entrar
   em Rage. Quem decide quando Rage acontece é design/auditoria, não este pacote.
4. Decisões pendentes do diretor/auditoria: linhagem que evolui para o Vigia,
   gatilho e duração do Rage, estados de cuidado no Rage, espelhar ou não,
   suavização ligada/desligada, fps de cada grupo.

## I. Testes executados

- Validação individual dos 157 PNGs (seção C/D) — executada, 0 falhas.
- Conferência de contagens, ordem, duplicados (SHA-256) e dimensões por grupo.
- Inspeção visual das 7 folhas de contato sobre fundo escuro.
- Visualizador isolado (`auditoria-preview/visualizador.html`): 27 grupos,
  136 quadros de animação embutidos como WebP derivados, decodificação de todos
  os quadros conferida por script; reprodução sequencial com fps ajustável para
  o proprietário testar no celular. Não foi testado em aparelho real pelo agente.
- Nenhum teste dentro do jogo: integração não foi feita, então não há o que
  testar no jogo ainda. Não simular o contrário.

## J. Pendências

1. Upload binário dos PNGs para o GitHub depende de rota que o conector não tem;
   por ora, Base64 na branch + zip binário com o proprietário.
2. Sistema de quadros, campo de forma e gatilho de Rage não existem no código.
3. Estados de cuidado do Rage não foram gerados.
4. Teste em aparelho real (Motorola) do visualizador e, depois, da integração.

## K. Conclusão

**PACOTE DE ASSETS APROVADO (157/157, sem ressalvas pendentes)** e pronto para a
decisão de integração: assets íntegros, transparentes, consistentes e
inventariados. As pendências da seção J são trabalho futuro de pipeline/design
(tocador de quadros, forma/gatilho de Rage, estados de cuidado do Rage, teste em
aparelho), não defeitos nem ressalvas dos arquivos. Nenhum asset foi integrado.
