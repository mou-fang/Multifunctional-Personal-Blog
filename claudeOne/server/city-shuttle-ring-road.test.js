'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life');
const Scene=require('../js/city-shuttle-scene');
const root=path.join(__dirname,'..');
const abi=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
const world=new Life.World();
const ring=Streets.ROADS.find(r=>r.id==='ring-express');
const north=Streets.ROADS.find(r=>r.id==='north-link');
const coaches=world.routes.filter(r=>r.id.startsWith('city-link-'));
const express=world.routes.filter(r=>r.id.startsWith('express-'));
let engine;
function ground(){
  if(engine)return engine;
  const wasm=fs.readFileSync(path.join(root,abi));
  const e=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
  const scene=Scene.build(),count=scene.objects.reduce((n,o)=>n+Number(o.values[17]>.5),0);
  const ptr=e.scene_buffer(count);assert.ok(ptr>0);
  const dest=new Float32Array(e.memory.buffer,ptr,26*count);
  for(let i=0,j=0;i<scene.packed.length;i+=26)if(scene.packed[i+17]>.5){
    dest.set(scene.packed.subarray(i,i+26),j);j+=26;
  }
  assert.equal(e.scene_commit(count),count);
  return engine=e;
}

test('both traffic directions and all six outer-ring lanes meet without jumps or reversing',t=>{
  assert.equal(coaches.length,2);assert.equal(express.length,2);
  const roads=[...coaches,...express,{...ring,_path:Streets.segments(ring)}];
  let worst=0,slowest=Infinity,seams=0;
  for(const road of roads)for(const offset of road.lane?[road.lane]:[-15,-9,-3,3,9,15]){
    for(const s of road._path.segments){
      const p=Streets.sample(road,s.start-.0001,offset),q=Streets.sample(road,s.start+.0001,offset);
      const jump=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
      worst=Math.max(jump,worst);seams++;
      assert.ok(jump<.001&&Math.cos(q.yaw-p.yaw)>.999999&&Math.abs(q.pitch-p.pitch)<.001,road.id+' seam '+s.start);
      const b=Streets.sample(road,s.start+s.length-.0001,offset);
      const advance=((b.x-q.x)*s.delta[0]+(b.y-q.y)*s.delta[1]+(b.z-q.z)*s.delta[2])/s.length**2;
      slowest=Math.min(advance,slowest);
      assert.ok(advance>.1,road.id+' folds at '+s.a);
    }
  }
  t.diagnostic(JSON.stringify({seams,worst,slowest}));
});

function inspect(e,road,d,lane,stats){
  const p=Streets.sample(road,d,lane),sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
  assert.equal(e.static_space_clear(p.x,p.y+1.5,p.z,.9),1,road.id+' body '+d);
  for(const x of [-1.35,1.35])for(const z of [-5.48,5.48]){
    const px=p.x+x*cos+z*sin*Math.cos(p.pitch),pz=p.z-x*sin+z*cos*Math.cos(p.pitch);
    const y=p.y+.19-z*Math.sin(p.pitch),h=e.floor_height(px,pz,y+.6,2);
    const material=e.floor_material(px,pz,y+.6,2);
    stats.corners++;stats.worst=Math.max(stats.worst,Math.abs(y-h));
    assert.ok(Number.isFinite(h)&&Math.abs(y-h)<.28&&[2,5,11].includes(material),road.id+' misses road at '+[px,pz,y,h,material]);
    assert.equal(e.static_space_clear(px,y+1.4,pz,.1),1,road.id+' scenery at '+[px,pz]);
  }
}

test('the real coach fits both sloping interchanges; oblique slab ends cannot hide the top course',t=>{
  const e=ground(),stats={corners:0,worst:0};
  for(const road of coaches)for(const s of road._path.segments){
    const [x,y,z]=s.a;
    if(!(x>1120&&x<1540&&z>=2210||x< -1720&&x> -1970&&z< -1725))continue;
    for(let i=0,n=Math.ceil(s.length/.05);i<=n;i++)inspect(e,road,s.start+i*s.length/n,road.lane,stats);
  }
  for(const [x,z,y] of [[1294.070024,2289.022349,13.729],[-1796.014267,-2190.081344,24.038],
    [1204.551,2283.084,7.492],[1451.871,2387.301,23.558],[1199.725,2280.526,7.121]]){
    assert.equal(e.floor_material(x,z,y+.6,2),11);
    assert.ok(Math.abs(e.floor_height(x,z,y+.6,2)-y)<.1);
  }
  assert.ok(stats.corners>150000);t.diagnostic(JSON.stringify(stats));
});

test('a level interchange survives at each old ramp and every surveyed chord is genuinely navigable',t=>{
  const Audit=require('../js/city-shuttle-city-audit'),Fabric=require('../js/city-shuttle-fabric');
  const Atlas=require('../js/city-shuttle-atlas'),registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads('city',Streets.ROADS);
  const graph=registry.graph('drive'),asPose=([x,y,z])=>({x,y,z});
  const anchors=Streets.ROADS.filter(r=>r.type==='ramp').map(r=>r.points[0]).concat([north.points[0],north.points.at(-1)]);
  assert.equal(anchors.length,5);
  for(const p of anchors){
    assert.equal(p[1],24);
    assert.ok(ring.points.some(q=>p.every((v,k)=>v===q[k])),'lost junction '+p);
  }
  assert.deepEqual(ring.points[0],ring.points.at(-1));
  for(const road of [ring,north]){
    const metric=Audit.roadAudit([road],Fabric.LANES.slice(0,1)).motor;
    assert.ok(metric.lengthShare>.7&&metric.nonOrthogonalRoutes===1,road.id);
    const path=Streets.segments(road);
    assert.ok(path.length>(road===ring?20000:5000));
    let last=road.closed?path.segments.at(-1):null;
    for(const s of path.segments){
      assert.ok(s.length>1&&Math.abs(s.normal.pitch)<.05);
      if(last)assert.ok(s.normal.x*last.normal.x+s.normal.z*last.normal.z>Math.cos(.115),'kink at '+s.a);
      const nav=graph.route(asPose(s.a),asPose(s.b));
      assert.ok(nav&&Math.abs(nav.lengthTotal-Math.hypot(s.delta[0],s.delta[2]))<.01,'Atlas lost '+s.a);
      last=s;
    }
    t.diagnostic(road.id+': '+path.segments.length+' chords, '+path.length.toFixed(3)+' m; '+(metric.lengthShare*100).toFixed(2)+'% off-axis in plan');
  }
});

test('ten elevated lanes fit a 10.96 × 2.7 m coach across every bend, navigation arch and deck joint',t=>{
  const e=ground(),stats={corners:0,worst:0};
  for(const road of [ring,north]){
    const r={id:road.id,_path:Streets.segments(road)};
    const lanes=road===ring?[-15,-9,-3,3,9,15]:[-9.75,-3.25,3.25,9.75];
    for(const lane of lanes)for(const s of r._path.segments){
      const count=Math.ceil(s.length);
      for(let i=0;i<=count;i++)inspect(e,r,s.start+i*s.length/count,lane,stats);
    }
  }
  assert.ok(stats.corners>570000);
  t.diagnostic(JSON.stringify(stats));
});

test('elevated supports leave both shipping channels, the airfield and wetland boardwalk clear',()=>{
  const G=require('../js/city-shuttle-geometry'),b=new G.Builder('metro');
  Streets.author(b);
  const parts=b.objects.filter(o=>/^metro\/road-(ring-express|north-link)\//.test(o.id));
  const piers=parts.filter(o=>o.id.includes('/viaduct-pier-'));
  assert.ok(piers.length>260);
  for(const x of [1501,1592])assert.ok(piers.some(o=>o.values[0]===x&&o.values[2]<-2400));
  for(const {id,values:[x,,z]} of piers){
    assert.ok(!(z>730&&z<1020)&&!(z< -2200&&x>280&&x<480),'navigation '+id);
    assert.ok(!(x> -2352&&x< -2261&&z>2320&&z<2480),'runway '+id);
    assert.ok(!(x>2545&&x<2657&&z>2355&&z<2460)&&!(x>2255&&x<2405&&z>2493&&z<2555),'wetland '+id);
  }
  const trusses=new Set(parts.filter(o=>o.id.endsWith('-rib')).map(o=>o.id.split(/-[01]-\d+-rib$/)[0]));
  assert.equal(trusses.size,4);
  assert.equal(parts.filter(o=>o.id.endsWith('-beacon')&&o.id.includes('/channel-')).length,184);
});

test('the red car can leave the cape, drive one complete loop, park, exit and reboard without resets',t=>{
  const Drive=require('../js/city-shuttle-road-drive');
  const start=Scene.PLAYER_SPAWNS.find(p=>p.id==='road-cape-start');
  const car=Life.PARKED.find(p=>p.id==='cape-red-car');
  const e=ground(),driver=Drive.create(Life.PARKED);
  const placePlayer=({x,y,z,yaw,pitch})=>e.reset_player(x,y,z,yaw,pitch)===1;
  const hooks={
    ground:(x,z,y,d=2)=>e.floor_height(x,z,y,d),floorMaterial:e.floor_material,
    clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1,placePlayer
  };
  assert.ok(placePlayer(start));
  assert.equal(driver.candidate(start,hooks)?.id,car.id);
  assert.ok(driver.board(car.id,start,hooks));
  const road={_path:Streets.segments(ring)},length=road._path.length;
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
  while(frame<62000){
    const left=first+length-d,goal=targetAt(d+(left<48?4:12));
    const turn=Math.atan2(goal.x-v.pose.x,goal.z-v.pose.z)-v.pose.yaw;
    // Allow the wheel to unwind instead of continuously weaving at 22 m/s.
    const err=Math.atan2(Math.sin(turn),Math.cos(turn))+.12*v.speed*Math.sign(v.steering)*Math.log(Math.cos(v.steering));
    const flags=left<=v.speed*v.speed/25.2+.14?32:left<50&&v.speed>9?(v.speed>10?32:0):1;
    const old=v.pose;
    v=driver.update(1/60,flags|(err>.002?4:err<-.002?8:0),hooks);
    frame++;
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
  t.diagnostic(JSON.stringify({frame,travel:v.travel,worst,high,low,parkingError}));
});
