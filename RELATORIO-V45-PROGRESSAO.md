# UMBRA PALS v45 — Progressão fixa, economia e Vigia 10×/3×

## 1-2. Branch e SHAs
- Repo: `lrfsantos/tamadatchitst` (teste). Branch nova: `implementacao-v45-progressao`, criada a partir de `implementacao-v44-masmorra`.
- SHA inicial (v44, confirmado): `1ed5ebd43b069c3d503bf5eb2a765461f5c226af`, filha da main v43 `071704fb980e7721acd2c764cecbb106cb229d88`.
- SHA final: commit desta entrega na branch v45 (ver histórico da branch).
- v44 preservada sem alterações. Main do teste intacta (v43). Principal `lrfsantos/tamadatchi` intacto em `619bb1cc21b587359029e599f3a53422aabb8218`. Sem merge, sem publicação/deploy, nenhuma branch apagada.

## 3-6. Arquivos
- Criados: `js/economy.js` (progressão fixa + economia central + config do Vigia + migração), `tests/progressao-v45.mjs`, este relatório.
- Modificados: `js/boss.js` (recompensa 10×/3×, progresso permanente), `js/expedition.js` (guardianTemplate sem ENEMIES; conclusão sem recompensa dupla), `js/rules.js` (pool delega à economia; battleRun persiste enemyLevel/dungeonId/floor/region/rewardBase), `js/app.js` (encontros pela economia, migração no load, nível fixo na UI da batalha), `index.html`/`sw.js` (v45 + economy no cache), imports `?v=45` em art/dungeon/registry/vigia, testes (harness inclui economy.js; expectativas G/G3/fase1b/baseline atualizadas para a regra aprovada).
- Removidos: nenhum arquivo/asset. `COMPLETION_REWARD` (80 moedas/50 XP/poção) deixou de existir como fonte: conclusão só marca status.

## 7. Fórmulas (todas herdadas, nenhum valor novo inventado)
- Nível fixo: andar 1→Nv.1, 2→Nv.2, 3→Nv.3 (config `WORLD_PROGRESSION`, faixas pontuais; suporta faixa/região/exceção sem uso ainda). Chefe Nv.3. Nível do jogador não é parâmetro de nenhuma função de economia.
- Escala por nível (era por andar, números idênticos): `1 + (nível-1)*0,22` → 1,00 / 1,22 / 1,44. HP/ATK/XP = `round(base*escala)`; DEF/SPD sem escala (como antes).
- Ouro normal rolado: `round(rolagem na faixa existente * escala * (amuleto?1,25:1))` — amuleto uma vez, só no encontro normal.
- Recompensa-base normal (`getNormalMonsterReward`): XP acima; ouro-base = `round(ponto médio da faixa * escala)`; faixa separada em `coinsRange`; item fruta 30% (existente).
- Referência do Vigia (`getGuardianDungeonRewardReference`, única): média arredondada uma vez da recompensa-base dos 4 monstros normais elegíveis no andar do chefe (Nv.3): XP (20+23+26+35)/4=**26**; ouro (14+17+22+29)/4=20,5→**21**.
- Primeira vitória: 26×10=**260 XP**, 21×10=**210 ouro**. Posteriores: 26×3=**78 XP**, 21×3=**63 ouro**. Sempre da referência-base; nunca de recompensa anterior; amuleto não entra (sem dupla aplicação); conclusão não soma nada.
- Pedra: sucesso sse `roll < 0,10` (roll = 0,10 não dropa), uma rolagem por encounterId, só após derrota Rage.
- Vigia config própria: HP 68, ATK 14, DEF 5, SPD 12 (números do template anterior, agora explícitos; sem `ENEMIES[ENEMIES.length-1]`/Raposombra).

## 8. Simulação/tabela de economia
| Andar/Nv. | Monstro | XP-base | Ouro-base | Faixa de ouro |
|---|---|---:|---:|---|
| 1 | Sombriza | 14 | 10 | 6–14 |
| 1 | Vigília de Lume | 16 | 12 | 8–16 |
| 1 | Costurinha | 18 | 15 | 10–20 |
| 2 | Sombriza | 17 | 12 | 7–17 |
| 2 | Vigília de Lume | 20 | 15 | 10–20 |
| 2 | Costurinha | 22 | 18 | 12–24 |
| 3 | Sombriza | 20 | 14 | 9–20 |
| 3 | Vigília de Lume | 23 | 17 | 12–23 |
| 3 | Costurinha | 26 | 22 | 14–29 |
| 3 | Gargulino | 35 | 29 | 20–37 |
| ref. Vigia | média andar 3 | **26** | **21** | — |
| 1ª vitória | ×10 | **260** | **210** | — |
| posteriores | ×3 | **78** | **63** | — |

Itens do Vigia (tabela própria, probabilidades NÃO multiplicadas; quantidades ainda provisórias/bloqueadas): garantido 1× Poção de Lume; aleatórios 50% 1–2 poções, 30% 1 fruta. Valor esperado em preços da loja: 30 + 0,5×1,5×30 + 0,3×15 = **57 moedas equivalentes** + pedra com 10% (sem preço). Recompensa esperada total: 1ª = 260 XP + 210 ouro + ~57 em itens + 0,1 pedra; posteriores = 78 XP + 63 ouro + ~57 + 0,1 pedra.
Curvas: XP e ouro crescem linearmente com a escala (sem exponencial); xpNeed do jogador inalterado (`40+nível*30`).

## 9. Migração de saves
- Novo campo permanente `S.bossProgress.guardiao_cripta = {firstVictoryClaimed, firstVictoryAt, victories, resolvedEncounterIds[], migratedFromLegacy, migrationEvidence}`, criado em `normalizeState` (load/adoção) e em `resolveBossRewards`.
- Evidências de vitória antiga: `lastBossReward`, expedição concluída/`boss.defeated`/objetivo completo, pedra no inventário, `hatchedStone>0`, linhagem do Vigia ativa/no roster → `firstVictoryClaimed=true, victories=1` (recebe 3×, nunca 10× de novo).
- Sem evidência: primeira vitória disponível uma única vez e depois persiste. Ambiguidade residual: vitória antiga sem nenhum registro detectável receberia 10× uma vez — documentado, sem apagar nem inventar histórico.
- Batalha/pendente antigos sem `enemyLevel`: retomam pelos atributos persistidos (sem re-sortear); encontros novos persistem nível/dungeonId/andar/região/rewardBase no pendente e no battleRun.

## 10-11. Testes e concorrência
- Antes: 12/12 arquivos Node verdes. Depois: **13/13 verdes** (12 anteriores + `tests/progressao-v45.mjs`).
- Novo: nível fixo por andar p/ todos os inimigos; jogador Nv.1×Nv.10/20 mesma recompensa; nível persistido serialize/restore; referência 26/21; guardian sem último ENEMIES; Normal sem recompensa; 10×→3×→3× exatos; repetição sem duplicar; pedra roll <0,10 sim, =0,10 não; migração com/sem evidência; BOSS_ROOM 137 tiles sem sorteio/pressão/proteção.
- Concorrência: integration-tabs E/F/G/G2/G3 verdes (duas abas, reload em transformação, resolução duplicada, retry com falha de gravação) — G/G3 agora conferem 100+210 moedas e primeira vitória persistida.
- Não testado: Motorola/navegador real/PWA (branch não publicada; endereço de teste segue v43).

## 12-13. Pendências e riscos
- Método da referência (média do andar do chefe) é a leitura do executor de "monstro normal da própria masmorra": diretor/auditoria confirmam ou trocam o nível/monstro de referência (troca é 1 função).
- Tabela de itens do Vigia (quantidades/chances) provisória e `publishBlocked`; multiplicadores Rage e nome da masmorra seguem pendentes da v44.
- Faixas de nível por região/encontro suportadas mas não configuradas (sem aprovação); andares futuros não configurados.
- Ambiguidade de migração acima; pedra obtida via admin conta como evidência de vitória na migração.
- Validação em aparelho após autorização.

## 14-16. Confirmações e classificação
Main de testes intacta, principal intacto, sem merge/publicação/deploy.
**Classificação: pronto para auditoria técnica** (publicação bloqueada pelos pendentes de design acima).
