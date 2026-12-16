const assert=require("node:assert/strict");
const vm=require("node:vm"),path=require("node:path"),fs=require("node:fs");
const test=require("node:test");
const root=path.resolve(__dirname,"..");
const Scene=require(root+"/js/city-shuttle-scene");

function worker(){
  const bytes=fs.readFileSync(path.join(root,fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1]));
  const out=[];
  const world={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>out.push(m),
    fetch:async()=>({ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)})};
  world.self=world;const context=vm.createContext(world);
  world.importScripts=(...urls)=>urls.forEach(url=>{
    const name=url.split("?")[0];
    vm.runInContext(fs.readFileSync(path.join(root,"js",name),"utf8"),context,{filename:name});
  });
  world.importScripts("city-shuttle-worker.js");
  async function send(data){
    out.length=0;
    await world.onmessage({data});
    const message=out[0];
    assert.notEqual(message?.type,"error",message?.message);
    return message;
  }
  return {world,send};
}
test("old west platform to both ICEY decks by foot, trainee handoff, all five deep stations and a -94 m landing in one Worker",async t=>{
  // No reset, fixture teleport or manual change of actor position after this entry.
  const {send}=worker(),spawn={x:-2314.75,y:15.12,z:-2217.75,yaw:0,pitch:-.07};
  const scene=Scene.build().packed;
  const init=await send({type:"init",control:"walk",wasmUrl:"local",stride:Scene.STRIDE,spawn,scene});
  assert.equal(init.type,"ready");t.diagnostic("scene "+init.objects+" / collision "+init.collisionObjects);
  let serial=0,f,active=0,maxObjects=0;
  // The worker caps physics steps. railElapsed represents active wall-clock
  // seconds delivered to dispatch; values below are injected, not GPU benchmarks.
  async function frame(t=0,flags=0,view="first"){
    f=await send({type:"frame",serial:++serial,view:"original",dt:Math.min(.1,t),railElapsed:t,
      flags,turnX:0,turnY:0,aspect:390/844,perspective:view,reducedMotion:false});
    active+=t;
    assert.equal(f.type,"frame");assert.ok(f.state.every(Number.isFinite));
    assert.ok(f.geometry.every(Number.isFinite));maxObjects=Math.max(maxObjects,f.geometry.length/26);
    return f;
  }
  function note(label){
    const v=f.vehicle||{},p=f.player;
    const pos=[p.x,p.y,p.z].map(n=>n.toFixed(2)).join(",");
    t.diagnostic([label,serial,active.toFixed(2),pos,v.rideId,v.phase,v.stationId,v.nextStationId,f.railEvent?.id,f.vehicleNearby?.id].filter(Boolean).join(" "));
  }
  async function waitFor(id){
    await frame();const start=active;
    while(f.vehicleNearby?.id!==id&&active-start<=8)await frame(.5);
    note("waiting "+(active-start).toFixed(2)+"s");
    assert.equal(f.vehicleNearby?.id,id);assert.equal(f.vehicleNearby?.kind,"train-ride");assert.ok(active-start<=8.001);
  }
  async function act(type,action,id){
    const msg=await send({type,action,id});
    assert.ok(msg?.changed,JSON.stringify(msg));
  }
  async function board(id){
    await waitFor(id);
    await act("vehicle","board",id);await frame();note("boarding");assert.equal(f.vehicle.phase,"boarding");
    await frame(3.2);note("seated");assert.equal(f.vehicle.phase,"seated");
  }
  async function skip(id){
    await act("rail","skip");await frame();note("skip");
    assert.equal(f.vehicle.stationId,id);assert.ok(f.vehicle.canLeave);
  }
  async function leave(){
    await act("vehicle","leave");await frame();assert.equal(f.vehicle.phase,"leaving");
    await frame(3.3);note("leave");assert.equal(f.vehicle,null);
  }
  async function walk(flags,done){
    let n=0;while(!done(f.player)&&n++<138)await frame(.1,flags);
    note("walk "+flags);assert.ok(done(f.player));
  }
  await board("metro-1");
  await skip("icey-jct");assert.equal(f.vehicle.transferLineId,"L2");
  await leave();assert.ok(Math.abs(f.player.y-34)<.1);
  // Walk to the central stair, descend, step onto the side platform, then
  // return along its edge. Walking straight back would climb the stairs.
  await walk(17,p=>p.z>=-1025.2);
  await walk(20,p=>p.x>=-436);
  assert.ok(Math.abs(f.player.y-25)<.1,"physical lower landing");
  await walk(18,p=>p.z<=-1027.03);
  await walk(24,p=>p.x<=-465.1);
  assert.ok(Math.abs(f.player.y-25)<.1,"lower platform edge");
  await board("metro-2");
  await frame(5);note("cruise");assert.equal(f.vehicle.stationId,null);
  const rideId=f.vehicle.rideId;
  const still=f.vehicle.position;
  await frame();assert.deepEqual(f.vehicle.position,still);
  await act("rail","train");await frame(.36);note("control");assert.equal(f.vehicle.kind,"train");
  await frame(1.5,1,"third");note("accelerate");assert.ok(f.vehicle.speed>70);
  await act("rail","train");await frame();assert.equal(f.vehicle.kind,"train-ride");
  assert.equal(f.vehicle.rideId,rideId);
  for(const id of ["crystal","jungle","lab","ghost404","magma","wild","icey","crystal"]){
    await skip(id);assert.equal(f.vehicle.rideId,rideId);
  }
  await leave();assert.ok(Math.abs(f.player.y+94)<.1);
  t.diagnostic([serial,"frames",active.toFixed(2),"active seconds; peak records",maxObjects].join(" "));
});

test("only the dash and fountain take camera input; stale street actions are refused but the event token still reaches its owner",async()=>{
  // Isolate the message router; the separate quest suite runs real tokens,
  // the 2.1 second return, camera interpolation and arrival validation.
  const {world,send}=worker();let phase="fountain",other=0,story=0;
  world.railEvents={encounter:()=>({phase}),submit:()=>{story++;}};
  world.driving={railAction:()=>{other++;return true;}};
  for(phase of ["fountain","dash"]){
    for(const type of ["vehicle","rail","golf"]){
      const reply=await send({type,action:type==="rail"?"skip":"board"});
      assert.equal(reply?.changed,false);
    }
    assert.equal((await send({type:"arena-collect"})).receipt,null);
    await send({type:"rail-event",token:7,action:0});
  }
  assert.equal(story,2);assert.equal(other,0);
  for(phase of ["walk","cab","inspect","idle"]){
    const reply=await send({type:"rail",action:"skip"});
    assert.equal(reply?.changed,true);
  }
  assert.equal(other,4);
});

if(process.env.CS_RAIL_WALL==="1")test("wall-clock sample: native WASM, serial Worker frame handling, no display or simulated waiting",async t=>{
  const {send}=worker();
  const setup=performance.now();
  const spawn={x:-2314.75,y:15.12,z:-2217.75,yaw:0,pitch:-.07};
  const init=await send({type:"init",control:"walk",wasmUrl:"local",
    stride:Scene.STRIDE,spawn,scene:Scene.build().packed});
  assert.equal(init.type,"ready");
  let serial=0;
  function frame(dt,seconds){
    return send({type:"frame",serial:++serial,view:"original",dt,railElapsed:seconds,
      flags:0,turnX:0,turnY:0,aspect:390/844,perspective:"first",reducedMotion:false});
  }
  let result=await frame(0,0);
  assert.equal(result.type,"frame");
  assert.equal(result.vehicleNearby?.id,undefined);
  // Start at the first delivered platform frame. Each subsequent live sample
  // includes the cost of the previous Worker frame; no sleeps or fixed deltas.
  const start=performance.now();
  let last=start,worst=0;
  while(!result.vehicleNearby&&performance.now()-start<12000){
    const now=performance.now(),elapsed=(now-last)/1000;
    last=now;worst=Math.max(worst,elapsed);
    result=await frame(Math.min(elapsed,.1),elapsed);
    assert.equal(result.type,"frame");
  }
  const visible=performance.now();
  t.diagnostic(JSON.stringify({frames:serial,setupMs:Math.round(start-setup),
    activeSentMs:Math.round(last-start),doorReplyMs:Math.round(visible-start),maxStepMs:Math.round(worst*1000)}));
  assert.equal(result.vehicleNearby?.id,"metro-1");
  const board=await send({type:"vehicle",action:"board",id:"metro-1"});
  assert.equal(board.changed,true);
  assert.ok(visible-start<=8000,"measured worker response exceeded eight seconds");
});
