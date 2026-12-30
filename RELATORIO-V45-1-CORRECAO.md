# UMBRA PALS V45.1 — Correção de idempotência e testes integrados de XP

- Branch: `correcao-v45-1-idempotencia-xp` (a partir de `implementacao-v45-progressao`)
- SHA inicial (v45): `06a40cc7c5571968b6fa3d1fd8e99980d65af155` (confirmado no GitHub)
- SHA final: ver head da branch após o push desta correção
- Main de testes intacta: `071704fb980e7721acd2c764cecbb106cb229d88` (v43)
- Principal intacto: `619bb1cc21b587359029e599f3a53422aabb8218`
- Sem merge, sem publicação, sem deploy. Valores econômicos, arte, mapas e combate inalterados.

## Arquivos modificados
- `js/economy.js` — normalização/migração do registro permanente em `bossProgressOf()`
- `js/boss.js` — remoção do `slice(-50)`; resultado gravado no registro
- `js/app.js` — encontro do chefe já resolvido (mesmo antigo) retorna `already` sem reprocessar
- `tests/integration-tabs.mjs` — asserções de XP persistido (G) + cenário G4 (vitória posterior)
- `tests/idempotencia-xp-v45-1.mjs` — novo: permanência >100, migração, resultado estável
- `RELATORIO-V45-1-CORRECAO.md` — este relatório

## Estrutura anterior
`bossProgress.guardiao_cripta.resolvedEncounterIds` limitado aos últimos 50
(`slice(-50)` em `resolveBossRewards`) + `lastBossReward` (só o mais recente).
Um id fora da janela podia voltar a conceder recompensa se reapresentado.

## Estrutura nova
Registro durável e permanente no save, sem janela móvel:
- `resolvedEncounterIds`: todos os encounterIds do chefe já resolvidos (deduplicados, nunca descartados)
- `resolvedEncounters`: mapa `encounterId -> result` (xp, moedas, itens, pedra, stoneRoll, multiplicador, vitórias) para retry devolver o resultado original sem novo sorteio
- `lastBossReward` mantido por compatibilidade, mas não é mais a garantia

A marcação acontece na mesma transação/escrita das recompensas
(`resolveBossRewards` sobre o estado + `transact()` em app.js com lock e
releitura): XP (via `gainXp` só quando `resolved`), ouro, itens, pedra,
contador de vitórias e primeira vitória são aplicados uma única vez.
Em `endBattle`, vitória do chefe com id já no registro retorna `already`
antes de qualquer efeito (sem wins/bônus/conclusão duplicados).

## Migração
- Ids da lista antiga (≤50) são preservados e deduplicados; resultados
  desconhecidos ficam `{ encounterId, migrated: true }` e nunca re-concedem.
- `lastBossReward.encounterId/result` entra no registro mesmo em save pré-v45.
- `firstVictoryClaimed`/evidências históricas da v45 inalterados.
- Crescimento: um registro pequeno por vitória definitiva do chefe
  (não por encontro normal); sem backend.

## Duas abas / retry / interrupção
- Duas abas: lock transacional existente + releitura; a segunda reconhece
  o id no registro (ou `lastResolvedId`) e não concede nada. Coberto por
  integration-tabs G/G4 (dissolução/resolução nas duas instâncias).
- Retry/reload/estado antigo restaurado: id no registro => `repeated`,
  resultado original devolvido, RNG não é re-rolado.
- Interrupção antes da persistência: rollback da transação restaura o
  snapshot; rolls capturados são reaplicados no retry (fluxo existente).
  Interrupção depois: registro e recompensas já estão na mesma escrita.

## Testes integrados de XP (valores persistidos no save)
- G (primeira vitória, fluxo real duas abas): nível 1/xp 0 + 260 XP ->
  **nível 3, xp 90** persistidos (xpNeed 70+100), moedas 100 -> 310 (+210),
  sem XP de conclusão duplicado.
- G4 (vitória posterior): nível 5/xp 10 + 78 XP -> **nível 5, xp 88**,
  moedas 100 -> 163 (+63), vitórias 1 -> 2, id antigo preservado no registro.
- Normal/transformação conferidos sem recompensa antes do Rage (G4).
- `tests/idempotencia-xp-v45-1.mjs`: encontro A + 150 posteriores (151 ids),
  reapresentar A e id do meio após serialização: zero concessão, resultado
  estável; migração de lista antiga com duplicata e de save só com
  `lastBossReward`.

## Resultados reais
- Antes: 13/13 arquivos Node verdes (base v45 local).
- Depois: **14/14 arquivos Node verdes**, incluindo o novo teste e
  integration-tabs com G4. Nenhum teste removido ou enfraquecido.
- Não realizados: teste físico em Motorola/navegador real/PWA (branch não publicada).

## Pendências e riscos residuais
- Registro cresce indefinidamente por vitória do chefe (aceito pela regra
  de permanência; registros são pequenos).
- Resultados de ids migrados sem `result` conhecido não podem ser
  reconstruídos — apenas a não-reconcessão é garantida.
- Pendências de design da v44/v45 seguem: tabela de itens, Rage, nome da
  masmorra, método da referência, teste em aparelho após autorização.

## Classificação
**Pronta para auditoria técnica.** Aguardando auditoria independente e
autorização expressa do proprietário; não publicar.
