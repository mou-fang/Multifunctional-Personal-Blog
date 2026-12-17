'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const B=require('../scripts/city-shuttle-road-budget.cjs');
const S=require('../js/city-shuttle-streets'),F=require('../js/city-shuttle-fabric');
const road=(id,points)=>({id,lanes:2,width:18,points}),side={id:'side',axis:'z',start:9,end:79,cross:0,width:4};

test('every full route contributes at most once, footways separately, all four thresholds independently',t=>{
  const p=B.census(),g=p.groups;
  assert.equal(p.rows.length+p.aliases.length,S.ROADS.length+F.LANES.length);
  assert.equal(new Set(p.rows.map(r=>r.id)).size,p.rows.length);
  assert.equal(g.network.routes,g.motor.routes+g.fabric.routes);
  assert.ok(g.footways.routes>0&&p.aliases.length>0);
  for(const k of ['motor','fabric']){
    const kinds=p.byKind[k];
    assert.equal(kinds.reduce((n,r)=>n+r.routes,0),g[k].routes);
    assert.ok(Math.abs(kinds.reduce((n,r)=>n+r.meters,0)-g[k].meters)<1e-6);
    assert.ok(kinds.every(r=>r.unchangedAxis+r.majority<=r.routes&&r.axisMeters+r.off<=r.meters+1e-6));
  }
  const again=B.census(S.ROADS.slice(),F.LANES.slice());
  assert.deepEqual(B.delta(p,again).network,{majority:0,meters:0,off:0,effective:0});
  t.diagnostic(JSON.stringify({key:p.sourceKey,motor:g.motor,network:g.network,aliases:p.aliases.length}));
});
test('majority, angle, count and horizontal length thresholds are all strict',()=>{
  const exact=Math.tan(Math.PI/36)*100;
  const line=dz=>B.measure(road('r',[[0,0,0],[100,200,dz]]),'motor');
  assert.equal(line(exact).off,0);
  assert.ok(line(exact+.0001).off>100);
  assert.ok(!B.measure(road('r',[[0,0,0],[3,0,4],[8,120,4]]),'motor').majority);
  const rows=Array.from({length:20},(_,i)=>({majority:i<7,meters:100,off:i<7?100:0,slope:0}));
  const edge=B.totals(rows);
  assert.equal(edge.missingRoutes,1);assert.equal(edge.strictBalance,0);assert.equal(edge.passed,false);
  rows[7].off=51;rows[7].majority=true;rows[0].off=74;rows[1].off=75;
  assert.equal(B.totals(rows).passed,false);
  rows[1].off+=.1;assert.equal(B.totals(rows).passed,true);
  rows[7].majority=false;rows[7].off=50;rows[0].off=77;
  assert.equal(B.totals(rows).passed,false);
});
test('reverse and resampled lines count once; closed loops include their return; bridges retain their elevation',()=>{
  const a=road('a',[[0,0,0],[0,0,10],[20,0,10]]);
  const b=road('b',[[20,0,10],[10,0,10],[0,0,10],[0,0,0]]);
  const elevated=road('bridge',a.points.map(([x,,z])=>[x,13,z]));
  const ring={...a,id:'ring',closed:true},reversed={...b,closed:true,id:'back',
    points:[[0,0,10],[0,0,0],[20,0,10],[10,0,10],[0,0,10]]};
  const p=B.census([a,b,elevated,ring,reversed],[side]);
  assert.deepEqual(p.aliases,[{id:'b',of:'a'},{id:'back',of:'ring'}]);
  assert.equal(p.groups.motor.routes,3);
  assert.ok(Math.abs(p.groups.motor.off-Math.hypot(10,20))<1e-6);
  assert.throws(()=>B.census([a,a],[side]));
  assert.throws(()=>B.census([a],[{...side,end:side.start}]));
});
test('realignment earns only the net gain after accounting for longer paths; deleting a road is not a gain',()=>{
  const a=B.census([road('a',[[0,0,0],[60,0,0]])],[side]);
  const b=B.census([road('a',[[0,0,0],[30,0,40],[60,0,0]])],[side]);
  const expected={majority:1,meters:40,off:100,effective:86};
  assert.deepEqual(B.delta(a,b).motor,expected);assert.deepEqual(B.delta(a,b).network,expected);
  assert.throws(()=>B.delta(a,B.census([road('b',[[0,0,0],[30,0,40]])],[side])),/route sets/);
});
