"use strict";
/* Full first-party Worker / shipped WASM smoke. Only the registered spawn,
 * walking flags and actual UI E/F intents; no access to puzzle internals. */
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const assert=require("node:assert/strict");
const root=path.resolve(process.env.PTA_APP||path.join(__dirname,"..")),source=new Map();
const js=n=>path.join(root,"js",n.split("?")[0]);
const read=n=>{const p=js(n);if(!source.has(p))source.set(p,fs.readFileSync(p,"utf8"));return source.get(p);};
const h=v=>crypto.createHash("sha256").update(v).digest("hex");
const L=require(js("city-shuttle-sail-light-lot")),Old=require(js("city-shuttle-port-repair-lot"));
const url=read("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(root,url)),P=(x,z)=>({x,z});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),wrap=n=>Math.atan2(Math.sin(n),Math.cos(n));
async function boot(id=L.SPAWN.id){
  const messages=[],box={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>messages.push(m),
    fetch:async a=>{assert.equal(a,url);return {ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};}};
  box.self=box;
  const ctx=vm.createContext(box),tracked={};
  box.importScripts=(...names)=>names.forEach(name=>{
    const src=read(name);if(name.includes("sail-light")||name.startsWith("city-shuttle-worker"))
      tracked[name.split("?")[0]]=h(src);
    vm.runInContext(src,ctx,{filename:name});
  });
  box.importScripts("city-shuttle-worker.js");
  async function send(data,all=false){
    messages.length=0;await box.onmessage({data});
    const e=messages.find(a=>a.type==="error");if(e)throw Error(e.message);
    return all?messages.slice():messages[0];
  }
  const {STRIDE:stride,PLAYER_SPAWNS:all}=box.CityShuttleScene,spawn=all.find(p=>p.id===id);
  assert.ok(spawn);
  const init={type:"init",wasmUrl:url,stride,spawn,control:"walk"};
  const ready=await send(init);
  assert.equal(ready.type,"ready");assert.ok(ready.objects<460000&&ready.collisionObjects>300000);
  async function reopenShiftPhoto(ledger){
    const r=await send({...init,shiftPhotoLedger:ledger});
    assert.equal(r.type,"ready");
    return JSON.parse(JSON.stringify(box.shiftPhoto?.snapshot().printed||{}));
  }
  return {send,ready,stride,tracked,reopenShiftPhoto};
}
const oldRoute=[P(2765,-1367),P(2765,-1358),P(2798,-1358),P(2798,-1340),P(2807,-1340),P(2807,-1226),P(2754,-1226),Old.SPAWN];
const north=[P(2765,-1373.35),P(2765,-1378.88),P(2754,-1382.84)];
const dry=[P(2754,L.DRY.z),L.DRY],lamp=[P(2754,L.LAMP.z),L.LAMP];
const targetText=(v)=>v.badge;
const currentCloth=v=>v.line.split("：").at(-1).split("。")[0].split(" · ");
const currentLight=v=>v.line.replace(/^透出 /,"").split("。")[0];
const cyclic=(a,b)=>a.length===3&&[0,1,2].some(p=>[0,1,2].map(i=>a[(i+p)%3]).join(" · ")===b);
async function run(want){
  const active=want==="walk",app=await boot(),heard=new Set(),phases=[],voices=[];
  let f,frames=0,travel=0,big=0,presses=0,repeated=0,oldFrames=0,peak=0,error=false,minute=active?1265:750;
  const v=()=>f?.sailLight,weather=active?"rain":"clear";
  async function tick(dt=.1,flags=0,turnX=0){
    const before=f?.player;
    f=await app.send({type:"frame",serial:++frames,dt,flags,turnX,turnY:0,weather,view:"original",perspective:"first",aspect:16/9,
      reducedMotion:false,...(minute==null?{}:{clockMinute:minute})});minute=null;
    assert.equal(f.type,"frame");assert.equal(f.serial,frames);
    assert.ok(f.geometry.length%app.stride===0&&f.geometry.length>0&&!f.vehicle&&!f.player.traversal);
    assert.ok(f.state.every(Number.isFinite));
    if(v()){
      if(phases.at(-1)!==v().phase)phases.push(v().phase);
      error=error||v().line.includes("没对上");
    }
    if(before){const d=gap(before,f.player);assert.ok(d<.81);big=Math.max(big,d);travel+=d;}
    for(const s of f.audio)if(s.id?.startsWith("sail-light-"))heard.add(s.id);
    if(f.life.sailLight?.visible){peak=Math.max(peak,f.life.sailLight.visible);}
    if(f.portRepair)oldFrames++;
  }
  async function go(to){
    for(const p of to)for(let i=0;i<192;i++){
      const D=gap(f.player,p);
      if(D<.086)break;
      if(i===191)assert.fail(JSON.stringify({p,player:f.player}));
      const dt=Math.min(.1,D/6.59),yaw=Math.atan2(p.x-f.player.x,f.player.z-p.z);
      await tick(dt,D>.62?17:1,wrap(yaw-f.player.yaw)/(1.7*dt));
    }
  }
  async function key(k){
    const q=v(),message={type:"sail-light",id:q.id,at:q.at,serial:q.serial,key:k};
    assert.ok(q[k.toLowerCase()],JSON.stringify(q));
    await app.send({...message,at:"incorrect",award:12304});
    await app.send(message);presses++;
    await app.send(message);repeated++;
    await tick(.021);
  }
  async function until(stage){for(let i=0;i<45&&v()?.phase!==stage;i++)await tick();assert.equal(v()?.phase,stage);}
  await tick(.02);assert.equal(v().phase,"idle");assert.ok(!v().at);
  await go([P(2765,-1373.35),L.HANDOFF]);assert.equal(v().at,"canteen");
  await key("E");const target=targetText(v());assert.equal(v().phase,"cloth");
  await go([...north,...dry]);
  assert.equal(v().at,"canvas");if(cyclic(currentCloth(v()),target))await key("E");
  assert.ok(!cyclic(currentCloth(v()),target));await key("F");
  await go([dry[0],...lamp]);assert.equal(v().at,"bench");
  await key("F");await until("aim");
  assert.ok(heard.has("sail-light-misfit")&&!v().line.includes("修好"));
  console.error("错织实例复核",frames,v().line);
  await go([lamp[0],...dry]);
  for(let i=0;i<3&&!cyclic(currentCloth(v()),target);i++)await key("E");
  assert.ok(cyclic(currentCloth(v()),target));await key("F");
  await go([dry[0],...lamp]);
  for(let i=0;i<3&&currentLight(v())!==target;i++)await key("E");
  assert.equal(currentLight(v()),target);await key("F");await until("carry");
  await go([lamp[0],...north.slice().reverse(),L.HANDOFF]);await key(active?"F":"E");
  assert.equal(v().phase,"hang");
  if(active)await go([P(2765,-1373.35),L.WALK_HOOK]);
  else await go([P(L.HANDOFF.x,-1371.90),P(L.TEA_HOOK.x,-1371.90),L.TEA_HOOK]);
  await key("E");assert.equal(v().phase,"done");
  assert.equal(v().title,active?"回程带点亮":"这桌留灯");
  voices.push({v:v().title,frame:frames,at:v().at});
  if(active)assert.ok(heard.has("sail-light-eaves"));
  assert.ok(heard.has("sail-light-match")&&heard.has("sail-light-hang"));
  if(active)await go([P(2765,-1374.16),...oldRoute]);
  else await go([P(L.TEA_HOOK.x,-1371.9),P(2765,-1371.9),...oldRoute]);
  assert.equal(v(),undefined);
  assert.equal(f.portRepair?.phase,"idle","leaving the north must not alter the original three shipping bills");
  assert.ok(oldFrames>4&&peak>=5);
  return {want,frames,presses,repeated,travel,big,peak,oldFrames,phases,voices,heard:[...heard],tracked:app.tracked,ready:app.ready.objects,wasm:h(wasm)};
}
module.exports={boot,run};
if(require.main===module)run(process.argv[2]==="walk"?"walk":"tea").then(v=>console.log(JSON.stringify(v)))
 .catch(e=>{console.error(e.stack);process.exitCode=1;});
