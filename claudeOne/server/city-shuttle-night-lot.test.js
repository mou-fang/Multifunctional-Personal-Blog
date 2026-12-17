"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const path=require("node:path"),fs=require("node:fs"),root=path.join(__dirname,"..");
const S=require("../js/city-shuttle-scene"),N=require("../js/city-shuttle-night-lot");
const C=require("../scripts/city-shuttle-clearance.cjs"),R=require("../js/city-shuttle-rail-world");
const s=S.build({render:true}),lot=s.sites.find(v=>v.id===N.SPAWN.siteId);
const objects=s.objects.filter(o=>o.owner===lot.id);
const wasm=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root,wasm)))).exports;
const solids=require("../scripts/city-shuttle-audit-physics.cjs").upload(e,s);
const envelope=o=>C.envelope(new Float32Array(o.values));
const clear=(a,b)=>e.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98;
const {PT:P,NODES:n}=N;

test("the old business court, promenade and CBD stair remain intact; all new addresses are on the old paving",t=>{
  assert.equal(S.PLAYER_SPAWNS.filter(p=>p.id===N.SPAWN.id).length,1);
  assert.equal(s.sites.filter(v=>v.id===N.SPAWN.siteId).length,1);
  const surface=s.objects.find(o=>o.id==="metro/block-culture-south-business/business-court");
  assert.ok(C.inside(envelope(surface),N.BOUNDS));
  assert.ok(Math.abs(envelope(surface)[5]-N.F)<.001);
  const old=s.objects.filter(o=>o.owner!==lot.id&&C.overlap(N.BOUNDS,envelope(o))&&envelope(o)[5]>.361);
  for(const o of objects){
    const a=envelope(o);
    assert.ok(C.inside(N.BOUNDS,a),o.id);
    for(const q of old){
      const b=envelope(q);
      assert.ok(!C.overlap(a,b)||b[4]>=a[5]||a[4]>=b[5],o.id+" overlaps "+q.id);
    }
  }
  const refs=new Set(objects.map(r=>r.id)),ids=new Set();
  for(const prop of lot.streetObjects){
    assert.ok(prop.instanceRefs.length>0&&prop.render==="native-webgl2-instanced");
    for(const ref of prop.instanceRefs){
      assert.ok(refs.has(ref)&&!ids.has(ref));ids.add(ref);
    }
  }
  for(const [x,z] of N.TABLES)for(const [u,v] of N.STOOLS){
    const p=P(x+u,z+v);assert.equal(e.static_space_clear(p.x,p.y+1.18,p.z,.242),1,"buried seat "+[x,z,u,v]);
  }
  const posters=objects.filter(o=>o.values[10]===55),blades=objects.filter(o=>o.values[10]===56);
  assert.ok(posters.length>=24&&blades.length>24);
  for(const o of [...posters,...blades])assert.ok(o.values[18]>=0&&o.values[18]<N.labels);
  t.diagnostic(JSON.stringify({scene:s.objects.length,solids,added:objects.length,props:lot.streetObjects.filter(r=>r.kind==="street-prop").length,
    solid:objects.filter(o=>o.values[17]).length,posters:posters.length,blades:new Set(blades.map(o=>o.id.split("-char")[0])).size}));
});

test("one perpendicular blade per set of brackets, attached to a real wall at both heights",()=>{
  const labels=lot.streetObjects.filter(p=>p.kind==="sign");
  assert.equal(labels.length,8);
  for(const s of labels){
    const {normal:[nx,nz],wall:[x,z],projection,instanceRefs:refs}=s;
    const id=s.id;
    assert.equal(s.mount,"projecting");
    assert.ok(Math.abs(nx*nx+nz*nz-1)<.0001);
    assert.equal(refs.filter(r=>r.startsWith(id+"-arm")).length,2);
    const panel=envelope(objects.find(o=>o.id===id+"-loop"));
    const tip=Math.max(nx*(panel[0]-x),nx*(panel[2]-x))+Math.max(nz*(panel[1]-z),nz*(panel[3]-z));
    assert.ok(Math.abs(tip-projection)<.001,id);
    for(const h of [4.53,7.2]){
      assert.equal(e.static_space_clear(x-.16*nx,N.F+h,z-.16*nz,.04),0,id+" wall");
      assert.equal(e.static_space_clear(x+.22*nx,N.F+h,z+.22*nz,.04),0,id+" bracket");
    }
  }
});

test("six distinct cues require line of sight and the correct floor",()=>{
  for(const [id,p] of Object.entries(n)){
    assert.equal(e.reset_player(p.x,p.y,p.z,0,0),1,id);
    assert.ok(Math.abs(e.floor_height(p.x,p.z,p.y+.18,.83)-p.y)<.001,id);
    assert.equal(N.nearby(p,clear),id);
    assert.equal(N.nearby(p,()=>false),"");
    assert.equal(N.nearby({...p,y:p.y+1},clear),"");
  }
  assert.equal(N.nearby({...n.balcony,y:N.F},clear),"");
  assert.equal(N.nearby(null,clear),"");
});

test("walk both directions between the metro platform, six cues, tea lane, original office alley and ramp without a reset at waypoints",t=>{
  let count=0,dist=0;
  const state=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  function run([start,...points]){
    assert.equal(e.reset_player(start.x,start.y,start.z,0,0),1);
    for(const q of points){
      let [x,y,z,yaw]=state(),max=Math.ceil(Math.hypot(q.x-x,q.z-z)*55+72);
      for(let tick=0;tick<max;tick++){
        [x,y,z,yaw]=state();
        if(Math.hypot(q.x-x,q.z-z)<.068)break;
        const a=Math.atan2(q.x-x,z-q.z)-yaw;
        e.player_tick(1/60,1,Math.atan2(Math.sin(a),Math.cos(a))*60/1.7,0);
        count++;dist+=Math.hypot(state()[0]-x,state()[2]-z);
      }
      assert.ok(Math.hypot(q.x-x,q.z-z)<.085,"blocked at "+[x,y,z]+" heading for "+[q.x,q.y,q.z]);
      if(q.name&&q!==N.SPAWN)assert.ok(N.nearby({x,y,z},clear),q.name);
    }
  }
  const approach=[...R.access("cbd"),P(97,-29),P(29,-29),P(28,-12),N.SPAWN,n.screen];
  const route=[n.screen,P(-2,-7),P(1,-4),n.dance,n.ring,P(14,7),P(10.8,16),n.balcony,P(17,22.6),P(35,23.75),P(80,23.75)];
  const lane=[n.dance,P(5,3),P(1.6,8.5),P(1.4,12.8),n.mic,P(-3.5,7.6),P(-9.15,7.6),P(-9.15,10.4),
    n.tea,P(-13.4,18),P(-19,18),P(-20.3,6),P(-20.5,-6),P(-17,-8.25),P(-6,-8.25),n.screen];
  for(const p of [approach,route,lane]){run(p);run(p.slice().reverse());}
  assert.ok(dist>855);
  t.diagnostic(JSON.stringify({steps:count,metres:+dist.toFixed(3)}));
});

test("holding forward from the new entry passes the dance circle and reaches the marquee with no camera correction",()=>{
  const p=N.SPAWN;
  for(const flags of [1,17]){
    assert.equal(e.reset_player(p.x,p.y,p.z,p.yaw,p.pitch),1);
    const trace=[];
    let nearest=Infinity;
    for(let i=0;i<1300;i++){
      e.player_tick(1/60,flags,0,0);
      const [x,y,z]=new Float32Array(e.memory.buffer,e.state_ptr(),3);
      const at=N.nearby({x,y,z},clear);
      nearest=Math.min(nearest,Math.hypot(x-n.screen.x,z-n.screen.z));
      if(at&&trace.at(-1)!==at)trace.push(at);
      if(nearest<.09)break;
    }
    assert.deepEqual(trace,["dance","screen"]);
    assert.ok(nearest<.09,"screen miss "+nearest);
  }
});
