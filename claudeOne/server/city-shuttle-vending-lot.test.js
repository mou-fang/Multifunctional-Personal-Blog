'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const V=require('../js/city-shuttle-vending'),Lot=require('../js/city-shuttle-vending-lot'),G=require('../js/city-shuttle-geometry');
const A=require('../js/city-shuttle-actors'),C=require('../scripts/city-shuttle-clearance.cjs');
const Scene=require('../js/city-shuttle-scene');
const pos=(p)=>({x:p[0],z:p[1]}),box=o=>C.envelope(o.values.map(Math.fround));
function packet(){
  const wasm=path.join(__dirname,'..',fs.readFileSync(path.join(__dirname,'../js/city-shuttle-engine-url.js'),'utf8').split('"')[1]);
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(wasm))).exports;
  const s=Scene.buildPacket(),a=s.packed,step=Scene.STRIDE;
  let n=0;for(let i=17;i<a.length;i+=step)if(a[i]>.5)n++;
  const ptr=e.scene_buffer(n),solid=new Float32Array(e.memory.buffer,ptr,n*step);
  for(let i=0,j=0;i<a.length;i+=step)if(a[i+17]>.5){solid.set(a.subarray(i,i+step),j);j+=step;}
  assert.equal(e.scene_commit(n),n);
  return e;
}
function walk(e,d,cap=1800){
  const p=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let meters=0;
  for(let n=0;n<cap;n++){
    const [x,,z,yaw]=p(),r=Math.hypot(x-d.x,z-d.z);
    if(r<.102)return meters;
    const err=Math.atan2(d.x-x,z-d.z)-yaw;
    e.player_tick(1/60,r>.27?17:1,Math.atan2(Math.sin(err),Math.cos(err))*60/1.7,0);
    const [a,,b]=p();meters+=Math.hypot(x-a,z-b);
  }
  assert.fail(JSON.stringify({d,at:[...p()].slice(0,4),meters}));
}
function draw(g,eye=[1024,2,1678],time=1,reduced=false){
  const b=new G.Builder('test'),audio=[];
  const n=Lot.draw(b,audio,g,eye,time,reduced,A,null);
  return {n,audio,prefix:b.finish()};
}
test('original entrance continuously reaches the old red machine and all six standing points on live WASM',()=>{
  const e=packet(),spawn=Scene.PLAYER_SPAWNS.find(p=>p.id===V.ARRIVAL_ID);
  assert.ok(spawn&&!Scene.PLAYER_SPAWNS.some(p=>p.id===V.ID));
  e.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch);
  const meters=V.ACCESS.reduce((sum,p)=>sum+walk(e,pos(p)),0);
  assert.ok(meters>337&&meters<341,meters);
  const points=[...Object.values(V.SITES),...V.CANS.map(c=>c.at)];
  for(const q of points){
    assert.ok(Math.abs(e.floor_height(q.x,q.z,1.07,1.5)-V.Y)<.0001);
    assert.equal(e.floor_material(q.x,q.z,1.07,1.5),2);
    for(const dy of [.50,.9,1.5])assert.equal(e.static_space_clear(q.x,q.y+dy,q.z,.28),1,JSON.stringify(q));
    assert.ok(walk(e,{x:1025.71,z:1678.83})<8);
    assert.ok(walk(e,q)<9);
  }
  for(const wet of [false,true])for(const can of V.CANS)for(let u=0;u<=100;u++){
    const p=V.shape(can,can.span*(wet?1.27:1)*u/100,wet);
    assert.equal(e.static_space_clear(p.x,p.y,p.z,.060),1,JSON.stringify({u,p,can:can.id}));
  }
});
test('actual packed rolls stay above the ground and settle onto it on all six trajectories',()=>{
  for(const wet of [false,true])for(const can of V.CANS)for(let u=28;u<=100;u++){
    const p=V.shape(can,can.span*(wet?1.27:1)*u/100,wet);
    const b=new G.Builder('test');b.site('roll','roll',0,0,'',()=>Lot.can(b,'can',p,can.ink,p.angle));
    const o=b.finish().objects;
    assert.equal(o.length,5);
    for(const g of o)assert.ok(box(g)[4]>=V.Y-.0012,JSON.stringify({id:g.id,bottom:box(g)[4],u}));
    if(u===100){
      assert.ok(Math.abs(Math.min(...o.map(g=>box(g)[4]))-V.Y)<.001);
      assert.ok(p.stopped);
    }
  }
});
test('original mouth trim is open, dry and wet geometry differ, and town ambience uses actual 3D one-shots',()=>{
  const b=new G.Builder('test');b.site('trim','trim',0,0,'',()=>Lot.staticArt(b));
  const objects=b.finish().objects;
  const by=id=>objects.find(o=>o.id.endsWith('/vending-13-'+id));
  for(const id of ['bezel','slot-cheek--1','slot-cheek-1','slot-sill','catch-rim','pulse-pole','print-cantilever'])assert.ok(by(id),id);
  assert.ok(Math.abs(box(by('pulse-pole'))[4]-V.Y)<.001);
  assert.ok(box(by('print-cantilever'))[2]>1024.7);
  assert.ok(objects.every(o=>o.values[17]===0));
  for(const rain of [0,.8]){
    const g=V.create({seed:8}),target=V.SITES.repair;
    g.update(target,0,rain);
    assert.equal(g.view(),null);
    for(let i=0;i<370&&g.world().phase!=='omen';i++)g.update(target,.1,rain);
    assert.equal(g.world().phase,'omen');
    const result=draw(g);
    assert.equal(result.audio.length,1);
    assert.equal(result.audio[0].kind,rain?'puddle-step':'browse-bell');
    assert.deepEqual([result.audio[0].x,result.audio[0].z],[V.MACHINE.x,V.MACHINE.z]);
    assert.equal(result.audio[0].oneShot,true);
    const ids=result.prefix.objects.map(o=>o.id),count=s=>ids.filter(id=>id.includes(s)).length;
    assert.equal(count('rain-dot'),rain?3:0);
    assert.equal(count('stray-ticket'),rain?0:1);
    g.update(target,.1,rain);draw(g,[200,2,200]);
  }
});
