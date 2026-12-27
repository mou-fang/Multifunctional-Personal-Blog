'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const Drive=require('../js/city-shuttle-road-drive');
const {upload}=require('./city-shuttle-audit-physics.cjs');
let engine;
function physics(){
  if(engine)return engine;
  const root=path.resolve(__dirname,'..');
  const url=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
  engine=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root,url)))).exports;
  const scene=Scene.build();
  assert.ok(scene.objects.length<=460000);
  upload(engine,scene);
  return engine;
}
function hooks(e){
  return {ground:(x,z,y,d=2)=>e.floor_height(x,z,y,d),floorMaterial:e.floor_material,
    clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1,
    placePlayer:p=>e.reset_player(p.x,p.y,p.z,p.yaw,p.pitch)===1};
}

function driveBothWays(roads,limit=3500,engine=physics()){
  const world=hooks(engine);
  let distance=0,turns=0,worst=0;
  for(const road of roads)for(const dir of [1,-1]){
    const length=Streets.segments(road).length;
    const at=d=>Streets.sample(road,Math.max(.01,Math.min(length-.01,dir>0?d:length-d)),dir*road.width*.25);
    const p=at(3),car={id:'probe',type:'car',paint:'teal',x:p.x,y:.27,z:p.z,yaw:p.yaw+(dir<0?Math.PI:0)};
    const entry={x:p.x+1.62*Math.cos(car.yaw),y:.27,z:p.z-1.62*Math.sin(car.yaw)};
    const driver=Drive.create([car]);assert.ok(driver.board(car.id,entry,world));
    let v=driver.vehicle(),d=3,n=0;
    for(;n<limit;n++){
      const remaining=length-3-d,target=at(d+4);
      const heading=Math.atan2(target.x-v.pose.x,target.z-v.pose.z)-v.pose.yaw;
      const error=Math.atan2(Math.sin(heading),Math.cos(heading));
      const gas=remaining<=v.speed*v.speed/25.2+.16?32:v.speed>8?v.speed>9?32:0:1;
      const prev=v.pose,steer=error>.003?4:error<-.003?8:0;
      v=driver.update(1/60,gas|steer,world);
      assert.equal(v.blocked,false,'unexpected hit '+[road.id,dir,d]);
      if(steer)turns++;
      const delta=Math.hypot(v.pose.x-prev.x,v.pose.z-prev.z);assert.ok(delta<.16);d+=delta;
      const near=at(d);
      d+=dir*Math.max(-.2,Math.min(.2,(v.pose.x-near.x)*Math.sin(near.yaw)+(v.pose.z-near.z)*Math.cos(near.yaw)));
      worst=Math.max(worst,Math.hypot(v.pose.x-near.x,v.pose.z-near.z));
      assert.ok(worst<1.54,'missed curve '+[road.id,dir,d,worst]);
      if(gas===32&&v.speed===0)break;
    }
    assert.ok(n<limit&&v.speed===0&&d>length-4&&v.travel>length-12,road.id+' failed to finish');
    const exit=driver.leave(world);assert.ok(exit&&driver.board(car.id,exit,world));
    distance+=v.travel;
  }
  return {distance,turns,worst};
}

function pedestrian(e,onSurface=(x,y,z)=>y>.24&&y<.46){
  const pose=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let distance=0,worstStep=0,frames=0;
  function walk(x,z){
    const limit=Math.ceil(Math.hypot(x-pose[0],z-pose[2])*35)+60;
    for(let i=0;i<limit;i++){
      const [px,py,pz,yaw]=pose,delta=Math.hypot(x-px,z-pz);
      if(delta<.035)return;
      const turn=Math.atan2(x-px,pz-z)-yaw,dt=Math.min(1/60,delta/2.12);
      e.player_tick(dt,1,Math.atan2(Math.sin(turn),Math.cos(turn))/(dt*1.7),0);
      const step=Math.hypot(pose[0]-px,pose[2]-pz);
      assert.ok(step<.055&&onSurface(pose[0],pose[1],pose[2]),'left walkway '+[px,py,pz,step]);
      distance+=step;frames++;worstStep=Math.max(worstStep,Math.abs(pose[1]-py));
    }
    assert.fail('blocked crossing to '+[x,z]+' at '+pose.slice(0,3));
  }
  return {pose,walk,report:()=>({distance,frames,worstStep})};
}

module.exports={physics,hooks,driveBothWays,pedestrian};
