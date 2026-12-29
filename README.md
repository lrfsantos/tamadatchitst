# [TESTE] Umbra Pals — Monstros & Masmorras

> **Ambiente de teste.** Este repositório (`lrfsantos/tamadatchitst`) é onde
> mudanças são testadas no celular antes de qualquer promoção. O projeto
> principal é `lrfsantos/tamadatchi` e não deve ser alterado a partir daqui.
> O save daqui é separado (`umbra-pals-test-save-v1`) e o cache do service
> worker usa o namespace isolado `umbra-pals-test-`.

Jogo web de **monstro virtual + dungeon crawler 2.5D**, feito para rodar no navegador
(celular ou computador), instalar como aplicativo (PWA) e jogar offline depois da
primeira abertura. Sem build, sem dependências: HTML, CSS e JavaScript puro.

> **Monstros originais.** O clima é inspirado em bichinhos de sombra e bonecos vazios
> de mundos de fantasia sombria, mas todos os nomes, designs e a arte são próprios deste projeto. Não use personagens, nomes, arte ou
> música de franquias existentes (Digimon, Kingdom Hearts, Pokémon etc.).

## Jogar

- **Online (teste):** https://lrfsantos.github.io/tamadatchitst/
- **Repositório (teste):** https://github.com/lrfsantos/tamadatchitst
- **Local:** sirva a pasta com qualquer servidor estático, ex.:
  `python3 -m http.server 8000` e abra `http://localhost:8000`.
  (Abrir o `index.html` direto do disco não funciona por causa dos módulos JS.)
- **Instalar:** no navegador do celular/PC, menu → "Instalar aplicativo" / "Adicionar à tela inicial".

## O que já funciona (protótipo)

- **Criar seu monstro:** 3 linhas originais (Brumim, Cinzarel e Vazino), cada uma com
  3 estágios de evolução, nome próprio e atributos diferentes.
- **Cuidar (estilo Tamagotchi, tela de celular):** o monstro ocupa a tela do lar,
  com poucos elementos por vez e menus separados (Lar, Masmorra, Loja e Menu →
  Status/mochila, História, Configurações). Ações: alimentar, brincar, treinar
  (minigame de reflexo), dar banho, limpar cocô e descansar — cada uma com sua
  animação (mastigar, pular com a bolinha, socar o ar, espuma e bolhas, vassoura).
  Fome, felicidade, energia, limpeza e vínculo mudam com o tempo e com as ações.
- **Evoluir:** nos níveis 5 e 10, com vínculo ≥ 25 — forma nova, atributos maiores.
- **Masmorra 2.5D explorável:** andares gerados proceduralmente (salas + corredores,
  sempre conectados), paredes com altura, sombras que vagam, baús, portal para o
  próximo andar, dificuldade e recompensas crescentes por andar.
- **Batalha por turnos:** atacar, habilidade especial (gasta energia), poção e fugir;
  crítico, XP, moedas e drops.
- **Moedas do jogo** ganhas explorando (baús, vitórias, bônus de andar).
- **Lojinha:** itens normais por moedas (comida, poção, elixir, brinquedo e amuleto
  permanentes). A **vitrine premium é só prévia visual** — nenhum pagamento real.
- **Salvamento local** no aparelho (`localStorage`, chave `umbra-pals-test-save-v1`),
  PWA com service worker (offline, cache isolado do projeto principal).
- **Tiles básicos da masmorra (v11):** chão, parede, canto, porta, escadas e
  portal da IA de arte integrados ao mapa (variações por tema e segundo lote
  ainda pendentes — ver ROADMAP).
- **Batalha consistente ao sair/recarregar e entre abas:** fase do turno
  salva com revisão por instância; resposta inimiga exatamente uma vez, sem
  turno infinito nem batalha cancelada por outra aba aberta.
- **Ferramentas de teste (só neste ambiente):** Menu → Ferramentas de teste
  (moedas, energia/HP cheios, XP, evoluir, pular andar, limpar save). Não
  existem no projeto principal.

### Controles

- Masmorra: `W A S D` ou setas do teclado; no celular, as setas na tela.
- Encoste numa sombra para batalhar, num baú para abrir e no portal para descer.

## Estrutura (modular, para várias IAs/colaboradores)

```
index.html            telas e modais
style.css             visual
manifest.webmanifest  PWA (instalável)
sw.js                 service worker (offline), cache isolado umbra-pals-test-*
icon.svg / icon-*.png ícones
js/
  data.js             monstros, inimigos, itens, premium (só dados)
  art.js              desenho em canvas (cenário, arena, fallback procedural)
  sprites.js          arte aprovada embutida (WebP data URI) — não redesenhar
  dungeon.js          geração procedural + renderização 2.5D
  rules.js            regras puras sem DOM (treino, sono, tempo, portal, recompensas)
  app.js              estado, cuidar, treino, batalha, lojinha, eventos
tests/smoke.mjs       testes da lógica pura:  node tests/smoke.mjs
tests/fase0.mjs       testes da estabilização (Fase 0):  node tests/fase0.mjs
tests/test-baseline.mjs  turno/poção/SW/ferramentas/sono/toast
tests/integration-battle.mjs  integração da batalha (app.js real em Node)
tests/integration-tabs.mjs    concorrência entre duas instâncias/abas
ROADMAP.md            plano completo (fases, direção de arte, primeiro marco)
RELATORIO.md          relatório da Fase 0 e da revisão
```

Regras rápidas: dados novos entram em `data.js`; desenho novo em `art.js`; regra pura
(sem DOM) em `rules.js`; o resto em `app.js`/`dungeon.js`. Rode `node tests/smoke.mjs`
e `node tests/fase0.mjs` antes de commitar.

## Roadmap

Veja [ROADMAP.md](ROADMAP.md) — fases, loop central, direção de arte e o
primeiro marco (fatia vertical). A estabilização da Fase 0 e os tiles básicos
já foram implementados neste ambiente de teste; as fases seguintes (a partir
da Fase 1A — mundo vivo) ainda não começaram.

## Arquitetura preparada para o online (ainda não implementado)

O protótipo é 100% cliente. Para o online, o desenho é:

- **Servidor leve** (Node + WebSocket, ex. `ws` ou Socket.IO) hospedado fora do
  GitHub Pages (Pages só serve estático). O cliente continua no Pages/PWA.
- **Salas por código:** um amigo cria a sala da masmorra, os outros entram pelo
  código; o servidor gera a semente do andar e todos geram o mesmo mapa com
  `generateDungeon(floor, rngComSemente)` — por isso a geração já aceita `rng`.
- **Sincronização:** posições e batalhas por mensagens JSON pequenas; o servidor
  valida dano/moedas (anti-trapaça) e guarda o save na nuvem por conta.
- **PvP:** batalha por turnos reaproveitando as regras de `app.js`, com o servidor
  arbitrando a ordem e os resultados.
- **Contas/pagamentos:** só quando a monetização sair da vitrine; usar provedor de
  pagamento e nunca guardar cartão no cliente.

## Contribuir (humanos e IAs)

Veja [CONTRIBUTING.md](CONTRIBUTING.md). Resumo: branch por tarefa, commits pequenos,
testes verdes, nada de arte/nomes de franquias existentes, e o jogo precisa continuar
rodando sem build e offline.

## Licença

Todos os direitos reservados ao autor do repositório, salvo indicação contrária em
arquivo `LICENSE`. Jogar é grátis; reutilizar código/arte comercialmente, só com
autorização escrita do autor.

## Fase 1B (v39, teste): câmera, névoa e Cripta do Lume
- Câmera aproximada 9×7 tiles acompanhando o jogador, limitada às bordas.
- Névoa de guerra: desconhecido oculto, descoberto escurecido, visível com
  linha de visão bloqueada por paredes; descoberta persiste no save.
- Primeira masmorra finita, **Cripta do Lume**: 3 andares, salas de tesouro,
  descanso (25% HP + 20 energia, uma vez), misteriosa (andar 2) e Guardião
  no andar 3. Conclusão: 80 moedas, 50 XP e 1 Poção de Lume, uma vez.
- Encontros aleatórios da Fase 1A preservados; regiões segura/perigosa ativas.
- Novo módulo `js/expedition.js` (mundo lógico/câmera/visibilidade/geração).
