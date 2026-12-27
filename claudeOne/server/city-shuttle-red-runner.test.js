"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path"),fs=require("node:fs");
const R=require("../js/city-shuttle-red-runner"),Z=require("../js/city-shuttle-zine"),Core=require("../js/city-shuttle-core");
const G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-neighborhoods"),Streets=require("../js/city-shuttle-streets");
const Actors=require("../js/city-shuttle-actors"),gate=Streets.STADIUM_GATE;
const player={x:gate.x,y:.38,z:gate.z+22.6,yaw:Math.PI,speed:0};
function tick(r,n,p=player,busy=false){for(let i=0;i<n;i++)r.update(p,.1,busy);}
function draw(r){
  const b=new G.Builder(),events=[],audio=[];
  b.skinPoses=[];b.skinEye=[player.x,2,player.z];
  const people=r.draw(b,audio,events,b.skinEye,Actors,true);
  assert.ok(b.objects.every(o=>o.values[17]===0),"only non-blocking dynamic geometry");
  return {people,events,audio,objects:b.objects,poses:b.skinPoses};
}
test("N 04: chance, invitation, ignored offer, wrong floor, invalidated token and free departure",()=>{
  const absent=R.create({gate,random:()=>.9});tick(absent,50);assert.equal(absent.view(),null);
  const r=R.create({gate,random:()=>0});
  tick(r,25,{...player,y:5});tick(r,25,{...player,carry:"parcel"});tick(r,25,player,true);
  assert.equal(r.view(),null);
  tick(r,2);assert.equal(r.view().phase,"omen");assert.ok(draw(r).audio.some(e=>e.kind==="paper-rustle"));
  tick(r,17);const offer=r.view();
  assert.ok(offer.e);assert.equal(draw(r).people,1);
  for(const bad of [{yaw:0},{speed:1},{crouched:true},{x:player.x+1.1}])assert.equal(r.join(offer.serial,{...player,...bad}),false);
  tick(r,2,{...player,yaw:0});tick(r,1);
  assert.equal(r.join(offer.serial,player),false);
  tick(r,203);assert.equal(r.view(),null);assert.equal(r.drain(),null);
  tick(r,120);assert.equal(r.view(),null);
  tick(r,150);assert.ok(r.join(r.view().serial,player));
  tick(r,1,{...player,z:player.z-3});
  assert.equal(r.view(),null);assert.equal(r.drain(),null);
  tick(r,165);assert.ok(r.join(r.view().serial,player));
  tick(r,1,player,true);assert.equal(r.view(),null);assert.equal(r.drain(),null);
  const hidden=R.create({gate,random:()=>0,reach:()=>false});tick(hidden,20);assert.equal(hidden.view().e,"");
});
test("an idle player misses the side and crouch beats, persistent pennants never take a previous win away",()=>{
  let raw="old";
  const store={getItem(){return raw;},setItem(k,v){raw=v;}};
  const won={v:1,tries:1,wins:1,best:4,last:4,pattern:0};
  assert.equal(R.load(store).tries,0);
  R.save(won,store);
  const r=R.create({gate,ledger:R.load(store),random:()=>0});
  tick(r,20);assert.ok(r.join(r.view().serial,player));
  const feedback=new Set();
  for(let i=0;i<180&&r.view()?.phase!=="bow";i++){
    tick(r,1);
    if(r.view()?.phase==="judge")feedback.add(r.view().guide);
  }
  assert.deepEqual(feedback,new Set(["踩偏","没压低","合拍"]));
  const slip=r.drain();assert.equal(r.drain(),null);assert.notEqual(slip.pattern,won.pattern);
  assert.deepEqual([slip.tries,slip.wins,slip.last,slip.best],[2,1,1,4]);
  R.save(slip,store);R.save(won,store);
  assert.deepEqual(R.load(store),slip);
  const back=R.create({gate,ledger:R.load(store)});
  const {objects,events}=draw(back);
  assert.match(events[0].detail,/上回 1\/4，最佳 4\/4/);
  assert.equal(objects.filter(o=>o.id.includes("stitch")).length,5);
  assert.notDeepEqual(objects[0].values.slice(7,10),objects.find(o=>o.id.endsWith("/cord-1")).values.slice(7,10));
});
test("N 04: original touch controls get a readable invitation and the live rail, shop and task prompts keep priority",()=>{
  const f={player,redRunner:{e:"比步",line:"阿绫"}};
  assert.match(Z.shopCaption(f,"street",false,true),/互动/);
  assert.equal(Z.shopCaption(f,"street",true,true),"");
  for(const busy of [{duelNear:{}},{interaction:{nearby:{id:"shop"}}},{vehicleNearby:{}},{railStatus:{}},
      {nightStreet:{}},{sandbox:{active:{}}},{interaction:{dialogue:{}}}])
    assert.equal(Z.runnerCue({...f,...busy}),null);
  const active={...f,redRunner:{active:true}};
  assert.equal(Z.modeFor(active),"gold");
  assert.equal(Z.modeFor({...active,vehicle:{kind:"train-ride"}}),"rail");
  assert.equal(Z.modeFor({...active,nightStreet:{}}),"street");
});

test("production Worker and WASM: gate pavement, four moving footprints and one low beat",async t=>{
  const root=path.resolve(__dirname,"..");
  const source=url=>fs.readFileSync(path.join(root,"js",url.split("?")[0]),"utf8");
  const bytes=fs.readFileSync(path.join(root,source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1]));
  let reply;
  const worker={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>{reply=m;},
    fetch:async()=>({ok:true,arrayBuffer:async()=>bytes})};
  worker.self=worker;const context=vm.createContext(worker);
  worker.importScripts=(...urls)=>urls.forEach(filename=>vm.runInContext(source(filename),context,{filename}));
  worker.importScripts("city-shuttle-worker.js");
  const real=worker.CityShuttleRedRunner;
  worker.CityShuttleRedRunner={...real,create:o=>real.create({...o,random:()=>0})};
  async function send(data){
    reply=null;await worker.onmessage({data});assert.notEqual(reply?.type,"error",reply?.message);return reply;
  }
  const b=new G.Builder(),site=b.site;
  b.site=function(id,...args){
    if(["block-stadium-north-gate","block-civic-birdnest","road-civic-north-west"].includes(id))
      return site.call(this,id,...args);
    return {};
  };
  b.paintRuns=[];N.author(b);Streets.author(b);
  const spawn={...player,id:"gate-sample",z:player.z-2.85,pitch:0};
  const ready=await send({type:"init",control:"walk",wasmUrl:"local",stride:G.STRIDE,scene:b.finish().packed,spawn});
  assert.equal(ready.type,"ready");
  worker.life.people=worker.life.people.filter(p=>/^stadium-(warmup|photo)-/.test(p.id));
  let serial=0;
  const frame=(keys={},dt=.1)=>send({type:"frame",serial:++serial,view:"original",dt,flags:Core.walkFlags(keys),
    turnX:0,turnY:0,aspect:390/748,perspective:"third",reducedMotion:true});
  let f=await frame({KeyW:true});
  assert.equal(f.redRunner?.phase,"omen");
  while(!f.redRunner?.e&&serial<35)f=await frame({KeyW:f.player.z<player.z-.18});
  assert.ok(Z.runnerCue(f)?.e);assert.ok(f.people.length>=2);assert.equal(f.duelNear,null);
  const token={type:"red-runner",serial:f.redRunner.serial};
  await send(token);await send(token);
  f=await frame();assert.equal(Z.modeFor(f),"gold");
  const frozen=await frame({},0);assert.deepEqual(frozen.redRunner,f.redRunner);
  const stamps=new Set(),seen=new Set();let metres=0,low=false;
  for(;serial<210&&!f.runnerLedger;){
    const q=f.redRunner;
    const right=q.guide.startsWith("→"),left=q.guide.startsWith("←"),before=f.player;
    f=await frame({KeyD:right,KeyA:left,KeyC:q.low&&!left&&!right});
    for(const s of f.audio)if(s.id==="stadium-red-runner-trail-stamp")stamps.add(s.event);
    if(q.phase==="judge"&&q.guide==="合拍")seen.add(q.beat);
    low||=f.player.crouched;
    metres+=Math.hypot(f.player.x-before.x,f.player.z-before.z);
    assert.ok(Math.abs(f.player.y-.38)<.005);
    assert.ok(f.geometry.length>0&&!f.duel);
  }
  assert.equal(seen.size,4);assert.ok(low&&metres>4&&stamps.size===4);
  assert.equal(f.runnerLedger.last,4);assert.equal(f.runnerLedger.wins,1);
  assert.equal(Z.modeFor(f),"street");assert.match(f.redRunner.line,/金穗/);
  assert.equal((await frame()).runnerLedger,undefined);
  t.diagnostic(JSON.stringify({objects:ready.objects,solids:ready.collisionObjects,frames:serial,metres,low,stamps:stamps.size}));
});
