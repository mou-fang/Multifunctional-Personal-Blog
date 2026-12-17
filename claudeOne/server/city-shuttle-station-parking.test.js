'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const Parking=require('../scripts/city-shuttle-station-parking.cjs');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life');
const scene=Scene.build({render:true}),engine=require('../scripts/city-shuttle-civic-seams.cjs').loadPhysics(scene);
const result=Parking.survey(scene,engine);
const value=i=>scene.packed.subarray(26*i,26*i+26);
test('initial station actors sit on eight distinct signed spots, not garage bodies, static props or player stops',t=>{
  assert.equal(result.worldKey,crypto.createHash('sha256').update(scene.packed).digest('hex'));
  assert.equal(result.staticCount,null);assert.equal(result.citywideCount,null);
  assert.deepEqual(result.ids,Streets.ROADS.flatMap(r=>r.station?.stop.cars.map(o=>o.id)||[]));
  assert.equal(result.ids.length,8);
  assert.equal(result.otherParked.length+result.ids.length,Life.PARKED.length);
  assert.ok(result.otherParked.includes('garage-middle-a')&&result.otherParked.includes('rain-bus'));
  const marks=new Set(),wheels=new Set();
  for(const r of result.records){
    const car=Streets.STATION_CARS.find(c=>c.id===r.id);
    assert.equal(r.owner,'living/vehicle-'+car.id);
    assert.equal(r.marks.length,8);assert.equal(r.tyres.length,4);
    assert.ok(r.frames[1]>r.frames[0]&&r.components>60);
    assert.ok(Math.hypot(r.body[0]-car.x,r.body[2]-car.z)<.001);
    for(const i of r.marks){
      assert.equal(value(i)[17],0);assert.ok(!marks.has(i));marks.add(i);
    }
    for(const p of r.tyres){
      assert.ok(!wheels.has(p.id));wheels.add(p.id);
      assert.equal(scene.objects[p.index].owner,'metro/road-'+r.road);
      assert.ok(scene.objects[p.rimIndex].id.startsWith('metro/road-'+r.road+'/station-rim-'));
      assert.equal(value(p.rimIndex)[17],1);
      assert.ok(Parking.baySurface(value(p.index),p.x,p.z));
      assert.equal(engine.floor_material(p.x,p.z,1,1.6),11);
      assert.ok(Math.abs(engine.floor_height(p.x,p.z,1,1.6)-p.y)<.001);
    }
    for(const q of [r.entry,r.exit]){
      assert.ok(Math.hypot(q.x-car.x,q.z-car.z)<2.5);
      assert.equal(engine.reset_player(q.x,q.y,q.z,0,0),1);
    }
  }
  t.diagnostic(JSON.stringify({matchedActors:result.records.length,marks:marks.size,tyres:wheels.size,
    otherParked:result.otherParked.length,staticCount:result.staticCount}));
});
test('missing curb marking, false parking pavement, mismatched camera body and compact packets fail closed',()=>{
  const road=Streets.ROADS.find(r=>r.station),car=road.station.stop.cars[0],bay=Parking.indexBay(scene,road);
  const mark=bay.marks.keys().next().value;
  bay.marks.delete(mark);
  assert.throws(()=>Parking.marking(bay,car,0),/unverified-stand-mark/);
  const tyre=result.records[0].tyres[0],v=value(tyre.index);
  for(const i of [1,4,7,12,16,17]){
    const bad=v.slice();bad[i]+=.1;
    assert.equal(Parking.baySurface(bad,tyre.x,tyre.z),false);
  }
  assert.throws(()=>Parking.renderState({objects:[]},car),/missing-or-double/);
  assert.throws(()=>Parking.survey({...scene,paintRuns:[{}]},engine),/expected-full/);
});
