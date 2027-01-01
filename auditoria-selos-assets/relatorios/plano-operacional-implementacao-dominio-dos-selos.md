# Plano operacional Dominio dos Selos (Fase D.1 correcoes)
## Geometria fronteiras parede dupla
10 portas total: 6 verticais (fronteiras x27-28,55-56,83-84 em y21-23 superior
e y65-67 inferior) + 4 horizontais (y43-44 em x13-15,41-43,69-71,97-99).
Abertura 3 tiles atravessando as 2 celulas da fronteira; resto parede.
T-03 corrigido: 10 portas. Grafo 8 setores, 10 conexoes, ciclo externo,
2 atalhos verticais internos.
Tabela portas: setores conectados/coordenadas abertas/paredes adjacentes conforme acima.
## Persistencia regeneracao deterministica + deltas
Layout id/versao imutavel, hash de regeneracao identico; versao desconhecida nao
descarta; migracao save completo->delta; saves 21x15 preservados; backup por
versao com confirmacao por leitura, nunca sobrescrito silenciosamente;
validacao integridade; falha escrita/leitura/corrupcao sem perda; 2 abas lock.
Estados dinamicos: posicao, descoberta bitset, orientacao espelhos, 4 flags
simbolos, baus abertos, contador encontros - campo/formato/origem/atualizacao/
restauracao/validacao por estado. Grid/regioes estaticas fora do delta.
2-3KB e meta, medir com estados representativos.
## Assets
84 logicos utilizaveis 2o andar (81+3 v2); 3 dourados 3o andar; 87 arquivos fisicos.
v2 normalizacao: canvas multiplo 128, proporcao preservada, nearest-neighbor,
ancora centro-inferior, padding sem corte/deformacao, antes/depois visual.
Lacunas propostas sem declarar resolvidas: canal luminoso existente p/ curva/T,
icones minimapa em codigo, indicador espelho em codigo, identidade por composicao,
portas laterais/arcos 2 em vao 3 so apos prancha.
## Testes adicionais
10 portas/coordenadas, grafo 8/10, hash regeneracao, restauracao estados,
backup, falha escrita, versao desconhecida, v2 sem deformacao, prancha composicoes.
