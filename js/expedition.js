// Fase 1B: mundo lógico, câmera, visibilidade e masmorra finita.
// Sem DOM/localStorage: app.js persiste via transact().
import { guardianTemplate as economyGuardianTemplate, GUARDIAN_CONFIG } from "./economy.js?v=491";
import { CHEST_CATEGORIES, CHEST_ORIENTATIONS } from "./baus.js?v=491";
import { buildSealFloor } from "./selos-layout.js?v=491";
export { GUARDIAN_CONFIG };

export const CAMERA_VIEW = { w: 9, h: 7 };
export const VIEW_RADIUS = 4;
// Vigia: config própria em economy.js (V45, sem depender de ENEMIES).
// V45: conclusão NÃO concede recompensa própria (ouro/XP/itens só via
// resolveBossRewards 10x/3x; somar conclusão duplicaria a fonte).

export function xorshift32(seed){ let s=(seed>>>0)||0x9e3779b9; return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;}; }
export function floorSeed(seed,dungeonId,floor){ let h=(seed>>>0)^0x811c9dc5; for(const c of `${dungeonId}:${floor}`){h^=c.charCodeAt(0);h=Math.imul(h,0x01000193);} return h>>>0; }
const key=(x,y)=>`${x},${y}`;
export function cameraFor(map,px,py,view=CAMERA_VIEW){
  const vw=Math.min(view.w,map.W), vh=Math.min(view.h,map.H);
  return {x:Math.max(0,Math.min(map.W-vw,px+0.5-vw/2)),y:Math.max(0,Math.min(map.H-vh,py+0.5-vh/2)),w:vw,h:vh};
}
export function smoothCamera(cam,target,k=0.18){ if(!cam)return {...target}; return {...target,x:cam.x+(target.x-cam.x)*k,y:cam.y+(target.y-cam.y)*k}; }
function opaque(map,x,y){ return x<0||y<0||x>=map.W||y>=map.H||map.grid[y][x]===1; }
export function hasLineOfSight(map,x0,y0,x1,y1){
  let dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,err=dx-dy,x=x0,y=y0;
  while(!(x===x1&&y===y1)){ const e2=2*err; if(e2>-dy){err-=dy;x+=sx;} if(e2<dx){err+=dx;y+=sy;}
    if(!(x===x1&&y===y1)&&opaque(map,x,y))return false; }
  return true;
}
export function visibleTiles(map,px,py,radius=VIEW_RADIUS){
  const out=new Set();
  for(let y=Math.max(0,py-radius);y<=Math.min(map.H-1,py+radius);y++)
   for(let x=Math.max(0,px-radius);x<=Math.min(map.W-1,px+radius);x++)
    if(hasLineOfSight(map,px,py,x,y))out.add(key(x,y));
  out.add(key(px,py)); return out;
}
export function discover(map,px,py){
  if(!Array.isArray(map.discovered))map.discovered=[];
  const set=new Set(map.discovered); let changed=false;
  for(const k of visibleTiles(map,px,py)) if(!set.has(k)){set.add(k);changed=true;}
  map.discovered=[...set]; return changed;
}
export function tileVisibility(map,px,py,x,y,visible=visibleTiles(map,px,py)){
  const k=key(x,y); if(visible.has(k))return "visible";
  return Array.isArray(map.discovered)&&map.discovered.includes(k)?"discovered":"unknown";
}
// Estrutura demonstrativa: colisão nas laterais, passagem central, frente oculta.
export function occlusionState(structure,px,py){
  if(!structure)return "none";
  const inPass=px>=structure.passage.x&&px<structure.passage.x+structure.passage.w&&py>=structure.passage.y&&py<structure.passage.y+structure.passage.h;
  if(inPass)return "behind";
  return py<structure.y?"before":"front";
}
export function structureBlocks(map,x,y){
  // V49.1: o selo atrás do trono só bloqueia até FINAL_DEFEATED
  // (map.throneGateUnlocked, persistido no mapa da expedição).
  return (map.structures||[]).some(s=>
    !(s.type==="throne-gate"&&map.throneGateUnlocked)&&
    s.collision.some(c=>c.x===x&&c.y===y));
}
// V46 arte x colisão: tiles que a arte deve mostrar como SÓLIDOS são
// exatamente os tiles de colisão das estruturas (pilares do arco e
// colunas). Passagem do arco e incrustação do altar são planos/abertos:
// nunca desenhados como parede/plataforma sólida atravessável.
export function visualSolidTiles(map){
  const out=new Set();
  for(const s of (map?.structures||[])){
    if(s.type==="throne-gate"&&map.throneGateUnlocked)continue;
    for(const c of (s.collision||[])) out.add(key(c.x,c.y));
  }
  return out;
}

/* ---------- V49.1 minimapa (função pura, sem DOM) ----------
   buildMinimap(map, player, opts?) -> {W,H,player:{x,y},cells}
   cells[y][x] = {x,y,visibility,kind}
     visibility: "visible" | "discovered" | "unknown"
       (reusa visibleTiles + map.discovered; opts.visible aceita um
        Set já calculado, ex.: o cache de névoa do renderer)
     kind: "unknown" | "wall" | "floor" | "stairs-up" | "stairs-down"
           | "door" | "chest" | "chest-opened" | "boss" | "player"
   Regras: célula unknown NUNCA revela kind (parede/chão/baú/chefe
   desconhecidos viram "unknown"); baú só aparece se descoberto/
   visível; chefe só se descoberto/visível e ainda não derrotado
   (opts.bossStatus==="defeated" ou opts.bossState FINAL_DEFEATED/
   REWARD_RESOLVED ou opts.bossDefeated===true); "door" = passagem
   do arco; estrutura sólida conhecida = "wall"; jogador sempre
   marcado. A UI (outro executor) desenha a partir desta grade ou
   usa drawMinimap() de js/dungeon.js. */
export function buildMinimap(map,player,opts={}){
  const visible=opts.visible||visibleTiles(map,player.x,player.y);
  const discovered=new Set(map.discovered||[]);
  const bossRoom=(map.rooms||[]).find(r=>r.type==="boss")||null;
  const bossDefeated=opts.bossDefeated===true||opts.bossStatus==="defeated"||
    opts.bossState==="FINAL_DEFEATED"||opts.bossState==="REWARD_RESOLVED";
  const chestAt=new Map((map.chests||[]).map(c=>[key(c.x,c.y),c]));
  const doorTiles=new Set();
  for(const s of (map.structures||[])) if(s.type==="arch"&&s.passage)
    for(let y=s.passage.y;y<s.passage.y+s.passage.h;y++)
      for(let x=s.passage.x;x<s.passage.x+s.passage.w;x++) doorTiles.add(key(x,y));
  const cells=[];
  for(let y=0;y<map.H;y++){ const row=[];
    for(let x=0;x<map.W;x++){ const k=key(x,y);
      const visibility=visible.has(k)?"visible":discovered.has(k)?"discovered":"unknown";
      let kind="unknown";
      if(visibility!=="unknown"){
        kind=(map.grid[y][x]===1||structureBlocks(map,x,y))?"wall":"floor";
        if(x===map.start.x&&y===map.start.y)kind="stairs-up";
        else if(!bossRoom&&x===map.exit.x&&y===map.exit.y)kind="stairs-down";
        if(doorTiles.has(k))kind="door";
        const chest=chestAt.get(k);
        if(chest)kind=chest.opened?"chest-opened":"chest";
        if(bossRoom&&!bossDefeated&&x===bossRoom.cx&&y===bossRoom.cy)kind="boss";
      }
      if(x===player.x&&y===player.y)kind="player";
      row.push({x,y,visibility,kind});
    }
    cells.push(row);
  }
  return {W:map.W,H:map.H,player:{x:player.x,y:player.y},cells};
}

/* ---------- V49.1 salão do chefe: trono, selo e baús ----------
   Dentro da geometria atual (salão 17x8, 137 tiles boss_room, grade
   e regiões intactas): trono sólido atrás do Draughen (9-11,1),
   baús laterais acessíveis antes do chefe e baús atrás do trono
   selados até FINAL_DEFEATED. Quantidades mínimas declaradas: */
export const BOSS_HALL_CHESTS={side:2,behindThrone:2};
const THRONE_TILES=[{x:9,y:1},{x:10,y:1},{x:11,y:1}];
// Selo espectral: cobre os baús atrás do trono (7,1)/(13,1) e os
// tiles de aproximação deles na fileira do estrado; o resto do salão
// (inclusive o tile do chefe e o altar) continua livre.
const SEAL_TILES=[6,7,8,12,13,14].map(x=>({x,y:1}));
export function isThroneGateUnlocked(map){ return !!map?.throneGateUnlocked; }
export function chestLocked(map,chest){
  return !!(chest?.lockedUntil&&!isThroneGateUnlocked(map));
}
/* Desbloqueio persistente e idempotente: só FINAL_DEFEATED (ou
   REWARD_RESOLVED / boss.status "defeated" da expedição, que só é
   gravado após a vitória final) abre o selo; uma vez aberto, nunca
   volta a fechar neste mapa. Retorna se está desbloqueado. */
export function syncThroneGate(map,bossState){
  if(!map?.bossHall)return false;
  if(bossState==="FINAL_DEFEATED"||bossState==="REWARD_RESOLVED"||bossState==="defeated")
    map.throneGateUnlocked=true;
  if(map.throneGateUnlocked){
    for(const o of (map.objects||[])) if(o.type==="throne-seal")o.solid=false;
    return true;
  }
  return false;
}
/* Garante trono/selo/braseros/baús num mapa com bossHall, sem
   duplicar nem resetar baú aberto: serve p/ geração nova e p/
   saves antigos do 3º andar (mapa gerado antes da V49.1 ganha o
   conteúdo na primeira renderização; baús novos nascem fechados e
   o selo nasce travado salvo se já desbloqueado). */
export function ensureThroneHall(map){
  if(!map?.bossHall)return false;
  map.structures??=[]; map.objects??=[]; map.chests??=[];
  const hasStruct=id=>map.structures.some(s=>s.id===id);
  if(!hasStruct("trono")){
    map.structures.push({id:"trono",type:"throne",x:9,y:1,width:3,height:1,
      opaque:true,depth:1,collision:THRONE_TILES.map(t=>({...t})),passage:null,
      foreground:{x:9,y:1,width:3,height:1},background:null});
    for(const t of THRONE_TILES)
      map.objects.push({id:`trono-${t.x}-${t.y}`,type:"throne",x:t.x,y:t.y,solid:true,decorative:false});
  }
  if(!hasStruct("selo-trono")){
    map.structures.push({id:"selo-trono",type:"throne-gate",x:6,y:1,width:9,height:1,
      opaque:false,depth:1,collision:SEAL_TILES.map(t=>({...t})),passage:null,
      foreground:{x:6,y:1,width:9,height:1},background:null});
    for(const t of SEAL_TILES)
      map.objects.push({id:`selo-${t.x}-${t.y}`,type:"throne-seal",x:t.x,y:t.y,
        solid:!map.throneGateUnlocked,decorative:false,lockedUntil:"FINAL_DEFEATED"});
  }
  // Marcos da aproximação ao trono: braseros flanqueando o eixo
  // (sólidos, colisão = tile) + incrustação plana de latão no piso.
  for(const b of [{x:8,y:6},{x:12,y:6}]) if(!hasStruct(`brasero-${b.x}-${b.y}`)){
    map.structures.push({id:`brasero-${b.x}-${b.y}`,type:"brazier",x:b.x,y:b.y,width:1,height:1,
      opaque:true,depth:b.y,collision:[{...b}],passage:null,
      foreground:{x:b.x,y:b.y,width:1,height:1},background:null});
    map.objects.push({id:`brasero-${b.x}-${b.y}`,type:"brazier",x:b.x,y:b.y,solid:true,decorative:false});
  }
  const addChest=chest=>{ const old=map.chests.find(c=>c.id===chest.id);
    if(!old)map.chests.push(chest);
    else { if(!CHEST_CATEGORIES[old.category])old.category=chest.category;
      if(!CHEST_ORIENTATIONS.includes(old.orientation))old.orientation=chest.orientation; } };
  // Laterais: acessíveis antes do chefe, sistema de baús existente.
  addChest({id:"chest-3-lateral-1",x:3,y:4,opened:false,zone:"side",category:"raro",orientation:"frente34-dir"});
  addChest({id:"chest-3-lateral-2",x:17,y:4,opened:false,zone:"side",category:"raro",orientation:"frente34-esq"});
  // Atrás do trono: selados até FINAL_DEFEATED (tile bloqueado pelo
  // selo; depois de aberto, abrir é o fluxo normal e opened persiste
  // no mapa — recompensa não duplica).
  addChest({id:"chest-3-trono-1",x:7,y:1,opened:false,zone:"behind-throne",lockedUntil:"FINAL_DEFEATED",category:"lendario",orientation:"frente"});
  addChest({id:"chest-3-trono-2",x:13,y:1,opened:false,zone:"behind-throne",lockedUntil:"FINAL_DEFEATED",category:"lendario",orientation:"frente"});
  const bossRoom=(map.rooms||[]).find(r=>r.type==="boss");
  map.bossHall.throne={x:9,y:1,width:3,height:1};
  // Draughen (Vigia) em pé em frente ao trono, de frente p/ o jogador
  // que entra pelo arco ao sul: revelação visual, sem cinemática.
  map.bossHall.draughen={x:bossRoom?.cx??10,y:bossRoom?.cy??3,facing:"sul"};
  map.bossHall.approach={braziers:[{x:8,y:6},{x:12,y:6}],
    inlay:{x:9,y:5,width:3,height:3}};
  map.bossHall.sideChests=["chest-3-lateral-1","chest-3-lateral-2"];
  map.bossHall.sealedChests=["chest-3-trono-1","chest-3-trono-2"];
  return true;
}

function carveCorridor(grid,a,b,horizontalFirst){
  const cells=[]; let x=a.x,y=a.y; const step=()=>cells.push({x,y});
  const horiz=()=>{while(x!==b.x){grid[y][x]=0;step();x+=Math.sign(b.x-x);}};
  const vert=()=>{while(y!==b.y){grid[y][x]=0;step();y+=Math.sign(b.y-y);}};
  if(horizontalFirst){horiz();vert();}else{vert();horiz();} grid[y][x]=0;step(); return cells;
}
export const NEW_DUNGEON_ID = "masmorra_inicial";
// Nome oficial aprovado pelo proprietário (V48): Templo Esquecido.
// Id interno/save inalterados (masmorra_inicial) p/ compatibilidade.
export const DUNGEON_CONFIG = { id: NEW_DUNGEON_ID,
  name: "Templo Esquecido", floors: 3 };
export function generateFiniteFloor({seed=1,dungeonId="cripta_lume",floor=1}={}){
  if (dungeonId === NEW_DUNGEON_ID) return generateDesignedFloor({seed,floor});
  const rng=xorshift32(floorSeed(seed,dungeonId,floor)), W=21,H=15;
  for(let attempt=0;attempt<50;attempt++){
    const grid=Array.from({length:H},()=>Array(W).fill(1)), rooms=[];
    for(let i=0;i<160&&rooms.length<7;i++){
      const w=3+Math.floor(rng()*4),h=3+Math.floor(rng()*3),x=1+Math.floor(rng()*(W-w-2)),y=1+Math.floor(rng()*(H-h-2));
      if(rooms.some(r=>x<r.x+r.width+1&&x+w+1>r.x&&y<r.y+r.height+1&&y+h+1>r.y))continue;
      rooms.push({id:`r${rooms.length}`,type:"normal",x,y,width:w,height:h,cx:x+(w>>1),cy:y+(h>>1),cells:[],connections:[],visited:false,eventState:{},rewardState:{}});
    }
    if(rooms.length<5)continue;
    for(const r of rooms)for(let y=r.y;y<r.y+r.height;y++)for(let x=r.x;x<r.x+r.width;x++){grid[y][x]=0;r.cells.push({x,y});}
    // MST (Prim) + conexão extra = caminho alternativo
    const inTree=new Set([0]), edges=[];
    while(inTree.size<rooms.length){let best=null;
      for(const i of inTree)for(let j=0;j<rooms.length;j++){if(inTree.has(j))continue;
        const d=Math.abs(rooms[i].cx-rooms[j].cx)+Math.abs(rooms[i].cy-rooms[j].cy);
        if(!best||d<best.d)best={i,j,d};}
      edges.push(best);inTree.add(best.j);}
    const extra=[]; for(let i=0;i<rooms.length;i++)for(let j=i+1;j<rooms.length;j++)
      if(!edges.some(e=>(e.i===i&&e.j===j)||(e.i===j&&e.j===i)))extra.push({i,j,d:Math.abs(rooms[i].cx-rooms[j].cx)+Math.abs(rooms[i].cy-rooms[j].cy)});
    extra.sort((a,b)=>a.d-b.d); if(extra.length)edges.push(extra[0]);
    const corridors=edges.map((e,idx)=>{const cells=carveCorridor(grid,{x:rooms[e.i].cx,y:rooms[e.i].cy},{x:rooms[e.j].cx,y:rooms[e.j].cy},(idx+floor)%2===0);
      rooms[e.i].connections.push(rooms[e.j].id);rooms[e.j].connections.push(rooms[e.i].id);
      return {id:`c${idx}`,from:rooms[e.i].id,to:rooms[e.j].id,cells};});
    // distância de grafo a partir da sala inicial
    const dist={r0:0},q=[rooms[0]];
    while(q.length){const r=q.shift();for(const id of r.connections)if(dist[id]===undefined){dist[id]=dist[r.id]+1;q.push(rooms.find(x=>x.id===id));}}
    const sorted=[...rooms].sort((a,b)=>dist[b.id]-dist[a.id]);
    const startRoom=rooms[0], destRoom=sorted[0];
    startRoom.type="start"; startRoom.visited=true;
    const others=rooms.filter(r=>r!==startRoom&&r!==destRoom);
    const treasure=others[0], rest=others[1], mystery=floor===2?others[2]:null;
    if(treasure)treasure.type="treasure"; if(rest)rest.type="rest"; if(mystery)mystery.type="mystery";
    destRoom.type=floor===3?"boss":"normal";
    const regions={};
    for(const r of rooms){const type=(r.type==="start"||r.type==="rest")?"safe":r.type==="boss"?"boss_room":"normal";
      for(const c of r.cells)regions[key(c.x,c.y)]=type;}
    const chests=[];
    if(treasure)chests.push({id:`chest-${floor}-1`,x:treasure.cx,y:treasure.cy,opened:false,category:"comum",orientation:"frente"});
    const free=rooms.filter(r=>r.type==="normal").flatMap(r=>r.cells).filter(c=>!(c.x===destRoom.cx&&c.y===destRoom.cy));
    if(free.length) {const p=free[Math.floor(rng()*free.length)]; if(!chests.some(c=>c.x===p.x&&c.y===p.y))chests.push({id:`chest-${floor}-2`,x:p.x,y:p.y,opened:false,category:"comum",orientation:"frente"});}
    // arco demonstrativo na sala inicial, passagem central livre
    const sx=startRoom.x+1, sy=startRoom.y;
    const structures=[{id:"arco-lume",type:"arch",x:sx,y:sy,width:3,height:2,opaque:false,depth:sy+1,
      collision:[{x:sx,y:sy},{x:sx+2,y:sy}],passage:{x:sx+1,y:sy,w:1,h:2},
      foreground:{x:sx,y:sy,width:3,height:1},background:{x:sx,y:sy+1,width:3,height:1}}];
    // garante passagem e laterais sem bloquear início/saída
    grid[sy][sx+1]=0;grid[sy+1][sx+1]=0;
    const map={W,H,grid,start:{x:startRoom.cx,y:startRoom.cy},exit:{x:destRoom.cx,y:destRoom.cy},
      enemies:[],chests,floor,rooms,corridors,regions,structures,discovered:[],portalClaimed:false,
      finite:true,dungeonId,seed:floorSeed(seed,dungeonId,floor),
      exitState:{used:false},events:{restUsed:false,mysterySeen:false}};
    // arco só fica se não bloquear a única saída de alguma sala
    const reach=reachable(map,map.start.x,map.start.y);
    if(!rooms.every(r=>reach.has(key(r.cx,r.cy)))||!chests.every(c=>reach.has(key(c.x,c.y)))) map.structures=[];
    discover(map,map.start.x,map.start.y);
    return map;
  }
  throw new Error("geração finita falhou");
}
export function createExpedition(seed=Math.floor(Math.random()*2**31),now=Date.now()){
  const dungeon=generateFiniteFloor({seed,dungeonId:NEW_DUNGEON_ID,floor:1});
  return {schemaVersion:2,mode:"finite",runId:`run-${now.toString(36)}-${(seed>>>0).toString(36)}`,
    dungeonId:NEW_DUNGEON_ID,seed,status:"active",currentFloor:1,
    floors:[{floor:1,dungeon,player:{x:dungeon.start.x,y:dungeon.start.y,px:dungeon.start.x,py:dungeon.start.y}}],
    objective:{id:"defeat_guardian",status:"pending"},boss:{status:"pending",attempts:0},
    rewards:{completionClaimed:false},startedAt:now,completedAt:null};
}
export function currentFloorState(exp){ return exp?.floors?.find(f=>f.floor===exp.currentFloor)||null; }
// Salva o estado completo do andar de origem ANTES de trocar currentFloor:
// posição exata, mapa/descoberta, baús e eventos. Sem isto, após um rollback
// (snapshot clonado quebra a identidade player===floors[].player) a posição
// salva do andar de origem ficaria atrasada em relação ao último movimento.
export function saveFloorState(exp,dungeon,player){
  if(!exp||!dungeon||!player)return null;
  let f=exp.floors.find(x=>x.floor===exp.currentFloor);
  if(!f){f={floor:exp.currentFloor,dungeon,player};exp.floors.push(f);}
  f.dungeon=dungeon; f.player={x:player.x,y:player.y,px:player.px??player.x,py:player.py??player.y};
  return f;
}
export function ensureFloor(exp,floor){
  let f=exp.floors.find(x=>x.floor===floor);
  // Migração: andar 2 antigo (21x15, sem layoutId dos Selos) é substituído
  // pela planta fixa; progresso fora do andar é preservado.
  if(f && floor===2 && f.dungeon?.layoutId!=="selos-floor2-v1"){
    const dungeon=generateFiniteFloor({seed:exp.seed,dungeonId:exp.dungeonId,floor});
    f.dungeon=dungeon; f.player={x:dungeon.start.x,y:dungeon.start.y,px:dungeon.start.x,py:dungeon.start.y};
  }
  if(!f){const dungeon=generateFiniteFloor({seed:exp.seed,dungeonId:exp.dungeonId,floor});
    f={floor,dungeon,player:{x:dungeon.start.x,y:dungeon.start.y,px:dungeon.start.x,py:dungeon.start.y}};exp.floors.push(f);}
  exp.currentFloor=floor; return f;
}
export function guardianTemplate() { return economyGuardianTemplate(); }
export function claimCompletion(exp){
  if(!exp||exp.rewards?.completionClaimed)return null;
  exp.rewards.completionClaimed=true;exp.objective.status="completed";exp.boss.status="defeated";
  exp.status="completed";exp.completedAt=Date.now();return {status:"completed"};
}
export function reachable(map,sx,sy){
  const seen=new Set([key(sx,sy)]),q=[{x:sx,y:sy}];
  while(q.length){const p=q.shift();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy;
    if(x<0||y<0||x>=map.W||y>=map.H||map.grid[y][x]!==0||structureBlocks(map,x,y)||seen.has(key(x,y)))continue;
    seen.add(key(x,y));q.push({x,y});}}
  return seen;
}

/* ---------- Templo Esquecido (Prompt Mestre §3) ----------
   Andares desenhados (determinísticos, mesma arquitetura de mapa):
   1 entrada/exploração, 2 profundezas, 3 salão do chefe monumental.
   Salão: amplo, eixo central, colunas simétricas com colisão, altar,
   região BOSS_ROOM em TODOS os tiles (sem encontro aleatório).
   Assets ambientais: tiles existentes (chão/parede/escada/portal);
   pacote da Cripta em branch de artes ainda não integrado (relatório). */
const DESIGNED_LAYOUTS = {
  1: { rooms: [
    ["start",1,10,5,4],["normal",8,10,5,4],["treasure",15,10,5,4],
    ["normal",1,5,5,4],["normal",8,5,5,4],["rest",15,5,5,4],
    ["normal",8,1,5,3],["exit",15,1,5,3]],
    links: [[0,1],[1,2],[0,3],[1,4],[4,5],[4,6],[6,7],[3,4]],
    dangerous: [6,7] },
  2: { rooms: [
    ["start",15,10,5,4],["normal",8,10,5,4],["normal",1,10,5,4],
    ["rest",1,5,5,4],["mystery",8,5,5,4],["normal",15,5,5,4],
    ["treasure",1,1,5,3],["normal",8,1,5,3],["exit",15,1,5,3]],
    links: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,8],[4,7],[7,6],[1,4]],
    dangerous: [4,5,6,7,8] },
  3: { rooms: [
    ["boss",2,1,17,8],["rest",1,11,5,3],["start",8,11,5,3],["mystery",15,11,5,3]],
    links: [[2,1],[2,3],[2,0]],
    dangerous: [] },
};
export function generateDesignedFloor({seed=1,floor=1}={}){
  // Segundo andar: planta fixa do Domínio dos Selos, sem geração procedural.
  if (floor === 2) {
    const mapSeed = floorSeed(seed, NEW_DUNGEON_ID, floor);
    const map = buildSealFloor({ seed: mapSeed });
    map.seed = mapSeed;
    discover(map, map.start.x, map.start.y);
    return map;
  }
  const layout = DESIGNED_LAYOUTS[floor] || DESIGNED_LAYOUTS[1];
  const W=21,H=15, grid=Array.from({length:H},()=>Array(W).fill(1)), rooms=[];
  layout.rooms.forEach(([type,x,y,w,h],i)=>{
    const r={id:`r${i}`,type,x,y,width:w,height:h,cx:x+(w>>1),cy:y+(h>>1),
      cells:[],connections:[],visited:type==="start",eventState:{},rewardState:{}};
    if(type==="boss"){ r.cx=10; r.cy=3; } // altar no eixo do salão
    for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){grid[yy][xx]=0;r.cells.push({x:xx,y:yy});}
    rooms.push(r);
  });
  const corridors=layout.links.map(([a,b],idx)=>{
    const cells=carveCorridor(grid,{x:rooms[a].cx,y:rooms[a].cy},{x:rooms[b].cx,y:rooms[b].cy},idx%2===0);
    rooms[a].connections.push(rooms[b].id); rooms[b].connections.push(rooms[a].id);
    return {id:`c${idx}`,from:rooms[a].id,to:rooms[b].id,cells};
  });
  const startRoom=rooms.find(r=>r.type==="start");
  const bossRoom=rooms.find(r=>r.type==="boss")||null;
  const exitRoom=bossRoom||rooms.find(r=>r.type==="exit")||rooms.at(-1);
  // Colunas simétricas do salão (colisão) + altar decorativo atravessável.
  const structures=[], objects=[];
  if(bossRoom){
    for(const cx of [4,7,13,16]) for(const cy of [2,5]){
      structures.push({id:`coluna-${cx}-${cy}`,type:"column",x:cx,y:cy,width:1,height:1,
        opaque:true,depth:cy,collision:[{x:cx,y:cy}],passage:null,
        foreground:{x:cx,y:cy,width:1,height:1},background:null});
      objects.push({id:`coluna-${cx}-${cy}`,type:"column",x:cx,y:cy,solid:true,decorative:false});
    }
    for(let x=8;x<=12;x++)for(let y=2;y<=4;y++)
      objects.push({id:`altar-${x}-${y}`,type:"altar-inlay",x,y,solid:false,decorative:true,flat:true});
    // arco de entrada no eixo (passagem central livre, laterais sólidas)
    structures.push({id:"arco-salao",type:"arch",x:9,y:8,width:3,height:2,opaque:false,depth:9,
      collision:[{x:9,y:8},{x:11,y:8}],passage:{x:10,y:8,w:1,h:2},
      foreground:{x:9,y:8,width:3,height:1},background:{x:9,y:9,width:3,height:1}});
    grid[8][10]=0; grid[9][10]=0;
  }
  const regions={};
  rooms.forEach((r,i)=>{
    const type=r.type==="boss"?"boss_room"
      :(r.type==="start"||r.type==="rest")?"safe"
      :layout.dangerous.includes(i)?"dangerous":"normal";
    for(const c of r.cells) regions[key(c.x,c.y)]=type;
  });
  if(bossRoom){ // eixo de entrada também protegido até a porta do salão
    regions[key(10,8)]="boss_room"; regions[key(10,9)]="boss_room";
  }
  const chests=[];
  for(const r of rooms) if(r.type==="treasure")
    chests.push({id:`chest-${floor}-1`,x:r.cx,y:r.cy,opened:false,category:"comum",orientation:"frente"});
  const map={W,H,grid,start:{x:startRoom.cx,y:startRoom.cy},
    exit:{x:exitRoom.cx,y:exitRoom.cy},enemies:[],chests,floor,rooms,corridors,
    regions,structures,objects,discovered:[],portalClaimed:false,finite:true,
    dungeonId:NEW_DUNGEON_ID,seed:floorSeed(seed,NEW_DUNGEON_ID,floor),
    exitState:{used:false},events:{restUsed:false,mysterySeen:false},
    bossHall: bossRoom?{x:bossRoom.x,y:bossRoom.y,width:bossRoom.width,height:bossRoom.height,
      altar:{x:8,y:2,width:5,height:3},axisX:10}:null};
  if(bossRoom)ensureThroneHall(map); // V49.1 trono/selo/baús/marcos
  discover(map,map.start.x,map.start.y);
  return map;
}
export function dungeonFloorPlan(floor){
  const m=generateDesignedFloor({seed:1,floor});
  return {floor,W:m.W,H:m.H,start:m.start,exit:m.exit,
    rooms:m.rooms.map(r=>({id:r.id,type:r.type,x:r.x,y:r.y,width:r.width,height:r.height,cx:r.cx,cy:r.cy,connections:r.connections})),
    structures:m.structures.map(s=>({id:s.id,type:s.type,x:s.x,y:s.y,collision:s.collision})),
    regionCounts:Object.values(m.regions).reduce((a,t)=>(a[t]=(a[t]||0)+1,a),{})};
}
