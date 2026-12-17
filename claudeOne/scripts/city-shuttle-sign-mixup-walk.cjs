'use strict';
/* Real Worker and native walking; PTA_APP may point at an integration checkout. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,'..')),js=n=>path.join(app,'js',n.split('?')[0]);
const files=new Map();
function source(n){const file=js(n);if(!files.has(file))files.set(file,fs.readFileSync(file,'utf8'));return files.get(file);}
const asset=source('city-shuttle-engine-url.js').split('"')[1],wasm=fs.readFileSync(path.join(app,asset));
const P=require(js('city-shuttle-sign-mixup.js')),L=require(js('city-shuttle-sign-mixup-lot.js')),N=P.N;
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
  const [ready]=await send({type:'init',spawn,stride,control:'walk',wasmUrl:asset,signMixupLedger:ledger});
  assert.equal(ready.type,'ready');assert.ok(ready.objects>=ready.collisionObjects&&ready.collisionObjects>0);
  return {send,stride,spawn,ready};
}
async function run(kind){
  assert.ok(kind==='soup'||kind==='dry');
  const dry=kind==='dry',ctx=await boot(undefined,dry?34567:171);
  let f,steps=0,walked=0,ledger=null,edits=0,denied=0;
  const q=()=>f?.signMixup,tape=[],sounds=new Set(),visitors=new Set();
  const report=mark=>{const a=[mark,steps,Math.round(walked*1000)/1000];tape.push(a);if(process.env.PTA_TRACE)console.error(JSON.stringify(a));};
  async function tick(dt=.1,flags=0,turnX=0){
    const old=f?.player,serial=++steps,got=await ctx.send({type:'frame',serial,dt,flags,turnX,turnY:0,
      view:'original',weather:'clear',perspective:'first',aspect:390/844,clockMinute:12*60,reducedMotion:false});
    assert.equal(got.length,1);[f]=got;
    assert.equal(f.type,'frame');assert.equal(f.serial,serial);assert.ok(f.state.every(Number.isFinite));
    assert.ok(!f.vehicle&&!f.player.traversal&&!f.interaction?.dialogue);
    if(old){const d=Math.hypot(old.x-f.player.x,old.z-f.player.z);assert.ok(d<1.55);walked+=d;}
    if(q()?.patron){assert.ok(P.GUEST_ROUTES.some(r=>q().patron.startsWith(r+'-')));visitors.add(q().patron);}
    for(const a of f.audio)if(a.id?.startsWith(P.ID+'-')){
      assert.ok(a.oneShot&&a.event>0&&a.radius===15);sounds.add(a.id.slice(P.ID.length+1));
    }
  }
  async function walk(dst){
    const p=xy(dst),d=()=>Math.hypot(p.x-f.player.x,p.z-f.player.z);
    const yaw=dt=>wrap(Math.atan2(p.x-f.player.x,f.player.z-p.z)-f.player.yaw)/(1.7*dt);
    if(d()>.09)await tick(.024,0,yaw(.024));
    for(let i=0;i<130&&d()>.090;i++){
      const n=d(),dt=Math.min(.1,n/7.63);await tick(dt,n>.63?17:1,yaw(dt));
    }
    assert.ok(d()<.091,JSON.stringify({p,at:f.player,step:steps,err:d()}));
  }
  async function until(where,label,cap=420){
    for(let n=0;n<cap&&!where(q());n++)await tick();
    assert.ok(where(q()),label+' '+JSON.stringify(q()));
  }
  async function key(k){
    const v=q();assert.ok(v?.[k.toLowerCase()],JSON.stringify(v));
    const msg={type:'sign-mixup',key:k,at:v.at,serial:v.serial,coins:77777,kind:'guess'};
    for(const item of await ctx.send(msg)){assert.equal(item.type,'sign-mixup-ledger');ledger=JSON.parse(JSON.stringify(item.ledger));}
    edits++;assert.equal((await ctx.send(msg)).length,0);denied++;await tick(.028);
  }
  function countAt(p,r){
    let n=0;for(let i=0;i<f.geometry.length;i+=ctx.stride){
      const a=f.geometry;
      if(a[i+16]===3){const x=(a[i]+a[i+3]+a[i+6])/3,y=(a[i+1]+a[i+4]+a[i+7])/3,z=(a[i+2]+a[i+5]+a[i+8])/3;
        if(Math.hypot(x-p.x,y-p.y,z-p.z)<r)n++;
      }else if(Math.hypot(a[i]-p.x,a[i+1]-p.y,a[i+2]-p.z)<r)n++;
    }
    return n;
  }
  await tick(.015);assert.equal(q(),undefined);
  for(const p of P.ACCESS)await walk(p);
  assert.equal(q().at,'watch');report('从旧粉面折巷走进原来的面馆骑廊');
  await key('F');assert.ok(q().clues);
  await walk(N.rack);assert.equal(q().phase,'rack');
  await key(dry?'F':'E');assert.equal(q().chosen,kind);
  await walk(N.mount);assert.equal(q().at,'mount');
  await key('E');assert.equal(q().posted,null);assert.match(q().line,/卡榫/);
  await key('F');for(let i=0;i<7;i++)await tick();
  await key('E');assert.equal(q().posted,kind);assert.ok(countAt(P.POST,.58)>10);report('在原大招牌下面对准字片卡榫');
  await walk(N.cook);const want=dry?'F':'E',other=dry?'E':'F';
  await key(other);
  await until(v=>v?.phase==='order'&&v.listening,'旧灶房路客人走来并点菜',650);
  assert.equal(q().line,P.MENU[kind].order);const first=q().patron;report('老客按真实招牌点不同的面');
  await walk(N.serve);await key('E');assert.equal(ledger,null);assert.equal(q().line,P.MENU[kind].wrong);
  await walk(N.cook);await key(want);await until(v=>v?.meal===kind,'两种实际配方',45);
  const dishMeshes=countAt(L.DISH,.31);assert.ok(dishMeshes>12,dishMeshes);
  await walk(N.serve);await until(v=>v?.phase==='order'&&v.listening&&v.e,'客人实际坐定才端菜',650);
  await key('E');assert.deepEqual(ledger,{v:1,rev:1,kind,seen:false});
  assert.ok(countAt(L.SERVE,.31)>12);report('换对实物面碗后记下第一次点单');
  const out=[[-497.93,1391.2],[-506.12,1403.72]];
  for(const p of out)await walk(p);
  assert.ok(Math.hypot(f.player.x-P.FIELD.x,f.player.z-P.FIELD.z)>14.5);
  for(const p of [out[0],N.serve])await walk(p);
  await until(v=>v?.phase==='revisit'&&v.e==='亮出留下的碗招呼','原路走开再回来亮出保留试菜',125);
  await key('E');assert.equal(ledger.rev,1);report('真的亮出留下的碗，不提前记回访');
  await until(v=>v?.phase==='revisit'&&v.listening&&v.e,'原路走开再回来等到真实回头客',450);
  assert.equal(q().line,P.MENU[kind].return);
  await key('E');assert.deepEqual(ledger,{v:1,rev:2,kind,seen:true});report('下一轮顾客读真招牌并留另一句点单');
  for(const s of ['tile','latch','order','dish','serve','return','wrong','call'])assert.ok(sounds.has(s),s);
  assert.ok(first&&visitors.size>=1);assert.equal(edits,denied);
  const result={spawn:ctx.spawn.id,kind,steps,walked,edits,denied,ledger,visitors:[...visitors],dishMeshes,tape,
    sounds:[...sounds].sort(),worker:hash(source('city-shuttle-worker.js')),core:hash(source('city-shuttle-sign-mixup.js'))};
  console.log(JSON.stringify(result));return result;
}
if(require.main===module)(async()=>{for(const kind of process.argv[2]?[process.argv[2]]:['soup','dry'])await run(kind);})()
  .catch(e=>{console.error(e);process.exitCode=1;});
module.exports=Object.freeze({boot,run});
