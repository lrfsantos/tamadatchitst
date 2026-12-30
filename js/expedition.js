// Fase 1B: mundo lógico, câmera, visibilidade e masmorra finita.
// Sem DOM/localStorage: app.js persiste via transact().
import { ENEMIES } from "./data.js?v=44";

export const CAMERA_VIEW = { w: 9, h: 7 };
export const VIEW_RADIUS = 4;
// Vigia do Santuário: chefe da Cripta (antes "Guardião da Cripta").
// O id interno antigo fica para compatibilidade de saves/batalhas.
export const GUARDIAN_CONFIG = { id:"guardiao_cripta", name:"Vigia do Santuário", hpMult:2, atkMult:1.25, defMult:1.2, xpMult:2, coins:[40,60] };
export const COMPLETION_REWARD = { coins:80, xp:50, item:"pocao" }; // pedra = drop probabilístico (rules.js)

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
export function structureBlocks(map,x,y){ return (map.structures||[]).some(s=>s.collision.some(c=>c.x===x&&c.y===y)); }

function carveCorridor(grid,a,b,horizontalFirst){
  const cells=[]; let x=a.x,y=a.y; const step=()=>cells.push({x,y});
  const horiz=()=>{while(x!==b.x){grid[y][x]=0;step();x+=Math.sign(b.x-x);}};
  const vert=()=>{while(y!==b.y){grid[y][x]=0;step();y+=Math.sign(b.y-y);}};
  if(horizontalFirst){horiz();vert();}else{vert();horiz();} grid[y][x]=0;step(); return cells;
}
export const NEW_DUNGEON_ID = "masmorra_inicial";
// Nome definitivo NÃO aprovado: config central, UI usa rótulo provisório.
export const DUNGEON_CONFIG = { id: NEW_DUNGEON_ID, name: null,
  provisionalLabel: "Nova masmorra inicial", floors: 3, publishBlocked: true };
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
    if(treasure)chests.push({id:`chest-${floor}-1`,x:treasure.cx,y:treasure.cy,opened:false});
    const free=rooms.filter(r=>r.type==="normal").flatMap(r=>r.cells).filter(c=>!(c.x===destRoom.cx&&c.y===destRoom.cy));
    if(free.length) {const p=free[Math.floor(rng()*free.length)]; if(!chests.some(c=>c.x===p.x&&c.y===p.y))chests.push({id:`chest-${floor}-2`,x:p.x,y:p.y,opened:false});}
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
  if(!f){const dungeon=generateFiniteFloor({seed:exp.seed,dungeonId:exp.dungeonId,floor});
    f={floor,dungeon,player:{x:dungeon.start.x,y:dungeon.start.y,px:dungeon.start.x,py:dungeon.start.y}};exp.floors.push(f);}
  exp.currentFloor=floor; return f;
}
export function guardianTemplate(rng=Math.random,hasCharm=false){
  const base=ENEMIES[ENEMIES.length-1],c=GUARDIAN_CONFIG;
  return {name:c.name,kind:"vigia",colors:{body:"#1e222b",belly:"#14171f",accent:"#6ce5e8",eye:"#6ce5e8"},enemyId:c.id,guardian:true,form:"normal",
    hp:Math.round(base.hp*c.hpMult),maxHp:Math.round(base.hp*c.hpMult),
    atk:Math.round(base.atk*c.atkMult),def:Math.round(base.def*c.defMult),spd:base.spd,
    xp:Math.round(base.xp*c.xpMult),bossState:"NORMAL_ACTIVE",rageHpMax:Math.round(base.hp*c.hpMult),coins:Math.round((c.coins[0]+Math.floor(rng()*(c.coins[1]-c.coins[0]+1)))*(hasCharm?1.25:1)),phase:"player"};
}
export function claimCompletion(exp){
  if(!exp||exp.rewards?.completionClaimed)return null;
  exp.rewards.completionClaimed=true;exp.objective.status="completed";exp.boss.status="defeated";
  exp.status="completed";exp.completedAt=Date.now();return {...COMPLETION_REWARD};
}
export function reachable(map,sx,sy){
  const seen=new Set([key(sx,sy)]),q=[{x:sx,y:sy}];
  while(q.length){const p=q.shift();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,y=p.y+dy;
    if(x<0||y<0||x>=map.W||y>=map.H||map.grid[y][x]!==0||structureBlocks(map,x,y)||seen.has(key(x,y)))continue;
    seen.add(key(x,y));q.push({x,y});}}
  return seen;
}

/* ---------- Nova masmorra inicial (Prompt Mestre §3) ----------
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
      objects.push({id:`altar-${x}-${y}`,type:"altar",x,y,solid:false,decorative:true});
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
    chests.push({id:`chest-${floor}-1`,x:r.cx,y:r.cy,opened:false});
  const map={W,H,grid,start:{x:startRoom.cx,y:startRoom.cy},
    exit:{x:exitRoom.cx,y:exitRoom.cy},enemies:[],chests,floor,rooms,corridors,
    regions,structures,objects,discovered:[],portalClaimed:false,finite:true,
    dungeonId:NEW_DUNGEON_ID,seed:floorSeed(seed,NEW_DUNGEON_ID,floor),
    exitState:{used:false},events:{restUsed:false,mysterySeen:false},
    bossHall: bossRoom?{x:bossRoom.x,y:bossRoom.y,width:bossRoom.width,height:bossRoom.height,
      altar:{x:8,y:2,width:5,height:3},axisX:10}:null};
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
