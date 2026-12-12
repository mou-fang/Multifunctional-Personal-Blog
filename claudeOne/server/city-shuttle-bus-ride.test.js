const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const Scene=require("../js/city-shuttle-scene"),Life=require("../js/city-shuttle-life");
const Transit=require("../js/city-shuttle-flower-bus"),Sites=require("../js/city-shuttle-flower-bus-sites");
const Ride=require("../js/city-shuttle-bus-ride"),{BOARDABLE:model}=require("../js/city-shuttle-actors");
const Waterfront=require("../js/city-shuttle-waterfront-bus-sites");
const root=path.join(__dirname,"..");
const asset=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];

test("the route 17 passenger takes one live bus and walks out when it reaches an open second stop",async()=>{
  const {instance:{exports:engine}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const city=Scene.build();
  const pointer=engine.scene_buffer(city.objects.length);
  new Float32Array(engine.memory.buffer,pointer,city.packed.length).set(city.packed);
  assert.equal(engine.scene_commit(city.objects.length),city.objects.length);
  const world=new Life.World();
  world.people=[];
  world.routes=world.routes.filter(route=>route.id===Sites.ROUTE);
  world.vehicles=world.vehicles.filter(vehicle=>vehicle.route.id===Sites.ROUTE);
  const busRide=Ride.create(world.flowerBus),dt=.08;
  let time=0,landed=null;
  const hooks={
    ground:(x,z,y,depth=2)=>engine.floor_height(x,z,y,depth),
    clear:(x,y,z,r)=>engine.static_space_clear(x,y,z,r)===1,
    floorMaterial:(x,z,y,depth)=>engine.floor_material(x,z,y,depth),
    placePlayer:point=>{
      assert.equal(engine.reset_player(point.x,point.y,point.z,point.yaw,point.pitch),1);
      landed=point;
      return true;
    }
  };
  const [origin,destination]=Sites.STOPS;
  const point={x:origin.curb-1.7,y:origin.frontage,z:origin.z-model.door,yaw:Math.PI/2};
  function tick(){
    time+=dt;
    busRide.update(dt,0,hooks);
    world.update(time,hooks);
  }
  function until(check,seconds){
    const end=time+seconds;
    while(!check()){
      assert.ok(time<end,`expected progress at ${time.toFixed(1)}s`);
      tick();
    }
  }
  assert.equal(busRide.candidate(point,hooks),null);
  until(()=>busRide.candidate(point,hooks),25);
  const candidate=busRide.candidate(point,hooks);
  const bus=world.vehicles.find(vehicle=>vehicle.id===candidate.id);
  assert.equal(candidate.kind,"bus-ride");
  assert.equal(bus.service.stop.id,origin.id);
  assert.equal(busRide.board("different-coach",point,hooks),false);
  assert.equal(busRide.board(candidate.id,point,hooks),true);
  assert.equal(busRide.leave(hooks),null);
  assert.equal(bus.service.playerCrossing,true);
  const starting=busRide.vehicle().passenger;
  busRide.update(0,0,hooks);
  assert.deepEqual(busRide.vehicle().passenger,starting);

  let usedDoor=false,previous=starting;
  until(()=>{
    const frame=busRide.vehicle(),p=frame.passenger;
    assert.equal(frame.id,bus.id);
    assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)<.19);
    if(frame.phase==="boarding"){
      assert.equal(bus.speed,0);
      assert.equal(bus.service.playerCrossing,true);
      usedDoor||=p.x>origin.curb-.22&&p.x<origin.berth-.81&&Math.abs(p.z-point.z)<.22;
    }
    previous=p;
    return p.seatBlend===1&&p.mode==="sit";
  },23);
  assert.ok(usedDoor,"the entrance follows the existing passenger threshold");
  assert.equal(bus.service?.playerCrossing,undefined);
  until(()=>busRide.vehicle().phase==="riding"&&bus.speed>1,25);
  assert.equal(busRide.leave(hooks),null,"a moving coach keeps its passenger aboard");
  until(()=>origin.z-busRide.vehicle().pose.z>36,25);
  const moving=busRide.vehicle();
  assert.equal(moving.nextStation,destination.name);
  assert.equal(moving.pose.z,Transit.vehiclePose(bus,hooks.ground).z);
  assert.deepEqual([moving.passenger.x,moving.passenger.y,moving.passenger.z],Transit.seatPoint(moving.pose,model.playerSeat,0));

  until(()=>busRide.vehicle().canLeave&&busRide.vehicle().stationName===destination.name,42);
  const beforeExit=busRide.vehicle().passenger;
  assert.equal(busRide.leave(hooks),"pending");
  const exiting=busRide.vehicle().passenger;
  assert.deepEqual([exiting.x,exiting.y,exiting.z],[beforeExit.x,beforeExit.y,beforeExit.z],
    "moving from the seat to the exit does not return the body to the previous stop");
  until(()=>busRide.vehicle()===null,23);
  assert.equal(bus.service?.playerCrossing,undefined);
  assert.ok(landed&&Math.abs(landed.z-(destination.z-model.door))<.02&&landed.x<destination.curb-1);
  assert.ok(world.vehicles.includes(bus),"the same coach continues its transit route after the exit");
});

test("the wetland line boards through the south curb and carries the player and a local rider to the park",async()=>{
  const {instance:{exports:engine}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const scene=Scene.build(),count=scene.objects.length,ptr=engine.scene_buffer(count);
  new Float32Array(engine.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(count),count);
  const world=new Life.World(),[origin,destination]=Waterfront.STOPS;
  world.people=[];
  world.routes=world.routes.filter(route=>route.id===Waterfront.ROUTE);
  world.vehicles=world.vehicles.filter(vehicle=>vehicle.route.id===Waterfront.ROUTE);
  const ride=Ride.create(world.waterfrontBus,{stops:Waterfront.STOPS,label:"搭乘 28 路公交"});
  const player=Waterfront.SPAWNS[0],rider=world.waterfrontBus.riders[0];
  let time=0,landed=null;
  const hooks={
    ground:(x,z,y,depth=2)=>engine.floor_height(x,z,y,depth),
    clear:(x,y,z,r)=>engine.static_space_clear(x,y,z,r)===1,
    floorMaterial:(x,z,y,depth)=>engine.floor_material(x,z,y,depth),
    placePlayer:point=>{
      if(!engine.reset_player(point.x,point.y,point.z,point.yaw,point.pitch))return false;
      landed=point;
      return true;
    }
  };
  function until(check,seconds){
    const end=time+seconds;
    while(!check()){
      assert.ok(time<end,`line 28 stalled at ${time.toFixed(1)}s in ${ride.vehicle()?.phase||"the station"}`);
      time+=.085;
      ride.update(.085,0,hooks);
      world.update(time,hooks);
    }
  }
  until(()=>ride.candidate(player,hooks)&&rider.state==="board",20);
  const candidate=ride.candidate(player,hooks);
  assert.equal(candidate.label,"搭乘 28 路公交");
  assert.equal(ride.candidate({...player,z:origin.z-1},hooks),null);
  assert.ok(ride.board(candidate.id,player,hooks));
  let crossed=false;
  until(()=>{
    const {passenger,phase,pose}=ride.vehicle();
    if(phase==="boarding"&&passenger.z<origin.curbZ&&passenger.z>origin.berthZ+.85){
      assert.ok(Math.abs(passenger.x-(origin.x-model.door))<.18);
      assert.ok(Math.abs(pose.z-origin.berthZ)<.04);
      crossed=true;
    }
    return phase==="riding"&&ride.vehicle().speed>1;
  },26);
  assert.ok(crossed,"passenger walks through the actual door on the south side");
  assert.equal(rider.bus.id,candidate.id);
  assert.equal(rider.state,"ride");
  assert.equal(ride.vehicle().nextStation,destination.name);
  assert.equal(ride.leave(hooks),null);
  until(()=>ride.vehicle().canLeave&&ride.vehicle().stationName===destination.name,56);
  assert.equal(ride.vehicle().id,candidate.id);
  assert.equal(ride.leave(hooks),"pending");
  until(()=>landed&&rider.stop===destination&&rider.bus===null,24);
  assert.equal(ride.vehicle(),null);
  assert.ok(Math.abs(landed.x-(destination.x-model.door))<.06&&landed.z>destination.curbZ+1.6);
});
