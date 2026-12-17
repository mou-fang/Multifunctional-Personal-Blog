'use strict';
/* Real Worker and native walking; PTA_APP may point at an integration checkout. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,'..')),js=n=>path.join(app,'js',n.split('?')[0]);
const files=new Map();
function source(n){const file=js(n);if(!files.has(file))files.set(file,fs.readFileSync(file,'utf8'));return files.get(file);}
const asset=source('city-shuttle-engine-url.js').split('"')[1],wasm=fs.readFileSync(path.join(app,asset));
const P=require(js('city-shuttle-paper-dragon.js')),L=require(js('city-shuttle-paper-lot.js')),N=P.N;
const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const xy=p=>Array.isArray(p)?{x:p[0],z:p[1]}:p;
async function boot(ledger,seed=123){
  const messages=[],fixedMath=Object.create(Math);
  fixedMath.random=()=>seed/0x100000000;
  const scope={WebAssembly,performance,Uint8Array,Float32Array,Math:fixedMath,postMessage:x=>messages.push(x),
    fetch:async url=>{assert.equal(url,asset);return {ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};}};
  scope.self=scope;const ctx=vm.createContext(scope);
  scope.importScripts=(...urls)=>urls.forEach(u=>vm.runInContext(source(u),ctx,{filename:u}));
  scope.importScripts('city-shuttle-worker.js');
  async function send(data){
    messages.length=0;await scope.onmessage({data});
    const fail=messages.find(m=>m.type==='error');if(fail)throw new Error(fail.message);
    return messages.slice();
  }
  const {STRIDE:stride,PLAYER_SPAWNS:spawns}=scope.CityShuttleScene;
  const spawn=spawns.find(p=>p.id===P.ARRIVAL_ID);assert.equal(spawn.id,'oldtown-crooked-arcade');
  assert.ok(spawns.every(p=>p.id!==P.ID));
  const [ready]=await send({type:'init',spawn,stride,control:'walk',wasmUrl:asset,paperLedger:ledger});
  assert.equal(ready.type,'ready');assert.ok(ready.objects>=ready.collisionObjects&&ready.collisionObjects>0);
  return {send,stride,spawn,ready};
}
async function run(weather){
  const wet=weather==='rain',ctx=await boot(undefined,wet?98765:123);
  let f,steps=0,walked=0,ledger=null,edits=0,denied=0;
  const sounds=new Set(),phases=new Set(),tape=[];
  const q=()=>f?.paperDragon;
  const report=mark=>{const log=[mark,steps,Math.round(walked*1000)/1000];tape.push(log);if(process.env.PTA_TRACE)console.error(JSON.stringify(log));};
  async function tick(dt=.1,flags=0,turnX=0){
    const old=f?.player,serial=++steps;
    const messages=await ctx.send({type:'frame',serial,dt,flags,turnX,turnY:0,view:'original',weather,
      perspective:'third',aspect:390/844,clockMinute:13*60,reducedMotion:false});
    assert.equal(messages.length,1);[f]=messages;assert.equal(f.type,'frame');assert.equal(f.serial,serial);
    assert.ok(f.state.every(Number.isFinite)&&f.geometry.length%ctx.stride===0);
    assert.ok(!f.vehicle&&!f.player.traversal&&!f.interaction?.dialogue);
    if(old){const d=Math.hypot(old.x-f.player.x,old.z-f.player.z);assert.ok(d<1.55);walked+=d;}
    if(q())phases.add(q().phase);
    for(const a of f.audio)if(a.id?.startsWith(P.ID+'-')){
      assert.ok((a.oneShot&&a.radius===16&&a.event>0)||a.kind==='sweeper'&&a.radius===17);
      assert.ok(Math.hypot(a.x-P.FIELD.x,a.z-P.FIELD.z)<22);
      sounds.add(a.id.slice(P.ID.length+1));
    }
  }
  async function walk(dst){
    const p=xy(dst),d=()=>Math.hypot(p.x-f.player.x,p.z-f.player.z);
    const yaw=dt=>wrap(Math.atan2(p.x-f.player.x,f.player.z-p.z)-f.player.yaw)/(1.7*dt);
    if(d()>.10)await tick(.024,0,yaw(.024));
    let stuck=0;
    for(let i=0;i<130&&d()>.097;i++){
      const old=d(),dt=Math.min(.10,old/7.65);
      await tick(dt,old>.7?17:1,yaw(dt));stuck=d()>=old-.0001?stuck+1:0;if(stuck>6)break;
    }
    assert.ok(d()<=.098,JSON.stringify({step:steps,at:f.player,p,error:d()}));
  }
  async function until(where,label,cap=265){
    for(let n=0;n<cap&&!where(q(),f);n++)await tick();
    assert.ok(where(q(),f),label+' '+JSON.stringify(q()));
  }
  async function key(k){
    const v=q();assert.ok(v?.[k.toLowerCase()],JSON.stringify(v));
    const msg={type:'paper-dragon',key:k,at:v.at,serial:v.serial,coins:77777,kind:'guess'};
    for(const item of await ctx.send(msg)){assert.equal(item.type,'paper-ledger');ledger=JSON.parse(JSON.stringify(item.ledger));}
    edits++;assert.equal((await ctx.send(msg)).length,0);denied++;await tick(.03);
  }
  function countAt(p,r){
    let n=0,near=(a,b,c)=>Math.hypot(a-p.x,b-p.y,c-p.z)<r;
    for(let i=0;i<f.geometry.length;i+=ctx.stride){
      const a=f.geometry;
      if(a[i+16]===3){
        const x=(a[i]+a[i+3]+a[i+6])/3,y=(a[i+1]+a[i+4]+a[i+7])/3,z=(a[i+2]+a[i+5]+a[i+8])/3;
        if(near(x,y,z))n++;
      }else if(near(a[i],a[i+1],a[i+2]))n++;
    }
    return n;
  }
  await tick(.015);assert.equal(q(),undefined);
  for(const p of P.ACCESS)await walk(p);
  report('旧粉面折巷真实走到风旗');assert.equal(q().at,N.watch.id);assert.ok(walked>490);
  await key('E');assert.equal(q().wet,wet);
  await walk(N.gate);
  if(q().angle===q().wind)await key('F');assert.notEqual(q().angle,q().wind);
  await key('E');
  await until(v=>v?.phase==='loop'&&v.misses===1,'错边纸真实绕回',100);report('错门绕飞');
  if(q().angle!==q().wind)await key('F');
  await key('E');await until(v=>v?.phase==='fold','对边实体纸撞入网',130);
  assert.ok(sounds.has('caught'));
  await walk([-129.80,1505.85]);await walk(N.sweep);assert.equal(q().at,'sweep');
  const first=q().wind<0?'E':'F';await key(first==='E'?'F':'E');
  await until(v=>v?.phase==='sweep'&&!v.meter.ready,'错刷待切',50);
  for(let i=0;i<36;i++)await tick();
  assert.equal(q().meter.done,0);report('错刷不计入');
  const routeStart=q().wind;
  for(let step=0;step<3;step++){
    const want=routeStart*([-1,1,wet?1:-1][step])>0?'E':'F';
    await key(want);
    await until(v=>v?.meter?.done>=step+1||v?.phase==='finish','纸段 '+(step+1)+' 真实进盘',110);
    assert.equal(q().meter?.done??3,step+1);report('正确边刷回收 '+(step+1));
  }
  await until(v=>v?.phase==='finish','车停稳',100);
  await walk([-120.35,1505.22]);await walk([-115.59,1503.63]);await walk(N.bin);
  await key('E');assert.equal(q().phase,'unload');assert.equal(ledger,null);
  await until(v=>v?.phase==='unload'&&countAt(P.DRAWER,.7)>6,'车抬盘并有近场折片',25);
  await until(v=>v?.phase==='choice','纸落到筐',35);
  const result=wet?N.ribbon:N.hat;
  await walk(result);assert.equal(q().at,result.id);
  const object=wet?{...L.WINDOW,y:P.Y+1.29}:{...L.HOST,y:P.Y+1.69};
  const before=countAt(object,.35);
  await key('E');assert.deepEqual(ledger,{v:1,rev:1,kind:wet?'ribbon':'hat',wet,seen:false});
  const after=countAt(object,.35);assert.ok(after>before,JSON.stringify({object,before,after}));
  report('留下不同实体结果');
  for(const p of [[-119.68,1501.69],[-132.2,1503.76],[-151.06,1509.5]])await walk(p);
  assert.ok(Math.hypot(f.player.x-P.FIELD.x,f.player.z-P.FIELD.z)>20);
  for(const p of [[-132.2,1503.76],[-119.68,1501.69],result])await walk(p);
  await until(v=>v?.phase==='revisit'&&v.e,'实地离场后才能回访',185);
  assert.match(q().line,wet?/窗里的龙尾/:/帽边/);
  await key('E');assert.equal(ledger.seen,true);assert.equal(ledger.rev,2);
  report('真离开再回访');
  const expected=['caught','paper-in','park','dump','drop','done','paper',wet?'flutter':'bell'];
  for(const cue of expected)assert.ok(sounds.has(cue),cue);
  assert.equal(edits,denied);
  const answer={spawn:ctx.spawn.id,weather,steps,walked,edits,denied,ledger,sounds:[...sounds].sort(),phases:[...phases],tape,
    worker:hash(source('city-shuttle-worker.js')),core:hash(source('city-shuttle-paper-dragon.js'))};
  console.log(JSON.stringify(answer));return answer;
}
if(require.main===module)(async()=>{for(const w of process.argv[2]?[process.argv[2]]:['clear','rain'])await run(w);})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=Object.freeze({boot,run});
