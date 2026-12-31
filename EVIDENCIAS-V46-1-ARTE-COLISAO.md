# UMBRA PALS V46.1 — Evidências arte × colisão

Base: `implementacao-v46-cripta-fechamento` @ `b1460e8c3d22a816b54869c7aab3500ab77af47b`
Branch: `correcao-v46-1-validacao-arte-colisao`

## Coordenadas de colisão (fonte: structures do andar 3 desenhado)

- Arco `arco-salao`: x=9, y=8, collision=[(9,8),(11,8)], passage=(10,8) 1×2
- Colunas: (4,2) (7,2) (13,2) (16,2) (4,5) (7,5) (13,5) (16,5), collision = próprio tile
- Altar: x=8, y=2, 5×3, incrustação plana atravessável
- Salão 17×8, 137 tiles `boss_room`

## Coordenadas de desenho observadas (quadro principal)

Jogador (10,12), canvas 900×726, câmera (6,8), tile 100×100, wallH=95.
X(9)=300 (pilar esquerdo), X(10)=400 (passagem), X(11)=500 (pilar
direito), Y(8)=26. Retângulos gravados do arco:

| estilo | x | y | w | h | elemento |
|---|---|---|---|---|---|
| #241d45 | 300.0 | -67.1 | 300.0 | 19.0 | viga (fundo em -48.1, acima da abertura) |
| #8f7fe8 | 300.0 | -67.1 | 300.0 | 4.0 | filete da viga |
| #17142c | 300.0 | 26.0 | 100.0 | 100.0 | base pilar (9,8) = tile de colisão |
| #241d45 | 308.0 | -42.4 | 84.0 | 150.4 | fuste pilar esquerdo |
| #8f7fe8 | 300.0 | -50.0 | 100.0 | 14.0 | capitel pilar esquerdo |
| #17142c | 500.0 | 26.0 | 100.0 | 100.0 | base pilar (11,8) = tile de colisão |
| #241d45 | 508.0 | -42.4 | 84.0 | 150.4 | fuste pilar direito |
| #8f7fe8 | 500.0 | -50.0 | 100.0 | 14.0 | capitel pilar direito |

Passagem central: nenhum retângulo opaco da paleta arquitetônica
intersecta x∈[402,498], y∈[-40.5,126] (interior da abertura);
`structureBlocks(10,8)=false`, `isWalkable(10,8)=true`.

## Saída completa do comando de teste

Comando: `node tests/arte-colisao-v46-1.mjs` (exit 0)

```text
OK salão, jogador ao sul (viga na frente) player=(10,12) canvas=900x726 cam=(6,8) tile=100.0x100.0 ops=316
OK salão, jogador na passagem (behind) player=(10,9) canvas=900x726 cam=(6,6) tile=100.0x100.0 ops=338
OK salão, jogador ao norte (before) player=(10,5) canvas=900x726 cam=(6,2) tile=100.0x100.0 ops=273
OK colunas oeste player=(4,4) canvas=900x726 cam=(0,1) tile=100.0x100.0 ops=275
OK colunas leste player=(16,4) canvas=900x726 cam=(12,1) tile=100.0x100.0 ops=275
OK escala metade player=(10,9) canvas=450x376 cam=(6,6) tile=50.0x50.0 ops=338
OK escala não quadrada player=(10,9) canvas=720x500 cam=(6,6) tile=80.0x67.7 ops=338
OK escala celular estreita player=(10,12) canvas=360x640 cam=(6,8) tile=40.0x87.7 ops=316
coordenadas arco (cam 6,8; X(9)=300 X(10)=400 X(11)=500 Y(8)=26):
  #241d45 x=300.0 y=-67.1 w=300.0 h=19.0
  #8f7fe8 x=300.0 y=-67.1 w=300.0 h=4.0
  #17142c x=300.0 y=26.0 w=100.0 h=100.0
  #241d45 x=308.0 y=-42.4 w=84.0 h=150.4
  #8f7fe8 x=300.0 y=-50.0 w=100.0 h=14.0
  #17142c x=500.0 y=26.0 w=100.0 h=100.0
  #241d45 x=508.0 y=-42.4 w=84.0 h=150.4
  #8f7fe8 x=500.0 y=-50.0 w=100.0 h=14.0
MUTAÇÃO DETECTADA pilar +1 coluna -> PILLAR_BASE_MISSING, PILLAR_SHAFT_MISSING, PILLAR_CAPITAL_MISSING, EXTRA_PILLAR_BASE, BEAM_MISSING_OR_MOVED, PASSAGE_BLOCKED_VISUAL
MUTAÇÃO DETECTADA pilar +1 linha -> PILLAR_BASE_MISSING, PILLAR_SHAFT_MISSING, PILLAR_CAPITAL_MISSING, EXTRA_PILLAR_BASE, BEAM_MISSING_OR_MOVED, PASSAGE_BLOCKED_VISUAL
MUTAÇÃO DETECTADA parede na passagem -> PASSAGE_BLOCKED_VISUAL, EXTRA_COLUMN_PLINTH
MUTAÇÃO DETECTADA viga na abertura -> PILLAR_BASE_MISSING, PILLAR_SHAFT_MISSING, PILLAR_CAPITAL_MISSING, EXTRA_PILLAR_BASE, BEAM_MISSING_OR_MOVED, PASSAGE_BLOCKED_VISUAL
MUTAÇÃO DETECTADA coluna +1 coluna -> COLUMN_PLINTH_MISSING, COLUMN_SHAFT_MISSING, COLUMN_CAPITAL_MISSING, EXTRA_COLUMN_PLINTH, ALTAR_OPAQUE_FILL
MUTAÇÃO DETECTADA colisão pilar -1 coluna -> PILLAR_BASE_MISSING, PILLAR_SHAFT_MISSING, PILLAR_CAPITAL_MISSING, EXTRA_PILLAR_BASE, BEAM_MISSING_OR_MOVED
MUTAÇÃO DETECTADA colisão coluna -1 coluna -> COLUMN_PLINTH_MISSING, COLUMN_SHAFT_MISSING, COLUMN_CAPITAL_MISSING, EXTRA_COLUMN_PLINTH
MUTAÇÃO DETECTADA código: base do pilar +1 coluna -> PILLAR_BASE_MISSING, EXTRA_PILLAR_BASE, PASSAGE_BLOCKED_VISUAL
MUTAÇÃO DETECTADA código: viga baixada p/ abertura -> BEAM_MISSING_OR_MOVED, PASSAGE_BLOCKED_VISUAL
MUTAÇÃO DETECTADA código: plinto da coluna +1 coluna -> COLUMN_PLINTH_MISSING, EXTRA_COLUMN_PLINTH, ALTAR_OPAQUE_FILL
ARTE-COLISAO-V46-1 OK — 19 casos (positivos, escalas, mutações de dados e de código)
```

## Regressão completa

Comando: `for f in tests/*.mjs; do node "$f"; done`

```text
OK tests/arte-colisao-v46-1.mjs
OK tests/cripta-v46.mjs
OK tests/fase0.mjs
OK tests/fase1a-e2.mjs
OK tests/fase1a-persistencia.mjs
OK tests/fase1a.mjs
OK tests/fase1b.mjs
OK tests/idempotencia-xp-v45-1.mjs
OK tests/integration-battle.mjs
OK tests/integration-tabs.mjs
OK tests/masmorra-v44.mjs
OK tests/pedra-linhagem.mjs
OK tests/progressao-v45.mjs
OK tests/smoke.mjs
OK tests/test-baseline.mjs
OK tests/vigia-chefe.mjs
TOTAL pass=16 fail=0
```

Não executado: Motorola, navegador real, PWA, FPS.
