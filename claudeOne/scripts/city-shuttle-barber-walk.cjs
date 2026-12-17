'use strict';
/* Original Worker + shipped WASM. No pose rewriting or development-only teleports. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,'..'));
const js=name=>path.join(app,'js',name.split('?')[0]);
const sources=new Map();
function source(name){const p=js(name);if(!sources.has(p))sources.set(p,fs.readFileSync(p,'utf8'));return sources.get(p);}
const url=source('city-shuttle-engine-url.js').split('"')[1],wasm=fs.readFileSync(path.join(app,url));
const B=require(js('city-shuttle-barber.js')),N=B.NODES;
const clone=x=>JSON.parse(JSON.stringify(x)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const point=(x,z)=>({x,z});
const hub=point(641.25,1698.60);
const p={docket:[hub,point(640.7,1697.91),N.docket],photo:[hub,point(640.7,1698.68),N.photo],
 chair:[hub,point(642.50,1698.49),N.chair],rack:[hub,point(642.75,1698.60),N.rack]};
async function boot(ledger){
  const stream=[],scope={WebAssembly,performance,Uint8Array,Float32Array,postMessage:(m)=>stream.push(m),
    fetch:async asset=>{
      assert.equal(asset,url);
      return {ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};
    }};
  scope.self=scope;const ctx=vm.createContext(scope);
  scope.importScripts=(...files)=>files.forEach(name=>vm.runInContext(source(name),ctx,{filename:name}));
  scope.importScripts('city-shuttle-worker.js');
  async function send(data){
    stream.length=0;await scope.onmessage({data});
    const fail=stream.find(m=>m.type==='error');if(fail)throw Error(fail.message);
    return stream.slice();
  }
  const {PLAYER_SPAWNS,STRIDE:stride}=scope.CityShuttleScene;
  const spawn=PLAYER_SPAWNS.find(p=>p.id==='shiqu-stone-steps');
  const [ready]=await send({type:'init',spawn,stride,control:'walk',wasmUrl:url,barberLedger:ledger});
  assert.equal(ready.type,'ready');assert.ok(ready.objects>=ready.collisionObjects&&ready.collisionObjects>0);
  return {send,stride,spawn,ready};
}
async function run(){
  let ctx=await boot(),f=null,ledger=null,site='',frames=0,travel=0,duplicates=0,actions=0,checkpoints=[];
  const view=()=>f.barber;
  async function step(dt=.1,flags=0,turnX=0,perspective='third'){
    const old=f?.player,serial=++frames;
    [f]=await ctx.send({type:'frame',serial,dt,flags,turnX,turnY:0,view:'original',
      perspective,weather:'rain',aspect:.463,clockMinute:19*60,reducedMotion:true});
    assert.equal(f.type,'frame');assert.equal(f.serial,serial);
    assert.ok(f.state.every(Number.isFinite)&&f.geometry.length%ctx.stride===0);
    assert.ok(!f.vehicle&&!f.player.traversal&&!f.interaction?.dialogue);
    if(old){const move=Math.hypot(f.player.x-old.x,f.player.z-old.z);assert.ok(move<1.5);travel+=move;}
    return f;
  }
  async function move(point){
    const distance=()=>Math.hypot(point.x-f.player.x,point.z-f.player.z);
    const yaw=dt=>wrap(Math.atan2(point.x-f.player.x,f.player.z-point.z)-f.player.yaw)/(1.7*dt);
    if(distance()>.075)await step(.023,0,yaw(.023));
    let stalled=0;
    for(let i=0;i<120&&distance()>.070;i++){
      const old=distance(),dt=Math.min(.1,old/6.8);
      await step(dt,old>.63?17:1,yaw(dt));
      stalled=distance()>=old-.0001?stalled+1:0;
      if(stalled>7)break;
    }
    assert.ok(distance()<.078,JSON.stringify({point,current:f.player,site}));
  }
  async function visit(id){
    if(!site)await move(hub);
    else if(site!==id)for(const k of p[site].slice(0,-1).reverse())await move(k);
    if(site!==id)for(const k of p[id].slice(1))await move(k);
    site=id;assert.equal(view()?.at,id);
  }
  async function until(assertion){
    for(let i=0;i<136&&!assertion(view());i++)await step();
    assert.ok(assertion(view()),JSON.stringify(view()));
  }
  async function action(key){
    const v=view();
    const packet={type:'shiqu-barber',at:v.at,serial:v.serial,key};
    assert.ok(v[key==='photo'?'photo':key.toLowerCase()],JSON.stringify(v));
    for(const reply of await ctx.send(packet)){
      assert.equal(reply.type,'barber-ledger');
      assert.ok(!ledger||reply.ledger.rev>ledger.rev);
      ledger=clone(reply.ledger);
    }
    actions++;
    assert.equal((await ctx.send(packet)).length,0);
    duplicates++;
    await step(.024,0,0,key==='photo'?'first':'third');
    if(key!=='photo')assert.notEqual(view()?.serial,v.serial);
  }
  function headTriangles(){
    let n=0;
    const {x,y,z}=f.player,data=f.geometry;
    for(let i=0;i<data.length;i+=ctx.stride){
      if(data[i+16]===3&&[28,29].includes(data[i+12])&&Math.hypot(data[i]-x,data[i+2]-z)<.275&&data[i+1]>y+1.45&&data[i+1]<y+1.93)n++;
    }
    return n;
  }
  await step(.1);
  await visit('rack');await action('E');assert.match(view().choice,/PS1/);
  await visit('chair');await action('E');assert.equal(view().phase,'preview');
  assert.equal(ledger,null);
  await action('photo');
  assert.equal(f.barberPhoto?.look,'ps-one');
  const portraitTriangleCount=headTriangles();
  assert.ok(portraitTriangleCount>=58,JSON.stringify({portraitTriangleCount,at:f.player,cam:f.state}));
  assert.ok(f.player.z-f.state[2]>1.24&&Math.abs(f.player.x-f.state[0])<.28);
  await step(.024,0,0,'first');assert.equal(f.barberPhoto,undefined);
  await action('F');assert.equal(view().style,'natural');assert.equal(ledger,null);
  await action('E');await action('E');assert.equal(ledger.look,'ps-one');
  await visit('photo');await action('E');await action('F');
  assert.match(view().line,/细线/);checkpoints.push(['旧照',frames]);
  await visit('docket');await action('E');assert.match(view().line,/花圃/);
  checkpoints.push(['背签',frames]);
  await visit('rack');await action('F');await action('F');
  assert.match(view().choice,/金马赛克/);
  await visit('photo');await until(v=>v.e);await action('E');await until(v=>v.e);await action('E');
  assert.equal(ledger.kind,'wrong');assert.equal(ledger.look,'ps-one');
  await until(v=>v.phase==='followup'&&v.e);await action('E');
  assert.equal(ledger.seen,true);checkpoints.push(['错样回访',frames]);
  await until(v=>v.phase==='offer');await action('E');assert.match(view().line,/绿芽/);
  await visit('rack');await action('F');assert.match(view().choice,/青草/);
  await visit('photo');await until(v=>v.e);await action('E');await until(v=>v.e);await action('E');
  assert.equal(ledger.kind,'fixed');assert.equal(ledger.look,'ps-one');
  checkpoints.push(['纠正旧照',frames]);
  ctx=await boot(ledger);site='';f=null;
  await step(.024);assert.equal(view(),undefined);
  assert.ok(headTriangles()>=58,'saved native mesh must be visible outside the shop after rejoin');
  await visit('chair');assert.equal(view().style,'ps-one');
  await action('F');assert.equal(ledger.look,'natural');assert.equal(ledger.kind,'fixed');
  assert.equal(view().style,'natural');
  return {frames,travel,actions,duplicates,checkpoints,ledger,portraitTriangleCount,
    objectCount:ctx.ready.objects,collisionCount:ctx.ready.collisionObjects,
    hash:crypto.createHash('sha256').update(source('city-shuttle-worker.js')).digest('hex')};
}
if(require.main===module)run().then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e.stack);process.exitCode=1});
module.exports={boot};
