"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const F=require("../js/city-shuttle-fabric"),L=require("../js/city-shuttle-moon-bowls"),G=require("../js/city-shuttle-geometry");
const Z=require("../js/city-shuttle-zine"),{liveMarkers}=require("../js/city-shuttle-atlas");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");
const id=k=>L.ID+"-"+k,keepers=["3-1-3","4-0-0"].map(a=>F.VENDORS.find(v=>v.id==="shidong-south-parcel-"+a+"-vendor"));

function district(){
  const b=new G.Builder("metro"),site=b.site;
  b.site=function(key,...args){return key==="shidong-south"?site.call(this,key,...args):site.call(this,key,key,0,0,"",()=>{});};
  b.paintRuns=[];F.author(b);return b.finish();
}

test("the moon crosses the real Shidong market between original counters in the Worker",async t=>{
  const root=path.resolve(__dirname,"..");
  const source=url=>fs.readFileSync(path.join(root,"js",url.split("?")[0]),"utf8");
  const bytes=fs.readFileSync(path.join(root,source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1]));
  let reply,ledger;
  const worker={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>{
    if(m.type==="bowl-ledger")ledger=m.receipt;
    if(m.bowlLedger)ledger=m.bowlLedger;
    reply=m;
  },fetch:async()=>({ok:true,arrayBuffer:async()=>bytes})};
  worker.self=worker;const context=vm.createContext(worker);
  worker.importScripts=(...urls)=>urls.forEach(file=>vm.runInContext(source(file),context,{filename:file}));
  worker.importScripts("city-shuttle-worker.js");
  async function send(data){
    reply=null;await worker.onmessage({data});assert.notEqual(reply?.type,"error",reply?.message);return reply;
  }
  const scene=district().packed,spawn={x:keepers[0].x,y:.3775,z:2059.6,yaw:0,pitch:0};
  const ready=await send({type:"init",control:"walk",wasmUrl:"local",stride:G.STRIDE,scene,spawn});
  assert.equal(ready.type,"ready");
  worker.life.people=worker.life.people.filter(p=>keepers.some(v=>v.id===p.id));
  assert.equal(worker.life.people.length,2);
  const player=pedestrian(worker.engine);
  let serial=0;
  const frame=()=>send({type:"frame",serial:++serial,view:"original",dt:.1,flags:0,weather:"clear",
    turnX:0,turnY:0,aspect:390/748,perspective:"first",reducedMotion:true});
  const action=async data=>(await send({type:"interaction",...data})).state.dialogue;
  async function speak(i,choice){
    const p=keepers[i],target=id(i?"west":"east");
    player.walk(p.x,p.z+(i?-1.63:1.63));
    const f=await frame();assert.equal(f.interaction.nearby?.actorId,p.id);
    assert.ok(Z.shopCaption(f,"street",false,true).includes(i?"交回":"红碗"));
    const card=await action({action:"open",targetId:target});
    assert.equal(card?.targetId,target);
    const result=await action({action:"choose",choice:id(choice)});
    assert.ok(result?.text);await action({action:"dismiss"});
    return result.text;
  }
  assert.match(await speak(0,"take"),/月牙、满月、半月/);
  player.walk(spawn.x,2059.6);player.walk(L.tiles[0].x,2059.6);
  for(const [index,pad] of [0,2,1].entries()){
    const q=L.tiles[pad];player.walk(q.x,q.z);
    let f;
    for(let k=0;k<8;k++)f=await frame();
    assert.equal(ledger.n,index+1,JSON.stringify([f.bowlHint,player.pose,ledger]));
    assert.ok(f.bowlHint);
    assert.ok(liveMarkers(f).some(m=>m.name.includes(L.TITLE)));
  }
  player.walk(L.tiles[1].x,2059.6);player.walk(keepers[1].x,2059.6);
  assert.match(await speak(1,"late"),/夜班|下班/);
  assert.deepEqual([ledger.from,ledger.last,ledger.album],[0,2,2]);
  t.diagnostic(JSON.stringify({...player.report(),liveFrames:serial,objects:scene.length/G.STRIDE,ledger}));
});

test("wet stencil, queue priority, missed steps, saved impressions and both kitchen shifts",()=>{
  const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  const life=new (require("../js/city-shuttle-life").World)({streetShift:true});
  const a=life.activityAnchors,stand=i=>a.index.anchors.get(life.people.find(p=>p.id===keepers[i].id).shopCounter);
  const ctx={rain:0,minute:720,onStreet:()=>true};
  let game;
  function resume(){game=L.create(F,L.load(storage));game.bind(life);}
  function checkpoint(){
    const r=game.drain();assert.ok(r);L.save(r,storage);resume();assert.deepEqual(L.load(storage),r);return r;
  }
  resume();
  const west=id("west"),east=id("east"),slot=stand(1).slots[0].id;
  const talk=()=>game.mission.targets[1].locate(ctx);
  a.reserved.set(slot,"visitor");assert.equal(talk(),null);
  assert.ok(!game.choose(west,id("take"),.4));a.reserved.delete(slot);
  assert.ok(talk());assert.equal(game.mission.targets[1].locate({...ctx,vehicle:{}}),null);
  game.hold(west);assert.equal(stand(1).shop.talkingToPlayer,true);
  game.hold(null);assert.equal(stand(1).shop.talkingToPlayer,false);
  assert.ok(game.choose(west,id("take"),.4));const old=checkpoint();
  assert.ok(old.wet);assert.ok(!game.choose(east,id("early")));
  function step(i,height=0){
    const q=L.tiles[i];
    for(let j=0;j<9;j++)game.update({...q,y:q.y+height},.1);
  }
  step(1,4);step(2);assert.match(game.hint(),/错/);assert.equal(game.drain(),null);
  step(1);step(1);assert.equal(checkpoint().n,1);
  assert.match(game.marker().detail,/雨印/);
  step(0);assert.equal(checkpoint().n,2);
  step(2);assert.equal(checkpoint().n,3);
  assert.ok(!game.choose(west,id("late")));
  assert.ok(game.choose(east,id("early")));const dawn=checkpoint();
  assert.equal(dawn.album,1);assert.match(stand(0).shop.special(440)[0],/卷帘/);
  assert.equal(stand(0).shop.special(1100),undefined);
  for(const [where,pattern] of [[west,[2,0,1]],[east,[1,2,0]]]){
    assert.ok(game.choose(where,id("take"),where===east?.5:0));
    for(const i of pattern)step(i);
    assert.equal(checkpoint().n,3);
    if(where===west)assert.ok(game.choose(east,id("late")));
    else assert.ok(game.choose(east,id("cancel")));
    assert.equal(checkpoint().album,3);
  }
  assert.match(stand(1).shop.special(1090)[0],/夜班/);
  L.save(old,storage);assert.equal(L.load(storage).from,0);
  assert.equal(L.load({getItem:()=>JSON.stringify({...old,n:5})}).rev,0);
  for(const p of [L.tiles[1],...keepers]){
    const b=new G.Builder();game.draw(b,[],[],[p.x,2,p.z],22,true,{minutes:1150});
    assert.ok(b.objects.length&&b.objects.every(o=>o.values[17]===0));
  }
  for(const f of [{railStatus:{}},{sandbox:{active:{}}},{interaction:{dialogue:{}}}])
    assert.equal(Z.shopCaption({...f,bowlHint:"月牙",player:{}}, "street",false,true),"");
});

test("noodle lamps and shutter wires meet both their building and the enamel rim",()=>{
  const block=new G.Builder("metro"),site=block.site;
  block.site=function(key,...args){return key==="shidong-south"?site.call(this,key,...args):site.call(this,key,key,0,0,"",()=>{});};
  F.author(block);
  const game=L.create(F),b=new G.Builder("living"),links=[];
  const beam=b.beam;
  b.beam=function(key,from,to,...args){
    const point=p=>[p[0]+this.current.x,p[1],p[2]+this.current.z];
    if(key==="hook"||key.startsWith("wire-"))links.push([this.current.id,key,point(from),point(to)]);
    beam.call(this,key,from,to,...args);
  };
  for(const p of [...keepers,L.tiles[1]])game.draw(b,[],[],[p.x,2,p.z],0,true,{minutes:720});
  assert.equal(links.length,5);
  for(const [owner,key,a,bottom] of links){
    const hook=key==="hook",address=hook?owner.endsWith("-0")?"3-1-3":"4-0-0":"3-0-3";
    const solid=block.objects.find(o=>o.id.endsWith("parcel-"+address+(hook?"-awning-edge":"-lintel")));
    const disk=b.objects.find(o=>o.id===owner+"/"+(hook?"sign":"moon-"+key.at(-1))+"-case");
    assert.ok(solid&&disk,owner);
    assert.ok(a.every((v,i)=>Math.abs(v-solid.values[i])<=solid.values[i+3]+1e-5),solid.id);
    const [x,y,z,r]=disk.values;
    assert.ok(Math.abs(bottom[2]-z)<.01&&Math.hypot(bottom[0]-x,bottom[1]-y)<=r+.001,disk.id);
  }
});

test("red moon opens only the chosen kitchen until a real neighbour finishes and walks out",t=>{
  const e=require("../scripts/city-shuttle-civic-seams.cjs").loadPhysics(district());
  const h={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1,
    roofed:(x,y,z)=>e.static_camera_distance(x,y,z,x,y+24,z)<.985};
  const visitors=[];
  let saved;
  for(const i of [0,1]){
    const w=new (require("../js/city-shuttle-life").World)({streetShift:true}),a=w.activityAnchors;
    const game=L.create(F,saved);
    game.bind(w);
    const target=game.mission.targets[i],shop=a.index.anchors.get(w.people.find(p=>p.id===target.actorId).shopCounter);
    const roster=w.people.filter(p=>p.path?.id==="shidong-south-market-4"||p.id.startsWith("shidong-south-parcel-"));
    w.people=roster;w.vehicles=[];w.routes=[];w.preparePeople(h);
    assert.equal(w.people.length,21);
    const time={minutes:1290};
    assert.equal(game.evening(time.minutes,false),0);
    assert.ok(!game.choose(target.id,id("supper")));
    assert.equal(game.evening(time.minutes,true),1);
    assert.ok(game.choose(target.id,id("supper")));
    assert.equal(game.choose(game.mission.targets[1-i].id,id("supper")),false);
    const k=keepers[i],camera=[k.x,2,2059.6];
    let guest,heard=false,record;
    for(let tick=0;tick<800&&!record;tick++){
      w.time+=.1;time.minutes+=.12;
      game.evening(time.minutes,true);
      w.walk(.1,h,camera,null,{rain:0},time);
      const p=a.active.get(a.reserved.get(shop.slots[0].id));
      if(p){
        guest=p;
        assert.equal(p.activityTrip.anchor,shop);assert.ok(p.activityTrip.supper);
        if(p.activityTrip.phase==="dwell"){
          assert.match(p.activityTrip.lines[0],/红月/);heard=true;
        }
      }
      record=game.drain();
      if(record)assert.ok(guest&&!guest.activityTrip&&!a.reserved.has(shop.slots[0].id));
    }
    assert.ok(record&&heard,shop.id);assert.equal(record.stamps,i?3:1);
    assert.ok(!shop.shop.supper);assert.equal(game.marker().phase,"served");
    assert.equal(game.evening(1400,true),0);
    assert.equal(target.entry,id("offer"));
    game.evening(1280,true);assert.ok(game.choose(target.id,id("supper")));
    game.evening(320,true);
    assert.equal(game.drain(),null);assert.ok(!shop.shop.supper);
    visitors.push({guest:guest.id,time:w.time,stamps:record.stamps});
    saved=record;
  }
  t.diagnostic(JSON.stringify(visitors));
});

test("the last bowl passes to the diner, empties and never earns a stamp if the kitchen shuts before rejoining",()=>{
  const {World}=require("../js/city-shuttle-life"),{Emitter}=require("../js/city-shuttle-actors");
  const w=new World({streetShift:true}),a=w.activityAnchors,game=L.create(F);
  game.bind(w);
  const target=game.mission.targets[0],k=w.people.find(p=>p.id===target.actorId),site=a.index.anchors.get(k.shopCounter);
  const p=w.people.find(p=>p.path?.id===site.gate.route),[x,y,z]=site.gate.pose;
  const ctx={minute:1389.9,enabled:true,onStreet:()=>true,placement:(_,pose)=>pose,free:()=>true,
    occupy:(p,pose)=>{p.pose=pose;},rain:0};
  function begin(){
    Object.assign(p,{pose:{x,y,z},direction:1,mode:"walk",photoTime:0,activityCooldown:0,waiting:0,blocked:false});
    game.evening(1350,true);
    assert.ok(!game.choose(target.id,id("supper")));
    game.evening(1349,true);assert.ok(game.choose(target.id,id("supper")));
    const trip=a.begin(p,ctx);
    assert.ok(trip?.supper);
    return trip;
  }
  function advance(until){
    for(let i=0;i<250;i++){
      if(until())return;
      a.step(p,.1,ctx);
      assert.equal(game.drain(),null);
    }
    assert.fail("late visitor did not reach the expected phase");
  }
  function close(){
    game.evening(1390,true);
    ctx.minute=1390;
    advance(()=>!p.activityTrip);
    assert.ok(!a.reserved.size&&!a.active.size);
    assert.ok(Math.hypot(p.pose.x-x,p.pose.z-z)<.001);
    ctx.minute=1389.9;
  }
  function objects(){
    const b=new G.Builder("living"),events=[];
    for(const q of [p,k])a.shopChat(q,{...q.pose,yaw:q.yaw??q.pose.yaw},q===k?"vendor":"buy",
      b,Emitter,events,[],2,false);
    assert.equal(events.length,0);
    return new Map(b.objects.map(o=>[o.id.split("/").at(-1),o.values]));
  }
  begin();close();
  assert.ok(!site.shop.regulars.has(p));
  const partial=begin();
  advance(()=>partial.seconds>partial.slot.seconds*.625);
  const meal=objects();
  assert.ok(meal.has("stick-1")&&meal.has("strand-1"));
  assert.ok(meal.get("noodles")[1]>meal.get("rim")[1]+meal.get("rim")[4]);
  close();assert.ok(!site.shop.regulars.has(p));
  const last=begin();
  advance(()=>last.seconds>last.slot.seconds*.965);
  const empty=objects();
  assert.ok(empty.has("bowl")&&!empty.has("noodles"));
  assert.ok(empty.get("bowl")[1]<meal.get("bowl")[1]);
  advance(()=>last.phase==="return");close();
  assert.equal(game.drain(),null);
});
