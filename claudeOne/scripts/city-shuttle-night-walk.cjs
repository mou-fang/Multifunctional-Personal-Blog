"use strict";
/* Full, optional night-street playback. This is a local Worker VM with the
 * shipped WASM and every real pedestrian tick, not a browser FPS benchmark.
 * Run all cases, or pass square / lanes / events. PTA_APP can point to the
 * claudeOne directory in a second integration checkout. No save is written. */
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict"),crypto=require("node:crypto");
const root=path.resolve(process.env.PTA_APP||path.join(__dirname,".."));
const js=name=>path.join(root,"js",name.split("?")[0]);
// Load the same source snapshot on both boots even if another checkout
// receives a new entrance while a long playback is running.
const files=new Map();
function source(name){
  const filename=js(name);
  if(!files.has(filename))files.set(filename,fs.readFileSync(filename,"utf8"));
  return files.get(filename);
}
const sha=bytes=>crypto.createHash("sha256").update(bytes).digest("hex");
assert.ok(fs.existsSync(js("city-shuttle-night-lot.js")),
  "Run in the integrated night-street checkout or set PTA_APP to its claudeOne folder.");
const N=require(js("city-shuttle-night-lot.js"));
const {NODES,PT:P,SPAWN}=N;
const asset=source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1];
const bytes=fs.readFileSync(path.join(root,asset));
const appFiles=["worker","night-story","night-street","night-lot","night-cast"];
// Production approach routes. Every leg starts where the preceding tick
// landed. The east ramp and the north stair are both permanent geometry.
const hub=P(5,3);
const paths={
  screen:[hub,P(1,-4),P(-2,-7),NODES.screen],dance:[hub,NODES.dance],
  ring:[hub,NODES.ring],mic:[hub,P(1.6,8.5),P(1.4,12.8),NODES.mic],
  tea:[hub,P(-9.15,7.6),P(-9.15,10.4),NODES.tea],
  balcony:[hub,P(10.8,9),P(10.8,16),NODES.balcony]
};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const round=n=>Math.round(n*1000)/1000;
async function boot(nightLedger){
  const messages=[],loaded={};
  const box={WebAssembly,Float32Array,Uint8Array,performance,postMessage:v=>messages.push(v),
    fetch:async url=>{
      assert.equal(url,asset);
      return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
    }};
  box.self=box;
  const context=vm.createContext(box);
  box.importScripts=(...urls)=>urls.forEach(filename=>{
    const code=source(filename);
    const name=filename.split("?")[0];
    if(appFiles.some(id=>name==="city-shuttle-"+id+".js"))loaded[name]=sha(code);
    vm.runInContext(code,context,{filename});
  });
  box.importScripts("city-shuttle-worker.js");
  async function send(data){
    messages.length=0;
    await box.onmessage({data});
    const fail=messages.find(m=>m.type==="error");
    if(fail)throw Error(fail.message);
    return messages;
  }
  const {STRIDE:stride,PLAYER_SPAWNS:spawns}=box.CityShuttleScene;
  const spawn=spawns.find(p=>p.id===SPAWN.id);
  assert.ok(spawn,"missing registered night-street entrance");
  const [ready]=await send({type:"init",control:"walk",spawn,stride,wasmUrl:asset,nightLedger});
  assert.equal(ready.type,"ready");assert.ok(ready.collisionObjects>0&&ready.objects>=ready.collisionObjects);
  assert.equal(Object.keys(loaded).length,appFiles.length);
  return {send,loaded,stride};
}

async function run(which){
  const square=which==="square",route=which==="events"?"":which;
  const stats={which,frames:0,actions:0,duplicates:0,travel:0,worst:0,stops:[],music:new Set(),revisions:0};
  let session=await boot(),f=null,site="",save=null,tracked=null;
  stats.loaded=session.loaded;
  const weather=which==="lanes"?"rain":"clear";
  const view=()=>f.nightStreet;
  const world=()=>view().world;
  function capture(data){
    if(!data)return;
    assert.equal(data.v,1);
    assert.ok(!save||data.revision>save.revision,"save data went backwards");
    save=JSON.parse(JSON.stringify(data));stats.revisions++;
  }
  async function step(dt=.1,flags=0,turnX=0){
    const old=f?.player;
    const serial=++stats.frames;
    [f]=await session.send({type:"frame",serial,dt,flags,turnX,turnY:0,weather,
      view:"original",perspective:"first",aspect:16/9,reducedMotion:!square});
    assert.equal(f.type,"frame");assert.equal(f.serial,serial);
    assert.ok(f.state.every(Number.isFinite)&&f.geometry.length>0&&f.geometry.length%session.stride===0);
    assert.ok(!f.vehicle&&!f.player.traversal&&!f.interaction?.dialogue);
    assert.ok(view()&&f.life.neon,JSON.stringify({serial,player:f.player,street:view()}));
    if(view().live){
      const {people,stationary,dance,ring,mic}=f.life.neon;
      assert.ok(people>0&&stationary>0&&dance>0&&ring>0&&mic>0);
      stats.peak=Math.max(stats.peak||0,people);
    }
    if(tracked){
      assert.equal(f.interaction.trackedTaskId,tracked.id);
      assert.equal(f.interaction.task.step,tracked.step);
      stats.unchangedTaskFrames++;
    }
    capture(f.nightLedger);
    if(old){
      const distance=Math.hypot(f.player.x-old.x,f.player.z-old.z);
      assert.ok(distance<1.51,"jump at frame "+serial);
      stats.worst=Math.max(stats.worst,distance);stats.travel+=distance;
    }
    for(const a of f.audio)if(a.id?.startsWith("neon-"))stats.music.add(a.kind);
    return view();
  }
  async function move({x,z}){
    const distance=()=>Math.hypot(f.player.x-x,f.player.z-z);
    const turn=dt=>wrap(Math.atan2(x-f.player.x,f.player.z-z)-f.player.yaw)/(dt*1.7);
    if(distance()>.08)await step(.021,0,turn(.021));
    const bound=Math.ceil(distance()*5)+38;
    for(let i=0;i<bound&&distance()>.073;i++){
      const dt=Math.min(.1,distance()/6.6);
      await step(dt,distance()>.58?17:1,turn(dt));
    }
    assert.ok(distance()<.078,"blocked "+JSON.stringify({frame:f.serial,target:[x,z],from:site,actual:f.player}));
  }
  async function press(key){
    const v=view();
    assert.ok(key==="wait"?v.wait!=null:v[key.toLowerCase()],key+" unavailable "+JSON.stringify(v));
    const msg={type:"night-street",serial:v.serial,at:v.at,key};
    for(const row of await session.send(msg)){
      assert.equal(row.type,"night-ledger");capture(row.ledger);
    }
    stats.actions++;
    // A duplicate touch must not consume the first choice at the next cue.
    assert.equal((await session.send(msg)).length,0);
    stats.duplicates++;
    const after=await step(.025);
    assert.notEqual(after.serial,v.serial);
    if(key==="wait")assert.ok(Math.abs(f.clock.minutes-v.wait)<.1);
    return after;
  }
  async function visit(id){
    if(!site)await move(NODES.screen);
    if(!site)site="screen";
    if(site!==id){
      for(const q of paths[site].slice(0,-1).reverse())await move(q);
      for(const q of paths[id].slice(1))await move(q);
    }
    site=id;
    assert.equal(view().at,id);
    if(view().e==="知道了")await press("E");
    if(view().e==="排演出")await press("E");
    stats.stops.push([id,stats.frames,world().stage,view().title]);
    console.log([which,stats.frames,id,view().title,view().e,view().f].join(" "));
  }
  async function rhythm(rescue=false){
    if(rescue){
      for(let i=0;i<65&&view().f!=="手势接力";i++)await step();
      assert.equal(view().f,"手势接力");await press("F");
    }
    for(let i=0;i<3;i++){
      for(let n=0;n<16&&!world().pulse;n++)await step();
      assert.ok(world().pulse&&world().cue);
      await press(world().cue==="high"?"E":"F");
    }
    assert.equal(world().focus,"");
  }
  async function chooseCup(){
    await visit("tea");assert.equal(view().e,"贴耳听");await press("E");
    const sequence=[],ids=new Set();
    for(let i=0;i<42&&sequence.length<3;i++){
      if(world().note&&!ids.has(world().noteSeq)){
        assert.ok(f.audio.some(a=>a.kind==="neon-cup"),"missing cup strike");
        ids.add(world().noteSeq);sequence.push(world().note==="high"?"E":"F");
      }
      await step(.1);
    }
    assert.equal(sequence.length,3);
    await press("E");assert.equal(view().target,"balcony");
    await visit("balcony");await press("E");
    for(const key of sequence)await press(key);
    assert.equal(save.cup,2);
    const first=save.night;
    await press("wait");assert.equal(view().live,false);
    await press("wait");assert.equal(view().live,true);
    assert.equal(save.night,first+1);
    await visit("mic");assert.equal(view().e,"对唱");await press("E");
    for(const key of sequence){
      assert.equal(world().note,key==="E"?"high":"low");
      await press(key==="E"?"F":"E");
    }
    await press(square?"E":"F");await press(square?"E":"F");
    assert.equal(world().singer,square?"guest":"corner");assert.equal(save.cup,5);
  }
  async function programme(){
    await visit("screen");assert.equal(view().e,"领工牌");
    await press("E");await visit("dance");await press("E");await rhythm(!square);
    await visit("ring");await press("E");assert.equal(world().lamps,2);
    await press("E");assert.equal(world().lamps,4);await press("F");
    await visit("mic");await press("E");await press("E");await press("E");
    assert.equal(world().audition,2);await press("F");
    assert.equal(world().marks,7);assert.equal(world().stage,2);
    await press("wait");assert.equal(view().live,true);
    await chooseCup();
    await visit("screen");await press(square?"E":"F");
    await visit(square?"tea":"balcony");await press(square?"E":"F");
    for(const cue of square?["screen","dance"]:["mic","ring"]){
      assert.equal(view().target,cue);
      await visit(cue);
      await press("E");await rhythm(!square&&cue==="ring");
    }
    await visit(square?"balcony":"dance");await press("E");
    for(let i=0;i<2;i++){
      const reply=world().response;
      assert.ok(["tea","balcony"].includes(reply));await press(reply==="tea"?"E":"F");
    }
    assert.equal(world().stage,7);await visit(square?"screen":"tea");
    await press("E");await press("E");await press("E");
    assert.match(view().line,square?/竹椅/:/街角/);
    await press("E");assert.equal(world().show,route);assert.equal(save.stage,8);
    const ending={show:save.show,singer:save.singer,mix:save.mix,order:save.order};
    assert.equal(ending.show,route);
    // Start through the same entry point in a fresh JS realm. Only the
    // serialised ledger from Worker messages is carried to this boot.
    f=null;site="";tracked=null;session=await boot(save);await step(0);await press("wait");
    assert.deepEqual(session.loaded,stats.loaded);
    for(const [key,value] of Object.entries(ending))assert.equal(world()[key],value);
    await visit("screen");assert.match(view().title,/返场/);
    stats.ending=ending;
  }
  async function events(){
    await press("wait");
    const order=[];
    for(let i=0;i<3;i++){
      const act=world().event;
      assert.ok(["ring","dance","mic"].includes(act));order.push(act);
      await visit(act);assert.equal(world().event,act);
      await press("E");
      if(act==="dance"){
        await rhythm();assert.ok(world().dancer);
      }else if(act==="mic"){
        await press("F");await press("E");
        for(let n=0;n<2;n++)await press(world().response==="tea"?"E":"F");
        assert.equal(world().lead,"drum");
      }else{
        await press("F");for(let n=0;n<8;n++)await step();
        await press("F");assert.equal(world().spread,true);assert.match(view().title,/落手/);
      }
      assert.equal(world().event,"");
      const now=f.time;
      for(let n=0;n<230&&!world().event;n++)await step();
      const elapsed=f.time-now;
      assert.ok(world().event&&world().event!==act);
      assert.ok(elapsed>=11.8&&elapsed<22,elapsed);
      (stats.cooldowns??=[]).push(round(elapsed));
    }
    assert.equal(new Set(order).size,3);stats.order=order;
  }
  await step(0);
  assert.equal(view().live,false);
  if(square){
    const id="north-ring-borrow-the-sea";
    const [reply]=await session.send({type:"interaction",action:"track",id});
    assert.equal(reply.state.trackedTaskId,id);
    tracked=reply.state.task;stats.unchangedTaskFrames=0;
  }
  if(route)await programme();else await events();
  console.log(JSON.stringify({...stats,music:[...stats.music],travel:round(stats.travel),
    worst:round(stats.worst),wasm:sha(bytes),pass:true}));
}
module.exports={boot};
if(require.main===module)(async()=>{
  const opt=process.argv[2]||"all";
  assert.ok(["square","lanes","events","all"].includes(opt));
  for(const which of opt==="all"?["square","lanes","events"]:[opt])await run(which);
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
