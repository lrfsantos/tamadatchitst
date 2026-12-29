# Artes novas no Google Drive — inventário para auditoria (2026-12-29 tarde)

Não integrado ao jogo. Branch só de auditoria; main e principal intocados.

## O que mudou no Drive
- A pasta foi reorganizada em subpastas por personagem: bau, boneca_capuz, boneca_pano, cachorro_fogo, capuz_chifres, demonio_sombra, lanterna_flutuante, olho_flutuante (14:43 -03). Os arquivos antigos continuam os mesmos (mesmos nomes/tamanhos/datas de madrugada).
- Novidade real: `demonio_sombra/walking/` com 6 folhas de caminhada (14:10 -03).
- Atualização 15:48 -03: nova versão de `demonio_sombra_walk_34back.png` no Drive (1412339 bytes, sha256 673807a0872495ffd8d36425ce41d538df6f3e24fcb3aeaf0488130cee77fcd3), substituindo a de 14:10 (2115646 bytes, sha256 55d4ed4d046e5540cd01fd12f8315fecfa2bd5b657114523d93e33b174d7a25e). Hash diferente: é arquivo novo, não o já publicado.
- Pastas criadas vazias em demonio_sombra: `idle/`, `attacking/`, `combat/`, `interactions/` — estrutura preparada, sem arquivos ainda.

## Arquivos novos (originais baixados)
Cada folha: PNG 1344x756 RGBA, fundo transparente real (cantos alpha 0), 6 quadros de caminhada em fila horizontal na faixa central. Originais exatos nesta branch em `artes-novas/demonio_sombra/walking/<nome>.png.b64.txt` (base64; o conector GitHub só publica texto). Prévia visual em `AUDITORIA-ARTES-NOVAS-PREVIEW.html`.

| arquivo | tamanho bytes | sha256 | bbox alpha>10 |
|---|---:|---|---|
| demonio_sombra_walk_34back.png | 1412339 | 673807a0872495ffd8d36425ce41d538df6f3e24fcb3aeaf0488130cee77fcd3 | (49, 219, 1295, 548) |
| demonio_sombra_walk_34front.png | 2134366 | 19749e0f26a5ecc346a3e052ae0f6062dc1cd30afc3f05a478f7a21c1b5c88f4 | (45, 225, 1305, 558) |
| demonio_sombra_walk_back.png | 1489412 | ba664343bcd71613a4bae26dc566edf40a37946f61b76c8479f2f5cd927e2f58 | (39, 220, 1306, 566) |
| demonio_sombra_walk_front.png | 1519159 | b91a3f92c05156d4bbad005a000c65bcf1557ee59f9661d029ed0999fa46a414 | (38, 213, 1306, 546) |
| demonio_sombra_walk_left.png | 1416632 | 02b0c32076f814df7b9051252e823c0929b6d8019566d3d82dc6d1dc894e8d91 | (51, 232, 1302, 530) |
| demonio_sombra_walk_right.png | 1541345 | 6eab3a01e75a9ea4e599e67af29022092bfc64068261dd0ff830deaae2110411 | (53, 236, 1287, 533) |

Direções: front, back, left, right, 34front, 34back — 6 quadros cada, total 36 quadros.
Observações visuais: personagem consistente (chifres roxos, olhos laranja, cauda de fumaça, flutua sem pernas); perfil esquerdo e direito espelhados coerentes; em 34back um olho laranja espia em alguns quadros; quadros pequenos na folha (faixa útil ~1267x340), precisa recortar por quadro para integrar.

## Ainda faltando (sem mudança nesta leva)
- Poses feliz/dor/ataque/especial: capuz_chifres, cachorro_fogo, boneca_capuz, olho_flutuante (16).
- Walking/idle/attacking/combat/interactions dos outros 7 personagens; demonio_sombra só tem walking.
- Imperfeições já registradas antes seguem: remendos espelhados do cachorro, zíper do olho, bau_especial cortado, lanterna feliz/dor quase iguais.

## Pedido à auditora
Olhar as 6 folhas novas e dizer: aprovadas para integrar como animação de caminhada na exploração 2.5D? Algum quadro/direção precisa refazer antes?

## Atualização 15:57 -03 — demonio_sombra_especial.png
Nova versão no Drive (1359141 bytes, PNG 1344x756 RGBA, sha256 3fb8dd77a7616f0660d53610c838e16ff43932528572873ad35098d15d8600f5), diferente da antiga de 01:39 (2623382 bytes). Original exato em `artes-novas/demonio_sombra/especial/demonio_sombra_especial.png.b64.txt` (base64).
