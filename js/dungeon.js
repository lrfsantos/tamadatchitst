// Masmorra procedural + renderização 2.5D (paredes com altura, sombras, profundidade).
import { cameraFor, smoothCamera, visibleTiles, tileVisibility, structureBlocks, occlusionState,
  buildMinimap, ensureThroneHall, syncThroneGate, chestLocked } from "./expedition.js?v=491";
// V49.1 minimapa: grade pura (expedition.js) + desenho compacto abaixo.
// A UI liga passando opts.minimapCtx p/ drawDungeon ou chamando
// drawMinimap(ctx,map,player,opts) / buildMinimap(map,player,opts).
export { buildMinimap, syncThroneGate };
import { drawMonster, drawSprite, drawTexture, floorPattern, tileImg, registerSprites, OW_BY_KIND, FLOAT_KINDS, CHAR_BY_KIND, angleKey } from "./art.js?v=491";
import { createVigiaAnimator, ensureVigiaSprites, vigiaIdleAnim, lineageFormForStage, lineageAnim } from "./vigia.js?v=491";
import { createTamerAnimator, tamerDirFromFacing, turnAnim, tamerBobPx } from "./tamer.js?v=491";
import { chestSpriteKey, chestCategory, CHEST_CATEGORIES } from "./baus.js?v=491";
import { evaluateSealCircuit, canUseSealExit } from "./selos-layout.js?v=491";

// Tocador próprio da exploração (independente do da batalha).
const bossAnimator = createVigiaAnimator();
const playerAnimator = createVigiaAnimator();
const tamerAnimator = createTamerAnimator();
let tamerPrevDir = null, tamerTurnUntil = 0, tamerTurnAnim = null;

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
  // Fase 1A: sem inimigos visíveis no mapa — encontros são aleatórios e
  // invisíveis (pressão em js/rules.js). O campo fica vazio por
  // compatibilidade com saves/serialização existentes.
  const enemies = [];
  const chests = [];
  for (let i = 0; i < 3 && freeTiles.length; i++) {
    const p = pick();
    chests.push({ x: p.x, y: p.y, opened: false, category: "comum", orientation: "frente" });
  }
  return { W, H, grid, start, exit, enemies, chests, floor };
}

export function isWalkable(d, x, y) {
  return x >= 0 && y >= 0 && x < d.W && y < d.H && d.grid[y][x] === TILE.FLOOR && !structureBlocks(d,x,y);
}
let camState=null, fogCache=null, fogComputations=0;
// V46: piso de veios da Cripta (pack aprovado) só baixa ao entrar num
// mapa com salão do chefe; até lá vale o piso/tinta existentes.
let ambientePromise=null;
export function ensureCriptaAmbiente(){
  if(!ambientePromise) ambientePromise=import("./sprites-cripta-ambiente.js?v=491")
    .then(m=>{ registerSprites(m.AMBIENTE_CRIPTA_SPRITES); return true; })
    .catch(()=>{ ambientePromise=null; return false; });
  return ambientePromise;
}
export const fogCacheStats=()=>({computations:fogComputations});
// Baús por raridade: sprites preguiçosos (48 quadros, ~370KB), só
// baixam ao desenhar a masmorra; até lá vale o baú procedural.
let bausPromise=null;
export function ensureBauSprites(){
  if(!bausPromise)bausPromise=import("./sprites-baus.js?v=491")
    .then(m=>{ registerSprites(m.BAU_SPRITES); return true; })
    .catch(()=>{ bausPromise=null; return false; });
  return bausPromise;
}
export function resetDungeonCamera(){camState=null;fogCache=null;}
let selosPromise = null;
export function ensureSealSprites() {
  if (!selosPromise) selosPromise = import("./sprites-selos.js?v=491")
    .then(m => { registerSprites(m.SELOS_SPRITES); return true; })
    .catch(() => { selosPromise = null; return false; });
  return selosPromise;
}
export function dungeonTileAt(canvas, clientX, clientY) {
  if (!canvas || !camState) return null;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const px = (clientX - rect.left) * canvas.width / rect.width;
  const py = (clientY - rect.top) * canvas.height / rect.height;
  const tw = canvas.width / camState.w;
  const th = (canvas.height - 26) / camState.h;
  if (py < 26 || px < 0 || py >= canvas.height) return null;
  const x = Math.floor(camState.x + px / tw);
  const y = Math.floor(camState.y + (py - 26) / th);
  return x >= 0 && y >= 0 && x < camState.w + camState.x && y < camState.h + camState.y
    ? { x, y } : null;
}
// Névoa: visibleTiles só recalcula quando mapa/posição lógica mudam,
// nunca a cada frame de animação.
function cachedVisible(d,x,y){
  if(fogCache&&fogCache.d===d&&fogCache.x===x&&fogCache.y===y)return fogCache.visible;
  fogComputations++; const visible=visibleTiles(d,x,y); fogCache={d,x,y,visible}; return visible;
}

/* V49.1 minimapa compacto num canvas qualquer (opcional): célula por
   tile a partir de buildMinimap(); desconhecido não revela nada,
   descoberto apagado, visível cheio. opts: {bossStatus,bossState,
   bossDefeated,visible} repassados p/ buildMinimap. */
const key = (x, y) => x + "," + y;
const MINIMAP_COLORS={unknown:"#05040e",wall:"#3a3468",floor:"#6b639e",
  "stairs-up":"#3fd0c9","stairs-down":"#3fd0c9",door:"#b69658",
  chest:"#f5c451","chest-opened":"#7a6a4a",boss:"#e5484d",player:"#ffffff"};
export function drawMinimap(ctx, map, player, opts = {}) {
  const mm = buildMinimap(map, player, opts);
  const w = ctx.canvas.width, h = ctx.canvas.height;
  const cell = Math.min(w / mm.W, h / mm.H);
  const ox = Math.floor((w - cell * mm.W) / 2), oy = Math.floor((h - cell * mm.H) / 2);
  ctx.save();
  ctx.fillStyle = "rgba(5,4,14,.92)"; ctx.fillRect(0, 0, w, h);
  for (const row of mm.cells) for (const c of row) {
    ctx.globalAlpha = c.visibility === "discovered" ? 0.5 : 1;
    ctx.fillStyle = MINIMAP_COLORS[c.kind] || MINIMAP_COLORS.unknown;
    ctx.fillRect(ox + c.x * cell, oy + c.y * cell, Math.max(1, cell - .5), Math.max(1, cell - .5));
  }
  ctx.restore();
  return mm;
}

// Render 2.5D: chão em perspectiva leve, paredes extrudadas, entidades ordenadas por y.
export function drawDungeon(ctx, d, player, monsterArt, enemyArts, t, facing = "frente", opts = {}) {
  // V49.1: salão ganha trono/selo/baús também em save antigo e o selo
  // abre quando a expedição já registra o chefe derrotado (pós
  // FINAL_DEFEATED); sem bossStatus, nada muda (selo continua travado).
  if (d.bossHall) { ensureThroneHall(d); if (opts.bossStatus) syncThroneGate(d, opts.bossStatus); }
  // Sala do chefe (andar 3 da Cripta): o centro é o Vigia, não portal.
  const bossRoom = (d.rooms || []).find(r => r.type === "boss") || null;
  const bossAlive = !!bossRoom && opts.bossStatus !== "defeated";
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.fillStyle = "#0d0b1a"; ctx.fillRect(0, 0, w, h);
  const targetCam = cameraFor(d, player.px, player.py);
  camState = smoothCamera(camState, targetCam, 0.22);
  // nunca mostrar fora do mapa
  camState.x=Math.max(0,Math.min(d.W-camState.w,camState.x));
  camState.y=Math.max(0,Math.min(d.H-camState.h,camState.y));
  const tw = w / camState.w, th = (h - 26) / camState.h;
  const wallH = th * 0.95;
  const X = x => (x-camState.x) * tw, Y = y => 26 + (y-camState.y) * th;
  const visible = cachedVisible(d, player.x, player.y);
  if (d.layoutId === "selos-floor2-v1") ensureSealSprites();
  // viewport: só tiles dentro do enquadramento (+1 de margem p/ paredes altas)
  const vx0=Math.max(0,Math.floor(camState.x)-1), vx1=Math.min(d.W-1,Math.ceil(camState.x+camState.w));
  const vy0=Math.max(0,Math.floor(camState.y)-1), vy1=Math.min(d.H-1,Math.ceil(camState.y+camState.h));
  const inView=(x,y)=>x>=vx0&&x<=vx1&&y>=vy0&&y<=vy1;

  // chão: textura de lajotas repetível (fallback procedural)
  const pat = floorPattern(ctx, "tile_floor_light", tw * 2.2);
  if (pat) {
    ctx.save(); ctx.beginPath();
    for (let y = vy0; y <= vy1; y++) for (let x = vx0; x <= vx1; x++)
      if (d.grid[y][x] === TILE.FLOOR) ctx.rect(X(x), Y(y), tw + 1, th + 1);
    ctx.clip(); ctx.fillStyle = pat; ctx.fillRect(0, 0, w, h); ctx.restore();
  }
  for (let y = vy0; y <= vy1; y++) for (let x = vx0; x <= vx1; x++) {
    if (d.grid[y][x] !== TILE.FLOOR) continue;
    if (!pat) { ctx.fillStyle = (x + y) % 2 ? "#4a4478" : "#403a6b"; ctx.fillRect(X(x), Y(y), tw + 1, th + 1); }
    // variação escura em alguns tiles (determinística)
    if ((x * 31 + y * 17) % 7 === 0) {
      ctx.save(); ctx.globalAlpha = 0.5;
      drawTexture(ctx, "tile_floor_dark", X(x), Y(y), tw + 1, th + 1, x * 3 + y);
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(20,16,44,.45)"; ctx.lineWidth = 1; ctx.strokeRect(X(x)+.5, Y(y)+.5, tw, th);
  }
  // Salão do chefe (V49.1): piso de MATERIAL ÚNICO opaco — textura de
  // veios integrada ao desenho do piso, alinhada à grade (origem no
  // canto do salão), sem segunda camada translúcida, sem eixo
  // luminoso e sem estrelas por cima. Só visual: colisão/mapa/
  // passagens/posições intactos. Sem a textura (carregando/falha),
  // pedra discreta opaca tile a tile, também alinhada à grade.
  if (d.bossHall) {
    ensureCriptaAmbiente();
    const bhall=d.bossHall;
    const veios=floorPattern(ctx,"tile_cripta_veios",tw*2);
    ctx.save();ctx.beginPath();
    ctx.rect(X(bhall.x),Y(bhall.y),bhall.width*tw,bhall.height*th);ctx.clip();
    if(veios){ ctx.translate(X(bhall.x),Y(bhall.y));
      ctx.fillStyle=veios;ctx.fillRect(0,0,bhall.width*tw,bhall.height*th); }
    else for(let yy=bhall.y;yy<bhall.y+bhall.height;yy++)
      for(let xx=bhall.x;xx<bhall.x+bhall.width;xx++){
        ctx.fillStyle=(xx+yy)%2?"#453e73":"#3f3870";
        ctx.fillRect(X(xx),Y(yy),tw+1,th+1); }
    ctx.restore();
    // grade discreta sobre o material único
    ctx.strokeStyle="rgba(20,16,44,.35)";ctx.lineWidth=1;
    for(let yy=bhall.y;yy<bhall.y+bhall.height;yy++)
      for(let xx=bhall.x;xx<bhall.x+bhall.width;xx++)
        ctx.strokeRect(X(xx)+.5,Y(yy)+.5,tw,th);
    // Marcos da aproximação ao trono: incrustação plana de latão no
    // piso (atravessável, sem brilho) emoldurando o caminho do arco
    // ao altar; braseros sólidos flanqueiam (desenhados por linha).
    if(bhall.approach){ const ap=bhall.approach.inlay;
      ctx.strokeStyle="rgba(182,150,88,.55)";ctx.lineWidth=2;
      ctx.strokeRect(X(ap.x)+3,Y(ap.y)+3,ap.width*tw-6,ap.height*th-6);
      ctx.strokeStyle="rgba(182,150,88,.3)";ctx.lineWidth=1;
      ctx.strokeRect(X(ap.x)+7,Y(ap.y)+7,ap.width*tw-14,ap.height*th-14); }
    // Altar = incrustação PLANA no piso (atravessável de propósito, o
    // jogador pisa no tile do chefe p/ iniciar a batalha): só moldura
    // fina e runas no chão, sem cara de plataforma sólida.
    ctx.strokeStyle="rgba(182,150,88,.9)";ctx.lineWidth=2;
    ctx.strokeRect(X(bhall.altar.x)+2,Y(bhall.altar.y)+2,bhall.altar.width*tw-4,bhall.altar.height*th-4);
    ctx.strokeStyle="rgba(108,229,232,.55)";ctx.lineWidth=1;
    ctx.strokeRect(X(bhall.altar.x)+6,Y(bhall.altar.y)+6,bhall.altar.width*tw-12,bhall.altar.height*th-12);
  }
  // Domínio dos Selos: feixes são calculados do estado atual dos espelhos
  // e desenhados somente nos tiles já visíveis; paredes continuam por cima.
  if (d.layoutId === "selos-floor2-v1") {
    for (const circuit of (d.circuits || [])) {
      const trace = evaluateSealCircuit(d, circuit.id);
      ctx.save();
      ctx.strokeStyle = d.symbols?.[circuit.symbol] ? "rgba(255,220,130,.95)" : "rgba(104,220,255,.88)";
      ctx.shadowColor = d.symbols?.[circuit.symbol] ? "#ffd66e" : "#62dfff";
      ctx.shadowBlur = Math.max(4, tw * 0.22);
      ctx.lineWidth = Math.max(2, tw * 0.075);
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (let i = 1; i < trace.path.length; i++) {
        const a = trace.path[i - 1], b = trace.path[i];
        if (!visible.has(key(a.x,a.y)) || !visible.has(key(b.x,b.y))) continue;
        ctx.beginPath();
        ctx.moveTo(X(a.x) + tw/2, Y(a.y) + th/2);
        ctx.lineTo(X(b.x) + tw/2, Y(b.y) + th/2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // escada de subida no início (entrada do andar)
  if(inView(d.start.x,d.start.y)) drawTexture(ctx, "tile_stairs_up", X(d.start.x) - tw * 0.12, Y(d.start.y) - th * 0.55, tw * 1.24, th * 1.6, 5);
  // portal de saída (nunca na sala do chefe: ali quem espera é o Vigia)
  if(!bossRoom && inView(d.exit.x,d.exit.y)) {
    const cx = X(d.exit.x) + tw / 2, cy = Y(d.exit.y) + th / 2;
    const locked = d.layoutId === "selos-floor2-v1" && !canUseSealExit(d);
    if (locked) {
      const medallion = tileImg("seal_medallion");
      ctx.save();
      ctx.globalAlpha = .9;
      if (medallion && medallion.complete && medallion.naturalWidth) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(medallion,cx-tw*.62,cy-th*.35,tw*1.24,th*.72);
      } else {
        ctx.fillStyle="rgba(20,16,44,.9)";
        ctx.beginPath();ctx.arc(cx,cy,tw*.38,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle="#8f7fe8";ctx.lineWidth=3;ctx.stroke();
      }
      ctx.restore();
      const count=Object.values(d.symbols||{}).filter(Boolean).length;
      ctx.fillStyle="#e8dcff";ctx.font=`700 ${Math.max(11,th*.4)}px system-ui`;
      ctx.textAlign="center";ctx.fillText(`SELOS ${count}/4`,cx,Y(d.exit.y)-4);
      ctx.textAlign="left";
    } else {
      const pulse = 0.75 + 0.25 * Math.sin(t * 3);
      ctx.save();
      ctx.globalAlpha = 0.35 * pulse;
      ctx.fillStyle = "#3fd0c9";
      ctx.beginPath(); ctx.ellipse(cx, cy, tw * 0.62, th * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawTexture(ctx, "tile_stairs_down", X(d.exit.x) - tw * 0.15, Y(d.exit.y) - th * 0.4, tw * 1.3, th * 1.45, 9);
      const pim = tileImg("tile_portal");
      if (pim) {
        const r = tw * 0.52 * pulse;
        ctx.save();
        ctx.beginPath(); ctx.ellipse(cx, cy - wallH * 0.3, r, r * 1.15, 0, 0, Math.PI * 2); ctx.clip();
        ctx.translate(cx, cy - wallH * 0.3); ctx.rotate(t * 0.35);
        ctx.drawImage(pim, -r * 1.25, -r * 1.25, r * 2.5, r * 2.5);
        ctx.restore();
        ctx.strokeStyle = "rgba(120,220,255,.85)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy - wallH * 0.3, r, r * 1.15, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.strokeStyle = "#3fd0c9"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(cx, cy - wallH * 0.32, tw * 0.34, wallH * 0.52, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = "#bff5f1"; ctx.font = `700 ${Math.max(11, th * 0.42)}px system-ui`;
      ctx.textAlign = "center"; ctx.fillText("portal", cx, Y(d.exit.y) - 4);
      ctx.textAlign = "left";
    }
  }
  // baús de ITEM: baú clássico de madeira (sem olhos/dentes/pernas —
  // esse é o baú MONSTRO, personagem próprio, nunca usado aqui).
  // Fechado: brilho e cadeado dourado. Abrindo: tampa gira e sai luz.
  // Aberto: tampa aberta, interior escuro e apagado, sem brilho —
  // claramente não interagível mais.
  for (const ch of d.chests) { if(!inView(ch.x,ch.y)) continue;
    const cx = X(ch.x) + tw / 2, base = Y(ch.y) + th * 0.92;
    const bw = tw * 0.78, bh2 = th * 0.62;
    const openP = !ch.opened ? 0
      : ch.openedAt ? Math.min(1, (Date.now() - ch.openedAt) / 650) : 1;
    const ease = 1 - (1 - openP) ** 3;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.beginPath(); ctx.ellipse(cx, base + 2, bw * 0.52, th * 0.14, 0, 0, Math.PI * 2); ctx.fill();
    if (openP > 0 && openP < 1) { // clarão da abertura
      ctx.globalAlpha = 0.55 * Math.sin(openP * Math.PI);
      ctx.fillStyle = "#ffe9a3";
      ctx.beginPath(); ctx.ellipse(cx, base - bh2, bw * (0.4 + openP * 0.7), th * (0.3 + openP * 0.6), 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ensureBauSprites();
    const bauImg = tileImg(chestSpriteKey(ch, openP >= 0.5));
    if (bauImg && bauImg.complete && bauImg.naturalWidth) {
      const dw = tw * 0.92, dh = dw; // canvas 128x128, base alinhada
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = ch.opened && openP >= 1 ? 0.82 : 1;
      ctx.drawImage(bauImg, cx - dw / 2, base + th * 0.06 - dh, dw, dh);
      ctx.globalAlpha = 1;
      if (!ch.opened) {
        ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 3 + ch.x));
        ctx.fillStyle = CHEST_CATEGORIES[chestCategory(ch)].glow;
        ctx.font = `${Math.max(12, th * 0.5)}px system-ui`;
        ctx.textAlign = "center";
        ctx.fillText("✦", cx + bw * 0.42, base - bh2 * 1.02 + Math.sin(t * 4 + ch.x) * 2);
        ctx.textAlign = "left"; ctx.globalAlpha = 1;
      }
      if (chestLocked(d, ch)) {
        ctx.fillStyle = "rgba(108,229,232,.28)";
        ctx.fillRect(cx - bw / 2 - 2, base - bh2 * 1.05, bw + 4, bh2 * 1.05);
        ctx.fillStyle = "rgba(108,229,232,.85)";
        for (const fx of [-0.32, 0, 0.32]) ctx.fillRect(cx + bw * fx - 1.5, base - bh2 * 1.05, 3, bh2 * 1.05);
      }
      ctx.restore();
      continue;
    }
    // corpo (fallback procedural enquanto o sprite baixa)
    ctx.fillStyle = ch.opened ? "#4c3a26" : "#7a4a21";
    ctx.fillRect(cx - bw / 2, base - bh2 * 0.62, bw, bh2 * 0.62);
    ctx.fillStyle = ch.opened ? "#5d4830" : "#96602c";
    ctx.fillRect(cx - bw / 2, base - bh2 * 0.62, bw, bh2 * 0.16);
    ctx.strokeStyle = "rgba(30,18,8,.8)"; ctx.lineWidth = 2;
    ctx.strokeRect(cx - bw / 2, base - bh2 * 0.62, bw, bh2 * 0.62);
    // cintas de metal
    ctx.fillStyle = ch.opened ? "#6b6f7a" : "#9aa3b5";
    ctx.fillRect(cx - bw * 0.34, base - bh2 * 0.62, bw * 0.09, bh2 * 0.62);
    ctx.fillRect(cx + bw * 0.25, base - bh2 * 0.62, bw * 0.09, bh2 * 0.62);
    // interior escuro quando aberto
    if (openP > 0.05) {
      ctx.fillStyle = "#17100a";
      ctx.fillRect(cx - bw / 2 + 3, base - bh2 * 0.62, bw - 6, bh2 * 0.2 * ease);
    }
    // tampa: gira para trás conforme openP
    ctx.save();
    ctx.translate(cx - bw / 2, base - bh2 * 0.62);
    ctx.rotate(-ease * 1.85);
    ctx.fillStyle = ch.opened ? "#5d4830" : "#a8743a";
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -bh2 * 0.3);
    ctx.quadraticCurveTo(bw / 2, -bh2 * 0.52, bw, -bh2 * 0.3);
    ctx.lineTo(bw, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(30,18,8,.8)"; ctx.stroke();
    ctx.fillStyle = ch.opened ? "#6b6f7a" : "#9aa3b5";
    ctx.fillRect(bw * 0.16, -bh2 * 0.42, bw * 0.09, bh2 * 0.42);
    ctx.fillRect(bw * 0.75, -bh2 * 0.42, bw * 0.09, bh2 * 0.42);
    ctx.restore();
    if (!ch.opened) {
      // cadeado dourado + brilho: sinal de interagível
      ctx.fillStyle = "#f5c451";
      ctx.fillRect(cx - bw * 0.09, base - bh2 * 0.72, bw * 0.18, bh2 * 0.3);
      ctx.fillStyle = "#8a5a00";
      ctx.beginPath(); ctx.arc(cx, base - bh2 * 0.58, bw * 0.045, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 3 + ch.x));
      ctx.fillStyle = "#ffe9a3"; ctx.font = `${Math.max(12, th * 0.5)}px system-ui`;
      ctx.textAlign = "center";
      ctx.fillText("✦", cx + bw * 0.42, base - bh2 * 1.02 + Math.sin(t * 4 + ch.x) * 2);
      ctx.textAlign = "left"; ctx.globalAlpha = 1;
    }
    if (chestLocked(d, ch)) {
      // Baú atrás do trono selado até FINAL_DEFEATED: barras espectrais
      // sobre o baú (o tile também está bloqueado pelo selo).
      ctx.fillStyle = "rgba(108,229,232,.28)";
      ctx.fillRect(cx - bw / 2 - 2, base - bh2 * 1.05, bw + 4, bh2 * 1.05);
      ctx.fillStyle = "rgba(108,229,232,.85)";
      for (const fx of [-0.32, 0, 0.32]) ctx.fillRect(cx + bw * fx - 1.5, base - bh2 * 1.05, 3, bh2 * 1.05);
    }
    ctx.restore();
  }

  // entidades + paredes ordenadas por linha (profundidade)
  const drawWallRow = y => {
    for (let x = vx0; x <= vx1; x++) {
      if (d.grid[y][x] !== TILE.WALL) continue;
      const front = y + 1 < d.H && d.grid[y + 1][x] === TILE.FLOOR;
      const px = X(x), py = Y(y);
      ctx.fillStyle = "#07060f"; ctx.fillRect(px, py, tw + 1, th + 1);
      if (front) {
        const sideOpen = (x > 0 && d.grid[y][x - 1] === TILE.FLOOR) || (x + 1 < d.W && d.grid[y][x + 1] === TILE.FLOOR);
        // face: tijolo (canto 2.5D nas quinas), topo claro de pedra
        if (!drawTexture(ctx, sideOpen ? "tile_wall_corner" : "tile_wall_brick", px, py + th - wallH, tw + 1, wallH, x * 5 + y * 11)) {
          ctx.fillStyle = "#14102a"; ctx.fillRect(px, py + th - wallH, tw + 1, wallH);
        }
        ctx.fillStyle = "rgba(8,6,20,.18)"; ctx.fillRect(px, py + th - wallH, tw + 1, wallH);
        if (!drawTexture(ctx, "tile_floor_light", px, py + th - wallH, tw + 1, Math.max(4, th * 0.16), x + y)) {
          ctx.fillStyle = "#8f7fe8"; ctx.fillRect(px, py + th - wallH, tw + 1, 4);
        }
        ctx.fillStyle = "rgba(220,210,255,.55)"; ctx.fillRect(px, py + th - wallH, tw + 1, 2); // borda do topo
        // sem porta decorativa: porta só onde há passagem real
      } else {
        if (!drawTexture(ctx, "tile_wall_stone", px, py, tw + 1, th + 1, x * 7 + y * 3)) {
          ctx.fillStyle = "#0b0918"; ctx.fillRect(px, py, tw + 1, th + 1);
        }
        ctx.fillStyle = "rgba(5,4,14,.62)"; ctx.fillRect(px, py, tw + 1, th + 1); // miolo escuro
      }
    }
  };
  const entities = []; // Fase 1A: inimigos aleatórios seguem invisíveis
  if (d.layoutId === "selos-floor2-v1") {
    for (const circuit of (d.circuits || [])) {
      const addMechanism = (type, point, mirror = null) => entities.push({ y: point.y, draw: () => {
        if (!inView(point.x,point.y) ||
            tileVisibility(d,player.x,player.y,point.x,point.y,visible) !== "visible") return;
        const cx=X(point.x)+tw/2, base=Y(point.y)+th*.9;
        ctx.save();
        ctx.fillStyle="rgba(0,0,0,.48)";
        ctx.beginPath();ctx.ellipse(cx,base+2,tw*.34,th*.11,0,0,Math.PI*2);ctx.fill();
        const active = d.symbols?.[circuit.symbol] === true;
        const spriteKey = type === "seal-mirror" ? "seal_mirror"
          : type === "seal-source" ? (active ? "seal_source_active" : "seal_source")
          : (active ? "seal_receiver_active" : "seal_receiver");
        const img = tileImg(spriteKey);
        if (img && img.complete && img.naturalWidth) {
          ctx.imageSmoothingEnabled = false;
          const dw = type === "seal-mirror" ? tw * 1.12 : type === "seal-source" ? tw * .82 : tw * 1.05;
          const dh = type === "seal-mirror" ? th * 1.42 : type === "seal-source" ? th * 1.45 : th * .62;
          ctx.drawImage(img, cx-dw/2, base-dh+th*.04, dw, dh);
          if (type === "seal-mirror") {
            // Indicador de orientação desenhado sobre o vidro da peça
            // frontal existente; não troca nem duplica o asset.
            const iy = base-dh*.53;
            ctx.strokeStyle = mirror.orientation==="/" ? "#f1fcff" : "#e1d8ff";
            ctx.lineWidth = Math.max(3,tw*.075);ctx.lineCap="round";
            ctx.shadowColor="#9beaff";ctx.shadowBlur=Math.max(3,tw*.08);
            ctx.beginPath();
            if(mirror.orientation==="/"){ctx.moveTo(cx-tw*.16,iy+th*.13);ctx.lineTo(cx+tw*.16,iy-th*.13);}
            else {ctx.moveTo(cx-tw*.16,iy-th*.13);ctx.lineTo(cx+tw*.16,iy+th*.13);}
            ctx.stroke();ctx.shadowBlur=0;
          }
        } else if(type==="seal-mirror") {
          ctx.fillStyle="#282044";ctx.fillRect(cx-tw*.28,base-th*.48,tw*.56,th*.42);
          ctx.strokeStyle=mirror.orientation==="/"?"#e5faff":"#d9c9ff";
          ctx.lineWidth=Math.max(3,tw*.11);ctx.beginPath();
          if(mirror.orientation==="/"){ctx.moveTo(cx-tw*.19,base-th*.12);ctx.lineTo(cx+tw*.19,base-th*.43);}
          else {ctx.moveTo(cx-tw*.19,base-th*.43);ctx.lineTo(cx+tw*.19,base-th*.12);}
          ctx.stroke();
        } else {
          ctx.strokeStyle=active?"#ffd66e":type==="seal-source"?"#e8a8ff":"#6ce5e8";
          ctx.lineWidth=Math.max(2,tw*.07);ctx.beginPath();
          ctx.arc(cx,base-th*.28,tw*.23,0,Math.PI*2);ctx.stroke();
          ctx.fillStyle=active?"#ffe5a3":"#8df2ff";
          ctx.beginPath();ctx.arc(cx,base-th*.28,tw*.105,0,Math.PI*2);ctx.fill();
        }
        ctx.restore();
      }});
      addMechanism("seal-source",circuit.source);
      for(const mirror of circuit.mirrors)addMechanism("seal-mirror",mirror,mirror);
      addMechanism("seal-receiver",circuit.receiver);
    }
    // Dez vãos reais recebem pilastras e friso do pack auditado.
    // O desenho é puramente visual: grade e colisões continuam sendo a
    // fonte de verdade da passagem, sem bloquear o corredor.
    for (const door of (d.doors || [])) {
      entities.push({ y: door.y + door.height - 1, draw: () => {
        let seen = false;
        for(let yy=door.y;yy<door.y+door.height;yy++)
          for(let xx=door.x;xx<door.x+door.width;xx++)
            if(visible.has(key(xx,yy))) seen = true;
        if(!seen) return;
        const centerX=X(door.x)+door.width*tw/2;
        const centerY=Y(door.y)+door.height*th/2;
        const frameW=door.axis==="horizontal"?door.width*tw:door.height*th;
        const frameH=door.axis==="horizontal"?door.height*th:door.width*tw;
        const pilaster=tileImg("seal_door_pilaster");
        const frieze=tileImg("seal_door_frieze");
        ctx.save();
        ctx.translate(centerX,centerY);
        if(door.axis==="vertical")ctx.rotate(Math.PI/2);
        const left=-frameW/2, top=-frameH/2;
        const sideW=frameW*.27;
        if(pilaster&&pilaster.complete&&pilaster.naturalWidth){
          ctx.imageSmoothingEnabled=false;
          ctx.drawImage(pilaster,left,top,sideW,frameH*1.08);
          ctx.save();ctx.scale(-1,1);
          ctx.drawImage(pilaster,left,top,sideW,frameH*1.08);ctx.restore();
        }else{
          ctx.fillStyle="#30284e";
          ctx.fillRect(left,top,tw*.24,frameH);
          ctx.fillRect(frameW/2-tw*.24,top,tw*.24,frameH);
          ctx.fillStyle="#b69658";ctx.fillRect(left,top,frameW,Math.max(3,frameH*.09));
        }
        if(frieze&&frieze.complete&&frieze.naturalWidth){
          ctx.imageSmoothingEnabled=false;
          ctx.drawImage(frieze,left,top,frameW,frameH*.27);
        }
        ctx.restore();
      }});
    }
    const allSymbols = ["arquivo","reliquia","guardiao","vigia"]
      .every(symbol => d.symbols?.[symbol] === true);
    for (const object of (d.objects || [])) {
      
      entities.push({ y: object.y, draw: () => {
        if (!inView(object.x,object.y) ||
            tileVisibility(d,player.x,player.y,object.x,object.y,visible) !== "visible") return;
        const key = object.type === "seal-medallion"
          ? (allSymbols ? "seal_medallion_active" : "seal_medallion")
          : (allSymbols ? "seal_crystal_active" : "seal_crystal_blue");
        const img = tileImg(key);
        const cx=X(object.x)+tw/2, base=Y(object.y)+th*.92;
        if (img && img.complete && img.naturalWidth) {
          ctx.save();ctx.imageSmoothingEnabled=false;
          if(object.type==="seal-medallion")
            ctx.drawImage(img,cx-tw*.68,Y(object.y)+th*.2,tw*1.36,th*.72);
          else
            ctx.drawImage(img,cx-tw*.62,base-th*1.58,tw*1.24,th*1.58);
          ctx.restore();
        } else { ctx.fillStyle="#4a3f78"; ctx.fillRect(cx-tw*.3,base-th*.7,tw*.6,th*.7);
          ctx.fillStyle="#b69658"; ctx.fillRect(cx-tw*.3,base-th*.7,tw*.6,3); }
      }});
    }
  }
  // V49.1: Draughen (Vigia) EM PÉ em frente ao trono (tile do chefe,
  // trono sólido logo atrás ao norte), idle frontal orientado ao
  // jogador que entra pelo arco ao sul — revelação visual ao entrar
  // no salão, sem cinemática. Sombra no chão: ele está de pé, não flutua.
  if (bossAlive) entities.push({ y: bossRoom.cy, draw: () => {
    if (tileVisibility(d, player.x, player.y, bossRoom.cx, bossRoom.cy, visible) !== "visible") return;
    const form = opts.bossForm === "rage" ? "rage" : "normal";
    ensureVigiaSprites(form); // lazy: só baixa a forma ao ver o chefe
    bossAnimator.play(vigiaIdleAnim(form), { now: t * 1000 });
    const cx = X(bossRoom.cx) + tw / 2, base = Y(bossRoom.cy) + th * 1.05;
    ctx.save(); ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.beginPath(); ctx.ellipse(cx, base + 2, tw * 0.55, th * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Sem quadro ainda (carregando/falha): silhueta espectral simples,
    // nunca o sprite de outro personagem no lugar do chefe.
    if (!bossAnimator.draw(ctx, cx, base, th * 2.5, { now: t * 1000 })) {
      ctx.save();
      ctx.fillStyle = "rgba(20,23,31,.92)";
      ctx.beginPath(); ctx.ellipse(cx, base - th * 1.1, tw * 0.42, th * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = form === "rage" ? "#b18cff" : "#6ce5e8";
      ctx.beginPath(); ctx.arc(cx, base - th * 1.35, Math.max(3, tw * 0.09), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } });
  entities.push({ y: player.py, draw: () => {
    // Exploração 2.5D: horizontal usa a vista 3/4 (espelhada para a
    // esquerda), nunca o perfil completo; baixo = frente, cima =
    // costas. Escala cresce ao descer no mapa (profundidade) e o
    // passo balança enquanto a posição visual interpola.
    const flip = facing.endsWith("-esq");
    const view = flip ? facing.slice(0, -4) : facing;
    const moving = Math.abs(player.x - player.px) + Math.abs(player.y - player.py) > 0.03;
    const depth = 1.42 + (player.py / Math.max(1, d.H - 1)) * 0.38;
    const stepBob = moving ? Math.abs(Math.sin(t * 11)) * th * 0.09 : 0;
    const stepLean = moving ? Math.sin(t * 11) * 0.045 : Math.sin(t * 2.2) * 0.012;
    // treinadorzinho (você) atrás do monstro, do lado oposto ao passo
    const cx = X(player.px) + tw / 2, cy = Y(player.py) + th * 0.95;
    const trainerSide = flip ? 1 : -1;
    // V49: o Tamer escolhido (ele/ela) acompanha o monstro, atrás e do
    // lado oposto ao passo. Idle/andar/correr nas 4 direções; virada
    // animada ao trocar de direção; ação pontual (baú) via opts.
    const tDir = tamerDirFromFacing(facing);
    if (tamerPrevDir && tamerPrevDir !== tDir) {
      const ta = turnAnim(tamerPrevDir, tDir);
      if (ta) { tamerTurnAnim = ta; tamerTurnUntil = t + 0.45; }
    }
    tamerPrevDir = tDir;
    tamerAnimator.setGenero(opts.tamer || "masculino");
    const tAction = opts.tamerAction && t < opts.tamerAction.until ? opts.tamerAction.name
      : t < tamerTurnUntil ? tamerTurnAnim
      : moving ? (opts.running ? `correr-${tDir}` : `andar-${tDir}`)
      : `idle-${tDir}`;
    const tBase = tAction.startsWith("andar") ? "andar" : tAction.startsWith("idle") ? "idle" : "";
    const tBob = tamerBobPx(tBase, tDir, t, th);
    tamerAnimator.play(tAction, { now: t * 1000, force: tAction === opts.tamerAction?.name && tamerAnimator.currentName !== tAction });
    if (!tamerAnimator.draw(ctx, cx + trainerSide * tw * 0.42, cy - tBob, th * depth * 0.98, { now: t * 1000 })) {
      // carregando/falha: sombra simples, nunca outro personagem
      ctx.fillStyle = "rgba(0,0,0,.4)";
      ctx.beginPath(); ctx.ellipse(cx + trainerSide * tw * 0.42, cy, tw * 0.2, th * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    }
    let drawn = false;
    if (monsterArt.kind === "vigia") {
      ensureVigiaSprites(lineageFormForStage(monsterArt.stage || 0));
      playerAnimator.play(lineageAnim(monsterArt.stage || 0, moving ? "walk" : "idle"), { now: t * 1000 });
      drawn = playerAnimator.draw(ctx, cx - trainerSide * tw * 0.1, cy - stepBob, th * depth,
        { now: t * 1000, flip });
    }
    if (!drawn && !drawSprite(ctx, angleKey(CHAR_BY_KIND[monsterArt.kind], view) || OW_BY_KIND[monsterArt.kind],
        cx - trainerSide * tw * 0.1, cy - stepBob, th * depth,
        { t, bob: th * 0.05, float: FLOAT_KINDS.has(monsterArt.kind), flip, breathe: moving ? 0.4 : 1, lean: stepLean }))
      drawMonster(ctx, cx - trainerSide * tw * 0.1, cy - stepBob, th * depth, { ...monsterArt, t, mood: "ok" });
  } });

  // Oclusão ordenada por profundidade: fundo do arco antes do jogador;
  // frente (viga) depois quando ele está atrás/na passagem ou ao norte,
  // antes quando ele já passou para a frente (sul) da estrutura.
  const arch=(d.structures||[]).find(s=>s.type==="arch")||null;
  const archState=arch?occlusionState(arch,player.x,player.y):"none";
  const archKnown=arch&&inView(arch.x+1,arch.y)&&tileVisibility(d,player.x,player.y,arch.x+1,arch.y,visible)!=="unknown";
  // V46: pilares EXATAMENTE nos tiles de colisão (arch.x e arch.x+2,
  // linha arch.y) — antes a base era pintada na linha de baixo e os
  // tiles bloqueados pareciam piso aberto (bloqueio invisível), e a
  // viga maciça sobre a passagem parecia parede sólida atravessável.
  // Agora: pilares sólidos nos lados, abertura central livre e verga
  // fina só ACIMA da abertura (estrutura sobre a porta, passagem clara).
  const drawArchBack=()=>{ if(!archKnown)return;
    for(const px of [arch.x,arch.x+2]){
      ctx.fillStyle="#17142c";ctx.fillRect(X(px),Y(arch.y),tw,th);
      ctx.fillStyle="#241d45";ctx.fillRect(X(px)+tw*.08,Y(arch.y)-wallH*.72,tw*.84,wallH*.72+th*.82);
      ctx.fillStyle="#8f7fe8";ctx.fillRect(X(px),Y(arch.y)-wallH*.8,tw,Math.max(4,th*.14));
    } };
  const drawArchFront=()=>{ if(!archKnown)return;
    ctx.fillStyle="#241d45";ctx.fillRect(X(arch.x),Y(arch.y)-wallH*.98,tw*3,wallH*.2);
    ctx.fillStyle="#8f7fe8";ctx.fillRect(X(arch.x),Y(arch.y)-wallH*.98,tw*3,4);
    ctx.fillStyle="rgba(108,229,232,.8)";
    ctx.fillRect(X(arch.x+1)+tw*.42,Y(arch.y)-wallH*.9,tw*.16,wallH*.12); }; // fecho sobre a abertura
  for (let y = vy0; y <= vy1; y++) {
    drawWallRow(y);
    for(const st of (d.structures||[])) if(st.type==="column"&&st.y===y&&inView(st.x,st.y)){
      // coluna sólida: base, fuste e capitel (colisão = tile inteiro)
      ctx.fillStyle="#241d45";ctx.fillRect(X(st.x)+tw*.18,Y(st.y)-wallH*.7,tw*.64,wallH*.7+th*.9);
      ctx.fillStyle="#8f7fe8";ctx.fillRect(X(st.x)+tw*.1,Y(st.y)-wallH*.78,tw*.8,Math.max(4,th*.14));
      ctx.fillStyle="#17142c";ctx.fillRect(X(st.x),Y(st.y)+th*.72,tw,th*.28); // plinto = tile bloqueado inteiro
    }
    // V49.1 marcos do salão (sólido visual = tile de colisão):
    for(const st of (d.structures||[])){
      if(st.type==="brazier"&&st.y===y&&inView(st.x,st.y)){
        // brasero da aproximação: pedestal no tile, tigela e chama
        const cx=X(st.x)+tw/2, base=Y(st.y)+th*.94;
        ctx.fillStyle="#2e2450";ctx.fillRect(X(st.x)+tw*.22,base-th*.55,tw*.56,th*.55);
        ctx.fillStyle="#453a75";ctx.fillRect(X(st.x)+tw*.1,base-th*.72,tw*.8,th*.2);
        ctx.fillStyle="rgba(182,150,88,.9)";ctx.fillRect(X(st.x)+tw*.1,base-th*.72,tw*.8,3);
        const fl=0.85+0.15*Math.sin(t*7+st.x);
        ctx.save();ctx.globalAlpha=.9;ctx.fillStyle="#f5a451";
        ctx.beginPath();ctx.ellipse(cx,base-th*.92,tw*.2*fl,th*.3*fl,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="#ffe9a3";
        ctx.beginPath();ctx.ellipse(cx,base-th*.86,tw*.1*fl,th*.17*fl,0,0,Math.PI*2);ctx.fill();
        ctx.restore();
      }
      if(st.type==="throne"&&st.y===y&&inView(st.x+1,st.y)){
        // trono atrás do Draughen: encosto alto, assento e estrado
        // ocupando exatamente os 3 tiles de colisão (9-11,1)
        const tx=X(st.x), ty=Y(st.y);
        ctx.fillStyle="#2e2450";ctx.fillRect(tx,ty+th*.55,tw*3,th*.45); // estrado
        ctx.fillStyle="#453a75";ctx.fillRect(tx+tw*.55,ty-wallH*1.15,tw*1.9,wallH*1.15+th*.6); // encosto
        ctx.fillStyle="#5a4d94";ctx.fillRect(tx+tw*.8,ty-wallH*.92,tw*1.4,wallH*.92+th*.35);
        ctx.fillStyle="rgba(182,150,88,.95)";
        ctx.fillRect(tx+tw*.55,ty-wallH*1.15,tw*1.9,4);
        ctx.fillRect(tx,ty+th*.55,tw*3,3);
        ctx.fillStyle="#6ce5e8";
        ctx.beginPath();ctx.arc(tx+tw*1.5,ty-wallH*.78,Math.max(3,tw*.11),0,Math.PI*2);ctx.fill(); // gema do encosto
        ctx.fillStyle="#3a2f66";ctx.fillRect(tx+tw*.7,ty+th*.28,tw*1.6,th*.3); // assento
        ctx.fillStyle="#2e2450";
        ctx.fillRect(tx+tw*.18,ty+th*.1,tw*.34,th*.55); // braços
        ctx.fillRect(tx+tw*2.48,ty+th*.1,tw*.34,th*.55);
      }
      if(st.type==="throne-gate"&&st.y===y&&!d.throneGateUnlocked){
        // selo espectral sobre os baús atrás do trono (tiles de
        // colisão do selo), some de vez após FINAL_DEFEATED
        for(const c of st.collision){ if(!inView(c.x,c.y))continue;
          ctx.fillStyle="rgba(108,229,232,.14)";
          ctx.fillRect(X(c.x)+2,Y(c.y)-wallH*.55,tw-4,wallH*.55+th*.9);
          ctx.fillStyle="rgba(108,229,232,.75)";
          ctx.fillRect(X(c.x)+tw*.48,Y(c.y)-wallH*.55,Math.max(2,tw*.06),wallH*.55+th*.9);
          ctx.fillRect(X(c.x)+2,Y(c.y)-wallH*.55,tw-4,3);
        }
      }
    }
    if(arch&&y===arch.y+1)drawArchBack();
    if(arch&&archState==="front"&&y===arch.y)drawArchFront();
    for (const e of entities) if (Math.floor(e.y) === y) e.draw();
    if(arch&&archState!=="front"&&y===Math.max(arch.y,Math.floor(player.py)))drawArchFront();
  }
  // salas especiais (marcadores discretos, só se visíveis)
  for(const r of (d.rooms||[])){ if(tileVisibility(d,player.x,player.y,r.cx,r.cy,visible)!=="visible")continue;
    const label={rest:"descanso",mystery:"?",boss:"Vigia do Santuário",treasure:"tesouro"}[r.type]; if(!label)continue;
    ctx.fillStyle="rgba(255,233,163,.9)";ctx.font=`700 ${Math.max(11,th*.34)}px system-ui`;ctx.textAlign="center";
    ctx.fillText(label,X(r.cx)+tw/2,Y(r.cy)-(r.type==="boss"?th*1.75:4));ctx.textAlign="left"; }
  // névoa: desconhecido não revela nada; descoberto escurecido
  for(let y=vy0;y<=vy1;y++)for(let x=vx0;x<=vx1;x++){
    const v=tileVisibility(d,player.x,player.y,x,y,visible); if(v==="visible")continue;
    ctx.fillStyle=v==="discovered"?"rgba(5,4,14,.68)":"#05040e";
    ctx.fillRect(X(x),Y(y)-wallH,tw+1,th+wallH+1);
  }
  // vinheta de tocha ao redor do jogador
  const gx = X(player.px) + tw / 2, gy = Y(player.py) + th / 2;
  const grad = ctx.createRadialGradient(gx, gy, tw * 2.2, gx, gy, tw * 7.5);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(5,4,14,.72)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  // V49.1 minimapa opcional: canvas passado pela UI; chamadas
  // existentes sem opts.minimapCtx não mudam em nada.
  if (opts.minimapCtx)
    drawMinimap(opts.minimapCtx, d, player,
      { bossStatus: opts.bossStatus || null, visible });
}
