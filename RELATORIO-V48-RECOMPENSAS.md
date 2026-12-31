# UMBRA PALS V48 — Tabela definitiva do Vigia e nome Templo Esquecido

Base: v46.1 `correcao-v46-1-validacao-arte-colisao` `3188a75` (código local
confirmado). Implementação LOCAL em `~/workspace/umbra-v48-recompensas`.
**Sem push** (aguarda autorização operacional separada), sem merge/publicação;
main de teste v43 e principal intactos (não tocados nesta tarefa).

## Alterações
- `js/boss.js`: `BOSS_REWARD_CONFIG.provisional` (publishBlocked) virou
  `BOSS_REWARD_CONFIG.items`, tabela definitiva aprovada: 1 `pocao`
  garantida + rolagens independentes `pocao` extra 50% (1–2 uniforme),
  `fruta` 30%, `elixir` 15%; pedra 10% inalterada. Idêntica na 1ª
  (260 XP/210 ouro) e nas repetições (78/63); só XP/ouro mudam.
- `js/app.js`: captura 3 rolagens de itens (antes 2) em `captured.bossRolls`
  para retry idêntico; UI usa `DUNGEON_CONFIG.name` (gramática ajustada:
  "ao Templo Esquecido", "concluiu o Templo Esquecido").
- `js/expedition.js`: `DUNGEON_CONFIG.name = "Templo Esquecido"` (antes
  `null` + rótulo provisório "Nova masmorra inicial", removido). Id interno
  `masmorra_inicial` e chaves de save inalterados.
- Bump de versão `?v=46` → `?v=48` e cache `umbra-pals-test-v48`
  (index.html, sw.js, imports em js/*.js).
- Testes: novo `tests/recompensas-v48.mjs`; `tests/cripta-v46.mjs` e
  `tests/test-baseline.mjs` atualizados para nome/EV/versão definitivos
  (EV itens 57 → 62,25 moedas equiv. com o elixir).

## Sorteios e idempotência (preservados)
Cada recompensa adicional tem rolagem própria capturada antes da escrita;
sucesso sse `roll < chance` (roll == chance falha, incl. pedra 0,10).
Quantidade extra de poções: metades do intervalo de sucesso ⇒ uniforme 1|2.
Resolução só em `FINAL_DEFEATED` (Rage), uma vez por `encounterId`, com
`resolvedEncounterIds`/`resolvedEncounters` permanentes na mesma transação
(Web Locks, retry com as mesmas rolagens, duas abas sem duplicar) — nada
desse mecanismo foi alterado. Itens somam em `S.inv[id]` existente; nenhum
item novo, nenhum consumível/temporizador 2× (escopo excluído respeitado).

## Testes executados
`for f in tests/*.mjs; do node "$f"; done` → **17/17 suítes verdes**
(antes 16/16; nova suíte cobre tabela exata, fronteiras 0,5/0,3/0,15/0,10,
tudo-simultâneo, retry, Normal/transformação sem recompensa, nome e
ausência de 2×). Não testado: Motorola/navegador real/PWA.

## Antes × depois
Antes: tabela provisória bloqueada (sem elixir), nome pendente/provisório.
Depois: tabela definitiva com elixir 15%, nome oficial Templo Esquecido,
EV de itens 62,25 moedas equiv. + 0,1 pedra por vitória definitiva.
