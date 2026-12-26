"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const G=require("../js/city-shuttle-geometry");
const Fabric=require("../js/city-shuttle-fabric");
const Rubbing=require("../js/city-shuttle-dock-rubbing");
const {createSession}=require("../js/city-shuttle-interactions");
const {liveMarkers}=require("../js/city-shuttle-atlas");
const {upload}=require("../scripts/city-shuttle-audit-physics.cjs");

const stops=["dock-yard-tea-counter","dock-village-reel","dock-village-rim","dock-village-lamp"]
  .map(id=>Fabric.ACTIVITY_ANCHORS.find(a=>a.id===id));
function point(k,side=0){
  const slot=stops[k].slots.find(s=>!s.fixed);
  const [x,y,z]=slot.pose,s=Math.sign(Math.sin(slot.yaw));
  return {x:x-.98*s,y:y+1.63,z:z+side*.66*s};
}
function setup(ledger){
  const rub=Rubbing.create(Fabric.ACTIVITY_ANCHORS,ledger),session=createSession([rub.mission]);
  function hit(t,k,p=point(k),ctx={canReach:()=>true}){
    rub.tick(t,p);
    const id="rub-"+stops[k].id;
    assert.equal(session.interact(p,id,ctx)?.dialogue?.targetId,id);
    assert.equal(rub.press(id,p,t),true);
    return session.dismiss(p,ctx).nearby.label;
  }
  function draw(t,p,reduced=true,visits=null){
    rub.tick(t,p);
    const b=new G.Builder("living"),audio=[],events=[];
    rub.draw(b,audio,events,[p.x,p.y,p.z],visits,reduced);
    const objects=b.finish().objects;
    assert.ok(objects.every(o=>o.values[17]===0),"all new moving parts are non-solid");
    assert.equal(events.length,1);
    return {audio,event:events[0],pins:liveMarkers({events}),objects,
      has:key=>objects.some(o=>o.id.endsWith("/"+key))};
  }
  return {rub,session,hit,draw};
}

test("the receipt advances only at a full layer, never on a missed die, replay, stale input or departure",()=>{
  const {rub,session,hit,draw}=setup("5");
  const tea=point(0),centre=point(1),left=point(1,-1),right=point(1,1);
  const start=draw(0,tea);
  assert.ok(start.has("coaster")&&!start.has("tea"));
  assert.match(start.pins[0].name,/最后一杯/);
  assert.match(hit(.4,1,left),/拿杯垫/);
  assert.equal(rub.press("rub-dock-village-reel",tea,.6),false);
  assert.equal(rub.press("other",tea,.6),false);
  assert.equal(rub.takeLedger(),null);
  assert.match(hit(1,0),/收缆台/);
  assert.equal(rub.takeLedger(),1);
  assert.equal(rub.takeLedger(),null);
  assert.match(hit(4,3,point(3,1)),/去收缆台/);
  assert.match(hit(6,1,left),/印歪/);
  assert.match(hit(8,1,right),/待拓点/);
  hit(8.08,1,left);
  assert.equal(rub.takeLedger(),null);
  assert.match(hit(9,1,centre),/左点右线.*线点/);
  assert.ok(draw(10,centre).has("ink-0"));
  rub.tick(11,null);
  assert.match(hit(14,1,left),/印歪/);
  hit(15,1,right);rub.tick(16,tea);
  assert.match(hit(17,1,left),/印歪/);
  assert.equal(rub.takeLedger(),null);
  for(const ctx of [{carry:"parcel"},{vehicle:{kind:"cycle"}},{canReach:()=>false}])
    assert.equal(session.nearby(left,{canReach:()=>true,...ctx}),null);
  assert.equal(session.nearby({...left,y:left.y+4},{canReach:()=>true}),null);
});

test("a quiet, still workshop shows the full pattern and partial print even with a mechanic on duty",()=>{
  const {rub,hit,draw}=setup(3),p=point(3),anchor=stops[3],slot=anchor.slots[0];
  const trip=Object.freeze({anchor,slot,phase:"dwell",seconds:1.6});
  const guest=Object.freeze({activityTrip:trip});
  const visits={active:new Map([[42,guest]]),reserved:new Map([[slot.id,42]])};
  assert.match(hit(1,3),/线点点线/);
  const first=draw(1.1,p,true,visits),next=draw(1.8,p,true,visits);
  assert.equal(first.audio[0].kind,"paper-rustle");
  assert.equal(next.audio[0].kind,"trail-stamp");
  assert.notEqual(next.audio[0].event,draw(2.48,p,true,visits).audio[0].event);
  assert.deepEqual(first.objects,next.objects);
  assert.equal(first.objects.filter(o=>o.id.includes("/glyph-")).length,4);
  assert.ok(first.has("hull")&&first.has("wake")&&!first.has("lamp"));
  assert.ok(draw(2.5,p,false,visits).has("reader"));
  const right=point(3,1);
  assert.match(hit(5,3,right),/右线.*点点线/);
  assert.ok(draw(100,right,true,visits).has("ink-0"),"no deadline on rubbing");
  assert.equal(rub.takeLedger(),null);
  const far=draw(101,point(0));
  assert.equal(far.audio.length,0);
  assert.equal(far.event.station,"rub-dock-village-lamp");
});

test("the tea counter and three physical bays allow both strafe directions, sight, resume and return",async()=>{
  const root=path.join(__dirname,"..");
  const wasm=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,wasm)));
  const world=new G.Builder("metro"),site=world.site;
  world.site=function(id,...args){
    if(id==="dock-yard-microlot"||id==="dock-village")return site.call(this,id,...args);
    return {};
  };
  world.paintRuns=[];
  Fabric.author(world);
  const block=world.finish();
  upload(e,block);
  const ctx={canReach:(a,c)=>e.static_camera_distance(a.x,a.y,a.z,c.x,c.y,c.z)>.98};
  const state=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  const eye=()=>({x:state[0],y:state[1]+e.player_eye_height(),z:state[2]});
  let t=0,ledger=0;
  // Start separately at each walking-side map pin. Only the counter-width
  // movement is under test here, not a route across the whole district.
  for(const [k,sequence] of [[0,[0]],[1,[1,-1]],[2,[-1,1,-1]],[3,[1,-1,-1,1]],[0,[0]]]){
    const {rub,hit,draw,session}=setup(ledger),slot=stops[k].slots.find(s=>!s.fixed);
    const {pins:[pin],event}=draw(t,point(k));
    assert.equal(pin.id,"street.dock-rubbing");
    assert.equal(event.station,"rub-"+stops[k].id);
    assert.equal(e.reset_player(pin.x,pin.y,pin.z,slot.yaw,0),1);
    assert.ok(Math.hypot(state[0]-pin.x,state[2]-pin.z)<.002);
    rub.tick(t,eye());
    const target=session.nearby(eye(),ctx);
    assert.equal(target?.id,event.station);
    assert.ok(block.objects.some(o=>o.id===target.objectId&&o.values[17]));
    for(const side of sequence){
      const goal=point(k,side),s=Math.sign(Math.sin(slot.yaw));
      for(let i=0;i<55&&Math.abs(goal.z-state[2])>.03;i++){
        e.player_tick(1/60,(goal.z-state[2])*s>0?8:4,0,0);
        assert.equal(state[7],0,"clear lateral step");
        rub.tick(t+=1/60,eye());
      }
      assert.ok(Math.abs(goal.z-state[2])<.031);
      if(side)assert.match(session.nearby(eye(),ctx).label,side<0?/左点/:/右线/);
      hit(t+=.38,k,eye(),ctx);
    }
    ledger++;
    assert.equal(rub.takeLedger(),ledger);
    const snap=draw(t+.1,eye());
    assert.ok(snap.audio[0]?.oneShot);
    if(k)assert.ok(snap.has(["","wake","hull","lamp"][k]));
  }
  const home=setup(ledger),returned=home.draw(0,point(0));
  assert.equal(returned.pins.length,0);
  assert.ok(["tea","cup","coaster","wake","hull","lamp"].every(returned.has));
  assert.match(home.hit(1,0),/茶姨/);
  assert.equal(home.rub.takeLedger(),null);
});

test("only finished impressions persist, and the touch clue yields to tasks and transit",()=>{
  const Visits=require("../js/city-shuttle-street-visits"),Zine=require("../js/city-shuttle-zine");
  const items=new Map(),store={setItem:(k,v)=>items.set(k,v),getItem:k=>items.get(k)};
  Visits.fileTape(1,store);
  for(const i of [0,7,1.1,null,"4"])Visits.fileRubbing(i,store);
  assert.equal(Visits.readRubbing(store),0);
  for(const i of [1,2,3,4,5]){
    Visits.fileRubbing(i,store);Visits.fileRubbing(i-1,store);
    assert.equal(Visits.readRubbing(store),i);
    const restored=Rubbing.create(Fabric.ACTIVITY_ANCHORS,Visits.readRubbing(store));
    assert.equal(restored.takeLedger(),null);
  }
  assert.equal(Visits.readTape(store),1);
  for(const {id} of stops){
    const nearby={id:"rub-"+id,label:"左点 · 待拓点线"};
    const f={player:point(0),interaction:{nearby}};
    assert.equal(Zine.shopCaption(f,"street",false,true),nearby.label);
    assert.equal(Zine.shopCaption(f,"street",true,true),"");
    assert.equal(Zine.shopCaption({...f,busStatus:{}},"street",false,true),"");
  }
});
