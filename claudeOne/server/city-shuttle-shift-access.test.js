'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../scripts/city-shuttle-shift-access.cjs');
const C=require('../scripts/city-shuttle-clearance.cjs'),N=require('../scripts/city-shuttle-quay-north.cjs');
function item(x,y,z,w,h,d,yaw=0){
  const v=new Float32Array(26);v.set([x,y,z,w,h,d,yaw]);v[17]=1;
  return {id:'test',v};
}
test('the seaward work strip is contained in the old opening, not the existing apron reserve',()=>{
  assert.ok(C.inside(P.PRIOR,P.LOT)&&!C.overlap(P.LOT,N.FRAME));
  P.check(item(2805.65,1.2,-1412,.69,.6,.7));
  assert.throws(()=>P.check(item(2802,3.5,-1414,1,.1,.3)),/aisle/);
  assert.throws(()=>P.check(item(2806,3.72,-1417,.3,.12,.3)),/outside/);
  assert.throws(()=>P.check(item(2806,1,-1440,.5,.1,1.7,.35)),/outside/);
  assert.throws(()=>P.check(item(2798.72,1,-1410,.3,.1,.2)),/outside/);
});
test('both approaches stay open; remeasure all current meshes, retaining real uncovered land',t=>{
  const p=P.inspect();
  assert.equal(p.aisle,1211);assert.equal(p.count,null);
  assert.ok(p.near.sight>11&&p.near.east>2.79&&p.near.fishing>197);
  assert.ok(p.walk.frames>15000&&p.walk.worstStep===0);
  if(!p.added){
    assert.equal(p.priorOnly,7225);assert.equal(p.occupied,false);
    assert.ok(p.remaining.some(v=>C.inside(v.rect,P.PRIOR)));
  }else{
    assert.equal(p.priorOnly,null);assert.ok(p.occupied);
    assert.ok(!p.remaining.some(v=>C.inside(v.rect,P.PRIOR)));
  }
  for(const [i,r] of p.remaining.entries()){
    assert.ok(r.side>15&&r.points>900);
    assert.ok(!p.remaining.slice(i+1).some(q=>C.overlap(q.rect,r.rect)));
  }
  t.diagnostic(JSON.stringify({...p,remaining:p.remaining.length,largest:p.remaining[0]||null}));
});
