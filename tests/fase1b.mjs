import assert from "node:assert";
import { cameraFor, visibleTiles, tileVisibility, discover, generateFiniteFloor, createExpedition, ensureFloor, guardianTemplate, claimCompletion, reachable, occlusionState, structureBlocks, saveFloorState } from "../js/expedition.js";
import { serializeDungeonRun, restoreDungeonRun, regionTypeAt, serializeBattle, restoreBattle } from "../js/rules.js";
import { drawDungeon, resetDungeonCamera, fogCacheStats, isWalkable } from "../js/dungeon.js";

// câmera 9x7, bordas, centro
const map={W:21,H:15,grid:Array.from({length:15},()=>Array(21).fill(0)),discovered:[]};
assert.deepEqual(cameraFor(map,10,7),{x:6,y:4,w:9,h:7});
assert.equal(cameraFor(map,0,0).x,0); assert.equal(cameraFor(map,20,14).x,12);
assert.equal(cameraFor(map,20,14).y,8);
console.log("câmera OK");
// visibilidade: parede bloqueia, descoberto persiste
map.grid[7][11]=1; map.grid[6][11]=1; map.grid[8][11]=1;
const vis=visibleTiles(map,10,7);
assert.ok(vis.has("10,7")); assert.ok(!vis.has("12,7"),"parede bloqueia");
discover(map,10,7); assert.equal(tileVisibility(map,0,0,10,7),"discovered");
assert.equal(tileVisibility(map,0,0,20,14),"unknown");
console.log("visibilidade OK");
// oclusão
const st={x:5,y:5,passage:{x:6,y:5,w:1,h:2}};
assert.equal(occlusionState(st,6,4),"before");
assert.equal(occlusionState(st,6,5),"behind");
assert.equal(occlusionState(st,6,8),"front");
console.log("oclusão OK");
// 200 sementes x 3 andares
for(let seed=1;seed<=200;seed++)for(let floor=1;floor<=3;floor++){
  const d=generateFiniteFloor({seed,floor});
  const r=reachable(d,d.start.x,d.start.y);
  assert.ok(r.has(`${d.exit.x},${d.exit.y}`),`saída ${seed}/${floor}`);
  for(const room of d.rooms)assert.ok(r.has(`${room.cx},${room.cy}`),`sala ${seed}/${floor}`);
  for(const c of d.chests)assert.ok(r.has(`${c.x},${c.y}`),`baú ${seed}/${floor}`);
  assert.ok(d.corridors.length>=d.rooms.length-1,"MST+extra");
  assert.equal(regionTypeAt(d,d.start.x,d.start.y),"safe");
  const rest=d.rooms.find(x=>x.type==="rest"); assert.ok(rest);
  assert.equal(regionTypeAt(d,rest.cx,rest.cy),"safe");
  if(floor===2)assert.ok(d.rooms.some(x=>x.type==="mystery"));
  if(floor===3){const boss=d.rooms.find(x=>x.type==="boss");assert.ok(boss);
    assert.equal(regionTypeAt(d,boss.cx,boss.cy),"boss_room");}
  // determinístico
  assert.deepEqual(generateFiniteFloor({seed,floor}).grid,d.grid);
}
console.log("200 sementes x3 OK");
// expedição, andares, voltar, recompensa única
const exp=createExpedition(42,1000);
assert.equal(exp.schemaVersion,2); assert.equal(exp.currentFloor,1);
ensureFloor(exp,2); ensureFloor(exp,3); ensureFloor(exp,2);
assert.equal(exp.floors.length,3); assert.equal(exp.currentFloor,2);
const saved=serializeDungeonRun(exp.floors[1].dungeon,exp.floors[1].player,exp);
const restored=restoreDungeonRun(JSON.parse(JSON.stringify(saved)));
assert.equal(restored.expedition.currentFloor,2);
assert.deepEqual(restored.dungeon.grid,exp.floors[1].dungeon.grid);
// legado continua legível
const legacy=restoreDungeonRun({dungeon:{grid:[[0]],enemies:[],chests:[],start:{x:0,y:0},exit:{x:0,y:0}},player:{x:0,y:0}});
assert.ok(legacy && !legacy.expedition);
const g=guardianTemplate(()=>0);
assert.equal(g.enemyId,"guardiao_cripta"); assert.equal(g.hp,68); assert.equal(g.coins,0,"V45: recompensa só via resolveBossRewards"); assert.equal(g.enemyLevel,3);
assert.deepEqual(claimCompletion(exp),{status:"completed"},"V45: conclusão sem recompensa dupla");
assert.equal(claimCompletion(exp),null,"recompensa uma vez");
assert.equal(exp.status,"completed");
console.log("expedição/guardião/recompensa OK");
console.log("FASE1B OK");

// render funcional: viewport, fog cache e ordem de oclusão
{
  globalThis.Image = class { constructor(){ this.complete=false; this.naturalWidth=0; } };
  const d = generateFiniteFloor({seed:42,floor:1});
  if(!d.structures.length) d.structures=[{id:"arco",x:d.start.x-1,y:d.start.y,width:3,height:2,collision:[],passage:{x:d.start.x,y:d.start.y,w:1,h:2}}];
  const st=d.structures[0];
  const mkCtx=()=>{ const ops=[]; const base={canvas:{width:450,height:350},ops,
    rect(x,y,w,h){ops.push(["rect",x,y,w,h])},
    fill(){ops.push(["fill",this.fillStyle])},
    ellipse(){ops.push(["ellipse",this.fillStyle])},
    fillRect(x,y,w,h){ops.push(["fillRect",this.fillStyle,x,y,w,h])},
    createRadialGradient:()=>({addColorStop(){}}),createPattern:()=>null};
    return new Proxy(base,{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}}); };
  const art={kind:"imp",colors:{body:"#111",belly:"#222",accent:"#333",eye:"#fff"}};
  const renderAt=(x,y)=>{ resetDungeonCamera(); const ctx=mkCtx();
    drawDungeon(ctx,d,{x,y,px:x,py:y},art,[],0); return ctx.ops; };
  // jogador na passagem (behind): viga do arco DEPOIS do treinador
  let ops=renderAt(st.passage.x, st.passage.y);
  const trainerIdx=ops.findIndex(o=>o[0]==="ellipse"&&o[1]==="rgba(0,0,0,.4)");
  const archIdx=ops.findIndex(o=>o[0]==="fillRect"&&o[1]==="#241d45");
  assert.ok(trainerIdx>=0&&archIdx>trainerIdx,"oclusão: frente após jogador atrás");
  // jogador ao sul (front): viga ANTES do treinador
  ops=renderAt(st.passage.x, Math.min(d.H-1,st.y+3));
  const t2=ops.findIndex(o=>o[0]==="ellipse"&&o[1]==="rgba(0,0,0,.4)");
  const a2=ops.findIndex(o=>o[0]==="fillRect"&&o[1]==="#241d45");
  if(a2>=0) assert.ok(a2<t2,"oclusão: frente antes do jogador à frente");
  // viewport: nenhum fillRect de tile muito fora do canvas
  const tileRects=ops.filter(o=>o[0]==="fillRect"&&o[4]<80);
  assert.ok(tileRects.every(o=>o[2]>-80&&o[2]<530&&o[3]>-80&&o[3]<430),"render só viewport");
  // V46: pilares do arco desenhados nos tiles de colisão somam poucos
  // rects; o limite é derivado do viewport (câmera 9x7 + margem = 11x9
  // tiles, <=4 rects/tile), não do mapa inteiro 21x15.
  assert.ok(tileRects.length < 11*9*4,"não percorre mapa inteiro");
  // fog cache: mesmo mapa/posição não recalcula
  resetDungeonCamera(); const before=fogCacheStats().computations;
  const ctx=mkCtx(); const pl={x:d.start.x,y:d.start.y,px:d.start.x,py:d.start.y};
  drawDungeon(ctx,d,pl,art,[],0); drawDungeon(ctx,d,pl,art,[],0.1); drawDungeon(ctx,d,pl,art,[],0.2);
  assert.equal(fogCacheStats().computations-before,1,"fog recalcula uma vez por posição");
  console.log("render viewport/fog/oclusão OK");
}
// Guardião: template -> battleRun serializado -> reload restaura atributos
{
  const d3=generateFiniteFloor({seed:7,floor:3});
  const t=guardianTemplate(()=>0);
  const battle={...t,foe:{alive:true},encounterId:"boss-1",returnPos:{x:d3.exit.x,y:d3.exit.y}};
  const saved=serializeBattle(battle,d3);
  assert.equal(saved.guardian,true); assert.equal(saved.enemyId,"guardiao_cripta");
  const restored=restoreBattle(JSON.parse(JSON.stringify(saved)),d3);
  assert.deepEqual([restored.name,restored.hp,restored.atk,restored.def,restored.xp,restored.coins,restored.guardian],
    [t.name,t.hp,t.atk,t.def,t.xp,t.coins,true],"reload restaura Guardião");
  console.log("guardião template/reload OK");
}

// oclusão: passagem caminhável x colisão lateral no mapa gerado (200 sementes)
{
  let withArch=0, passageOk=0;
  for(let seed=1;seed<=200;seed++)for(let floor=1;floor<=3;floor++){
    const d=generateFiniteFloor({seed,floor}); const st=d.structures[0]; if(!st)continue; withArch++;
    for(const c of st.collision){
      assert.equal(structureBlocks(d,c.x,c.y),true,`lateral bloqueia ${seed}/${floor}`);
      assert.equal(isWalkable(d,c.x,c.y),false,`lateral não caminhável ${seed}/${floor}`);
    }
    for(let y=st.passage.y;y<st.passage.y+st.passage.h;y++)
      for(let x=st.passage.x;x<st.passage.x+st.passage.w;x++){
        assert.equal(structureBlocks(d,x,y),false,`passagem livre ${seed}/${floor}`);
        assert.equal(isWalkable(d,x,y),true,`passagem caminhável ${seed}/${floor}`);
      }
    const r=reachable(d,d.start.x,d.start.y);
    if(r.has(`${st.passage.x},${st.passage.y}`))passageOk++;
    assert.equal(occlusionState(st,st.passage.x,st.passage.y),"behind");
    assert.equal(occlusionState(st,st.passage.x,st.y+3),"front");
  }
  assert.ok(withArch>400,`arcos presentes ${withArch}`);
  assert.equal(passageOk,withArch,"passagem alcançável em todo arco mantido");
  console.log("oclusão passagem/colisão gerada OK",withArch,"arcos");
}
// saveFloorState: origem exata mesmo com player desvinculado (pós-rollback)
{
  const e=createExpedition(9,1000); const d=e.floors[0].dungeon;
  const detached={x:d.exit.x,y:d.exit.y,px:d.exit.x,py:d.exit.y};
  saveFloorState(e,d,detached); ensureFloor(e,2);
  assert.deepEqual([e.floors[0].player.x,e.floors[0].player.y],[d.exit.x,d.exit.y],"origem exata");
  assert.equal(e.currentFloor,2);
  console.log("saveFloorState origem exata OK");
}
