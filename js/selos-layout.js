// Domínio dos Selos — planta estrutural fixa do 2º andar.
// Etapa 1: geometria, setores, portas, objetivos e conectividade.
// Sem DOM, renderização, persistência ou efeitos colaterais.
export const SEAL_LAYOUT_ID = "selos-floor2-v1";
export const SEAL_MAP_SIZE = Object.freeze({ W: 112, H: 88 });
export const SEAL_SECTORS = Object.freeze([
  { id: "arquivo", name: "Arquivo", x: 0, y: 0, width: 28, height: 44, encounter: "normal" },
  { id: "tapecarias", name: "Tapeçarias", x: 28, y: 0, width: 28, height: 44, encounter: "normal" },
  { id: "espelhos", name: "Espelhos", x: 56, y: 0, width: 28, height: 44, encounter: "safe" },
  { id: "cristais", name: "Cristais", x: 84, y: 0, width: 28, height: 44, encounter: "normal" },
  { id: "reliquias", name: "Relíquias", x: 0, y: 44, width: 28, height: 44, encounter: "normal" },
  { id: "simbolos", name: "Símbolos", x: 28, y: 44, width: 28, height: 44, encounter: "safe" },
  { id: "selos", name: "Selos", x: 56, y: 44, width: 28, height: 44, encounter: "safe" },
  { id: "guardioes", name: "Guardiões", x: 84, y: 44, width: 28, height: 44, encounter: "normal" },
]);

// Aberturas atravessam as duas células da parede dupla: 3 tiles por porta.
export const SEAL_DOORS = Object.freeze([
  { id: "V1", from: "arquivo", to: "tapecarias", axis: "vertical", x: 27, y: 21, width: 2, height: 3, role: "outer-ring" },
  { id: "V2", from: "tapecarias", to: "espelhos", axis: "vertical", x: 55, y: 21, width: 2, height: 3, role: "inner-shortcut" },
  { id: "V3", from: "espelhos", to: "cristais", axis: "vertical", x: 83, y: 21, width: 2, height: 3, role: "outer-ring" },
  { id: "V4", from: "reliquias", to: "simbolos", axis: "vertical", x: 27, y: 65, width: 2, height: 3, role: "outer-ring" },
  { id: "V5", from: "simbolos", to: "selos", axis: "vertical", x: 55, y: 65, width: 2, height: 3, role: "inner-shortcut" },
  { id: "V6", from: "selos", to: "guardioes", axis: "vertical", x: 83, y: 65, width: 2, height: 3, role: "outer-ring" },
  { id: "H1", from: "arquivo", to: "reliquias", axis: "horizontal", x: 13, y: 43, width: 3, height: 2, role: "outer-ring" },
  { id: "H2", from: "tapecarias", to: "simbolos", axis: "horizontal", x: 41, y: 43, width: 3, height: 2, role: "outer-ring" },
  { id: "H3", from: "espelhos", to: "selos", axis: "horizontal", x: 69, y: 43, width: 3, height: 2, role: "outer-ring" },
  { id: "H4", from: "cristais", to: "guardioes", axis: "horizontal", x: 97, y: 43, width: 3, height: 2, role: "outer-ring" },
]);

// Recompensas provisórias de balanceamento para teste: escalam com
// a complexidade (1–4 espelhos), usam apenas XP/moedas já existentes.
export const SEAL_SYMBOL_REWARDS = Object.freeze({
  arquivo: Object.freeze({ coins: 20, xp: 15 }),
  reliquia: Object.freeze({ coins: 25, xp: 20 }),
  guardiao: Object.freeze({ coins: 30, xp: 25 }),
  vigia: Object.freeze({ coins: 35, xp: 30 }),
});

export const SEAL_CIRCUITS = Object.freeze([
  { id: "arquivo", symbol: "arquivo", source: { x: 10, y: 10, direction: "E" }, mirrors: [{ x: 18, y: 10, orientation: "/", solutionOrientation: "\\" }], receiver: { x: 18, y: 18, direction: "S" }, interactions: 1,
    ray: [[10,10],[18,10],[18,18]] },
  { id: "reliquia", symbol: "reliquia", source: { x: 10, y: 60, direction: "E" }, mirrors: [{ x: 18, y: 60, orientation: "/", solutionOrientation: "\\" }, { x: 18, y: 70, orientation: "/", solutionOrientation: "\\" }], receiver: { x: 26, y: 70, direction: "E" }, interactions: 2,
    ray: [[10,60],[18,60],[18,70],[26,70]] },
  { id: "guardiao", symbol: "guardiao", source: { x: 95, y: 60, direction: "W" }, mirrors: [{ x: 90, y: 60, orientation: "\\", solutionOrientation: "/" }, { x: 90, y: 70, orientation: "/", solutionOrientation: "\\" }, { x: 98, y: 70, orientation: "/", solutionOrientation: "\\" }], receiver: { x: 98, y: 78, direction: "S" }, interactions: 3,
    ray: [[95,60],[90,60],[90,70],[98,70],[98,78]] },
  { id: "vigia", symbol: "vigia", source: { x: 60, y: 10, direction: "E" }, mirrors: [{ x: 66, y: 10, orientation: "/", solutionOrientation: "\\" }, { x: 66, y: 20, orientation: "/", solutionOrientation: "\\" }, { x: 76, y: 20, orientation: "/", solutionOrientation: "\\" }, { x: 76, y: 30, orientation: "\\", solutionOrientation: "/" }], receiver: { x: 66, y: 30, direction: "W" }, interactions: 4,
    ray: [[60,10],[66,10],[66,20],[76,20],[76,30],[66,30]] },
]);

const CHESTS = Object.freeze([
  { id: "seal-chest-01", x: 5, y: 34, category: "comum", sector: "arquivo" },
  { id: "seal-chest-02", x: 34, y: 15, category: "raro", sector: "tapecarias" },
  { id: "seal-chest-03", x: 49, y: 36, category: "comum", sector: "tapecarias" },
  { id: "seal-chest-04", x: 80, y: 37, category: "lendario", sector: "espelhos" },
  { id: "seal-chest-05", x: 104, y: 8, category: "secreto", sector: "cristais" },
  { id: "seal-chest-06", x: 5, y: 79, category: "comum", sector: "reliquias" },
  { id: "seal-chest-07", x: 34, y: 68, category: "raro", sector: "simbolos" },
  { id: "seal-chest-08", x: 49, y: 82, category: "comum", sector: "simbolos" },
  { id: "seal-chest-09", x: 79, y: 77, category: "lendario", sector: "selos" },
  { id: "seal-chest-10", x: 105, y: 54, category: "secreto", sector: "guardioes" },
]);

const LANDMARKS = Object.freeze([
  { id: "archive-catalogue", type: "catalogue-table", x: 20, y: 33, sector: "arquivo" },
  { id: "tapestry-anchor", type: "tapestry-wall", x: 42, y: 6, sector: "tapecarias" },
  { id: "crystal-monument", type: "crystal-cluster", x: 96, y: 22, sector: "cristais" },
  { id: "relic-pedestal", type: "empty-pedestal", x: 20, y: 80, sector: "reliquias" },
  { id: "seal-court-medallion", type: "seal-medallion", x: 70, y: 65, sector: "selos" },
  { id: "guardian-banners", type: "banner-pair", x: 101, y: 75, sector: "guardioes" },
]);

export function sealTileIndex(x, y) { return y * SEAL_MAP_SIZE.W + x; }
const k = (x, y) => x + "," + y;

function carveDoor(grid, door) {
  for (let y = door.y; y < door.y + door.height; y++)
    for (let x = door.x; x < door.x + door.width; x++) grid[y][x] = 0;
}

export function buildSealFloor({ seed = 1 } = {}) {
  const { W, H } = SEAL_MAP_SIZE;
  const grid = Array.from({ length: H }, () => Array(W).fill(1));
  // Piso interno dos setores. As divisórias internas transformam cada
  // setor aberto em nove câmaras menores, ligadas por passagens reais.
  // As aberturas são simétricas e mantêm rotas alternativas entre salas.
  for (const s of SEAL_SECTORS)
    for (let y = s.y + 1; y < s.y + s.height - 1; y++)
      for (let x = s.x + 1; x < s.x + s.width - 1; x++) grid[y][x] = 0;
  const carveInternalDoor = (x, y, horizontal) => {
    for (let i = -1; i <= 1; i++) {
      const xx = horizontal ? x + i : x;
      const yy = horizontal ? y : y + i;
      if (xx > 0 && yy > 0 && xx < W - 1 && yy < H - 1) grid[yy][xx] = 0;
    }
  };
  for (const s of SEAL_SECTORS) {
    const cx = s.x + 14, cy = s.y + 22;
    for (const x of [s.x + 9, s.x + 18])
      for (const y of [s.y + 9, s.y + 22, s.y + 35])
        grid[y][x] = 1;
    for (const y of [s.y + 14, s.y + 29])
      for (const x of [s.x + 6, s.x + 14, s.x + 22])
        grid[y][x] = 1;
    for (const x of [s.x + 9, s.x + 18])
      for (const y of [s.y + 9, s.y + 22, s.y + 35])
        carveInternalDoor(x, y, false);
    for (const y of [s.y + 14, s.y + 29])
      for (const x of [s.x + 6, s.x + 14, s.x + 22])
        carveInternalDoor(x, y, true);
    // Eixos de circulação centrais conectam as nove câmaras.
    for (let x = s.x + 1; x < s.x + s.width - 1; x++) grid[cy][x] = 0;
    for (let y = s.y + 1; y < s.y + s.height - 1; y++) grid[y][cx] = 0;
  }
  // Os corredores dos feixes são também piso transitável até cada
  // espelho/fonte/receptor. A geometria não pode bloquear a solução.
  for (const circuit of SEAL_CIRCUITS) {
    for (let i = 1; i < circuit.ray.length; i++) {
      let [x, y] = circuit.ray[i - 1];
      const [tx, ty] = circuit.ray[i];
      while (x !== tx || y !== ty) {
        grid[y][x] = 0;
        if (x !== tx) x += Math.sign(tx - x);
        else if (y !== ty) y += Math.sign(ty - y);
      }
      grid[ty][tx] = 0;
    }
  }
  for (const door of SEAL_DOORS) carveDoor(grid, door);

  const regions = {};
  for (const s of SEAL_SECTORS)
    for (let y = s.y + 1; y < s.y + s.height - 1; y++)
      for (let x = s.x + 1; x < s.x + s.width - 1; x++) regions[k(x,y)] = s.encounter;
  // Passagens são sempre protegidas, inclusive as duas células da parede dupla.
  for (const d of SEAL_DOORS)
    for (let y = d.y; y < d.y + d.height; y++)
      for (let x = d.x; x < d.x + d.width; x++) regions[k(x,y)] = "safe";

  const obstacles = [{ x: 93, y: 65 }, { x: 95, y: 73 }, { x: 88, y: 75 }];
  for (const p of obstacles) grid[p.y][p.x] = 1;
  // Fontes, espelhos e receptores ocupam o tile como mecanismos sólidos;
  // a interação ocorre a partir de um dos quatro tiles adjacentes.
  const structures = [];
  for (const circuit of SEAL_CIRCUITS) {
    for (const [type, p] of [
      ["seal-source", circuit.source],
      ...circuit.mirrors.map(m => ["seal-mirror", m]),
      ["seal-receiver", circuit.receiver],
    ]) structures.push({
      id: `${type}-${circuit.id}-${p.x}-${p.y}`, type, circuitId: circuit.id,
      x: p.x, y: p.y, width: 1, height: 1, opaque: false, depth: p.y,
      collision: [{ x: p.x, y: p.y }], passage: null,
      foreground: { x: p.x, y: p.y, width: 1, height: 1 }, background: null,
    });
  }

  return {
    W, H, grid, floor: 2, dungeonId: "masmorra_inicial", layoutId: SEAL_LAYOUT_ID,
    seed: seed >>> 0, start: { x: 70, y: 86 }, exit: { x: 42, y: 45 },
    rooms: SEAL_SECTORS.map(s => ({
      id: s.id, type: s.id === "selos" ? "start" : s.id === "simbolos" ? "exit" : "normal",
      x: s.x, y: s.y, width: s.width, height: s.height,
      cx: s.x + Math.floor(s.width / 2), cy: s.y + Math.floor(s.height / 2),
      cells: [], connections: [], visited: false, eventState: {}, rewardState: {},
    })),
    corridors: SEAL_DOORS.map(d => ({ id: d.id, from: d.from, to: d.to, cells: [] })),
    doors: SEAL_DOORS.map(d => ({ ...d })),
    circuits: SEAL_CIRCUITS.map(c => JSON.parse(JSON.stringify(c))),
    obstacles, regions, chests: CHESTS.map(c => ({ ...c, opened: false, orientation: "frente" })),
    objects: LANDMARKS.map(o => ({ ...o, solid: false, decorative: true })),
    structures, enemies: [], discovered: [], portalClaimed: false,
    finite: true, exitState: { used: false, requiresSymbols: 4 },
    symbols: { arquivo: false, reliquia: false, guardiao: false, vigia: false },
    symbolRewardClaims: { arquivo: false, reliquia: false, guardiao: false, vigia: false },
    events: { restUsed: false, mysterySeen: false },
  };
}

const DIRS = Object.freeze({
  E: { x: 1, y: 0 }, W: { x: -1, y: 0 },
  N: { x: 0, y: -1 }, S: { x: 0, y: 1 },
});
const REFLECT = Object.freeze({
  "/": Object.freeze({ E: "N", N: "E", W: "S", S: "W" }),
  "\\": Object.freeze({ E: "S", S: "E", W: "N", N: "W" }),
});
export function rotateSealMirror(map, circuitId, mirrorIndex) {
  const circuit = map?.circuits?.find(c => c.id === circuitId);
  const mirror = circuit?.mirrors?.[mirrorIndex];
  if (!mirror) return { ok: false, reason: "mirror-not-found" };
  mirror.orientation = mirror.orientation === "/" ? "\\" : "/";
  return { ok: true, orientation: mirror.orientation };
}
export function evaluateSealCircuit(map, circuitId) {
  const circuit = map?.circuits?.find(c => c.id === circuitId);
  if (!circuit) return { ok: false, reason: "circuit-not-found", path: [] };
  let x = circuit.source.x, y = circuit.source.y;
  let direction = circuit.source.direction;
  const mirrors = new Map(circuit.mirrors.map(m => [k(m.x, m.y), m]));
  const path = [];
  const receiverKey = k(circuit.receiver.x, circuit.receiver.y);
  for (let step = 0; step < map.W * map.H; step++) {
    const id = k(x, y);
    path.push({ x, y });
    if (id === receiverKey) return direction === circuit.receiver.direction
      ? { ok: true, hitReceiver: true, path, steps: step }
      : { ok: false, reason: "wrong-receiver-direction", path, steps: step };
    const mirror = mirrors.get(id);
    if (mirror) {
      const next = REFLECT[mirror.orientation]?.[direction];
      if (!next) return { ok: false, reason: "invalid-mirror", path, steps: step };
      direction = next;
    }
    const delta = DIRS[direction];
    x += delta.x; y += delta.y;
    if (x < 0 || y < 0 || x >= map.W || y >= map.H)
      return { ok: false, reason: "out-of-bounds", path, steps: step + 1 };
    if (map.grid[y][x] !== 0)
      return { ok: false, reason: "blocked", blockedAt: { x, y }, path, steps: step + 1 };
  }
  return { ok: false, reason: "ray-limit", path, steps: path.length };
}
export function activateSealCircuit(map, circuitId) {
  const circuit = map?.circuits?.find(c => c.id === circuitId);
  if (!circuit) return { ok: false, reason: "circuit-not-found" };
  const result = evaluateSealCircuit(map, circuitId);
  if (!result.hitReceiver) return { ok: false, reason: result.reason || "receiver-not-hit", trace: result };
  const wasActive = map.symbols?.[circuit.symbol] === true;
  map.symbols ??= {};
  map.symbols[circuit.symbol] = true;
  return { ok: true, activated: !wasActive, symbol: circuit.symbol, trace: result };
}
export function claimSealSymbolReward(map, symbol) {
  if (!map?.symbols || map.symbols[symbol] !== true) return { ok: false, claimed: false, reason: "symbol-inactive" };
  map.symbolRewardClaims ??= {};
  if (map.symbolRewardClaims[symbol] === true) return { ok: true, claimed: false, reason: "already-claimed" };
  if (!SEAL_SYMBOL_REWARDS[symbol]) return { ok: false, claimed: false, reason: "unknown-symbol" };
  map.symbolRewardClaims[symbol] = true;
  return { ok: true, claimed: true, reward: SEAL_SYMBOL_REWARDS[symbol] };
}
export function canUseSealExit(map) {
  return ["arquivo", "reliquia", "guardiao", "vigia"]
    .every(symbol => map?.symbols?.[symbol] === true);
}

export function validateSealFloor(map) {
  const errors = [];
  if (!map || map.W !== 112 || map.H !== 88) errors.push("dimensões diferentes de 112×88");
  if (map?.layoutId !== SEAL_LAYOUT_ID) errors.push("layoutId ausente ou incorreto");
  if (!Array.isArray(map?.grid) || map.grid.length !== 88 || map.grid.some(r => r.length !== 112)) errors.push("grade inválida");
  if (errors.length) return { ok: false, errors, reachable: 0, doorCells: 0 };

  const solid = new Set((map.structures || []).flatMap(s => (s.collision || []).map(p => k(p.x,p.y))));
  const walkable = (x,y) => x >= 0 && y >= 0 && x < 112 && y < 88 &&
    map.grid[y][x] === 0 && !solid.has(k(x,y));
  for (const structure of (map.structures || [])) {
    for (const p of (structure.collision || [])) {
      if (p.x < 0 || p.y < 0 || p.x >= 112 || p.y >= 88 || map.grid[p.y]?.[p.x] !== 0)
        errors.push("colisão de estrutura fora do piso: "+structure.id+" em "+k(p.x,p.y));
    }
  }
  if (!walkable(map.start.x,map.start.y)) errors.push("início bloqueado: "+k(map.start.x,map.start.y));
  const seen = new Set(walkable(map.start.x,map.start.y) ? [k(map.start.x,map.start.y)] : []);
  const q = walkable(map.start.x,map.start.y) ? [map.start] : [];
  for (let i=0; i<q.length; i++) {
    const p=q[i];
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x=p.x+dx,y=p.y+dy,id=k(x,y);
      if (walkable(x,y) && !seen.has(id)) { seen.add(id); q.push({x,y}); }
    }
  }
  const goals = [map.exit, ...map.chests, ...map.objects];
  for (const p of goals) if (!seen.has(k(p.x,p.y))) errors.push("ponto inacessível: "+k(p.x,p.y));
  // Cada mecanismo é sólido no próprio tile; basta que ao menos uma
  // posição ortogonal adjacente seja piso transitável e alcançável.
  // Isto replica a regra real de interação do jogo (distância Manhattan = 1).
  for (const circuit of (map.circuits || [])) {
    const mechanisms = [
      ["seal-source", circuit.source],
      ...circuit.mirrors.map(m => ["seal-mirror", m]),
      ["seal-receiver", circuit.receiver],
    ];
    for (const [type, point] of mechanisms) {
      const structure = (map.structures || []).find(s =>
        s.type === type && s.circuitId === circuit.id && s.x === point.x && s.y === point.y);
      if (!structure) {
        errors.push("mecanismo sem estrutura de colisão: "+circuit.id+"/"+type+" em "+k(point.x,point.y));
        continue;
      }
      const approaches = [[1,0],[-1,0],[0,1],[0,-1]]
        .map(([dx,dy]) => ({x:point.x+dx,y:point.y+dy}));
      if (!approaches.some(p => walkable(p.x,p.y) && seen.has(k(p.x,p.y))))
        errors.push("mecanismo sem aproximação acessível: "+circuit.id+"/"+type+" em "+k(point.x,point.y));
    }
  }
  for (const d of map.doors)
    for (let y=d.y; y<d.y+d.height; y++) for (let x=d.x; x<d.x+d.width; x++)
      if (!walkable(x,y)) errors.push("porta bloqueada: "+d.id+" em "+k(x,y));
  const doorCells = map.doors.reduce((n,d)=>n+d.width*d.height,0);
  if (doorCells !== 60) errors.push("contagem de células de porta diferente de 60");
  return { ok: errors.length===0, errors, reachable: seen.size, doorCells };
}
