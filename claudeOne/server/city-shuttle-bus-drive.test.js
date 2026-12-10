const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const Scene=require("../js/city-shuttle-scene"),Life=require("../js/city-shuttle-life");
const City=require("../js/city-shuttle-city");
const Bus=require("../js/city-shuttle-flower-bus"),Sites=require("../js/city-shuttle-flower-bus-sites");
const Driver=require("../js/city-shuttle-bus-drive"),Ride=require("../js/city-shuttle-bus-ride");
const root=path.resolve(__dirname,"..");
const loader=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8");
const wasm=fs.readFileSync(path.join(root,loader.match(/"([^"]+\.wasm)"/)[1]));

test("the public route 17 shift carries the same passengers, docks, and returns the same bus to the schedule",async()=>{
  const {instance:{exports:engine}}=await WebAssembly.instantiate(wasm);
  const city=Scene.build(),pointer=engine.scene_buffer(city.objects.length);
  new Float32Array(engine.memory.buffer,pointer,city.packed.length).set(city.packed);
  assert.equal(engine.scene_commit(city.objects.length),city.objects.length);
  const world=new Life.World();
  world.people=[];
  world.routes=world.routes.filter(route=>route.id===Sites.ROUTE);
  world.vehicles=world.vehicles.filter(bus=>bus.route.id===Sites.ROUTE);
  const line=world.flowerBus,driver=Driver.create(line),ride=Ride.create(line);
  const spawn=Sites.DRIVE_SPAWN,[origin,destination]=Sites.STOPS,dt=.06,courier=line.riders[0];
  let time=0,landed=null;
  const hooks={
    ground:(x,z,y,depth=2)=>engine.floor_height(x,z,y,depth),
    floorMaterial:engine.floor_material,
    clear:(...args)=>engine.static_space_clear(...args)===1,
    traffic:(...args)=>world.trafficNear(...args),
    placePlayer:p=>{
      assert.equal(engine.reset_player(p.x,p.y,p.z,p.yaw,p.pitch),1);
      landed=p;
      return true;
    }
  };
  assert.ok(Scene.PLAYER_SPAWNS.includes(spawn));
  assert.ok(Sites.MARKS.every(mark=>City.MAP.landmarks.includes(mark)));
  assert.equal(engine.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch),1);
  function tick(flags=0){
    driver.update(dt,flags,hooks);
    world.update(time+=dt,hooks);
  }
  function until(check,seconds,flags=0){
    const limit=time+seconds;
    while(!check()){
      assert.ok(time<limit,JSON.stringify({time,vehicle:driver.vehicle(),riders:line.riders.map(r=>r.state)}));
      tick(flags);
    }
  }
  until(()=>driver.candidate(spawn,hooks),20);
  assert.equal(driver.candidate(Sites.RIDE_SPAWN,hooks),null,"the passenger line remains a different position");
  assert.equal(ride.candidate(Sites.RIDE_SPAWN,hooks).kind,"bus-ride");
  const selected=driver.candidate(spawn,hooks),bus=world.vehicles.find(v=>v.id===selected.id);
  assert.equal(bus.service.stop.id,origin.id);
  assert.equal(driver.board(selected.id,spawn,hooks),true);
  assert.ok(bus.service.playerCrossing&&bus.manual);
  let crossed=false,last=driver.vehicle().passenger;
  until(()=>{
    const view=driver.vehicle();
    assert.equal(view.id,bus.id);
    if(view.passenger){
      const p=view.passenger;
      assert.ok(Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z)<.22);
      crossed||=p.x>origin.curb&&p.x<origin.berth;
      last=p;
    }
    return view.phase==="driving";
  },25);
  assert.ok(crossed);
  assert.equal(bus.service.playerCrossing,undefined);
  for(let n=0;n<12;n++)tick(1);
  assert.equal(driver.vehicle().speed,0,"throttle does not bypass an open door");
  tick(256);
  until(()=>driver.vehicle().travel>6,36);
  assert.equal(bus.spec.doorOpen,0);
  assert.equal(courier.bus,bus);
  assert.equal(courier.state,"ride");
  until(()=>!driver.vehicle().detail,27);
  const from=driver.vehicle().pose;
  assert.ok(from.x>820.9&&from.z<origin.z-39,"the departure follows the original bus lane merge");

  until(()=>driver.vehicle().speed>4.2,7,1);
  const heading=driver.vehicle().pose.yaw;
  for(let n=0;n<3;n++)tick(1|8);
  assert.ok(Math.abs(driver.vehicle().pose.yaw-heading)>.009,"the player's steering changes the bus heading");
  for(let n=0;n<4;n++)tick(1|4);
  until(()=>driver.vehicle().pose.z<1710.5,24,1);
  assert.ok(driver.vehicle().pose.z<from.z-33);
  assert.equal(driver.leave(hooks),null);
  until(()=>Math.abs(driver.vehicle().speed)<.04,5,32);
  const approach=driver.vehicle().pose;
  tick(64);
  assert.match(driver.vehicle().detail,/进站辅助/,JSON.stringify(driver.vehicle()));
  let lastPose=approach;
  until(()=>{
    const view=driver.vehicle(),pose=view.pose;
    assert.ok(Math.hypot(pose.x-lastPose.x,pose.z-lastPose.z)<.35);
    lastPose=pose;
    return view.canLeave&&view.stationName===destination.name;
  },33);
  const docked=driver.vehicle();
  assert.ok(Math.abs(docked.pose.x-destination.berth)<.014&&Math.abs(docked.pose.z-destination.z)<.014);
  assert.equal(bus.spec.threshold!=null,true);
  for(let n=0;n<16;n++)tick(1);
  assert.equal(driver.vehicle().speed,0);
  until(()=>courier.at.id===destination.id&&!courier.bus,28);
  assert.equal(driver.leave(hooks),"pending");
  assert.equal(driver.vehicle().phase,"leaving");
  until(()=>driver.vehicle()===null,29);
  assert.ok(landed);
  assert.ok(Math.hypot(landed.x-Sites.crewPoint(destination)[0],landed.z-Sites.crewPoint(destination)[2])<.03);
  assert.equal(bus.manual,undefined);
  assert.ok(world.vehicles.includes(bus));
  assert.ok(Math.abs(Bus.vehiclePose(bus,hooks.ground).z-destination.z)<.02);
  until(()=>bus.speed>1,35);
  assert.ok(Bus.vehiclePose(bus,hooks.ground).z<destination.z-.2);
});
