# Umbra Pals v38 local — recuperação visual de batalha entre abas

Sem commit, push ou publicação. Principal não acessado/alterado. Base: v37 local sobre v36 publicada (`d576a2664a7f5f31cc51b004dde32452293d039d`).

## Diagnóstico e correção
Na v37, `recoverPendingEncounter()` chamava `syncFromStorage()` mesmo com transação ocupada (onde ela retorna sem adotar) e retornava booleano baseado na existência de pendente, declarando recuperação sem prova.

Na v38 retorna somente `"active" | "starting" | "deferred" | "none" | "blocked" | "resolved"`. BattleRun confirmado só no armazenamento durante `txBusy/inTx/adopting/fila` retorna `"deferred"` imediatamente, sem sync, gravação, sorteio ou mensagem de falha; `pumpTx()` pós-fila faz sync/adoção/rebuild/apresentação pelo fluxo existente. Sem ocupação, chama `syncFromStorage()` e retorna `"deferred"`. BattleRun local do mesmo ID restaura e retorna `"starting"`; pendente sem battleRun valida persistência (`"blocked"` com intenção preservada ou `"starting"`); batalha ativa do mesmo ID apresenta e retorna `"active"`.
Desvio registrado: resolução remota é verificada antes de apresentar batalha ativa antiga, pois a ordem literal (ativa primeiro) fazia a aba atrasada reapresentar combate já resolvido, violando o teste de resolução remota. Com resolução confirmada retorna `"resolved"` (ou `"deferred"` se ocupada) e nunca reabre.

`rebuildAdopted()` interpreta o contrato: active/starting/deferred não abrem outra batalha nem escondem modal; none/blocked/resolved fecham modal e renderizam. Demais chamadores (retry, after de startBattle/init, enterDungeon, move) chamam uma vez e ignoram retorno, sem duplicar abertura; deferred converge via pumpTx.

## Testes
- F8: snapshot antigo em B (pendente sem battleRun, revisão menor), lock compartilhado ocupado por promessa controlada, transação real sem mutação aguardando (`txBusy=true`), recover retorna `"deferred"` sem gravar/modal/falha; liberado o lock, convergência pelo fluxo real, modal nas duas, mesmo encontro/inimigo/HP, sem nova revisão/recompensa/proteção. Na v37 o mesmo F8 falha: retorno `true` em vez de `"deferred"`.
- F9 resolução remota: A resolve pelo fluxo real, B atrasada chama recover, retorna `"resolved"`, modal fechado nas duas, wins/moedas/proteção uma vez, pending/battleRun nulos, lastResolvedId preservado.
- F1–F7 e E1–E8 preservados.
- Regressão completa verde: smoke, fase0, integration-battle A–E, test-baseline A–N, fase1a, fase1a-persistencia, fase1a-e2 1–10.
- `integration-tabs`: 10 execuções consecutivas, todas exit 0, E1–E8 + F1–F9.
- Não testado em aparelho real/duas abas reais nesta rodada.

## Arquivos
`js/app.js`, `js/art.js`, `js/dungeon.js`, `index.html`, `sw.js` (bump v38/cache), `tests/integration-tabs.mjs`, `tests/test-baseline.mjs`, `RELATORIO.md`, `RELATORIO-AUDITORA-2026-12-29.md`. Regras do jogo, fórmula, combate, economia, save e `js/rules.js` intactos. Diff integral v37→v38 no patch acompanhante.
