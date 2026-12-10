const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Geometry=require('../js/city-shuttle-geometry');
const Transit=require('../js/city-shuttle-transit');
const RailDrive=require('../js/city-shuttle-rail-drive');
const Scene=require('../js/city-shuttle-scene');
const TrainRide=require('../js/city-shuttle-train-ride');
const VehicleControl=require('../js/city-shuttle-vehicle-control');

const {RAIL}=Transit;
const platform={x:-1463.75,y:RAIL.platformY,z:-2222.12};
const step=.05;

function atTime(time=0){
  const world={time};
  const rail=RailDrive.create(world);
  const advance=(seconds,flags,visit)=>{
    for(let i=0;i<Math.round(seconds/step);i++){
      world.time+=step;
      rail.update(step,flags);
      visit?.(rail.vehicle());
    }
  };
  return {world,rail,advance};
}

test('the standing player takes the existing train only near its open platform door',()=>{
  const {rail,world,advance}=atTime();
  const stock=Transit.railPose(0,0);
  assert.equal(stock.station,'west');
  assert.equal(stock.open,1);
  const prompt=rail.candidate(platform);
  assert.equal(prompt.id,'metro-0');
  assert.equal(prompt.label,'驾驶地铁 · 西湾站');
  assert.ok(prompt.distance<.06);
  assert.equal(rail.candidate({...platform,y:2}),null);
  assert.equal(rail.candidate({...platform,z:stock.z}),null);
  assert.equal(rail.candidate({...platform,x:platform.x-2.3}),null);
  assert.equal(rail.board('metro-1',platform),null);
  assert.equal(rail.candidate(platform,{ground:()=>13.7}),null);
  const board=rail.board('metro-0',platform);
  assert.equal(board.station,'west');
  assert.equal(board.doors,true);
  assert.equal(board.pose.x,stock.x);
  assert.equal(board.camera.eye[2],RAIL.end-1.76);
  assert.equal(rail.candidate(platform),null);
  advance(.85,1);
  assert.equal(rail.vehicle().pose.x,stock.x,'holding W while boarding must not start the train');
  advance(1.25,64);
  assert.equal(rail.vehicle().doorOpen,0,'holding Q toggles a station door once');
  advance(step,0);
  advance(1.25,64);
  assert.equal(rail.vehicle().doorOpen,1);
  advance(step,0);
  advance(.5,1);
  assert.equal(rail.vehicle().speed,0,'traction must wait for the doors to finish closing');
  advance(2,1);
  assert.ok(rail.vehicle().speed>.2&&rail.vehicle().doorOpen===0);
  assert.deepEqual(rail.pose(1,world.time),Transit.railPose(world.time,1));
  const builder=new Geometry.Builder('train');
  const owned=rail.pose(0,world.time);
  const live=Transit.draw(builder,world.time,[owned.x,16.5,owned.z+3],{rail,firstPerson:true});
  assert.equal(live.metrics.trains,2);
  assert.equal(builder.sites.filter(site=>site.id==='train/train-metro-0').length,1);
  assert.ok(!builder.objects.some(o=>o.id.includes('metro-0-driver-')));
  assert.ok(builder.objects.some(o=>o.id.includes('cab-controls-1-speed-')));
  const exterior=new Geometry.Builder('train');
  Transit.draw(exterior,world.time,[owned.x,20,owned.z+5],{rail,firstPerson:false});
  assert.ok(exterior.objects.some(o=>o.id.includes('metro-0-driver-')));
  assert.equal(live.audio.find(sound=>sound.id==='metro-0').speed,owned.speed);
});

test('a manual braking and station run obeys the speed limit, door interlocks and continuous timetable handoff',()=>{
  const {rail,world,advance}=atTime();
  rail.board('metro-0',platform);
  advance(step,0);
  advance(10,1);
  const speed=rail.vehicle().speed;
  advance(1,2);
  assert.ok(rail.vehicle().speed<speed);
  advance(8,32);
  assert.equal(rail.vehicle().speed,0);
  assert.equal(rail.vehicle().station,null);
  advance(2,64);
  assert.equal(rail.vehicle().doorOpen,0);
  assert.equal(rail.leave(),null);
  advance(104,1,train=>assert.ok(train.speed<=RAIL.maxSpeed+.001));
  const arrival=rail.vehicle();
  const stop=Transit.STATIONS.find(station=>station.id==='central');
  assert.equal(arrival.station,stop.id);
  assert.equal(arrival.pose.x,stop.x);
  assert.equal(arrival.speed,0);
  assert.equal(arrival.canLeave,true);
  // A blocked engine placement keeps the lease and does not switch to the timetable.
  assert.equal(rail.leave({placePlayer:()=>false}),null);
  assert.equal(rail.vehicle().station,stop.id);
  assert.equal(rail.pose(0,world.time).manual,true);
  let placement;
  const before=rail.pose(0,world.time);
  const spawn=rail.leave({placePlayer:value=>(placement=value,true)});
  assert.deepEqual(spawn,placement);
  assert.equal(rail.vehicle(),null);
  const after=rail.pose(0,world.time);
  for(const key of ['x','y','z','direction','speed','open','station'])assert.equal(before[key],after[key]);
  assert.ok(rail.pose(0,world.time+21).x>stop.x);
});

test('the cab can swap only at a terminal, and resetting mid-run returns the same train to service',()=>{
  const station=Transit.STATIONS[0];
  const time=Transit.railResumeTime(0,station.id,-1);
  const {rail,world,advance}=atTime(time);
  const p={...platform,x:station.x+26.25};
  const westbound=rail.board('metro-0',p);
  assert.equal(westbound.direction,-1);
  const cameraZ=train=>train.pose.z-Math.sin(train.pose.yaw)*train.camera.eye[0]+Math.cos(train.pose.yaw)*train.camera.eye[2];
  assert.ok(Math.abs(cameraZ(westbound)-(westbound.pose.z-.5))<.00001,"the reverse-facing view remains beside its own controls");
  advance(1.5,1);
  assert.equal(rail.vehicle().pose.x,station.x);
  advance(.2,256);
  assert.equal(rail.vehicle().direction,1);
  assert.ok(Math.abs(cameraZ(rail.vehicle())-(rail.vehicle().pose.z+.5))<.00001);
  assert.equal(rail.vehicle().pose.yaw,Math.PI/2);
  assert.equal(rail.pose(0,world.time).yaw,Math.PI/2,'the car mesh does not spin on its wheels');
  advance(10,1);
  const moving=rail.pose(0,world.time);
  assert.ok(moving.speed>0);
  assert.equal(rail.reset(),true);
  assert.equal(rail.vehicle(),null);
  assert.equal(rail.pose(0,world.time).x,moving.x);
  assert.ok(rail.pose(0,world.time+.1).x>moving.x);
  let handoff;
  for(let t=world.time+.2;t<world.time+68;t+=.1){
    const arrival=rail.pose(0,t);
    if(arrival.station==='west'&&arrival.open===1){handoff={time:t,arrival};break;}
  }
  assert.ok(handoff,'the next scheduled station reopens after a reset');
  assert.equal(handoff.arrival.speed,0);
  assert.equal(rail.pose(0,handoff.time+19).station,null);
});

test('a rider crosses the real timetable train doorway, stays in the coach and disembarks on the next platform',()=>{
  const {world,rail}=atTime(Transit.railResumeTime(0,'west',1)+8.2);
  const ride=TrainRide.create(rail);
  let placement=null,placementAllowed=false;
  const hooks={time:()=>world.time,ground:()=>RAIL.platformY,clear:()=>true,cameraClear:()=>1,
    placePlayer:spawn=>{placement=spawn;return placementAllowed;}};
  const controls=VehicleControl.create({rail,trainRide:ride},hooks);
  function advance(seconds){
    for(let i=0;i<Math.round(seconds/step);i++){
      world.time+=step;
      controls.update(step,0);
    }
    return controls.current();
  }
  const bay=RAIL.passengerBays.find(item=>item.door===14.75);
  const west=rail.pose(0,world.time);
  const player={x:west.x+bay.door,y:RAIL.platformY,z:RAIL.z-2.25,yaw:Math.PI/2};
  assert.equal(controls.nearby({...player,y:2}),null);
  assert.equal(controls.nearby({...player,z:west.z}),null);
  assert.equal(controls.nearby(platform).label,'驾驶地铁 · 西湾站');
  assert.equal(controls.nearby(player).kind,'train-ride');
  assert.equal(controls.board('metro-1',player),false);
  assert.equal(controls.board('metro-0',player),true);
  assert.equal(controls.current().phase,'boarding');
  advance(3.3);
  assert.equal(Transit.railPose(world.time,0).station,null,'the ordinary dwell has elapsed');
  assert.equal(rail.pose(0,world.time).open,1,'the model doors remain open while the rider crosses');
  assert.deepEqual(rail.pose(1,world.time),Transit.railPose(world.time,1));
  const settled=advance(1);
  assert.equal(settled.phase,'seated');
  assert.ok(Math.abs(settled.passenger.x-west.x-bay.centre-bay.seat)<.001);
  const first=controls.frame(true,0,0,0),third=controls.frame(false,0,0,0);
  assert.equal(first.player.showBody,false);
  assert.equal(third.player.showBody,true);
  assert.ok(Math.abs(third.state[2]-west.z)<RAIL.carHalfWidth);
  assert.equal(first.state[2],settled.passenger.z);
  const underway=advance(15);
  assert.equal(underway.id,settled.id);
  assert.ok(underway.speed>9);
  assert.equal(underway.nextStation,'北城站');
  assert.equal(underway.passenger.x-settled.passenger.x,underway.pose.x-west.x);
  assert.equal(underway.doors,false);
  assert.equal(controls.leave(),false);
  let next=underway;
  for(let i=0;i<1800&&!next.canLeave;i++)next=advance(step);
  assert.equal(next.stationName,'北城站');
  assert.equal(next.canLeave,true);
  assert.equal(controls.leave(),true);
  assert.equal(controls.current().phase,'leaving');
  const startOfExit=controls.frame(true,0,0,0);
  assert.equal(startOfExit.player.x,next.passenger.x,'the first exit frame still looks from the current seat');
  assert.equal(startOfExit.player.z,next.passenger.z);
  let recovered=advance(8);
  assert.equal(recovered.phase,'seated','a failed placement returns to the same seat before the doors close');
  assert.equal(rail.pose(0,world.time).station,'central');
  placementAllowed=true;
  assert.equal(controls.leave(),true);
  assert.equal(advance(5),null);
  assert.ok(Math.abs(placement.x-next.pose.x-bay.door)<.001);
  assert.ok(Math.abs(placement.z-(RAIL.z-2.25))<.001);
  assert.equal(placement.y,RAIL.platformY);
  assert.ok(rail.pose(0,world.time+25).x>next.pose.x,'the same train resumes its timetable');
});

test('WASM accepts the driving spawn and all platform exit anchors at player height',async()=>{
  const scene=Scene.build();
  const root=path.resolve(__dirname,'..');
  const asset=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"\n]+\.wasm)"/)[1];
  const {instance:{exports:engine}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const buffer=engine.scene_buffer(scene.objects.length);
  new Float32Array(engine.memory.buffer,buffer,scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(scene.objects.length),scene.objects.length);
  const hooks={ground:(x,z,y,depth)=>engine.floor_height(x,z,y,depth),
    clear:(x,y,z,radius)=>engine.static_space_clear(x,y,z,radius)===1,
    placePlayer:spawn=>engine.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch)===1};
  const spawn=Scene.SPAWNS.find(site=>site.id==='metro-drive')||{...platform,y:RAIL.platformY+1.64,yaw:0,pitch:-.06};
  assert.ok(hooks.placePlayer(spawn));
  const state=new Float32Array(engine.memory.buffer,engine.state_ptr(),8);
  const rail=RailDrive.create({time:0});
  assert.equal(rail.candidate({x:state[0],y:state[1],z:state[2]},hooks).id,'metro-0');
  for(const track of [0,1])for(const [index,station] of Transit.STATIONS.entries()){
    const time=Transit.railResumeTime(track,station.id,index===Transit.STATIONS.length-1?-1:1);
    const controller=RailDrive.create({time});
    const z=RAIL.z+(track===0?-1:1)*(RAIL.platformHalf-.92);
    const id='metro-'+track;
    assert.ok(controller.board(id,{x:station.x+26.25,y:RAIL.platformY,z},hooks));
    assert.ok(controller.leave(hooks));
    assert.ok(Math.abs(state[1]-RAIL.platformY)<.005);
  }
});
