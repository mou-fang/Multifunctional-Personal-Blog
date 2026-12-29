"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path"),fs=require("node:fs");
const P=require("../js/city-shuttle-oil-share"),F=require("../js/city-shuttle-fabric"),G=require("../js/city-shuttle-geometry");
const {shopCaption}=require("../js/city-shuttle-zine"),{pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");

const id=k=>P.ID+"-"+k;
const [mill,shop]=["press","bottle"].map(job=>F.ACTIVITY_ANCHORS.find(a=>a.oilJob===job));
test("the five-cup order can be corrected without accepting a short measure",()=>{
  let w=P.create(F.ACTIVITY_ANCHORS);
  const blocked=()=>w.update(null,.1,()=>true,false);
  blocked();
  assert.ok(!w.choose(id("mill"),id("am")));
  assert.equal(w.mission.targets[0].locate({}),null);
  w.update(null,.1,()=>true,true);
  assert.ok(w.choose(id("mill"),id("am")));
  const [x,y,z]=shop.slots[0].pose,p={x:x-1,y,z:z-.96,speed:0,yaw:Math.PI/2,crouched:true};
  const hold=(n,pose=p,clear=true)=>{for(let j=0;j<n;j++)w.update(pose,.1,()=>clear);};
  w.drain();hold(16,{...p,y:y+3});hold(12,{...p,yaw:0});hold(10,p,false);hold(5);hold(1,null);
  assert.equal(w.drain(),null);hold(39);
  assert.ok(!w.choose(id("shop"),id("seal")));
  assert.ok(w.choose(id("shop"),id("empty")));
  hold(23);const r=w.drain();assert.equal(r.left,3);w=P.create(F.ACTIVITY_ANCHORS,r);
  hold(16,{...p,z:z+.96});blocked();assert.ok(!w.choose(id("shop"),id("seal")));
  hold(1);assert.ok(w.choose(id("shop"),id("seal")));
  assert.equal(w.drain().last,1);assert.ok(!w.choose(id("shop"),id("seal")));
  assert.match(w.remark(),/碗底/);
  const b=new G.Builder("living");w.draw(b,[],[],[x,2,z]);
  assert.equal(b.objects.filter(o=>o.id.endsWith("-cap")).length,2);
  assert.ok(!b.objects.some(o=>o.values[17]||o.id.endsWith("-stream")));
  const frame={player:p,oilHint:"两家",interaction:{nearby:{id:id("shop")}}};
  assert.equal(shopCaption(frame,"street",false,true),"两家");
  assert.equal(shopCaption(frame,"street",true,true),"");
  assert.equal(shopCaption({...frame,railStatus:{}},"street",false,true),"");
});

test("the Worker takes the mill lane to the two measuring jars",async t=>{
  const root=path.resolve(__dirname,"..");
  const source=url=>fs.readFileSync(path.join(root,"js",url.split("?")[0]),"utf8");
  const bytes=fs.readFileSync(path.join(root,source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1]));
  let reply,ledger;
  const worker={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>{
    if(m.type==="oil-ledger")ledger=m.receipt;
    if(m.oilLedger)ledger=m.oilLedger;
    reply=m;
  },fetch:async()=>({ok:true,arrayBuffer:async()=>bytes})};
  worker.self=worker;const context=vm.createContext(worker);
  worker.importScripts=(...urls)=>urls.forEach(file=>vm.runInContext(source(file),context,{filename:file}));
  worker.importScripts("city-shuttle-worker.js");
  async function send(data){
    reply=null;await worker.onmessage({data});assert.notEqual(reply?.type,"error",reply?.message);return reply;
  }
  const b=new G.Builder(),site=b.site;

  b.site=function(name,...args){return name==="shijing-wai"?site.call(this,name,...args):{};};
  F.author(b);
  const [x,y,z]=mill.slots[0].pose,[a,,c]=shop.slots[0].pose;
  const spawn={x:x-1,y,z:z+.95,id:"oil-mill",yaw:Math.PI/2,pitch:0};
  const ready=await send({type:"init",control:"walk",wasmUrl:"local",stride:G.STRIDE,scene:b.finish().packed,spawn});
  assert.equal(ready.type,"ready");
  worker.life.people=worker.life.people.filter(p=>/^shijing-wai-mill-cross-street-[45]$/.test(p.path?.id));
  assert.ok(worker.life.people.length);
  const e=worker.engine,player=pedestrian(e,(x,y,z)=>Math.abs(y-.3775)<.06&&Math.abs(y-e.floor_height(x,z,y+.6,1.6))<.05);
  let serial=0;
  const frame=(flags=0)=>send({type:"frame",serial:++serial,view:"original",dt:.1,flags,weather:"clear",
    turnX:0,turnY:0,aspect:390/748,perspective:"first",reducedMotion:true});
  const action=async data=>(await send({type:"interaction",...data})).state.dialogue;
  async function visit(name,verb){
    const f=await frame();assert.equal(f.interaction.nearby?.id,id(name),JSON.stringify(f.player));
    const card=await action({action:"open",targetId:id(name)});assert.equal(card.targetId,id(name));
    const result=await action({action:"choose",choice:id(verb)});
    await action({action:"dismiss"});return result.text;
  }
  await frame();assert.match(await visit("mill","pm"),/夜班/);
  const walk=([x,,z])=>player.walk(x,z),lane=F.WALK_PATHS.find(r=>r.id==="shijing-wai-mill-side-alley-4-4");
  for(const p of mill.slots[0].outbound)walk(p);
  walk(mill.gate.pose);for(const p of lane.points)walk(p);
  player.walk(lane.points.at(-1)[0],shop.gate.pose[2]);
  walk(shop.gate.pose);for(const p of shop.slots[0].inbound)walk(p);
  async function pour(side,n,key){
    player.walk(a-1,c+side*.96);
    for(let i=0;i<5;i++)e.player_tick(1/60,0,i?0:(Math.PI/2-player.pose[3])*60/1.7,0);
    await frame();
    let f;for(let i=0;i<n;i++)f=await frame(1024);
    assert.equal(ledger[key],key==="left"?2:3,JSON.stringify([ledger,f.oilHint,f.player]));await frame();
  }
  await pour(-1,16,"left");await pour(1,23,"right");
  assert.match(await visit("shop","seal"),/末班车/);assert.equal(ledger.last,2);
  t.diagnostic(JSON.stringify({people:worker.life.people.length,...player.report(),keyframes:serial,ledger}));
});
