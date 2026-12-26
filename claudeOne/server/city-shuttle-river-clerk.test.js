"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const River=require("../js/city-shuttle-river-clerk");
const Atlas=require("../js/city-shuttle-atlas");
const Vehicle=require("../js/city-shuttle-vehicle-control");
const Boat=require("../js/city-shuttle-boat-drive");
const Heli=require("../js/city-shuttle-helicopter-drive");
const Actors=require("../js/city-shuttle-actors");
const Rotor=require("../js/city-shuttle-rotorcraft");
const {EAST:pad}=require("../js/city-shuttle-helipads");
const Geometry=require("../js/city-shuttle-geometry");
const Audio=require("../js/city-shuttle-audio");
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const open={riverClerk:River,clear:()=>true,cameraClear:()=>1};
const west={kind:"boat",boundary:true,waterEdge:"西",pose:{x:-3091.1,y:Boat.WATER,z:933,yaw:-Math.PI/2}};
const narrow=320/568;

function art(draw){
  const b=new Geometry.Builder("live"),audio=[];
  draw(b,audio);
  const result=b.finish();
  assert.ok(result.packed.every(Number.isFinite));
  assert.ok(result.objects.every(row=>row.values[17]===0),"the temporary escort must not create a collider");
  const part=name=>result.objects.find(row=>row.id==="live/river-clerk/"+name)?.values;
  return {part,audio,packed:result.packed,site:b.sites[0]};
}
function screenPoint(state,point,aspect){
  const [x,y,z,yaw,pitch]=state,dx=point[0]-x,dy=point[1]-y,dz=point[2]-z;
  const across=dx*Math.cos(yaw)+dz*Math.sin(yaw);
  const ahead=dx*Math.sin(yaw)-dz*Math.cos(yaw);
  const depth=ahead*Math.cos(pitch)+dy*Math.sin(pitch);
  assert.ok(depth>.2);
  return [across/(depth*.62*aspect),(dy*Math.cos(pitch)-ahead*Math.sin(pitch))/(depth*.62)];
}
function assertInSight(state,point,aspect){
  const q=screenPoint(state,point,aspect);
  assert.ok(q.every(n=>Math.abs(n)<.975),JSON.stringify({state,point,q}));
  return q;
}

// Here the water is clear, so we can isolate the true limits and controls.
// The companion page replay uses the production collision map and Worker.
test("launch and rotorcraft reach their own stops, hold under throttle, then reset for a second crossing",()=>{
  const boat=Vehicle.create({boat:Boat.create()},{...open,ground:()=>.16});
  const helicopter=Vehicle.create({helicopter:Heli.create()},{...open,ground:()=>pad.y});
  const entry=new Actors.Emitter(null,{...pad,y:pad.y-Rotor.SKID_Y}).point(Rotor.ENTRY);
  const shore={x:pad.x+entry[0],z:pad.z+entry[2],y:pad.y};
  for(const dir of ["西","南","北"]){
    const air=dir!=="西",drive=air?helicopter:boat;
    assert.ok(drive.board(air?Heli.ID:Boat.ID,air?shore:{...Boat.SPAWN,y:.16}));
    if(air)for(let n=0;n<90;n++)drive.update(.1,256);
    for(let i=0;i<2200&&!drive.current().boundary;i++){
      const {yaw,z}=drive.current().pose;
      const turn=wrap((air?(dir==="南"?0:Math.PI):-Math.PI/2)-yaw);
      const steer=!air&&z>955?0:turn>(air?.044:.12)?4:turn<-(air?.044:.12)?8:0;
      drive.update(.1,air&&steer?steer:1|steer);
    }
    const v=drive.current(),p=v.pose;
    assert.equal(v.waterEdge,dir);
    assert.equal(v.blocked,false);
    if(dir==="南")assert.ok(p.z>4464&&p.z<4500);
    if(dir==="北")assert.ok(p.z< -4584&&p.z> -4620);
    if(!air)assert.ok(p.x< -3091&&p.x> -3100);
    drive.update(.1,1|4|256);
    const first=drive.frame(true,.1,0,0,{seconds:.1,aspect:narrow});
    const cue=first.vehicle.riverClerk;
    assert.equal(cue.edge,dir);
    assert.equal(cue.visit,dir==="北"?2:1);
    assert.equal(first.vehicle.speed,0);
    assert.equal(drive.render.firstPerson,false);
    const b=art(drive.render.riverClerk);
    const boatScreen=assertInSight(first.state,b.part("card-face"),narrow);
    const pilotScreen=assertInSight(first.state,[p.x,p.y+1,p.z],narrow);
    assert.ok(Math.hypot(boatScreen[0]-pilotScreen[0],boatScreen[1]-pilotScreen[1])>.20);
    assert.ok(Math.hypot(p.x-b.site.x,p.z-b.site.z)>(air?Rotor.ROTOR_RADIUS+3:6));
    assert.equal(drive.leave(),false);
    for(let i=0;i<63;i++){
      drive.update(.1,1|8|512);
      const f=drive.frame(false,.1,.9,-.3,{seconds:.1,aspect:narrow});
      assert.deepEqual([f.player.x,f.player.y,f.player.z],[p.x,p.y,p.z]);
      if(i===62)assert.equal(f.vehicle.riverClerk.remaining,0);
    }
    drive.reset();
    assert.equal(drive.render.riverClerk,null);
    assert.equal(drive.frame(false,.1,0,0),null);
  }
});

test("only a clear sweep and both camera rays permit the folded boat, never a fixed wing",()=>{
  const check=(extra,v=west)=>River.create({...open,...extra}).frame(v,{seconds:.1,aspect:narrow});
  assert.equal(check({clear:()=>false}),null);
  assert.equal(check({cameraClear:()=>.92}),null);
  assert.equal(check({cameraClear:(eye,target)=>target[2]===west.pose.z?.72:1}),null);
  assert.equal(check({}, {...west,kind:"plane"}),null);
  assert.equal(check({}, {...west,boundary:false}),null);
  assert.equal(check({}, {...west,pose:{...west.pose,z:1111}}),null);
  // Block just the approach, not the final berth, to force the opposite side.
  const swapped=check({clear:(x,y,z)=>!(x>west.pose.x+3.5&&z>west.pose.z+9)});
  const scene=art(swapped.draw);
  assert.ok(scene.site.z<west.pose.z-9);
  assert.ok(Boat.channel(scene.site.x,scene.site.z));
});

test("one trip survives rotation and pause, presents the split seal and six audible syllables, and honors reduced motion",()=>{
  const clerk=River.create(open),sounds=new Set();
  let last,ticket;
  for(let i=0;i<=60;i++){
    const aspect=i<19?narrow:i<38?640/320:390/844;
    const f=clerk.frame(west,{seconds:.1,aspect}),b=art(f.draw),s=b.audio[0];
    assert.equal(s.oneShot,true);assert.equal(s.event,1);assert.equal(s.riverVisit,1);
    assert.ok(Audio.attenuation(s.kind,Math.hypot(f.state[0]-s.x,f.state[1]-s.y,f.state[2]-s.z),s.radius)>0);
    sounds.add(s.kind);
    if(f.cue.phase!=="glide"){
      for(const part of ["eye--1","hat-seal","stub-1","edge-lantern","bow--1-1","bow-1-1"]){
        const point=b.part(part);
        assertInSight(f.state,part.startsWith("bow")?point.slice(6,9):point,aspect);
      }
    }
    if(i===21){
      const frozen=clerk.frame(west,{seconds:0,aspect});
      assert.deepEqual(f.cue,frozen.cue);
      assert.deepEqual(b.packed,art(frozen.draw).packed);
      ticket=b.part("stub-1");
      assert.equal(b.part("seal-half-1"),undefined);
    }
    last={b,f};
  }
  assert.deepEqual([...sounds],["browse-bell","river-call","trail-stamp","paper-rustle"]);
  assert.ok(last.b.part("seal-half--1")&&last.b.part("seal-half-1"));
  assert.ok(last.b.part("stub-1")[1]>ticket[1]+.3);
  assert.equal(last.f.cue.remaining,0);
  const pcm=Audio.synthesize("river-call",Audio.RATE,2.22);
  for(const t of [.22,.57,.94,1.3,1.7,2.05]){
    const range=pcm.slice(Math.floor((t-.04)*Audio.RATE),Math.ceil((t+.04)*Audio.RATE));
    assert.ok(range.some(x=>Math.abs(x)>.05));
  }
  assert.ok(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<.89));
  clerk.reset();
  const quiet=()=>clerk.frame(west,{seconds:1,aspect:narrow,reduced:true});
  const start=quiet();quiet();const hold=quiet();
  assert.equal(start.cue.visit,2);assert.deepEqual(start.state,hold.state);
  assert.deepEqual(art(start.draw).packed,art(hold.draw).packed);
  quiet();const stamped=quiet();
  assert.ok(art(stamped.draw).part("seal-half-1"));
  assert.deepEqual(art(stamped.draw).part("stub-1"),art(start.draw).part("stub-1"));
});

test("keyboard, timeout, blocked landing and stale taps share a single free return to the registered promenade",()=>{
  const landing={id:"finance-promenade",x:11,z:15};
  const arrivals=[],nodes=[];
  const stage={append(el){nodes.push(el);},ownerDocument:{createElement(){
    const parts=new Map();
    return {classList:{add(){}},setAttribute(){},remove(){nodes.splice(nodes.indexOf(this),1);},
      querySelector(k){if(!parts.has(k))parts.set(k,{});return parts.get(k);}};
  }}};
  const atlas=Atlas.riverClerk({root:{querySelector:()=>stage},starts:[landing],returnToCity:s=>arrivals.push(s)});
  const visit=(remaining,kind="boat")=>({time:3,vehicle:{kind,boundary:true,riverClerk:{edge:"西",remaining,phase:"call"}}});
  atlas.update(visit(0,"plane"));assert.equal(arrivals.length,0);
  atlas.update(visit(5));assert.equal(nodes.length,1);
  const button=nodes[0].querySelector("button");
  assert.ok(atlas.returnTicket());assert.equal(button.disabled,true);
  assert.equal(button.onclick(),false);
  atlas.update(visit(0));assert.deepEqual(arrivals,[landing]);
  atlas.blocked();
  assert.equal(button.disabled,false);
  atlas.update(visit(0));atlas.update(visit(0));assert.equal(arrivals.length,1);
  assert.ok(button.onclick());assert.equal(arrivals.length,2);
  atlas.update({time:4,player:landing});
  assert.equal(button.onclick,null);
  assert.equal(nodes.length,1);assert.equal(nodes[0].className,"ca-ticket");
  assert.equal(atlas.returnTicket(),false);
  atlas.update({time:4.01,player:landing});assert.equal(nodes.length,1);
  atlas.update({time:8,player:landing});assert.equal(nodes.length,0);
  atlas.update(visit(4,"helicopter"));atlas.update(visit(0,"helicopter"));atlas.update(visit(0,"helicopter"));
  assert.equal(arrivals.length,3);
  atlas.update({time:9,player:{x:90,z:83}});assert.equal(nodes.length,0,"manual reset is not a receipt");
  atlas.update({vehicle:{kind:"boat",boundary:true}});
  atlas.update({vehicle:{kind:"boat",boundary:true}});
  assert.equal(arrivals.length,4,"no safe slot uses the immediate return once");
  atlas.destroy();assert.equal(atlas.returnTicket(),false);assert.equal(nodes.length,0);
});

test("skipping the stamp is free, only confirmed arrivals save a direction, and the clerk remembers the half-ticket",()=>{
  const landing={id:"finance-promenade",x:1,z:2},kept=new Map(),nodes=[];
  const storage={getItem:k=>kept.get(k),setItem:(k,v)=>kept.set(k,v)};
  const stage={append(el){nodes.push(el);},ownerDocument:{defaultView:{localStorage:storage},createElement(){
    const parts=new Map();
    return {classList:{add(){}},setAttribute(){},remove(){nodes.splice(nodes.indexOf(this),1);},
      querySelector(k){if(!parts.has(k))parts.set(k,{});return parts.get(k);}};
  }}};
  const start=()=>Atlas.riverClerk({root:{ownerDocument:stage.ownerDocument,querySelector:()=>stage},starts:[landing],returnToCity:s=>s===landing});
  let clerk=start();
  const enter=(edge,phase="stamp")=>clerk.update({time:1,vehicle:{kind:"helicopter",boundary:true,riverClerk:{edge,phase,remaining:1}}});
  const land=()=>clerk.update({time:2,player:landing});
  enter("北","glide");assert.ok(clerk.returnTicket());land();assert.equal(kept.size,0);
  enter("西");assert.ok(clerk.returnTicket());clerk.blocked();assert.equal(kept.size,0);
  assert.ok(clerk.returnTicket());land();
  assert.deepEqual([...kept.values()],["西"]);
  clerk.destroy();clerk=start();enter("西","glide");
  assert.match(nodes[0].querySelector("small").textContent,/上回/);
  for(const dir of "西北南东"){
    enter(dir);assert.ok(clerk.returnTicket());land();
  }
  assert.deepEqual([...kept.values()],["西北南东"]);
  assert.match(nodes[0].querySelector("strong").textContent,/四方齐印/);
  clerk.destroy();assert.equal(nodes.length,0);
});
