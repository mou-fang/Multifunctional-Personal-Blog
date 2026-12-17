'use strict';
// Slow, optional progression probe. Run from claudeOne; no server, browser,
// prebuilt fixtures, user save or private game-state writes. Does not measure FPS.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const vm=require('node:vm'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene'),R=require('../js/city-shuttle-bridge-radio');
const root=path.resolve(__dirname,'..');
const source=n=>fs.readFileSync(path.join(root,'js',n.split('?')[0]),'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const asset=source('city-shuttle-engine-url.js').match(/"([^"]+\.wasm)"/)[1];
const bytes=fs.readFileSync(path.join(root,asset));
const evidence={worker:sha(source('city-shuttle-worker.js')),wasm:sha(bytes),frames:0,views:[]};
async function boot(spawn){
 const messages=[];
 const box={WebAssembly,Float32Array,Uint8Array,performance,postMessage:v=>messages.push(v),
  fetch:async url=>{
   assert.equal(url,asset);
   return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
  }};
 box.self=box;
 const context=vm.createContext(box);
 box.importScripts=(...urls)=>urls.forEach(filename=>vm.runInContext(source(filename),context,{filename}));
 box.importScripts('city-shuttle-worker.js');
 async function send(data){
  messages.length=0;
  await box.onmessage({data});
  const fail=messages.find(m=>m.type==='error');
  if(fail)throw Error(fail.message);
  return messages;
 }
 // Legacy recordings store one static array, not the runtime paint sidecar.
 const scene=Scene.buildPacked({render:true});
 evidence.worldKey=sha(scene);
 const [ready]=await send({type:'init',control:'walk',spawn,stride:Scene.STRIDE,scene,wasmUrl:asset});
 assert.equal(ready.type,'ready');
 assert.equal(ready.objects,scene.length/Scene.STRIDE);
 evidence.total=ready.objects;evidence.solids=ready.collisionObjects;
 async function frame(dt=0,flags=0,{turnX=0}={}){
  const serial=++evidence.frames;
  const [f]=await send({type:'frame',serial,dt,flags,turnX,turnY:0,view:'original',
   aspect:16/9,perspective:'first',reducedMotion:true});
  assert.equal(f.type,'frame');
  assert.equal(f.serial,serial);
  assert(f.state.every(Number.isFinite));
  assert(f.geometry?.length>0&&f.geometry.length%Scene.STRIDE===0);
  if(serial===1)assert.equal(sha(f.scene),evidence.worldKey);
  else assert.equal(f.scene,undefined);
  return f;
 }
 return {send,frame};
}
function note(frame,label){
 evidence.views.push({serial:frame.serial,label,objects:frame.geometry.length/Scene.STRIDE,
  geometry:sha(frame.geometry),audio:frame.audio.filter(v=>v.id?.startsWith('ring-')).map(v=>v.id)});
}
(async()=>{
 const g=await boot({x:1699,y:.41,z:-2149,yaw:0,pitch:0});
 let f=await g.frame(),travel=0,worst=0,tasks=[];
 function mark(label){
  const row={label,serial:f.serial,time:f.time,at:[f.player.x,f.player.y,f.player.z,f.player.yaw],near:f.interaction?.nearby?.id,step:f.interaction?.tasks.find(t=>t.id===R.ID)?.step};
  tasks.push(row);console.log(JSON.stringify(row));
 }
 async function step(flags=0,dt=.1,turnX=0){
   const p=f.player;
   f=await g.frame(dt,flags,{turnX});
   const change=Math.hypot(f.player.x-p.x,f.player.z-p.z);
   travel+=change;worst=Math.max(worst,change);
   assert.ok(change<1.51,'jump '+change+' at '+f.serial);
   assert(!f.vehicle&&!f.player.traversal);
 }
 const turn=async a=>{const d=a-f.player.yaw;await step(0,.021,Math.atan2(Math.sin(d),Math.cos(d))/(.021*1.7));};
 async function go(x,z,name=''){
   const dist=()=>Math.hypot(f.player.x-x,f.player.z-z),yaw=()=>Math.atan2(x-f.player.x,f.player.z-z);
   if(dist()>.08)await turn(yaw());
   for(let i=0;i<430&&dist()>.073;i++){
     const a=yaw()-f.player.yaw,dt=Math.min(.1,dist()/6.6);
     await step(dist()>.58?17:1,dt,Math.atan2(Math.sin(a),Math.cos(a))/(dt*1.7));
   }
   mark(name||x+','+z);assert.ok(dist()<=.076,'failed to approach '+x+','+z);
 }
 async function interact(action,choice){
   const [q]=await g.send({type:'interaction',action,...(action==='open'?{targetId:choice}:{choice})});
   assert.equal(q?.type,'interaction');
   console.log(JSON.stringify({choice,dialogue:q.state.dialogue?.text,step:q.state.tasks.find(t=>t.id===R.ID)?.step}));
   return q.state.dialogue;
 }
 const open=async id=>{assert.equal(f.interaction?.nearby?.id,id);assert.equal((await interact('open',id)).targetId,id)};
 const choose=async v=>interact('choose',v);
 mark('real sidewalk');
 for(let i=1;i<=7;i++){
  await go(...R.WALK[i]);
  if([2,4,5,6].includes(i)){
   const id={2:'arrow',4:'hole',5:'repair',6:'bench'}[i];
   await open('ring-trail-'+id);await choose('close');
  }
 }
 await open('ring-radio-start');await choose('ring-print');await choose('close');
 await go(...R.WALK[8]);await turn(0);await open('ring-radio-chart');
 assert((await choose('ring-east')).text.includes('卡纸'));
 await choose('ring-look-again');await choose('ring-west');await choose('close');
 await go(1531,-2395.4,'mural overlook');await turn(0);note(f,'walk-radio-mural');
 await go(1531,-2400);await go(...R.WALK[9]);await turn(0);await open('ring-radio-speaker');
 await choose('ring-tide');await choose('close');await step(0,.03);
 assert(f.audio.some(o=>o.kind==='water'&&o.id==='ring-playback-1'));note(f,'walk-radio-a');
 await open('ring-radio-speaker');await choose('ring-flip');await choose('ring-dawn');await choose('close');await step(0,.03);
 assert(f.audio.some(o=>o.kind==='birds'&&o.id==='ring-playback-2'));note(f,'walk-radio-b');
 await go(1511,-2398.65,'seat');await go(1511,-2400,'seat departure');
 for(let i=8;i>=0;i--)await go(...R.WALK[i]);
 assert.ok(travel>700&&travel<720);
 assert.ok(Math.hypot(f.player.x-1699,f.player.z+2149)<.08);
 assert(f.interaction.tasks.find(t=>t.id===R.ID)?.status==='complete');
 console.log(JSON.stringify({...evidence,travel,worst,tasks,pass:true}));
})().catch(e=>{console.error(e.stack);process.exitCode=1});
