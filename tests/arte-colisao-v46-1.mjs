// V46.1 — validação arte x colisão observando a RENDERIZAÇÃO REAL.
//
// Problema da V46: visualSolidTiles() comparava duas estruturas de
// dados (collision x conjunto derivado da própria collision). Isso não
// prova que drawDungeon() pinta pilares/viga/colunas onde a colisão
// está: um deslocamento só no desenho passaria despercebido.
//
// Abordagem A (instrumentação): executamos drawDungeon() de verdade
// com um contexto 2D gravador que registra cada operação (fillRect /
// strokeRect com estilo, já com transformações aplicadas). O
// validador compara a geometria GRAVADA com os tiles de colisão.
// Nenhum código de produção foi alterado para isto.
//
// Testes negativos: mutações só no ambiente de teste —
//  (a) dados do mapa que o renderer consome (arch.x/arch.y/coluna.x)
//      sem tocar na colisão, e vice-versa;
//  (b) mutação textual do renderer numa cópia temporária de js/
//      (deslocar a base do pilar / baixar a viga / deslocar o plinto),
//      provando que deslocamento só no desenho faz o validador falhar.
//
// Image stub: sem imagens carregadas, drawTexture/floorPattern caem
// nos fallbacks procedurais do próprio jogo (mesmo caminho de um
// navegador com sprite ainda carregando). Pilares, viga, colunas e
// altar são desenho procedural (fillRect/strokeRect), sem sprite.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateDesignedFloor, cameraFor, structureBlocks } from "../js/expedition.js";
import { drawDungeon, resetDungeonCamera, isWalkable } from "../js/dungeon.js";

globalThis.Image ??= class { constructor() { this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0; } };

let cases = 0;
const evidence = [];

/* ---------- contexto 2D gravador (transformações aplicadas) ---------- */
function recorder(w, h) {
  const ops = [];
  let m = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const ctx = { canvas: { width: w, height: h }, fillStyle: "#000", strokeStyle: "#000",
    lineWidth: 1, globalAlpha: 1, font: "", textAlign: "left", lineCap: "butt",
    imageSmoothingEnabled: true };
  const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  ctx.save = () => stack.push({ m: [...m], fillStyle: ctx.fillStyle, strokeStyle: ctx.strokeStyle, globalAlpha: ctx.globalAlpha });
  ctx.restore = () => { const s = stack.pop(); if (s) { m = s.m; ctx.fillStyle = s.fillStyle; ctx.strokeStyle = s.strokeStyle; ctx.globalAlpha = s.globalAlpha; } };
  ctx.translate = (x, y) => { m = [m[0], m[1], m[2], m[3], m[4] + m[0] * x + m[2] * y, m[5] + m[1] * x + m[3] * y]; };
  ctx.scale = (x, y) => { m = [m[0] * x, m[1] * x, m[2] * y, m[3] * y, m[4], m[5]]; };
  ctx.rotate = a => { const c = Math.cos(a), s = Math.sin(a);
    m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, -m[0] * s + m[2] * c, -m[1] * s + m[3] * c, m[4], m[5]]; };
  const rect = (op, x, y, w2, h2) => {
    const [x1, y1] = pt(x, y), [x2, y2] = pt(x + w2, y + h2);
    ops.push({ op, x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      style: op === "strokeRect" ? ctx.strokeStyle : ctx.fillStyle, alpha: ctx.globalAlpha });
  };
  ctx.fillRect = (x, y, w2, h2) => rect("fillRect", x, y, w2, h2);
  ctx.strokeRect = (x, y, w2, h2) => rect("strokeRect", x, y, w2, h2);
  ctx.rect = (x, y, w2, h2) => rect("rect", x, y, w2, h2);
  ctx.ellipse = (x, y, rx, ry) => { const [cx, cy] = pt(x, y);
    ops.push({ op: "ellipse", x: cx - rx, y: cy - ry, w: 2 * rx, h: 2 * ry, style: ctx.fillStyle, alpha: ctx.globalAlpha }); };
  ctx.arc = (x, y, r) => { const [cx, cy] = pt(x, y);
    ops.push({ op: "arc", x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, style: ctx.fillStyle, alpha: ctx.globalAlpha }); };
  ctx.fillText = (text, x, y) => ops.push({ op: "fillText", text, x, y, style: ctx.fillStyle });
  ctx.drawImage = (...a) => ops.push({ op: "drawImage", argc: a.length });
  ctx.createRadialGradient = () => ({ addColorStop() {} });
  ctx.createPattern = () => null;
  // qualquer outro método do canvas vira no-op registrado implicitamente
  const prox = new Proxy(ctx, { get: (t, k) => (k in t ? t[k] : () => {}) });
  return { ctx: prox, ops };
}

const MONSTER = { kind: "imp", colors: { body: "#2b2350", belly: "#4a3d8f", accent: "#f5c451", eye: "#ffd75e" }, stage: 0 };

function freshHall() {
  const d = generateDesignedFloor({ seed: 1, floor: 3 });
  d.discovered = [];
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) d.discovered.push(`${x},${y}`);
  return d;
}

function render(map, px, py, W = 900, H = 726, draw = drawDungeon, reset = resetDungeonCamera) {
  reset(); // câmera nasce no alvo: quadro determinístico
  const { ctx, ops } = recorder(W, H);
  draw(ctx, map, { x: px, y: py, px, py }, MONSTER, [], 0, "frente", {});
  const cam = cameraFor(map, px, py);
  const tw = W / cam.w, th = (H - 26) / cam.h, wallH = th * 0.95;
  return { ops, cam, tw, th, wallH, X: x => (x - cam.x) * tw, Y: y => 26 + (y - cam.y) * th };
}

/* ---------- validador: geometria gravada x colisão ---------- */
// Paleta arquitetônica opaca do arco/colunas em js/dungeon.js.
const SOLID = "#17142c", SHAFT = "#241d45", CAP = "#8f7fe8";
const near = (a, b, eps) => Math.abs(a - b) <= eps;

function validate(map, r) {
  const errors = [];
  const { ops, cam, tw, th, wallH, X, Y } = r;
  const eps = Math.max(0.6, tw * 0.01);
  const fills = ops.filter(o => o.op === "fillRect");
  const has = (style, x, y, w, h) => fills.some(o => o.style === style &&
    near(o.x, x, eps) && near(o.y, y, eps) && near(o.w, w, eps) && near(o.h, h, eps));
  const intersects = (o, x, y, w, h) =>
    o.x < x + w - eps && o.x + o.w > x + eps && o.y < y + h - eps && o.y + o.h > y + eps;
  const vx0 = Math.max(0, Math.floor(cam.x) - 1), vx1 = Math.min(map.W - 1, Math.ceil(cam.x + cam.w));
  const vy0 = Math.max(0, Math.floor(cam.y) - 1), vy1 = Math.min(map.H - 1, Math.ceil(cam.y + cam.h));
  const inView = (x, y) => x >= vx0 && x <= vx1 && y >= vy0 && y <= vy1;

  const arch = (map.structures || []).find(s => s.type === "arch");
  // Geometria esperada ancorada na COLISÃO e na passagem — nunca em
  // arch.x/arch.y, que são justamente o que o desenho consome e o que
  // as mutações deslocam.
  if (arch && arch.collision.length && inView(arch.passage.x, arch.passage.y)) {
    const archRow = arch.collision[0].y;
    const archLeft = Math.min(...arch.collision.map(c => c.x));
    // 5.1 pilares: base+fuste+capitel exatamente nos tiles de colisão
    for (const c of arch.collision) {
      if (!has(SOLID, X(c.x), Y(c.y), tw, th)) errors.push(`PILLAR_BASE_MISSING@${c.x},${c.y}`);
      if (!has(SHAFT, X(c.x) + tw * 0.08, Y(c.y) - wallH * 0.72, tw * 0.84, wallH * 0.72 + th * 0.82))
        errors.push(`PILLAR_SHAFT_MISSING@${c.x},${c.y}`);
      if (!has(CAP, X(c.x), Y(c.y) - wallH * 0.8, tw, Math.max(4, th * 0.14)))
        errors.push(`PILLAR_CAPITAL_MISSING@${c.x},${c.y}`);
      if (isWalkable(map, c.x, c.y)) errors.push(`PILLAR_COLLISION_OPEN@${c.x},${c.y}`);
    }
    // nenhuma base de pilar desenhada fora dos tiles de colisão
    for (const o of fills.filter(o => o.style === SOLID && near(o.w, tw, eps) && near(o.h, th, eps))) {
      const tx = Math.round(o.x / tw + cam.x), ty = Math.round((o.y - 26) / th + cam.y);
      if (!arch.collision.some(c => c.x === tx && c.y === ty)) errors.push(`EXTRA_PILLAR_BASE@${tx},${ty}`);
    }
    // 5.3 viga: acima da abertura, largura dos 3 tiles, sem colisão
    const beamY = Y(archRow) - wallH * 0.98;
    if (!has(SHAFT, X(archLeft), beamY, tw * 3, wallH * 0.2)) errors.push("BEAM_MISSING_OR_MOVED");
    if (beamY + wallH * 0.2 > Y(archRow) - wallH * 0.7) errors.push("BEAM_INTRUDES_PASSAGE");
    // 5.2 passagem central: livre de sólido opaco e sem colisão
    const p = arch.passage;
    const open = { x: X(p.x) + tw * 0.02, y: Y(archRow) - wallH * 0.7, w: tw * 0.96, h: wallH * 0.7 + th };
    for (const o of fills.filter(o => [SOLID, SHAFT, CAP].includes(o.style)))
      if (intersects(o, open.x, open.y, open.w, open.h))
        errors.push(`PASSAGE_BLOCKED_VISUAL:${o.style}@${Math.round(o.x)},${Math.round(o.y)} ${Math.round(o.w)}x${Math.round(o.h)}`);
    if (structureBlocks(map, p.x, p.y) || !isWalkable(map, p.x, p.y)) errors.push("PASSAGE_COLLISION");
  }

  // 5.4 colunas: plinto (tile inteiro) + fuste + capitel na colisão
  const columns = (map.structures || []).filter(s => s.type === "column");
  for (const s of columns) {
    if (!inView(s.x, s.y)) continue;
    for (const c of s.collision) {
      if (!has(SOLID, X(c.x), Y(c.y) + th * 0.72, tw, th * 0.28)) errors.push(`COLUMN_PLINTH_MISSING@${c.x},${c.y}`);
      if (!has(SHAFT, X(c.x) + tw * 0.18, Y(c.y) - wallH * 0.7, tw * 0.64, wallH * 0.7 + th * 0.9))
        errors.push(`COLUMN_SHAFT_MISSING@${c.x},${c.y}`);
      if (!has(CAP, X(c.x) + tw * 0.1, Y(c.y) - wallH * 0.78, tw * 0.8, Math.max(4, th * 0.14)))
        errors.push(`COLUMN_CAPITAL_MISSING@${c.x},${c.y}`);
      if (isWalkable(map, c.x, c.y)) errors.push(`COLUMN_COLLISION_OPEN@${c.x},${c.y}`);
    }
  }
  const columnTiles = new Set(columns.flatMap(s => s.collision.map(c => `${c.x},${c.y}`)));
  for (const o of fills.filter(o => o.style === SOLID && near(o.w, tw, eps) && near(o.h, th * 0.28, eps))) {
    const tx = Math.round(o.x / tw + cam.x), ty = Math.round((o.y - 26) / th + cam.y - 0.72);
    if (!columnTiles.has(`${tx},${ty}`)) errors.push(`EXTRA_COLUMN_PLINTH@${tx},${ty}`);
  }

  // 5.5 altar: incrustação plana (só moldura), sem sólido, atravessável
  if (map.bossHall && inView(map.bossHall.altar.x + 2, map.bossHall.altar.y + 1)) {
    const a = map.bossHall.altar;
    const strokes = ops.filter(o => o.op === "strokeRect");
    if (!strokes.some(o => o.style === "rgba(182,150,88,.9)" &&
        near(o.x, X(a.x) + 2, eps) && near(o.y, Y(a.y) + 2, eps) &&
        near(o.w, a.width * tw - 4, eps) && near(o.h, a.height * th - 4, eps)))
      errors.push("ALTAR_INLAY_MISSING_OR_MOVED");
    for (const o of fills.filter(o => [SOLID, SHAFT].includes(o.style)))
      if (intersects(o, X(a.x) + eps, Y(a.y) + eps, a.width * tw - 2 * eps, a.height * th - 2 * eps))
        errors.push(`ALTAR_OPAQUE_FILL:${o.style}@${Math.round(o.x)},${Math.round(o.y)}`);
    for (let y = a.y; y < a.y + a.height; y++) for (let x = a.x; x < a.x + a.width; x++)
      if (!isWalkable(map, x, y)) errors.push(`ALTAR_COLLISION@${x},${y}`);
  }
  return errors;
}

function expectValid(label, map, px, py, W, H) {
  const r = render(map, px, py, W, H);
  const errors = validate(map, r);
  cases++;
  assert.deepEqual(errors, [], `${label}: ${errors.join("; ")}`);
  evidence.push(`OK ${label} player=(${px},${py}) canvas=${W}x${H} cam=(${r.cam.x},${r.cam.y}) tile=${r.tw.toFixed(1)}x${r.th.toFixed(1)} ops=${r.ops.length}`);
  return r;
}
function expectInvalid(label, map, px, py, mustInclude, draw, reset) {
  const r = render(map, px, py, 900, 726, draw, reset);
  const errors = validate(map, r);
  cases++;
  assert.ok(errors.length > 0, `${label}: mutação NÃO detectada`);
  for (const code of mustInclude)
    assert.ok(errors.some(e => e.startsWith(code)), `${label}: esperado ${code}, obtido [${errors.join("; ")}]`);
  evidence.push(`MUTAÇÃO DETECTADA ${label} -> ${[...new Set(errors.map(e => e.split(/[@:]/)[0]))].join(", ")}`);
  return errors;
}

/* ---------- casos positivos: posições, oclusão e escalas ---------- */
{
  const d = freshHall();
  const arch = d.structures.find(s => s.type === "arch");
  assert.deepEqual([arch.x, arch.y, arch.collision, arch.passage],
    [9, 8, [{ x: 9, y: 8 }, { x: 11, y: 8 }], { x: 10, y: 8, w: 1, h: 2 }]);
  const r = expectValid("salão, jogador ao sul (viga na frente)", d, 10, 12, 900, 726);
  expectValid("salão, jogador na passagem (behind)", d, 10, 9, 900, 726);
  expectValid("salão, jogador ao norte (before)", d, 10, 5, 900, 726);
  expectValid("colunas oeste", d, 4, 4, 900, 726);
  expectValid("colunas leste", d, 16, 4, 900, 726);
  expectValid("escala metade", d, 10, 9, 450, 376);
  expectValid("escala não quadrada", d, 10, 9, 720, 500);
  expectValid("escala celular estreita", d, 10, 12, 360, 640);
  // evidência de coordenadas do quadro principal
  const archOps = r.ops.filter(o => o.op === "fillRect" && [SOLID, SHAFT, CAP].includes(o.style) &&
    o.x >= r.X(9) - 1 && o.x < r.X(12) && o.y < r.Y(9));
  evidence.push(`coordenadas arco (cam ${r.cam.x},${r.cam.y}; X(9)=${r.X(9)} X(10)=${r.X(10)} X(11)=${r.X(11)} Y(8)=${r.Y(8)}):`);
  for (const o of archOps)
    evidence.push(`  ${o.style} x=${o.x.toFixed(1)} y=${o.y.toFixed(1)} w=${o.w.toFixed(1)} h=${o.h.toFixed(1)}`);
  const bossTiles = Object.values(d.regions).filter(t => t === "boss_room").length;
  assert.equal(bossTiles, 137, "137 tiles boss_room preservados");
  cases++;
}

/* ---------- mutações de dados (só teste; colisão x desenho) ---------- */
const clone = d => structuredClone(d);
{
  // 1. pilar deslocado uma coluna (renderer lê arch.x; colisão fica)
  const d = clone(freshHall());
  d.structures.find(s => s.type === "arch").x += 1;
  expectInvalid("pilar +1 coluna", d, 10, 9, ["PILLAR_BASE_MISSING", "EXTRA_PILLAR_BASE"]);
}
{
  // 2. pilar deslocado uma linha
  const d = clone(freshHall());
  d.structures.find(s => s.type === "arch").y += 1;
  expectInvalid("pilar +1 linha", d, 10, 10, ["PILLAR_BASE_MISSING", "BEAM_MISSING_OR_MOVED"]);
}
{
  // 3. parede sólida desenhada na passagem central (sem colisão nova)
  const d = clone(freshHall());
  d.structures.push({ id: "mutacao-parede", type: "column", x: 10, y: 8, width: 1, height: 1,
    opaque: true, depth: 8, collision: [], passage: null, foreground: null, background: null });
  expectInvalid("parede na passagem", d, 10, 9, ["PASSAGE_BLOCKED_VISUAL", "EXTRA_COLUMN_PLINTH"]);
}
{
  // 4. viga dentro da abertura (arch.y+1 baixa viga+pilares; a viga
  //    não tem offset independente no renderer — ver mutação de código)
  const d = clone(freshHall());
  d.structures.find(s => s.type === "arch").y += 1;
  expectInvalid("viga na abertura", d, 10, 10, ["BEAM_MISSING_OR_MOVED", "PASSAGE_BLOCKED_VISUAL"]);
}
{
  // 5. coluna deslocada visualmente, colisão intacta
  const d = clone(freshHall());
  const col = d.structures.find(s => s.id === "coluna-7-5");
  col.x += 1;
  expectInvalid("coluna +1 coluna", d, 10, 5, ["COLUMN_PLINTH_MISSING", "EXTRA_COLUMN_PLINTH"]);
}
{
  // 6a. colisão do pilar deslocada, desenho intacto
  const d = clone(freshHall());
  d.structures.find(s => s.type === "arch").collision[0] = { x: 8, y: 8 };
  expectInvalid("colisão pilar -1 coluna", d, 10, 9, ["PILLAR_BASE_MISSING", "EXTRA_PILLAR_BASE"]);
}
{
  // 6b. colisão da coluna deslocada, desenho intacto
  const d = clone(freshHall());
  d.structures.find(s => s.id === "coluna-7-5").collision = [{ x: 6, y: 5 }];
  expectInvalid("colisão coluna -1 coluna", d, 10, 5, ["COLUMN_PLINTH_MISSING", "EXTRA_COLUMN_PLINTH"]);
}

/* ---------- mutações de código do renderer (cópia temporária) ---------- */
// Prova direta do critério essencial: deslocar SÓ o desenho em
// js/dungeon.js (sem tocar em dados/colisão) faz a validação falhar.
async function codeMutation(label, from, to, px, py, mustInclude) {
  const dir = mkdtempSync(join(tmpdir(), "umbra-v461-"));
  cpSync(new URL("../js/", import.meta.url), join(dir, "js"), { recursive: true });
  const file = join(dir, "js", "dungeon.js");
  const src = readFileSync(file, "utf8");
  assert.ok(src.includes(from), `${label}: trecho não encontrado no renderer`);
  writeFileSync(file, src.replace(from, to));
  const mod = await import(join(dir, "js", "dungeon.js"));
  expectInvalid(label, freshHall(), px, py, mustInclude, mod.drawDungeon, mod.resetDungeonCamera);
}
await codeMutation("código: base do pilar +1 coluna",
  'ctx.fillStyle="#17142c";ctx.fillRect(X(px),Y(arch.y),tw,th);',
  'ctx.fillStyle="#17142c";ctx.fillRect(X(px+1),Y(arch.y),tw,th);',
  10, 9, ["PILLAR_BASE_MISSING", "EXTRA_PILLAR_BASE", "PASSAGE_BLOCKED_VISUAL"]);
await codeMutation("código: viga baixada p/ abertura",
  'ctx.fillStyle="#241d45";ctx.fillRect(X(arch.x),Y(arch.y)-wallH*.98,tw*3,wallH*.2);',
  'ctx.fillStyle="#241d45";ctx.fillRect(X(arch.x),Y(arch.y)-wallH*.2,tw*3,wallH*.2);',
  10, 9, ["BEAM_MISSING_OR_MOVED", "PASSAGE_BLOCKED_VISUAL"]);
await codeMutation("código: plinto da coluna +1 coluna",
  'ctx.fillStyle="#17142c";ctx.fillRect(X(st.x),Y(st.y)+th*.72,tw,th*.28);',
  'ctx.fillStyle="#17142c";ctx.fillRect(X(st.x+1),Y(st.y)+th*.72,tw,th*.28);',
  10, 5, ["COLUMN_PLINTH_MISSING", "EXTRA_COLUMN_PLINTH"]);

console.log(evidence.join("\n"));
console.log(`ARTE-COLISAO-V46-1 OK — ${cases} casos (positivos, escalas, mutações de dados e de código)`);
