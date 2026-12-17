'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const J=require('../scripts/city-shuttle-junction-seams.cjs');
const Scene=require('../js/city-shuttle-scene'),C=require('../scripts/city-shuttle-clearance.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {upload}=require('../scripts/city-shuttle-audit-physics.cjs');
const scene=Scene.build({render:true}),base={...scene,packed:scene.packed.slice()};
const key=a=>a.id+'/'+a.axis+'/'+a.sign;
const old=a=>a.id.startsWith('oldtown-');
// Reproduce the original geometry in a copy, retaining the already fixed
// arcade. No list of desired failing coordinates is fed to the probe.
for(const a of J.catalogue(scene))if(!old(a))base.packed[26*a.ramp+(a.axis==='x'?3:5)]=2.5;
const e=loadPhysics(base),before=J.survey(base,e);
upload(e,scene);
const after=J.survey(scene,e);
const failed=before.arms.filter(a=>a.stats?.drops>0);
const real=after.arms.filter(a=>a.road),prior=new Map(before.arms.map(a=>[key(a),a]));
const patched=real.filter(a=>prior.get(key(a)).stats.drops);
const selected=a=>a.road&&!old(a)&&a.run>5;

test('actual drivable width and both lips, never the pedestrian crossing or the T-junction dead arm',t=>{
  assert.equal(real.length,61);
  assert.deepEqual(after.arms.filter(a=>!a.road).map(key),[
    'flower-pedestrian-cross/z/-1','flower-pedestrian-cross/z/1','civic-services/z/-1']);
  assert.equal(new Set(failed.map(a=>a.id)).size,11);
  assert.equal(failed.length,26);
  assert.deepEqual(after.arms.filter(selected).map(key),failed.map(key));
  assert.equal(before.total.samples,after.total.samples);
  assert.ok(before.total.drops>21000&&before.total.voids>5000);
  assert.equal(after.total.drops,0);assert.equal(after.total.voids,0);
  for(const a of after.arms){
    const prev=prior.get(key(a));
    assert.equal(a.road,prev.road);
    if(a.road){
      const v=scene.packed.subarray(a.slab*26,a.slab*26+26);
      assert.ok(v[10]===11&&v[17]===1);
      for(const t of [-a.limit,a.limit])for(const u of [a.inner-.25,a.outer+.25]){
        const [x,z]=J.point(a,u,t);
        assert.ok(C.flatContains(v,[x,z,x,z]));
      }
    }
    if(!selected(a)){assert.equal(a.run,prev.run);continue;}
    assert.ok(prev.overlap<-.0029&&a.overlap>.036);
    assert.equal(a.run,Math.fround(5.08));
    assert.ok(a.stats.above<=prev.stats.above);
    assert.ok(a.stats.worst<J.EPS);
  }
  t.diagnostic(JSON.stringify({before:before.total,after:after.total}));
});

test('physical first tick at each formerly exposed lip, both axles through, brake, reverse and reboard',t=>{
  // Compare against the current city with only the legacy ramp length
  // restored; reclaimed courtyards may expose one more old stall.
  const blockedBefore=failed.filter(a=>a.lip.blocked);
  assert.equal(blockedBefore.length,10);
  assert.ok(blockedBefore.every(prev=>patched.some(a=>key(a)===key(prev)&&!a.lip.blocked)));
  t.diagnostic(JSON.stringify({blockedBefore:blockedBefore.map(key),blockedAfter:patched.filter(a=>a.lip.blocked).map(key)}));
  let distance=0,frames=0;
  for(const a of patched){
    const {lip,roundTrip:q}=a;
    assert.ok(lip.atEdge&&!lip.blocked&&lip.material===11,key(a));
    assert.ok(Math.abs(lip.y-.41)<.002&&Math.abs(lip.floor-.41)<.002);
    assert.ok(!q.failure&&q.rearPastSeam>.20&&q.distance>13.2&&q.maxStep<.002,key(a));
    distance+=q.distance;frames+=q.ticks;
  }
  t.diagnostic(JSON.stringify({roundTrips:patched.length,distance,frames}));
});

test('retain full-length drive and pedestrian approaches; report separate overlap and column obstructions',t=>{
  const failures=[],walkFailures=[];
  let drives=0,wheels=0,walks=0,distance=0;
  for(const a of real){
    const prev=prior.get(key(a));
    for(const i of [0,1]){
      const d=a.drives[i],w=a.walks[i];
      if(!prev.drives[i].failure)assert.ok(!d.failure,key(a)+' new vehicle blockage');
      if(!prev.walks[i].failure)assert.ok(!w.failure,key(a)+' new pedestrian blockage');
      if(!selected(a))continue;
      if(d.failure)failures.push([key(a),d]);
      else{
        assert.ok(d.distance>14.8&&d.wheels===d.ticks*4&&d.maxStep<.003);
        drives++;wheels+=d.wheels;
      }
      if(w.failure)walkFailures.push([key(a),w]);
      else{assert.ok(w.distance>21.8&&w.worstStep<.02);walks++;distance+=w.distance;}
    }
  }
  assert.ok(drives>=50&&walks>=51);
  for(const [id,d] of failures){
    assert.equal(id,'flower-local-cross/x/1');
    // A 36cm neighbouring court still begins midway down the ramp.
    // The properly supported high lip is 1.9m away from this collision.
    assert.equal(d.failure,'body');assert.ok(d.x>=1588.4&&d.x<=1589.1);
    assert.equal(e.floor_material(1591.5,d.z,1,1.6),2);
    assert.ok(Math.abs(e.floor_height(1591.5,d.z,1,1.6)-.36)<.001);
  }
  for(const [id,w] of walkFailures){
    assert.equal(id,'flower-west-cross/z/-1');
    const index=scene.objects.findIndex(o=>o.id==='metro/road-flower-cross/lamp-post-332');
    assert.ok(index>=0);
    const v=scene.packed.subarray(index*26,index*26+26);
    assert.ok(Math.hypot(v[0]-w.x,v[2]-w.z)<.5&&v[17]===1);
    const alternate=J.walk(real.find(a=>key(a)===id),e,1,6.25);
    assert.ok(!alternate.failure&&alternate.distance>21.8);
  }
  t.diagnostic(JSON.stringify({drives,wheels,walks,distance,failures,walkFailures}));
});
