# PLANO MESTRE — NOVA FASE UMBRA PALS / TIWAMON
Reconstrução do mundo, exploração, orientação vertical, essência e invocação
Data: 2026-12-31. Natureza: PLANEJAMENTO. Nada aqui autoriza implementar.
Base auditada: lrfsantos/tamadatchitst main v49.1 publicada (merge 9e2d9f6, ?v=491);
branch correcao-v49-1-tamers-exploracao-templo head 44faf00 preservada.
Principal lrfsantos/tamadatchi@619bb1c intocado.

## 1. Diagnóstico da versão atual
Funciona e aprovado: Tamers jogáveis, joystick (5,714/8,571 tiles/s, deadzone 15%,
histerese 70/60, deslizamento diagonal com custo efetivo), baús 4 categorias/48 sprites
com loot idêntico, Companheiros, minimapa funcional mas reprovado no aparelho,
Templo Esquecido 3 andares, Draughen Normal→Rage, recompensas idempotentes
(260/210, 78/63, pedra 10%), progressão fixa, saves transacionais (E2/Web Locks).
Suíte Node 23/23. Problemas confirmados no Motorola: expulsão pós-Draughen,
minimapa ilegível em retrato, encontros excessivos, respiração exagerada,
Tamer pequeno demais, Companheiros escondido.

## 2. Inventário de sistemas e assets
Sistemas: lar/cuidado, evolução, batalha por turnos, exploração 2.5D câmera 9×7
névoa/oclusão, encontros por pressão, economia central, baús, roster/Companheiros,
Tamer, joystick, minimapa, PWA/cache.
Assets: linhagem Vigia 358 sprites pixel; Tamers 116+116; baús 48; joystick 4;
monstros legados ilustrados (sprites.js/sprites-drive.js, poses incompletas:
olho/capuz/cachorro/boneca sem poses de batalha completas); ambiente cripta
7 PNGs isométricos (só piso de veios integrado); ícones próprios; fundos de lar/batalha.
Ambientes: lar, loja/menu (UI), Templo Esquecido (3 andares 21×15, salão 17×8).
Não há mundo externo explorável — "mapa do jogo" hoje = lar + masmorra.

## 3. Problemas confirmados no teste físico
(Frente 5 + 1) expulsão pós-chefe; minimapa retrato; encontros consecutivos;
respiração scale (art.js: scale 1∓0,011/0,017×breathe = engordar/emagrecer);
Tamer 50–60% ficou pequeno; Companheiros em Opções; piso do salão melhorou
mas mundo sem imponência.

## 4. Problemas ainda não reproduzidos / a confirmar
Orientação de todos os monstros em batalha (poses ausentes declaradas);
escala por espécie; carinho por corpo; minimapa em paisagem (não é modo suportado).

## 5. Arquitetura proposta por sistema

### Frente 1 — Permanência pós-Draughen (causa auditada)
Causa: js/app.js endBattle() — vitória final grava leaveMsg e chama
leaveDungeon(leaveMsg) (linha ~1980), encerrando a expedição. claimCompletion
e recompensas já são idempotentes e separáveis da saída.
Proposta: vitória final NÃO gera leaveMsg; jogador permanece no salão,
recompensa resolvida na mesma transação, selo abre por FINAL_DEFEATED
(expedition.js já suporta), saída só voluntária (botão/portal), reentrada
preserva bossProgress/baús abertos. Derrota continua expulsando (fluxo atual).
Risco: estado da expedição "concluída" × explorável — separar status de
conclusão de permissão de permanência; testar retry/2 abas/reload.

### Frente 2 — Reconstrução visual
Direção: linguagem única gótica-real derivada de Draughen (paleta registrada:
armadura #1E222B, prata #7A7F88/#B8BEC7, ouro #B69658, azul núcleo #6CE5E8).
Templo como referência: tileset ortogonal completo (piso/parede/autotile/portas
com estados/escadas/coluna frontal/decor/chamas/trono), salão imponente com
aproximação. Peças isométricas existentes não servem à grade — redesenhar ou
descartar por decisão do proprietário. Lar/fundos alinhar à mesma linguagem.
Arte: um ambiente por vez, referência aprovada primeiro, folhas separadas,
sem descrever estilo ao Gemini (regra do proprietário).

### Frente 3 — Retrato exclusivo
Decisão: só vertical. Auditoria: nenhum @media landscape; minimapa canvas
210×150 horizontal escondido atrás de toggle = ilegível em retrato.
Proposta: layout retrato como único alvo (manifest orientation portrait como
reforço, não solução), minimapa redesenhado (ver abaixo), HUD/joystick/
Companheiros na zona do polegar, áreas seguras, testes 360×640 a 430×932.

### Minimapa novo
Sempre visível compacto no topo da exploração (não escondido), grade quadrada
proporcional ao andar, 3 estados (unknown vazio/escuro, discovered apagado,
visible aceso), jogador pulsante, escadas/baús/chefe só descobertos.
Expandir = overlay retrato grande ao tocar. Sem listeners duplicados
(registro único, lição v49.1).

### Frente 4 — Essência, escaneamento, invocação
Fluxo: batalha → ação Escanear (custa turno? DECISÃO) → progresso de essência
da espécie → estados desconhecida→descoberta→estudada→invocável→obtida →
invocação fora de batalha com chance → sucesso adiciona ao roster, falha
consome recurso? (DECISÃO) sem duplicar.
Dados sugeridos (save, aditivo):
essence: { [speciesId]: { progress, scans, state, attempts, obtained } }
variants preparadas: chave speciesId+variantId, variantId null = normal.
Compatível: campo novo opcional, normalize com default {}, roster atual intacto;
espécies já obtidas nascem "obtida".
Fórmula proposta (configurável por espécie/categoria, SEM percentuais finais):
chance = clamp(base + k×f(progresso), min, max), f côncava (retorno
decrescente: estudar mais ajuda, nunca garante). Exemplos ilustrativos a
calibrar em tabela de balanceamento para aprovação — nenhum número aqui é decisão.
Anti-exploit: rolagem dentro de transact com encounterId/token, sem re-rolar
em reload/2 abas; custo por tentativa a definir.
Variantes raras (shiny-like): arquitetura species+variant, nome próprio a
sugerir (ex.: "Eco", "Véu", "Umbral" — DECISÃO), arte própria não só paleta,
escaneamento/invocação próprios; probabilidades futuras.

### Frente 5 — Experiência
Encontros (auditado rules.js): pressão +8 normal/+12 perigoso por passo,
chance = min(30, 2+0,28×pressão)%, proteção pós-batalha só 4 passos.
Simulação mental: pressão 50 em ~6 passos → chance 16%/passo; média de
encontro a cada ~8–12 passos, consecutivos possíveis após 4 de proteção.
Proposta a calibrar: proteção maior, incremento menor, chance inicial menor,
piso de passos sem encontro — tabela simulada antes de aprovar.
Respiração: trocar scale por translação vertical sutil (bob 1–2px, proporção
intacta); carinho por tipo de corpo.
Escala: Tamer subir faixa (proposta 70–80% lar/masmorra — DECISÃO visual no
aparelho), criatura continua foco. Mapear poses ausentes por espécie antes
de prometer animação.
Companheiros: botão direto na barra principal retrato.

## 6. Dependências
Fase A independente. B depende de direção artística aprovada. C depende de B
parcial (escala/minimapa). D depende de roster/Companheiros (pronto) e de
decisões de custo/chance. E depende de D.

## 7. Estrutura de dados sugerida
essence{} aditivo; variantId opcional; nenhuma migração destrutiva;
expedition.status separado de permanência; minimapa sem dado novo
(discovered existente).

## 8. Compatibilidade de saves
Todos os campos novos opcionais com default; saves v49.1 e anteriores
carregam sem reset; bossProgress e baús preservados.

## 9. Fórmulas e balanceamento
Encontros e invocação: fórmulas acima, números só após tabela aprovada.

## 10. Plano de reconstrução visual
Templo primeiro (referência), depois lar/UI, monstros legados pixel um por vez
(ordem já combinada), ícones/fundos por último.

## 11. Assets necessários
Tileset templo completo; trono/arquitetura salão; minimapa (UI, sem arte nova
obrigatória); poses faltantes monstros; variantes futuras; essência/invocação
(ícones próprios, sem emoji).

## 12. Sequência recomendada
A Estabilização (permanência, baús trono acessíveis, minimapa retrato) →
B Mundo (direção, tileset, templo, lar) → C Experiência (encontros, escala,
animação, Companheiros na barra) → D Essência/invocação → E Variantes.
Cada fase: branch, testes, auditoria, publicação só com autorização.

## 13. Testes automatizados necessários
Permanência/reentrada/idempotência; minimapa estados; encontros simulados
(distribuição); essência progresso/chance/transação; saves antigos.

## 14. Testes físicos necessários
Motorola retrato: pós-chefe explorar baús, minimapa legível, joystick,
escala Tamer, frequência de encontros em 10 min de exploração.

## 15. Critérios de aceitação
Os das frentes 1–5 do documento do proprietário, por fase.

## 16. Decisões pendentes do proprietário
1. Escanear custa turno? 2. Invocação consome recurso? qual? 3. Múltiplas
cópias da espécie? 4. Nome das variantes. 5. Faixa de escala do Tamer.
6. Tabela de encontros. 7. Tabela de chances de invocação. 8. Peças
isométricas: redesenhar ou descartar. 9. Ordem de arte dos monstros legados.
10. Companheiros na barra: substitui qual botão?
