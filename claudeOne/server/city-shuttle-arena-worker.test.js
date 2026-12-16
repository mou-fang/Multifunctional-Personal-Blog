/* Integration coverage: real city geometry, Rust capsules and actual Worker message handlers. */
const test=require("node:test"),assert=require("node:assert/strict");
const vm=require("node:vm"),path=require("node:path"),fs=require("node:fs");
const Scene=require("../js/city-shuttle-scene");
const sites=require("../js/city-shuttle-arena-sites");
const routes=require("./city-shuttle-arena-routes.json");
const root=path.resolve(__dirname,"..");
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

test("lost property: 100 ground routes, signed pickups, rest and a real round-trip from the city",async()=>{
  const {world,send}=worker();
  const scene=Scene.build().packed;
  const init=await send({type:"init",control:"walk",wasmUrl:"local",stride:Scene.STRIDE,spawn:Scene.PLAYER_SPAWNS[0],scene,allowAscii:false});
  assert.equal(init.type,"ready");
  const frame=(flags=0,dt=0)=>send({type:"frame",view:"original",dt,flags,turnX:0,turnY:0,aspect:16/9,perspective:"third",reducedMotion:true});
  const reset=spawn=>send({type:"reset",spawn});
  const pick=(id,rest=false)=>send({type:"arena-collect",id,rest});
  const begin=await frame();
  assert.equal(begin.parcel,undefined,"no parcels credited by landing on a map entry");
  assert.equal((await pick(sites[0].id)).receipt,null,"a fabricated pickup away from a visible prompt is ignored");
  assert.equal(world.arenaShelf.count(),0);
  const engine=world.engine;
  let checked=0;
  for(const [i,s] of sites.entries()){
    // The original survey used 50 ms. Replay it and then the actual Worker's 1/60 s substeps.
    // Wall sliding alters arrival time near the low passage and the service pier. A few
    // entries therefore carry an explicit second heading and tick count, never a teleport.
    const [id,probeYaw,probeSteps,yaw=probeYaw,steps=probeSteps*3]=routes[i];
    const spawn=Scene.PLAYER_SPAWNS.find(s=>s.id===id);
    assert.ok(spawn,id);
    engine.dynamic_buffer(0);engine.dynamic_commit(0);
    const walk=(dt,n)=>{
      for(let k=0;k<n;k++)engine.player_tick(dt,1,0,0);
      const p=world.feet(),eye=world.playerEye();
      const distance=Math.hypot(p.x-s.x,p.y-s.y,p.z-s.z);
      assert.ok(distance<.6,s.no+" "+s.address+" stopped "+distance+"m away (dt="+dt+")");
      assert.equal(world.arenaShelf.near(p,eye,world.canReach)?.id,s.id,s.address);
    };
    assert.equal(engine.reset_player(spawn.x,spawn.y,spawn.z,probeYaw,spawn.pitch),1,id);
    walk(.05,probeSteps);
    assert.equal(await reset({...spawn,yaw}),undefined,id);
    walk(1/60,steps);
    assert.ok(engine.static_space_clear(s.x,s.y+.78,s.z,.21));
    if(!process.env.PTA_ARENA_FULL_SWEEP&&![0,20,48,80,98,99].includes(i))continue;
    const visible=await frame();
    assert.equal(visible.parcel?.id,s.id,s.no);
    const accepted=(await pick(s.id)).receipt;
    assert.equal(accepted.action,"pick");assert.equal(accepted.save.found.length,++checked);
    assert.equal((await pick(s.id)).receipt,null,"one physical prop, one receipt");
    if(i===0){
      assert.equal(accepted.unlock,"冰冻巨型金枪鱼");
      const rest=await frame();
      assert.equal(rest.parcel.rest,true);assert.equal((await pick(s.id,true)).receipt.action,"rest");
      const before=await frame();
      const invite=await send({type:"duel",action:"talk",id:before.duelNear.id});
      assert.equal(invite.action,"talk");
      assert.equal((await send({type:"duel",action:"start",relic:"tuna",express:true})).action,"start");
      const trial=await frame(513,.08);
      assert.equal(trial.duel.flasks,3);
      assert.equal(trial.duel.player.relic,"tuna");
      assert.equal(trial.duel.player.leap,true);
      assert.equal(trial.duel.ticket.you,0);
      assert.ok(trial.state[1]>280&&trial.geometry.every(Number.isFinite));
      assert.equal((await pick(s.id,true)).receipt,null,"cannot collect during a trial");
      assert.equal((await send({type:"duel",action:"leave"})).action,"leave");
      const back=await frame();
      assert.deepEqual([back.player.x,back.player.y,back.player.z,back.time],[before.player.x,before.player.y,before.player.z,before.time]);
      assert.equal(back.parcel.rested,false,"flask boost expires on entry");
    }
  }
  assert.equal(sites.length,100);
  assert.equal(checked,process.env.PTA_ARENA_FULL_SWEEP?100:6);
  assert.equal(world.arenaShelf.equip("twins",false).exo,checked===100);
});
