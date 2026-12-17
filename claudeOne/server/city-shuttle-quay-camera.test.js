'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../scripts/city-shuttle-clearance.cjs'),P=require('../scripts/city-shuttle-quay-camera.cjs');
function prop(id,x,y,z,w,h,d,solid=1){
  const v=new Float32Array(26);v.set([x,y,z,w,h,d]);v[17]=solid;
  return {id:P.OWNER+'/'+id,v};
}
test('check the complete lens interval, not just the centre ray or the chosen second',()=>{
  const target=[2753,-1526,2763,-1514,8.5,45.5];
  assert.ok(P.beam([2757,-1585,2758,-1583,7,10],P.EYES,target));
  assert.ok(P.beam([2762,-1532,2764,-1528,40,44],P.EYES,target));
  assert.equal(P.beam([2752,-1585,2759,-1515,64,70],P.EYES,target),null);
  assert.equal(P.beam([2754,-1668,2763,-1663,1,40],P.EYES,target),null);
  assert.throws(()=>P.sight([{id:'upright',a:[2754,-1650,2756,-1649,0,3]}]),/obstruction/);
});
test('the entire east entry stays open and only low non-solid scuffs may use the shooting strip',()=>{
  P.check(prop('shelter',2777,1.25,-1642,1,.85,1));
  P.check(prop('footprint-1--1',2753.1,.367,-1649,.07,.0035,.15,0));
  assert.throws(()=>P.check(prop('footprint-1--1',2753.1,.367,-1649,.07,.0035,.15)),/axis/);
  assert.throws(()=>P.check(prop('guide-cyan-1',2753.1,2,-1649,.07,.0035,.15,0)),/axis/);
  assert.throws(()=>P.check(prop('tent',2758.1,2.88,-1645,.4,.12,3)),/axis/);
  assert.throws(()=>P.check(prop('eave',2788.2,3.55,-1652,.5,.15,.7)),/gate/);
  assert.throws(()=>P.check(prop('roof',2776,3.82,-1642,1,.2,1)),/outside/);
});
test('native access from the old lamp yard, safe view of the original hoist and an honest rescan',t=>{
  const r=P.inspect();
  assert.ok(C.inside(P.PRIOR,P.FRAME));
  assert.equal(r.count,null);assert.equal(r.walk.worstStep,0);
  assert.ok(r.walk.distance>1675&&r.walk.frames>45000&&r.view.clearance>11);
  assert.ok(r.accessPoints.AISLE===3360&&r.accessPoints.SOUTH>2000&&r.accessPoints.EAST>500);
  if(!r.added){
    assert.equal(r.priorOnly,33856);assert.equal(r.occupied,false);
    assert.ok(r.remaining.some(q=>q.side>91.23));
  }else{
    assert.equal(r.priorOnly,null);assert.ok(r.occupied);
    assert.ok(!r.remaining.some(q=>q.side>91.23));
  }
  for(const [i,q] of r.remaining.entries()){
    assert.ok(C.inside(P.PRIOR,q.rect)&&q.side>15&&q.points>900);
    assert.ok(!r.remaining.slice(i+1).some(t=>C.overlap(q.rect,t.rect)));
  }
  t.diagnostic(JSON.stringify({...r,remaining:r.remaining.length,largest:r.remaining[0]}));
});
