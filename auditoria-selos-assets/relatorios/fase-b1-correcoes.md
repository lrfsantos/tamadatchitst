# Fase B.1 correcoes
## Planta/portas
Setores 28x44 matriz 4x2 preservados. Portas 3 tiles: horizontais em x=27-28,55-56,83-84
(y=21-23 superior, y=65-67 inferior); verticais y=43-44 em x=13-15,41-43,69-71,97-99.
Atalhos verticais = essas 4 conexoes. Percurso circular completo. Entrada (70,86)
Patio Selos, retorno 1o andar pelo mesmo portal; saida (42,45) Galeria Quatro
Simbolos bloqueada ate 4 simbolos ativos. Paredes continuas exceto portas listadas.
## Espelhos solucao validada por simulacao
Fonte (60,10) emite E. Espelhos: (66,10) \ E->S; (66,20) \ S->E; (76,20) \ E->S;
(76,30) / S->W; receptor (66,30) atingido. Regras: / N->E,E->N,S->W,W->S;
\ N->W,W->N,S->E,E->S. Apenas 2 orientacoes uteis p/ feixe cardeal; toque alterna
/ e \; incrementos 45 graus descartados por nao refletirem cardeal. Persistencia
individual dos 4 receptores, idempotente.
## Encontros 2000 runs (media/mediana/p90 por 1/3/5/10 min)
Atual: 40/122/203/406. Pressao menor: 5,6/17/29/59. Distancia (0,4%/passo apos
60 passos minimos): 1,1/3,4/5,5/11 - ATENDE meta 1-2/min. Hibrido: 3,2/9,8/16/33.
Recomendacao: distancia com intervalo minimo 60 passos + zonas protegidas.
Nao implementado.
## Save bitset
Antigo: discovered lista de chaves "x,y". Novo: bitset 112x88=1232 bytes base64.
Migracao: converter chaves validas, ignorar invalidas sem apagar original ate
confirmar escrita; save sem campo = vazio; corrupcao = manter backup e nao zerar.
Memoria: grid 9856B, bitset 1232B, entidades/estruturas dezenas de objetos,
save ~1,6KB base64. Render nao prova desempenho total; testar Motorola na Fase E.
