const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),{performance}=require("node:perf_hooks");
const root=path.resolve(__dirname,".."),Scene=require("../js/city-shuttle-scene.js"),asset=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^\"]+\.wasm)"/)[1],wasm=fs.readFileSync(path.join(root,asset));
const StreetCareErrand=require("../js/city-shuttle-street-care-errand.js");
const Cycle=require("../js/city-shuttle-cycle.js");
function worker(){const messages=[],sandbox={WebAssembly,Float32Array,Uint8Array,performance,postMessage:value=>messages.push(value),fetch:async()=>({ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)})};sandbox.self=sandbox;const context=vm.createContext(sandbox);sandbox.importScripts=(...urls)=>urls.forEach(url=>vm.runInContext(fs.readFileSync(path.join(root,"js",url.split("?")[0]),"utf8"),context));vm.runInContext(fs.readFileSync(path.join(root,"js/city-shuttle-worker.js"),"utf8"),context);return {messages,send:async data=>{const start=messages.length;await sandbox.onmessage({data});return messages.slice(start);}};}
test("the actual worker builds the city, uploads static and dynamic geometry, emits sound and obeys paused frames",async()=>{
  const w=worker(),ready=await w.send({type:"init",wasmUrl:asset,stride:Scene.STRIDE,spawn:Scene.SPAWNS[0]});assert.equal(ready[0].type,"ready");assert.equal(ready[0].objects,Scene.build().objects.length);const request={type:"frame",dt:.05,flags:0,turnX:0,turnY:0,columns:180,rows:70,aspect:16/9,serial:1};const first=(await w.send(request))[0];assert.equal(first.type,"frame");assert.equal(first.pixels.length,180*70*4);assert.equal(Object.hasOwn(first,"surfacePixels"),false);assert.ok(first.life.people>0&&first.life.vehicles>0);assert.ok(first.audio.length>0);assert.ok(first.elapsed>0&&Number.isFinite(first.elapsed));
  const frozen=(await w.send({...request,dt:0,serial:2}))[0];assert.equal(frozen.time,first.time);assert.deepEqual(frozen.pixels,first.pixels);const changed=(await w.send({...request,serial:3}))[0];assert.ok(changed.time>first.time);assert.notDeepEqual(changed.pixels,first.pixels);
  const airport=Scene.SPAWNS.find(s=>s.id==="airport-terminal");await w.send({type:"reset",spawn:airport});const reset=(await w.send({...request,dt:0,serial:4}))[0];assert.equal(reset.time,changed.time);assert.equal(reset.state[0],airport.x);assert.equal(reset.state[2],airport.z);assert.ok(reset.life.planes>0);assert.ok(reset.audio.some(s=>s.kind==="interior"));
  const river=Scene.SPAWNS.find(s=>s.id==="river-flight");
  await w.send({type:"reset",spawn:river});
  const air=(await w.send({...request,dt:0,serial:5}))[0];
  assert.ok(air.life.clouds>0&&air.life.birds>0&&air.life.helicopters===1);
  assert.ok(air.audio.some(s=>s.kind==="helicopter"));
  assert.equal(air.time,reset.time);
  const moved=(await w.send({...request,dt:.1,serial:6}))[0];
  assert.notDeepEqual(air.pixels,moved.pixels);
  assert.notEqual(air.audio.find(s=>s.kind==="helicopter").x,moved.audio.find(s=>s.kind==="helicopter").x);
  const original=(await w.send({...request,view:"original",dt:0,serial:7}))[0];
  assert.equal(original.view,"original");assert.equal(original.pixels,undefined);
  assert.equal(original.scene.length/Scene.STRIDE,ready[0].objects);
  assert.ok(original.geometry.length>0&&original.geometry.every(Number.isFinite));
  assert.equal(original.time,moved.time);assert.deepEqual(original.state,moved.state);assert.deepEqual(original.audio,moved.audio);
  const next=(await w.send({...request,view:"original",dt:0,serial:8}))[0];
  assert.equal(next.scene,undefined,"static meshes are transferred once per worker");
  assert.deepEqual(next.geometry,original.geometry);
  const back=(await w.send({...request,view:"ascii",dt:0,serial:9}))[0];
  assert.deepEqual(back.pixels,moved.pixels);assert.deepEqual(back.state,moved.state);
  const market=Scene.SPAWNS.find(s=>s.id==="rongqiao-market");
  await w.send({type:"reset",spawn:market});
  const detailed=(await w.send({...request,view:"original",dt:0,serial:10}))[0];
  assert.ok(detailed.people.length>8,"the actual market has nearby posed residents");
  for(const pose of detailed.people){
    assert.equal(pose.joints.length,63);
    assert.ok(pose.joints.every(Number.isFinite));
    assert.ok(Math.hypot(...pose.joints.slice(0,3).map((v,i)=>v-detailed.state[i]))<40);
    assert.ok(pose.first>=0&&pose.end>pose.first&&pose.end<=detailed.geometry.length/Scene.STRIDE);
    assert.ok(pose.accessories.every(index=>index>=pose.first&&index<pose.end));
  }
  const asciiMarket=(await w.send({...request,view:"ascii",dt:0,serial:11}))[0];
  assert.equal(asciiMarket.people,undefined,"character mode only transfers printable glyphs and ink");
  assert.deepEqual(asciiMarket.state,detailed.state);
  assert.equal(asciiMarket.time,detailed.time);
  const {weatherPeople,...originalLife}=detailed.life;
  assert.deepEqual({...asciiMarket.life},originalLife);
  assert.deepEqual({...weatherPeople},{umbrella:0,coat:0,running:0,sheltered:0});
});

test("public on-foot entry keeps the same protagonist across both real render viewpoints",async()=>{
  const w=worker(),spawn=Scene.PLAYER_SPAWNS[0];
  assert.equal((await w.send({type:"init",control:"walk",wasmUrl:asset,stride:Scene.STRIDE,spawn}))[0].type,"ready");
  const request={type:"frame",view:"original",aspect:16/9,dt:0,turnX:0,turnY:0,flags:0};
  const third=(await w.send({...request,perspective:"third"}))[0];
  assert.equal(third.type,"frame");
  assert.equal(third.player.showBody,true);
  const hero=third.people.find(pose=>pose.first<=1);
  assert.ok(hero,"the playable avatar uses the posed skin renderer");
  assert.ok(Math.sin(hero.yaw)*Math.sin(third.player.yaw)-Math.cos(hero.yaw)*Math.cos(third.player.yaw)>.999,
    "the protagonist faces the world direction the user moves toward");
  const first=(await w.send({...request,perspective:"first"}))[0];
  assert.equal(first.player.showBody,undefined);
  assert.equal(first.time,third.time);
  assert.equal(first.state[0],first.player.x);
  assert.ok(Math.abs(first.state[1]-first.player.y-1.64)<.0001);
  assert.equal(first.state[2],first.player.z);
  assert.deepEqual([first.player.x,first.player.y,first.player.z],[third.player.x,third.player.y,third.player.z]);
  assert.notDeepEqual(first.state.slice(0,3),third.state.slice(0,3));
  let moved;
  for(let i=0;i<8;i++)moved=(await w.send({...request,perspective:"first",dt:.1,flags:17}))[0];
  assert.equal(moved.player.mode,"run");
  assert.ok(moved.player.x>first.player.x+4,"the character runs east toward the covered market");
  assert.ok(Math.abs(moved.player.y-first.player.y)<.08);
  assert.ok(moved.audio.some(sound=>sound.id==="controlled-player-steps"));
});

test("the public riverside start transfers walking control to the same visible bicycle and back",async()=>{
  const w=worker(),spawn=Cycle.SPAWNS[0];
  assert.equal((await w.send({type:"init",control:"walk",wasmUrl:asset,stride:Scene.STRIDE,spawn}))[0].type,"ready");
  const request={type:"frame",view:"original",aspect:16/9,dt:0,turnX:0,turnY:0,flags:0,perspective:"third"};
  const frame=async extra=>{
    const [result]=await w.send({...request,...extra});
    assert.equal(result.type,"frame",result.message);
    return result;
  };
  const send=async(action,id)=>(await w.send({type:"vehicle",action,id}))[0];
  const street=await frame();
  assert.equal(street.vehicleNearby.id,spawn.id);
  assert.equal(street.vehicleNearby.kind,"cycle");
  assert.equal((await send("board",street.vehicleNearby.id)).changed,true);
  assert.equal((await frame()).vehicle.phase,"mounting");
  let moving;
  for(let i=0;i<26;i++)moving=await frame({dt:.10,flags:1});
  assert.equal(moving.vehicle.phase,"riding");
  assert.ok(moving.player.x>spawn.x+4&&moving.vehicle.speed>4);
  assert.equal(moving.player.mode,"cycle");
  assert.ok(moving.audio.some(item=>item.id===spawn.id&&item.kind==="cycle"));
  assert.ok(moving.geometry.every(Number.isFinite));
  const view=await frame({perspective:"first"});
  assert.deepEqual(view.player,moving.player);
  assert.notDeepEqual(view.state.slice(0,3),moving.state.slice(0,3));
  assert.equal((await send("leave")).changed,false);
  let still;
  for(let i=0;i<10;i++)still=await frame({dt:.10,flags:32});
  assert.equal(still.vehicle.speed,0);
  assert.equal((await send("leave")).changed,true);
  assert.equal((await frame()).vehicle.phase,"dismounting");
  let streetAgain;
  for(let i=0;i<7;i++)streetAgain=await frame({dt:.1});
  assert.equal(streetAgain.vehicle,null);
  assert.equal(streetAgain.player.mode,"wait");
  assert.ok(Math.hypot(streetAgain.player.x-still.player.x,streetAgain.player.z-still.player.z)<1);
  assert.equal(streetAgain.vehicleNearby.id,spawn.id);
  assert.equal((await send("board",streetAgain.vehicleNearby.id)).changed,true);
  const remount=await frame();
  assert.deepEqual([remount.player.x,remount.player.z],[still.player.x,still.player.z]);
});

test("street duels invite the rendered resident and carry their identity into the arena",async()=>{
  const w=worker(),spawn={x:26.1,y:.37,z:111.87,yaw:Math.PI/2,pitch:0};
  assert.equal((await w.send({type:"init",control:"walk",wasmUrl:asset,stride:Scene.STRIDE,spawn}))[0].type,"ready");
  const request={type:"frame",view:"original",aspect:16/9,dt:0,turnX:0,turnY:0,flags:0,perspective:"third"};
  const frame=async extra=>(await w.send({...request,...extra}))[0];
  const duel=async (action,id)=>w.send({type:"duel",action,id});
  const before=await frame();
  assert.equal(before.interaction.nearby.id,"rain-clockmaker","the existing mission conversation remains available");
  assert.equal(before.duelNear.id,"rain-clockmaker");
  const [talk]=await duel("talk",before.duelNear.id);
  assert.equal(talk.invite.name,"雨巷修钟师傅");
  assert.deepEqual(Array.from(talk.invite.appearance.top),[.39,.32,.27]);
  assert.equal((await duel("start"))[0].action,"start");
  const arena=await frame({dt:.08});
  assert.ok(arena.state[1]>280,"the arena has its own camera");
  assert.equal(arena.duel.rival.id,talk.invite.id);
  assert.equal(arena.duel.rival.name,talk.invite.name);
  assert.deepEqual(arena.duel.rival.appearance,talk.invite.appearance);
  assert.equal(arena.time,before.time);
  assert.equal((await duel("leave"))[0].action,"leave");
  const back=await frame();
  assert.deepEqual([back.player.x,back.player.y,back.player.z],[before.player.x,before.player.y,before.player.z]);
  assert.equal(back.time,before.time);

  const water={x:625.65,y:.38,z:1336.3,pitch:0};
  assert.deepEqual(await w.send({type:"reset",spawn:{...water,yaw:1.36}}),[]);
  assert.deepEqual(await duel("talk","rain-clockmaker"),[],"a reset clears the old contact");
  const keeper=await frame();
  assert.equal(keeper.duelNear.name,"水房的梁姨","facing east selects the resident ahead");
  const [waterInvite]=await duel("talk",keeper.duelNear.id);
  const neighbor=waterInvite.contacts.find(person=>person.id==="shijing-wellback-crooked-spine-6");
  assert.ok(neighbor,"the opposite resident is also on the nearby roster");
  assert.equal((await duel("talk",neighbor.id))[0].invite.name,neighbor.name);
  assert.equal((await duel("start"))[0].action,"start");
  assert.equal((await frame()).duel.rival.id,neighbor.id,"the alternate choice starts the actual bout");
  assert.equal((await duel("leave"))[0].action,"leave");
  assert.deepEqual(await w.send({type:"reset",spawn:{...water,yaw:-1.78}}),[]);
  assert.equal((await frame()).duelNear.id,neighbor.id,"turning west puts the other resident first");

  const icey={x:-566.26,y:.37,z:-1027.2,yaw:2.92,pitch:0};
  assert.deepEqual(await w.send({type:"reset",spawn:icey}),[]);
  const kiosk=await frame();
  assert.equal(kiosk.duelNear.id,"icey-ticket-attendant");
  assert.equal((await duel("talk",kiosk.duelNear.id))[0].invite.name,"罗栖");
});

test("moving the backstreet cardboard clears a solid obstacle and uses both hands until shelving",async()=>{
  const {ID,CARRY_ID,SPAWN,HOST,PICKUP,SHELF}=StreetCareErrand;
  const w=worker(),spawn=Scene.PLAYER_SPAWNS.find(point=>point.id===SPAWN.id);
  assert.deepEqual(spawn,SPAWN);
  assert.equal((await w.send({type:"init",control:"walk",wasmUrl:asset,stride:Scene.STRIDE,spawn}))[0].type,"ready");
  const request={type:"frame",view:"original",dt:0,flags:0,turnX:0,turnY:0,perspective:"first",aspect:16/9};
  async function render(overrides){
    const [frame]=await w.send({...request,...overrides});
    assert.equal(frame.type,"frame",frame.message);
    return frame;
  }
  async function interact(action,fields){
    const [message]=await w.send({type:"interaction",action,...fields});
    assert.equal(message.type,"interaction");
    return message.state;
  }
  async function reset(spawn){
    assert.deepEqual(await w.send({type:"reset",spawn}),[],"the fixture reaches a supported player position");
  }
  function task(state,id=ID){return state.tasks.find(entry=>entry.id===id);}
  function parts(frame,match){
    const records=[];
    for(let i=0;i<frame.geometry.length;i+=Scene.STRIDE){
      const part=frame.geometry.subarray(i,i+Scene.STRIDE);
      if(match(part))records.push(part);
    }
    return records;
  }
  const at=(part,point)=>Math.hypot(part[0]-point.x,part[2]-point.z)<.02;
  const initial=await render();
  assert.equal(initial.interaction.nearby.id,HOST.id);
  assert.equal(task(initial.interaction).step,"offer");
  const groundPieces=parts(initial,part=>at(part,PICKUP)&&part[17]===1&&part[16]===0&&
    Math.abs(part[3]*2-PICKUP.width)<.001&&Math.abs(part[5]*2-PICKUP.depth)<.001);
  assert.equal(groundPieces.length,1,"the ground stack supplies one solid body to WASM");
  const geometryFields=[3,4,5,7,8,9,10,11,16];
  const bundleParts=frame=>parts(frame,part=>geometryFields.every(field=>part[field]===groundPieces[0][field]));
  assert.equal((await interact("open",{targetId:HOST.id})).dialogue.speaker,HOST.name);
  assert.equal(task(await interact("choose",{choice:"accept-banyan-clearance"})).step,"lift");

  let stopped;
  for(let i=0;i<12;i++)stopped=await render({dt:.1,flags:1});
  assert.ok(stopped.player.z<initial.player.z-.3,"the player reaches the stack from the public spawn");
  assert.ok(stopped.player.z>PICKUP.z+PICKUP.depth/2+.20,"WASM stops the player before the stack");
  assert.ok(stopped.player.speed<.03,"holding forward does not cross the solid footprint");
  assert.equal(stopped.interaction.nearby.id,PICKUP.id);
  assert.equal((await interact("open",{targetId:PICKUP.id})).dialogue.targetId,PICKUP.id);
  assert.equal(task(await interact("choose",{choice:"lift-banyan-bundle"})).step,"carry");
  const carried=await render();
  assert.equal(carried.player.carry,CARRY_ID);
  assert.equal(carried.duelNear,null);
  const carriedPieces=bundleParts(carried);
  assert.equal(carriedPieces.length,1,"lifting removes the ground stack and draws one carried body");
  assert.equal(carriedPieces[0][17],0);
  assert.ok(carriedPieces[0][1]>carried.player.y+.6);
  assert.ok(carriedPieces[0][2]<carried.player.z-.30);

  let crossed;
  for(let i=0;i<17;i++)crossed=await render({dt:.1,flags:1|16|2048});
  assert.ok(crossed.player.z<PICKUP.z-.25,"the same route through the old footprint is open");
  assert.ok(crossed.player.speed>.82&&crossed.player.speed<.89,"sprint input still moves at the carrying pace");
  assert.equal(crossed.player.mode,"walk");
  assert.equal(crossed.player.traversal,undefined);

  await reset(Scene.PLAYER_SPAWNS.find(point=>point.id==="road-taxi-start"));
  const curb=await render();
  assert.equal(curb.player.carry,CARRY_ID);
  assert.equal(curb.vehicleNearby,null);
  const [board]=await w.send({type:"vehicle",action:"board",id:"rain-taxi"});
  assert.equal(board.changed,false);
  await reset({x:25.3,y:.35,z:112,yaw:Math.PI/2,pitch:0});
  assert.equal((await interact("open",{targetId:"rain-clockmaker"})).dialogue.targetId,"rain-clockmaker");
  assert.equal(task(await interact("choose",{choice:"accept-parcel"}),"rain-parcel").step,"collect");
  await reset({x:25.3,y:.35,z:114.6,yaw:Math.PI/2,pitch:0});
  const parcel=await interact("open",{targetId:"rain-clock-crate"});
  assert.equal(parcel.dialogue.choices.find(choice=>choice.id==="take-parcel").disabled,true);
  assert.equal(task(await interact("choose",{choice:"take-parcel"}),"rain-parcel").step,"collect");

  await reset({x:-940.26,y:SPAWN.y,z:SHELF.z,yaw:-Math.PI/2,pitch:0});
  assert.equal((await render()).interaction.nearby.id,SHELF.id);
  assert.equal((await interact("open",{targetId:SHELF.id})).dialogue.targetId,SHELF.id);
  assert.equal(task(await interact("choose",{choice:"store-banyan-bundle"})).step,"report");
  let stored;
  for(let i=0;i<9;i++)stored=await render({dt:.1});
  assert.equal(stored.player.carry,undefined);
  const storedPieces=bundleParts(stored);
  assert.equal(storedPieces.length,1,"the stored model replaces the held model");
  assert.ok(at(storedPieces[0],SHELF));
  assert.equal(storedPieces[0][17],0);

  await reset(spawn);
  assert.equal((await interact("open",{targetId:HOST.id})).dialogue.speaker,HOST.name);
  const report=task(await interact("choose",{choice:"report-banyan-clearance"}));
  assert.equal(report.step,"done");
  assert.equal(report.status,"complete");
});

test("worker transfers control between the protagonist, delivery taxi, railway and a live street taxi",async()=>{
  const w=worker();
  const start=Scene.PLAYER_SPAWNS.find(p=>p.id==="road-taxi-start");
  const station=Scene.PLAYER_SPAWNS.find(p=>p.id==="metro-drive");
  assert.equal((await w.send({type:"init",control:"walk",wasmUrl:asset,stride:Scene.STRIDE,spawn:start}))[0].type,"ready");
  const request={type:"frame",view:"original",aspect:16/9,dt:0,turnX:0,turnY:0,flags:0,perspective:"third"};
  async function frame(extra){
    const result=(await w.send({...request,...extra}))[0];
    assert.equal(result.type,"frame",result.message);
    return result;
  }
  async function interactAt(x,z,targetId,choice){
    await w.send({type:"reset",spawn:{x,y:.35,z,yaw:Math.PI/2,pitch:0}});
    const opened=(await w.send({type:"interaction",action:"open",targetId}))[0];
    assert.equal(opened.state.dialogue.targetId,targetId);
    const chosen=(await w.send({type:"interaction",action:"choose",choice}))[0];
    return chosen.state.task.step;
  }
  assert.equal(await interactAt(25.3,112,"rain-clockmaker","accept-parcel"),"collect");
  assert.equal(await interactAt(25.3,114.6,"rain-clock-crate","take-parcel"),"load");
  assert.equal((await frame()).player.parcel,true);
  assert.equal(await interactAt(7,116,"rain-clock-trunk","load-parcel"),"drive");
  await w.send({type:"reset",spawn:start});
  const near=await frame();
  assert.equal(near.vehicleNearby.id,"rain-taxi");
  assert.equal((await w.send({type:"vehicle",action:"board",id:"rain-bus"}))[0].changed,false);
  assert.equal((await w.send({type:"vehicle",action:"board",id:near.vehicleNearby.id}))[0].changed,true);
  const seat=await frame({perspective:"first"});
  assert.equal(seat.vehicle.kind,"car");
  assert.equal(seat.interaction.task.step,"drive","the active delivery can read the real vehicle pose");
  assert.equal(seat.player.mode,"drive");
  assert.ok(Math.hypot(seat.state[0]-seat.player.x,seat.state[2]-seat.player.z)<1.1);
  const chase=await frame();
  assert.ok(Math.hypot(chase.state[0]-seat.state[0],chase.state[2]-seat.state[2])>4);
  let moved;
  for(let i=0;i<13;i++)moved=await frame({dt:.1,flags:1});
  assert.ok(moved.player.z<seat.player.z-3);
  assert.ok(moved.audio.some(source=>source.id==="rain-taxi"&&source.speed>1));
  const frozen=await frame({flags:1});
  assert.equal(frozen.time,moved.time);
  assert.deepEqual(frozen.player,moved.player);
  assert.equal((await w.send({type:"vehicle",action:"leave"}))[0].changed,false);
  for(let i=0;i<8;i++)moved=await frame({dt:.1,flags:32});
  assert.ok(Math.abs(moved.vehicle.speed)<.05);
  assert.equal((await w.send({type:"vehicle",action:"leave"}))[0].changed,true);
  const foot=await frame();
  assert.equal(foot.vehicle,null);
  assert.ok(Math.hypot(foot.player.x-moved.player.x,foot.player.z-moved.player.z)<4);
  assert.equal(foot.vehicleNearby.id,"rain-taxi","the same vehicle remains near the actual exit");

  await w.send({type:"reset",spawn:station});
  const platform=await frame();
  assert.equal(platform.vehicleNearby.id,"metro-0");
  assert.equal((await w.send({type:"vehicle",action:"board",id:"metro-0"}))[0].changed,true);
  const driver=await frame({perspective:"first"});
  assert.equal(driver.vehicle.kind,"train");
  assert.equal(driver.vehicle.station,"west");
  assert.equal(driver.vehicle.doors,true);
  assert.ok(Math.abs(driver.state[0]-driver.player.x)>36,"camera is inside the leading train cab");
  assert.equal((await w.send({type:"vehicle",action:"leave"}))[0].changed,true);
  assert.equal((await frame()).vehicle,null);

  const shift=Scene.PLAYER_SPAWNS.find(p=>p.id==="city-shift-taxi-start");
  await w.send({type:"reset",spawn:shift});
  const curb=await frame();
  assert.equal(curb.vehicleNearby.id,"rain-avenue--1-5");
  assert.equal((await w.send({type:"vehicle",action:"board",id:curb.vehicleNearby.id}))[0].changed,true);
  const shifted=await frame();
  assert.equal(shifted.vehicle.id,curb.vehicleNearby.id);
  assert.equal(shifted.life.vehicles,curb.life.vehicles);
  assert.equal(shifted.audio.filter(sound=>sound.id===shifted.vehicle.id).length,1);
  assert.equal((await w.send({type:"vehicle",action:"leave"}))[0].changed,true);
  assert.equal((await frame()).vehicleNearby.id,shifted.vehicle.id);
});
