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
