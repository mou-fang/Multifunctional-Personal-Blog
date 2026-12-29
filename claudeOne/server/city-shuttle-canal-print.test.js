"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path"),fs=require("node:fs");
const P=require("../js/city-shuttle-canal-print"),S=require("../js/city-shuttle-streets"),G=require("../js/city-shuttle-geometry");
const {shopCaption}=require("../js/city-shuttle-zine"),{pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");
const stops=S.PRINT_STOPS,[shed,post]=stops,id=k=>P.ID+"-"+k;

test("returning under cover fixes the image only in the right window, and both editions persist",()=>{
  const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  let w;
  const revive=()=>{w=P.create(stops,P.load(storage));};
  function save(){const r=w.drain();assert.ok(r);P.save(r,storage);assert.equal(w.drain(),null);return r;}
  function act(key){assert.ok(w.choose(id(key==="post"?"mail":"shed"),id(key)));return save();}
  const pad={x:shed.x+1.94,y:.40,z:shed.front+5.06},inside={...pad,z:shed.front+3.6};
  function hold(p,n,rain=0){for(let i=0;i<n;i++)w.update(p,.1,rain,(x,y,z)=>z<shed.front+4.1);}
  function art(i){
    const b=new G.Builder("living");
    w.draw(b,[],[],[stops[i].x,2,stops[i].z]);const obj=b.finish().objects;
    assert.ok(obj.every(o=>!o.values[17]));return obj.map(o=>o.id.split("/").at(-1));
  }
  revive();const first=act("pm");
  hold({...pad,y:5},38);hold(inside,1);assert.equal(w.drain(),null);
  hold(pad,14);assert.ok(!art(0).includes("margin"));hold(inside,1);assert.equal(w.drain(),null);
  hold(pad,60);assert.match(w.hint(),/晒过头/);assert.ok(!art(0).includes("margin"));hold(inside,1);assert.equal(w.drain(),null);
  assert.ok(!w.choose(id("mail"),id("post")));
  act("giveback");
  for(const [key,wet,bit] of [["pm",true,2],["am",false,3]]){
    act(key);revive();hold(pad,37,wet?.8:0);
    assert.match(w.hint(),/快回/);
    assert.equal(art(0).filter(k=>k.startsWith("meter-")).length,4);
    assert.ok(art(0).includes("margin"));hold(inside,1);
    assert.equal(save().wet,wet);revive();
    assert.ok(art(1).includes(wet?"right-lamp":"right-basket"));
    assert.equal(w.marker().phase,"deliver");assert.match(w.marker().label,/运河邮局/);
    assert.equal(act("post").album,bit);assert.ok(!w.choose(id("mail"),id("post")));
    P.save(first,storage);revive();assert.match(w.remark(true),wet?/灯/:/橘子/);
    assert.ok(art(1).includes("right-stamp"));assert.equal(art(1).includes("right-rain-0"),wet);
    assert.equal(P.load(storage).rainMarks,2);
  }
  assert.ok(art(0).includes("return-1-stamp")&&art(1).includes("return-2-stamp"));
  assert.ok(art(0).includes("return-2-rain-0")&&!art(0).includes("return-1-rain-0"));
  // v1 cards made before the cabinet upgrade have no record of rainfall.
  const old={...P.load(storage)};delete old.rainMarks;
  w=P.create(stops,old);
  assert.ok(art(1).includes("return-2-stamp")&&!art(1).includes("return-2-rain-0"));
  revive();act("pm");hold(pad,26);hold(inside,1);save();
  assert.equal(act("post").rainMarks,0);
  const f={player:pad,canalHint:"回棚"};
  assert.equal(shopCaption(f,"street",false,true),"回棚");
  assert.equal(shopCaption({...f,railStatus:{}},"street",false,true),"");
  assert.equal(shopCaption(f,"street",true,true),"");
});

test("production Worker exposes the negative at the real awning and walks it to the canal post",async t=>{
  const root=path.resolve(__dirname,"..");
  const source=url=>fs.readFileSync(path.join(root,"js",url.split("?")[0]),"utf8");
  const bytes=fs.readFileSync(path.join(root,source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1]));
  let reply,ledger;
  const worker={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>{
    if(m.type==="canal-ledger")ledger=m.receipt;
    if(m.canalLedger)ledger=m.canalLedger;
    reply=m;
  },fetch:async()=>({ok:true,arrayBuffer:async()=>bytes})};
  worker.self=worker;const context=vm.createContext(worker);
  worker.importScripts=(...urls)=>urls.forEach(file=>vm.runInContext(source(file),context,{filename:file}));
  worker.importScripts("city-shuttle-worker.js");
  async function send(data){
    reply=null;await worker.onmessage({data});assert.notEqual(reply?.type,"error",reply?.message);return reply;
  }
  const b=new G.Builder(),site=b.site;
  b.site=function(name,...args){return ["road-cultural-west","road-civic-south","junction-civic-services","road-canal-city-cross",
    "road-canal-east-local","road-cultural-cross"].includes(name)?site.call(this,name,...args):{};};
  b.paintRuns=[];S.author(b);
  const spawn={x:shed.x+1.94,y:.40,z:shed.z,id:"canal-walk",yaw:0,pitch:0};
  const ready=await send({type:"init",control:"walk",wasmUrl:"local",stride:G.STRIDE,scene:b.finish().packed,spawn});
  assert.equal(ready.type,"ready");
  worker.life.people=worker.life.people.filter(p=>p.path?.id==="cultural-west-sidewalk");
  assert.equal(worker.life.people.length,17);
  const e=worker.engine;
  const player=pedestrian(e,(x,y,z)=>y>.24&&y<3.5&&Math.abs(y-e.floor_height(x,z,y+.6,1.6))<.04),walk=player.walk;
  let serial=0;
  const frame=()=>send({type:"frame",serial:++serial,view:"original",dt:.1,flags:0,weather:"clear",
    turnX:0,turnY:0,aspect:390/748,perspective:"first",reducedMotion:true});
  const action=async data=>(await send({type:"interaction",...data})).state.dialogue;
  async function visit(q,name,verb){
    walk(q.x+1.94,q.z);walk(q.x+1.94,q.front+2.15);
    const f=await frame();
    assert.equal(f.interaction.nearby?.id,id(name),JSON.stringify(f.player));
    const card=await action({action:"open",targetId:id(name)});
    assert.equal(card.targetId,id(name));
    const r=await action({action:"choose",choice:id(verb)});
    await action({action:"dismiss"});return r.text;
  }
  await frame();assert.match(await visit(shed,"shed","am"),/蓝框/);
  walk(spawn.x,shed.front+5.06);
  let f;for(let i=0;i<26;i++)f=await frame();
  assert.match(f.canalHint,/快回/);
  walk(spawn.x,shed.front+3.4);f=await frame();
  assert.ok(ledger.ready);assert.equal(f.events.find(e=>e.id===P.ID).phase,"deliver");
  walk(spawn.x,shed.z);
  const anchors=worker.life.activityAnchors.index.gateByRoute.get("cultural-west-sidewalk");
  const cross=q=>anchors.find(a=>a.anchor.id===q.id).anchor.gate.pose;
  walk(cross(shed)[0],shed.z);
  for(const [x,,z] of worker.life.people[0].path.points)if(z>shed.z&&z<post.z)walk(x,z);
  walk(cross(post)[0],post.z);
  assert.match(await visit(post,"mail","post"),/橘子/);
  assert.equal(ledger.album,1);assert.equal(ledger.ready,false);
  walk(post.x+1.94,post.z);walk(cross(post)[0],post.z);
  t.diagnostic(JSON.stringify({people:worker.life.people.length,...player.report(),keyframes:serial,ledger}));
});
