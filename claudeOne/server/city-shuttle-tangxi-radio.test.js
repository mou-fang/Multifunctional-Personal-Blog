const assert=require("node:assert/strict"),test=require("node:test");
const fs=require("node:fs"),path=require("node:path");
const Fabric=require("../js/city-shuttle-fabric"),Radio=require("../js/city-shuttle-tangxi-radio");
const {readTape,fileTape}=require("../js/city-shuttle-street-visits");
const {createSession}=require("../js/city-shuttle-interactions");
const G=require("../js/city-shuttle-geometry");
const {upload}=require("../scripts/city-shuttle-audit-physics.cjs");

function setup(ledger){
  const dial=Radio.create(Fabric.ACTIVITY_ANCHORS,ledger),session=createSession([dial.mission]);
  const stations=["radio","tea","parcels"].map(name=>{
    const a=Fabric.ACTIVITY_ANCHORS.find(site=>site.id==="tangxi-"+name);
    const {pose:[x,y,z],yaw}=a.slots[0],s=Math.sign(Math.sin(yaw));
    return {x:x-s*1.03,y:y+1.63,z,s,id:"dial-"+a.id};
  });
  const mark=(k,offset=0)=>({...stations[k],z:stations[k].z+stations[k].s*offset});
  const hit=(time,k,offset=0,options={})=>{
    const eye=mark(k,offset),ctx={time,canReach:()=>true,...options};
    dial.tick(time,eye);
    const snapshot=session.interact(eye,eye.id,ctx);
    if(!snapshot)return null;
    assert.equal(snapshot.dialogue.targetId,eye.id);
    assert.equal(dial.press(eye.id,eye,time),true);
    return session.dismiss(eye,ctx).nearby.label;
  };
  const draw=(time,k,still=false)=>{
    const b=new G.Builder("living"),events=[],sounds=[],p=mark(k);
    dial.tick(time,p);
    dial.draw(b,sounds,events,[p.x,p.y,p.z],null,still);
    const objects=b.finish().objects;
    assert.ok(objects.length&&objects.every(o=>!o.values[17]));
    return {objects,sounds,goal:events[0].station};
  };
  return {dial,session,mark,hit,draw};
}

test("the dial, urn and lockers use reachable counter faces and real eye-height sight rays",async()=>{
  const root=path.join(__dirname,"..");
  const url=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,url)));
  const world=new G.Builder("metro"),site=world.site;
  world.site=function(id,...args){if(id==="tangxi")return site.call(this,id,...args);return {};};
  world.paintRuns=[];
  Fabric.author(world);
  const block=world.finish();upload(e,block);
  const {dial,session,mark}=setup();
  for(const k of [0,1,2])for(const offset of [-.65,.65]){
    const p=mark(k,offset);
    assert.ok(e.reset_player(p.x,p.y-1.63,p.z,0,0));
    const [x,y,z]=new Float32Array(e.memory.buffer,e.state_ptr(),3);
    const eye={x,y:y+e.player_eye_height(),z};
    const ctx={canReach:(a,d)=>e.static_camera_distance(a.x,a.y,a.z,d.x,d.y,d.z)>.98};
    dial.tick(4,eye);
    const offer=session.nearby(eye,ctx);
    assert.equal(offer?.id,p.id);
    assert.ok(block.objects.find(o=>o.id===offer.objectId&&o.values[17]));
    assert.equal(session.nearby({...eye,y:eye.y+4},ctx),null);
    assert.equal(session.nearby(eye,{canReach:()=>false}),null);
    assert.equal(session.nearby(eye,{...ctx,carry:"parcel"}),null);
  }
});

test("record tea at the green light, walk from one latch to the other, install each reel before saving",()=>{
  let {dial,mark,hit,draw}=setup();
  assert.match(hit(0,0),/站左边/);
  assert.match(hit(2,0,-.5),/茶炉巷/);
  assert.equal(draw(3,0).goal,mark(1).id);
  hit(10,1);
  assert.match(hit(10.7,1),/关早/);
  hit(12,1);
  assert.ok(draw(13.7,1,true).objects.some(o=>o.id.endsWith("stream")));
  assert.match(hit(13.8,1),/录好/);
  assert.equal(draw(14,1).goal,mark(0).id);
  assert.equal(dial.takeLedger(),null);
  hit(27,0);
  assert.equal(dial.takeLedger(),1);assert.equal(dial.takeLedger(),null);
  const storage=new Map(),store={getItem:key=>storage.get(key),setItem:(key,v)=>storage.set(key,v)};
  fileTape(1,store);
  ({dial,hit,draw}=setup(readTape(store)));
  assert.match(hit(0,0),/收信里/);
  assert.match(hit(2,2,.65),/左格/);
  hit(3,2,-.65);
  assert.match(hit(4,2,-.65),/右格/);
  assert.match(hit(5,2,.65),/两声都/);
  assert.equal(dial.takeLedger(),null);
  assert.match(hit(8,0),/齐了/);
  fileTape(dial.takeLedger(),store);
  assert.equal(readTape(store),3);
  assert.equal(draw(9.4,0).sounds[0].kind,"neon-tea");
  assert.equal(draw(11,0).sounds[0].kind,"paper-rustle");
  const again=setup(readTape(store));
  assert.match(again.hit(0,0),/报时/);assert.equal(again.dial.takeLedger(),null);
});

test("walking away, a full cup and returning an empty reel cannot count as a recording",()=>{
  const {dial,mark,hit,draw}=setup(-1);
  hit(0,0,-.66);hit(7,1);
  dial.tick(7.4,null);
  assert.match(hit(8.7,1),/等绿灯/);
  dial.tick(12,mark(1));
  assert.equal(draw(12.1,1).goal,mark(1).id);
  assert.match(hit(13,0),/归还/);
  hit(15,0,.7);
  assert.equal(draw(16,0).goal,mark(2).id);
  hit(17,2,-.65);dial.tick(18,mark(0));
  assert.match(hit(20,2,.65),/左格/);
  assert.equal(dial.takeLedger(),null);
  assert.equal(dial.press("other",mark(1),26),false);
});
