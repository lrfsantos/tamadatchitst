# Umbra Pals — pranchas de auditoria dos assets pixel (v42/v43)

Para a auditora (ChatGPT): abra cada prancha `.svg` abaixo no GitHub — é uma
imagem visível (JPG embutido), não base64 solto. Cada célula tem número,
grupo/quadro e a chave exata do sprite no código. Fundo xadrez escuro =
transparência do sprite. Total: **358 sprites pixel**.

Onde procurar: repo `lrfsantos/tamadatchitst`, branch
`auditoria-assets-v42`, pasta `auditoria-assets-v42/`.
Jogo de teste: https://lrfsantos.github.io/tamadatchitst/
Relatório da v42: `RELATORIO-V42-PIXEL-PEDRA.md` na raiz da main do teste.

| Prancha | Conteúdo | Sprites |
|---|---|---:|
| `01-forma1-slime.svg` | Forma 1, slime bebê (50 animação + 4 poses + 6 turnaround) | 60 |
| `02-forma2-aprendiz.svg` | Forma 2, aprendiz (50 + 4 + 6) | 60 |
| `03-forma3-arquimago.svg` | Forma 3, arquimago (50 + 4 + 6) | 60 |
| `04-vigia-normal.svg` | Vigia Normal (50 + 4 + 6) | 60 |
| `05-vigia-rage-a.svg` | Vigia Rage, animações A | 38 |
| `06-vigia-rage-b.svg` | Vigia Rage, animações B | 38 |
| `07-vigia-rage-extra-transformacao.svg` | Rage poses/turnaround/referência (11) + transformação Normal→Rage (10) | 21 |
| `08-pedras-eclosoes.svg` | Spectral Mystical Stone (1) + eclosão especial (10) + eclosão genérica (10) | 21 |
| **Total** | | **358** |

Links diretos:
- https://github.com/lrfsantos/tamadatchitst/blob/auditoria-assets-v42/auditoria-assets-v42/01-forma1-slime.svg
- https://github.com/lrfsantos/tamadatchitst/blob/auditoria-assets-v42/auditoria-assets-v42/02-forma2-aprendiz.svg
- https://github.com/lrfsantos/tamadatchitst/blob/auditoria-assets-v42/auditoria-assets-v42/03-forma3-arquimago.svg
- https://github.com/lrfsantos/tamadatchitst/blob/auditoria-assets-v42/auditoria-assets-v42/04-vigia-normal.svg
- https://github.com/lrfsantos/tamadatchitst/blob/auditoria-assets-v42/auditoria-assets-v42/05-vigia-rage-a.svg
- https://github.com/lrfsantos/tamadatchitst/blob/auditoria-assets-v42/auditoria-assets-v42/06-vigia-rage-b.svg
- https://github.com/lrfsantos/tamadatchitst/blob/auditoria-assets-v42/auditoria-assets-v42/07-vigia-rage-extra-transformacao.svg
- https://github.com/lrfsantos/tamadatchitst/blob/auditoria-assets-v42/auditoria-assets-v42/08-pedras-eclosoes.svg

## Limpeza das artes antigas do Vigia (2026-12-30)

- Na main do teste não restam assets ilustrados do Vigia/guardião: os 6
  módulos `js/sprites-vigia-*.js` da v41 (PNG ilustrado, 4.059.356 bytes)
  foram sobrescritos na v42 pelos módulos pixel de mesmo nome
  (2.255.207 bytes nos correspondentes) — economia de 1.804.149 bytes
  (~1,8 MB) já na troca, conferido por cabeçalho/tamanho/referências.
- `tools/preview-vigia.html` e a galeria do jogo já usam os sprites pixel.
- `js/sprites.js` e `js/sprites-drive.js` são de outros monstros e foram
  mantidos. Principal `lrfsantos/tamadatchi` intocado.
- v43: só limpeza de comentário obsoleto em `js/vigia.js` + bump de
  versão/cache; nenhum comportamento mudou.
- Histórico ilustrado continua existindo fora do jogo, nas branches
  `integracao-vigia-chefe-v41` e `auditoria-artes-cripta-lume` (não pesam
  no Pages); apagar essas branches é decisão do diretor.
