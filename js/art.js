import { SPRITES as BASE_SPRITES } from "./sprites.js?v=491";
import { DRIVE_SPRITES } from "./sprites-drive.js?v=491";
import { ENEMY_REGISTRY, LINE_REGISTRY, battleOrientation } from "./registry.js?v=491";
const SPRITES = { ...BASE_SPRITES, ...DRIVE_SPRITES };
// Registro preguiçoso (V46): módulos ambientais importados sob demanda
// entram no mesmo registro; chave nova invalida imagem/padrão em cache.
export function registerSprites(extra) {
  for (const [k, v] of Object.entries(extra || {})) {
    if (SPRITES[k] === v) continue;
    SPRITES[k] = v; delete imgCache[k];
    for (const ck of Object.keys(patternCache)) if (ck.startsWith(k + "@")) delete patternCache[ck];
    SPRITE_KEYS.add(k);
  }
}
// Arte procedural em canvas — sprites desenhados por código, designs originais.
// drawMonster(ctx, x, y, size, {kind, colors, stage, t, mood})
// x,y = centro da base (pés). size = altura aproximada. t = tempo p/ animação.

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function tri(ctx, x1, y1, x2, y2, x3, y3, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
}

export function drawMonster(ctx, x, y, size, m) {
  const { kind, colors: c, stage = 0, t = 0, mood = "ok", pose = null } = m;
  const s = size / 100;
  // animações por ação: brincar pula, treinar soca o ar, comer mastiga, banho balança
  let bounce = Math.sin(t * 3) * 3 * s;
  let tilt = 0;
  if (pose === "play") { bounce = -Math.abs(Math.sin(t * 7)) * 24 * s; tilt = Math.sin(t * 7) * 0.09; }
  if (pose === "train") { bounce = -Math.abs(Math.sin(t * 9)) * 7 * s; tilt = Math.sin(t * 9) * 0.06; }
  if (pose === "bath") { bounce = Math.sin(t * 6) * 4 * s; tilt = Math.sin(t * 6) * 0.07; }
  if (pose === "eat") bounce = Math.abs(Math.sin(t * 8)) * 4 * s;
  if (pose === "evolve") bounce = -Math.abs(Math.sin(t * 5)) * 12 * s;
  const blink = (t % 3.4) > 3.25;
  ctx.save();
  ctx.translate(x, y);
  // sombra no chão (encolhe quando pula)
  const air = Math.min(1, Math.abs(bounce) / (24 * s));
  ellipse(ctx, 0, 2 * s, 34 * s * (1 - air * 0.35), 8 * s, `rgba(0,0,0,${0.35 - air * 0.15})`);
  if (pose === "evolve") { // anel de luz da evolução
    ctx.strokeStyle = `rgba(245,196,81,${0.55 + 0.4 * Math.sin(t * 8)})`;
    ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.ellipse(0, -4 * s, (46 + Math.sin(t * 8) * 7) * s, 13 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,233,168,.8)"; ctx.lineWidth = 2.4 * s;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 44 * s, -52 * s + Math.sin(a) * 44 * s);
      ctx.lineTo(Math.cos(a) * 58 * s, -52 * s + Math.sin(a) * 58 * s);
      ctx.stroke();
    }
  }
  ctx.translate(0, bounce);
  ctx.rotate(tilt);

  const grown = 1 + stage * 0.16;
  ctx.scale(grown, grown);

  // caudas / asas atrás do corpo
  if (kind === "fox") {
    const tails = 1 + stage * 4;
    for (let i = 0; i < tails; i++) {
      const a = -0.9 + (tails === 1 ? 0.45 : (i / (tails - 1)) * 0.9);
      const tx = Math.sin(a) * 46 * s, ty = -34 * s - Math.cos(a) * 26 * s;
      ctx.strokeStyle = c.body; ctx.lineWidth = 13 * s; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(18 * s, -26 * s);
      ctx.quadraticCurveTo(40 * s, -30 * s, tx + 26 * s, ty); ctx.stroke();
      ellipse(ctx, tx + 26 * s, ty, 8 * s, 8 * s, c.accent);
    }
  }
  if (kind === "imp" && stage >= 2) { // asas de véu
    for (const dir of [-1, 1]) {
      ctx.fillStyle = c.belly;
      ctx.beginPath();
      ctx.moveTo(dir * 20 * s, -62 * s);
      ctx.quadraticCurveTo(dir * 78 * s, -96 * s, dir * 66 * s, -40 * s);
      ctx.quadraticCurveTo(dir * 52 * s, -58 * s, dir * 44 * s, -34 * s);
      ctx.quadraticCurveTo(dir * 34 * s, -52 * s, dir * 22 * s, -38 * s);
      ctx.closePath(); ctx.fill();
    }
  }
  if (kind === "doll" && stage >= 2) { // halo partido
    ctx.strokeStyle = c.accent; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.ellipse(0, -104 * s, 26 * s, 8 * s, -0.15, 0.3, Math.PI * 1.55); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(4 * s, -100 * s, 26 * s, 8 * s, -0.15, Math.PI * 1.7, Math.PI * 2.15); ctx.stroke();
  }

  // pernas / pés
  const step = Math.sin(t * 6) * 4 * s;
  ellipse(ctx, -15 * s, -4 * s + Math.max(0, step), 11 * s, 7 * s, c.body);
  ellipse(ctx, 15 * s, -4 * s + Math.max(0, -step), 11 * s, 7 * s, c.body);

  // corpo
  ellipse(ctx, 0, -38 * s, 30 * s, 34 * s, c.body);
  ellipse(ctx, 0, -30 * s, 19 * s, 23 * s, c.belly);

  // emblema no peito (coraçãozinho de sombra / botão)
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  const ey = -44 * s, r = 6.5 * s;
  ctx.moveTo(0, ey + r);
  ctx.bezierCurveTo(-r * 1.6, ey - r * 0.4, -r * 0.7, ey - r * 1.5, 0, ey - r * 0.5);
  ctx.bezierCurveTo(r * 0.7, ey - r * 1.5, r * 1.6, ey - r * 0.4, 0, ey + r);
  ctx.fill();

  // braços (pose muda o gesto: socos no treino, segurando comida, varrendo, comemorando)
  const wave = mood === "happy" || pose === "play" ? Math.sin(t * 10) * 10 * s : Math.sin(t * 3) * 4 * s;
  const up = mood === "happy" || pose === "play" || pose === "evolve" ? 16 * s : 0;
  let handL = [-40 * s, -30 * s - up - wave], handR = [40 * s, -30 * s - up + wave];
  if (pose === "train") { // socos alternados para a frente
    const p = Math.sin(t * 9);
    handL = [-38 * s, -52 * s - Math.max(0, p) * 14 * s];
    handR = [38 * s, -52 * s - Math.max(0, -p) * 14 * s];
  } else if (pose === "eat") { // mãozinhas segurando a comida perto da boca
    handL = [-13 * s, -62 * s]; handR = [13 * s, -62 * s];
  } else if (pose === "clean") { // segurando a vassoura, varrendo de um lado ao outro
    const sweep = Math.sin(t * 6) * 16 * s;
    handL = [-30 * s + sweep * 0.4, -44 * s]; handR = [6 * s + sweep, -34 * s];
  } else if (pose === "bath") { // esfregando a cabeça
    handL = [-30 * s, -92 * s + Math.sin(t * 8) * 5 * s];
    handR = [30 * s, -92 * s - Math.sin(t * 8) * 5 * s];
  }
  ctx.strokeStyle = c.body; ctx.lineWidth = 10 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-26 * s, -48 * s); ctx.lineTo(handL[0], handL[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(26 * s, -48 * s); ctx.lineTo(handR[0], handR[1]); ctx.stroke();
  // garrinhas
  ctx.strokeStyle = c.accent; ctx.lineWidth = 2.4 * s;
  for (const [hx, hy] of [handL, handR]) for (let i = -1; i <= 1; i++) {
    const dir = hx < 0 ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dir * 5 * s, hy + 6 * s + i * 3 * s); ctx.stroke();
  }
  if (pose === "clean") { // vassoura
    const sweep = Math.sin(t * 6) * 16 * s;
    ctx.strokeStyle = "#a9743f"; ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.moveTo(-30 * s + sweep * 0.4, -56 * s); ctx.lineTo(16 * s + sweep, -6 * s); ctx.stroke();
    ctx.fillStyle = "#f5c451";
    ctx.beginPath();
    ctx.moveTo(16 * s + sweep, -14 * s); ctx.lineTo(34 * s + sweep, 0); ctx.lineTo(2 * s + sweep, 0);
    ctx.closePath(); ctx.fill();
  }
  if (pose === "play") { // bolinha quicando ao lado
    const bx = 52 * s, by = -Math.abs(Math.sin(t * 7 + 1)) * 34 * s - 8 * s;
    ellipse(ctx, bx, by, 10 * s, 10 * s, "#ff7a9c");
    ellipse(ctx, bx - 3 * s, by - 3 * s, 3.4 * s, 3.4 * s, "#ffd3df");
  }

  // cabeça
  const hy = -82 * s;
  if (kind === "fox") {
    tri(ctx, -24 * s, hy - 8 * s, -30 * s, hy - 42 * s, -6 * s, hy - 22 * s, c.body);
    tri(ctx, 24 * s, hy - 8 * s, 30 * s, hy - 42 * s, 6 * s, hy - 22 * s, c.body);
    tri(ctx, -21 * s, hy - 14 * s, -25 * s, hy - 34 * s, -10 * s, hy - 20 * s, c.accent);
    tri(ctx, 21 * s, hy - 14 * s, 25 * s, hy - 34 * s, 10 * s, hy - 20 * s, c.accent);
  } else if (kind === "imp") {
    const horn = (14 + stage * 9) * s;
    tri(ctx, -20 * s, hy - 14 * s, -34 * s, hy - 14 * s - horn, -8 * s, hy - 24 * s, c.accent);
    tri(ctx, 20 * s, hy - 14 * s, 34 * s, hy - 14 * s - horn, 8 * s, hy - 24 * s, c.accent);
  } else if (kind === "doll") {
    // costura no topo + botão
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2.4 * s; ctx.setLineDash([5 * s, 4 * s]);
    ctx.beginPath(); ctx.arc(0, hy, 24 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.setLineDash([]);
    ellipse(ctx, 0, hy - 30 * s, 6 * s, 6 * s, c.accent);
  } else if (kind === "eye") {
    ctx.strokeStyle = c.body; ctx.lineWidth = 5 * s;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 11 * s, hy - 20 * s);
      ctx.quadraticCurveTo(i * 14 * s, hy - 40 * s, i * 17 * s, hy - 46 * s); ctx.stroke();
      ellipse(ctx, i * 17 * s, hy - 47 * s, 4 * s, 4 * s, c.accent);
    }
  }
  ellipse(ctx, 0, hy, 27 * s, 25 * s, c.body);
  if (kind === "fox") ellipse(ctx, 0, hy + 12 * s, 15 * s, 11 * s, c.belly); // focinho

  // olhos
  if (kind === "eye") {
    ellipse(ctx, 0, hy, 15 * s, 15 * s, "#fff");
    ellipse(ctx, Math.sin(t * 1.3) * 5 * s, hy, 7 * s, 7 * s, c.eye);
    ellipse(ctx, Math.sin(t * 1.3) * 5 * s, hy, 3.4 * s, 3.4 * s, "#0d0b1a");
  } else if (blink || mood === "sleep" || pose === "bath" || pose === "eat") {
    ctx.strokeStyle = c.eye; ctx.lineWidth = 3 * s; ctx.lineCap = "round";
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * 15 * s, hy - 2 * s); ctx.lineTo(dir * 5 * s, hy - 2 * s); ctx.stroke();
    }
  } else {
    for (const dir of [-1, 1]) {
      ellipse(ctx, dir * 10 * s, hy - 3 * s, 5.6 * s, 7 * s, c.eye);
      ellipse(ctx, dir * 10 * s, hy - 3 * s, 2.4 * s, 3.4 * s, "#0d0b1a");
      ellipse(ctx, dir * 8.4 * s, hy - 6 * s, 1.6 * s, 1.6 * s, "#fff");
    }
  }

  // boca
  ctx.strokeStyle = kind === "doll" || kind === "fox" ? c.accent : "#0d0b1a";
  ctx.lineWidth = 2.6 * s; ctx.lineCap = "round";
  ctx.beginPath();
  if (pose === "eat") { // boca abrindo e fechando, mastigando
    const open = 3 + Math.abs(Math.sin(t * 8)) * 6;
    ellipse(ctx, 0, hy + 10 * s, 7 * s, open * s, "#0d0b1a");
    ellipse(ctx, 0, hy + 13 * s, 4 * s, open * 0.45 * s, "#ff7a9c");
  }
  else if (pose === "train") { // boca de esforço
    ctx.arc(0, hy + 12 * s, 6 * s, 1.1 * Math.PI, 1.9 * Math.PI);
  }
  else if (mood === "happy" || pose === "play" || pose === "bath") ctx.arc(0, hy + 7 * s, 8 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood === "sad") ctx.arc(0, hy + 16 * s, 7 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === "sleep") { ellipse(ctx, 0, hy + 10 * s, 3.4 * s, 4.2 * s, "#0d0b1a"); }
  else ctx.arc(0, hy + 6 * s, 6 * s, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  // presinhas (imp/fox estágio 2+)
  if ((kind === "imp" || kind === "fox") && stage >= 1) {
    tri(ctx, -8 * s, hy + 10 * s, -5 * s, hy + 10 * s, -6.5 * s, hy + 16 * s, "#fff");
    tri(ctx, 8 * s, hy + 10 * s, 5 * s, hy + 10 * s, 6.5 * s, hy + 16 * s, "#fff");
  }
  // elementos da ação
  if (pose === "eat") { // comidinha nas mãos, diminuindo a cada mordida
    const bite = 1 - ((t * 0.55) % 1) * 0.55;
    ellipse(ctx, 0, -60 * s, 11 * s * bite, 10 * s * bite, "#ff6b6b");
    ellipse(ctx, -3.5 * s, -64 * s, 3 * s, 3 * s, "#ffb0b0");
    ctx.strokeStyle = "#5a3a1a"; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.moveTo(0, -68 * s); ctx.quadraticCurveTo(2 * s, -74 * s, 6 * s, -75 * s); ctx.stroke();
    ellipse(ctx, 8 * s, -74 * s, 5 * s, 2.6 * s, "#5fd68a");
  }
  if (pose === "bath") { // espuma na cabeça + bolhas subindo
    ctx.fillStyle = "rgba(255,255,255,.92)";
    for (const [fx, fy, fr] of [[-16, -104, 10], [0, -110, 12], [16, -104, 10], [-7, -100, 8], [8, -100, 8]])
      { ctx.beginPath(); ctx.arc(fx * s, fy * s, fr * s, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = "rgba(191,232,255,.9)"; ctx.lineWidth = 1.8 * s;
    for (let i = 0; i < 9; i++) {
      const bx = Math.sin(i * 2.4 + t * 1.5) * 42 * s;
      const by = -((t * 26 + i * 23) % 120) * s;
      ctx.beginPath(); ctx.arc(bx, by, (3.5 + (i % 3) * 1.8) * s, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (pose === "train") { // gotinhas de suor voando
    ctx.fillStyle = "#6fc3ff";
    for (let i = 0; i < 5; i++) {
      const a = t * 4 + i * 1.26;
      ellipse(ctx, Math.cos(a) * 38 * s, hy - 14 * s + Math.sin(a) * 12 * s, 2.6 * s, 3.6 * s, "#6fc3ff");
    }
  }
  if (pose === "clean" || pose === "bath") { // brilhinhos de limpo
    ctx.fillStyle = "#ffe9a8";
    for (let i = 0; i < 6; i++) {
      const a = t * 2.2 + i * 1.05;
      const px = Math.cos(a) * 44 * s, py = -58 * s + Math.sin(a) * 40 * s;
      const r = (2.6 + Math.abs(Math.sin(t * 5 + i)) * 2.6) * s;
      ctx.beginPath();
      ctx.moveTo(px, py - r); ctx.lineTo(px + r * 0.35, py - r * 0.35); ctx.lineTo(px + r, py);
      ctx.lineTo(px + r * 0.35, py + r * 0.35); ctx.lineTo(px, py + r); ctx.lineTo(px - r * 0.35, py + r * 0.35);
      ctx.lineTo(px - r, py); ctx.lineTo(px - r * 0.35, py - r * 0.35);
      ctx.closePath(); ctx.fill();
    }
  }
  if (mood === "sleep") {
    ctx.fillStyle = "#b9b0d9"; ctx.font = `700 ${16 * s}px system-ui`;
    ctx.fillText("z", 30 * s, hy - 22 * s + Math.sin(t * 2) * 3 * s);
    ctx.font = `700 ${22 * s}px system-ui`;
    ctx.fillText("Z", 42 * s, hy - 38 * s + Math.sin(t * 2 + 1) * 3 * s);
  }
  ctx.restore();
}

export function drawHomeScene(ctx, w, h, t) {
  const bg = spriteImg("home_bg");
  if (bg) { // fundo da artista: casinha, cidade estrelada e lua; quintal embaixo
    const sc = Math.max(w / bg.naturalWidth, h / bg.naturalHeight);
    const dw = bg.naturalWidth * sc, dh = bg.naturalHeight * sc;
    ctx.drawImage(bg, (w - dw) / 2, h - dh, dw, dh);
    return;
  }
  // cena desenhada num palco de referência e esticada para a tela real
  ctx.save();
  ctx.scale(w / 640, h / 480);
  w = 640; h = 480;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#241d4d"); sky.addColorStop(0.65, "#17142c"); sky.addColorStop(1, "#100d22");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  // estrelas
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 70; i++) {
    const x = (i * 137.5) % w, y = (i * 89.3) % (h * 0.55);
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 0.8 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // lua
  ellipse(ctx, w - 82, 66, 30, 30, "#f7ead0");
  ellipse(ctx, w - 96, 58, 26, 26, "#241d4d");
  // colinas e chão
  ctx.fillStyle = "#1e3a34";
  ctx.beginPath(); ctx.ellipse(w * 0.2, h + 40, w * 0.55, 130, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#27503f";
  ctx.beginPath(); ctx.ellipse(w * 0.85, h + 60, w * 0.55, 140, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#2f5f45"; ctx.fillRect(0, h - 58, w, 58);
  // casinha
  const hx = 54, hy = h - 58;
  ctx.fillStyle = "#4a3570"; ctx.fillRect(hx, hy - 86, 108, 86);
  tri(ctx, hx - 14, hy - 86, hx + 54, hy - 142, hx + 122, hy - 86, "#2b2350");
  ctx.fillStyle = "#ffd75e"; ctx.fillRect(hx + 16, hy - 66, 26, 26);
  ctx.fillStyle = "#33265e"; ctx.fillRect(hx + 62, hy - 58, 32, 58);
  ellipse(ctx, hx + 86, hy - 30, 3.4, 3.4, "#f5c451");
  // árvore torta com lanternas
  ctx.strokeStyle = "#2a1f3d"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(w - 92, h - 56); ctx.quadraticCurveTo(w - 104, h - 150, w - 70, h - 196); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(w - 92, h - 140); ctx.quadraticCurveTo(w - 140, h - 170, w - 168, h - 158); ctx.stroke();
  for (const [lx, ly] of [[w - 70, h - 196], [w - 168, h - 158], [w - 120, h - 182]]) {
    const glow = 0.6 + 0.4 * Math.sin(t * 2.4 + lx);
    ellipse(ctx, lx, ly + 14, 15, 15, `rgba(245,196,81,${0.22 * glow})`);
    ellipse(ctx, lx, ly + 14, 7, 9, "#f5c451");
  }
  // vaga-lumes
  ctx.fillStyle = "#ffe9a8";
  for (let i = 0; i < 14; i++) {
    const x = (i * 173 + Math.sin(t * 0.7 + i * 2) * 26 + w) % w;
    const y = h - 90 - ((i * 61) % 130) + Math.cos(t + i) * 8;
    ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.7 + i * 3));
    ellipse(ctx, x, y, 2.4, 2.4, "#ffe9a8");
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// Cocôzinho no chão do lar (limpar com o botão Limpar).
export function drawPoop(ctx, x, y, size, t = 0) {
  const s = size / 100;
  ellipse(ctx, x, y, 20 * s, 6 * s, "rgba(0,0,0,.3)");
  ellipse(ctx, x, y - 7 * s, 17 * s, 10 * s, "#7a4a21");
  ellipse(ctx, x, y - 16 * s, 12 * s, 9 * s, "#8f5a2a");
  ellipse(ctx, x + 2 * s, y - 24 * s, 7 * s, 7 * s, "#a9743f");
  // mosquinhas orbitando
  ctx.fillStyle = "#2b2350";
  for (let i = 0; i < 3; i++) {
    const a = t * 5 + i * 2.1;
    ellipse(ctx, x + Math.cos(a) * 24 * s, y - 26 * s + Math.sin(a * 1.7) * 7 * s, 2.4 * s, 2.4 * s, "#2b2350");
  }
}

/* ---------- sprites embutidos (folhas da outra IA) ---------- */
const imgCache = {};
function spriteImg(key) {
  if (!SPRITES[key]) return null;
  if (!imgCache[key]) { const im = new Image(); im.src = SPRITES[key]; imgCache[key] = im; }
  const im = imgCache[key];
  return im.complete && im.naturalWidth ? im : null;
}
// câmera dinâmica: criatura maior, fundo "menor" (sprite não bate no balão/VS)
export function bgScale(stage = 0) { return [1.0, 0.85, 0.7][stage] ?? 0.55; }
// desenha sprite ancorado nos pés (x,y), altura h; flip espelha; sombra elipse do canvas
// Regra de flutuação: só sobrenatural ou voando de asas abertas flutua
// (imp, olho, sombra, lanterna). Quem tem patas/pernas fica apoiado no chão.
export const FLOAT_KINDS = new Set(["imp", "eye", "blob"]);
export const FLOAT_ENEMIES = new Set(["olhudo", "sombriza", "gargulino"]);
export function iconUri(key) { return SPRITES[key] || null; }
export function drawSprite(ctx, key, x, y, h, { flip = false, t = 0, bob = 0, shadow = true, float = false, hurt = 0, breathe = 0, lean = 0, glow = null } = {}) {
  const im = spriteImg(key);
  if (!im) return false;
  const w = h * im.naturalWidth / im.naturalHeight;
  const lift = float ? h * 0.07 + Math.sin(t * 3) * bob : 0;
  const by = y - lift;
  ctx.save();
  if (shadow) ellipse(ctx, x, y + 2, w * (float ? 0.24 : 0.34), Math.max(3, h * 0.045),
    `rgba(0,0,0,${float ? 0.25 : 0.42})`);
  ctx.imageSmoothingEnabled = false; // pixel nítido
  // Respiração (idle vivo) e inclinação ancoradas nos pés: o sprite
  // nunca desliza do chão ao balançar, atacar ou receber carinho.
  if (breathe || lean) {
    const s = Math.sin(t * 2.4);
    ctx.translate(x, by);
    if (lean) ctx.rotate(lean);
    if (breathe) ctx.scale(1 - s * 0.011 * breathe, 1 + s * 0.017 * breathe);
    ctx.translate(-x, -by);
  }
  if (flip) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
  if (glow && !(hurt > 0)) {
    try { ctx.filter = `brightness(1.18) drop-shadow(0 0 ${Math.max(6, h * 0.09)}px ${glow})`; } catch {}
  }
  // Fallback de dor (pose "dor" faltante, ex.: olho): tremida forte,
  // achatamento e flash vermelho — nunca fica parado apanhando.
  if (hurt > 0) {
    const k = Math.min(1, hurt);
    ctx.translate(x + Math.sin(t * 55) * h * 0.05 * k, by);
    ctx.scale(1 + 0.13 * k, 1 - 0.16 * k);
    ctx.translate(-x, -by);
    try { ctx.filter = `brightness(${1 + 0.7 * k}) sepia(${0.85 * k}) hue-rotate(${-48 * k}deg) saturate(${1 + 2.2 * k})`; } catch {}
  }
  ctx.drawImage(im, x - w / 2, by - h, w, h);
  ctx.restore();
  return true;
}
export function drawArena(ctx, w, h) {
  const im = spriteImg("arena");
  if (!im) { drawHomeScene(ctx, w, h, 0); return; }
  // cover 16:9, chão no terço inferior
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
  ctx.drawImage(im, (w - dw) / 2, h - dh, dw, dh);
}
// Mapas derivados do registro central (js/registry.js) — fonte única
// de identidade. OW/BT legados de outra criatura não são mais usados.
export const SPRITE_KEYS = new Set(Object.keys(SPRITES));
export const OW_BY_KIND = Object.fromEntries(
  Object.values(LINE_REGISTRY).map(r => [r.kind, r.overworldSprite]));
export const OW_BY_ENEMY = Object.fromEntries(
  Object.values(ENEMY_REGISTRY).map(r => [r.id, r.overworldSprite]));
export const CHAR_BY_KIND = Object.fromEntries(
  Object.values(LINE_REGISTRY).map(r => [r.kind, r.char]));
export const CHAR_BY_ENEMY = Object.fromEntries(
  Object.values(ENEMY_REGISTRY).map(r => [r.id, r.char]));
export const DRIVE_CHARS = ["bau", "boneca_pano", "boneca_capuz", "cachorro_fogo", "capuz_chifres", "demonio_sombra", "lanterna", "olho"];
export function poseKey(char, pose) {
  if (!char) return null;
  const k = `pose_${char}_${pose}`;
  return SPRITES[k] ? k : `ang_${char}_frente34`;
}
export function angleKey(char, view) { return char ? `ang_${char}_${view}` : null; }
export const BT_BY_ENEMY = Object.fromEntries(
  Object.values(ENEMY_REGISTRY).map(r =>
    [r.id, [r.battleSprite, r.animations.attack || r.battleSprite]]));
// Decisão de orientação em batalha já conferida contra os sprites
// carregados: {key, flip, faces, facesAfter, fallback, limitation,
// notes} (registry.battleOrientation). key null = arte ausente ->
// placeholder neutro, nunca sprite de outro nem vista de costas.
export function battleDrawSpec(monster, animation = "idle", side = "right", opts = {}) {
  const spec = battleOrientation(monster, animation, side, opts);
  if (!spec) return null;
  if (!SPRITES[spec.key])
    return { ...spec, key: null, limitation: spec.limitation || `sprite ${spec.key} não carregado` };
  return spec;
}
export { battleOrientation };
// Placeholder neutro identificado: arte ausente nunca vira outro bicho.
export function drawPlaceholder(ctx, x, y, h, label) {
  ctx.save();
  ctx.fillStyle = "rgba(20,16,44,.85)";
  ctx.beginPath(); ctx.ellipse(x, y - h * 0.45, h * 0.3, h * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8f7fe8"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = `700 ${Math.max(12, h * 0.22)}px system-ui`;
  ctx.textAlign = "center"; ctx.fillText("?", x, y - h * 0.38);
  ctx.font = `600 ${Math.max(10, h * 0.11)}px system-ui`;
  ctx.fillText(label || "sem arte", x, y + 14);
  ctx.textAlign = "left"; ctx.restore();
  return true;
}

/* ---------- tiles da masmorra (texturas da IA de arte) ---------- */
export function tileImg(key) { return spriteImg(key); }
// textura recortada com deslocamento por seed (evita repetição idêntica)
export function drawTexture(ctx, key, x, y, w, h, seed = 0) {
  const im = spriteImg(key);
  if (!im) return false;
  const sw = im.naturalWidth * 0.55, sh = im.naturalHeight * 0.55;
  const sx = ((seed * 37) % 40) / 100 * im.naturalWidth;
  const sy = ((seed * 53) % 40) / 100 * im.naturalHeight;
  ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
  return true;
}
const patternCache = {};
// padrão repetível sem emenda: imagem espelhada 2x2
export function floorPattern(ctx, key, period) {
  const im = spriteImg(key);
  if (!im) return null;
  const p = Math.max(24, Math.round(period));
  const ck = key + "@" + p;
  if (patternCache[ck]) return patternCache[ck];
  const c = document.createElement("canvas");
  c.width = c.height = p * 2;
  const g = c.getContext("2d");
  for (const [dx, dy, fx, fy] of [[0,0,1,1],[p,0,-1,1],[0,p,1,-1],[p,p,-1,-1]]) {
    g.save(); g.translate(dx + (fx < 0 ? p : 0), dy + (fy < 0 ? p : 0)); g.scale(fx, fy);
    g.drawImage(im, 0, 0, p, p); g.restore();
  }
  const pat = ctx.createPattern(c, "repeat");
  patternCache[ck] = pat;
  return pat;
}
