/* Shared native driving replay. Single lap parks on its first return.
 * A second lap continues past the cape once in the outer traffic lane
 * before returning to the same parking position. No pose writes. */
'use strict';
const assert=require('node:assert/strict'),Life=require('../js/city-shuttle-life');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
function lap(e,rounds=1,observe){
  assert.ok(rounds===1||rounds===2);
  const ring=Streets.ROADS.find(r=>r.id==='ring-express');
  const Drive=require('../js/city-shuttle-road-drive');
  const start=Scene.PLAYER_SPAWNS.find(p=>p.id==='road-cape-start');
  const car=Life.PARKED.find(p=>p.id==='cape-red-car');
  const driver=Drive.create(Life.PARKED);
  const placePlayer=({x,y,z,yaw,pitch})=>e.reset_player(x,y,z,yaw,pitch)===1;
  const hooks={
    ground:(x,z,y,d=2)=>e.floor_height(x,z,y,d),floorMaterial:e.floor_material,
    clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1,placePlayer
  };
  assert.ok(placePlayer(start));
  assert.equal(driver.candidate(start,hooks)?.id,car.id);
  assert.ok(driver.board(car.id,start,hooks));
  const road={_path:Streets.segments(ring)},length=rounds*road._path.length;
  const first=car.x-ring.points[0][0],lane=14.84,parking=ring.points[0][2]-car.z;
  let d=first,frame=0,worst=0,high=-Infinity,low=Infinity;
  let v=driver.vehicle();
  // The survey only sets a point to aim at. The driver gets the same W/A/D
  // and brake flags as a player; neither the vehicle nor its speed is set.
  function targetAt(distance){
    const u=Math.min(1,Math.max(0,(distance-length-34)/16));
    const merge=parking-(distance-first)*.16;
    const returnBay=lane+8.05*u*u*(3-2*u)-Math.max(distance-length-50,0)*.16;
    return Streets.sample(road,distance,distance<first+46?merge:returnBay);
  }
  while(frame<62000*rounds){
    const left=first+length-d,goal=targetAt(d+(left<48?4:12));
    const turn=Math.atan2(goal.x-v.pose.x,goal.z-v.pose.z)-v.pose.yaw;
    // Allow the wheel to unwind instead of continuously weaving at 22 m/s.
    const err=Math.atan2(Math.sin(turn),Math.cos(turn))+.12*v.speed*Math.sign(v.steering)*Math.log(Math.cos(v.steering));
    const flags=left<=v.speed*v.speed/25.2+.14?32:left<50&&v.speed>9?(v.speed>10?32:0):1;
    const old=v.pose;
    v=driver.update(1/60,flags|(err>.002?4:err<-.002?8:0),hooks);
    frame++;
    observe?.(v.pose,frame);
    assert.equal(v.blocked,false,'blocked at '+d);
    const delta=Math.hypot(v.pose.x-old.x,v.pose.z-old.z);
    assert.ok(delta<.368);
    d+=delta;
    const p=targetAt(d);
    d+=Math.max(-.2,Math.min(.2,(v.pose.x-p.x)*Math.sin(p.yaw)+(v.pose.z-p.z)*Math.cos(p.yaw)));
    worst=Math.max(worst,Math.hypot(v.pose.x-p.x,v.pose.z-p.z));
    high=Math.max(high,v.pose.y);low=Math.min(low,v.pose.y);
    assert.ok(worst<1.5,'lost lane at '+d);
    if(flags===32&&v.speed===0)break;
  }
  assert.ok(high>46&&low<22&&d>length+first-1&&v.travel>length);
  assert.equal(v.speed,0);
  const parkingError=Math.hypot(v.pose.x-car.x,v.pose.z-car.z);
  assert.ok(parkingError<.4);
  const exit=driver.leave(hooks);
  assert.ok(exit);assert.equal(driver.candidate(exit,hooks)?.id,car.id);
  assert.ok(driver.board(car.id,exit,hooks));
  return {frame,rounds,travel:v.travel,worst,high,low,parkingError};
}
module.exports={lap};
