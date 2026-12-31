// Joystick virtual analógico — lógica pura (testável sem DOM).
// Movimento do jogo é por tile: segurar a seta repetia a cada 175ms,
// essa é a velocidade-base. Caminhada = Vbase, corrida = 1,5×Vbase,
// sem aceleração acumulada: velocidade deriva só do modo atual.
export const STEP_MS = 175;                    // Vbase: 1 tile / 175ms
export const WALK_TILES_PER_SEC = 1000 / STEP_MS;
export const RUN_MULTIPLIER = 1.5;
export const DEADZONE = 0.15;
export const RUN_ENTER = 0.70;
export const RUN_EXIT = 0.60;

export function joystickInput(prevMode, dx, dy, radius) {
  const d = Math.hypot(dx, dy);
  const dVisual = Math.min(d, radius);
  const r = radius > 0 ? dVisual / radius : 0;
  const dirX = d > 0 ? dx / d : 0, dirY = d > 0 ? dy / d : 0;
  let mode;
  if (r <= DEADZONE) mode = "neutro";
  else if (r >= RUN_ENTER) mode = "corrida";
  else if (prevMode === "corrida" && r > RUN_EXIT) mode = "corrida";
  else mode = "caminhada";
  // 8 direções: quantiza o ângulo; intermediárias caem na mais próxima
  let stepX = 0, stepY = 0;
  if (mode !== "neutro") {
    const oct = Math.round(Math.atan2(dirY, dirX) / (Math.PI / 4));
    stepX = Math.round(Math.cos(oct * Math.PI / 4));
    stepY = Math.round(Math.sin(oct * Math.PI / 4));
  }
  return { mode, r, dirX, dirY, knobX: dirX * dVisual, knobY: dirY * dVisual,
    stepX, stepY,
    speed: mode === "corrida" ? WALK_TILES_PER_SEC * RUN_MULTIPLIER
      : mode === "caminhada" ? WALK_TILES_PER_SEC : 0 };
}

// Colisão diagonal: diagonal só com os dois ortogonais + destino
// livres (sem cortar canto). Bloqueada por um eixo, desliza pelo eixo
// livre; destino bloqueado com ortogonais livres desliza pelo eixo
// dominante; ambos bloqueados para. isFree(dx,dy) testa o tile alvo.
export function resolveDiagonalStep(dx, dy, dirX, dirY, isFree) {
  if (!dx || !dy) return [dx, dy];
  const hFree = isFree(dx, 0), vFree = isFree(0, dy);
  if (hFree && vFree && isFree(dx, dy)) return [dx, dy];
  if (hFree && !vFree) return [dx, 0];
  if (vFree && !hFree) return [0, dy];
  if (hFree && vFree) return Math.abs(dirX) >= Math.abs(dirY) ? [dx, 0] : [0, dy];
  return [0, 0];
}

// Acumulador de distância: emite 1 passo por tile percorrido.
// O custo é do deslocamento EFETIVO, resolvido antes de cobrar:
// diagonal livre percorre √2 tiles (demora √2×, mesma velocidade
// final); diagonal bloqueada deslizando por um eixo é passo
// cardinal e custa 1; ambos os eixos bloqueados não emite passo
// nem acumula deslocamento pendente. resolve(dx,dy) devolve o
// passo efetivo na posição atual (reavaliado a cada passo, pois
// deslizar muda a posição). dt limitado evita salto pós-engasgo.
export class StepAccumulator {
  constructor() { this.dist = 0; this.last = null; }
  reset() { this.dist = 0; this.last = null; }
  update(nowMs, input, onStep, resolve = (dx, dy) => [dx, dy]) {
    if (this.last === null) { this.last = nowMs; return 0; }
    const dt = Math.min(Math.max(nowMs - this.last, 0), 100) / 1000;
    this.last = nowMs;
    if (!input || input.speed === 0) { this.dist = 0; return 0; }
    this.dist += input.speed * dt;
    let steps = 0;
    for (;;) {
      const [ex, ey] = resolve(input.stepX, input.stepY);
      if (!ex && !ey) { this.dist = 0; break; }
      const cost = Math.hypot(ex, ey);
      if (this.dist < cost) break;
      this.dist -= cost; steps++;
      onStep(ex, ey, input.mode === "corrida");
    }
    return steps;
  }
}
