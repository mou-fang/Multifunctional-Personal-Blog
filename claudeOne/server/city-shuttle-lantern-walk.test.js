"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const F=require("../js/city-shuttle-fabric"),L=require("../js/city-shuttle-lantern-walk"),G=require("../js/city-shuttle-geometry");
const Z=require("../js/city-shuttle-zine"),{liveMarkers}=require("../js/city-shuttle-atlas");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");
const id=k=>L.ID+"-"+k,{keepers,circles,paths}=L.route(F);
const arc=(p,i,dir=1)=>({...p,x:p.x+Math.sin(i*Math.PI/14)*dir,z:p.z-Math.cos(i*Math.PI/14)});

test("paper carp winds only around its rim and keeps the two families of lanterns on return",()=>{
  const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  const saved=()=>L.load(storage);
  let w=L.create(F),p=circles[0];
  function checkpoint(){
    const ledger=w.drain();assert.ok(ledger);L.save(ledger,storage);assert.deepEqual(saved(),ledger);
    w=L.create(F,saved());
  }
  function choose(person,key){assert.ok(w.choose(id(person),id(key)));checkpoint();}
  function show(at){
    const b=new G.Builder(),events=[],audio=[];
    w.draw(b,audio,events,[at.x,2,at.z],14,true,{minutes:1340});
    const mesh=b.finish();
    assert.ok(mesh.objects.length>0&&mesh.objects.every(o=>!o.values[17]));
    assert.ok(liveMarkers({events}).some(e=>e.name.includes(L.TITLE)));
    return mesh;
  }
  choose("brother","start");
  for(const at of [arc(p,0),arc(p,1),arc(p,0),arc(p,2),p,arc(p,14)])w.update(at,.1);
  for(let k=0;k<=16;k++)w.update({...arc(p,k),y:4},.1);
  assert.equal(w.drain(),null);assert.equal(w.hint(),"");
  assert.equal(w.choose(id("sister"),id("pair")),false);
  for(const ending of ["pair","single"]){
    if(!saved().stage)choose("brother","start");
    for(let j=0;j<4;j++){
      p=circles[j];show(p);
      for(let i=0;i<=14;i++)w.update(arc(p,i,j%2?-1:1),.1);
      checkpoint();assert.equal(saved().flying,true);
      const mark=w.marker();
      for(let i=0;i<22;i++)w.update({...p,x:p.x+5.5},.1);
      assert.deepEqual(w.marker(),mark);assert.match(w.hint(),/等你/);
      for(let i=0;i<220&&w.marker().x!==keepers[1].x;i++){
        const q=w.marker();w.update(q,.1);
        if(w.marker().x===circles[j+1].x&&w.marker().z===circles[j+1].z)break;
      }
      checkpoint();assert.equal(saved().stage,j+2);assert.ok(!saved().flying);
    }
    assert.equal(saved().ink,5);
    choose("sister",ending);
    assert.ok(show(keepers[1]).objects.some(o=>o.id.endsWith("eaves-1/body")));
    assert.match(w.mission.nodes[id("offer")].text,/金青金青/);
  }
  const old=saved();
  choose("brother","start");choose("brother","return");L.save(old,storage);
  assert.equal(saved().exhibits,3);assert.equal(saved().stage,0);assert.ok(saved().seq>old.seq);
  assert.equal(L.load({getItem:()=>JSON.stringify({...old,ink:16})}).seq,0);
  const f={player:p,lanternHint:"上弦"};
  assert.equal(Z.shopCaption(f,"street",false,true),"上弦");
  for(const block of [{railStatus:{}},{sandbox:{active:{}}},{interaction:{dialogue:{}}}])
    assert.equal(Z.shopCaption({...f,...block},"street",false,true),"");
  assert.equal(Z.shopCaption(f,"street",true,true),"");
});

function district(){
  const b=new G.Builder("metro"),site=b.site;
  b.site=function(key,...args){return ["banyan-lanes","banyan-court-life","banyan-pet-stop",
    "banyan-service-lane","block-oldtown-market-middle","oldtown-market-hall"].includes(key)?site.call(this,key,...args):{};};
  b.paintRuns=[];require("../js/city-shuttle-neighborhoods").author(b);F.author(b);
  require("../js/city-shuttle-pet-sites").author(b);require("../js/city-shuttle-street-care-sites").author(b);
  return b.finish().packed;
}

test("the two original market vendors see the lantern through four streets in the Worker and WASM",async t=>{
  const root=path.resolve(__dirname,"..");
  const source=url=>fs.readFileSync(path.join(root,"js",url.split("?")[0]),"utf8");
  const bytes=fs.readFileSync(path.join(root,source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1]));
  let reply,ledger;
  const worker={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>{
    if(m.type==="lantern-ledger")ledger=m.receipt;
    if(m.lanternLedger)ledger=m.lanternLedger;
    reply=m;
  },fetch:async()=>({ok:true,arrayBuffer:async()=>bytes})};
  worker.self=worker;const context=vm.createContext(worker);
  worker.importScripts=(...urls)=>urls.forEach(file=>vm.runInContext(source(file),context,{filename:file}));
  worker.importScripts("city-shuttle-worker.js");
  async function send(data){
    reply=null;await worker.onmessage({data});assert.notEqual(reply?.type,"error",reply?.message);return reply;
  }
  const scene=district(),spawn=F.SPAWNS.find(p=>p.id==="banyan-market-street")||
    F.SPAWNS.find(p=>Math.abs(p.x+865.2)<.2&&Math.abs(p.z-1740.8)<.2);
  assert.ok(spawn);
  const ready=await send({type:"init",control:"walk",wasmUrl:"local",stride:G.STRIDE,scene,spawn:{...spawn,y:.42}});
  assert.equal(ready.type,"ready");
  // Keep the original vendors. Unrelated pedestrians need distant floor data.
  worker.life.people=worker.life.people.filter(p=>keepers.some(v=>v.id===p.id));
  assert.equal(worker.life.people.length,2);
  const e=worker.engine,player=pedestrian(e),w=worker.life.lanternWalk;
  let serial=0,ticks=0;
  const frame=()=>send({type:"frame",serial:++serial,view:"original",dt:.1,flags:0,weather:"clear",
    turnX:0,turnY:0,aspect:390/748,perspective:"first",reducedMotion:true});
  const action=async data=>(await send({type:"interaction",...data})).state.dialogue;
  const walk=(x,z)=>player.walk(x,z);
  const step=p=>{
    walk(p.x,p.z);
    w.update({x:player.pose[0],y:player.pose[1],z:player.pose[2]},.1);ticks++;
  };
  async function speak(i,name,choice){
    const p=keepers[i];walk(p.x,p.z+1.6);
    const f=await frame();assert.equal(f.interaction.nearby?.actorId,p.id);
    const card=await action({action:"open",targetId:id(name)});
    assert.equal(card?.targetId,id(name));
    const result=await action({action:"choose",choice:id(choice)});
    assert.ok(result?.text);await action({action:"dismiss"});
    return result.text;
  }
  walk(-865,1763.1);walk(keepers[0].x,1763.1);
  assert.match(await speak(0,"brother","start"),/上弦/);
  for(const [j,path] of paths.entries()){
    const p=circles[j];
    for(let i=0;i<=15;i++)step(arc(p,i,j%2?-1:1));
    const f=await frame();assert.ok(ledger.flying,JSON.stringify([f.lanternHint,j,ledger]));
    assert.equal(ledger.stage,j+1);
    // The fish is airborne. Check its swept volume, including the tail,
    // on both sides of each bend as the player walks the same passage.
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],n=Math.ceil((b.d-a.d)/.20);
      for(let k=1;k<=n;k++){
        const q={x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n};
        assert.equal(e.static_space_clear(q.x,2.81,q.z,.56),1);
        step(q);
      }
    }
    for(let i=0;i<12;i++)step(path.at(-1));
    await frame();
    assert.equal(ledger.stage,j+2);assert.equal(ledger.flying,false);
  }
  assert.match(await speak(1,"sister","pair"),/两盏/);
  assert.deepEqual([ledger.stage,ledger.print,ledger.last],[0,5,2]);
  t.diagnostic(JSON.stringify({...player.report(),liveFrames:serial,ticks,objects:scene.length/G.STRIDE,ledger}));
});

test("a near chase camera keeps the route visible when the carp passes the lens",()=>{
  const p=circles[0],w=L.create(F,{v:1,seq:2,stage:1,ink:1,flying:true,last:0,print:0,exhibits:0});
  for(const offset of [0,3]){
    const b=new G.Builder();
    w.draw(b,[],[],[p.x,2.81,p.z-offset],4,true,{minutes:940});
    const objects=b.finish().objects;
    assert.equal(objects.some(o=>o.id.endsWith("lantern-walk-carp/body")),offset>0);
    assert.equal(objects.filter(o=>o.id.includes("/wake-")).length,6);
    assert.ok(objects.every(o=>!o.values[17]));
  }
});
