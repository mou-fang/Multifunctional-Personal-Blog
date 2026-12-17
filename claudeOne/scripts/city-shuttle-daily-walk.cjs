"use strict";
/* Real Worker and the shipped WASM, no private state writes. Both choices end
 * with a different in-world rack and bell. Not a browser FPS benchmark. */
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),crypto=require("node:crypto");
const assert=require("node:assert/strict");
const root=path.resolve(process.env.PTA_APP||path.join(__dirname,".."));
const src=n=>fs.readFileSync(path.join(root,"js",n.split("?")[0]),"utf8");
const sha=x=>crypto.createHash("sha256").update(x).digest("hex");
const asset=src("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(root,asset));
const type=n=>require(path.join(root,"js","city-shuttle-"+n+".js"));
const D=type("daily-street");
const stats={frames:0,travel:0,worst:0,views:[]};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

async function run(){
  const messages=[];
  const box={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>messages.push(m),
    fetch:async url=>{
      assert.equal(url,asset);
      return {ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};
    }};
  const loaded=new Map();
  box.self=box;
  const context=vm.createContext(box);
  box.importScripts=(...urls)=>urls.forEach(n=>{
    const bytes=src(n);
    loaded.set(n.split("?")[0],sha(bytes));
    vm.runInContext(bytes,context,{filename:n});
  });
  box.importScripts("city-shuttle-worker.js");
  async function send(data){
    messages.length=0;
    await box.onmessage({data});
    const error=messages.find(m=>m.type==="error");
    assert.ok(!error,error?.message);
    return messages[0];
  }
  const S=box.CityShuttleScene,spawn=S.PLAYER_SPAWNS.find(p=>p.id===D.SPAWN.id);
  assert.ok(spawn);
  const ready=await send({type:"init",control:"walk",spawn,stride:S.STRIDE,wasmUrl:asset});
  assert.equal(ready.type,"ready");assert.ok(ready.objects<460000&&ready.collisionObjects>330000);
  stats.objects=ready.objects;stats.solids=ready.collisionObjects;
  stats.worker=loaded.get("city-shuttle-worker.js");stats.daily=loaded.get("city-shuttle-daily-street.js");
  stats.wasm=sha(wasm);
  let f,weather="clear";
  const row=(frame=f)=>frame.interaction.tasks.find(t=>t.id===D.ID);
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  async function step(dt=.1,flags=0,turnX=0){
    const old=f?.player,serial=++stats.frames;
    f=await send({type:"frame",serial,dt,flags,turnX,turnY:0,weather,view:"original",perspective:"first",aspect:16/9,reducedMotion:true});
    assert.equal(f.type,"frame");assert.equal(f.serial,serial);
    assert.ok(f.state.every(Number.isFinite)&&f.geometry.length%S.STRIDE===0);
    if(old){
      const travelled=distance(f.player,old);
      assert.ok(travelled<.81,"jump on game frame "+serial);
      stats.travel+=travelled;
      stats.worst=Math.max(stats.worst,travelled);
    }
    assert.ok(!f.vehicle&&!f.player.traversal);
    return f;
  }
  async function move(point,name){
    const gap=()=>distance(f.player,point);
    for(let i=0;i<120&&gap()>.073;i++){
      const dt=Math.min(.1,gap()/6.6);
      const angle=Math.atan2(point.x-f.player.x,f.player.z-point.z);
      await step(dt,gap()>.60?17:1,wrap(angle-f.player.yaw)/(dt*1.7));
    }
    assert.ok(gap()<=.075,"Blocked on "+(name||JSON.stringify(point))+" at "+JSON.stringify(f.player));
  }
  const foot=d=>D.along(D.BEND,d,-7.07);
  async function follow(a,b){
    const n=Math.ceil(Math.abs(b-a)/3.0);
    for(let i=1;i<=n;i++)await move(foot(a+(b-a)*i/n));
  }
  async function enter(c){
    await move(c.front);
    await move(c.mouth,c.name+" entrance");
    await move(c.tread,c.name+" counter");
    assert.ok(Math.abs(f.player.y-.36)<.011,JSON.stringify(f.player));
  }
  async function leave(c){await move(c.mouth);await move(c.front);}
  async function talk(action,id){
    const s=await send({type:"interaction",action,...(action==="open"?{targetId:id}:{choice:id})});
    if(!s)return null;
    assert.equal(s.type,"interaction");
    return s.state;
  }
  async function open(c){
    const id=D.ID+"-"+c.id;
    await step(.022);
    assert.equal(f.interaction.nearby?.id,id,"Missing reachable prop "+c.id);
    const s=await talk("open",id);assert.equal(s.dialogue.targetId,id);return s;
  }
  async function choose(id,phase){
    const s=await talk("choose",id);
    assert.equal(s?.tasks?.find(t=>t.id===D.ID)?.step,phase,id);
    return s;
  }
  function note(label){
    const view={label,frame:f.serial,progress:row().step,
      x:+f.player.x.toFixed(3),z:+f.player.z.toFixed(3),geometry:sha(f.geometry),
      audio:f.audio.filter(o=>o.id.startsWith(D.ID)).map(o=>[o.id,o.event,o.pitch])};
    stats.views.push(view);console.log(JSON.stringify(view));
  }
  const [needle,rinse,peg]=D.COURTS;
  await step(0);
  assert.ok(distance(spawn,f.player)<.01);
  assert.equal(row().step,"claim");
  await enter(needle);await open(needle);
  await choose("umbrella-take","rinse");await choose("close","rinse");await step();note("领取");
  await leave(needle);await follow(needle.d,rinse.d);
  weather="heavy";await enter(rinse);await open(rinse);
  assert.match((await choose("umbrella-plug","rinse")).dialogue.text,/塞子/);
  await leave(rinse);await step();
  // Walking away discards tentative choices; they can't advance remotely.
  assert.equal(f.interaction.dialogue,null);
  const stale=await talk("choose","umbrella-mid");
  assert.ok(!stale?.dialogue&&stale?.tasks?.find(t=>t.id===D.ID)?.step==="rinse");
  await enter(rinse);await open(rinse);
  await choose("umbrella-mid","hang");await choose("close","hang");await step();note("洗伞");
  assert.ok(f.audio.some(a=>a.id===D.ID+"-drip"));
  await leave(rinse);await follow(rinse.d,peg.d);
  await enter(peg);await open(peg);
  await choose("umbrella-work","done");await choose("close","done");await step(.022);
  const first=f.audio.find(a=>a.id===D.ID+"-hung");
  assert.deepEqual([first?.event,first?.pitch],[1,1.03]);note("黄钩");
  await open(peg);await choose("umbrella-change","hang");
  await choose("umbrella-school","done");await choose("close","done");await step(.022);
  const second=f.audio.find(a=>a.id===D.ID+"-hung");
  assert.deepEqual([second?.event,second?.pitch],[2,1.24]);note("青钩");
  assert.notEqual(stats.views.at(-1).geometry,stats.views.at(-2).geometry);
  await leave(peg);await follow(peg.d,needle.d);
  assert.ok(distance(f.player,spawn)<.1);
  assert.equal(row().status,"complete");
  note("走回起点");
  assert.ok(stats.travel>340&&stats.travel<410);
  console.log("PASS",JSON.stringify({
    ...stats,travel:+stats.travel.toFixed(3),worst:+stats.worst.toFixed(3)
  }));
}
if(require.main===module)run().catch(e=>{console.error(e.stack);process.exitCode=1;});
module.exports={run};
