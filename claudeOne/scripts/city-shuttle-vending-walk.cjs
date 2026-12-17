'use strict';
/* Real registered entrance, movement, weather and interact messages on the shipped Worker/WASM.
 * PTA_APP may point to an integration-tree claudeOne. "clear" and "rain" each boot an independent run. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,'..'));
const js=name=>path.join(app,'js',name.split('?')[0]),files=new Map();
function source(name){const p=js(name);if(!files.has(p))files.set(p,fs.readFileSync(p,'utf8'));return files.get(p);}
const asset=source('city-shuttle-engine-url.js').split('"')[1],wasm=fs.readFileSync(path.join(app,asset));
const V=require(js('city-shuttle-vending.js')),N=V.SITES;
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
  const spawn=spawns.find(p=>p.id===V.ARRIVAL_ID);assert.equal(spawn.id,'flower-goose-crossing');
  assert.ok(spawns.every(p=>p.id!==V.ID));
  const [ready]=await send({type:'init',spawn,stride,control:'walk',wasmUrl:asset,vendingLedger:ledger});
  assert.equal(ready.type,'ready');assert.ok(ready.objects>=ready.collisionObjects&&ready.collisionObjects>0);
  return {send,stride,spawn,ready};
}
async function run(weather){
  assert.ok(weather==='clear'||weather==='rain');
  const wet=weather==='rain',ctx=await boot();
  let f,frames=0,walked=0,ledger=null,denied=0,accepted=0,home=0,elapsed=0;
  const sounds=new Set(),phases=new Set(),tape=[];
  const q=()=>f.vending;
  function tap(tag){tape.push([tag,frames,Math.round(walked*1000)/1000]);}
  async function tick(dt=.1,flags=0,turnX=0,turnY=0){
    const old=f?.player,serial=++frames;elapsed+=dt;
    const messages=await ctx.send({type:'frame',serial,dt,flags,turnX,turnY,view:'original',weather,
      perspective:'third',aspect:390/844,clockMinute:12*60,reducedMotion:false});
    assert.equal(messages.length,1);
    [f]=messages;
    assert.equal(f.type,'frame');assert.equal(f.serial,serial);
    assert.ok(f.state.every(Number.isFinite)&&f.geometry.length%ctx.stride===0);
    assert.ok(!f.vehicle&&!f.player.traversal&&!f.interaction?.dialogue,JSON.stringify(f.interaction?.dialogue));
    if(old){
      const length=Math.hypot(old.x-f.player.x,old.z-f.player.z);
      assert.ok(length<1.55,JSON.stringify(f.player));walked+=length;
    }
    if(q())phases.add(q().phase);
    for(const sound of f.audio){
      if(!sound.id?.startsWith(V.ID+'-'))continue;
      assert.ok(sound.oneShot&&sound.radius===14&&sound.event>0);
      assert.ok(Math.hypot(sound.x-V.MACHINE.x,sound.z-V.MACHINE.z)<5.0);
      sounds.add(sound.id.slice(V.ID.length+1));
    }
  }
  async function walk(dest){
    const p=point(dest),d=()=>Math.hypot(p.x-f.player.x,p.z-f.player.z);
    const yaw=dt=>wrap(Math.atan2(p.x-f.player.x,f.player.z-p.z)-f.player.yaw)/(1.7*dt);
    if(d()>.10)await tick(.024,0,yaw(.024));
    let stuck=0;
    for(let i=0;i<120&&d()>.093;i++){
      const old=d(),dt=Math.min(.10,old/7.65);
      await tick(dt,old>.7?17:1,yaw(dt));
      stuck=d()>=old-.0001?stuck+1:0;
      if(stuck>6)break;
    }
    assert.ok(d()<=.094,JSON.stringify({f:frames,p,at:f.player,error:d()}));
  }
  async function until(where,label,cap=410){
    for(let n=0;n<cap&&!where(q());n++)await tick();
    assert.ok(where(q()),label+' '+JSON.stringify(q()));
  }
  async function press(key){
    const v=q();assert.ok(v?.[key.toLowerCase()],JSON.stringify(v));
    const msg={type:'flower-vending',key,at:v.at,serial:v.serial,pay:999,author:'ignored'};
    const receipt=await ctx.send(msg);
    for(const item of receipt){
      assert.equal(item.type,'vending-ledger');ledger=copy(item.ledger);
    }
    accepted++;
    assert.equal((await ctx.send(msg)).length,0);denied++;
    await tick(.025);
  }
  function countAt(x,y,z,range=.105){
    let n=0;for(let i=0;i<f.geometry.length;i+=ctx.stride){
      const a=f.geometry;
      if(Math.hypot(x-a[i],y-a[i+1],z-a[i+2])<=range)n++;
    }
    return n;
  }
  await tick(.01);assert.equal(q(),undefined);
  for(const [i,p] of V.ACCESS.entries()){
    await walk(p);
    if(process.env.PTA_VENDING_TRACE&&i%5===0)console.error(weather,'route',i,frames,walked.toFixed(2));
  }
  home=walked;assert.ok(home>337&&home<344,home);tap('走到旧机');
  await until(v=>v?.phase==='omen','随机出场');
  assert.equal(q().wet,wet);assert.match(q().line,wet?/雨滴/:/小票/);tap(wet?'蓝灯雨滴':'黄灯错票');
  await until(v=>v?.phase==='spill','罐子落下');
  const c1=V.CANS[0],c2=V.CANS[1];
  await walk(c1.at);await until(v=>v?.at===c1.at.id&&!!v.e,'红罐停好',105);
  assert.ok(countAt(c1.at.x,V.Y+.08,c1.at.z)>=3);
  await press('E');assert.equal(q().held,1);
  await walk(c2.at);await until(v=>v?.at===c2.at.id&&!!v.e,'蓝罐停好',105);
  await press('E');assert.equal(q().held,2);tap('拾取两只已停的罐');
  assert.equal((await ctx.send({type:'flower-vending',key:'E',at:'repair',serial:q().serial})).length,0);
  if(wet){
    await walk(N.tune);await press('E');
    await until(v=>v?.e&&v.f,'首个无声也可辨的节拍',55);
    await press(q().line.startsWith('▲')?'F':'E');assert.match(q().line,/敲反/);
    for(let i=1;i<=3;i++){
      await until(v=>v?.e&&v.f,'节拍 '+i,55);
      assert.equal(q().progress,i+'/3');
      await press(q().line.startsWith('▲')?'E':'F');
    }
    assert.equal(ledger?.kind,'tune');
    assert.ok(countAt(1025.91,V.Y+.937,1680.539)>=2);
  }else{
    await walk(N.repair);await press('E');await press('F');assert.match(q().line,/不对/);
    await press('E');assert.equal(q().phase,'stabilize');assert.equal(q().e,null);
    await until(v=>!!v?.e,'稳定长亮后再合盖',50);await press('E');
    assert.equal(ledger?.kind,'repair');
    assert.ok(countAt(1023.70,V.Y+.156,1678.30)>=3);
  }
  assert.equal(ledger.wet,wet);assert.equal(ledger.seen,false);tap(wet?'空罐奏成':'光眼修好');
  for(const p of V.ACCESS.slice(-6,-1).reverse())await walk(p);
  assert.ok(Math.hypot(f.player.x-V.MACHINE.x,f.player.z-V.MACHINE.z)>16);
  for(const p of V.ACCESS.slice(-5,-1))await walk(p);
  await walk(N.callback);
  await until(v=>v?.phase==='revisit'&&!!v.e,'真实走开再返回',120);
  assert.match(q().line,wet?/第四声/:/蓝盘/);
  await press('E');assert.equal(ledger.seen,true);tap('回访读到不同街坊反应');
  assert.ok(sounds.has(wet?'drip':'jitter')&&sounds.has('rest')&&sounds.has('pick'));
  if(wet)assert.ok(sounds.has('high')&&sounds.has('low')&&sounds.has('concert'));
  else assert.ok(sounds.has('repair')&&sounds.has('reject')&&sounds.has('bell'));
  const result={weather,spawn:ctx.spawn.id,home,walked,frames,elapsed,accepted,denied,ledger,sounds:[...sounds].sort(),phases:[...phases],tape,
    worker:hash(source('city-shuttle-worker.js')),core:hash(source('city-shuttle-vending.js'))};
  console.log(JSON.stringify(result));return result;
}
if(require.main===module)(async()=>{
  for(const weather of process.argv[2]?[process.argv[2]]:['clear','rain'])await run(weather);
})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=Object.freeze({boot,run});
