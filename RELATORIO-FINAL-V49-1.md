# RELATÓRIO FINAL V49.1 — Missão de fechamento (2026-12-31)

Executor: Muse. Branch `correcao-v49-1-tamers-exploracao-templo`,
commit inicial `77c9a4a8470bbf107d2e9fedf021c869d336458d`.
Sem merge, sem publicação/deploy. Principal `lrfsantos/tamadatchi`
intocado (`619bb1c`); main do teste inalterada (`0d683d8`).

## Correção obrigatória: colisão diagonal do joystick
Causa confirmada: ao bloquear um ortogonal, o código escolhia o eixo
dominante sem verificar se ele estava livre — parava mesmo com eixo
lateral livre. Correção: `resolveDiagonalStep()` em `js/joystick.js`;
diagonal só com os dois ortogonais e o destino livres (sem cortar
canto); bloqueada por um eixo, desliza pelo livre; destino bloqueado
com ortogonais livres, desliza pelo dominante; ambos bloqueados,
para sem chamar `move()` (sem movimento pendente/residual).
Testes nas 4 diagonais: livre, horizontal livre, vertical livre,
ambos bloqueados, destino bloqueado, cardinal intacto.

## Regressão encontrada e corrigida na auditoria
Listeners de Companheiros e do toggle do minimapa estavam dentro do
loop de gênero e registravam 2× (minimapa abria e fechava no mesmo
toque; troca disparava 2 transações). Movidos para fora do loop;
linha duplicada da fonte única removida. Teste estático garante
registro único.

## Auditoria integrada (preservado, sem alteração)
- Baús: 4 categorias × 6 orientações × 2 estados (48 sprites);
  loot idêntico em todas (`chestReward` nem recebe categoria:
  18–40 moedas ×(1+0,12×andar), amuleto ×1,25, 45% poção/fruta
  50/50, +5 XP); proposta de loot diferenciado descartada;
  raridade de itens é expansão futura conceitual, sem valores.
  Save antigo = comum/frente sem reset; `claimChest()`+`transact()`
  sem duplicidade; lendários atrás do trono selados até
  `FINAL_DEFEATED`; secreto suportado, nenhum no mapa.
  Limitação: costas aberto lê quase fechado.
- Joystick: base plataforma de runas, núcleo medalhão roxo,
  máscara circular, setas fora no mobile, teclado preservado,
  deadzone 15%, corrida ≥70% com histerese (sai ≤60%),
  caminhada 5,714 tiles/s, corrida 8,571 (1,5×), sem aceleração
  por duração. Medido 20 s simulados: caminhada 5,700,
  corrida 8,550, diagonal 8,556 tiles/s constantes.
- V49.1 itens 1–14: cache por gênero, one-shot por token,
  orientação sem espelhar Rage (chifre preservado), escala do
  Tamer 55/60/50%, Companheiros público bloqueado em batalha,
  piso do salão material único, minimapa sem revelar
  desconhecido, 3º andar com Draughen em pé em frente ao trono,
  baús laterais raros, lendários selados, recompensas do Vigia
  inalteradas (260/210, 78/63, pedra 10% pós-Rage).

## Testes
Suíte completa Node: **23/23 verde** (nenhum teste enfraquecido;
`tests/joystick.mjs` expandido). Arquivos alterados nesta missão:
`js/joystick.js`, `js/app.js`, `tests/joystick.mjs`,
`RELATORIO-FINAL-V49-1.md`.

## Pendências (Motorola)
Nada desta branch foi testado em aparelho real nem navegador:
joystick (posição/tamanho/polegar, deadzone, transição
caminhada/corrida, retrato/paisagem), diagonal deslizando em
parede, minimapa, Companheiros, piso do salão, baús e trono.
Validação física é a próxima rodada do diretor após autorizar
publicar no teste.

## Correção pós-auditoria: custo do passo pelo deslocamento efetivo
Causa confirmada: `StepAccumulator` cobrava √2 pela entrada
diagonal antes de `resolveDiagonalStep()` transformar a tentativa
em deslizamento cardinal — deslizar pela parede andava ~29% mais
devagar. Correção: o acumulador recebe um resolvedor e cobra
`Math.hypot` do passo efetivo, reavaliado a cada passo (diagonal
livre √2, cardinal/deslizamento 1, ambos bloqueados nenhum passo
e nenhum deslocamento pendente acumulado). `joyLoop()` passa o
resolvedor com `isWalkable` na posição atual. Velocidades
inalteradas: caminhada 5,714, corrida 8,571 tiles/s.
Testes novos em `tests/joystick.mjs`: deslizamento nas 4 diagonais
caminhada/corrida por 20 s simulados na velocidade cardinal cheia,
ambos bloqueados sem passo nem rajada ao liberar, mudança de
direção durante o deslizamento, soltura sem resíduo. Suíte
completa: **23/23 verde**. Arquivos: `js/joystick.js`,
`js/app.js`, `tests/joystick.mjs`, este relatório.
