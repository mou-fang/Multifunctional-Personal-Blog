"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path"),fs=require("node:fs");
const W=require("../js/city-shuttle-weather-studio"),N=require("../js/city-shuttle-neighborhoods"),S=require("../js/city-shuttle-streets");
const G=require("../js/city-shuttle-geometry"),A=require("../js/city-shuttle-actors"),Z=require("../js/city-shuttle-zine");
const {liveMarkers}=require("../js/city-shuttle-atlas"),lot=N.WEATHER_STUDIO,id=k=>W.ID+"-"+k;
const {createSession}=require("../js/city-shuttle-interactions");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");

test("WX 6 freezes the take, requires a full steady exposure, and keeps both postcard seals on return",()=>{
  const mem=new Map(),store={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  let w;
  function open(){w=W.create(lot,W.load(store));}
  function tap(n,key){
    assert.ok(w.choose(id(n),id(key)));
    const save=w.drain();assert.ok(save);W.save(save,store);assert.equal(w.drain(),null);
    return save;
  }
  const unlit={rain:0,snow:0};
  const draw=()=>{
    const b=new G.Builder(),events=[],sounds=[];
    w.draw(b,sounds,events,[lot.x,2,lot.z],A,42,true);
    assert.ok(liveMarkers({events}).some(m=>m.name.includes(W.TITLE)));
    return b.finish().objects;
  };
  for(const [weather,at,track,ending] of [[{rain:.5,snow:0},"rain",0,"mail"],[{rain:.1,snow:.7},"ice",1,"air"]]){
    open();w.update(null,.1,weather);tap("host","start");open();w.update(null,.1,unlit);
    assert.ok(!w.choose(id("sun"),id("thread")));
    assert.ok(!w.choose(id("rec"),id(ending)));
    const queued=tap(at,"thread");open();assert.equal(queued.stage,2);
    const p={x:lot.x+2.66*track,z:lot.z-3.54,y:.36,speed:0,yaw:0};
    for(const bad of [{yaw:Math.PI},{x:p.x+.98},{speed:1},{y:4.1},{crouched:true}]){
      for(let i=0;i<12;i++)w.update({...p,...bad},.1,unlit);
      assert.equal(w.drain(),null);
    }
    for(let i=0;i<6;i++)w.update(p,.1,unlit);
    w.update(null,.1,unlit);
    for(let i=0;i<6;i++)w.update(p,.1,unlit);
    assert.equal(w.drain(),null);
    for(let i=0;i<6;i++)w.update(p,.1,unlit);
    assert.ok(draw().some(o=>o.id.endsWith("/ready")));
    const recording=w.drain();assert.equal(recording.stage,3);W.save(recording,store);open();
    const done=tap("rec",ending);
    assert.equal(done.latest,ending==="air"?3:-2);
    assert.ok(!w.choose(id("rec"),id(ending)));
    W.save(queued,store);open();assert.equal(W.load(store).rev,done.rev);
  }
  w.update(null,.1,unlit);tap("host","start");tap("host","return");open();
  const scene=draw();
  assert.equal(scene.filter(o=>o.id.includes("/seal-")).length,2);
  assert.equal(W.load(store).archive,3);
  assert.equal(W.load({getItem:()=>"{"}).rev,0);
  const session=createSession([w.mission]),p={...lot.places[0].stand,y:2};
  assert.equal(session.interact(p,null,{canReach:()=>false}),null);
  assert.equal(session.interact({...p,y:5},null,{canReach:()=>true}),null);
  const f={player:p,studioHint:"对焦"};
  assert.equal(Z.shopCaption(f,"street",false,true),"对焦");
  for(const block of [{railStatus:{}},{vehicleNearby:{}},{interaction:{dialogue:{}}}])
    assert.equal(Z.shopCaption({...f,...block},"street",false,true),"");
  assert.equal(Z.shopCaption(f,"street",true,true),"");
});

test("production Worker and WASM connect the pavement, host, sky plate, focus mark and REC desk",async t=>{
  const root=path.resolve(__dirname,"..");
  const source=url=>fs.readFileSync(path.join(root,"js",url.split("?")[0]),"utf8");
  const bytes=fs.readFileSync(path.join(root,source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1]));
  let reply,ledger;
  const worker={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>{
    if(m.type==="studio-ledger")ledger=m.receipt;
    if(m.studioLedger)ledger=m.studioLedger;
    reply=m;
  },fetch:async()=>({ok:true,arrayBuffer:async()=>bytes})};
  worker.self=worker;const context=vm.createContext(worker);
  worker.importScripts=(...urls)=>urls.forEach(file=>vm.runInContext(source(file),context,{filename:file}));
  worker.importScripts("city-shuttle-worker.js");
  async function send(data){
    reply=null;await worker.onmessage({data});assert.notEqual(reply?.type,"error",reply?.message);return reply;
  }
  const b=new G.Builder(),site=b.site;
  b.site=function(id,...args){return ["block-weather-studio","road-old-west-extension"].includes(id)?site.call(this,id,...args):{};};
  b.paintRuns=[];N.author(b);S.author(b);
  const spawn={x:lot.x-12.28,y:.41,z:lot.z,id:"studio-walk",yaw:0,pitch:0};
  const ready=await send({type:"init",control:"walk",wasmUrl:"local",stride:G.STRIDE,scene:b.finish().packed,spawn});
  assert.equal(ready.type,"ready");worker.life.people=[];
  const player=pedestrian(worker.engine),walk=(x,z)=>player.walk(x,z);
  let serial=0;
  const frame=()=>send({type:"frame",serial:++serial,view:"original",dt:.1,flags:0,weather:"clear",
    turnX:0,turnY:0,aspect:390/748,perspective:"first",reducedMotion:true});
  const action=async data=>(await send({type:"interaction",...data})).state.dialogue;
  async function visit(i,name,choice){
    const p=lot.places[i].stand;
    walk(p.x,lot.z);walk(p.x,p.z);
    const card=await action({action:"open",targetId:id(name)});
    assert.equal(card?.targetId,id(name));
    const result=await action({action:"choose",choice:id(choice)});
    assert.ok(result?.text);
    await action({action:"dismiss"});walk(p.x,lot.z);
    return result.text;
  }
  await frame();
  assert.match(await visit(0,"host","start"),/日光/);
  assert.match(await visit(1,"sun","thread"),/金线/);
  assert.equal(ledger.stage,2);
  walk(lot.x-2.66,lot.z);walk(lot.x-2.66,lot.z-3.54);
  let f;
  for(let i=0;i<16&&ledger.stage<3;i++)f=await frame();
  assert.equal(ledger.stage,3,JSON.stringify([f.player,f.studioHint]));
  assert.match(f.studioHint,/REC/);
  walk(lot.x-2.66,lot.z);
  assert.match(await visit(4,"rec","mail"),/棉织巷/);
  assert.deepEqual([ledger.stage,ledger.archive,ledger.latest],[0,2,-1]);
  walk(spawn.x,spawn.z);
  t.diagnostic(JSON.stringify({...player.report(),liveFrames:serial,objects:b.objects.length,ledger}));
});

test("WX 6 prevents a new ambient event from interrupting focus but keeps voluntary street games running",()=>{
  const sandbox=require("../js/city-shuttle-sandbox");
  for(const sky of [1,2,3]){
    const w=W.create(lot,{v:1,rev:2,stage:2,sky,latest:0,archive:0});
    const player={x:lot.x+(sky-2)*2.66,y:.36,z:lot.z-3.54,yaw:0,speed:0};
    const city=sandbox.create({firstDelay:.5});
    function step(action){
      city.update(.1,{player,ground:()=>.36,clear:()=>true,clock:{minutes:720},weather:{},
        action,deferAmbient:w.shooting(player)});
      const {active}=city.snapshot();
      w.update(active?null:player,.1,{});
      return active;
    }
    for(let i=0;i<15;i++)assert.equal(step(),null);
    assert.equal(w.drain()?.stage,3);
    assert.equal(w.shooting({...player,x:lot.x+14}),false);
    assert.equal(w.shooting({...player,y:4.5}),false);
    if(sky===1){
      const duck=step("hunt:duck");
      assert.equal(duck.kind,"duck");
      for(let i=0;i<12;i++)step();
      assert.ok(step().seconds<duck.seconds);
    }else{
      player.x=lot.x+14;
      assert.ok(step(),"ambient events resume on leaving the studio");
    }
  }
});
