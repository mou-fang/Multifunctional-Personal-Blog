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
  assert.equal(new Set(failed.map(a=>a.id)).size,13);
  // The former gate pavement covered the x lips of the port table.
  // Retain every older arm and require both newly visible seams as well.
  const portArm=a=>a.id==='port-cross'&&a.axis==='x';
  // Both bank avenues now have full bus-width openings. The pavement
  // no longer masks the transverse seams at either signalised approach.
  const bankArm=a=>a.axis==='x'&&['financial-west-north','financial-east-south'].includes(a.id);
  // The apartment crossing is only 20m wide. Its two old shoulders
  // specifically masked the north/south table lips within that strip.
  const flowerArm=a=>a.id==='flower-local-cross'&&a.axis==='z';
  // The old through-pavements at Culture East masked all four lips.
  // After opening both roads, retain the old set and require these too.
  const cultureArm=a=>a.id==='cultural-east-cross';
  // The matching west avenue exposes the four transverse lips and
  // only the incoming road on the south side of the civic T junction.
  const westArm=a=>a.id==='cultural-west-cross'||a.id==='civic-services'&&a.axis==='z'&&a.sign===1;
  assert.equal(failed.filter(a=>!portArm(a)&&!bankArm(a)&&!flowerArm(a)&&!cultureArm(a)&&!westArm(a)).length,26);
  assert.deepEqual(failed.filter(westArm).map(key),[
    'cultural-west-cross/x/-1','cultural-west-cross/x/1',
    'cultural-west-cross/z/-1','cultural-west-cross/z/1','civic-services/z/1']);
  assert.deepEqual(failed.filter(cultureArm).map(key),[
    'cultural-east-cross/x/-1','cultural-east-cross/x/1',
    'cultural-east-cross/z/-1','cultural-east-cross/z/1']);
  assert.deepEqual(failed.filter(flowerArm).map(key),['flower-local-cross/z/-1','flower-local-cross/z/1']);
  assert.deepEqual(failed.filter(bankArm).map(key),[
    'financial-west-north/x/-1','financial-west-north/x/1',
    'financial-east-south/x/-1','financial-east-south/x/1']);
  assert.deepEqual(failed.filter(portArm).map(key),['port-cross/x/-1','port-cross/x/1']);
  assert.equal(failed.length,43);
  assert.deepEqual(after.arms.filter(selected).map(key),failed.map(key));
  assert.equal(before.total.samples,after.total.samples);
  // The old 2.94 mm break exposes the entire width of every failed
  // approach. The face chosen below it can vary with BVH order; require
  // actual loss of support on every transverse line, not a fixed count
  // of rays that happen to fall through both slabs.
  for(const a of failed){
    const lines=8*a.limit+1;
    assert.equal(a.stats.exposedLanes,lines,key(a));
    assert.ok(a.stats.drops>=6*lines&&a.stats.worst>.139,key(a));
  }
  assert.ok(before.total.voids>0&&before.total.worst>.50);
  assert.equal(after.total.exposedLanes,0);
  assert.equal(after.total.drops,0);assert.equal(after.total.voids,0);
  for(const a of after.arms){
    const prev=prior.get(key(a));
    assert.equal(a.road,prev.road);
    if(a.road){
      let cursor=a.inner-.25;
      for(const s of a.slices){
        const v=scene.packed.subarray(s.index*26,s.index*26+26);
        assert.equal(scene.objects[s.index].owner,'metro/road-'+a.road);
        assert.ok(v[10]===11&&v[17]===1&&s.lo<s.hi&&s.lo<=cursor);
        for(const t of [-a.limit,a.limit])for(const u of [s.lo,s.hi]){
          const [x,z]=J.point(a,u,t);
          assert.ok(C.flatContains(v,[x,z,x,z]));
        }
        cursor=Math.max(cursor,s.hi);
      }
      assert.ok(cursor>=a.outer+.25);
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
  // A ray exactly on the legacy edge can hit either adjacent face
  // first when the scene's BVH is rebuilt. Check the complete set of
  // independently blocked approaches, not one build's tie count.
  const blockedBefore=before.arms.filter(a=>a.road&&a.lip.blocked);
  const blockedAfter=real.filter(a=>a.lip.blocked);
  assert.ok(blockedBefore.length>0);
  for(const a of blockedBefore){
    assert.ok(a.stats.drops>0&&failed.some(f=>key(f)===key(a)),key(a)+' outside the measured breaks');
    assert.ok(patched.some(p=>key(p)===key(a)&&p.lip.atEdge&&!p.lip.blocked),key(a)+' not recovered');
  }
  assert.deepEqual(blockedAfter.map(key),[]);
  t.diagnostic(JSON.stringify({blockedBefore:blockedBefore.map(key),blockedAfter:blockedAfter.map(key)}));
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
  // The old east-arm court impact is retained in the dedicated landing replay.
  assert.deepEqual(failures,[]);
  assert.equal(drives,2*patched.length);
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

test('a surviving approach midpoint cannot hide a missing inner tangent at the old-town table',()=>{
  const split=real.filter(a=>a.id==='oldtown-centre'&&a.axis==='x');
  assert.equal(split.length,2);
  for(const a of split){
    assert.ok(a.slices.length>=2);
    const index=a.slices[0].index;
    assert.notEqual(index,a.slab);
    const offset=26*index+17,v=base.packed[offset];
    try{
      base.packed[offset]=0;
      assert.throws(()=>J.catalogue(base),/oldtown-centre missing physical approach x/);
    }finally{base.packed[offset]=v;}
  }
});
