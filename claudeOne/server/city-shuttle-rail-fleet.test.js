const test=require("node:test");
const assert=require("node:assert/strict");
const Loops=require("../js/city-shuttle-rail-loops");
const Fleet=require("../js/city-shuttle-rail-fleet");
const Geometry=require("../js/city-shuttle-geometry");
const Transit=require("../js/city-shuttle-transit");
const Driver=require("../js/city-shuttle-rail-drive");
const Ride=require("../js/city-shuttle-train-ride");
const Control=require("../js/city-shuttle-vehicle-control");
const place=(s,sign,long=5.75,side=2.25)=>({x:s.x+sign*(long*s.dx+side*s.dz),y:s.y,
  z:s.z+sign*(long*s.dz-side*s.dx),yaw:0,pitch:0});
function mock(){
  const rail=Driver.create({},Fleet),trainRide=Ride.create(rail);
  let time=0,landed=null,blocked=false;
  const controls=Control.create({rail,trainRide},{
    time:()=>time,ground:(x,z,above)=>above-.34,clear:()=>!blocked,
    cameraClear:()=>1,placePlayer:p=>{landed=p;return !blocked;}
  });
  return {rail,controls,get landed(){return landed;},block:v=>blocked=v,
    tick(dt,p=null,flags=0){
      time+=dt;rail.dispatch(dt,flags,p);controls.update(dt,flags);
    }};
}
function waitFor(r,p,frame=.1){
  let elapsed=0,candidate;
  while(!(candidate=r.controls.nearby(p))&&elapsed<8.001){r.tick(frame,p);elapsed+=frame;}
  assert.ok(candidate&&elapsed<=8.001,JSON.stringify([p,elapsed]));
  return {candidate,elapsed};
}
const vector=v=>[v.x,v.y,v.z];

test("every platform and direction opens real doors within eight active seconds even at low FPS",()=>{
  const r=mock();
  let max=0,total=0;
  for(const [index,a] of Fleet.SCHEDULES.entries()){
    for(const {station:s} of a.legs)for(const dt of [.05,.2,.5,.8]){
      r.tick(1.379+index);
      const p=place(s,a.direction),{candidate,elapsed}=waitFor(r,p,dt);
      max=Math.max(max,elapsed);total++;
      assert.equal(candidate.id,"metro-"+index);
      assert.equal(candidate.kind,"train-ride");
      assert.equal(r.controls.nearby({...p,y:p.y+3}),null);
      assert.equal(r.controls.nearby(place(s,a.direction,5.75,3.42)),null);
      r.block(true);assert.equal(r.controls.nearby(p),null);r.block(false);
    }
  }
  assert.equal(total,136);assert.ok(max>2&&max<=8);
});

test("headways account for full doors, both ends of the wrap and 81 m rolling stock",()=>{
  for(const schedule of Fleet.SCHEDULES){
    const {line,period,direction,legs}=schedule;
    assert.ok(schedule.size>=20&&schedule.headway>Fleet.MIN_GAP);
    for(const leg of legs){
      const t=leg.start+1;
      assert.equal(schedule.sample(t).station,leg.station.id);
      assert.equal(schedule.sample(t+period).station,leg.station.id);
      assert.equal(schedule.sample(t-period).station,leg.station.id);
      for(let d=-8;d<=8;d+=.125){
        const a=schedule.sample(leg.start+d),b=schedule.sample(leg.start+d+Fleet.MIN_GAP);
        const s=Loops.wrap(direction*(b.meters-a.meters),line.length);
        assert.ok(s>105,"minimum nose separation: "+s);
        if(a.open>0)assert.equal(a.speed,0);
      }
    }
  }
});

test("each direction boards, holds one door, crosses a seam by F and lands on the target island",()=>{
  for(const [i,schedule] of Fleet.SCHEDULES.entries()){
    const r=mock(),c=r.controls;
    const {station:s}=schedule.legs.at(-1);
    const p=place(s,schedule.direction,-14.75);
    const {candidate}=waitFor(r,p);
    assert.ok(c.board(candidate.id,p));
    assert.equal(c.current().phase,"boarding");
    assert.equal(c.railAction("skip"),false);
    const before=c.frame(true,0,0,0);
    assert.ok(before.vehicle.aboard);assert.equal(before.vehicle.stationId,s.id);
    r.tick(1.6);assert.equal(c.current().doors,true);
    assert.equal(c.current().stationId,s.id);
    r.tick(1.65);assert.equal(c.current().phase,"seated");
    assert.equal(c.current().rideId,before.vehicle.rideId);
    const still=c.frame(false,0,0,0);
    r.tick(0,p,1);assert.deepEqual(c.frame(false,0,0,0),still);
    assert.ok(c.railAction("skip"));
    const target=schedule.legs[0].station,v=c.current();
    assert.equal(v.stationId,target.id);
    assert.equal(v.lineId,schedule.line.id);
    assert.equal(v.rideId,before.vehicle.rideId);
    assert.equal(v.direction,schedule.direction);
    assert.equal(v.canLeave,true);
    r.block(true);assert.equal(c.leave(),false);r.block(false);
    assert.ok(c.leave());assert.equal(c.current().phase,"leaving");
    assert.equal(c.railAction("skip"),false);r.tick(4);
    assert.equal(c.current(),null);
    assert.ok(Math.hypot(...vector(place(target,schedule.direction,-14.75))
      .map((n,j)=>n-vector(r.landed)[j]))<.005,"right door in direction "+i);
  }
});

test("ordinary motion does not teleport, training reuses the current train and returns control",()=>{
  const r=mock(),c=r.controls,s=Loops.LINES[1].stations[0],p=place(s,1);
  assert.ok(c.board("metro-2",p));
  r.tick(7.5);
  const auto=c.current();assert.equal(auto.phase,"seated");assert.equal(auto.stationId,null);
  assert.ok(auto.speed>0);assert.equal(auto.pose.suspended,true);
  assert.ok(c.railAction("train"));const cab=c.frame(true,0,0,0);
  assert.equal(cab.vehicle.kind,"train");assert.equal(cab.vehicle.rideId,auto.rideId);
  assert.deepEqual(cab.vehicle.position,auto.position);
  assert.ok(cab.state.every(Number.isFinite));assert.equal(c.leave(),false);
  r.tick(.1,null,0);r.tick(1,null,1);
  assert.ok(c.current().speed>auto.speed);
  r.tick(1.1,null,2);assert.ok(c.current().speed<auto.speed);
  assert.ok(c.railAction("train"));assert.equal(c.current().kind,"train-ride");
  assert.equal(c.current().rideId,auto.rideId);
  let previous=c.current().position,arrived=false;
  for(let step=0;step<1000;step++){
    r.tick(.055);
    const v=c.current();
    assert.ok(Math.hypot(...vector(v.position).map((n,j)=>n-vector(previous)[j]))<6);
    assert.ok(c.frame(true,.055,0,0).state.every(Number.isFinite));
    assert.ok(c.frame(false,.055,0,0).state.every(Number.isFinite));
    if(v.canLeave){assert.equal(v.stationId,"crystal");arrived=true;break;}
    previous=v.position;
  }
  assert.ok(arrived);assert.ok(c.leave());r.tick(4);assert.equal(r.landed.y,-94);
});

test("the previous West Bay driver entrance feeds a loop and the two levels cannot board through floors",()=>{
  const r=mock(),c=r.controls;
  const p={x:-1463.75,y:15.12,z:-2222.12};
  assert.equal(c.nearby(p).id,"metro-0");assert.ok(c.board("metro-0",p));
  const driver=c.frame(true,0,0,0);
  assert.equal(driver.vehicle.stationId,"west");
  assert.equal(driver.vehicle.nextStationId,"central");
  assert.ok(c.railAction("skip"));assert.equal(c.current().station,"central");
  assert.ok(c.leave());assert.equal(c.current(),null);
  const upper=Loops.LINES[0].stations.at(-1),lower=Loops.LINES[1].stations[0];
  assert.equal(c.nearby({...place(upper,1),y:29.5}),null);
  const a=waitFor(r,place(upper,1));
  assert.equal(a.candidate.lineId,"L1");
  assert.ok(c.board(a.candidate.id,place(upper,1)));
  assert.equal(c.current().transferLineId,"L2");
  r.tick(3);assert.ok(c.leave());r.tick(4);
  assert.equal(r.landed.y,upper.y);
  const b=waitFor(r,place(lower,1));
  assert.ok(c.board(b.candidate.id,place(lower,1)));
  assert.equal(c.current().transferLineId,"L1");
  assert.equal(c.current().nextStationId,"crystal");
});

test("only the occupied car receives the cabin show; glass and overhead bogies follow the curve",()=>{
  const r=mock(),c=r.controls,s=Loops.LINES[1].stations[0],p=place(s,1);
  assert.ok(c.board("metro-2",p));r.tick(8);
  const v=c.current(),calls=[];
  const before=globalThis.CityShuttleRailEvents;
  globalThis.CityShuttleRailEvents={drawCabin:(e,enc,t,i)=>calls.push([e.prefix,enc.id,i])};
  try{
    const scene=new Geometry.Builder("render");
    const stats=Transit.draw(scene,8,vector(v.position),{rail:r.rail,
      railEncounter:{active:true,phase:"cab",id:"dance"}});
    assert.ok(stats.metrics.trains>=2);assert.equal(calls.length,1);
    assert.equal(calls[0][0],v.pose.unit+"-");
    assert.equal(calls[0][1],"dance");
    const own=scene.objects.filter(o=>o.owner==="render/train-"+v.pose.unit);
    assert.equal(own.filter(o=>o.id.includes("car-floor")&&o.values[10]===16).length,4);
    assert.equal(own.filter(o=>o.id.includes("roof-bogie")).length,8);
    assert.equal(own.filter(o=>o.id.includes("wheel-")).length,0);
    const axes=own.filter(o=>o.id.includes("car-floor")).map(o=>o.values[6]);
    assert.ok(Math.abs(axes[3]-axes[0])>.005,"cars should not share one rigid train yaw");
    assert.ok(scene.objects.every(o=>o.values.every(Number.isFinite)));
  }finally{globalThis.CityShuttleRailEvents=before;}
});
