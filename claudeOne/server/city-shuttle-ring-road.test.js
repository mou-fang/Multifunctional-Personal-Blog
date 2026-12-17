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
  const result=require('../scripts/city-shuttle-ring-lap.cjs').lap(ground());
  assert.equal(result.rounds,1);
  t.diagnostic(JSON.stringify(result));
});

test('the north fork joins at grade across its entire width and both incoming car lanes',t=>{
  const N=require('../scripts/city-shuttle-north-grade.cjs'),e=ground();
  const rake=N.rake(e),joins=N.joins(e);
  assert.equal(rake.probes,157605);assert.equal(rake.raised,0);assert.equal(rake.unsupported,0);
  assert.ok(rake.highest<.00001);
  assert.equal(joins.probes,9135);assert.equal(joins.failed,0);
  assert.ok(joins.maxStep<.0002&&joins.worst<.0001);
  let wheels=0,metres=0;
  for(const side of N.lanes)for(const dir of [1,-1]){
    const d=N.run(e,side,dir);
    assert.ok(!d.failure,JSON.stringify(d));assert.equal(d.wheels,d.ticks*4);
    assert.ok(d.worst<.00001);wheels+=d.wheels;metres+=d.travel;
  }
  assert.ok(wheels>84000&&metres>2640);
  t.diagnostic(JSON.stringify({rake,joins,wheels,metres}));
});

test('the fixed survey leaves marker stations, posts and parapet endpoints attached to their own deck',t=>{
  const N=require('../scripts/city-shuttle-north-grade.cjs'),G=require('../js/city-shuttle-geometry');
  const b=new G.Builder('metro');Streets.author(b);
  const q=N.fittings(b.finish());
  assert.deepEqual([q.rails,q.rims,q.medians,q.paint,q.lights,q.checks],[1201,1201,589,4444,215,15085]);
  assert.ok(q.worst<.00025);
  const profile=ring.points.filter(p=>p[0]>2360&&p[0]<2430&&p[2]<-2400);
  assert.equal(profile.length,4);assert.ok(profile.every(p=>p[1]===24));
  const original=[24.35982179582266,24.210477344329433,24.09713552378161,24.025181390298645];
  const points=ring.points.map(p=>profile.includes(p)?[p[0],original[profile.indexOf(p)],p[2]]:p);
  const before=Streets.segments({...ring,points}),after=Streets.segments(ring);
  assert.ok(Math.abs(before.length-20795.642867722425)<.0001);
  assert.ok(after.length-before.length>0&&after.length-before.length<.005);
  t.diagnostic(JSON.stringify({...q,stationDelta:after.length-before.length}));
});
