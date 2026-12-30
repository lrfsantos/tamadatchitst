# Umbra Pals — Vigia do Santuário como chefe da Cripta do Lume (v41)

Branch de implementação: `integracao-vigia-chefe-v41`, derivada da `main`
do repositório de teste (`lrfsantos/tamadatchitst`) em
`e8b877aede38de6ac268a2b1ee77123dcbfe4dfe` (v40). Sem merge, sem
publicação na main, repositório principal intocado
(`lrfsantos/tamadatchi@main` = `619bb1cc21b587359029e599f3a53422aabb8218`).

Pacote de arte: branch `auditoria-artes-cripta-lume`, commit
`32bf80a1f7b44bcaa3d15abedc04bb14d723a1c4`, 157 registros aprovados.
Os PNGs aprovados foram embutidos byte a byte como data URI em módulos
JS (o conector do GitHub só publica texto UTF-8; PNG binário solto não
sobe por ele — mesmo padrão dos sprites existentes). Nenhum merge
integral da branch de artes foi feito.

## O que foi implementado

- **Identidade**: o Guardião da Cripta virou o **Vigia do Santuário**
  (nome, textos, título de batalha, rótulo na sala, inscrição). O id
  interno `guardiao_cripta` e o flag `guardian` foram preservados para
  saves/batalhas antigas continuarem válidos; batalha antiga retomada
  é renomeada na apresentação.
- **Tocador de quadros reutilizável** (`js/animacao.js`): sequência em
  ordem, FPS por grupo, loop/única, `next`, prioridade de interrupção,
  `play()` repetido não reinicia, falha de imagem vira fallback sem
  travar, desenho ancorado na base com escala pela altura de referência
  da forma (recortes justos não saltam nem esticam).
- **Registro do Vigia** (`js/vigia.js`): Normal 50 quadros/12 grupos,
  Rage 76/14, transformação 10. Carregamento preguiçoso por forma via
  import dinâmico (`sprites-vigia-*.js`): nada do Vigia entra no boot;
  Normal baixa ao ver/entrar no chefe, Rage/transformação só quando
  necessários. Service worker v41 pré-cacheia só o código leve; os
  módulos de sprites entram no cache ao serem buscados (rede-primeiro).
- **Exploração**: na sala do chefe (andar 3) o Vigia aparece animado
  (idle da forma atual) quando o tile está visível, maior que o
  jogador, com rótulo. O portal falso que era desenhado no centro da
  sala do chefe foi removido dali (portal continua nos outros andares).
- **Batalha**: Vigia animado à direita, maior que o monstro do jogador,
  base no mesmo chão. Idle/ataque/dor/feliz/fuga mapeados por forma
  (`VIGIA_BATTLE_ANIM`); vitória sobre a forma Normal toca a dissolução
  (`defeat`, ~1,1s) antes da resolução transacional — reload no meio
  retoma `hp<=0` e resolve uma vez; as duas abas dissolvem e só uma
  resolução vale (recompensa uma vez, modal converge).
- **Orientação**: grupos direcionais (attack, combo, dash, glide,
  locomotion, hurt/hit) são espelhados para o Vigia encarar o jogador;
  grupos frontais não espelham, para não trocar o lado do chifre
  quebrado do Rage. Tradeoff: nos grupos espelhados o chifre quebrado
  troca de lado durante o movimento. Decisão para auditoria/diretor.
- **Transformação Normal → Rage**: sequência de 10 quadros integrada
  (prioridade máxima, bloqueia ações, termina em Rage idle, forma
  persistida via transação em `battle.form`/`battleRun.form`; save
  antigo sem forma = Normal). **O gatilho de combate NÃO foi inventado**:
  hoje só a prévia de teste (botão dev "Vigia: transformação Rage" e
  `tools/preview-vigia.html`) chama a transformação. Entrada, duração,
  saída e comportamento estratégico do Rage aguardam o diretor/auditoria.
- **Gema**: vitória sobre o Vigia concede, na mesma transação da
  conclusão, a `gema_santuario` como item-chave único no inventário
  existente (`grantKeyItemOnce`): nunca antes da vitória, nunca
  duplicada (reentrada, reload, nova expedição), persiste no save,
  aparece na mochila com selo "Item-chave", não é vendável (fora da
  loja), não é consumível, botão dev de itens não a entrega. Nome,
  aparência e uso definitivos são provisórios e estão marcados como
  "a definir" no próprio item. A linhagem (criatura fofa → mago →
  Vigia) NÃO foi implementada, conforme escopo.
- **Prévia isolada**: `tools/preview-vigia.html` toca todas as
  animações, a transformação e uma simulação ataque/dor, sem tocar save.

## Arquivos

Novos: `js/animacao.js`, `js/vigia.js`, `js/sprites-vigia-normal.js`
(50), `js/sprites-vigia-normal-extra.js` (10),
`js/sprites-vigia-rage.js` (38), `js/sprites-vigia-rage-b.js` (38),
`js/sprites-vigia-rage-extra.js` (11),
`js/sprites-vigia-transformacao.js` (10), `tests/vigia-chefe.mjs`,
`tools/preview-vigia.html`, este relatório.

Modificados: `index.html` (botão dev + v41), `sw.js` (cache v41),
`js/app.js`, `js/art.js` (só versão), `js/data.js` (gema),
`js/dungeon.js` (chefe na sala, sem portal falso),
`js/expedition.js` (nome/forma/recompensa), `js/rules.js` (forma na
batalha salva, item-chave), testes existentes (lista de módulos do
harness, expectativa da recompensa com gema, cache v41, stub DOM).

## Testes executados (Node, saída real)

Suíte completa verde, antes (baseline v40) e depois:

- `tests/vigia-chefe.mjs` (novo): tocador (ordem/avanço/loop/única/
  transição/prioridade/sem reinício), âncora/escala, imagem ausente,
  contagens 50/76/10, ordem da transformação, orientação, 157 PNGs
  válidos nos módulos, gema única + persistência, forma Rage retomada,
  save antigo = Normal, exploração andar 3 sem portal, compatibilidade.
- Existentes: fase0, fase1a, fase1a-e2, fase1a-persistencia, fase1b,
  integration-battle, integration-tabs (incl. cenário G do chefe com
  gema e dissolução nas duas abas), smoke, test-baseline — todos OK.

Não testado: aparelho real (Motorola), navegador real/PWA, desempenho
do import dinâmico dos módulos de sprites (~0,6–1,1 MB cada) em rede
lenta, e a leitura visual em tamanho de batalha no celular. A branch
não está publicada na main, então o endereço de teste ainda serve a
v40: para testar no aparelho é preciso o merge na main do teste
(decisão do diretor após auditoria).

## Pendências que exigem decisão

1. Gatilho/duração/saída/estratégia do Rage Mode em combate.
2. Nome, aparência, descrição e uso definitivos da gema; linhagem futura.
3. Espelhamento dos grupos direcionais × lado do chifre quebrado.
4. Rage não tem defeat/happy/affection/sleep/wake/victory no pacote:
   vitória sobre Rage resolve sem animação de derrota (não foi
   reaproveitado quadro inadequado). Gerar ou aceitar?
5. FPS/escala fina das animações após ver no aparelho.
6. Merge na main do teste para teste em aparelho (não autorizado aqui).
