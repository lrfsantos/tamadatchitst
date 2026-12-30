# Vigia do Santuário — pacote completo de artes aprovadas (2026-12-30)

Branch de artes: `auditoria-artes-cripta-lume`. Nada integrado ao jogo; main do teste e repositório principal intocados.

## Conteúdo: 157 sprites recortados, fundo transparente

- `artes-novas/vigia-completo/normal/animacao/` — 50 quadros (idle 4, walk 4, run 4, attack 5, hit 3, hurt 4, happy 4, affection 4, sleep 5, wake 4, victory 4, defeat 5). Corrige o recorte anterior, que trocava attack/hit.
- `artes-novas/vigia-completo/normal/turnaround/` — 6 ângulos.
- `artes-novas/vigia-completo/normal/poses/` — 4 poses individuais (neutral, defensive, energy concentration, victory), altura 512.
- `artes-novas/vigia-completo/rage/turnaround/` — 6 ângulos da versão corrompida aprovada (chifre quebrado mantido).
- `artes-novas/vigia-completo/rage/animacao-folha1/` — 30 quadros (idle breathing, floating hover, energy pulse; frente e três quartos).
- `artes-novas/vigia-completo/rage/animacao-folha2/` — 24 quadros (locomotion, dash, dodge, spectral glide).
- `artes-novas/vigia-completo/rage/animacao-folha3/` — 22 quadros (combat attack combo 6, rage burst 6, hit reaction 5, recovery 5).
- `artes-novas/vigia-completo/rage/poses/` — 4 poses individuais, altura 512.
- `artes-novas/vigia-completo/rage/ilustracao_aprovada.png.b64.txt` — ilustração Rage corrompida aprovada, recortada.
- `artes-novas/vigia-completo/transformacao/` — 10 quadros Normal → Rage.
- `artes-novas/vigia-completo/referencia-detalhes-paleta.jpg.b64.txt` — folha de detalhes e paleta da Forma Normal (referência, não sprite).
- `artes-novas/vigia-completo/manifest.json` — dimensões, bytes e SHA-256 de cada sprite.

Sprites de animação/turnaround/transformação: altura máxima 256 px. Total dos PNGs: 3035955 bytes.

## Formato no GitHub

O conector só publica texto: cada PNG está como `<nome>.png.b64.txt`. Decodificar o Base64 reproduz o PNG byte a byte (SHA-256 no manifest).

## Prévias (fundo escuro, para conferência visual)

- `PREVIA-VIGIA-COMPLETO-NORMAL.svg`
- `PREVIA-VIGIA-COMPLETO-RAGE.svg`
- `PREVIA-VIGIA-COMPLETO-POSES-TRANSFORMACAO.svg`

## Fontes aprovadas usadas

Folha de animação Normal, turnaround Normal, folha de detalhes/paleta, ilustração Rage corrompida, turnaround Rage forte, 3 folhas de animação Rage de corpo inteiro, sequência de transformação de 10 quadros e 8 poses individuais transparentes (4 Normal + 4 Rage), sempre na maior resolução enviada.

## Descartado (não publicado)

- Rage sutil inicial (substituído pela versão corrompida).
- Turnaround Rage fraco, quase Forma Normal com violeta (substituído pelo forte).
- Folha Rage pequena com metade vazia e folhas Rage com personagem cortado na cintura.
- Poses individuais com fundo preto (substituídas pelos PNGs transparentes em alta qualidade).
- Duplicadas em menor resolução de folhas, turnaround, detalhes, ilustração e transformação já incluídas na maior resolução.
