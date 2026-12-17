'use strict';
// Slow, optional progression probe. Run from claudeOne; no server, browser,
// prebuilt fixtures, user save or private game-state writes. Does not measure FPS.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const vm=require('node:vm'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene');
const root=path.resolve(__dirname,'..');
const source=n=>fs.readFileSync(path.join(root,'js',n.split('?')[0]),'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const asset=source('city-shuttle-engine-url.js').match(/"([^"]+\.wasm)"/)[1];
const bytes=fs.readFileSync(path.join(root,asset));
const output=process.argv.length===4&&process.argv[2]==='--frames'?process.argv[3]:null;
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
 if(output)fs.writeFileSync(output+'-scene.dat',Buffer.from(scene.buffer,scene.byteOffset,scene.byteLength));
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
 if(output){
  const {geometry,scene,...meta}=frame;
  fs.writeFileSync(output+'-'+label+'.dat',Buffer.from(geometry.buffer,geometry.byteOffset,geometry.byteLength));
  fs.writeFileSync(output+'-'+label+'.json',JSON.stringify(meta));
 }
 evidence.views.push({serial:frame.serial,label,objects:frame.geometry.length/Scene.STRIDE,
  geometry:sha(frame.geometry),position:[frame.player.x,frame.player.y,frame.player.z]});
}
(async()=>{
 const spawn=Scene.PLAYER_SPAWNS.find(p=>p.id==='road-cape-start'),car='cape-red-car';
 assert.ok(spawn);
 const g=await boot(spawn);
 let f=await g.frame(),peakSpeed=0;
 async function action(name){
  if(name==='board')assert.equal(f.vehicleNearby?.id,car);
  const [r]=await g.send({type:'vehicle',action:name,id:car});
  assert.equal(r.type,'vehicle');
  assert.ok(r.changed);
  f=await g.frame(.016);
 }
 note(f,'bay');
 await action('board');
 assert.equal(f.vehicle.id,car);
 const start=f.player;
 note(f,'cockpit');
 for(let i=0;i<67;i++){
  f=await g.frame(.1,i<45?1:32);
  assert.equal(f.vehicle.id,car);
  assert.equal(f.vehicle.blocked,false);
  peakSpeed=Math.max(peakSpeed,f.vehicle.speed);
 }
 const stop=f.player,travel=Math.hypot(stop.x-start.x,stop.z-start.z);
 assert.ok(travel>60&&travel<66&&stop.z>-2417&&stop.z< -2411);
 assert.ok(peakSpeed>20);assert.equal(f.vehicle.speed,0);
 await action('leave');
 assert.equal(f.vehicle,null);assert.ok(Math.abs(f.player.y-24.19)<.01);
 note(f,'on-foot');
 await action('board');
 assert.equal(f.vehicle.id,car);
 assert.ok(Math.hypot(stop.x-f.player.x,stop.z-f.player.z)<.01);
 console.log(JSON.stringify({...evidence,travel,peakSpeed,pass:true}));
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
