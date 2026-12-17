const test=require('node:test'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene');
const T=require('../scripts/city-shuttle-flower-inlets.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
let world;
function scene(){return world||=Scene.build({render:true});}

test('the original seven shoulders really obstruct the two riverside turns, even singly',()=>{
  const original=T.restore(scene()),os=T.candidates(original),e=loadPhysics(original);
  const cars=T.cars(e),hits=cars.filter(o=>o.blocked);
  assert.equal(cars.length,24);
  const slabs=T.originals(T.GF,T.GATE_HASH).map(o=>o.key.replace('metro/road-',''));
  assert.deepEqual(cars.map(q=>{
    if(!q.blocked){assert.ok(q.reboard);return -1;}
    assert.equal(q.hit[3],.46);
    const ids=T.source(os,q.hit);
    assert.equal(ids.length,1);
    const culprit=slabs.indexOf(ids[0]);assert.ok(culprit>=0,ids[0]);return culprit;
  }),[0,0,-1,-1,0,0,2,2,2,2,2,2,6,6,5,5,6,6,3,3,-1,-1,5,5]);
  assert.equal(hits.length,20);
  const individual=T.isolated();
  assert.equal(individual.length,7);
  individual.forEach(({key,hit,sources,blocked},i)=>{
    assert.ok(blocked,key);assert.equal(hit[3],.46);assert.deepEqual(sources,[slabs[i]]);
  });
  assert.deepEqual(T.fleet(e).map(r=>[r.id,r.count,r.nonRoad]),[
    ['waterfront--1',2112,255],['waterfront-1',2128,125],
    ['flower-neighbours--1',4360,257],['flower-neighbours-1',4360,374]
  ]);
  const p=T.walk(e);
  assert.equal(p.legs,14);assert.ok(p.frames>26500&&p.distance>941&&p.worst<.141);
});

test('open only the seven transverse intrusions; leave footway tops and two actual fleet paths intact',()=>{
  const stage=scene(),e=loadPhysics(stage),cars=T.cars(e);
  assert.equal(cars.length,24);
  for(const q of cars){
    const title=[q.name,q.sign*q.offset].join(' ');
    assert.ok(!q.blocked&&q.reboard&&q.tick<2400&&q.distance>q.length-.65,title);
    assert.ok(q.worst<.3,title);
    assert.equal(q.nonRoad.length,0,title);
    assert.ok(q.wheels.every(p=>Math.abs(p.y-.27)<.001),title);
  }
  const distance=cars.reduce((n,q)=>n+q.distance,0),wheels=cars.reduce((n,q)=>n+q.wheels.length,0);
  assert.ok(distance>2028&&wheels>86000);
  const fleet=T.fleet(e);
  assert.deepEqual(fleet.map(r=>r.count),[2112,2128,4360,4360]);
  for(const r of fleet){
    assert.equal(r.nonRoad+r.blocked,0,r.id);
    assert.ok(r.low>.269&&r.high<.271,r.id);
  }
  const p=T.walk(e);
  assert.equal(p.legs,14);assert.ok(p.frames>26500&&p.distance>941&&p.worst<.141);
  // All 7 old spans have the same 41 cm top beyond the conflicting
  // interval, including the older east-bank driveway after x=2546.56.
  for(const [x,z,dir,len] of [
    [1695,1168,1,30],[1695,1192,1,30],[1724,1145,0,24],[1724,1191,0,29],
    [1756,1845,0,30],[1755,1874,1,36],[1750,1906,1,41],[1751.5,1905,0,35],
    [2574,1906,1,25]
  ]){
    for(let i=0;i<=len*10;i++){
      const a=x+dir*i/10,b=z+(1-dir)*i/10;
      assert.ok(Math.abs(e.floor_height(a,b,1,1.6)-.41)<.001,[a,b].join());
      assert.equal(e.floor_material(a,b,1,1.6),2,[a,b].join());
    }
  }
});
