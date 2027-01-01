# Especificacao definitiva - Dominio dos Selos (Fase C, documental)
## Resumo/decisoes aprovadas
2o andar Templo Esquecido, 112x88, 8 setores 28x44 matriz 4x2, restaurar 4
simbolos libera Santuario Real; Draughen chefe 3o andar. Arquitetura hibrida,
encontros por distancia, espelhos / e \ toque alterna.
## Planta/coordenadas
Superior y0-43: Arquivo x0-27, Tapeçarias 28-55, Espelhos 56-83, Cristais 84-111.
Inferior y44-87: Reliquias 0-27, Quatro Simbolos 28-55, Patio 56-83, Guardioes 84-111.
Entrada (70,86) Patio, retorno mesmo portal; saida (42,45) bloqueada ate 4 simbolos.
Portas horizontais x27-28/55-56/83-84 y21-23 e y65-67; verticais y43-44
x13-15/41-43/69-71/97-99. Percurso circular, sem setor isolado. Zonas protegidas:
Espelhos, Patio, Quatro Simbolos, passagens.
## Setores/exploracao retrato
Cada setor identidade propria (arquivo, galerias, espelhos, cristais, reliquias,
simbolos, patio central referencia, guardioes); corredores largos, marcos visuais,
minimapa zoom regional retrato sem esconder jogo.
## Puzzle 4 simbolos - APROVADO: 4 circuitos independentes, qualquer ordem (detalhe C.1)
## Encontros
0,4%/passo elegivel apos 60 passos minimos; reinicia apos encontro; zona
protegida nao conta/sorteia; parado nao sorteia; transicao/teleporte nao conta;
sorteio unico por passo na transacao. Stats commit 99c68ab.
## Arquitetura/desempenho
Grid 9856 celulas, indice y*112+x, bitset 1232B, camera 9x7 culling, profundidade
Y empate objeto antes personagem, assets preguicosos por area, teste Motorola real.
## Persistencia/migracao
Antigo chaves "x,y"; novo bitset base64; validar coordenadas, ignorar invalidas,
backup antes, confirmar escrita antes descartar, idempotente, corrompido nao zera,
simbolos/baus flags idempotentes, posicao por andar.
## Assets
84+3 v2 mapeados por setor/funcao; lacunas transicoes/cantos internos/curva-T
canal/icones minimapa - avaliar montagem antes de pedir arte. Paleta Selos sem
ouro dominante. Tile 128, ancora centro-inferior, extensao sem colisao.
## Testes
Matriz 20 itens: conexoes, isolamento, portas/colisao, entrada/retorno, bloqueio
santuario, 4 simbolos, puzzle/reset, persistencia, duplicacao, encontros, zonas,
migracao, corrupcao, minimapa retrato, descoberta, profundidade, Motorola,
multi-aba, regressao Templo.
## Riscos/pendencias/checklist
Pendente: guardioes menores, lacunas arte. Circuitos: decisao A aprovada.
Implementacao futura em etapas pequenas auditaveis apos autorizacao expressa.
Nenhum codigo/mapa/asset/save alterado nesta fase.

## Fase C.1 - Quatro circuitos independentes (nomes provisorios)
Regras comuns / e \; toque alterna; qualquer ordem; persistencia individual;
contador derivado; saida (42,45) so com 4 ativos persistidos.
1. Simbolo do Arquivo (introdutorio, Arquivo Real): fonte (10,10) E, espelho
(18,10) \ -> S, receptor (18,18). 1 reflexao.
2. Simbolo da Reliquia (desvios, Camara Reliquias): fonte (10,60) E,
(18,60) \ S, (18,70) \ E, receptor (26,70). 2 reflexoes.
3. Simbolo do Guardiao (obstaculos, Ala Guardioes): fonte (95,60) W,
(90,60) / S, (90,70) \ E, (98,70) \ S, receptor (98,78). 3 reflexoes.
4. Simbolo do Vigia (complexo, Salao Espelhos): fonte (60,10) E,
(66,10) \ S, (66,20) \ E, (76,20) \ S, (76,30) / W, receptor (66,30). 4 reflexoes.
Todas validadas por simulacao independente. Orientacoes iniciais = opostas da
solucao em pelo menos 1 espelho por circuito. Falha: feixe em parede, sem punicao.
Feedback: linha azul, receptor acende, som, simbolo persiste na transacao.
Assets: espelhos/cristais/discos E existentes; lacuna nenhuma funcional.
Testes: solucao, parede, direcao errada, reload, ordens, 3+1, duplicacao, falha gravacao.

## Complementacao C.1 - estados iniciais e trajetos
Aprovado: 4 circuitos independentes (decisao A aprovada). Nomes provisorios.
1 Arquivo: espelho (18,10) inicial / solucao \; 1 interacao. Trajeto (10,10)->E
(18,10)->S (18,18) receptor aceita entrada vinda do norte (feixe sul).
2 Reliquia: (18,60) inicial / sol \; (18,70) inicial / sol \; 2 interacoes.
(10,60)->E (18,60)->S (18,70)->E (26,70) aceita feixe leste.
3 Guardiao: (90,60) inicial \ sol /; (90,70) inicial / sol \; (98,70) inicial /
sol \; 3 interacoes. (95,60)->W (90,60)->S (90,70)->E (98,70)->S (98,78)
aceita feixe sul. Obstaculos (93,65),(95,73),(88,75) fora dos segmentos da solucao.
4 Vigia: (66,10) /->\; (66,20) /->\; (76,20) /->\; (76,30) \->/; 4 interacoes.
(60,10)->E (66,10)->S (66,20)->E (76,20)->S (76,30)->W (66,30) aceita feixe oeste.
Testes: solucao ativa 1x; erro parede sem ativar; persistencia reload mantem;
duplicacao nao repete recompensa; 3 ativos saida fechada, 4o abre.


## Casos de teste individuais
T01 — Orientação incorreta
- Pré-condição: circuito ainda não resolvido, com todos os espelhos na orientação inicial especificada no documento.
- Ação: emitir o feixe sem tocar nos espelhos, mantendo a orientação inicial incorreta.
- Resultado esperado: o feixe segue a direção determinada pelas orientações atuais, não percorre o trajeto correto, não alcança validamente o receptor e não ativa o símbolo. Nenhuma recompensa ou progresso é registrado.
T02 feixe bloqueado | pre: obstaculo no caminho | acao: emitir | esperado: para na parede.
T03 receptor direcao errada | pre: feixe chega lado invalido | acao: emitir | esperado: nao ativa.
T04 — Solução individual dos quatro circuitos
- Pré-condição: quatro circuitos independentes ainda não resolvidos, cada um em seu estado inicial especificado.
- Ação: testar separadamente cada circuito, realizando exatamente o número de interações previsto:
  - Arquivo: 1 interação.
  - Relíquia: 2 interações.
  - Guardião: 3 interações.
  - Vigia: 4 interações.
- Resultado esperado: cada circuito, quando resolvido corretamente, ativa exclusivamente seu próprio símbolo uma única vez. O estado ativo é persistido. Resolver um circuito não ativa os outros três. Ao final dos quatro testes, os quatro símbolos devem estar ativos.
T05 persistencia recarga | pre: ativo salvo | acao: recarregar | esperado: continua ativo.
T06 falha gravacao | pre: gravar falha | acao: resolver | esperado: nao marca ativo, sem perda.
T07 tres simbolos | pre: 3 ativos | acao: tentar saida | esperado: bloqueada.
T08 quarto simbolo | pre: 3 ativos | acao: ativar 4o | esperado: saida desbloqueia.
T09 duplicacao | pre: ja ativo | acao: resolver de novo | esperado: sem recompensa duplicada.
