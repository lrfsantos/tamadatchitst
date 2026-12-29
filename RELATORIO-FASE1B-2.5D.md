# Umbra Pals — Fase 1B 2.5D + masmorras finitas (v39 local, teste)

Origem: teste main v38 `0528075c403603cd93b90d62d6545182207af8ff`.
Branch pretendida: `feature/phase1b-2.5d-finite-dungeons` (cópia local não é
repo git; nada commitado/pushado/publicado; main e principal intocados).

## Implementado
- `js/expedition.js` (novo): PRNG xorshift32, geração finita determinística
  (salas, MST + conexão extra, corredores L, tipos de sala, regiões),
  câmera 9×7 contínua com limites, visibilidade por linha de visão (raio 4,
  paredes bloqueiam), descoberta persistente, arco de oclusão, expedição
  schemaVersion 2, Guardião e recompensa de conclusão.
- `js/dungeon.js`: render recortado pela câmera, névoa (desconhecido oculto,
  descoberto escurecido), marcadores de salas especiais, arco em primeiro
  plano, colisão de estrutura independente.
- `js/app.js`: entrada/retomada da Cripta do Lume (3 andares), avanço entre
  andares preservando andares anteriores, descanso 25% HP + 20 energia uma
  vez, sala misteriosa, Guardião no centro da sala do andar 3 via pendente
  transacional da Fase 1A, conclusão com 80 moedas/50 XP/1 Poção uma vez,
  descoberta gravada na transação de movimento.
- `js/rules.js`: serialize/restore schema 2; save legado `{dungeon,player}`
  continua legível. Chave `umbra-pals-test-save-v1` inalterada.
- Regiões: inicial/descanso seguras, Guardião perigosa, resto normal.
  Fórmulas da Fase 1A intactas.
- Bump v39/cache `umbra-pals-test-v39`, `expedition.js` no service worker.

## Testes executados (reais)
- smoke, fase0, test-baseline A–N, fase1a, fase1a-e2 1–10,
  fase1a-persistencia, integration-battle A–E: verdes.
- integration-tabs E1–E8+F1–F9: 3 execuções verdes nesta rodada.
- `tests/fase1b.mjs` (novo): câmera/bordas, parede bloqueando visão,
  descoberta, oclusão, 200 sementes × 3 andares (salas/baús/saída
  alcançáveis, regiões, determinismo), expedição/legado/Guardião/recompensa
  única: verde.
- Ajustes em testes antigos: harnesses copiam `expedition.js`; expectativa
  do portal legado atualizada (inicia expedição finita, bônus uma vez).

## Limitações honestas
- Não testado em aparelho real/Motorola nem navegador real nesta rodada.
- Arco de oclusão é removido nas sementes em que bloquearia a única saída
  (547/600 mapas mantêm o arco).
- Correções pós-auditoria: render só do viewport da câmera; névoa com
  cache por mapa/posição (sem recalcular por frame); oclusão ordenada por
  profundidade (frente do arco antes/depois do jogador conforme posição);
  escada de volta pela sala inicial (andar 2/3 -> anterior, chegando na
  saída dele; descer de novo pelo portal), com retry reaplicando a troca
  de andar; Guardião explícito no pending/battleRun e expedição restaurada
  na inicialização (reload não perde a conclusão); ROADMAP preservando
  Fase 1A aprovada, fases 1A–1E, sem tempo real, torre infinita endgame.
- Testes funcionais novos: render com canvas gravador (viewport, fog
  cache, ordem da oclusão), Guardião real no app (template, reload,
  vitória, conclusão/recompensa única) e escada ida/volta persistida.
- Aguardando auditoria técnica antes de commit/push/promoção.

- Correções pós-reauditoria: `saveFloorState()` salva o andar de origem
  completo (posição exata/mapa/descoberta/baús/eventos) antes de
  `ensureFloor()` nas transições portal/escada e no retry após falha de
  gravação; teste G2 do Guardião pela entrada real (pisar no centro gera
  pendente, fuga, derrota, nova tentativa com novo id, vitória/conclusão);
  teste H2 ciclo 1->2->1->2->3->2->3 com posição exata salva/retornada de
  cada andar e retry de transição com falha de gravação injetada; oclusão
  passagem caminhável x colisão lateral nos 547 arcos gerados (200
  sementes x 3 andares).
