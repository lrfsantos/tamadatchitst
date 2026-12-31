# Inventário técnico de assets — V46 (Cripta do Lume)

Auditoria de 2026-12-30 sobre a base v45.1 (`e4057f6`). Fontes: módulos
do jogo, branch `auditoria-artes-cripta-lume` (pack ambiental, head
`32bf80a`), branch `auditoria-assets-v42` (pranchas, head `4eba4fd`),
`INVENTARIO-ASSETS-V44.md`. Nenhum asset foi removido ou substituído.

## 1. Assets no jogo (WebP data URI em módulos JS)

| Módulo | Sprites | Bytes do módulo | Carregamento | Uso |
|---|---:|---:|---|---|
| `js/sprites.js` | 66 | 824.211 | inicial | legado overworld/batalha, tiles ambientais (chão/parede/canto/porta/escadas/portal), ícones, fundos |
| `js/sprites-drive.js` | 64 | 1.112.697 | inicial | ângulos/poses dos 8 personagens do Drive |
| `js/sprites-vigia-forma1.js` | 60 | 535.223 | preguiçoso | linhagem forma 1 |
| `js/sprites-vigia-forma2.js` | 60 | 843.267 | preguiçoso | linhagem forma 2 |
| `js/sprites-vigia-forma3.js` | 60 | 1.040.651 | preguiçoso | linhagem forma 3 |
| `js/sprites-vigia-normal.js` + `-extra` | 60 | 777.868 | preguiçoso | Vigia Normal (50 animação + poses/turnaround) |
| `js/sprites-vigia-rage.js` + `-rage-b` + `-rage-extra` | 87 | 1.358.419 | preguiçoso | Vigia Rage (76 + poses/turnaround/referência) |
| `js/sprites-vigia-transformacao.js` | 10 | 118.920 | preguiçoso | transformação Normal→Rage |
| `js/sprites-vigia-pedra.js` | 1 | 16.684 | preguiçoso | Spectral Mystical Stone |
| `js/sprites-vigia-eclosao.js` | 10 | 179.204 | preguiçoso | eclosão especial |
| `js/sprites-pedra-generica.js` | 10 | 219.295 | preguiçoso | eclosão genérica |
| `js/sprites-cripta-ambiente.js` **(novo V46)** | 1 | 36.157 | preguiçoso (só no salão) | `tile_cripta_veios` 512×512, piso do salão do chefe |

Total pixel Vigia/linhagem/pedra: 358 sprites (pranchas numeradas na
branch `auditoria-assets-v42`, pasta `auditoria-assets-v42/`, 8 pranchas
SVG+JPG com a chave exata de cada sprite). Sprites com canal alfa;
dimensões típicas 100–233 px de largura, alturas de referência
128/144/160/224 conforme o pacote. Única duplicata exata conhecida:
`icon_food` = `icon_feed` (mesma arte, duas chaves; mantida por
compatibilidade de uso na UI).

Tiles ambientais existentes em `js/sprites.js`: `tile_floor_light`,
`tile_floor_dark`, `tile_wall_brick`, `tile_wall_stone`,
`tile_wall_corner`, `tile_door` (**não usado** — porta decorativa é
proibida; só entra onde houver passagem real com estado), 
`tile_stairs_up`, `tile_stairs_down`, `tile_portal`. Ícones de mapa:
não há conjunto próprio (marcadores de sala são texto no canvas).

## 2. Pack ambiental da Cripta (7 PNGs, branch de artes)

Originais byte a byte em `artes-novas/cripta-lume/*.png.b64.txt.partNNN`
na branch `auditoria-artes-cripta-lume` (33 partes); prancha visual
`PRANCHA-CRIPTA-LUME.svg` na mesma branch. Todos RGBA com fundo
transparente ao redor da peça. Inspeção visual feita na V46.

| Arquivo | Peça | Dimensões | Bytes | SHA-256 (início) | Integração |
|---|---|---:|---:|---|---|
| `1798603988966.png` | folha-tileset (pisos/paredes/portas/escadas/decor em miniatura) | 2304×1728 | 6.169.247 | `1fd38580` | não — peças sem grade/recorte nomeado; exige folha separada por peça |
| `1798604050229.png` | piso de pedra com veios luminosos | 2048×2048 | 4.012.622 | `f76dbdf0` | **SIM (V46)**: recorte interno (213,213)–(1835,1835), 512×512 WebP q82, 24.702 bytes, SHA-256 `d10c3108be4ea92230c4f3a1c51a7e1df7a28b5f91b01d1d0d4d9013b6eac88e`, módulo preguiçoso, piso do salão |
| `1798604057751.png` | plataforma isométrica com sarcófago, cristais e candelabros | 2048×2048 | 5.122.430 | `9973b086` | não — set piece isométrica fora da grade ortogonal; ocuparia o altar com colisão própria (decisão do proprietário) |
| `1798604058774.png` | parede com nicho, lanterna e coluna | 2048×2048 | 4.270.633 | `bcbe8a50` | não — peça frontal larga sem footprint definido; candidata a decor de parede norte com recorte próprio |
| `1798604058878.png` | escadaria isométrica com corrimão | 2048×2048 | 4.731.227 | `80212d1e` | não — isométrica; escadas do jogo são tiles ortogonais de 1 tile |
| `1798604059914.png` | arco-portal em parede de pedra | 2048×2048 | 4.192.087 | `cc3e0188` | não — abertura não alinha com a passagem de 1 tile do arco atual sem redesenho/recorte aprovado |
| `1798604136989.png` | portão selado duplo com runas | 2048×2048 | 5.120.652 | `86ecd2a4` | não — porta fechada sem mecânica de porta; só com estados aberto/fechado aprovados |

## 3. Recursos ausentes (não criados nesta etapa)

| Recurso | Onde seria usado | Formato necessário | Referência |
|---|---|---|---|
| Autotile de parede completo (retas/cantos/T/fim, frente e topo) | paredes dos 3 andares | tiles ortogonais 128×128 WebP transparente, grade nomeada | `tile_wall_brick/corner/stone` atuais + folha-tileset do pack |
| Portas com estados (fechada/aberta, 2 orientações) | passagens entre salas, se mecânica for aprovada | 128×192 por estado, footprint 1 tile | portão selado e arco-portal do pack |
| Coluna intacta isolada frontal | salão (8 colunas, hoje procedurais) | ~128×256 transparente, base = 1 tile | coluna da parede com nicho |
| Decoração ambiental (cristais, candelabro, sarcófago soltos) | salão e salas | peças isoladas transparentes com footprint declarado | plataforma/sarcófago do pack |
| Animação de chamas | candelabros/lanternas | folha 4–6 quadros, mesmo tamanho por quadro | chamas estáticas do pack |
| Ícones de mapa (descanso/tesouro/mistério/chefe/escada) | marcadores de sala | 64×64 legíveis sem texto | ícones próprios existentes |
| Fundo/cenário do salão (parede norte monumental) | atrás do Vigia | faixa larga transparente ou backdrop aprovado | parede com nicho + portão selado |
| Transições de piso e escadas ortogonais novas | andares 1–3 | tiles 128×128 combináveis com o piso de veios | piso de veios integrado |

Nenhum substituto genérico foi criado para os itens acima; a masmorra
segue com tiles existentes + piso de veios integrado.
