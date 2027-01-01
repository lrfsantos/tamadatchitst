# Fase B - Planejamento tecnico Dominio dos Selos 112x88
## 1 Arquitetura
Alternativas: (A) mapa integral 9856 tiles: simples, discovered/save grandes,
minimapa ilegivel em retrato, render so camera 9x7 mantem custo baixo; memoria
grid ~10KB, discovered ate 9856 chaves texto no save (risco real).
(B) setores/chunks 28x22 (16 setores): carrega setor atual+vizinhos, save por setor,
minimapa por setor; complexidade de fronteira/transicao.
(C) Hibrida RECOMENDADA: grid integral em memoria (barato), render por camera,
discovered como bitset compacto, minimapa com zoom por regiao, assets por modulo
preguicoso por area. Sem descarregar logica; travessia 112 tiles a 5,7 tiles/s
~20s ponta a ponta, encontros rebalanceados abaixo.
## 2 Planta conceitual (proposta, aguardando distribuicao do ChatGPT)
8 areas em grade 4x2 de setores 28x44: Arquivo Real, Galeria Tapeçarias,
Salao Espelhos, Patio Selos (centro), Ala Guardioes, Camara Reliquias,
Galeria Quatro Simbolos, Salao Cristais. Coordenadas propostas por setor,
conexoes por portas largas 3 tiles nos eixos centrais; grafo em anel com
atalhos, sem sala isolada. NAO implementar sem aprovacao da distribuicao.
## 3 Circuito dos Espelhos (proposta)
Objetivo: direcionar energia azul de cristal-fonte a 4 receptores (simbolos).
4 espelhos rotativos 45 graus (8 orientacoes, toque gira), feixe reto reflete
90 graus, feedback linha luminosa, erro = feixe em parede sem punicao,
sucesso por receptor persiste (flags idempotentes), reset manual da sala,
sem duplicar recompensa. Testes: cada orientacao, reload, sair/voltar.
## 4 Encontros
Atual: pressao +8/+12, chance min(30,2+0,28p)%, protecao 4 passos, media 8-12.
Proposta: +4/+6, chance min(18,1+0,18p)%, protecao 12 passos, zonas protegidas
(puzzle/espelhos/salas especiais/passagens), simulacao media ~22-30 passos.
Nao alterar sem aprovacao.
## 5 Progressao
Restaurar 4 simbolos libera Santuario Real; Draughen segue chefe do 3o andar.
Guardioes menores: sugestoes separadas, sem implementar.
## 6 Artes
Usar 84+3 v2. Necessidades apos planta: curva/T canal, transicoes piso,
cantos internos, icones minimapa - listar com funcao/local/dimensao antes de gerar.
## 7 Riscos/criterios
Save discovered, minimapa retrato, desempenho Motorola, travessia, fronteiras.
Aceitacao: testes Fase E + Motorola real. Sem implementacao nesta fase.
