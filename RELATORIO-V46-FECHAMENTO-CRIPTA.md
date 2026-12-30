# UMBRA PALS V46 — Fechamento integrado da Cripta do Lume (relatório)

## 1–3. Base, branch, genealogia
- Base obrigatória confirmada no GitHub: `correcao-v45-1-idempotencia-xp`
  em `e4057f60f21bfd2d28b9ecd8264c0a6a6f417e2d` (v45.1 preservada, imutável).
- Main do teste confirmada em `071704fb980e7721acd2c764cecbb106cb229d88`
  (v43); principal `lrfsantos/tamadatchi` em
  `619bb1cc21b587359029e599f3a53422aabb8218` — ambos intocados.
- Branch nova `implementacao-v46-cripta-fechamento` a partir de `e4057f6`.
  Sem merge, sem publicação/deploy, sem apagar branches/assets.
- Genealogia: main v43 `071704f` → v44 `1ed5ebd` → v45 `06a40cc` →
  v45.1 `e4057f6` → v46 (esta branch).

## 4–5. Arquivos modificados e novos
Modificados: `js/dungeon.js` (piso de veios preguiçoso no salão,
pilares do arco nos tiles de colisão, altar como incrustação plana,
plinto da coluna = tile inteiro), `js/art.js` (`registerSprites` p/
módulos preguiçosos), `js/expedition.js` (`visualSolidTiles`, altar
`altar-inlay` plano), bump de versão `?v=45`→`?v=46` em
`index.html`, `sw.js` (cache `umbra-pals-test-v46`) e imports de
`js/app.js`, `js/boss.js`, `js/economy.js`, `js/registry.js`,
`js/rules.js`, `js/vigia.js`; testes: stub `registerSprites` nos 5
harnesses de integração, limite de rects do `fase1b` derivado do
viewport, versões no `test-baseline`.
Novos: `js/sprites-cripta-ambiente.js` (piso de veios derivado),
`tests/cripta-v46.mjs`, `INVENTARIO-ASSETS-V46.md`,
`DECISOES-PENDENTES-V46.md`, este relatório.
Preservados: todo o resto, inclusive economia, combate, mapas,
geometria do salão, artes aprovadas e saves. Nenhum arquivo removido.

## 6–8. Assets: inventário, integrado, ausente
Inventário completo em `INVENTARIO-ASSETS-V46.md`: 130 sprites nos
módulos iniciais, 358 pixel Vigia/linhagem/pedra preguiçosos, pack
ambiental de 7 PNGs localizado e inspecionado visualmente (branch
`auditoria-artes-cripta-lume`), pranchas em `auditoria-assets-v42`.
Integrado (único, finalidade clara e aprovada): piso de pedra com
veios luminosos `1798604050229.png` → recorte interno
(213,213)–(1835,1835), 512×512 WebP q82 (24.702 bytes), módulo
preguiçoso baixado só ao desenhar o salão, com fallback para a tinta
anterior enquanto carrega/falha. É tile plano: nenhuma colisão nova.
Não integrados (documentados, sem substituto inventado): folha-tileset
sem grade nomeada; plataforma/sarcófago, escadaria e arco-portal
isométricos fora da grade ortogonal; parede com nicho sem footprint;
portão selado sem mecânica de porta. Ausentes: autotile completo,
portas com estados, coluna isolada frontal, decor solto, animação de
chamas, ícones de mapa, fundo do salão, transições de piso — com
formato necessário no inventário §3. `tile_door` existe e segue sem
uso (porta decorativa proibida).

## 9. Colisão e geometria (arte × colisão)
Defeitos encontrados e corrigidos sem mudar geometria/colisão:
1. Arco (salão e cripta legada): a base dos pilares era pintada na
   linha abaixo da colisão — os tiles bloqueados laterais pareciam
   piso aberto (bloqueio invisível) e a viga maciça sobre a passagem
   parecia parede sólida atravessável (o problema relatado pelo
   proprietário). Agora pilares sólidos exatamente nos tiles de
   colisão, abertura central livre e verga fina só acima da abertura;
   oclusão frente/atrás preservada e testada.
2. Altar do salão: plataforma dourada com cara de sólido, mas
   atravessável (o jogador pisa no tile do chefe). Agora incrustação
   plana no piso (moldura fina + runas), objeto `altar-inlay` flat.
3. Colunas: plinto agora ocupa o tile bloqueado inteiro.
`visualSolidTiles()` expõe o contrato: sólido visual == colisão das
estruturas; passagem do arco nunca é parede visual. Baú e tile do
chefe seguem tiles de interação (pisar abre/inicia), documentados.
Portas: não há mecânica de porta; nenhuma porta decorativa desenhada.

## 10. Sala do chefe
17×8, 8 colunas simétricas sólidas, eixo central, arco de entrada,
altar plano, piso de veios distinto. Revalidado no código atual:
**137 tiles** `boss_room` (sala + eixo de entrada), cada um testado —
nenhum encontro aleatório, nenhum sorteio, sem consumir proteção nem
alterar pressão. Geometria inalterada.

## 11. Combate Normal/Rage
Máquina preservada e testada com persistência em cada etapa
(serializar/restaurar): `NORMAL_ACTIVE → NORMAL_DEFEATED →
TRANSFORMATION → RAGE_ACTIVE → FINAL_DEFEATED → REWARD_RESOLVED`.
Normal e transformação sem recompensa; reload em transformação não
regride; Rage obrigatória; resolução única. Orientação por registro
(`faces` × lado, frontal sem espelhar, chifre quebrado preservado)
inalterada. Se os sprites falharem, o chefe desenha silhueta espectral
própria (nunca outro personagem) e a lógica avança igual.

## 12. Economia preservada
Progressão fixa andar 1/2/3 = nível 1/2/3, Vigia nível 3, escala
`1+(nivel-1)*0.22`, referência 26 XP/21 ouro, 1ª vitória 260/210,
posteriores 78/63, pedra 10% (`roll<0.10`, uma rolagem por
`encounterId`, só após Rage), idempotência permanente da v45.1
(`resolvedEncounterIds`/`resolvedEncounters`, sem janela). Tabela de
itens não alterada: proposta com valor esperado (57 moedas
equivalentes; 35% de nenhum adicional) em `DECISOES-PENDENTES-V46.md`.
Nome da masmorra segue pendente (`name=null`); pontos de troca
listados no mesmo documento. Saves: migração por evidências testada
(sem `bossProgress`, `lastBossReward`, conclusão histórica, pedra,
eclosão, linhagem, ids antigos, batalha interrompida em
Normal/transformação/Rage, chefe derrotado sem resolver) — nenhuma
vitória antiga vira primeira de novo, nenhum progresso apagado.

## 13–15. Testes executados, resultados, não executados
Antes: 14/14 arquivos Node verdes (base v45.1). Depois: **15/15**
(inclui novo `tests/cripta-v46.mjs`: geometria/colisão/arte tile a
tile nos 3 andares, salão 137 tiles, transições/retorno, progressão
fixa, Vigia completo com reload por etapa, 260/210→78/63, pedra,
idempotência com 150 ids e replay antigo, migração de saves, EV de
itens, ambiente preguiçoso fora do boot). Integração duas abas
(E/F/G/G2/G3/G4/H/I/J) e demais suítes herdadas verdes sem redução.
Desempenho (medido em bytes, não em aparelho): JS inicial ~2,19 MB
(sprites base+Drive inclusos), preguiçoso ~6,24 MB (Vigia/linhagem/
pedra/ambiente); ambiente novo = 36 KB de módulo, só no salão, fora
do precache do service worker. Viewport/fog-cache/oclusão testados.
Não executado: Motorola/navegador real/PWA, FPS e memória em aparelho,
toque real — branch não publicada; nenhuma validação física afirmada.

## 16–18. Limitações, pendências, riscos
Pendências do proprietário em `DECISOES-PENDENTES-V46.md`: nome
definitivo, tabela de itens, multiplicadores Rage, destino das peças
isométricas e arte faltante, arte própria gargulino/raposombra,
publicação no teste + Motorola. Riscos: piso de veios é textura
fotográfica/pixel mista sobre grade ortogonal (aprovação visual
pendente); módulos iniciais de sprites seguem pesados para celular
fraco (reduzir exige decisão de arte); ambiguidade de migração sem
evidência histórica permanece documentada desde a v45.

## 19–20. Evidências e hash final
Evidências: esta branch (`RELATORIO-V46-FECHAMENTO-CRIPTA.md`,
`DECISOES-PENDENTES-V46.md`, `INVENTARIO-ASSETS-V46.md`,
`tests/cripta-v46.mjs`), pranchas `auditoria-assets-v42`, pack e
prancha `auditoria-artes-cripta-lume`, plantas
`evidencia-v44/plantas-masmorra.svg` (herdadas). Hash final: o commit
desta entrega na branch `implementacao-v46-cripta-fechamento`
(conferir o HEAD da branch; base `e4057f6`).

Classificação: **pronta para auditoria técnica; publicação bloqueada**
pelas decisões pendentes e pela falta de teste em aparelho.
