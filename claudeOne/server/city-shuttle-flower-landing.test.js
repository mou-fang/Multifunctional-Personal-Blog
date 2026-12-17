'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene'),T=require('../scripts/city-shuttle-flower-inlets.cjs');
const F=require('../scripts/city-shuttle-flower-landing.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {upload}=require('../scripts/city-shuttle-audit-physics.cjs');
const scene=Scene.build({render:true}),moves=Object.values(F.lanes),engine=loadPhysics(scene);
function physics(s){upload(engine,s);return engine;}
test('original plate blocks the east arm and both original transverse slabs take real car and coach wheels',t=>{
  const original=F.legacy(scene),e=physics(original),cars=T.cars(e,moves),os=T.candidates(original);
  const misses=cars.filter(q=>q.blocked);
  assert.equal(cars.length,24);assert.equal(misses.length,12);
  const east=[F.lanes.cross,F.lanes.northEast,F.lanes.southEast];
  let direct=0;
  for(const q of cars){
    assert.equal(q.blocked,east.includes(q.name));
    if(!q.blocked)assert.ok(q.reboard&&q.nonRoad.length>0);
    if(east.includes(q.name)&&q.sign===-1){
      assert.deepEqual(T.source(os,q.hit),[F.GROUP+'block']);
      assert.ok(q.distance>10&&q.distance<13);direct++;
    }
    if(q.name===F.lanes.straight){
      assert.ok(q.nonRoad.some(o=>o.z<1617)&&q.nonRoad.some(o=>o.z>1643));
      assert.ok(q.nonRoad.every(p=>p.m===2&&Math.abs(p.y-.41)<.001));
    }
  }
  assert.equal(direct,6);
  const fleet=F.fleet(e);
  assert.deepEqual(fleet.map(o=>[o.id,o.count,o.nonRoad]),[
    ['flower-neighbours--1',2240,26],['flower-neighbours-1',2240,26]]);
  const walk=T.walk(e,F.through);
  assert.ok(walk.legs===12&&walk.distance>883&&walk.worst<.014);
  assert.ok(F.crossings(e,F.interior).every(p=>!p.blocked&&p.drift<.002));
  // This old narrow end-cap touch predates the cut. It cannot count
  // against a different path, or be advertised as a new open entrance.
  const originalTips=F.crossings(e,F.tips).filter(p=>p.blocked);
  assert.ok(originalTips.length>0);
  t.diagnostic(JSON.stringify({blocked:misses.length,direct,walk,originalTipContacts:originalTips.length}));
});

const J=require('../scripts/city-shuttle-junction-seams.cjs');
const arms=()=>J.catalogue(scene).filter(a=>a.id==='flower-local-cross');
const grade=(x,z)=>{
  const u=Math.abs(x-1570),v=Math.abs(z-1630);
  if(Math.max(u,v)<=16.5)return .41;
  return Math.min(u,v)<=13 ? .27+Math.max(0,(21.5-Math.max(u,v))*.028) : .27;
};
function clear(q){
  const label=[q.name,q.sign,q.offset].join('/');
  assert.ok(!q.blocked&&q.reboard&&q.tick<2400&&q.distance>q.length-.65,label);
  assert.ok(q.nonRoad.length===0&&q.wheels.length===4*q.tick,label);
  for(const p of q.wheels)assert.ok(Math.abs(p.y-grade(p.x,p.z))<.0012,label+' '+[p.x,p.z,p.y]);
}
test('two 20m openings expose two original short pitched approaches, not the longitudinal through walk',t=>{
  const before=F.legacy(scene,['ramp']),e=physics(before);
  const active=arms().filter(q=>q.axis==='z');
  assert.equal(active.length,2);
  let cuts=0,walks=0;
  for(const a of active){
    const {stats:s}=J.sweep(a,e);
    assert.ok(s.worst>.139&&s.drops>=6*79);
    assert.equal(s.exposedLanes,79);cuts+=s.drops;
  }
  physics(scene);
  for(const a of active){
    assert.equal(a.run,Math.fround(5.08));
    const {stats:s}=J.sweep(a,e);
    assert.equal(s.drops+s.above+s.covered+s.voids,0);
  }
  for(const side of [-1,1]){
    const owner='metro/road-flower-cross/sidewalk-0-'+side;
    for(const [tag,l,r] of [['-before-drive-1',835.05,1560],['-after-drive',1580,1610]]){
      const index=scene.objects.findIndex(o=>o.id===owner+tag);
      assert.ok(index>=0);
      const v=scene.packed.subarray(26*index,26*index+26);
      assert.ok(v[17]===1&&v[10]===2&&v[6]===Math.fround(Math.PI/2));
      assert.ok(Math.abs(v[0]-v[5]-l)<.0001&&Math.abs(v[0]+v[5]-r)<.0001);
      assert.ok(Math.abs(v[1]+v[4]-.41)<.00001&&v[2]===1630-15*side);
    }
    // Neighbourhood Walk is unchanged all through the signal box.
    const k=scene.objects.findIndex(o=>o.id==='metro/road-flower-east-local/sidewalk-0-'+side+'-after-drive');
    assert.ok(k>=0);
    const v=scene.packed.subarray(k*26,k*26+26);
    assert.ok(v[2]-v[5]<1617&&v[2]+v[5]>1643&&v[0]===1570+side*12&&v[17]===1);
    for(let i=0;i<=800;i++){
      const x=1570+12*side,z=1610+i*.05;
      assert.ok(Math.abs(e.floor_height(x,z,1,1.6)-.41)<.0012);walks++;
    }
  }
  const vehicles=T.cars(e,[F.lanes.straight,F.lanes.westSouth,F.lanes.westNorth]);
  assert.equal(vehicles.length,12);vehicles.forEach(clear);
  const buses=F.fleet(e);
  assert.deepEqual(buses.map(b=>[b.id,b.count,b.blocked,b.nonRoad]),[
    ['flower-neighbours--1',2240,0,0],['flower-neighbours-1',2240,0,0]]);
  assert.ok(buses.every(b=>b.low>.269&&b.high<.412));
  const p=T.walk(e,F.through);assert.ok(p.legs===12&&p.distance>883&&p.worst<.014);
  t.diagnostic(JSON.stringify({shortLipDrops:cuts,walks,buses,through:p}));
});

const C=require('../scripts/city-shuttle-clearance.cjs');
const value=i=>scene.packed.subarray(26*i,26*i+26);
const bits=k=>value(scene.objects.findIndex(o=>o.id===k));
test('the old court blocks the physical east arm even with both street openings; the narrow return is necessary',()=>{
  const e=physics(F.legacy(scene,['apron']));
  const stalls=T.cars(e,[F.lanes.cross,F.lanes.northEast,F.lanes.southEast]);
  assert.equal(stalls.length,12);assert.ok(stalls.every(q=>q.blocked));
  assert.equal(e.floor_material(1591.5,1626.75,1,1.6),2);
  physics(F.legacy(scene,['return']));
  const mouths=F.crossings(e,[1609.98,1609.999],30);
  assert.equal(mouths.length,4);
  for(const p of mouths)assert.ok(p.blocked&&Math.abs(Math.abs(p.at[2]-1630)-12.6)<.07);
  physics(F.legacy(scene));
  assert.ok(F.crossings(e,F.interior,30).every(p=>!p.blocked));
});
test('full-scene matched native stride phases: lower only the two short drain crowns for walking comfort',t=>{
  // The old .47 crest with the new lowered apron can catch a step if
  // only the road meshes are loaded. Do not infer a full-map obstruction
  // from that reduced scene. Compare identical controls over real ground.
  const e=physics(F.legacy(scene,['curb']));
  const replay=()=>Array.from({length:176},(_,i)=>F.stepAcross(e,1595,1,14.5+i*.002));
  const high=replay();
  physics(scene);
  const low=replay();
  let both=0,before=0,after=0;
  for(const [i,p] of low.entries()){
    assert.ok(!p.blocked&&p.drift<.001&&p.highest<.431&&p.lowest>.269);
    after=Math.max(after,p.step);
    if(high[i].blocked)continue;
    both++;before=Math.max(before,high[i].step);
    assert.ok(p.step<high[i].step&&high[i].highest>.469);
  }
  assert.ok(both>=150&&before>.15&&after<.13);
  t.diagnostic(JSON.stringify({phases:high.length,both,priorBlocked:high.length-both,before,after}));
});
test('the eastern recess preserves the old outer edges and separate actual drains, without counting the 6% apron as asphalt',t=>{
  const e=physics(scene);
  const bounds=[[1589,1213.5,1719,1617],[1610.2,1617,1719,1643],[1589,1643,1719,2190.5]];
  for(const [i,box] of bounds.entries()){
    const v=bits(F.split[i]),a=C.envelope(v);
    assert.ok(v[16]===0&&v[17]===1&&v[10]===2&&Math.abs(v[1]+v[4]-.36)<.0001);
    assert.ok(box.every((n,j)=>Math.abs(n-a[j])<.0001));
  }
  const tri=F.split.slice(-2).map(bits);
  const p=[1608.7,.27,1617],q=[1608.7,.27,1643],r=[1610.2,.36,1643],s=[1610.2,.36,1617];
  for(const [i,xyz] of [[...p,...q,...r],[...p,...r,...s]].entries()){
    assert.ok(tri[i][16]===3&&tri[i][17]===1&&tri[i][12]===2);
    assert.deepEqual([...tri[i].slice(0,9)],xyz.map(Math.fround));
  }
  let drain=0,apron=0;
  const kerbs=scene.objects.map((o,i)=>F.curb.test(o.id)?i:null).filter(i=>i!==null);
  assert.equal(kerbs.length,2);
  const floor=(x,z)=>e.floor_height(x,z,1,1.6);
  for(const index of kerbs){
    const v=value(index),z=v[2],side=Math.sign(z-1630);
    assert.ok(v[16]===2&&v[17]===1&&v[0]===1598.5&&v[4]===11.5);
    assert.equal(v[3],Math.fround(.14));assert.equal(v[5],Math.fround(.14));
    for(let i=1;i<460;i++){
      const x=1587+i*.05,h=floor(x,z),inside=floor(x,z-.22*side),outside=floor(x,z+.22*side);
      assert.ok(Math.abs(h-.43)<.0001&&Math.abs(outside-.41)<.0001);
      if(x>=1591.6&&x<=1608.69)assert.ok(Math.abs(h-inside-.16)<.0001);
      assert.ok(Math.abs(h-outside-.02)<.0001);
      // Both pitches of the rounded, solid kerb lie below the crown.
      for(const t of [-.08,.08]){
        const y=floor(x,z+t);
        assert.ok(y<h&&y>.395&&y>=Math.min(inside,outside)-.001);
      }
      drain++;
    }
  }
  for(let i=0;i<=150;i++){
    const x=1608.7+i/100,expected=.27+.06*(x-1608.7);
    const check=z=>{
      const y=floor(x,z);
      assert.ok(Math.abs(y-expected)<.0001,[x,z,y,expected].join());
      if(i>1)assert.equal(e.floor_material(x,z,1,1.6),2);
      apron++;
    };
    for(let k=0;k<=128;k++)check(1617.2+k*.2);
    if(i>1&&i<149)for(const d of [-.001,-.00003,0,.00003,.001])check(1617+26*i/150+d);
  }
  t.diagnostic(JSON.stringify({drain,apron}));
});
test('all six native vehicle movements and both lengths of the old pedestrian approaches survive',t=>{
  const e=physics(scene),cars=T.cars(e,moves);
  assert.equal(cars.length,24);cars.forEach(clear);
  const distance=cars.reduce((n,q)=>n+q.distance,0),wheels=cars.reduce((n,q)=>n+q.wheels.length,0);
  assert.ok(distance>1770&&wheels>79000);
  const offsets=[...Array.from({length:84},(_,i)=>1589+i*.25),1609.85,1609.90,1609.96,1609.98,1609.999,1610.25,1610.3];
  const walks=[...F.crossings(e,offsets),...F.crossings(e,offsets,30)];
  for(const p of walks)assert.ok(!p.blocked&&p.step<.13&&p.drift<.002,JSON.stringify(p));
  const tip=F.crossings(e,F.tips).filter(p=>p.blocked);
  const old=physics(F.legacy(scene)),legacy=F.crossings(old,F.tips).filter(p=>p.blocked);
  assert.ok(tip.every(q=>legacy.some(t=>q.x===t.x&&q.dir===t.dir)));
  t.diagnostic(JSON.stringify({trips:cars.length,distance,wheels,walks:walks.length,
    steps:walks.reduce((n,q)=>n+q.tick,0),retainedTipContacts:tip.length,oldTipContacts:legacy.length}));
});
