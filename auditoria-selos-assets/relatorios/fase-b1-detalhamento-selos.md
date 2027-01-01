# Fase B.1 - Detalhamento Dominio dos Selos
## Planta tecnica proposta (112x88, setores 28x44)
Superior: Arquivo Real x0-27, Galeria Tapeçarias x28-55, Salao Espelhos x56-83,
Salao Cristais x84-111 (y0-43). Inferior: Camara Reliquias x0-27, Galeria Quatro
Simbolos x28-55, Patio Selos x56-83, Ala Guardioes x84-111 (y44-87).
Entrada: Patio Selos (70,86). Saida Santuario: Galeria Quatro Simbolos (42,45)
apos 4 simbolos. Portas 3 tiles nos eixos centrais de cada fronteira de setor
(ex. x=27/28 em y=21-23), percurso circular completo, atalhos verticais em
x=13,41,69,97. Zonas protegidas: Salao Espelhos, Patio, passagens.
Grafo: anel de 8 setores + 4 atalhos verticais, sem sala isolada.
## Arquitetura hibrida medida
Grid 9856 bytes; bitset discovered 1232 bytes (vs chaves texto atuais);
estruturas/entidades dezenas; save incremental por bitset base64 ~1,6KB;
render camera 9x7=63 tiles/frame, custo igual ao atual; minimapa zoom regiao;
assets preguicosos por area. Motorola: sem aumento de custo por frame esperado.
Compatibilidade: migracao discovered texto->bitset, save antigo sem campo = vazio.
## Circuito Espelhos matematica
Coordenadas tile, feixe 4 direcoes cardeais, espelho 2 orientacoes uteis (/ e \)
+ rotacao toque alterna; reflexao: N->E com /, N->W com \; parede encerra feixe;
receptor acende se feixe entra pelo lado frontal; 4 receptores = 4 simbolos;
persistencia flags idempotentes, reset manual so espelhos nao receptores.
Solucao demonstrativa: fonte (60,10) E, espelhos (66,10)/ (66,20)\ (76,20)/
(76,30)\ receptor (84,30). Coordenadas ilustrativas da especificacao.
## Encontros simulados (2000 runs, 5,714 passos/s)
Atual: 1min 32, 3min 96, 5min 161, 10min 322 encontros medios.
Proposta B: 14 / 43 / 71 / 143. AINDA ALTO: pressao acumula rapido demais;
recomendacao registrar que formula precisa incremento menor ou chance por
distancia, decisao do proprietario. Nao implementar.
## Assets
87 mapeados por setor (A piso/parede todos; B portas/arcos fronteiras;
C colunas patio/galerias; D canais patio/cristais; E espelhos/cristais/simbolos).
Lacunas: curva/T canal, transicoes, cantos internos, icones minimapa.
Sem arte nova. Riscos: encontros, minimapa, travessia.
