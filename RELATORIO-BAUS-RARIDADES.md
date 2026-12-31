# Baús por raridade — suporte implementado + proposta de loot

Data: 2026-12-31. Executor: Muse. Branch
`correcao-v49-1-tamers-exploracao-templo` (sobre a v49.1 `32a1f15`).
Sem merge, sem publicação, principal intocado.

## Inventário do sistema atual (antes)

- Baú = objeto `{id,x,y,opened}` em `map.chests` (expedition.js/
  dungeon.js); interação ao pisar no tile (app.js `move`), dentro de
  `transact` (E2/Web Locks); `opened`+`openedAt` persistem no mapa
  serializado — abrir de novo não concede nada (idempotente).
- Loot atual (todos os baús): moedas `chestCoins` = base 18–40 ×
  (1+0,12×andar) ×1,25 se amuleto; 45% de item (poção ou fruta,
  50/50); +5 XP. No andar 3: média ≈39 moedas + item EV ≈10.
- Itens existentes (data.js): fruta 15, poção 30, elixir 35,
  bolo 40, novelo 50 (permanente), amuleto 120 (permanente),
  Spectral Mystical Stone (chave, só do chefe — fora de baú).
- Desenho era procedural em canvas (baú de madeira genérico).

## Implementado nesta etapa (suporte, sem loot novo)

1. **Categoria + orientação no registro**: `category`
   (comum/raro/lendario/secreto) e `orientation` (frente, costas,
   esquerda, direita, frente34-dir, frente34-esq) em `js/baus.js`.
   Baú antigo sem os campos = comum/frente (default, sem migração).
2. **Sprites**: 48 quadros (4×6×fechado/aberto) recortados da folha
   JPG fundo preto enviada em 2026-12-31, fundo removido, canvas
   128×128 base alinhada, WebP em módulo preguiçoso
   `js/sprites-baus.js` (~370KB, fora do boot/precache; fallback
   procedural enquanto baixa). **Provisório declarado**: quando o
   PNG original transparente chegar, regenera-se o módulo com as
   mesmas chaves `bau_<categoria>_<orientação>_<estado>` — nenhum
   código muda. Nenhum espelhamento: cada vista é arte própria.
   Limitação da folha: "costas aberto" mostra a tampa atrás do
   corpo e lê quase como fechado; o brilho some e o estado aberto
   fica apagado (alpha 0,82) para não parecer interagível.
3. **Distribuição declarada (sem redistribuir o mapa)**: baús
   normais = comum; laterais do salão (v49.1) = raro
   (frente34 virados para o eixo); atrás do trono = lendário,
   selados até `FINAL_DEFEATED` como já estavam. Secreto: suporte
   pronto, **nenhum colocado** — distribuição é decisão futura.
   Save antigo do 3º andar ganha as categorias visuais sem
   duplicar/resetar baú aberto.
4. **Log nomeia a categoria** ("Baú Raro! +N moedas…"), inclusive
   no retry idempotente. Colisão/interação/persistência intactas.
5. **Loot inalterado para todas as categorias** até a proposta
   abaixo ser aprovada (teste verifica ausência de tabela nova).

## Proposta de loot (AGUARDANDO APROVAÇÃO — não implementada)

Só itens/economia existentes; multiplicador sobre `chestCoins`
(amuleto continua somando); XP de abertura por categoria;
permanentes (novelo/amuleto) só se ainda não tiver — se já tiver,
vira moedas do mesmo valor, sem duplicar permanente.

| Categoria | Moedas | Itens | XP | EV aprox. andar 3 |
|---|---|---|---|---|
| Comum | ×1 (atual) | 45%: poção/fruta 50/50 (atual) | 5 | ≈50 |
| Raro | ×1,8 | 75%: fruta 20 / poção 35 / elixir 30 / bolo 15 | 10 | ≈94 |
| Lendário | ×3,2 | garantido poção + (elixir 60 / bolo 40); 10% novelo ou +50 moedas | 20 | ≈198 |
| Secreto | ×2,0 | garantido bolo + elixir; 15% amuleto ou +120 moedas | 15 | ≈172 |

Referências: primeira vitória no chefe = 260 XP/210 moedas;
repetida = 78/63. Lendário atrás do trono (2 baús, uma vez por
expedição, pós-vitória definitiva) fica abaixo da primeira vitória
e acima da repetida — recompensa de exploração, sem competir com o
chefe. Raro lateral (2, antes do chefe) ≈ 2× um comum.
Secreto sem distribuição definida: tabela pronta para quando o
diretor decidir onde ele aparece.

Decisões para o proprietário/auditoria: multiplicadores, chances,
XP por categoria, permanentes em baú, e onde o secreto aparece.

## Testes

Novo `tests/baus-raridades.mjs` (registro/48 sprites, default de
save antigo, distribuição declarada, upgrade sem reset, loot
inalterado, lazy/precache). Suíte completa: **22/22 verde**
(harnesses de integração atualizados para copiar `baus.js`).
Não testado: Motorola/navegador real (branch não publicada),
leitura visual em tamanho de tile no aparelho.
