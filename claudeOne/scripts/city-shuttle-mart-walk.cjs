'use strict';
/* Real city Worker + shipped WASM, registered Twin Wings entrance,
 * movement flags and public E/F intents only. No game-internal state edits.
 * Optional PTA_APP points at the claudeOne directory in an integration tree. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,'..'));
const js=name=>path.join(app,'js',name.split('?')[0]);
const files=new Map(),source=name=>{
  const p=js(name);if(!files.has(p))files.set(p,fs.readFileSync(p,'utf8'));return files.get(p);
};
const asset=source('city-shuttle-engine-url.js').split('"')[1],wasm=fs.readFileSync(path.join(app,asset));
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),copy=x=>JSON.parse(JSON.stringify(x));
const M=require(js('city-shuttle-longlight-mart.js')),Phone=require(js('city-shuttle-phone.js'));
const {NODES:N,SPAWN,STAFF}=M,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const pos=(u,v)=>({x:M.X+u,z:M.Z+v});
const route={
  bags:[pos(8.05,-3.08),pos(8.05,-6.20),N.bags],
  heat:[pos(8.05,-3.08),pos(8.05,-6.20),pos(5.67,-7.62),N.heat]
};
async function boot(martLedger){
  const list=[],box={WebAssembly,Float32Array,Uint8Array,performance,postMessage:v=>list.push(v),
    fetch:async url=>{
      assert.equal(url,asset);
      return {ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};
    }};
  box.self=box;const v=vm.createContext(box);
  box.importScripts=(...urls)=>urls.forEach(name=>vm.runInContext(source(name),v,{filename:name}));
  box.importScripts('city-shuttle-worker.js');
  async function send(data){
    list.length=0;await box.onmessage({data});
    const err=list.find(r=>r.type==='error');if(err)throw Error(err.message);
    return list;
  }
  const {STRIDE:stride,PLAYER_SPAWNS:starts}=box.CityShuttleScene,spawn=starts.find(p=>p.id===M.ID);
  assert.ok(spawn&&spawn.siteId===SPAWN.siteId);
  const [ready]=await send({type:'init',spawn,stride,control:'walk',wasmUrl:asset,martLedger});
  assert.equal(ready.type,'ready');
  assert.ok(ready.objects>=ready.collisionObjects&&ready.objects<460000&&ready.collisionObjects>0);
  return {send,stride,ready};
}
async function run(){
  let context=await boot(),f=null,frames=0,travel=0,longest=0,actions=0,repeated=0,ledger=null;
  const wallet=Phone.create(),supplies=[];
  const sounds=new Set(),turns=[],sourceHashes=["worker","longlight-mart","longlight-mart-lot"].map(x=>hash(source("city-shuttle-"+x+".js")));
  const view=()=>f.mart;
  async function step(dt=.1,flags=0,turnX=0,clockMinute){
    const prev=f?.player,serial=++frames;
    [f]=await context.send({type:'frame',dt,flags,turnX,turnY:0,view:'original',perspective:'first',aspect:16/9,serial,
      weather:"clear",reducedMotion:true,clockMinute});
    assert.equal(f.type,'frame');assert.equal(f.serial,serial);
    assert.ok(f.geometry.length%context.stride===0&&f.state.every(Number.isFinite));
    assert.ok(!f.vehicle&&!f.player.traversal&&!f.interaction?.dialogue);
    for(const a of f.audio)if(a.id?.startsWith("longlight-"))sounds.add(a.id);
    if(prev){
      const d=Math.hypot(prev.x-f.player.x,prev.z-f.player.z);
      assert.ok(d<1.51);longest=Math.max(longest,d);travel+=d;
    }
    return f;
  }
  async function move(q){
    const distance=()=>Math.hypot(q.x-f.player.x,q.z-f.player.z);
    const yaw=dt=>wrap(Math.atan2(q.x-f.player.x,f.player.z-q.z)-f.player.yaw)/(1.7*dt);
    if(distance()>.08)await step(.024,0,yaw(.024));
    let stuck=0;
    for(let i=0;i<160&&distance()>.075;i++){
      const old=distance(),dt=Math.min(.1,old/6.55);
      await step(dt,old>.58?17:1,yaw(dt));
      stuck=distance()>=old-.0001?stuck+1:0;
      if(stuck>6)break;
    }
    assert.ok(distance()<.08,JSON.stringify({p:f.player,q,serial:f.serial}));
  }
  async function station(id){
    for(const p of route[id]||[N[id]])await move(p);
    assert.equal(view()?.at,id);
  }
  async function back(id){
    for(const p of (route[id]||[]).slice(0,-1).reverse())await move(p);
    await move(N.till);assert.equal(view()?.at,'till');
  }
  async function until(fn,name,cap=150){
    for(let i=0;i<cap&&!fn(view());i++)await step();
    assert.ok(fn(view()),name+' '+JSON.stringify(view()));
  }
  async function press(key){
    const v=view();assert.ok(v?.[key.toLowerCase()],JSON.stringify(v));
    const packet={type:'longlight-mart',key,serial:v.serial,at:v.at,score:999,payment:999,pose:{...N.till}};
    const messages=copy(await context.send(packet));
    for(const reply of messages){
      if(reply.type==='mart-ledger')ledger=copy(reply.ledger);
      else if(reply.type==='mart-purchase'){
        const receipt=wallet.buyMart(reply.request);
        assert.equal(receipt.ok,true);
        const [supply]=await context.send({type:'mart-checkout-result',...receipt});
        assert.equal(supply.type,'mart-supply');assert.deepEqual(copy(supply.supply),reply.request);
        supplies.push(copy(supply.supply));
        assert.equal((await context.send({type:'mart-checkout-result',...receipt})).length,0);
      }else assert.fail(JSON.stringify(reply));
    }
    actions++;
    assert.equal((await context.send(packet)).length,0);repeated++;
    await step(.024);
  }
  async function enter(){
    assert.equal(view(),undefined);
    for(const p of STAFF.slice(1))await move(p);
    assert.equal(view().at,'till');
  }
  await step(.01,0,0,22*60);
  await enter();await press('E');await press('E');
  await station('cold');await press('E');await back('cold');await press('E');
  assert.equal(view().phase,'mismatch');assert.match(view().line,/橙汽水.*无糖豆奶/);
  await until(v=>v.f==='退款','customer physically reached the cashier');
  await press('F');turns.push(['cold','refund',frames]);
  await press('E');await station('bags');await press('E');assert.match(view().line,/041.*14/);await press('F');
  await back('bags');await press('E');await until(v=>v.e==='打单交给客人','signed paper bag');
  await press('E');turns.push(['bags','bag041',frames]);
  await press('E');await station('heat');await press('E');await press('E'); // early heat pull
  assert.equal(view().pulse,'cold');
  await until(v=>v.pulse==='ready','solid green oven light');
  await press('E');await back('heat');await press('E');await until(v=>v.e==='打单交给客人','second hot attempt');
  await press('E');turns.push(['heat','corrected',frames]);
  assert.equal(view().phase,'close');await press('E');assert.equal(view().phase,'result');
  assert.equal(ledger.best,4);assert.equal(ledger.shifts,1);
  assert.deepEqual(ledger.receipts.map(r=>[r.id,r.state]),[['soda','refund'],['bag','proper'],['heat','corrected']]);
  context=await boot(ledger);f=null;
  await step(.01);await enter();
  assert.equal(view().best,4);assert.equal(view().phase,'open');
  await until(v=>v.f==='听回访','the returning shopper actually walked inside');
  assert.equal(view().customer,'通勤阿茜');
  await press('F');assert.match(view().line,/退款/);assert.equal(ledger.receipts[0].seen,true);
  await move(pos(8.05,-3.08));await move(pos(8.05,-6.20));await move(N.guest);
  assert.equal(view().e,'买饮品');await press('E');assert.match(view().f,/无糖豆奶/);
  await press('F');assert.match(view().line,/喝完无糖豆奶/);
  assert.equal(wallet.cash(),664);assert.deepEqual(supplies,[{id:1,sku:"soy"}]);
  await move(pos(.86,-6.13));
  for(const p of STAFF.slice(0,2).reverse())await move(p);
  assert.equal(view(),undefined);
  for(const kind of ["cold-hum","door","paper","bag","heat","ready","miss","scan","return"])
    assert.ok(sounds.has("longlight-"+kind),JSON.stringify([...sounds]));
  return {sourceHashes,objects:context.ready.objects,collisions:context.ready.collisionObjects,
    frames,travel,longest,actions,repeated,turns,sounds:[...sounds],ledger,tender:{cash:wallet.cash(),supplies}};
}
if(require.main===module)run().then(row=>console.log(JSON.stringify(row))).catch(err=>{console.error(err.stack);process.exitCode=1;});
module.exports={boot};
