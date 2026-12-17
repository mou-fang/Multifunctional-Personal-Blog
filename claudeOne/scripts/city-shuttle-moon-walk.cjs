'use strict';
/* Original shallow-bay walk, actual Worker soft-ball flight and maintenance handoff.
 * PTA_APP may point to an integration-tree claudeOne. "clear" and "rain" each boot an independent run. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,'..'));
const js=name=>path.join(app,'js',name.split('?')[0]),files=new Map();
function source(name){const p=js(name);if(!files.has(p))files.set(p,fs.readFileSync(p,'utf8'));return files.get(p);}
const asset=source('city-shuttle-engine-url.js').split('"')[1],wasm=fs.readFileSync(path.join(app,asset));
const V=require(js('city-shuttle-moon-caddie.js')),N=V.N;
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const copy=s=>JSON.parse(JSON.stringify(s)),point=p=>Array.isArray(p)?{x:p[0],z:p[1]}:p;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
async function boot(ledger,seed=123){
  const messages=[],fixedMath=Object.create(Math);
  fixedMath.random=()=>seed/0x100000000; // VM-only seed; no game-facing control for chance or position.
  const scope={WebAssembly,performance,Uint8Array,Float32Array,Math:fixedMath,postMessage:x=>messages.push(x),
    fetch:async url=>{
      assert.equal(url,asset);
      return {ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};
    }};
  scope.self=scope;const ctx=vm.createContext(scope);
  scope.importScripts=(...urls)=>urls.forEach(u=>vm.runInContext(source(u),ctx,{filename:u}));
  scope.importScripts('city-shuttle-worker.js');
  async function send(data){
    messages.length=0;await scope.onmessage({data});
    const fail=messages.find(m=>m.type==='error');if(fail)throw new Error(fail.message);
    return messages.slice();
  }
  const {STRIDE:stride,PLAYER_SPAWNS:spawns}=scope.CityShuttleScene;
  const spawn=spawns.find(p=>p.id===V.ARRIVAL_ID);assert.equal(spawn.id,'shallow-bay-putt');
  assert.ok(spawns.every(p=>p.id!==V.ID));
  const [ready]=await send({type:'init',spawn,stride,control:'walk',wasmUrl:asset,moonLedger:ledger});
  assert.equal(ready.type,'ready');assert.ok(ready.objects>=ready.collisionObjects&&ready.collisionObjects>0);
  return {send,stride,spawn,ready};
}
async function run(weather){
  const wet=weather==='rain',ctx=await boot();
  let f,steps=0,walked=0,ledger=null,edits=0,denied=0;
  const sounds=new Set(),phases=new Set(),tape=[];
  const q=()=>f?.moonCaddie;
  const report=(mark)=>tape.push([mark,steps,Math.round(walked*1000)/1000]);
  async function tick(dt=.1,flags=0,turnX=0){
    const old=f?.player,serial=++steps;
    const messages=await ctx.send({type:'frame',serial,dt,flags,turnX,turnY:0,view:'original',weather,
      perspective:'third',aspect:390/844,clockMinute:12*60,reducedMotion:false});
    assert.equal(messages.length,1);
    [f]=messages;assert.equal(f.type,'frame');assert.equal(f.serial,serial);
    assert.ok(f.state.every(Number.isFinite)&&f.geometry.length%ctx.stride===0);
    assert.ok(!f.vehicle&&!f.player.traversal&&!f.interaction?.dialogue);
    if(old){
      const d=Math.hypot(old.x-f.player.x,old.z-f.player.z);
      assert.ok(d<1.55);walked+=d;
    }
    if(q())phases.add(q().phase);
    assert.equal(f.golf?.locked??false,false);
    for(const a of f.audio)if(a.id?.startsWith(V.ID+'-')){
      assert.ok(a.oneShot&&a.radius===16&&a.event>0);
      assert.ok(Math.hypot(a.x-V.N.tee.x,a.z-V.N.tee.z)<32);
      sounds.add(a.id.slice(V.ID.length+1));
    }
  }
  async function walk(dst){
    const p=point(dst),d=()=>Math.hypot(p.x-f.player.x,p.z-f.player.z);
    const yaw=dt=>wrap(Math.atan2(p.x-f.player.x,f.player.z-p.z)-f.player.yaw)/(1.7*dt);
    if(d()>.10)await tick(.024,0,yaw(.024));
    let stuck=0;
    for(let i=0;i<130&&d()>.097;i++){
      const old=d(),dt=Math.min(.10,old/7.65);
      await tick(dt,old>.7?17:1,yaw(dt));
      stuck=d()>=old-.0001?stuck+1:0;if(stuck>6)break;
    }
    assert.ok(d()<=.098,JSON.stringify({step:steps,at:f.player,p,error:d()}));
  }
  async function until(where,label,cap=265){
    for(let n=0;n<cap&&!where(q(),f);n++)await tick();
    assert.ok(where(q(),f),label+' '+JSON.stringify(q()));
  }
  async function key(k){
    const v=q();assert.ok(v?.[k.toLowerCase()],JSON.stringify(v));
    const msg={type:'shallow-moon',key:k,at:v.at,serial:v.serial,score:-999,coins:99999};
    const receipt=await ctx.send(msg);
    for(const item of receipt){assert.equal(item.type,'moon-ledger');ledger=copy(item.ledger);}
    edits++;
    assert.equal((await ctx.send(msg)).length,0);denied++;
    await tick(.03);
  }
  function countAt(p,threshold=.18){
    let n=0;for(let i=0;i<f.geometry.length;i+=ctx.stride){
      const a=f.geometry;if(Math.hypot(p.x-a[i],p.y-a[i+1],p.z-a[i+2])<threshold)n++;
    }return n;
  }
  await tick(.015);
  assert.equal(q(),undefined);
  assert.ok(f.golf?.near,JSON.stringify(f.golf));
  assert.match(f.golf.near.label,/练习果岭/);
  report('原借杆点仍在');
  await walk([1495.5,2523.35]);await walk(N.tee);
  assert.ok(q()?.e&&!f.golf?.near);
  await key('E');assert.equal(q().phase,'aim');
  if(wet){await key('F');assert.equal(q().meter.style,'高弧过灯');}
  else{
    await until(v=>v?.meter?.power>=.30&&!v.meter.green,'尝试低了一档',35);
    await key('E');await until(v=>v?.phase==='miss','真实弱球滚回');assert.equal(ledger,null);
    await until(v=>v?.phase==='aim','回球后可再试',70);
  }
  await until(v=>v?.meter?.green&&v.e,'看实际力道',42);await key('E');
  await until(v=>v?.phase==='caught','实体球撞进开口',38);
  assert.ok(countAt(V.LIGHT,.440)>6);
  report('软球进罩');
  if(!wet){
    await walk([1501.1,2520.53]);await walk(N.signal);
    await until(v=>v?.phase==='cart'&&v.e,'在第一处举牌',38);
    await key('E');await until(v=>v?.phase==='park','第一处停稳',80);
    assert.equal(q().marker.id,'pickup');await walk(N.pickup);await key('E');
    assert.equal(q().held,true);report('中途接灯罩');
    await walk([1503.8,2518.75]);await walk(N.repair);await key('E');
    assert.equal(ledger?.kind,'repair');
  }else{
    await until(v=>v?.phase==='cart','车离开灯柱',65);
    await walk([1504.5,2520.94]);await walk([1511.3,2521.1]);
    await until(v=>v?.phase==='park','车到终点',95);
    assert.equal(q().marker.id,'end');
    await walk([1516.6,2521.45]);await walk(N.end);await key('E');
    assert.equal(q().held,true);report('终点接灯罩');
    await walk(N.exhibit);await key('E');
    assert.equal(ledger?.kind,'exhibit');
  }
  assert.equal(ledger.seen,false);report('实物归位');
  if(wet)assert.ok(countAt({x:1518.6,y:4.30,z:2517.72},.49)>12);
  else assert.ok(countAt(V.LIGHT,.49)>12);
  for(const p of [[1505.2,2521.5],[1495.5,2523.35],[1489,2532.1],[1488,2540.9]])await walk(p);
  assert.ok(Math.hypot(f.player.x-V.LIGHT.x,f.player.z-V.LIGHT.z)>22);
  for(const p of [[1489,2532.1],[1495.5,2523.35],wet?[1508,2520.55]:N.tee,wet?N.exhibit:N.repair])await walk(p);
  await until(v=>v?.phase==='revisit'&&v.e,'实地回访后读便签',70);
  assert.match(q().line,wet?/透明罩/:/月灯又亮/);
  await key('E');assert.equal(ledger.seen,true);report('回访读到便签');
  assert.ok(sounds.has('bell')&&sounds.has('lift')&&sounds.has('park')&&sounds.has(wet?'exhibit':'repair'));
  assert.equal(edits,denied);
  const result={spawn:ctx.spawn.id,weather,steps,walked,edits,denied,ledger,sounds:[...sounds].sort(),phases:[...phases],tape,
    worker:hash(source('city-shuttle-worker.js')),core:hash(source('city-shuttle-moon-caddie.js'))};
  console.log(JSON.stringify(result));return result;
}
if(require.main===module)(async()=>{
  for(const weather of process.argv[2]?[process.argv[2]]:['clear','rain'])await run(weather);
})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=Object.freeze({boot,run});
