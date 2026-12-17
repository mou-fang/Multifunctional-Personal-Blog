'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Scene=require('../js/city-shuttle-scene'),G=require('../js/city-shuttle-geometry');
const Club=require('../js/city-shuttle-club'),Ground=require('../js/city-shuttle-course');
const M=require('../js/city-shuttle-moon-caddie'),Lot=require('../js/city-shuttle-moon-lot');
const E=require('../scripts/city-shuttle-clearance.cjs');
function engine(){
  const wasm=path.join(__dirname,'..',fs.readFileSync(path.join(__dirname,'../js/city-shuttle-engine-url.js'),'utf8').split('"')[1]);
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(wasm))).exports;
  const a=Scene.buildPacket().packed,s=Scene.STRIDE;
  let n=0;for(let i=17;i<a.length;i+=s)if(a[i]>.5)n++;
  const ptr=e.scene_buffer(n),solid=new Float32Array(e.memory.buffer,ptr,n*s);
  for(let i=0,j=0;i<a.length;i+=s)if(a[i+17]>.5){solid.set(a.subarray(i,i+s),j);j+=s;}
  assert.equal(e.scene_commit(n),n);return e;
}
function geo(fn){
  const b=new G.Builder('moon-test');fn(b);return b.finish().objects;
}
const extras=geo(b=>b.site('kit','kit',0,0,'',()=>Lot.art(b,Ground.heightAt)));
const box=o=>E.envelope(o.values.map(Math.fround));
const tall=extras.map(o=>[o.id,box(o)]).filter(([,v])=>v[5]-v[4]>.12);
const overlap=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]&&a[4]<b[5]&&b[4]<a[5];
const tee=[1495.5,2523.35],west=[1501.1,2520.53],south=[1503.8,2518.75],east=[1516.6,2521.45];
function walk(e,p){
  let m=0;
  const a=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  const d=Math.hypot(p.x-a[0],p.z-a[2]);
  for(let n=0;n<1150;n++){
    const x=a[0],z=a[2],y=a[1],yaw=a[3],r=Math.hypot(p.x-x,p.z-z);
    if(r<=.100)return m;
    const delta=Math.atan2(p.x-x,z-p.z)-yaw;
    e.player_tick(1/60,r>.32?17:1,Math.atan2(Math.sin(delta),Math.cos(delta))*60/1.7,0);
    m+=Math.hypot(a[0]-x,a[2]-z);
    assert.ok(Math.abs(y-a[1])<.22);
  }
  assert.fail(JSON.stringify({p,d,m,actual:[...a].slice(0,4)}));
}
const xy=p=>Array.isArray(p)?{x:p[0],z:p[1]}:p;
test('registered shallow-bay site remains the original borrow spot and all new points are native, same-level walkable',()=>{
  const e=engine(),s=Scene.PLAYER_SPAWNS.find(p=>p.id===M.ARRIVAL_ID);
  assert.equal(s.id,'shallow-bay-putt');
  assert.ok(Scene.PLAYER_SPAWNS.every(p=>p.id!==M.ID));
  assert.ok(Club.PLAY_STATIONS.some(p=>p.spawn.id===s.id&&p.hole==='practice'));
  const floor=(x,z)=>e.floor_height(x,z,4.7,2.5);
  assert.equal(e.reset_player(s.x,s.y,s.z,s.yaw,s.pitch),1);
  const q=M.N,steps=[tee,q.tee,west,q.signal,q.pickup,south,q.repair,south,[1510.2,2518.99],east,q.end,q.exhibit,[1517.05,2519.45],q.end,east,[1511,2521.94],q.signal,west,q.tee,tee,s];
  let total=0;for(const p of steps)total+=walk(e,xy(p));
  assert.ok(total>70&&total<125,total);
  for(const p of Object.values(q)){
    const y=floor(p.x,p.z);
    assert.ok(Math.abs(y-p.y)<.22,JSON.stringify({p,y}));
    for(const dy of [.49,.82,1.43])assert.equal(e.static_space_clear(p.x,y+dy,p.z,.270),1);
    const post=[p.x-.24,p.z-.24,p.x+.24,p.z+.24,y+.17,y+1.59];
    for(const [id,a] of tall)assert.ok(!overlap(post,a),JSON.stringify({id,p}));
  }
  for(const k of M.PROFILE.keys())for(const wet of [false,true]){
    const shot=M.launch(k,M.PROFILE[k].target,wet);
    for(let i=0;i<80;i++){
      const p=M.sample(shot,shot.plane*i/80);
      assert.equal(e.static_space_clear(p.x,p.y,p.z,.034),1,JSON.stringify({k,wet,p}));
    }
  }
});
test('real authored cart and lamp envelopes stay separate from every opposing fixture for a lap in both directions',()=>{
  const g=new G.Builder('court');g.site('court','court',0,0,'',()=>Lot.art(g,Ground.heightAt));
  const floor=(x,z)=>Ground.heightAt(x,z);
  assert.ok(extras.length>39&&extras.length<60);
  assert.ok(extras.every(o=>o.values[17]===0));
  let max=0,prior=null;
  for(let i=0;i<=550;i++){
    const c=M.cartAt(M.routeLength*i/550,floor);
    if(prior)max=Math.max(max,Math.abs(prior-c.yaw));
    if(prior)assert.ok(Math.abs(Math.atan2(Math.sin(c.yaw-prior),Math.cos(c.yaw-prior)))<.095);
    prior=c.yaw;
    for(const reverse of [false,true]){
      const pose={...c,yaw:c.yaw+(reverse?Math.PI:0)};
      const world={phase:'cart',age:i/550,cart:pose,attached:!reverse};
      const draw=geo(b=>Lot.draw(b,[],{takeSounds:()=>[],world:()=>world},[1503,4,2521],0,false,null,null,floor));
      for(const part of draw.filter(o=>o.id.includes('moon-cart-')||o.id.includes('moon-wheel-carried'))){
        const a=box(part);
        for(const [id,b] of tall)assert.ok(!overlap(a,b),JSON.stringify({pose,part:part.id,id,i}));
      }
      const x=pose.x-Math.sin(pose.yaw)*1.38,z=pose.z-Math.cos(pose.yaw)*1.38,y=floor(x,z);
      for(const [id,a] of tall)assert.ok(!overlap([x-.22,z-.22,x+.22,z+.22,y+.05,y+1.6],a),JSON.stringify({id,i,x,z}));
    }
  }
  assert.ok(max>0);
});
test('an actual attached globe remains on the supporting cart and return result shows two different resident story variants',()=>{
  const e=M.cartAt(M.stopLength,Ground.heightAt);
  const b=geo(g=>Lot.draw(g,[],{takeSounds:()=>[],world:()=>({phase:'park',cart:e,attached:true})},[1504,3,2522],1,false,null,null,Ground.heightAt));
  assert.ok(b.some(p=>p.id.includes('moon-wheel-carried-glass')));
  const a=geo(g=>Lot.draw(g,[],{takeSounds:()=>[],world:()=>({phase:'revisit',kind:'repair'})},[1504,3,2522],1,false,null,null,Ground.heightAt));
  const c=geo(g=>Lot.draw(g,[],{takeSounds:()=>[],world:()=>({phase:'revisit',kind:'exhibit'})},[1504,3,2522],1,false,null,null,Ground.heightAt));
  assert.ok(!a.some(p=>p.id.includes('moon-kept-shell'))&&c.some(p=>p.id.includes('moon-kept-shell-cork-ball')));
});
