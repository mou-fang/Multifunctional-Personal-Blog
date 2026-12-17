"use strict";
/* Production Worker + shipped WASM, registered ordinary entrance and only
 * validated E/F messages. Local QA; not a physical-device FPS claim. */
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),crypto=require("node:crypto");
const assert=require("node:assert/strict");
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,".."));
const js=n=>path.join(app,"js",n.split("?")[0]);
const src=n=>fs.readFileSync(js(n),"utf8");
const sha=x=>crypto.createHash("sha256").update(x).digest("hex");
const L=require(js("city-shuttle-port-repair-lot.js")),F=require(js("city-shuttle-toxic-fishing.js"));
const asset=src("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1],wasm=fs.readFileSync(path.join(app,asset));
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),wrap=n=>Math.atan2(Math.sin(n),Math.cos(n));
const position=(x,z)=>({x,z});
async function boot(id=L.SPAWN.id){
  const messages=[],hash={};
  const box={WebAssembly,Float32Array,Uint8Array,performance,postMessage:v=>messages.push(v),fetch:async url=>{
    assert.equal(url,asset);return {ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};
  }};
  box.self=box;const context=vm.createContext(box);
  box.importScripts=(...names)=>names.forEach(name=>{
    const code=src(name);hash[name.split("?")[0]]=sha(code);vm.runInContext(code,context,{filename:name});
  });
  box.importScripts("city-shuttle-worker.js");
  const {STRIDE:stride,PLAYER_SPAWNS:spawns}=box.CityShuttleScene,spawn=spawns.find(p=>p.id===id);
  assert.ok(spawn);
  async function send(data){
    messages.length=0;await box.onmessage({data});
    const error=messages.find(m=>m.type==="error");
    if(error)throw Error(error.message);
    return messages[0];
  }
  const ready=await send({type:"init",spawn,stride,wasmUrl:asset,control:"walk"});
  assert.equal(ready.type,"ready");
  assert.ok(ready.objects>=ready.collisionObjects&&ready.objects<460000);
  return {send,ready,stride,loaded:Object.fromEntries(Object.entries(hash).filter(([n])=>n.includes("port-repair")||n==="city-shuttle-worker.js"))};
}
async function run(){
  const s=await boot(),stats={frames:0,actions:0,dupes:0,stale:0,travel:0,maxStep:0,proofs:[],routes:[]};
  const heard=new Set(),truck=new Set(),cast=new Set();
  const {CONSOLE}=L;
  const [a,b]=L.SWITCHES;
  const v=()=>frame?.portRepair,q=(x,z)=>position(x,z);
  const between=[q(2754,-1254.0),q(2754,-1261.8),q(CONSOLE.x,-1261.8)];
  let frame,weather="clear",clockMinute=750,cart;
  async function tick(dt=.10,flags=0,turnX=0){
    const prev=frame?.player,serial=++stats.frames;
    frame=await s.send({type:"frame",dt,serial,flags,turnX,turnY:0,weather,view:"original",aspect:16/9,
      perspective:"first",reducedMotion:false,...(clockMinute==null?{}:{clockMinute})});
    clockMinute=null;
    assert.equal(frame.type,"frame");assert.equal(frame.serial,serial);
    assert.ok(frame.state.every(Number.isFinite)&&frame.geometry.length%s.stride===0&&frame.geometry.length>0);
    assert.ok(!frame.vehicle&&!frame.player.traversal);
    if(prev){const d=dist(prev,frame.player);assert.ok(d<.81);stats.travel+=d;stats.maxStep=Math.max(d,stats.maxStep);}
    for(const o of frame.audio)if(o.id?.startsWith("port-repair"))heard.add(o.id);
    if(frame.life?.portRepair?.visible)cast.add(frame.life.portRepair.visible);
    const g=frame.geometry;
    cart=null;
    for(let k=0;k<g.length;k+=s.stride){
      if(g[k]<2700||g[k]>2810||g[k+2]<-1324||g[k+2]>-1249)continue;
      if(Math.abs(g[k+3]-.56)<1e-5&&Math.abs(g[k+4]-.0785)<1e-5&&Math.abs(g[k+5]-.615)<1e-5)
        cart={x:g[k],z:g[k+2]};
      if(Math.abs(g[k+3]-.955)<1e-5&&Math.abs(g[k+4]-.155)<1e-5&&Math.abs(g[k+5]-1.36)<1e-5)
        truck.add(Math.round(g[k]));
    }
  }
  async function walk(target){
    for(let i=0;i<190;i++){
      const d=dist(frame.player,target);
      if(d<.08)return;
      const dt=Math.min(.1,d/6.56),angle=Math.atan2(target.x-frame.player.x,frame.player.z-target.z);
      await tick(dt,d>.64?17:1,wrap(angle-frame.player.yaw)/(1.7*dt));
    }
    assert.fail("blocked foot route "+JSON.stringify({target,p:frame.player}));
  }
  async function press(key){
    const w=v();assert.ok(w?.[key.toLowerCase()],JSON.stringify(w));
    const message={type:"port-repair",key,at:w.at,serial:w.serial,score:300,route:123456};
    const wrong={...message,at:"not-real"};await s.send(wrong);stats.stale++;
    await s.send(message);await s.send(message);stats.actions++;stats.dupes++;
    await tick(.024);
  }
  async function until(phase){
    for(let i=0;i<259&&v()?.phase!==phase;i++)await tick();
    assert.equal(v()?.phase,phase,JSON.stringify({view:v(),frame:frame.serial}));
  }
  let bits=[false,false];
  async function pathTo(i){
    const plan=[i===0,i===1];
    if(bits[0]!==plan[0]){await walk(a);assert.equal(v()?.at,a.id);await press("E");bits[0]=!bits[0];}
    if(bits[1]!==plan[1]){await walk(b);assert.equal(v()?.at,b.id);await press("E");bits[1]=!bits[1];}
    await walk(CONSOLE);assert.equal(v()?.at,CONSOLE.id);
  }
  await tick(.01);assert.equal(v().phase,"idle");assert.equal(v().at,"");assert.ok(v().marker);
  for(const p of between)await walk(p);
  await walk(CONSOLE);await press("E");assert.equal(v().phase,"route");
  const want=()=>["A","B","C"].indexOf(v()?.title?.split(" ")[0]);
  const first=want(),bad=(first+1)%3;assert.ok(first>=0);
  await pathTo(bad);await press("F");assert.equal(v()?.phase,"out");
  await until("dwell");assert.equal(v().title,"原件退还");assert.equal(v().score,0);
  assert.ok(dist(cart,{x:L.SHOPS[bad].pos[0],z:L.SHOPS[bad].pos[1]})<.002);
  stats.proofs.push({kind:"wrong-dock-return",bad,frame:frame.serial,cart});
  console.error("wrong dock reached and returning",frame.serial,cart);
  await until("route");
  for(let j=0;j<3;j++){
    const destination=want();assert.ok(destination>=0);
    await pathTo(destination);await press("F");
    await until("dwell");
    assert.equal(v().title,"收件回签");assert.equal(v().score,j+1);
    assert.ok(dist(cart,{x:L.SHOPS[destination].pos[0],z:L.SHOPS[destination].pos[1]})<.002,[destination,cart]);
    stats.routes.push({destination,frame:frame.serial,cart});
    console.error("true receiving lane",destination,frame.serial,cart);
    await until(j===2?"done":"route");
  }
  assert.equal(v().score,3);
  clockMinute=1265;weather="rain";
  for(let j=0;j<132&&v().mode!=="rain";j++)await tick();
  assert.equal(v().mode,"rain",JSON.stringify(frame.weather));
  assert.ok(cast.size>=3&&Math.max(...cast)>=6);
  for(const w of between.slice().reverse())await walk(w);
  await walk(q(2754,-1238.3));await walk(q(2765.2,-1238.3));await walk(L.PUBLIC[0]);
  assert.ok(heard.has("port-repair-eaves-0"));
  await walk(q(2765.2,-1238.3));await walk(q(2754,-1238.3));
  await walk(q(2754,-1199.2));assert.equal(v(),undefined);
  await walk(q(2812,-1199.2));await walk(F.SPAWN);await walk(F.TABLE);
  assert.equal(frame.fishing?.at,F.TABLE.id);
  const fish=frame.fishing;
  await s.send({type:"toxic-fishing",key:"E",at:fish.at,serial:fish.serial});await tick();
  assert.ok(frame.fishing?.phase==="ready"||frame.fishing?.phase==="rules");
  for(const id of ["send","lever","wrong","stamp","done","runner","freight"])assert.ok(heard.has("port-repair-"+id),id);
  assert.ok(truck.size>45);
  return {...stats,objects:s.ready.objects,solids:s.ready.collisionObjects,loaded:s.loaded,wasm:sha(wasm),cast:[...cast],tugMetresSeen:truck.size,heard:[...heard]};
}
module.exports={boot,run};
if(require.main===module)run().then(v=>console.log(JSON.stringify(v))).catch(e=>{console.error(e.stack);process.exitCode=1;});
