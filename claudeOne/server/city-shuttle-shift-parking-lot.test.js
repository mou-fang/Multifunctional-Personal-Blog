"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const P=require("../js/city-shuttle-shift-parking"),L=require("../js/city-shuttle-shift-parking-lot"),
  G=require("../js/city-shuttle-geometry"),C=require("../scripts/city-shuttle-clearance.cjs");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const {Y,ISLAND,BAYS,AISLE}=P,b=new G.Builder(P.PREFIX);
b.site("old-quay-sample","existing apron",0,0,"",()=>b.part("asphalt",2154,.18,-893.5,78,.36,48,"asphalt",{material:2}));
L.author(b);
const s=b.finish(),e=loadPhysics(s),world=s.objects.map((o,i)=>({...o,v:s.packed.subarray(i*26,(i+1)*26)}));
const lots=world.filter(r=>r.owner!==P.PREFIX+"/old-quay-sample");
const find=id=>world.find(o=>o.id===id),projection=o=>C.envelope(o.v);
function floorAt(x,z,above=1.2){return e.floor_height(x,z,above,1.8);}
test("six stationary bodies and 24 actual supported wheels adjacent to both separate curbs", t=>{
  assert.equal(lots.length,719);
  const groups=s.sites.filter(q=>q.kind==="lot-parked-car"),seen=new Set(),gaps=[];
  const carComponent=/\/(?:parked-|parked)/;
  assert.equal(groups.length,6);
  for(const q of BAYS){
    const group=groups.find(r=>r.id===P.PREFIX+"/parked-"+q.id);
    assert.ok(group);
    const item=group.streetObjects[0];
    assert.equal(item.kind,"lot-parked-car");assert.equal(item.placement,"lot");assert.equal(item.stationary,true);
    assert.equal(item.floorRef,P.FLOOR);assert.equal(item.curbRef,q.curbRef);assert.equal(item.side,q.side);
    assert.equal(item.instanceRefs.length,78);
    const parts=item.instanceRefs.map(id=>{
      assert.ok(!seen.has(id));seen.add(id);
      const row=find(id);assert.ok(row&&row.owner===group.id,id);return row;
    });
    assert.equal(parts.filter(o=>o.id.endsWith("chassis")&&o.v[17]===1).length,1);
    assert.ok(parts.find(o=>o.id.endsWith("attached-park-pass")));
    assert.ok(!parts.some(o=>/driver(?!-wiper)/.test(o.id)));
    const curb=projection(find(item.curbRef)),tyres=parts.filter(o=>o.id.endsWith("rubber"));
    assert.equal(tyres.length,4);
    const checked=[];
    for(const tyre of tyres){
      const a=projection(tyre),[x,,z]=tyre.v;
      assert.equal(tyre.v[17],1);
      assert.ok(Math.abs(a[4]-Y)<.00004,tyre.id);assert.ok(Math.abs(floorAt(x,z,Y+.075)-Y)<.00003);
      assert.ok(a[1]>curb[1]&&a[3]<curb[3]);
      const gap=q.side>0?a[0]-curb[2]:curb[0]-a[2];
      assert.ok(gap>.18,tyre.id);checked.push(gap);
    }
    assert.equal(checked.filter(x=>x<.42).length,2,q.id);
    assert.equal(e.static_space_clear(q.x,Y+.18,q.z,.21),0,q.id);
    gaps.push(checked);
  }
  assert.equal(seen.size,468);assert.equal(lots.filter(p=>carComponent.test(p.id)).length,468);
  let maximum=0,solids=0;
  for(const q of lots){
    const a=projection(q);assert.ok(C.inside(BOUNDS,a),q.id);maximum=Math.max(maximum,a[5]);
    if(q.v[17]){assert.ok(!C.overlap(AISLE,a),q.id);solids++;}
  }
  assert.ok(maximum<3.51);
  t.diagnostic(JSON.stringify({parked:groups.length,tires:24,componentSlots:seen.size,total:lots.length,solids,maximum,gaps}));
});
const {BOUNDS}=P;
function walker(){
  const state=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let distance=0,frames=0,raise=0;
  return {start(p){assert.equal(e.reset_player(p[0],floorAt(...p),p[1],0,0),1);},
    to(x,z){
      let last=999;
      for(let i=0;i<1450;i++){
        const [px,py,pz,yaw]=state,d=Math.hypot(px-x,pz-z);
        if(d<.035)return;
        const angle=Math.atan2(x-px,pz-z)-yaw,dt=Math.min(1/60,d/2.12);
        e.player_tick(dt,1,Math.atan2(Math.sin(angle),Math.cos(angle))/(1.7*dt),0);
        const movement=Math.hypot(state[0]-px,state[2]-pz);
        assert.ok(movement<.055&&state[1]>.345&&state[1]<.548,[px,py,pz,movement]);
        if(i>5)assert.ok(movement>.005&&d<=last+.004,[x,z,state[0],state[2],d,movement]);
        distance+=movement;raise=Math.max(raise,Math.abs(state[1]-py));frames++;last=d;
      }
      assert.fail("blocked walking to "+[x,z]);
    },report:()=>({distance,frames,raise})};
}
test("native sidewalk entry, ramps, islands and the untouched centre stay open with all six cars",t=>{
  const routes=[];
  for(const side of [-.19,0,.19]){
    const r=L.WALK.map(([x,z])=>[x+side,z]),w=walker();
    w.start(r[0]);for(const a of r.concat(r.slice(0,-1).reverse()))w.to(...a);
    const q=w.report();assert.ok(q.distance>150&&q.raise<.026,JSON.stringify(q));routes.push(q);
  }
  let clear=0;
  for(let x=AISLE[0]+.32;x<AISLE[2]-.3;x+=.4)for(let z=BOUNDS[1]+.32;z<BOUNDS[3]-.31;z+=.42){
    assert.ok(Math.abs(floorAt(x,z)-Y)<.00003);
    for(const h of [.3,.75,1.15,1.56])assert.equal(e.static_space_clear(x,Y+h,z,.26),1,[x,z,h]);
    clear++;
  }
  for(const c of [P.BOARD,...P.CREW.map(q=>q.spot),...BAYS.map(q=>q.board)]){
    assert.ok(Math.abs(floorAt(c.x,c.z)-ISLAND)<.0001,[c.id,c.x,c.z,floorAt(c.x,c.z)]);
    for(const h of [.29,.66,1.09,1.53])assert.equal(e.static_space_clear(c.x,ISLAND+h,c.z,.24),1,[c.id,h]);
  }
  const eyes=BAYS.map(q=>e.static_camera_distance(q.board.x,ISLAND+.91,q.board.z,q.lens.x,q.lens.y,q.lens.z));
  assert.ok(eyes.every(y=>y>.99));
  t.diagnostic(JSON.stringify({routes,clear,eyes}));
});
