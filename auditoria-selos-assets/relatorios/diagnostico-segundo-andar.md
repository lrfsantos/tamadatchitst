# Diagnostico Fase A - Dominio dos Selos (2o andar)
SHA-base artes: f8c38b0ba3cb5b9c63832d15ebe4d3c9bb443799. Branch: correcao-arte-selos-auditoria.
Codigo auditado: v49.1 publicada no teste (main 9e2d9f6).

## Estado atual do jogo
- Masmorra atual: Templo Esquecido, 3 andares procedurais deterministicos 21x15 tiles
  (js/expedition.js W=21,H=15), salas geradas por seed, camera 9x7, raio de visao 4,
  nevoa de guerra (discovered/visibleTiles), minimapa buildMinimap reutilizavel.
- Transicao: portal no mapa com confirmacao, posicao persistida por andar
  (expedition.floors[], saveFloorState), retorno voluntario.
- Colisao: grid + structures (arch/throne/brazier) com passage/foreground/background,
  occlusionState, visualSolidTiles. Profundidade por Y ja existe nas estruturas.
- Assets: modulos preguicosos data URI WebP (sprites-*.js), fora do boot.
- Encontros: pressao +8/+12 por passo, chance min(30,2+0,28*pressao)%, protecao 4 passos
  (excessivo, ja diagnosticado no plano mestre).
- Baus: js/baus.js, claimChest idempotente, loot identico por categoria.
- Save: transact() + Web Locks, migracoes em normalize*.

## Divergencia central
Planta conceitual 112x88 tiles NAO existe no codigo nem em documento tecnico com
coordenadas. Mapa atual e 21x15 procedural. 112x88 = 9.856 tiles vs 315 atuais (31x).
Impacto: minimapa, desempenho mobile, encontros, tempo de travessia e save de
discovered precisam de decisao. Nao improvisar planta definitiva.

## Assets
84 preparados + b-13/c-17/c-18 v2 aprovados com ressalva. Sem curva/T/cruzamento de
canal; sem transicoes de piso/cantos internos/autotile/icones de minimapa.

## Sistemas reutilizaveis
Expedition/floors, camera, nevoa, minimapa, estruturas com profundidade, baus,
encontros (com rebalanceamento a aprovar), save/transact, joystick.

## Decisoes do proprietario necessarias
1. Escala real do andar: 112x88 conceitual ou tamanho jogavel compativel (ex. 42x30)?
2. Planta: quem define coordenadas das 8 areas e conexoes?
3. Circuito dos Espelhos: regras (proposta a apresentar, nao implementar).
4. Frequencia de encontros no andar grande e zonas protegidas.
5. Chefe/objetivo do 2o andar e ligacao com Draughen no 3o.
6. Arte faltante: transicoes/cantos/curvas de canal - gerar ou montar sem?
Riscos: desempenho, save grande, travessia cansativa, minimapa ilegivel em retrato.
