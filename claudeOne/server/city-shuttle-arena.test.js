const test=require("node:test"),assert=require("node:assert/strict");
const A=require("../js/city-shuttle-arena"),sites=require("../js/city-shuttle-arena-sites");
const D=require("../js/city-shuttle-duel"),K=D.INPUT;
const G=require("../js/city-shuttle-geometry"),Props=require("../js/city-shuttle-arena-props");
const Actors=require("../js/city-shuttle-duel-actors");
const eye=s=>({x:s.x,y:s.y+1.64,z:s.z}),visible=()=>true;
function draw(s){
  const b=new G.Builder("checks");
  Actors.draw(b,[0,280,0],s);
  const packet=b.finish();
  assert.ok(packet.packed.every(Number.isFinite));
  return packet.objects.map(v=>v.id);
}
function ticks(game,n,flags){
  for(let i=0;i<n;i++)game.step(1/120,flags,0);
  return game.snapshot();
}

test("physical register: distinct parcels, nearby floors, walls, one-shot receipts and persistence",()=>{
  assert.equal(sites.length,100);
  assert.equal(new Set(sites.map(s=>s.id)).size,100);
  assert.equal(new Set(sites.map(s=>s.note)).size,100);
  assert.equal(sites.filter(s=>s.type==="gpu").length,50);
  for(const s of sites)for(const other of sites)if(s!==other)
    assert.ok(Math.hypot(s.x-other.x,s.y-other.y,s.z-other.z)>4,s.no+" too near "+other.no);
  const shelf=A.create(),s=sites[0];
  assert.equal(shelf.markers().filter(m=>m.kind==="collectible").length,100);
  assert.equal(shelf.near(s,eye(s),()=>false),null);
  assert.equal(shelf.near({...s,y:s.y+3},eye(s),visible),null);
  assert.equal(shelf.near(null,eye(s),visible),null);
  const wanted=shelf.near(s,eye(s),visible);
  assert.equal(shelf.collect({...wanted,id:"lost-999"},s,eye(s),visible),null);
  assert.equal(shelf.collect(wanted,{...s,x:s.x+2.3},eye(s),visible),null);
  assert.equal(shelf.collect(wanted,s,eye(s),visible).unlock,"冰冻巨型金枪鱼");
  assert.equal(shelf.collect(wanted,s,eye(s),visible),null);
  assert.equal(shelf.count(),1);
  const saved=shelf.state();saved.found.push("lost-001","lost-000","<svg>");
  assert.deepEqual(A.create(saved).state(),shelf.state());
  assert.equal(A.create({version:2,found:[s.id]}).count(),0);
  assert.equal(A.create(saved).equip("keys",true).relic,"standard");
  assert.equal(shelf.near(s,eye(s),visible).rest,true);
  assert.equal(shelf.collect({...wanted,rest:true},s,eye(s),visible).action,"rest");
  assert.equal(shelf.equip("tuna",true).rested,true);
  assert.equal(shelf.equip("tuna",true).rested,false);
  assert.equal(shelf.markers().filter(m=>m.kind==="collectible").length,99);
});

test("all 100 props can be rendered and collected; final rig changes stamina and supply",()=>{
  const shelf=A.create(),unlocks=[];
  for(const s of sites){
    const b=new G.Builder("collectible");
    Props.city(b,shelf,[s.x,s.y+1.64,s.z],.95);
    const p=b.finish();
    assert.ok(p.objects.find(v=>v.id.includes("/parcel-"+s.id+"/")));
    assert.ok(p.packed.every(Number.isFinite));
    for(const {values} of p.objects)assert.equal(values[17],0,"the prop does not displace the walking capsule");
    const receipt=shelf.collect(shelf.near(s,eye(s),visible),s,eye(s),visible);
    if(receipt.unlock)unlocks.push([shelf.count(),receipt.unlock]);
  }
  assert.deepEqual(unlocks.map(r=>r[0]),[1,8,21,50]);
  const restored=A.create(shelf.state());
  assert.equal(restored.markers().filter(m=>m.kind==="collectible").length,0);
  assert.equal(restored.markers().filter(m=>m.kind==="sight").length,4);
  const game=D.create(restored.equip("twins",false));
  const v=ticks(game,60,K.glob);
  assert.equal(v.player.maxStamina,140);
  assert.ok(v.projectile&&v.player.exo);
  assert.equal(v.globs,3);
  assert.ok(draw(v).includes("checks/duel-player/exo-light-1"));
});

test("one rival counts only once; unique wins are a second path to the four relics",()=>{
  const shelf=A.create();
  for(let i=1;i<=9;i++){
    assert.equal(shelf.win("rival-"+i).action,"win");
    assert.equal(shelf.win("rival-"+i),null);
  }
  assert.equal(shelf.victories(),9);
  assert.equal(shelf.stock().length,5);
  const equipped=shelf.equip("signal",true);
  assert.equal(equipped.relic,"signal");
  assert.equal(equipped.exo,false);
});

test("guard edge parries a visible incoming swing; a held guard only blocks",()=>{
  const d=D.create();
  let v=d.snapshot();
  for(let i=0;i<600&&v.rival.mode!=="swing";i++)v=ticks(d,1,0);
  assert.equal(v.rival.mode,"swing");
  ticks(d,1,K.guard);
  const counter=ticks(d,17,0);
  assert.equal(counter.rival.mode,"stagger");
  assert.equal(counter.player.health,100);
  assert.ok(counter.effects.some(e=>e.kind==="parry"));
  assert.ok(draw(counter).some(id=>id.includes("/receipt-")));
  const block=ticks(D.create(),444,K.guard);
  assert.ok(block.player.health<100&&block.effects.some(e=>e.kind==="block"));
});

test("the offscreen stamp points along the real movement axes even after a camera orbit",()=>{
  const p={x:0,z:0,yaw:Math.PI,mode:"idle"},target={x:0,z:-3,viewYaw:0};
  assert.equal(A.aim(p,target),"↑ 3 米");
  assert.equal(A.aim(p,{...target,viewYaw:Math.PI/2}),"← 3 米");
  assert.equal(A.aim(p,{...target,viewYaw:-Math.PI/2}),"→ 3 米");
  assert.equal(A.aim(p,{...target,inside:true}),"按住格挡");
  assert.equal(A.aim({...p,mode:"guard"},{...target,inside:true}),"守圈中");
});

test("hold, release, leap and four distinct heavy actions have actual geometry and outcomes",()=>{
  const actions=[["tuna","splash","tuna-"],["signal","red","lamp-"],["keys","bluescreen","deck-"],["twins","suction","brass-"]];
  for(const [relic,effect,mesh] of actions){
    const d=D.create({relic});
    ticks(d,96,K.forward);ticks(d,6,K.heavy);
    const v=ticks(d,78,0);
    assert.ok(v.effects.some(e=>e.kind===effect),relic);
    assert.ok(v.rival.health<108);
    assert.ok(draw(v).some(id=>id.includes("/duel-player/"+mesh)),relic);
    if(relic==="twins")assert.ok(v.player.stamina>80);
    if(relic==="signal"||relic==="tuna")assert.equal(v.rival.mode,"stagger");
  }
  const held=D.create();
  assert.equal(ticks(held,110,K.heavy).player.mode,"windup");
  const released=ticks(held,1,0);
  assert.equal(released.player.mode,"swing");
  assert.ok(released.player.charge>.55);
  const leap=ticks(D.create({relic:"tuna"}),53,K.forward|K.heavy);
  assert.equal(leap.player.leap,true);
  assert.ok(leap.player.z<3.2&&leap.player.stamina<=60);
  draw(leap);
});

test("express queue has a separate, winnable three-stamp ending and an actual defeat",()=>{
  for(const profile of ["courier","sentinel","caretaker"]){
    const d=D.create({express:true,profile});
    const shapes=draw(d.snapshot());
    assert.ok(shapes.includes("checks/ticket/seal"));
    for(let i=0;i<1200;i++){
      const {phase,ticket:t,player:p}=d.snapshot();
      if(phase!=="active")break;
      d.step(1/60,t.inside?K.guard:K.forward,Math.atan2(t.x-p.x,p.z-t.z));
    }
    const s=d.snapshot();
    assert.equal(s.phase,"win");assert.equal(s.ticket.you,3);assert.equal(s.ticket.winner,"player");
    assert.equal(s.rival.health,s.rival.maxHealth);
    d.step(.1,K.heavy);assert.deepEqual(d.snapshot(),s);
  }
  const defeat=ticks(D.create({express:true}),2700,K.guard);
  assert.equal(defeat.phase,"loss");
  assert.equal(defeat.ticket.them,3);
  assert.ok(defeat.player.health>0);
});
