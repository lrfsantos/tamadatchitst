# Umbra Pals v42 (teste) — Vigia pixel, linhagem e Spectral Mystical Stone

Decisões do diretor em 2026-12-30: substituir as artes ilustradas pelo
conjunto pixel aprovado; Spectral Mystical Stone é loot de chance baixa
do Vigia; com a pedra (e quests futuras) nasce o bebê do guardião,
treinável, evoluindo 1→2→3→4; animações de eclosão e evolução com
identidade própria (inspiradas em digievolução, sem copiar elementos).

## O que entrou (só repo de teste; principal intocado)

- Recorte das folhas pixel de fundo preto (deduplicadas por conteúdo;
  reenvio 1798647* era duplicata em 2x, usado como fonte maior; artes
  ilustradas antigas e screenshot ignorados): forma1 slime 60,
  forma2 aprendiz 60, forma3 arquimago 60 (cada: 50 animação +
  4 poses + 6 turnaround), Vigia Normal 60 (50+4+6; turnaround de
  4 ângulos da matriz pixel + left_profile/back_three_quarter
  espelhados provisórios — falta folha pixel isolada de 6 ângulos),
  Rage 87 (76 animação + 4 poses + 6 turnaround + 1 referência),
  transformação 10, pedra 1 + eclosão 10 quadros (sem textos). Total 358 sprites WebP
  transparentes em data URI, módulos preguiçosos por forma, canvas
  sem suavização (pixel nítido).
- Chefe Vigia (exploração/batalha/transformação) usa pixel Normal/Rage.
- Linhagem jogável: linha `vigia_linhagem` (unlockOnly, fora do
  starter), 4 estágios, animações pixel no lar, batalha e exploração.
- Pedra: item `gema_santuario` (id antigo p/ saves) renomeado para
  Spectral Mystical Stone (nome da arte aprovada — confirmar como
  canônico), ícone pixel na mochila, botão Eclodir.
- Drop: chance baixa por vitória sobre o Vigia, repetível entre
  vitórias, rolagem uma vez por batalha resolvida e persistida por
  encounterId (reload/2 abas/retry não rerolam nem duplicam).
  **Número provisório do executor: 10%** (`STONE_DROP_CHANCE` em
  js/rules.js) para teste; diretor/auditoria definem o final.
  Admin de teste: ganhar pedra, forçar próximo drop, prévias de
  eclosão/evolução, trocar monstro guardado, galeria da linhagem.
- Eclosão: consome 1 pedra, bebê vira monstro ativo (cuidado/treino/
  batalha normais), monstro anterior guardado em `S.roster` (não
  apagado). Quests prévias NÃO inventadas: liberada no teste, gancho
  pendente de definição.
- Evolução: sistema existente estendido p/ 4 estágios; níveis
  [5,10,15] e vínculo 25 — **15 é provisório do executor**.
  Stats/nomes das formas 1-3 provisórios. Gatilho/duração/estratégia
  do Rage continuam NÃO inventados (só prévia admin).
- Animações: eclosão com os 10 quadros pixel aprovados
  (pedra intacta → rachaduras → explosão → silhueta → bebê) e evolução (escurece, pilar
  da cor do monstro, pixels em espiral, silhueta nova, clarão, nome).
  Só apresentação após transação: pular/recarregar não duplica nem perde.
- Versão/cache v42; save de teste preservado.

## Testes

Suíte Node completa VERDE: 11/11 arquivos (fase0, fase1a, fase1a-e2,
fase1a-persistencia, fase1b, integration-battle, integration-tabs
incl. cenário G do chefe com drop forçado, smoke, test-baseline,
vigia-chefe, pedra-linhagem). Um loop real foi achado e corrigido:
ícone da pedra pedia import a cada render; agora pede uma vez.
Não testado: Motorola/navegador real/PWA pelo executor (sem navegador
local na VM); evidência visual = folhas de contato dos recortes.

## Pendências de decisão

1. Chance final do drop (provisório 10%), quests antes da eclosão.
2. Nomes/stats/nível da 4ª forma (provisórios), nome canônico da pedra.
3. Gatilho/duração/saída/estratégia do Rage; Rage sem defeat.
4. Turnaround Normal pixel de 6 ângulos (2 espelhados provisórios).
5. Espelhamento direcional × chifre quebrado; FPS/escala no aparelho.

- Pedra genérica (10 quadros, fundo branco recortado) registrada em
  `HATCH_ANIMATIONS`: boss = especial própria; normal = genérica
  (bola de luz vira sprite do bebê). Prévia no admin de teste.
