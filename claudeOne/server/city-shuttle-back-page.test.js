"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path"),fs=require("node:fs");
const P=require("../js/city-shuttle-back-page"),S=require("../js/city-shuttle-streets"),G=require("../js/city-shuttle-geometry");
const {createSession}=require("../js/city-shuttle-interactions"),{liveMarkers}=require("../js/city-shuttle-atlas");
const {shopCaption}=require("../js/city-shuttle-zine"),{pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");
const stop=S.SCORE_PRESS,id=k=>P.ID+"-"+k,desk=id("clip");
const step=i=>({x:stop.x+(i-2)*1.08,y:.37,z:stop.z+1.08,speed:0,crouched:false});

test("contact sheet remembers each fold, but only a finished kneel can set the back page",()=>{
  const mem=new Map(),store={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  let page;
  const restore=()=>{page=P.create(stop,P.load(store));};
  function keep(){
    const r=page.drain();assert.ok(r);P.save(r,store);assert.equal(page.drain(),null);return r;
  }
  function choose(key){assert.ok(page.choose(desk,id(key)));return keep();}
  function draw(){
    const b=new G.Builder("living"),events=[];
    page.draw(b,[],events,[stop.x,1.9,stop.z+1],()=>.37);
    assert.ok(liveMarkers({events}).some(m=>m.name.includes(P.TITLE)));
    const records=b.finish().objects;
    assert.ok(records.every(o=>!o.values[17]));
    return records.map(o=>o.id.split("/").at(-1));
  }
  restore();
  const eye={x:stop.x+2.14,y:1.94,z:stop.front+2.05},session=createSession([page.mission]);
  assert.equal(session.interact(eye,null,{canReach:()=>false}),null);
  assert.equal(session.interact({...eye,y:5},null,{canReach:()=>true}),null);
  assert.equal(page.choose(desk,id("print")),false);
  const first=choose("take");
  for(const p of [step(4),{...step(0),y:3.8},{...step(0),traversal:{}},null])page.update(p,.1);
  assert.equal(page.drain(),null);
  for(const [n,label] of [[1,/手指/],[4,/女儿/]]){
    if(n===4)choose("take");
    for(let i=0;i<5;i++){
      page.update(step(i),.1);assert.equal(keep().seen,i+1);restore();
    }
    const views=draw();
    assert.ok(views.includes("film-1-ball")&&views.includes("film-4-mitt"));
    const crouch={...step(n),crouched:true};
    for(const bad of [null,{...crouch,speed:2},{...step(3),crouched:true}]){
      for(let j=0;j<4;j++)page.update(crouch,.1);
      page.update(bad,.1);assert.equal(page.drain(),null);
    }
    for(let j=0;j<5;j++)page.update(crouch,.1);
    keep();restore();
    if(n===1){
      choose("again");assert.equal(page.choose(desk,id("print")),false);
      for(let j=0;j<5;j++)page.update(crouch,.1);
      keep();restore();
    }
    assert.equal(choose("print").album,n===1?1:3);
    P.save(first,store);restore();assert.match(page.reader(),label);
    assert.equal(page.choose(desk,id("print")),false);
  }
  choose("take");choose("cancel");restore();
  const ids=draw();
  assert.ok(ids.includes("saved-1-ball")&&ids.includes("saved-2-mitt"));
  const f={player:step(1),pressHint:"扑救"};
  assert.equal(shopCaption(f,"street",false,true),"扑救");
  for(const blocked of [{vehicleNearby:{}},{railStatus:{}},{interaction:{dialogue:{}}}])
    assert.equal(shopCaption({...f,...blocked},"street",false,true),"");
  assert.equal(shopCaption(f,"street",true,true),"");
});

test("production Worker connects the reader passage, clipping desk, five steps and crouch",async t=>{
  const root=path.resolve(__dirname,"..");
  const source=url=>fs.readFileSync(path.join(root,"js",url.split("?")[0]),"utf8");
  const bytes=fs.readFileSync(path.join(root,source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1]));
  let reply,ledger;
  const worker={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>{
    if(m.type==="press-ledger")ledger=m.receipt;
    if(m.pressLedger)ledger=m.pressLedger;
    reply=m;
  },fetch:async()=>({ok:true,arrayBuffer:async()=>bytes})};
  worker.self=worker;const context=vm.createContext(worker);
  worker.importScripts=(...urls)=>urls.forEach(file=>vm.runInContext(source(file),context,{filename:file}));
  worker.importScripts("city-shuttle-worker.js");
  async function send(data){
    reply=null;await worker.onmessage({data});assert.notEqual(reply?.type,"error",reply?.message);return reply;
  }
  const b=new G.Builder(),site=b.site;
  b.site=function(name,...args){return name==="road-financial-east"?site.call(this,name,...args):{};};
  b.paintRuns=[];S.author(b);
  const spawn={x:stop.x-7,y:.40,z:stop.z,id:"paper-walk",yaw:0,pitch:0};
  const ready=await send({type:"init",control:"walk",wasmUrl:"local",stride:G.STRIDE,scene:b.finish().packed,spawn});
  assert.equal(ready.type,"ready");
  worker.life.people=worker.life.people.filter(p=>p.path?.id==="financial-east-sidewalk");
  const player=pedestrian(worker.engine),walk=p=>player.walk(p.x,p.z);
  let serial=0;
  const frame=(flags=0)=>send({type:"frame",serial:++serial,view:"original",dt:.1,flags,weather:"clear",
    turnX:0,turnY:0,aspect:390/748,perspective:"first",reducedMotion:true});
  const action=async data=>(await send({type:"interaction",...data})).state.dialogue;
  async function clip(choice){
    walk({x:stop.x+2.14,z:stop.z});walk({x:stop.x+2.14,z:stop.front+2.05});
    const f=await frame();
    assert.equal(f.interaction.nearby?.id,desk,JSON.stringify(f.player));
    const q=await action({action:"open",targetId:desk});
    assert.equal(q.targetId,desk);
    const response=await action({action:"choose",choice:id(choice)});
    await action({action:"dismiss"});
    walk({x:stop.x+2.14,z:stop.z+1.08});
    return response.text;
  }
  await frame();
  assert.match(await clip("take"),/金框/);
  for(let i=0;i<5;i++){
    walk(step(i));const f=await frame();assert.equal(ledger.seen,i+1,JSON.stringify([f.player,f.pressHint]));
  }
  walk(step(1));let last;
  for(let i=0;i<9&&!ledger.pick;i++)last=await frame(1024);
  assert.equal(ledger.pick,1,JSON.stringify([last.player,last.pressHint]));
  await frame();
  assert.match(await clip("print"),/手套/);
  assert.equal(ledger.latest,1);
  assert.match(worker.life.backPage.reader(),/手指/);
  walk(spawn);
  t.diagnostic(JSON.stringify({people:worker.life.people.length,...player.report(),keyframes:serial,ledger}));
});
