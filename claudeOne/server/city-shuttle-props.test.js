'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const P=require('../scripts/city-shuttle-props.cjs'),S=require('../js/city-shuttle-scene');
const Audit=require('../js/city-shuttle-city-audit');
const plans=P.inventory(),ids=[...plans.records.keys()];
const scene=S.build({render:true}),hash=()=>crypto.createHash('sha256').update(scene.packed).digest('hex');
const initial=hash(),report=P.survey(scene,S.buildPacket(),plans);
const records=report.evidence.props.records;
const value=i=>scene.packed.subarray(26*i,26*i+26);
const parts=q=>q.indices.map(index=>({index,id:scene.objects[index].id,v:value(index)}));

test('independent street manifest remains partial after verifying every registered native upload',t=>{
  const {audit,scope,worldKey,renderer}=report;
  assert.equal(initial,hash());assert.equal(worldKey,initial);
  assert.deepEqual(report.manifests.props.ids,ids);assert.deepEqual(Audit.report(report).props,audit);
  assert.equal(audit.expected,plans.records.size);assert.equal(audit.observed,ids.length);
  assert.ok(scope.registrationOnly&&scope.preCullOnly&&scope.otherSceneSites>0);
  assert.equal(scope.citywideCount,null);assert.equal(audit.counts,null);
  assert.equal(audit.status,'incomplete');assert.deepEqual(audit.errors,['missing-or-incomplete-evidence']);
  assert.equal(renderer.fullObjects,scene.objects.length);
  assert.ok(renderer.compactObjects<renderer.fullObjects&&renderer.preCullInstances>=renderer.fullObjects);
  const all=new Set(),slots=new Set();let centres=0,fixtures=0,components=0;
  for(const [j,r] of records.entries()){
    const q=report.proofs[j];
    assert.equal(r.id,q.id);assert.equal(q.indices.length,r.instanceRefs.length);
    assert.equal(q.slots.length,q.indices.length);
    const eye=r.kind==='street-prop'&&r.y>=r.groundY&&r.y<=r.groundY+4;
    if(eye){fixtures++;components+=q.indices.length;}
    for(const [k,i] of q.indices.entries()){
      assert.equal(scene.objects[i].id,r.instanceRefs[k]);
      assert.equal(scene.objects[i].owner,plans.records.get(r.id).owner);
      assert.ok(!all.has(i)&&!slots.has(q.slots[k]));
      all.add(i);slots.add(q.slots[k]);
      const v=value(i),[m,y]=q.ground.samples[k],actual=v[16]===3?(v[1]+v[4]+v[7])/3:v[1];
      assert.ok([2,7,23,24].includes(m)&&Number.isFinite(y));
      if(eye&&actual>=y&&actual-y<=4)centres++;
    }
  }
  assert.equal(all.size,scope.components);assert.equal(slots.size,plans.used.size);
  assert.equal(fixtures,audit.observedCounts.eyeLevelProps);
  assert.equal(components,audit.observedCounts.eyeLevelInstances);
  assert.equal(centres,scope.eyeCentreInstances);
  assert.ok(centres<components,'an overhead subassembly cannot be counted as centred at eye height');
  t.diagnostic(JSON.stringify({registeredSites:scope.sites.length,registered:records.length,parts:all.size,
    observed:audit.observedCounts,centres,citywide:audit.counts}));
});
test('all parked tyres sit on the parking strip and all projecting signs have independent physical walls',()=>{
  let cars=0,signs=0;
  for(const [j,r] of records.entries()){
    const q=report.proofs[j],proof=q.evidence;
    if(r.kind==='vehicle'){
      assert.ok(r.stationary&&r.placement==='curb');cars++;
      assert.equal(value(proof.floorIndex)[10],24);assert.equal(value(proof.curbIndex)[10],41);
      assert.equal(proof.wheelGaps.filter(x=>x>.01&&x<.5).length,2);
      assert.throws(()=>P.parked(scene,{...r,stationary:false},parts(q)),/not-a-parked-car/);
      assert.throws(()=>P.parked(scene,r,parts(q).filter(o=>!o.id.endsWith('rubber'))),/not-a-parked-car/);
    }
    if(r.kind==='sign'){
      signs++;
      const wall=value(proof.wallIndex);
      assert.equal(wall[17],1);assert.ok(wall[1]-wall[4]<r.y&&wall[1]+wall[4]>r.y);
      assert.ok(!r.instanceRefs.includes(proof.wall)&&proof.extension>1);
      assert.throws(()=>P.sign(scene,{...r,mount:'flush'},parts(q)),/missing-sign-support/);
      assert.throws(()=>P.sign(scene,{...r,projection:.2},parts(q)),/unproven-projection/);
      assert.throws(()=>P.sign(scene,r,parts(q).filter(o=>!o.id.includes('hanger-')&&!o.id.includes('-arm'))),/missing-sign-support/);
    }
  }
  assert.equal(cars,report.audit.observedCounts.roadsideParked);
  assert.equal(signs,report.audit.observedCounts.projectingSigns);
  assert.ok(cars>=3&&signs>=2);
});
test('metadata forgery, moved component and a missing site cannot erase or inflate the original denominator',()=>{
  const first=records[0],owner=plans.records.get(first.id).owner;
  const site=scene.sites.find(s=>s.id===owner);
  const modified=site.streetObjects.map(o=>o.id===first.id?{...o,y:o.y+1}:o);
  assert.throws(()=>P.bind({...scene,sites:scene.sites.map(s=>s===site?{...site,streetObjects:modified}:s)},plans),/changed-registration/);
  assert.throws(()=>P.bind({...scene,sites:scene.sites.filter(s=>s!==site)},plans),/missing-registration/);
  const v=value(report.proofs[0].indices[0]),was=v[0];
  try{v[0]+=.1;assert.throws(()=>P.bind(scene,plans),/changed-mesh/);}finally{v[0]=was;}
  assert.deepEqual(ids,report.manifests.props.ids);assert.equal(initial,hash());
});
test('a declared ground height cannot rescue missing or conflicting native footing',()=>{
  const r=records[0],a=parts(report.proofs[0]);
  for(const [m,y] of [[-1,NaN],[3,r.groundY],[7,r.groundY-.67],[24,r.groundY-.12]]){
    const engine={floor_height:()=>y,floor_material:()=>m};
    assert.throws(()=>P.floors(engine,r,a),/ground/);
  }
});

test('each station shelter is one fixture on real paving, excluding all parking marks and live vehicles',()=>{
  const shelters=records.filter(o=>o.fixture==='station-shelter');
  const stations=require('../js/city-shuttle-streets').ROADS.filter(r=>r.station);
  assert.equal(shelters.length,stations.length);
  for(const r of stations){
    const prefix='metro/road-'+r.id+'/';
    const item=shelters.find(o=>o.id===prefix+'station-shelter');
    assert.ok(item&&item.kind==='street-prop'&&Math.abs(item.groundY-.43)<.001);
    const q=report.proofs.find(o=>o.id===item.id);
    assert.ok(q.ground.samples.every(([m,y])=>m===24&&Math.abs(y-.43)<.001));
    assert.ok(item.instanceRefs.every(ref=>ref.startsWith(prefix+'stop-')&&!ref.includes('stand-')));
    const names=['post--1','post-1','leg--1','leg-1','wood','back','shelter','light','glass','sign','P'];
    assert.deepEqual(new Set(item.instanceRefs),new Set(names.map(n=>prefix+'stop-'+n)));
    assert.equal(q.evidence.centres,names.length);
    assert.ok(q.slots.every(slot=>Number.isInteger(slot)));
  }
});
