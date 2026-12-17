'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const N=require('../scripts/city-shuttle-quay-north.cjs'),C=require('../scripts/city-shuttle-clearance.cjs');
const X=require('../scripts/city-shuttle-quay-voids.cjs');
function box(x,z,{y=1,w=.1,d=.1,h=.1,yaw=0,solid=true}={}){
  const v=new Float32Array(26);v.set([x,y,z,w,h,d,yaw]);v[17]=+solid;
  return {id:'trial',v,a:C.envelope(v)};
}
test('the north apron is a taper, not the rectangular extent of its corner points',()=>{
  const m=14/62,z=-1410,x=2767+(z+1429)*m-.5;
  const parallel=box(x,z,{yaw:Math.atan(m),d:9});
  assert.ok(parallel.a[2]>2767+(parallel.a[1]+1429)*m,'the enclosing box alone would reject this beam');
  N.check(parallel);
  assert.throws(()=>N.check(box(x,z,{yaw:-Math.atan(m),d:9})),/outside trapezoid/);
  assert.throws(()=>N.check(box(2773,-1412,{solid:false})),/outside trapezoid/);
  assert.throws(()=>N.check(box(2741,-1410,{h:1,y:3.01})),/above sight/);
  const v=new Float32Array(26);v[16]=3;v.set([2760,1,-1428,2767,1,-1428,2766,1,-1420]);
  N.check({id:'sail',v,a:C.envelope(v)});
  v[3]+=1;assert.throws(()=>N.check({id:'sail',v,a:C.envelope(v)}),/outside trapezoid/);
});
test('the south entrance, cross aisle and viewing axis keep separate clearances',()=>{
  assert.throws(()=>N.check(box(2753,-1414,{solid:false,y:3.42})),/spine/);
  assert.throws(()=>N.check(box(2740,-1384)),/cross/);
  assert.throws(()=>N.check(box(2765,-1372,{y:3.15})),/entry/);
  N.check(box(2765,-1372,{y:3.42}));
  N.check(box(2754,-1383,{y:.372,h:.01,solid:false}));
  assert.throws(()=>N.check(box(2754,-1383,{y:.372,h:.01,solid:true})),/spine/);
});
test('the north work apron retains both hoist sightlines and continuous WASM access around the old tug',t=>{
  const p=N.inspect();
  assert.ok(C.inside(X.NORTH,p.frame));
  assert.ok(p.sight.distance>5.68&&p.sight.floorRay>4.018&&p.sight.hoistClearance>=85);
  assert.ok(p.road.approachToTug>3.08&&p.road.betweenReserves>=18);
  assert.ok(p.old.clearances.ring.distance>16&&p.old.clearances.crane.distance>25.99);
  assert.ok(p.old.clearances.sea.distance>=29);
  assert.equal(p.open.reduce((n,[,count])=>n+count,0),3394);
  assert.ok(p.walk.approach.distance>232&&p.walk.total.distance>977&&p.walk.total.worstStep===0);
  const h=p.handoff;
  assert.deepEqual(h.overlaps,['spine','cross']);assert.deepEqual(h.reservations,[]);
  assert.ok(h.side>15.62&&h.side<15.63&&h.paint===44&&h.inside>0&&h.points===1089);
  assert.equal(h.excludedArea,0);assert.equal(h.shifts.length,2);
  t.diagnostic(JSON.stringify(h));
  t.diagnostic(JSON.stringify({key:p.worldKey,added:p.old.added,sight:p.sight,road:p.road,walk:p.walk}));
});

test('real crossing activity does not turn the open square or its paint into a prop',()=>{
  const a=box(2751,-1384,{solid:false,y:.365,h:.005,d:1,w:.04});
  a.id=N.OWNER+'/cross-print-0-2';a.v[10]=2;
  assert.ok(N.guide(a));
  for(const [k,v] of [[17,1],[4,.2],[10,3],[24,.1],[3,.4]]){
    const row=a.v.slice();row[k]=v;
    assert.ok(!N.guide({...a,v:row,a:C.envelope(row)}));
  }
  assert.ok(!N.guide({...a,id:N.OWNER+'/cable-1'}));
  assert.ok(!N.guide({...a,id:'elsewhere/cross-print-0-2'}));
});
