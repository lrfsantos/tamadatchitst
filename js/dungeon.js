// Masmorra procedural + renderização 2.5D (paredes com altura, sombras, profundidade).
import { drawMonster, drawSprite, OW_BY_KIND, OW_BY_ENEMY } from "./art.js?v=10";

export const TILE = { WALL: 1, FLOOR: 0 };

export function generateDungeon(floor, rng = Math.random) {
  const W = 21, H = 15;
  const grid = Array.from({ length: H }, () => Array(W).fill(TILE.WALL));
  const rooms = [];
  const tries = 60;
  for (let i = 0; i < tries && rooms.length < 7; i++) {
    const rw = 3 + Math.floor(rng() * 4), rh = 3 + Math.floor(rng() * 3);
    const rx = 1 + Math.floor(rng() * (W - rw - 2));
    const ry = 1 + Math.floor(rng() * (H - rh - 2));
    if (rooms.some(r => rx < r.x + r.w + 1 && rx + rw + 1 > r.x && ry < r.y + r.h + 1 && ry + rh + 1 > r.y)) continue;
    rooms.push({ x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1) });
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) grid[y][x] = TILE.FLOOR;
  }
  // corredores em L ligando as salas em sequência (garante conectividade)
  for (let i = 1; i < rooms.length; i++) {
    let { cx: x, cy: y } = rooms[i - 1];
    const { cx: tx, cy: ty } = rooms[i];
    while (x !== tx) { grid[y][x] = TILE.FLOOR; x += Math.sign(tx - x); }
    while (y !== ty) { grid[y][x] = TILE.FLOOR; y += Math.sign(ty - y); }
    grid[y][x] = TILE.FLOOR;
  }
  const start = { x: rooms[0].cx, y: rooms[0].cy };
  // portal na sala mais distante do início
  const far = [...rooms].sort((a, b) =>
    (Math.abs(b.cx - start.x) + Math.abs(b.cy - start.y)) -
    (Math.abs(a.cx - start.x) + Math.abs(a.cy - start.y)))[0];
  const exit = { x: far.cx, y: far.cy };

  const freeTiles = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (grid[y][x] === TILE.FLOOR &&
        Math.abs(x - start.x) + Math.abs(y - start.y) > 3 &&
        !(x === exit.x && y === exit.y)) freeTiles.push({ x, y });
  }
  const pick = () => freeTiles.splice(Math.floor(rng() * freeTiles.length), 1)[0];
  const enemyCount = Math.min(4 + floor, 9);
  const enemies = [];
  for (let i = 0; i < enemyCount && freeTiles.length; i++) {
    const p = pick();
    enemies.push({ x: p.x, y: p.y, px: p.x, py: p.y, seed: rng() * 10, alive: true });
  }
  const chests = [];
  for (let i = 0; i < 3 && freeTiles.length; i++) {
    const p = pick();
    chests.push({ x: p.x, y: p.y, opened: false });
  }
  return { W, H, grid, start, exit, enemies, chests, floor };
}

export function isWalkable(d, x, y) {
  return x >= 0 && y >= 0 && x < d.W && y < d.H && d.grid[y][x] === TILE.FLOOR;
}

// Render 2.5D: chão em perspectiva leve, paredes extrudadas, entidades ordenadas por y.
export function drawDungeon(ctx, d, player, monsterArt, enemyArts, t) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.fillStyle = "#0d0b1a"; ctx.fillRect(0, 0, w, h);
  const tw = w / d.W, th = (h - 26) / d.H; // th menor que tw = achatamento 2.5D
  const wallH = th * 0.95;
  const X = x => x * tw, Y = y => 26 + y * th;

  // chão
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
    if (d.grid[y][x] !== TILE.FLOOR) continue;
    ctx.fillStyle = (x + y) % 2 ? "#4a4478" : "#403a6b";
    ctx.fillRect(X(x), Y(y), tw + 1, th + 1);
    ctx.strokeStyle = "rgba(190,180,255,.35)"; ctx.lineWidth = 1; ctx.strokeRect(X(x)+.5, Y(y)+.5, tw, th); ctx.fillStyle = "rgba(255,255,255,.10)";
    ctx.fillRect(X(x), Y(y), tw + 1, 2);
  }
  // portal de saída
  {
    const cx = X(d.exit.x) + tw / 2, cy = Y(d.exit.y) + th / 2;
    const pulse = 0.75 + 0.25 * Math.sin(t * 3);
    ctx.save();
    ctx.globalAlpha = 0.35 * pulse;
    ctx.fillStyle = "#3fd0c9";
    ctx.beginPath(); ctx.ellipse(cx, cy, tw * 0.62, th * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#3fd0c9"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy - wallH * 0.32, tw * 0.34, wallH * 0.52, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#bff5f1"; ctx.font = `700 ${Math.max(11, th * 0.42)}px system-ui`;
    ctx.textAlign = "center"; ctx.fillText("portal", cx, Y(d.exit.y) - 4);
    ctx.textAlign = "left";
  }
  // baús
  for (const ch of d.chests) {
    const cx = X(ch.x) + tw / 2, cy = Y(ch.y) + th * 0.72;
    if (!ch.opened && drawSprite(ctx, "ow_mimico", cx, cy + th * 0.28, th * 1.25, { t: t + ch.x, bob: th * 0.04 })) continue;
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath(); ctx.ellipse(cx, cy + 3, tw * 0.34, th * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ch.opened ? "#5a4a35" : "#8a5a2b";
    ctx.fillRect(cx - tw * 0.3, cy - th * 0.42, tw * 0.6, th * 0.44);
    ctx.fillStyle = ch.opened ? "#6e5a40" : "#a8743a";
    ctx.fillRect(cx - tw * 0.3, cy - th * 0.62, tw * 0.6, th * 0.24);
    if (!ch.opened) {
      ctx.fillStyle = "#f5c451";
      ctx.fillRect(cx - 3, cy - th * 0.46, 6, th * 0.3);
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + ch.x);
      ctx.fillText("✦", cx + tw * 0.22, cy - th * 0.66);
      ctx.globalAlpha = 1;
    }
  }

  // entidades + paredes ordenadas por linha (profundidade)
  const drawWallRow = y => {
    for (let x = 0; x < d.W; x++) {
      if (d.grid[y][x] !== TILE.WALL) continue;
      const front = y + 1 < d.H && d.grid[y + 1][x] === TILE.FLOOR;
      const px = X(x), py = Y(y);
      ctx.fillStyle = "#07060f"; ctx.fillRect(px, py, tw + 1, th + 1);
      if (front) {
        ctx.fillStyle = "#14102a"; ctx.fillRect(px, py + th - wallH, tw + 1, wallH); // face
        ctx.fillStyle = "#8f7fe8"; ctx.fillRect(px, py + th - wallH, tw + 1, 4);      // topo
        ctx.fillStyle = "rgba(0,0,0,.28)";
        ctx.fillRect(px, py + th - wallH * 0.45, tw + 1, 2);
        ctx.fillRect(px + ((x * 7) % 3) * tw / 3, py + th - wallH, 2, wallH);
      } else {
        ctx.fillStyle = "#0b0918"; ctx.fillRect(px, py, tw + 1, th + 1);
      }
    }
  };
  const entities = [];
  d.enemies.forEach((e, i) => { if (e.alive) entities.push({ y: e.py, draw: () => {
    const key = OW_BY_ENEMY[enemyArts[i].id] || OW_BY_KIND[enemyArts[i].kind];
    if (!drawSprite(ctx, key, X(e.px) + tw / 2, Y(e.py) + th * 0.98, th * 1.5, { t: t + e.seed, bob: th * 0.05 }))
      drawMonster(ctx, X(e.px) + tw / 2, Y(e.py) + th * 0.95, th * 1.55, { ...enemyArts[i], stage: 0, t: t + e.seed, mood: "ok" });
  } }); });
  entities.push({ y: player.py, draw: () => {
    // treinadorzinho (você) atrás do monstro
    const cx = X(player.px) + tw / 2, cy = Y(player.py) + th * 0.95;
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath(); ctx.ellipse(cx - tw * 0.34, cy, tw * 0.2, th * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f5c451";
    ctx.beginPath(); ctx.ellipse(cx - tw * 0.34, cy - th * 0.62, tw * 0.17, th * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f2c9a0";
    ctx.beginPath(); ctx.ellipse(cx - tw * 0.34, cy - th * 1.06, tw * 0.15, th * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2b2350";
    ctx.beginPath(); ctx.ellipse(cx - tw * 0.34, cy - th * 1.2, tw * 0.2, th * 0.1, 0, Math.PI, 0); ctx.fill();
    if (!drawSprite(ctx, OW_BY_KIND[monsterArt.kind], cx + tw * 0.14, cy, th * 1.65, { t, bob: th * 0.05 }))
      drawMonster(ctx, cx + tw * 0.14, cy, th * 1.7, { ...monsterArt, t, mood: "ok" });
  } });

  for (let y = 0; y < d.H; y++) {
    drawWallRow(y);
    for (const e of entities) if (Math.floor(e.y) === y) e.draw();
  }
  // vinheta de tocha ao redor do jogador
  const gx = X(player.px) + tw / 2, gy = Y(player.py) + th / 2;
  const grad = ctx.createRadialGradient(gx, gy, tw * 2.2, gx, gy, tw * 7.5);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(5,4,14,.72)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
}
