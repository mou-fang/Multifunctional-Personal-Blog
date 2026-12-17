'use strict';
/* Full native stage: original registered entry, public footing and actual Worker controls.
 * PTA_APP can point at a different claudeOne integration checkout. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,'..'));
const js=name=>path.join(app,'js',name.split('?')[0]),cache=new Map();
function get(name){const file=js(name);if(!cache.has(file))cache.set(file,fs.readFileSync(file,'utf8'));return cache.get(file);}
const url=get('city-shuttle-engine-url.js').split('"')[1],wasm=fs.readFileSync(path.join(app,url));
const R=require(js('city-shuttle-cart-race.js')),L=require(js('city-shuttle-cart-course.js')),
  Z=require(js('city-shuttle-zoo.js')),W=require(js('city-shuttle-westland.js'));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),copy=x=>JSON.parse(JSON.stringify(x));
async function boot(cartLedger){
  const seq=[],scope={WebAssembly,performance,Float32Array,Uint8Array,postMessage:value=>seq.push(value),
    fetch:async arg=>{assert.equal(arg,url);return {ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};}};
  scope.self=scope;const ctx=vm.createContext(scope);
  scope.importScripts=(...urls)=>urls.forEach(name=>vm.runInContext(get(name),ctx,{filename:name}));
  scope.importScripts('city-shuttle-worker.js');
  function asset(f){return crypto.createHash('sha256').update(get(f)).digest('hex');}
  async function send(data){
    seq.length=0;await scope.onmessage({data});
    const fail=seq.find(m=>m.type==='error');if(fail)throw Error(fail.message);
    return seq.slice();
  }
  const spawn=scope.CityShuttleScene.PLAYER_SPAWNS.find(p=>p.id===L.BRIDGE_ID),stride=scope.CityShuttleScene.STRIDE;
  const [ready]=await send({type:'init',spawn,stride,control:'walk',wasmUrl:url,cartLedger});
  assert.equal(ready.type,'ready');assert.ok(ready.objects<460000&&ready.objects>=ready.collisionObjects);
  return {spawn,stride,ready,send,hashes:['city-shuttle-worker.js','city-shuttle-cart-race.js','city-shuttle-cart-course.js'].map(asset)};
}
async function run(){
  const ctx=await boot();let f=null,frames=0,approach=0,whole=0,race=0,records=null,actions=0,duplicates=0,course=[];
  const sounds=new Set();
  async function step(dt=.10,flags=0,turnX=0,perspective='third',weather='clear'){
    const prev=f?.player,old=f?.vehicle,serial=++frames;
    [f]=await ctx.send({type:'frame',serial,dt,flags,turnX,turnY:0,perspective,view:'original',weather,aspect:16/9,
      clockMinute:15*60,reducedMotion:true});
    assert.equal(f.serial,serial);
    assert.ok(f.state.every(Number.isFinite)&&f.geometry.length%ctx.stride===0&&!f.player.traversal);
    for(const a of f.audio)if(a.id==='qing-cart-wheels')sounds.add(a.kind);
    if(f.cartLedger){assert.ok(!records||f.cartLedger.rev>records.rev);records=copy(f.cartLedger);}
    if(prev&&!old&&!f.vehicle){
      const d=Math.hypot(prev.x-f.player.x,prev.z-f.player.z);
      if(d<1.52)whole+=d;
    }else if(old&&f.vehicle&&old.kind===f.vehicle.kind){
      const d=Math.hypot(old.pose.x-f.vehicle.pose.x,old.pose.z-f.vehicle.pose.z);
      if(d<2.1)race+=d;
    }
  }
  async function walk(q){
    const d=()=>Math.hypot(q.x-f.player.x,q.z-f.player.z);
    const yaw=dt=>wrap(Math.atan2(q.x-f.player.x,f.player.z-q.z)-f.player.yaw)/(1.7*dt);
    if(d()>.11)await step(.023,0,yaw(.023),'first');
    let still=0;
    for(let i=0;i<240&&d()>.108;i++){
      const dt=Math.min(.1,d()/6.93),dist=d();
      await step(dt,dist>.55?17:1,yaw(dt),'first');
      still=d()>=dist-.00002?still+1:0;if(still>12)break;
    }
    assert.ok(d()<.116,JSON.stringify({q,at:f.player,serial:f.serial}));
  }
  async function action(key){
    const v=f.cartRace,packet={type:'qing-cart',key,serial:v.serial,route:'external',time:12};
    assert.ok(v[key.toLowerCase()]);
    await ctx.send(packet);actions++;
    assert.equal((await ctx.send(packet)).length,0);
    duplicates++;
    await step(.020);
  }
  async function drive(line,mode){
    const pick=()=>f.vehicle?.pose;
    let usedSteer=0,max=0,readyFrame=frames;
    assert.equal(f.vehicle?.kind,'trolley-race');
    for(let i=0;i<1600&&f.cartRace?.phase!=='result';i++){
      const p=pick();assert.equal(p.readings.length,4);
      assert.ok(p.readings.every(q=>Math.abs(q.y-W.heightAt(q.x,q.z))<.091));
      const here=R.nearest(p,[line]),lead=Math.min(4.1,Math.max(1.55,p.speed*.33+1.4)),
        target=R.atLength(line,here.progress+lead),a=wrap(Math.atan2(target.x-p.x,p.z-target.z)-p.yaw);
      const bend=Math.abs(wrap(R.atLength(line,here.progress+6.5).yaw-here.yaw));
      let cap=bend>.85?2.25:bend>.50?4:bend>.20?7:12;
      if(line.id==='gravel'&&line.gates.some(x=>Math.abs(here.progress-x)<3.5))cap=Math.min(cap,4.68);
      const steer=Math.abs(a)>.053?(a>0?8:4):0;
      const flags=steer|(p.speed>cap||(p.speed>4.3&&Math.abs(a)>.56)?32:0)|(p.speed<2.3?1:0);
      await step(.075,flags,0,mode);
      if(steer)usedSteer++;
      max=Math.max(max,p.speed);
    }
    const out=f.cartRace;
    assert.equal(out.phase,'result',JSON.stringify(out));
    assert.equal(out.route,line.id,JSON.stringify(out));
    assert.equal(out.gate,out.gateCount);
    assert.ok(out.result.newBest&&out.result.ms>=8400&&out.result.ms<=38000&&usedSteer>20);
    assert.ok(out.result.touches<=6,JSON.stringify(out.result));
    course.push({line:out.route,frames:frames-readyFrame,ms:out.result.ms,meters:out.travel,touches:out.touches,max,stamp:out.result.badge,perspective:mode});
    console.log(line.id,JSON.stringify(course.at(-1)));
  }
  await step(.02,0,0,'first');
  const deck=Z.PATHS.find(p=>p.id==='westland-ridge-trail').points.filter(([x])=>x>ctx.spawn.x&&x<=L.OPEN[0]).slice().reverse();
  for(const [x,z] of deck.map(([x,y,z])=>[x,z]).concat(L.ACCESS))await walk({x,z});
  approach=whole;
  assert.equal(f.cartRace?.phase,'start');
  assert.ok(approach>191);
  await action('E');
  const frozen=copy(f.vehicle.pose);
  await step(0,8,0,'first');
  assert.equal(f.vehicle.pose.x,frozen.x);assert.equal(f.vehicle.pose.z,frozen.z);
  for(const [i,line] of L.COURSE.lines.entries()){
    await drive(line,i===1?'first':'third');
    await action('E'); // player explicitly requests another start, not a fake finish advancement
    assert.ok(Math.hypot(f.vehicle.pose.x-L.MARK.x,f.vehicle.pose.z-L.MARK.z)<.2);
  }
  while(!f.cartRace.f)await step(.075,32);
  await action('F');
  assert.ok(!f.vehicle&&f.cartRace?.phase==='start');
  assert.equal(records.rev,3);assert.equal(Object.keys(records.times).length,3);
  assert.ok(sounds.has('cart-rattle'));
  return {frames,approach,race,actions,duplicates,course,records,objects:ctx.ready.objects,solids:ctx.ready.collisionObjects,hashes:ctx.hashes};
}
if(require.main===module)run().then(x=>console.log(JSON.stringify(x))).catch(e=>{console.error(e.stack);process.exitCode=1;});
module.exports={boot};
