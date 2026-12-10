const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Air = require("../js/city-shuttle-air-drive.js");
const Scene = require("../js/city-shuttle-scene.js");
const Transit = require("../js/city-shuttle-transit.js");
const Geometry = require("../js/city-shuttle-geometry.js");
const Airport = require("../js/city-shuttle-airport.js");
const PlaneRide = require("../js/city-shuttle-plane-ride.js");
const VehicleControl = require("../js/city-shuttle-vehicle-control.js");

async function airport() {
  const root = path.resolve(__dirname, "..");
  const asset = fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance} = await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)),{});
  const field = Scene.build(), engine = instance.exports;
  const address=engine.scene_buffer(field.objects.length);
  new Float32Array(engine.memory.buffer,address,field.packed.length).set(field.packed);
  assert.equal(engine.scene_commit(field.objects.length),field.objects.length);
  return {
    engine,
    ground: (x,z,y,depth=2) => engine.floor_height(x,z,y,depth),
    material: (x,z,y) => engine.floor_material(x,z,y,2),
    clear: (x,y,z,r) => engine.static_space_clear(x,y,z,r)===1,
    placePlayer: spawn => Boolean(engine.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch))
  };
}

function until(air, hooks, name, flags, budget=240) {
  for(let elapsed=0;elapsed<budget;elapsed+=.05){
    const v=air.vehicle();
    assert.ok(v && !v.blocked,`training aircraft held at ${JSON.stringify(v)}`);
    if(v.phase===name)return v;
    air.update(.05, typeof flags==="function"?flags(v,elapsed):flags,hooks);
  }
  assert.fail(`training aircraft did not reach ${name}; ${JSON.stringify(air.vehicle())}`);
}

test("the trainer taxis, takes off, turns, lands and repeats on the actual paved airport", async () => {
  const hooks = await airport(), pilot = Scene.PLAYER_SPAWNS.find(spawn=>spawn.id===Air.SPAWN.id);
  const air = Air.create(), k = Air.KEYS;
  assert.deepEqual(pilot,Air.SPAWN);
  assert.equal(air.candidate({...pilot,z:pilot.z+12},hooks),null);
  assert.equal(air.candidate({...pilot,y:pilot.y+8},hooks),null);
  assert.equal(air.candidate(pilot,hooks).id,Air.ID);
  assert.equal(air.board("plane-at-gate",pilot,hooks),false);
  assert.equal(air.board(Air.ID,pilot,hooks),true);
  assert.equal(air.leave({...hooks,placePlayer:()=>false}),null);
  assert.equal(air.vehicle().kind,"plane");

  for(const direction of [1,-1]) {
    const line=until(air,hooks,"takeoff",k.w,30);
    assert.ok(Math.abs(line.pose.x+2305)<.01);
    assert.equal(hooks.material(line.pose.x,line.pose.z,1.25),11);
    const climb=until(air,hooks,"climb",k.w|k.climb,15);
    assert.ok(climb.speed>=24 && Math.abs(climb.pose.y-.24)<.01);
    assert.equal(air.leave(hooks),null);
    const circuit=until(air,hooks,"circuit",k.w,28);
    assert.ok(circuit.pose.y>135);
    const before=air.vehicle().pose;
    for(let i=0;i<30;i++)air.update(.05,k.d|k.climb,hooks);
    const turn=air.vehicle().pose;
    assert.ok(turn.y>before.y+10 && Math.abs(turn.x-before.x)>10);
    assert.ok(Math.abs(turn.roll)>.20);
    const approach=until(air,hooks,"approach",k.descend,140);
    assert.ok(approach.speed>29 && approach.pose.y>85);
    const landed=until(air,hooks,"rollout",0,40);
    assert.ok(Math.abs(landed.pose.x+2305)<.03 && Math.abs(landed.pose.y-.24)<.015);
    assert.equal(hooks.material(landed.pose.x,landed.pose.z,1.25),11);
    assert.equal(air.leave(hooks),null);
    const parked=until(air,hooks,"parked",0,75);
    assert.ok(Math.abs(parked.pose.x+2205)<.01 && (parked.pose.z>1911)===(direction>0));
    assert.ok(parked.canLeave);
    const exit=air.leave(hooks);
    assert.ok(exit && Math.abs(exit.y-parked.pose.y)<.06);
    assert.equal(air.vehicle(),null);
    assert.equal(air.candidate(exit,hooks).id,Air.ID);
    assert.equal(air.board(Air.ID,exit,hooks),true);
  }
});

test("the trainer draws a cockpit, propeller and wings and hides the student in its cockpit camera",()=>{
  const air=Air.create(), hooks={ground:()=>.234,clear:()=>true};
  const eye=[Air.SPAWN.x,2,Air.SPAWN.z];
  assert.equal(air.board(Air.ID,Air.SPAWN,hooks),true);
  const outside=new Geometry.Builder("training-plane"),inside=new Geometry.Builder("training-plane");
  const exterior=Transit.draw(outside,1,eye,{air,firstPerson:false});
  Transit.draw(inside,1,eye,{air,firstPerson:true});
  const object=(b,name)=>b.objects.find(o=>o.id.includes("/plane-"+Air.ID+"/")&&o.id.includes(name));
  for(const name of ["front-windscreen","propeller-","wing-upper-","main-tyre-","instrument-"]) {
    assert.ok(object(outside,name));
    assert.ok(object(inside,name));
  }
  assert.ok(object(outside,"student-"));
  assert.equal(object(inside,"student-"),undefined);
  assert.ok(exterior.audio.some(sound=>sound.id===Air.ID&&sound.kind==="plane"));
});

test("WB27 stays clear of the city, rolls on pavement and returns to the same gate",async()=>{
  const hooks=await airport(),stages=new Set();
  const envelope=[[0,2,0],[0,1.3,16.5],[0,4,-16],[-18,1.6,-5],[18,1.6,-5],[-20,3.5,-5.6],[20,3.5,-5.6],[0,4.21,9]];
  let previous=Transit.scenicFlight(0),furthestX=-Infinity;
  for(let time=.12;time<=Transit.SCENIC_DURATION;time+=.12){
    const flight=Transit.scenicFlight(time),p=flight.pose;
    stages.add(flight.phase);
    assert.ok(Math.hypot(p.x-previous.pose.x,p.y-previous.pose.y,p.z-previous.pose.z)<18,flight.phase);
    assert.ok(Number.isFinite(p.speed)&&p.speed>=0);
    for(const sample of envelope)assert.ok(hooks.clear(...Airport.point(p,sample),.35),`plane clearance at ${time} ${flight.phase}`);
    if(p.y<.245)for(const [x,z] of [[1.66,-2.3],[-1.66,-2.3],[0,12.1]]){
      const [wx,,wz]=Airport.point(p,[x,0,z]),surface=hooks.ground(wx,wz,.57,.51);
      assert.ok(surface>.17&&surface<.30,`wheel support at ${time} ${flight.phase}`);
    }
    if(p.speed>.01){assert.equal(flight.bridge,0);assert.equal(flight.door,0);}
    if(flight.phase==="scenic")furthestX=Math.max(furthestX,p.x);
    previous=flight;
  }
  for(const phase of ["closing","pushback","taxi-out","takeoff","climb","scenic","approach","rollout","taxi-in","turn-in","docking"])assert.ok(stages.has(phase));
  assert.ok(furthestX>-430,"the window route passes over the inhabited city");
  const returned=Transit.scenicFlight(Transit.SCENIC_DURATION+.01);
  assert.deepEqual(returned,{pose:Airport.STAND,phase:"parked",door:1,bridge:1});
});

test("a player walks from the public hall to A2, crosses the bridge, rides WB27 and exits in the terminal",async()=>{
  const hooks=await airport(),{engine}=hooks,spawn=Airport.SPAWN;
  assert.equal(Scene.PLAYER_SPAWNS.find(item=>item.id===spawn.id),spawn);
  assert.ok(hooks.placePlayer(spawn));
  const body=new Float32Array(engine.memory.buffer,engine.state_ptr(),8);
  let climbed=false;
  for(let i=0;i<900&&body[0]>Airport.LANDING.x+.13;i++){
    engine.player_tick(.034,17,0,0);
    if(body[1]>4.91)climbed=true;
  }
  assert.ok(climbed&&Math.abs(body[0]-Airport.LANDING.x)<.25&&body[1]>2.6);
  const player={x:body[0],y:body[1],z:body[2],yaw:body[3]};
  let now=23.7,placement=null;
  const air=Air.create(),flight=PlaneRide.create(air);
  const controls=VehicleControl.create({air,planeRide:flight},{
    ...hooks,time:()=>now,cameraClear:()=>1,runwayAvailable:()=>flight.runwayAvailable(now),
    placePlayer:point=>{placement=point;return hooks.placePlayer(point);}
  });
  function draw(){
    const b=new Geometry.Builder("wb27-flight-test");
    Transit.draw(b,now,[Airport.STAND.x,3,Airport.GATE.z],controls.render);
    return b.objects;
  }
  assert.equal(controls.nearby({...player,y:.24}),null);
  assert.equal(controls.nearby(player).id,PlaneRide.ID);
  const atGate=draw();
  assert.ok(atGate.some(object=>object.id.endsWith("/extension-deck")));
  const floor=atGate.find(object=>object.id.endsWith(PlaneRide.ID+"-cabin-floor")).values;
  const hull=atGate.find(object=>object.id.endsWith(PlaneRide.ID+"-lower-fuselage")).values;
  assert.ok(hull[1]+hull[4]<floor[1]+floor[4],"the belly skin stays below the passenger floor");
  assert.equal(controls.board("gate-0",player),false);
  assert.ok(controls.board(PlaneRide.ID,player));
  function until(predicate,max){
    for(let i=0;i<max;i++){
      now+=.10;controls.update(.10,0);
      const v=controls.current();
      if(predicate(v))return v;
    }
    assert.fail(`expected state after ${now}: ${JSON.stringify(controls.current())}`);
  }
  const atSeat=until(v=>v.phase==="seated",180);
  assert.deepEqual([atSeat.passenger.x,atSeat.passenger.y,atSeat.passenger.z],
    Airport.point(Airport.STAND,[Airport.SEAT.x,Airport.SEAT.y,Airport.SEAT.z]));
  assert.equal(controls.leave(),false);
  assert.equal(controls.frame(false,0,0,0).player.showBody,true);
  assert.equal(controls.frame(true,0,0,0).player.showBody,false);
  const airborn=until(v=>v.flightPhase==="scenic"&&v.pose.y>410,1600);
  assert.equal(airborn.id,atSeat.id);
  assert.equal(airborn.doors,false);
  assert.equal(airborn.canLeave,false);
  assert.equal(flight.runwayAvailable(now),false);
  assert.equal(controls.leave(),false);
  assert.ok(!draw().some(object=>object.id.endsWith("/extension-deck")));
  const docked=until(v=>v.canLeave,3000);
  assert.equal(docked.stationName,"西湾空港 A2");
  assert.ok(draw().some(object=>object.id.endsWith("/extension-deck")));
  assert.ok(controls.leave());
  assert.deepEqual(controls.current().passenger.x,docked.passenger.x);
  until(v=>!v,180);
  assert.ok(placement&&Math.abs(placement.x-Airport.LANDING.x)<.001&&body[1]>2.6);
  assert.equal(controls.current(),null);
  assert.equal(flight.runwayAvailable(now),true);
});
