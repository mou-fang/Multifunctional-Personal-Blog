'use strict';
/* Optional production Worker + shipped WASM replay. Uses only the registered
 * entrance, public movement flags and receipt-checked E/F packets. No saved
 * gamer profile, private state edits, browser FPS claim, server or network. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,'..'));
const js=name=>path.join(app,'js',name.split('?')[0]);
const cache=new Map(),source=name=>{
  const file=js(name);
  if(!cache.has(file))cache.set(file,fs.readFileSync(file,'utf8'));
  return cache.get(file);
};
const asset=source('city-shuttle-engine-url.js').match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(app,asset));
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const {TABLE,PEGS,SPAWN}=require(js('city-shuttle-toxic-fishing'));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clone=p=>JSON.parse(JSON.stringify(p));
async function boot(fishLedger){
  const messages=[];
  const box={WebAssembly,Float32Array,Uint8Array,performance,postMessage:v=>messages.push(v),fetch:async url=>{
    assert.equal(url,asset);
    return {ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};
  }};
  box.self=box;
  const context=vm.createContext(box);
  box.importScripts=(...urls)=>urls.forEach(filename=>vm.runInContext(source(filename),context,{filename}));
  box.importScripts('city-shuttle-worker.js');
  async function send(data){
    messages.length=0;await box.onmessage({data});
    const error=messages.find(m=>m.type==='error');
    if(error)throw Error(error.message);
    return messages;
  }
  const {PLAYER_SPAWNS:spawns,STRIDE:stride}=box.CityShuttleScene;
  const spawn=spawns.find(p=>p.id===SPAWN.id);
  assert.ok(spawn);
  const [ready]=await send({type:'init',wasmUrl:asset,control:'walk',spawn,stride,fishLedger});
  assert.equal(ready.type,'ready');
  assert.ok(ready.objects>=ready.collisionObjects&&ready.collisionObjects>0&&ready.objects<460000);
  return {send,stride,ready};
}
async function run(){
  let app=await boot(),frame=null,travel=0,maxStep=0,frames=0,actions=0,duplicates=0,save=null;
  const audio=new Set(),notes=[],hashes=['worker','toxic-fishing','toxic-fishing-lot'].map(p=>hash(source('city-shuttle-'+p+'.js')));
  const view=()=>frame.fishing;
  async function step(dt=.1,flags=0,turnX=0,weather='clear'){
    const prior=frame?.player;
    const serial=++frames;
    [frame]=await app.send({type:'frame',dt,serial,flags,turnX,turnY:0,aspect:16/9,view:'original',perspective:'first',weather,reducedMotion:true});
    assert.equal(frame.type,'frame');assert.equal(frame.serial,serial);
    assert.ok(frame.geometry.length%app.stride===0&&frame.state.every(Number.isFinite));
    assert.ok(!frame.vehicle&&!frame.player.traversal);
    if(prior){
      const d=Math.hypot(frame.player.x-prior.x,frame.player.z-prior.z);
      assert.ok(d<1.51,'jump at frame '+serial);maxStep=Math.max(maxStep,d);travel+=d;
    }
    for(const a of frame.audio)if(a.id?.startsWith('toxic-fishing'))audio.add(a.id);
    return frame;
  }
  async function move(target){
    const info=()=>({distance:Math.hypot(target.x-frame.player.x,target.z-frame.player.z),
      yaw:Math.atan2(target.x-frame.player.x,frame.player.z-target.z)});
    const turn=(goal,dt)=>wrap(goal-frame.player.yaw)/(1.7*dt);
    if(info().distance>.09)await step(.025,0,turn(info().yaw,.025));
    let blocked=0;
    for(let i=0;i<275&&info().distance>.075;i++){
      const {distance,yaw}=info(),dt=Math.min(.1,distance/6.55);
      await step(dt,distance>.63?17:1,turn(yaw,dt));
      blocked=info().distance>=distance-.0001?blocked+1:0;
      if(blocked>=6)break;
    }
    assert.ok(info().distance<.08,JSON.stringify({target,player:frame.player}));
  }
  async function faceEast(){await step(.025,0,wrap(Math.PI/2-frame.player.yaw)/(.025*1.7));}
  async function press(key){
    const v=view();assert.ok(v&&v[key.toLowerCase()],JSON.stringify(v));
    const message={type:'toxic-fishing',key,at:v.at,serial:v.serial,p:{...TABLE},score:8998};
    const response=await app.send(message);
    if(response.length){
      assert.equal(response.length,1);assert.equal(response[0].type,'fish-ledger');
      save=clone(response[0].ledger);
    }
    actions++;
    assert.equal((await app.send(message)).length,0);duplicates++;
    await step(.024);
  }
  async function until(fn,tag,bound=98){
    for(let i=0;i<bound&&!fn(view());i++)await step();
    assert.ok(fn(view()),'timed out at '+tag+' '+JSON.stringify({view:view(),player:frame.player}));
  }
  await step(.01);
  assert.equal(view()?.phase,"approach","registered entrance gives direction, not a remote E action");
  assert.equal(view().e,"");
  await move(TABLE);assert.equal(view().at,TABLE.id);await press('F');assert.equal(view().phase,'rules');
  await press('E');assert.equal(view().phase,'ready');
  for(const [i,model] of [[0,'反光旗鲱'],[1,'三眼荧光鲫'],[2,'自动签到手套']]){
    const p=PEGS[i];
    // Stay on the continuous quay apron west of both table and safety rail.
    await move({x:2846.1,z:p.z});await move(p);await faceEast();
    assert.equal(view().at,p.id);
    await press('E');assert.equal(view().pulse,'flight');
    await until(o=>o?.pulse==='tap','float shoulders');
    await until(o=>o?.pulse==='sink','full submersion');
    await press('E');assert.equal(view().phase,'fight');
    const inputs=[];
    while(view().phase==='fight'){
      await until(o=>o?.pulse==='pull'||o?.pulse==='give','take/slacken');
      const key=view().pulse==='pull'?'E':'F';inputs.push(key);await press(key);
    }
    assert.equal(view().phase,'landed');assert.match(view().line,new RegExp(model));
    notes.push([p.id,model,inputs.join(''),frames]);
    if(i===1){await press('F');assert.match(view().line,/左眼.*中眼.*右眼/);}
    await press('E');
  }
  await move({x:TABLE.x,z:PEGS[2].z});await move(TABLE);
  assert.equal(view().phase,'finish');await press('E');
  assert.equal(view().phase,'result');assert.equal(save.best,8);assert.equal(save.rounds,1);
  const state=clone(save);
  app=await boot(state);frame=null;
  await step(.01,0,0,'rain');await move(TABLE);
  assert.equal(view().best,8);assert.equal(view().fish.third,1);assert.equal(view().badge,true);
  await press('E');await move({x:2846.1,z:PEGS[0].z});await move(PEGS[0]);
  await press('E');await press('E');
  assert.ok(view().line.includes('提早了'));
  await move({x:2846.1,z:PEGS[0].z});await move({x:2837.6,z:PEGS[0].z});
  await move(SPAWN);await move({x:2807,z:SPAWN.z});
  assert.equal(view(),undefined);
  assert.deepEqual(save,state,'leaving an incomplete tournament must not change the recorded results');
  assert.ok(['surf','splash','strike','reel','land'].every(s=>audio.has('toxic-fishing-'+s)));
  return {hashes,objects:app.ready.objects,solids:app.ready.collisionObjects,
    frames,actions,duplicates,travel,maxStep,audio:[...audio],notes,save};
}
module.exports={boot};
if(require.main===module)run().then(v=>console.log(JSON.stringify(v))).catch(err=>{console.error(err.stack);process.exitCode=1;});
