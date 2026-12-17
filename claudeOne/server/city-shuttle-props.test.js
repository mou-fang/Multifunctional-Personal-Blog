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
    if(r.kind==='vehicle'&&r.placement!=='lot'){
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

test('Banyan North registers the two returned yards, keeping rear fittings out of curb groups',t=>{
  const owner='daily-street/banyan-north';
  const local=records.filter(r=>r.id.startsWith(owner+'/'));
  const street=local.filter(r=>r.station!=null),yards=local.filter(r=>r.station==null);
  assert.equal(street.length,40);assert.equal(yards.length,19);
  assert.equal(yards.filter(r=>r.id.startsWith(owner+'/drying-')).length,4);
  assert.equal(yards.filter(r=>r.id.startsWith(owner+'/return-')).length,3);
  assert.ok(street.every(r=>r.roadId==='oldtown-west-local'&&[-1,1].includes(r.side)));
  let components=0,centres=0;
  for(const r of local){
    const q=report.proofs.find(q=>q.id===r.id);
    assert.equal(r.kind,'street-prop');assert.equal(q.evidence.level,'eye');
    assert.ok(q.indices.every(i=>scene.objects[i].owner===owner));
    assert.ok(q.ground.samples.every(([,h])=>Math.abs(h-r.groundY)<.02));
    components+=q.indices.length;centres+=q.evidence.centres;
  }
  assert.equal(components,563);assert.equal(centres,551);
  const site=scene.sites.find(s=>s.id===owner);
  const swapped=site.streetObjects.map(r=>r.id===yards[0].id?
    {...r,instanceRefs:[street[0].instanceRefs[0],...r.instanceRefs.slice(1)]}:r);
  const sites=scene.sites.map(s=>s===site?{...site,streetObjects:swapped}:s);
  assert.throws(()=>P.bind({...scene,sites},plans),/changed-registration/);
  t.diagnostic(JSON.stringify({groups:street.length/2,rear:yards.length,components,centres}));
});

test('curb cadence follows the two physical arcs, independent of station labels or rear objects',()=>{
  const Cadence=require('../scripts/city-shuttle-curb-cadence.cjs');
  for(const run of report.cadence){
    const replay=items=>Cadence.section(scene,items,report.proofs,run.owner,run.roadId);
    const blind=records.map(r=>({...r,station:0,distance:0})).reverse();
    assert.deepEqual(replay(blind),run);
    const [left,right]=run.sides;
    assert.ok(Math.abs(left.span-right.span)>.2);
    for(const s of run.sides){
      assert.equal(s.centres.length,10);
      assert.equal(s.centres.length*2,s.points.length);assert.equal(s.gaps.length,s.centres.length-1);
      assert.ok(s.gaps.every(d=>d>=15&&d<=25));
      const pair=s.points.slice(4,6);
      assert.throws(()=>replay(records.filter(r=>!pair.some(t=>t.id===r.id))),/unverified-curb:spacing/);
      assert.throws(()=>replay(records.map(r=>r.id===pair[0].id?{...r,side:-s.side}:r)),/unverified-curb:side/);
      for(const selected of [[pair[0].face],pair[1].feet]){
        const parts=selected.map(value);
        try{for(const v of parts)v[17]=0;assert.throws(()=>replay(records),/unverified-curb/);}
        finally{for(const v of parts)v[17]=1;}
      }
    }
  }
  assert.equal(hash(),initial);
});

test('four actual market blade signs each have two matching faces above the old arcade',()=>{
  const local=records.filter(r=>r.id.startsWith('daily-street/market-west/'));
  const street=local.filter(r=>r.kind==='street-prop'),blades=local.filter(r=>r.kind==='sign');
  assert.equal(street.length,50);assert.equal(blades.length,4);
  assert.equal(street.filter(r=>r.roadId==='oldtown-market-local').length,40);
  assert.ok(report.cadence.some(r=>r.owner==='daily-street/market-west'));
  const sizes=new Set();
  for(const r of blades){
    const q=report.proofs.find(q=>q.id===r.id),o=parts(q);
    assert.equal(r.fixture,'market-blade');
    assert.equal(scene.objects[q.evidence.wallIndex].owner,'metro/block-fabric-oldtown-midwest');
    assert.ok(Math.abs(q.evidence.extension-2.265)<.001);
    const n=q.evidence.iconStrokesPerFace;
    assert.ok(n>=3);sizes.add(n);
    for(const side of [-1,1]){
      const icon=o.find(t=>t.id.includes('-market-icon-'+side+'-'));
      assert.throws(()=>P.sign(scene,r,o.filter(t=>t!==icon)),/market-icon/);
      assert.throws(()=>P.sign(scene,r,o.filter(t=>!t.id.endsWith('-face-'+side))),/market-icon/);
    }
  }
  assert.ok(sizes.size>1);
});

test('Crane Seven counts grounded fixtures rather than a moving tug, rails, shelter or painted letters',t=>{
  const owner='port-repair/crane-seven',C=require('../scripts/city-shuttle-clearance.cjs');
  const local=records.filter(r=>r.id.startsWith(owner+'/'));
  const census={},slots=new Set();
  for(const r of local){
    const q=report.proofs.find(o=>o.id===r.id);
    assert.equal(r.kind,'street-prop');assert.equal(q.evidence.level,'eye');
    assert.equal(q.evidence.centres,q.indices.length);
    const row=census[r.fixture]||=[0,0];
    row[0]++;row[1]+=q.evidence.centres;
    let feet=0;
    for(const [n,i] of q.indices.entries()){
      const obj=scene.objects[i],v=value(i),[material,y]=q.ground.samples[n];
      assert.equal(obj.owner,owner);assert.equal(obj.id,r.instanceRefs[n]);
      assert.ok([2,24].includes(material)&&Math.abs(y-.36)<.067);
      if(v[17]===1&&Math.abs(C.envelope(v)[4]-.36)<.002)feet++;
      if(r.fixture==='dry-lamp'&&obj.id.endsWith('-base'))
        assert.ok(Math.abs(r.y-v[1])<.002&&Math.abs(r.groundY-.36)<.002);
      assert.ok(!slots.has(q.slots[n]));slots.add(q.slots[n]);
    }
    assert.ok(feet>0,'suspended fixture: '+r.id);
  }
  assert.deepEqual(census,{'cargo-stores':[4,24],'cargo-manifest':[1,11],'dry-lamp':[11,55],
    'cargo-box':[10,107],'rope-spool':[10,50],'canteen-bench':[4,16],'switch-stand':[3,20]});
  assert.equal(local.length,43);assert.equal(slots.size,283);
  assert.ok(!report.scope.unindexedSites.includes(owner));
  assert.ok(!report.cadence.some(q=>q.owner===owner));
  t.diagnostic(JSON.stringify({owner,fixtures:local.length,slots:slots.size,census}));
});

test('Sail Light items keep physical feet on the old quay; overhead frames and route paint do not count',t=>{
  const owner='port-repair-north/sail-light',C=require('../scripts/city-shuttle-clearance.cjs');
  const local=records.filter(r=>r.id.startsWith(owner+'/'));
  const census={},slots=new Set();
  for(const r of local){
    const q=report.proofs.find(o=>o.id===r.id);
    assert.equal(r.kind,'street-prop');assert.equal(q.evidence.level,'eye');
    assert.equal(q.evidence.centres,q.indices.length);
    const row=census[r.fixture]||=[0,0];
    row[0]++;row[1]+=q.evidence.centres;
    let feet=0;
    for(const [n,i] of q.indices.entries()){
      const obj=scene.objects[i],v=value(i),[material,y]=q.ground.samples[n],a=C.envelope(v);
      assert.equal(obj.owner,owner);assert.equal(obj.id,r.instanceRefs[n]);
      assert.ok(material===2&&Math.abs(y-.36)<.002,obj.id+' floor: '+material+' '+y);
      assert.ok(a[4]>=y-.002&&a[5]<=y+4,obj.id+' outside eye level');
      if(v[17]===1&&Math.abs(a[4]-y)<.002)feet++;
      if(['dock-lamp','dock-light-bracket'].includes(r.fixture)&&obj.id.endsWith('-base'))
        assert.ok(Math.abs(r.y-v[1])<.002&&Math.abs(r.groundY-y)<.002);
      assert.ok(!slots.has(q.slots[n]));slots.add(q.slots[n]);
    }
    assert.equal(feet,['dock-lamp','dock-light-bracket'].includes(r.fixture)?1:2,r.id);
  }
  assert.deepEqual(census,{'sail-rack':[3,48],'returns-crate':[11,90],'shift-stool':[7,28],'dock-lamp':[11,55],'dock-light-bracket':[1,4]});
  assert.equal(local.length,33);assert.equal(slots.size,225);
  assert.ok(!report.scope.unindexedSites.includes(owner));
  assert.ok(!report.cadence.some(q=>q.owner===owner));
  t.diagnostic(JSON.stringify({owner,fixtures:local.length,slots:slots.size,census}));
});

test('the shift table excludes its playable pieces and fixed roof from the street fixture ledger',t=>{
  const owner='port-shift-table/drift-board',C=require('../scripts/city-shuttle-clearance.cjs');
  const local=records.filter(r=>r.id.startsWith(owner+'/')),census={},slots=new Set();
  for(const r of local){
    const q=report.proofs.find(o=>o.id===r.id);
    assert.equal(r.kind,'street-prop');assert.equal(q.evidence.level,'eye');
    assert.equal(q.evidence.centres,q.indices.length);
    const row=census[r.fixture]||=[0,0];
    row[0]++;row[1]+=q.evidence.centres;
    const bases=[];
    for(const [n,i] of q.indices.entries()){
      const obj=scene.objects[i],v=value(i),[material,y]=q.ground.samples[n],a=C.envelope(v);
      assert.equal(obj.owner,owner);assert.equal(obj.id,r.instanceRefs[n]);
      assert.ok(material===2&&Math.abs(y-.36)<.002&&a[4]>=y-.002&&a[5]<=y+4,obj.id);
      if(v[17]===1&&Math.abs(a[4]-y)<.002)bases.push(obj.id.slice(r.id.length));
      if(r.fixture==='shift-lamp'&&obj.id.endsWith('-foot'))assert.ok(Math.abs(r.y-v[1])<.002);
      assert.ok(!slots.has(q.slots[n]));slots.add(q.slots[n]);
    }
    assert.deepEqual(bases,{'shift-lamp':['-foot','-post'],'work-break-seat':['-shoe-1','-shoe1'],'shift-box':['-body']}[r.fixture]);
  }
  assert.deepEqual(census,{'shift-lamp':[4,20],'work-break-seat':[4,16],'shift-box':[4,29]});
  assert.equal(local.length,12);assert.equal(slots.size,65);
  assert.ok(!report.scope.unindexedSites.includes(owner)&&!report.cadence.some(q=>q.owner===owner));
  t.diagnostic(JSON.stringify({owner,fixtures:local.length,slots:slots.size,census}));
});

test('the harbour tyre shop and ice stall register thirty load-bearing feet, not thirty extra items',t=>{
  const C=require('../scripts/city-shuttle-clearance.cjs');
  const expected={
    'metro/dock-patch-yard':{'repair-bench':[1,13],'striped-work-shelter':[1,31],'tyre-stand':[2,16],
      'yard-seat':[2,8],'air-service':[2,8],'dock-rain-garden':[2,10]},
    'metro/dock-ice-yard':{'ice-chest':[1,17],'striped-work-shelter':[1,29],'insulated-crates':[2,22],
      'yard-seat':[2,8],'ice-bin':[2,6],'dock-rain-garden':[2,10]}
  };
  const slots=new Set(),bases=new Set();
  for(const [owner,types] of Object.entries(expected)){
    const local=records.filter(r=>r.id.startsWith(owner+'/')),found={};
    assert.equal(local.length,10);
    assert.ok(!report.scope.unindexedSites.includes(owner));
    assert.equal(plans.sites.get(owner),'dock-yard');
    for(const r of local){
      const q=report.proofs.find(q=>q.id===r.id);
      assert.equal(r.kind,'street-prop');assert.equal(q.evidence.level,'eye');
      assert.equal(q.evidence.centres,q.indices.length);
      const row=found[r.fixture]||=[0,0];
      row[0]++;row[1]+=q.indices.length;
      let supports=0;
      for(const [n,i] of q.indices.entries()){
        const o=scene.objects[i],v=value(i),a=C.envelope(v),[m,y]=q.ground.samples[n];
        assert.equal(o.owner,owner);assert.equal(o.id,r.instanceRefs[n]);
        assert.ok(Math.abs(y-.43)<.002&&a[4]>=y-.002&&a[5]<=y+4&&[2,24].includes(m),o.id+' floor '+[m,y,a[4],a[5]]);
        assert.ok(!slots.has(q.slots[n]));slots.add(q.slots[n]);
        if(v[17]===1&&Math.abs(a[4]-y)<.002){
          assert.ok(!bases.has(i));bases.add(i);supports++;
        }
      }
      assert.equal(supports,r.fixture==='striped-work-shelter'?4:r.fixture==='yard-seat'?2:1);
    }
    assert.deepEqual(found,types);
  }
  assert.equal(slots.size,178);assert.equal(bases.size,30);
  t.diagnostic(JSON.stringify({harbour:20,slots:slots.size,feet:bases.size}));
});

test('the crew portrait ledger keeps shoes, snapshots, workers and the original crane out of the eight fixtures',t=>{
  const owner='port-shift-photo/rollcall',C=require('../scripts/city-shuttle-clearance.cjs');
  const local=records.filter(r=>r.id.startsWith(owner+'/')),slots=new Set(),types={};
  let supports=0;
  const expected={
    'portrait-lamp':['frame-approach-light','west-watch-light','north-lane-light'],
    'portrait-bench':['staging-bench','wall-wait-bench','lane-wait-bench'],
    'portrait-rack':['rain-dry-rack','print-stage-rack']
  };
  for(const r of local){
    const q=report.proofs.find(o=>o.id===r.id);
    assert.equal(r.kind,'street-prop');assert.equal(q.evidence.level,'eye');
    assert.equal(q.evidence.centres,q.indices.length);
    const name=r.id.slice(owner.length+1);
    (types[r.fixture]||=[]).push(name);
    const feet=[];
    for(const [n,i] of q.indices.entries()){
      const obj=scene.objects[i],v=value(i),[material,y]=q.ground.samples[n],a=C.envelope(v);
      assert.equal(obj.owner,owner);assert.equal(obj.id,r.instanceRefs[n]);
      assert.ok(obj.id.startsWith(r.id+'-')&&material===2&&Math.abs(y-.36)<.002&&a[4]>=y-.002&&a[5]<=y+4,obj.id);
      if(v[17]===1&&Math.abs(a[4]-y)<.002){feet.push(obj.id.slice(r.id.length));supports++;}
      assert.ok(!slots.has(q.slots[n]));slots.add(q.slots[n]);
    }
    assert.equal(q.indices.length,{'portrait-lamp':5,'portrait-bench':12,'portrait-rack':21}[r.fixture]);
    assert.deepEqual(feet,r.fixture==='portrait-lamp'?['-foot']:['-shoe-1','-shoe1']);
  }
  assert.deepEqual(types,expected);
  assert.equal(local.length,8);assert.equal(slots.size,93);assert.equal(supports,13);
  assert.ok(!report.scope.unindexedSites.includes(owner));
  t.diagnostic(JSON.stringify({owner,fixtures:local.length,slots:slots.size,supports}));
});

test('three real bank courts: verify 24 separate feet and distinguish high crowns from eye-level centres',t=>{
  const C=require('../scripts/city-shuttle-clearance.cjs'),slots=new Set(),feet=new Set(),canopies=new Set();
  const courts={
    'metro/west-book-step':[.356,{'camphor-bed':2,'reading-bench':3,'book-return':1,'water-urn':1}],
    'metro/bay-tea':[.386,{'camphor-bed':2,'tea-window':1,'tea-bench':1,'water-urn':1}],
    'metro/bay-ice':[.386,{'camphor-bed':2,'sorbet-window':1,'ice-bench':2,'water-urn':1}]
  };
  let items=0;
  for(const [owner,[y,fixtures]] of Object.entries(courts)){
    assert.equal(plans.sites.get(owner),'bank-court');
    assert.ok(!report.scope.unindexedSites.includes(owner));
    const found={};
    for(const r of records.filter(r=>r.id.startsWith(owner+'/'))){
      const q=report.proofs.find(o=>o.id===r.id);
      assert.equal(r.kind,'street-prop');assert.equal(q.evidence.level,'eye');
      assert.equal(q.evidence.centres,q.indices.length);
      found[r.fixture]=(found[r.fixture]||0)+1;items++;
      let count=0;
      for(const [n,i] of q.indices.entries()){
        const v=value(i),a=C.envelope(v),[m,h]=q.ground.samples[n];
        assert.equal(scene.objects[i].owner,owner);
        assert.ok(Math.abs(h-y)<.002&&a[4]>=h-.002&&[2,24].includes(m),[r.id,m,h,a[4]].join());
        assert.ok(!slots.has(q.slots[n]));slots.add(q.slots[n]);
        if(a[5]>h+4){
          assert.equal(r.fixture,'camphor-bed');assert.ok(a[5]<h+4.552);
          canopies.add(r.id);
        }
        if(v[17]===1&&Math.abs(a[4]-h)<.002){
          assert.ok(!feet.has(i));feet.add(i);count++;
        }
      }
      assert.equal(count,r.fixture.endsWith('-bench')?2:1);
    }
    assert.deepEqual(found,fixtures);
  }
  assert.deepEqual([items,slots.size,feet.size,canopies.size],[18,178,24,6]);
  t.diagnostic(JSON.stringify({bank:items,slots:slots.size,feet:feet.size,crownsAboveFour:canopies.size}));
});

test('six off-street arrivals use the existing market floor, not six copies of a roadside vehicle',t=>{
  const C=require('../scripts/city-shuttle-clearance.cjs');
  const cars=records.filter(r=>r.sourceKind==='lot-parked-car');
  const road=records.filter(r=>r.kind==='vehicle'&&r.placement==='curb');
  assert.deepEqual(cars.map(r=>r.slot),['w1','w2','w3','e1','e2','e3']);
  assert.equal(report.scope.verifiedLotCars,6);
  assert.equal(report.audit.observedCounts.roadsideParked,road.length);assert.ok(road.length>=3);
  const footprints=[],slots=new Set(),wheels=new Set(),curbs=new Set();
  for(const r of cars){
    const q=report.proofs.find(o=>o.id===r.id),proof=q.evidence,raw=plans.records.get(r.id).item;
    const mesh=parts(q),chassis=mesh.find(o=>o.id.endsWith('chassis'));
    assert.ok(r.stationary&&r.placement==='lot'&&r.kind==='vehicle'&&raw.kind===r.sourceKind);
    assert.equal(q.indices.length,78);assert.equal(proof.placement,'lot');
    assert.equal(scene.objects[proof.floorIndex].id,'metro/block-port-shift-market/shift-square');
    assert.equal(scene.objects[proof.curbIndex].id,'port-park-wait/square/curb-'+(r.side===1?'west':'east'));
    curbs.add(proof.curbIndex);
    assert.ok(q.ground.samples.every(([m,h])=>m===2&&Math.abs(h-.36)<.002));
    const gaps=proof.wheelGaps.filter(x=>x>.01&&x<.5);
    assert.equal(gaps.length,2);
    assert.ok(gaps.every(x=>Math.abs(x-(r.width>2?.2162:.3044))<.002));
    const bounds=C.envelope(chassis.v);
    assert.ok(footprints.every(other=>!C.overlap(bounds,other)));footprints.push(bounds);
    for(const o of mesh)if(o.id.endsWith('rubber'))wheels.add(o.index);
    for(const i of q.slots){assert.ok(!slots.has(i));slots.add(i);}
    assert.throws(()=>P.lotParked(scene,{...raw,placement:'curb'},mesh),/not-a-lot-car/);
    assert.throws(()=>P.lotParked(scene,{...raw,side:-raw.side},mesh),/not-a-lot-car/);
    assert.throws(()=>P.lotParked(scene,{...raw,curbRef:r.floorRef},mesh),/wrong-lot-neighbour/);
    assert.throws(()=>P.lotParked(scene,{...raw,floorRef:r.curbRef},mesh),/wrong-lot-neighbour/);
    assert.throws(()=>P.lotParked(scene,raw,mesh.filter(o=>!o.id.endsWith('rubber'))),/not-a-lot-car/);
    const tyre=mesh.find(o=>o.id.endsWith('rubber'));
    const dislodged=mesh.map(o=>o===tyre?{...o,v:o.v.slice()}:o);
    dislodged[mesh.indexOf(tyre)].v[1]+=.031;
    assert.throws(()=>P.lotParked(scene,raw,dislodged),/unsupported-lot-wheel/);
  }
  assert.deepEqual([slots.size,wheels.size,curbs.size],[468,24,2]);
  const local=records.filter(r=>r.id.startsWith('port-park-wait/square/')),tally={};
  for(const r of local){
    const q=report.proofs.find(o=>o.id===r.id);
    assert.equal(q.evidence.level,'eye');
    const row=tally[r.fixture]||=[0,0];row[0]++;row[1]+=q.slots.length;
    for(const i of q.slots){assert.ok(!slots.has(i));slots.add(i);}
  }
  assert.deepEqual(tally,{'bay-reading-post':[6,80],'parking-handoff-board':[1,19],
    'parking-wait-seat':[2,24],'parking-wait-lamp':[2,12]});
  assert.equal(slots.size,603);
  t.diagnostic(JSON.stringify({offStreet:cars.length,roadside:road.length,tyres:wheels.size,parkingFixtures:local.length}));
});

test('22 Elm blade assemblies have 22 unique plates and 154 native upload slots, not 88 independent signs',t=>{
  const rows=records.filter(r=>r.id.startsWith('metro/elm-blades/'));
  assert.equal(rows.length,22);assert.ok(!report.scope.unindexedSites.includes('metro/elm-blades'));
  const labels=['江边冰室','榆里旧书','风碗糖水','校门凉茶','南巷鱼丸'];
  const tiles=new Map(),slots=new Set(),walls=new Set(),hostFaces=new Set();
  for(const r of rows){
    const q=report.proofs[records.indexOf(r)],proof=q.evidence,components=parts(q);
    assert.equal(r.kind,'sign');assert.equal(r.mount,'projecting');
    assert.equal(components.length,7);assert.equal(q.slots.length,7);
    assert.equal(labels[proof.tile-18],proof.label);assert.equal(proof.glyphs,4);
    assert.ok(q.low>r.groundY+4&&q.high<r.groundY+15);
    assert.ok(q.ground.samples.every(([,y])=>Math.abs(y-.3775)<.001));
    assert.ok(Math.hypot(...r.normal.map((x,i)=>x-proof.normal[i]))<.00012);
    assert.ok(Math.abs(r.projection-proof.extension)<.001);
    const host=proof.wall,stem=r.id.slice('metro/elm-blades/'.length).split('-blade-')[0];
    assert.equal(host,'metro/oldtown-east-courts/'+stem+'-wall');
    assert.equal(scene.objects[proof.wallIndex].id,host);
    assert.equal(value(proof.wallIndex)[17],1);
    walls.add(host);hostFaces.add(host+'/'+r.normal[0]);q.slots.forEach(k=>slots.add(k));
    tiles.set(proof.tile,(tiles.get(proof.tile)||0)+1);
    const copy=()=>components.map(o=>({...o,v:o.v.slice()}));
    const overlap=copy(),hidden=copy();
    overlap[4].v[1]=overlap[3].v[1];hidden[3].v[5]=.01;
    for(const c of [overlap,hidden])assert.throws(()=>P.sign(scene,r,c),/overlapping-elm/);
    assert.throws(()=>P.sign(scene,{...r,id:r.id.replace(/parcel-\d+-/,'parcel-9-')},components),/wrong-elm-wall/);
  }
  assert.equal(walls.size,17);assert.equal(hostFaces.size,22);assert.equal(slots.size,154);
  assert.equal(tiles.size,5);assert.equal(report.audit.counts,null);
  t.diagnostic(JSON.stringify({signed:rows.length,walls:walls.size,slots:slots.size,tiles:Object.fromEntries(tiles)}));
});

test('real ferry and chess work counters keep their feet on river paving and their lamps attached, not extra roadside signs',t=>{
  const C=require('../scripts/city-shuttle-clearance.cjs');
  const section=records.filter(r=>r.id.startsWith('river-duty/'));
  const slots=new Set(),feet=new Set();
  const expected={'ferry-board':[28,25,4],'chess-record':[28,37,4]};
  for(const [key,counts] of Object.entries(expected)){
    const owner='river-duty/'+key,rows=section.filter(r=>r.id.startsWith(owner+'/')),v=new Map();
    assert.deepEqual(rows.map(r=>r.id),['canopy','writer','light'].map(n=>owner+'/'+n));
    assert.ok(!report.scope.unindexedSites.includes(owner));
    assert.ok(!report.cadence.some(q=>q.owner===owner));
    for(const [k,r] of rows.entries()){
      const q=report.proofs[records.indexOf(r)];
      assert.equal(r.kind,'street-prop');assert.equal(q.evidence.level,'eye');
      assert.equal(q.evidence.centres,counts[k]);assert.equal(q.slots.length,counts[k]);
      for(const [j,i] of q.indices.entries()){
        const obj=scene.objects[i],piece=value(i),[m,y]=q.ground.samples[j];
        assert.equal(obj.owner,owner);
        assert.ok(m===24&&Math.abs(y-.43)<.001,[obj.id,m,y].join());
        assert.ok(!slots.has(q.slots[j]));
        slots.add(q.slots[j]);v.set(obj.id.slice(owner.length+1),piece);
      }
    }
    for(const side of [-1,1]){
      const shoe='counter-shoe-'+(side*.73),leg='counter-leg-'+(side*.73);
      const pairs=[[shoe,leg],...[-1,1].map(n=>{
        const id='rain-foot-'+side+'-'+n;
        return [id,'leg-'+id];
      })];
      for(const [id,post] of pairs){
        const a=v.get(id),b=v.get(post);
        assert.ok(a[17]===1&&b[17]===1&&Math.abs(a[1]-a[4]-.43)<.002);
        assert.ok(Math.abs(a[0]-b[0])+b[3]<a[3]&&Math.abs(a[2]-b[2])+b[5]<a[5]);
        assert.ok(b[1]-b[4]<a[1]+a[4]&&b[1]+b[4]>a[1]+a[4]);feet.add(owner+'/'+id);
      }
    }
    // The post enters the raised lip of the tabletop; measuring only to
    // the main board would make the shaft appear to float 1.5mm high.
    const light=v.get('light-post'),back=v.get('counter-back'),desk=v.get('counter');
    assert.ok(C.overlap(C.envelope(back),C.envelope(desk)));
    assert.ok(back[1]-back[4]<desk[1]+desk[4]&&desk[1]-desk[4]<back[1]+back[4]);
    assert.ok(light[16]===2&&light[17]===1&&back[17]===1&&desk[17]===1);
    assert.ok(Math.abs(light[0]-back[0])<back[3]&&Math.abs(light[2]-back[2])<back[5]);
    assert.ok(light[1]-light[4]>back[1]-back[4]&&light[1]-light[4]<back[1]+back[4]);
    assert.ok(v.get('light-wick')[12]>1);
    const ledge=v.get('writing-ledge');
    assert.ok(ledge[17]===1&&desk[1]+desk[4]>ledge[1]-ledge[4]);
    assert.ok(C.overlap(C.envelope(ledge),C.envelope(desk)));
    // Probe a point strictly inside both the inclined brace and each
    // board. Mere overlap of their axis-aligned envelopes is insufficient.
    for(const side of [-1,1]){
      const beam=v.get('writing-wing-'+side),sn=Math.sin(beam[24]),cs=Math.cos(beam[24]);
      assert.ok(beam[16]===2&&beam[17]===1&&beam[6]===0&&beam[25]===0);
      for(const [board,y,z] of [[desk,desk[1]-desk[4]+.001,desk[2]+desk[5]-.001],
        [ledge,beam[1]+(beam[4]-.001)*cs,beam[2]+(beam[4]-.001)*sn]]){
        assert.ok(Math.abs(beam[0]-board[0])<board[3]&&Math.abs(y-board[1])<board[4]&&Math.abs(z-board[2])<board[5]);
        const dy=y-beam[1],dz=z-beam[2];
        assert.ok(Math.abs(dy*cs+dz*sn)<beam[4]&&Math.abs(dz*cs-dy*sn)<beam[3]);
      }
    }
    // Reachable low trays have their own physical support. Intersect
    // both brace axes with the solid desk leg and the actual tray; a
    // matching height or an overlapping AABB alone would not suffice.
    const tray=v.get('low-ledge'),right=v.get('counter-leg-0.73');
    function contains(board,p){
      assert.ok(board[6]===0&&board[24]===0&&board[25]===0&&board[17]===1);
      assert.ok(p.every((a,k)=>Math.abs(board[k]-a)<board[k+3]));
    }
    for(const id of ['pullout-arm','pullout-brace']){
      const a=v.get(id),sn=Math.sin(a[24]);
      assert.ok(a[16]===2&&a[17]===1&&a[25]===0);
      const direction=[Math.sin(a[6])*sn,Math.cos(a[24]),Math.cos(a[6])*sn];
      for(const [sign,target] of [[-1,right],[1,tray]])
        contains(target,direction.map((d,k)=>a[k]+sign*d*(a[4]-.001)));
    }
    contains(tray,Array.from(v.get('pullout-rail').subarray(0,3)));
    const surface=v.get(key==='ferry-board'?'low-stamp-pad':'low-score');
    const touch=require('../js/city-shuttle-river-duty').TYPES.find(q=>q.id===key).lowTouch;
    contains(surface,touch);
    contains(tray,[touch[0],surface[1]-surface[4]+.001,touch[2]]);
    assert.equal(v.has('stand-mark-1'),false);assert.equal(v.has('stand-mark--1'),false);
  }
  assert.equal(slots.size,126);assert.equal(feet.size,12);assert.equal(section.length,6);
  assert.equal(report.audit.counts,null);
  t.diagnostic(JSON.stringify({riverFixtures:section.length,feet:feet.size,slots:slots.size}));
});
