const test=require('node:test'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene'),Life=require('../js/city-shuttle-life');
const T=require('../scripts/city-shuttle-flower-inlets.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const H=Math.PI/2;
const N_CASES=[[1570,1180,H],[1570,1180,H,0],[1570,1180,-H,0]];
const N_FOOT=[[[1536,1192],[1605,1192]],[[1558,1168],[1558,1224]],[[1582,1168],[1582,1224]]];
const north=[['flower-east-local',0,-1,0,1020],['flower-east-local',0,1,0,1020],
  ['flower-local-north',0,-1,15,581,'-before-drive-1']];
const key='a44e744554cff6e3af70bec5b2a121b33821f64d871e7575103b7484efb55330';
let world;
function scene(){return world||=Scene.build({render:true});}
function streets(e){
  const walk=T.walk(e,N_FOOT);
  assert.equal(walk.legs,6);
  assert.ok(walk.distance>361&&walk.frames>10300&&walk.worst<.141);
  const fleet=T.fleet(e,[[1570,1180]],/^flower-neighbours-/);
  assert.deepEqual(fleet.map(q=>q.count),[2120,2120]);
  assert.ok(fleet.every(q=>q.blocked===0));
  return fleet.map(q=>q.nonRoad);
}
test('the original north T had three separate blocking spans before the correction',()=>{
  const before=T.restore(scene(),north,key),e=loadPhysics(before),os=T.candidates(before);
  const ids=T.originals(north,key).map(q=>q.key.replace('metro/road-',''));
  const first=T.cars(e,N_CASES).map(q=>{
    if(!q.blocked){assert.ok(q.reboard);return -1;}
    assert.equal(q.hit[3],.46);
    const [id,...rest]=T.source(os,q.hit);
    assert.ok(ids.includes(id));assert.equal(rest.length,0);return ids.indexOf(id);
  });
  assert.deepEqual(first,[1,1,-1,-1,2,2,2,2,2,2,1,1]);
  assert.deepEqual(streets(e),[264,119]);
  // The west span is hidden by the east one when moving west. Remove
  // only that first obstacle from a private copy and continue the same
  // straight drive. A broad-phase overlap is not a collision witness.
  const i=before.objects.findIndex(o=>o.id==='metro/road-'+ids[1]);
  assert.ok(i>=0);before.packed[26*i+17]=0;
  const q=T.drive(loadPhysics(before),N_CASES[0],-1,3);
  assert.ok(q.blocked);assert.equal(q.hit[3],.46);
  assert.deepEqual(T.source(T.candidates(before),q.hit),[ids[0]]);
});

test('clear only the north T and retain the original community path, two bus approaches and curb heights',()=>{
  const e=loadPhysics(scene()),cars=T.cars(e,N_CASES);
  assert.equal(cars.length,12);let wheels=0,distance=0;
  for(const q of cars){
    assert.ok(!q.blocked&&q.reboard&&q.tick<2400&&q.distance>q.length-.65&&q.worst<.3);
    assert.equal(q.nonRoad.length,0);assert.ok(q.wheels.every(p=>Math.abs(p.y-.27)<.001));
    distance+=q.distance;wheels+=q.wheels.length;
  }
  assert.ok(wheels>=43000&&distance>1014);
  assert.deepEqual(streets(e),[0,0]);
  const neighbours=Life.WALK_PATHS.find(p=>p.id==='flower-east-neighbours');
  assert.equal(neighbours.people,44);
  assert.deepEqual(neighbours.points,[[1557,.39,1230],[1557,.39,2050]]);
  function check(x,z,m,y){
    assert.equal(e.floor_material(x,z,1,1.6),m,[x,z].join());
    assert.ok(Math.abs(e.floor_height(x,z,1,1.6)-y)<.001);
  }
  // At the corners, sample the original 3.9 m width on both sides
  // to rule out shortening, flattening or swallowing the entire walk.
  for(let i=0;i<38;i++)for(const sign of [-1,1]){
    const h=10.12+i/10;
    for(let d=0;d<95;d++){
      check(1570+sign*h,1180.05+d/10,11,.27);
      check(1570+sign*(.05+d/10),1180+h,11,.27);
    }
    for(let d=0;d<20;d++){
      check(1570+sign*h,1190.08+d*.4,2,.41);
      check(1570+sign*(10.08+d*.4),1180+h,2,.41);
    }
  }
  for(let z=1193;z<=1230;z+=.125)check(1557,z,2,.41);
});
