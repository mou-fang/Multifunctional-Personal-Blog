"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path"),fs=require("node:fs");
const R=require("../js/city-shuttle-rail-world"),S=require("../js/city-shuttle-streets"),G=require("../js/city-shuttle-geometry");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs"),{shopCaption}=require("../js/city-shuttle-zine");
const Fleet=require("../js/city-shuttle-rail-fleet"),{liveMarkers}=require("../js/city-shuttle-atlas");
const camera=[-668,2.05,1548.87];
test("the tourists wait for the true cab on their own track, and photos survive a second visit",()=>{
  const photos=R.createPhotos(0),fleet=Fleet.create(),mem=new Map();
  const storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  const player={...photos.marker(),yaw:Math.PI,crouched:false,speed:0};
  function step(p,rail){
    const sounds=[];
    assert.equal(photos.begin(camera,p,.1),true);
    if(rail)fleet.nearby(camera,t=>photos.observe(t,fleet,30.75,9.75));
    photos.finish(sounds);
    return sounds;
  }
  function draw(still){
    const b=new G.Builder("living");R.draw(b,1,camera,null,still,photos);
    assert.ok(b.objects.every(o=>!o.values[17]));
    return b.finish();
  }
  step(player,true);player.crouched=true;
  const idle=draw(false),still=draw(true);
  for(let i=0;i<6;i++){step(player,false);fleet.dispatch(.1,0,null);}
  assert.equal(photos.drain(),null);
  step(player,true);
  assert.deepEqual(photos.signal,[0,1]);
  assert.equal(photos.drain(),null);
  const live=draw(false);
  const pose=(scene,i)=>scene.objects.find(o=>o.id.endsWith("/tour-"+i+"-mouth")).values;
  assert.deepEqual(pose(live,0),pose(idle,0));assert.notDeepEqual(pose(live,9),pose(idle,9));
  assert.deepEqual(draw(true).packed,still.packed);
  const blocked=[null,{...player,y:25},{...player,yaw:0},{...player,speed:2}];
  for(const p of blocked){step(p,true);assert.equal(photos.drain(),null);}
  R.savePhotos(1,storage);R.savePhotos(2,storage);R.savePhotos(1,storage);
  assert.equal(R.loadPhotos(storage),3);assert.match(R.createPhotos(3).marker().detail,/2 \/ 2/);
  const f={photoCue:"取景",player};
  assert.equal(shopCaption(f,"street",false,true),"取景");
  assert.equal(shopCaption({...f,railStatus:{}},"street",false,true),"");
  assert.equal(shopCaption(f,"street",true,true),"");
});

test("production Worker reaches the open side of the board from the arcade and prints both services",async t=>{
  const root=path.resolve(__dirname,"..");
  const source=url=>fs.readFileSync(path.join(root,"js",url.split("?")[0]),"utf8");
  const bytes=fs.readFileSync(path.join(root,source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1]));
  let reply,ledger;
  const worker={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>{
    if(m.trainAlbum)ledger=m.trainAlbum;
    reply=m;
  },fetch:async()=>({ok:true,arrayBuffer:async()=>bytes})};
  worker.self=worker;const context=vm.createContext(worker);
  worker.importScripts=(...urls)=>urls.forEach(file=>vm.runInContext(source(file),context,{filename:file}));
  worker.importScripts("city-shuttle-worker.js");
  async function send(data){
    reply=null;await worker.onmessage({data});assert.notEqual(reply?.type,"error",reply?.message);return reply;
  }
  const b=new G.Builder(),site=b.site;
  b.site=function(name,...args){return ["loop-kowloon","road-oldtown-centre-local"].includes(name)?site.call(this,name,...args):{};};
  b.paintRuns=[];S.author(b);R.author(b);
  const spawn={id:"photo-board",x:-668,y:.43,z:1555,yaw:0,pitch:0};
  assert.equal((await send({type:"init",control:"walk",wasmUrl:"local",stride:G.STRIDE,scene:b.finish().packed,spawn})).type,"ready");
  const e=worker.engine,p=pedestrian(e,(_,y)=>y>.32&&y<.52);
  worker.life.people=[];
  let serial=0;
  const frame=(flags=0,dt=.1)=>send({type:"frame",serial:++serial,view:"original",dt,railElapsed:dt,flags,
    weather:"clear",turnX:0,turnY:0,aspect:390/748,perspective:"first",reducedMotion:true});
  const route=[[-668,1555],[-668,1553.3],[-662.14,1553.3],[-662.14,1548.49],[-664.6,1548.49]];
  let f=await frame();
  assert.ok(liveMarkers(f).some(m=>m.name.includes("一口到站")));
  for(const pos of route)p.walk(...pos);
  for(const [x,bit] of [[-664.6,1],[-672.4,3]]){
    p.walk(x,1548.49);
    const turn=Math.PI-p.pose[3];
    e.player_tick(.04,0,Math.atan2(Math.sin(turn),Math.cos(turn))/(1.7*.04),0);
    f=await frame();
    assert.match(f.photoCue,/按住蹲伏/);
    for(let k=0;k<16&&ledger!==bit;k++)f=await frame(1024,.6);
    assert.equal(ledger,bit,JSON.stringify([f.photoCue,f.player]));
    assert.ok(f.audio.some(a=>a.id==="wide-shutter"));
    assert.equal((await frame(1024)).trainAlbum,undefined);
    await frame();
  }
  for(const pos of route.reverse())p.walk(...pos);
  t.diagnostic(JSON.stringify({...p.report(),keyframes:serial,ledger}));
});
