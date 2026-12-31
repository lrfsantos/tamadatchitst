# Joystick virtual analógico — implementação

Data: 2026-12-31. Executor: Muse. Branch
`correcao-v49-1-tamers-exploracao-templo`, sem merge, sem publicação,
principal intocado. Motorola/navegador real **não testados** (branch
não publicada).

## Assets e mapeamento

Arquivos enviados pelo proprietário, mapeados pela aparência:
- `joystick-base-normal`: plataforma circular de runas apagada (512×512)
- `joystick-base-pressed`: mesma plataforma com runas acesas (512×512)
- `joystick-knob-normal`: medalhão de gema roxa escuro (256×256)
- `joystick-knob-pressed`: medalhão de gema roxa claro/brilhante (256×256)

Os originais têm fundo quase opaco nos cantos; foi aplicada máscara
circular para transparência real, redimensionados (base 256, knob 160)
e embutidos como WebP em `js/sprites-joystick.js` (~34 KB). PNGs
processados em `art-processed/joystick/`.

## Diagnóstico da velocidade anterior

Não havia aceleração acumulada no código: segurar a seta repetia
`move()` a cada 175 ms após pausa de 300 ms. A sensação de aceleração
vinha da pausa inicial + repetição constante e da animação de corrida
por chamadas rápidas (<280 ms). Velocidade-base identificada:
**1 tile / 175 ms = 5,714 tiles/s**.

## Implementação

- `js/joystick.js` (lógica pura): deadzone 15%, caminhada até 0,70,
  corrida ≥0,70 com histerese (sai ≤0,60), direção normalizada,
  knob limitado ao raio útil, 8 direções quantizadas.
- `StepAccumulator`: velocidade deriva só do modo atual
  (caminhada 5,714 tiles/s; corrida 1,5× = 8,571 tiles/s), dt limitado
  a 100 ms, diagonal custa √2 tiles (mesma velocidade final).
- `js/app.js`: setas removidas da interface; joystick com Pointer
  Events, `pointerId` único, captura de ponteiro, cancelamento/
  blur/visibility zeram sem resíduo; fonte única (teclado ignorado
  enquanto joystick ativo); teclado WASD/setas preservado no desktop;
  diagonal não corta canto (vizinho ortogonal bloqueado → eixo
  dominante); colisões/bloqueios existentes intactos; animação de
  corrida só no modo corrida.
- `index.html`/`style.css`/`sw.js`: elemento do joystick, hint
  atualizado, precache dos módulos novos.

## Testes

Novo `tests/joystick.mjs`: limiares, histerese, knob limitado,
20 s simulados — caminhada 5,700 tiles/s, corrida 8,550 tiles/s,
diagonal 8,556 tiles/s (constantes, sem aceleração). Suíte completa
**23/23 verde** (harnesses antigos adaptados: movimento simulado via
teclado, já que as setas saíram).

## Limitações

- Movimento continua por tile (arquitetura existente): direções
  intermediárias quantizam para as 8 direções.
- Toque real, responsividade e sensação no Motorola não testados.
