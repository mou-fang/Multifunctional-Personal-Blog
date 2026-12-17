'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Streets=require('../js/city-shuttle-streets'),Audit=require('../js/city-shuttle-city-audit');
const {physics,driveBothWays,pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');
const road=Streets.ROADS.find(r=>r.id==='wetland-east-link');
const {length,segments}=Streets.segments(road);

test('East Bank reaches the garage twice, preserving the boulevard, both turning radii and both bus lanes',t=>{
  const e=physics();
  const measured=Audit.roadAudit([road],[]).motor;
  assert.equal(measured.nonOrthogonalRoutes,1);
  assert.ok(measured.lengthShare>.60&&length>317);
  assert.equal(road.width,19);
  let wheels=0,shoulders=0;
  for(let d=.015;d<length;d+=.11){
    for(const lane of [-4.75,-2.5,0,2.5,4.75]){
      const p=Streets.sample(road,d,lane),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      for(const u of [-1.35,1.35])for(const v of [-5.48,0,5.48]){
        const x=p.x+c*u+s*v,z=p.z-s*u+c*v;
        if(z>2200)continue; // the coach turns west onto the original flood-lane approach
        const y=e.floor_height(x,z,1,1.6),mat=e.floor_material(x,z,1,1.6);
        assert.ok(Math.abs(y-.27)<.012&&mat===11,'raised wheel at '+[x,z,y,mat]);
        for(const h of [.81,1.37,2.39,3.58])
          assert.ok(e.static_space_clear(x,h,z,.18),'coach blocked at '+[x,h,z]);
        wheels++;
      }
    }
    if(d<14.1||d>length-9.6)continue;
    for(const dir of [-1,1])for(const w of [1.8,2.45,3.22]){
      const {x,z}=Streets.sample(road,d,dir*(9.5+w));
      const y=e.floor_height(x,z,1,1.6);
      assert.ok(Math.abs(y-.43)<.0009&&e.floor_material(x,z,1,1.6)===24,'walkway at '+[x,z,y]);
      assert.ok(e.static_space_clear(x,y+.61,z,.33));
      shoulders++;
    }
  }
  assert.ok(wheels>85000&&shoulders>16000);
  // The former straight line is not a second invisible driving lane.
  for(const z of [1977,2096])assert.notEqual(e.floor_material(2560,z,1,1.6),11);
  t.diagnostic(JSON.stringify({length,wheels,shoulders,off:measured.nonOrthogonalMeters}));
});

test('both raised footways reconnect to the original garage landings and opposing pavements without jumping',t=>{
  const e=physics(),{walk,report}=pedestrian(e);
  for(const side of [-1,1]){
    const point=d=>Streets.sample(road,d,side*11.9);
    const start=point(16),end=point(length-(side<0?11.5:2));
    const path=[{x:2560+side*20,z:1906},start,...segments.slice(1).map(s=>point(s.start)),end];
    if(side<0)path.push({x:2539,z:2188.5});
    assert.equal(e.reset_player(path[0].x,.41,path[0].z,0,0),1);
    for(const p of path.slice(1).concat(path.slice(0,-1).reverse()))walk(p.x,p.z);
  }
  for(const z of [1977,2096])for(const off of [-.65,0,.65]){
    assert.equal(e.reset_player(2528,.36,z+off,0,0),1);
    walk(2534.6,z+off);walk(2528,z+off);
  }
  const {distance,worstStep,frames}=report();
  assert.ok(distance>1290&&worstStep<.08);
  t.diagnostic(JSON.stringify({distance,worstStep,frames}));
});
test('a car steers, stops, steps out and reboards at both ends of East Bank',t=>{
  t.diagnostic(JSON.stringify(driveBothWays([road])));
});
