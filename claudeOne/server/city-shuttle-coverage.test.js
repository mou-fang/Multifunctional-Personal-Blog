'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const C=require('../scripts/city-shuttle-clearance.cjs'),V=require('../scripts/city-shuttle-vacancy.cjs');
const X=require('../scripts/city-shuttle-coverage.cjs'),Scene=require('../js/city-shuttle-scene');
const City=require('../js/city-shuttle-city'),Audit=require('../js/city-shuttle-city-audit');
const scene=Scene.build({render:true}),p=X.expandSurvey(scene),m=p.manifests.voids;
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const positives=()=>p.audit.observedEmpty.filter(x=>p.proofs[p.evidence.voids.records.find(r=>r.id===x.id).scanRef].claim==='existence-only');

test('partitioning a centre domain preserves strict sub-millimetre openings across all four tile corners',()=>{
  const domain=[-80,-80,80,80],centres=C.expand(domain,-7.5);
  const boxes=[[-80,-80,-7.5001,80],[7.5001,-80,80,80],[-80,-80,80,-7.5001],[-80,7.5001,80,80]];
  const seen=[];
  const result=X.tileSweep([centres],b=>{seen.push(b);return boxes.filter(o=>C.overlap(o,b));},72.5);
  assert.equal(result.queries,4);assert.equal(result.hits.length,4);
  assert.ok(seen.every(b=>C.inside(b,[-7.5,-7.5,7.5,7.5])));
  for(const {rect} of result.hits){
    assert.ok(C.inside(domain,rect)&&rect[2]-rect[0]>15&&rect[3]-rect[1]>15);
    assert.ok(!boxes.some(b=>C.overlap(b,rect)));
  }
  boxes[1][0]=7.4999;
  assert.equal(X.tileSweep([centres],()=>boxes,72.5).hits.length,0);
  assert.throws(()=>Array.from(X.tiles(centres,0)));
});

test('tiled and global existence agree over 150 deterministic scenes, including a thin final tile',()=>{
  let seed=18;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>9)%120;
  for(let i=0;i<150;i++){
    const domain=[-35,-41,41.01,56.97];
    const obstacles=Array.from({length:rnd()},()=>{
      const x=rnd()-60,z=rnd()-60;return [x,z,x+rnd()/3,z+rnd()/3];
    });
    const local=X.tileSweep([C.expand(domain,-7.5)],b=>obstacles.filter(o=>C.overlap(o,b)),20.33);
    assert.equal(local.hits.length>0,!!C.gap(domain,obstacles),'trial '+i);
  }
});

test('manifest remains independent, pending includes all inconclusive attempts, no complete-city claim',t=>{
  const {planned,pending}=V.planIndex(scene,V.defaultPlan());
  assert.deepEqual(m.regions,[...planned,...pending]);
  // The mapped quay remains a distinct land obligation after verification.
  const quay='index/metro/city-ground/port-crane-quay/0';
  assert.equal(m.ids.length,129);
  assert.equal(m.ids.filter(id=>id===quay).length,1);
  const land=Object.values(p.proofs).find(r=>r.domain.id===quay);
  assert.equal(land.proof,'mapped-landside-paving');
  assert.equal(land.claim,'existence-only');assert.equal(land.domain.layer,'ground');
  assert.equal(p.worldKey,hash(scene.packed));
  assert.deepEqual(Audit.report(p).voids,p.audit);
  assert.deepEqual(p.scope.pending,p.audit.missing);
  assert.ok(p.scope.unresolved.every(r=>p.scope.pending.includes(r.id)));
  assert.equal(p.audit.observed+p.scope.pending.length,m.ids.length);
  assert.equal(p.version,20);assert.equal(p.scope.method,'halo-centre-sweep-v20');
  t.diagnostic(JSON.stringify({worldKey:p.worldKey,observed:p.audit.observed,expected:p.audit.expected,
    witnesses:p.audit.observedEmpty.length,pending:p.scope.pending.length,city:p.audit.count}));
  assert.equal(p.audit.status,'incomplete');assert.equal(p.audit.count,null);
  assert.ok(p.audit.observed>8);
  assert.deepEqual(p.audit.errors,['missing-or-incomplete-evidence','unverified-count:'+p.scope.pending.length]);
  for(const [key,proof] of Object.entries(p.proofs))
    assert.equal(key,'proof/'+hash(JSON.stringify({worldKey:p.worldKey,proof})));
  const touched=Object.values(p.proofs).filter(r=>r.sweep);
  assert.equal(touched.length,14);
  for(const {domain:r,sweep} of touched){
    assert.ok(sweep.inBounds.queries);
    assert.equal(sweep.crossBoundary.queries>0,!C.inside(C.expand(r.bounds,-7.5),sweep.centres));
  }
});

test('forged grass and missing supports cannot turn a plate into a usable positive; paint alone proves no negative',()=>{
  const r=m.regions.find(a=>a.note?.kind==='surface'&&a.layer==='ground');
  const index=V.indexScene(scene,[{surface:r.note.ref,bounds:[-2640,-2560,-2600,-2530]}]);
  const s=index.lookup.get(r.note.ref),v=s.v.slice();
  for(const [k,value] of [[0,0],[3,3],[6,.2],[10,3],[16,1],[17,0],[24,.2],[25,.3]]){
    const changed={...s,v:v.slice()};changed.v[k]=value;
    index.lookup.set(s.id,changed);
    assert.equal(X.scanPlate(index,r).state,'unknown');
  }
  index.lookup.delete(s.id);assert.equal(X.scanPlate(index,r).state,'unknown');
  const body={...s,v:s.v.slice(),a:s.a.slice()};body.v[17]=0;
  index.lookup.set(s.id,s);
  const local={...r,bounds:[-2640,-2560,-2600,-2530],note:{...r.note,includeHalo:[-2647.5,-2567.5,-2592.5,-2522.5]}};
  assert.equal(X.scanPlate({...index,query:()=>[s,body]},local).state,'unknown');
});

test('every retained existence example is supported, non-overlapping, and replayable against native WASM',async t=>{
  const wasm=fs.readFileSync(path.join(__dirname,'..',
    fs.readFileSync(path.join(__dirname,'../js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1]));
  const {instance}=await WebAssembly.instantiate(wasm),e=instance.exports;
  let n=0;
  for(let i=0;i<scene.packed.length;i+=26)if(scene.packed[i+17]>.5)n++;
  const ptr=e.scene_buffer(n);assert.ok(ptr);
  const solid=new Float32Array(e.memory.buffer,ptr,n*26);
  for(let i=0,j=0;i<scene.packed.length;i+=26)if(scene.packed[i+17]>.5){
    solid.set(scene.packed.subarray(i,i+26),j);j+=26;
  }
  assert.equal(e.scene_commit(n),n);
  const list=positives(),seen=[];
  assert.ok(list.length>0&&list.some(r=>r.id.startsWith('boundary/')));
  let probes=0;
  for(const {id,rect} of list){
    const row=p.evidence.voids.records.find(r=>r.id===id),q=p.proofs[row.scanRef];
    const plate=City.MAP.surfaces.find(s=>'metro/city-ground/'+s.id===q.replay.domain.surface);
    assert.ok(C.inside(row.bounds,rect));
    if(q.proof==='paving-over-water'){
      assert.equal(q.material,2);assert.ok(q.floorY>q.waterY&&q.margin>=.3);
      const support=scene.packed.subarray(26*q.surfaceIndex,26*q.surfaceIndex+26);
      const water=scene.packed.subarray(26*q.waterIndex,26*q.waterIndex+26);
      assert.ok(support[17]===1&&water[17]===0&&water[10]===3);
      assert.ok(C.flatContains(support,C.expand(rect,.30))&&C.flatContains(water,C.expand(rect,.30)));
    }else if(q.proof==='mapped-landside-paving'){
      assert.equal(q.material,2);assert.ok(q.floorY>q.landY&&q.margin>=.3);
      const support=scene.packed.subarray(26*q.surfaceIndex,26*q.surfaceIndex+26);
      const land=scene.packed.subarray(26*q.landIndex,26*q.landIndex+26);
      assert.ok(support[17]===1&&land[17]===1&&land[10]===7);
      assert.ok(C.flatContains(support,C.expand(rect,.30))&&C.flatContains(land,C.expand(rect,.30)));
      assert.ok(!C.overlap(C.expand(rect,.30),q.fishing));
    }else if(q.proof==='welded-terrain-witness'){
      assert.equal(row.layer,'coast');assert.equal(q.material,7);assert.ok(q.margin>.3);
      assert.ok(q.replay.footing.length>0);
    }else assert.ok(plate&&!plate.water);
    assert.equal(q.replay.proof,'clear-prism');assert.deepEqual(q.replay.candidateMeshes,[]);
    assert.deepEqual(q.replay.reservations,[]);
    if(row.layer==='seam')assert.ok(!C.inside(q.domain.note.inner,rect)&&C.overlap(q.domain.note.inner,rect));
    const [x0,z0,x1,z1]=rect;
    assert.ok(x1-x0>15&&z1-z0>15);
    assert.ok(!seen.some(b=>C.overlap(b,rect)),'do not count a single physical example twice');
    seen.push(rect);
    if(row.layer==='underpass'){
      const {overhead}=q;
      assert.ok(overhead.soffit-q.floorY>=4);
      assert.equal('under/'+overhead.route.roadId,row.id);
      for(const k of [overhead.surfaceIndex,overhead.girderIndex]){
        const v=scene.packed.subarray(26*k,26*k+26);
        assert.ok(C.flatContains(v,rect)&&v[17]===1);
        assert.equal(scene.objects[k].owner,'metro/road-'+overhead.route.roadId);
      }
      // The native probe above and below must not resolve to the same plane.
      const x=(x0+x1)/2,z=(z0+z1)/2;
      assert.ok(Math.abs(e.floor_height(x,z,overhead.route.top+.05,.45)-overhead.route.top)<.01);
    }
    const nx=Math.ceil(x1-x0),nz=Math.ceil(z1-z0);
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const x=x0+.27+(x1-x0-.54)*i/nx,z=z0+.27+(z1-z0-.54)*j/nz;
      assert.ok(Math.abs(e.floor_height(x,z,.56,1.2)-q.floorY)<.001,id);
      assert.equal(e.floor_material(x,z,.56,1.2),q.material??7,id);
      for(const h of [.3,.7,1.1,1.55]){assert.equal(e.static_space_clear(x,q.floorY+h,z,.24),1,id);probes++;}
    }
  }
  t.diagnostic('native static clearance probes: '+probes+' in '+list.length+' examples (not a citywide count)');
});

const Roads=require('../scripts/city-shuttle-road-coverage.cjs');
const projected=new Set([
  'thin-projective-union','active-route-or-exterior','station-drive-or-exterior',
  'court-drive-or-exterior','express-drive-or-exterior','link-drive-or-exterior',
  'dock-drive-or-exterior','bay-drive-or-exterior','bank-drive-or-exterior'
]);
test('real lane decks or exact narrow dimensions only, no blanket exclusion of envelope, coast or underpass',()=>{
  const matches=Object.values(p.proofs).filter(q=>q.domain.layer==='network');
  assert.equal(matches.length,City.ROADS.length);
  let through=0,narrow=0;
  for(const q of matches){
    const r=q.domain;
    if(q.state==='unknown'){
      assert.ok(p.scope.pending.includes(r.id));
      continue;
    }
    assert.equal(q.state,'scanned');
    assert.ok(!q.reason);
    if(projected.has(q.proof)){
      assert.equal(q.claim,'own-carriageway-layer-only');
      assert.equal(q.counts.slabs,r.note.segments);
      assert.ok(q.cert.upper<7.5);
      continue;
    }
    assert.equal(q.route.slabs.length,r.note.segments);
    assert.equal(q.route.caps.length,2);
    if(q.proof==='strict-threshold-not-reached'){
      narrow++;assert.ok(Math.min(r.bounds[2]-r.bounds[0],r.bounds[3]-r.bounds[1])<=15);
      continue;
    }
    through++;
    assert.equal(q.proof,'every-centre-on-traffic-deck');assert.ok(q.route.lanes>0);
    const bounds=C.expand(q.support.envelope,-7.5);
    assert.deepEqual(bounds,q.centres);
    const site=scene.sites.find(s=>s.kind==='road'&&s.roadId===q.route.id),all=[];
    for(let i=site.start;i<site.start+site.count;i++){
      const v=scene.packed.subarray(i*26,i*26+26);
      if(v[17]!==1||!(v[v[16]===3?12:10]===11||scene.objects[i].id.includes('/box-girder-')))continue;
      all.push(i);assert.ok(C.inside(q.support.envelope,C.envelope(v)));
    }
    assert.deepEqual(q.support.indices,all);
    // Compare the union with the whole centre domain, not a count of
    // successful endpoint inspections. Any open strip must fail.
    const pieces=[...q.route.slabs,...q.route.caps];
    assert.equal(C.gap(bounds,pieces.map(a=>a.centres),0,0),null);
    for(const {index,centres,deck} of pieces){
      const v=scene.packed.subarray(index*26,index*26+26);
      assert.equal(v[17],1);assert.equal(v[10],11);
      if(deck){
        assert.ok(q.grade.planes.least>.01&&q.grade.native.errors===0);
        const xs=deck.corners.map(p=>p[0]),zs=deck.corners.map(p=>p[2]);
        const actual=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
        assert.ok(C.inside(actual,centres));
        for(const i of deck.triangles){
          assert.equal(scene.packed[i*26+16],3);assert.equal(scene.packed[i*26+17],1);
        }
      }else assert.ok(C.flatContains(v,centres));
      assert.ok(C.inside(bounds,centres));
    }
  }
  assert.ok(through&&narrow);
  for(const road of City.ROADS.filter(a=>a.points.some(p=>p[1]>4))){
    const id='under/'+road.id;
    assert.ok(p.scope.pending.includes(id)||p.audit.observedEmpty.some(o=>o.id===id));
  }
});

test('known names, passenger routes and metadata are not substitutes for physics',()=>{
  const index=Roads.roadIndex(scene),id='metro/road-port-cross/';
  const r=m.regions.find(r=>r.id==='network/port-cross');
  assert.equal(Roads.inspectAxis(index,r).state,'scanned');
  for(const piece of ['surface-0','deck-join-0','deck-join-1']){
    const original=index.get(id+piece);
    index.delete(original.id);assert.equal(Roads.inspectAxis(index,r).state,'unknown');
    for(const k of [0,1,3,4,5,6,10,16,17,24,25]){
      const v=original.v.slice();v[k]+=.05;
      index.set(original.id,{...original,v});
      assert.equal(Roads.inspectAxis(index,r).state,'unknown',piece+' value '+k);
    }
    index.set(original.id,{...original,roadId:'unrelated'});
    assert.equal(Roads.inspectAxis(index,r).state,'unknown');
    index.set(original.id,original);
  }
  assert.equal(Roads.inspectAxis(index,{...r,bounds:C.expand(r.bounds,1)}).state,'unknown');
  const ramp=m.regions.find(r=>r.id==='network/ring-express');
  assert.equal(Roads.inspectAxis(index,ramp).state,'unknown');
});

test('lower-layer witnesses require a real soffit, a deck and a separate supported floor',()=>{
  const U=require('../scripts/city-shuttle-under-coverage.cjs');
  const list=p.evidence.voids.records.filter(r=>r.layer==='underpass'&&r.emptyRects.length);
  assert.ok(list.length>=2);
  for(const row of list){
    const proof=p.proofs[row.scanRef],domain=proof.domain,w=proof.replay.domain;
    const index=V.indexScene(scene,[w]);
    assert.equal(U.lowerProof(index,domain,[w],[]).proof,'continuous-lower-witness');
    assert.equal(U.lowerProof(index,domain,[w],[w.bounds]).state,'unknown');
    for(const id of [w.paired,w.overhead,w.surface]){
      const original=index.lookup.get(id);index.lookup.delete(id);
      assert.equal(U.lowerProof(index,domain,[w],[]).state,'unknown');
      index.lookup.set(id,original);
    }
    const girder=index.lookup.get(w.paired),bad=girder.v.slice();bad[17]=0;
    index.lookup.set(girder.id,{...girder,v:bad});
    assert.equal(U.lowerProof(index,domain,[w],[]).state,'unknown');
  }
});

test('graded decks need the actual welded faces and an independent physical check, with lower levels still open',()=>{
  const index=Roads.roadIndex(scene);
  const routes=Object.values(p.proofs).filter(q=>q.grade);
  assert.equal(routes.length,4);
  for(const q of routes){
    const r=q.domain;
    assert.ok(q.grade.native.probes>=630000&&q.grade.planes.least>.01);
    assert.equal(Roads.inspectAxis(index,r).state,'unknown');
    assert.equal(Roads.inspectAxis(index,r,()=>null).state,'unknown');
    assert.equal(Roads.inspectAxis(index,r,()=>({...q.grade,native:{...q.grade.native,errors:1}})).state,'unknown');
    const name='metro/road-'+r.note.ref+'/wearing-course-12b';
    const saved=index.get(name);
    for(const k of [0,1,4,8,12,16,17]){
      const v=saved.v.slice();v[k]+=.01;
      index.set(name,{...saved,v});
      assert.equal(Roads.inspectAxis(index,r,()=>q.grade).state,'unknown');
    }
    index.set(name,saved);
    assert.equal(Roads.inspectAxis(index,r,()=>q.grade).state,'scanned');
    assert.ok(p.scope.pending.includes('under/'+r.note.ref));
  }
});

const Water=require('../scripts/city-shuttle-water-coverage.cjs');
test('the water complement preserves needle overlaps, merged supports, and an unknown exterior',()=>{
  const b=[0,0,40,40];
  const cells=Water.waterCells(b,[[20,-1,21,7],[20,7,21,23],[20,23.0001,21,47],[3,3,4,4]]);
  assert.ok(cells.some(q=>q[0]===20&&q[2]===21&&q[1]===23&&q[3]===23.0001));
  const v=Array(26).fill(0);v[10]=3;
  const plate={index:0,v,a:[0,0,40,40,-1.3,-1]};
  const r={bounds:b,note:{includeHalo:C.expand(b,7.5)}};
  const check=boxes=>Water.certifyWater(r,plate,{query:()=>boxes.map((rect,i)=>{
    const v=Array(26).fill(0);v[17]=1;
    return {id:'support/'+i,index:i+1,v,a:[...rect,100,105]};
  })});
  assert.equal(check([]).state,'excluded');
  // Exterior is not presumed to be water. Even a terminal five-and-a-
  // half metre strip can hide the inscribed portion of an edge case.
  assert.equal(check([[0,0,5.5,40]]).state,'unknown');
  assert.equal(check([[0,0,4.5,40]]).state,'excluded');
  assert.equal(check([[11,12,18,32],[18,12,25,32]]).state,'unknown');
  assert.equal(check([[11,12,28,32]]).state,'unknown');
  assert.equal(Water.certifyWater({...r,bounds:C.expand(b,1)},plate,{query:()=>[]}).state,'unknown');
});

test('water claims survive actual halo checks; quays and elevated decks cannot be excluded as water',()=>{
  const water=Object.values(p.proofs).filter(q=>q.proof==='water-intersects-every-centre');
  assert.ok(water.length>=4);
  const index=V.indexScene(scene,water.map(q=>({surface:q.domain.note.ref,bounds:q.halo})));
  for(const q of water){
    assert.equal(q.state,'excluded');assert.equal(q.reason,'water');
    assert.ok(C.inside(q.centres,q.domain.bounds));
    assert.ok(q.inset<7.5/Math.SQRT2);
    assert.equal(C.gap(q.centres,q.cells,0,q.inset),null);
    const s=index.lookup.get(q.domain.note.ref);
    assert.equal(s.v[10],3);assert.equal(s.v[17],0);
    for(const cell of q.cells){
      assert.ok(C.flatContains(s.v,cell));
      for(const o of index.query(cell)){
        if(o.v[17]&&o.a[5]>=q.floorY)assert.ok(!C.overlap(cell,o.a),o.id);
      }
    }
  }
  const oldQuay=Object.values(p.proofs).find(q=>q.domain.id==='index/metro/city-ground/north-canal/3');
  assert.notEqual(oldQuay.state,'excluded');assert.equal(oldQuay.waterConflict,'ground/east-quay');
});

test('mixed water positives need a vetted physical quay and cannot be made from floating visual geometry',()=>{
  const list=Object.values(p.proofs).filter(q=>q.proof==='paving-over-water');
  assert.ok(list.length>=4);
  const idx=V.indexScene(scene,list.map(q=>({bounds:C.expand(q.emptyRects[0],.5),surface:q.replay.domain.surface})));
  for(const q of list){
    const o=idx.lookup.get(q.replay.domain.surface);
    assert.ok(Water.validPaving(o));
    for(const k of [0,1,2,3,4,5,6,10,16,17,24,25]){
      const v=o.v.slice();v[k]+=.1;
      assert.equal(Water.validPaving({...o,v}),false);
    }
    assert.equal(Water.validPaving({...o,site:{id:'unregistered',kind:'dock'}}),false);
    assert.ok(idx.query(C.expand(q.emptyRects[0],.30)).every(t=>t===o||t.a[5]+C.PAD<q.floorY));
  }
  assert.ok(p.scope.pending.includes('index/metro/city-ground/main-river/0'));
});

const Terrain=require('../scripts/city-shuttle-terrain-coverage.cjs');
test('terrain support welds exact edges only; inward holes and nearly coincident seams remain visible',()=>{
  const a=[[0,0],[0,40],[40,40]],b=[[0,0],[40,40],[40,0]],rect=[4,4,36,36];
  const plain=Terrain.weld([a,b]);
  assert.equal(plain.length,4);assert.ok(Terrain.contains(plain,rect));
  assert.equal(Terrain.weld([a,b,b]),null);
  assert.equal(Terrain.weld([a,b.slice().reverse()]),null);
  assert.ok(!Terrain.contains(Terrain.weld([a]),rect));
  assert.ok(!Terrain.contains(Terrain.weld([a,[[0,0],[40,39.99999],[40,0]]]),rect));
  const hole=Terrain.edges(C.corners([12,13,12.0001,14]));
  assert.ok(!Terrain.contains([...plain,...hole],rect));
  assert.ok(!Terrain.contains([...plain,...hole],[12.00001,13.2,12.00008,13.8]));
  assert.ok(!Terrain.contains(plain,[1,1,40,39]));
  assert.ok(!Terrain.contains(plain,[45,45,66,66]));
});

test('south coast witness requires actual horizontal solid terrain, verified by independent area clipping',()=>{
  const {clip}=require('../scripts/city-shuttle-bridge-faces.cjs');
  const q=Object.values(p.proofs).find(q=>q.domain.id==='coastal/south-coast-waterline');
  assert.equal(q.proof,'welded-terrain-witness');
  const b=C.expand(q.emptyRects[0],.30),rect=C.corners(b);
  const local=V.indexScene(scene,[{bounds:b}]);
  const seen=local.query(b).filter(o=>o.a[5]+C.PAD>=q.floorY);
  let area=0;
  for(const o of seen){
    assert.ok(Terrain.physical(o)&&q.replay.footing.includes(o.index));
    const {v}=o;
    const part=clip(rect,[0,3,6].map(i=>[v[i],v[i+2]]));
    for(const [[x,z],[u,w]] of Terrain.edges(part))area+=(z*u-x*w)/2;
    for(const k of [1,4,7,12,16,17]){
      const bad=v.slice();bad[k]+=1;
      assert.equal(Terrain.physical({...o,v:bad}),false);
    }
    assert.equal(Terrain.physical({...o,site:{id:'fake',kind:'terrain'}}),false);
  }
  assert.ok(Math.abs(area-(b[2]-b[0])*(b[3]-b[1]))<1e-6);
  assert.equal(V.reservations({bounds:b},q.floorY,local).length,0);
  assert.ok(p.scope.pending.includes('coastal/south-coast-high-ground'));
});

const Width=require('../scripts/city-shuttle-corridor-width.cjs');
const Station=require('../scripts/city-shuttle-station-coverage.cjs');
test('nominal widths prove nothing when two thin decks cross, or a bulbous end cap is present',()=>{
  function body(w,d,shape,yaw=0){
    const v=new Float32Array(26);
    v[3]=w;v[4]=.2;v[5]=d;v[6]=yaw;v[16]=shape;v[17]=1;v[23]=1;
    return Width.projection(v);
  }
  const a=body(6,80,0),b=body(6,80,0,Math.PI/2);
  assert.ok(Width.certificate([a])&&Width.certificate([b]));
  assert.equal(Width.certificate([a,b]),null);
  assert.equal(Width.certificate([a,body(8,8,2)]),null);
  assert.equal(Width.certificate([a,null]),null);
});

// Independent verifier: do not re-run the solver, its broad phase or its
// covers predicates. Test the supplied exterior point against every
// original projection. For inclined boxes project the eight vertices.
function outside(v,x,z){
  if(v[16]===2)return Math.hypot(x-v[0],z-v[2])>v[3]+.004;
  let poly;
  if(v[16]===3)poly=[0,3,6].map(i=>[v[i],v[i+2]]);
  else{
    const c=Math.cos(v[6]),s=Math.sin(v[6]),depths=[];
    for(const a of [-v[4],v[4]])for(const b of [-v[5],v[5]])
      depths.push(Math.sin(v[24])*a+Math.cos(v[24])*b);
    poly=C.corners([-v[3],Math.min(...depths),v[3],Math.max(...depths)])
      .map(([a,b])=>[v[0]+a*c+b*s,v[2]+b*c-a*s]);
  }
  const tangents=Terrain.edges(poly).map(([[a,b],[c,d]])=>((c-a)*(z-b)-(d-b)*(x-a))/Math.hypot(c-a,d-b));
  return Math.min(...tangents)<-.004&&Math.max(...tangents)>.004;
}
test('replay every dyadic road cell against the full physical union, including opposing legs and closure',t=>{
  const list=Object.values(p.proofs).filter(q=>projected.has(q.proof));
  assert.deepEqual(new Set(list.map(q=>q.proof)),projected);
  t.diagnostic(JSON.stringify({projected:list.length,types:[...projected],bankRoads:list.filter(
    q=>q.proof==='bank-drive-or-exterior').map(q=>q.road)}));
  const engine=require('../scripts/city-shuttle-civic-seams.cjs').loadPhysics(scene);
  const world=new (require('../js/city-shuttle-life').World)();
  const routes=new Map(world.routes.map(r=>[r.id,r])),Streets=require('../js/city-shuttle-streets');
  for(const id of ['woodland-east-link','woodland-return','woodland-west-link','rain-west-detour','wetland-east-link'])
    assert.ok(list.some(q=>q.road===id&&q.cert.traffic?.length));
  for(const id of ['south-ramp-east','north-ramp-west','port-ramp','airport-service','oldtown-riverlane'])
    assert.ok(list.some(q=>q.road===id));
  const stations=Streets.ROADS.filter(r=>r.station?.stop);
  assert.equal(stations.length,4);
  for(const r of stations)assert.ok(list.some(q=>q.road===r.id&&q.proof==='station-drive-or-exterior'));
  assert.ok(list.some(q=>q.road==='ring-express'&&q.proof==='express-drive-or-exterior'));
  assert.ok(list.some(q=>q.road==='north-link'&&q.proof==='link-drive-or-exterior'));
  assert.ok(list.some(q=>q.road==='west-bridge-approach'&&q.proof==='bay-drive-or-exterior'));
  assert.ok(list.some(q=>q.road==='financial-north'&&q.proof==='bank-drive-or-exterior'));
  for(const id of ['port-west','port-gate'])
    assert.ok(list.some(q=>q.road===id&&q.proof==='dock-drive-or-exterior'));
  let total=0;
  for(const q of list){
    const {cert}=q,codes=Buffer.from(cert.tree,'base64');
    const faces=q.indices.map(i=>scene.packed.subarray(26*i,26*i+26));
    const supports=faces.map(v=>C.envelope(v));
    assert.equal(new Set(q.indices).size,faces.length);
    assert.ok(supports.every(a=>C.inside(cert.domain,a)));
    const site=scene.sites.find(o=>o.roadId===q.road&&o.kind==='road');
    const all=[];
    for(let i=site.start;i<site.start+site.count;i++){
      const v=scene.packed.subarray(26*i,26*i+26);
      if(v[17]===1&&(v[v[16]===3?12:10]===11||scene.objects[i].id.includes('/box-girder-')))all.push(i);
    }
    assert.deepEqual(q.indices,all);
    const ticks=new Map();
    if(q.proof==='bank-drive-or-exterior'){
      const Bank=require('../scripts/city-shuttle-bank-coverage.cjs');
      const {surfaces}=require('../scripts/city-shuttle-express-coverage.cjs');
      const {measure}=require('../scripts/city-shuttle-surface-area.cjs');
      const catalogue=Width.catalogue(scene,r=>r.id===q.road||r.id==='science-west');
      const item=catalogue.get(q.road),bank=surfaces(item),approach=surfaces(catalogue.get('science-west'));
      assert.deepEqual(q.area,measure(faces));assert.equal(q.area.parts,147);
      assert.ok(q.area.lower>22968&&q.area.upper<22970);
      assert.deepEqual(Bank.layout(scene,item,engine),q.plan);
      const {guards,...run}=Bank.drive(item.road,engine,world,bank,approach,q.plan.transition,scene,undefined,true);
      assert.deepEqual(run,q.run);
      assert.equal(world.trafficFootprints.length,q.initialTraffic);
      assert.ok(run.wheels===4*run.tick&&run.worst<.42&&run.distance>2205&&run.blind>270);
      assert.ok(run.ends.every(p=>scene.objects[p.index].owner==='metro/road-science-west'));
      for(const g of guards){
        assert.ok(!ticks.has(g.tick));ticks.set(g.tick,g);
        assert.ok(!g.approach&&!g.transition);
        const x=Math.abs(g.x+1750);
        assert.ok(x<17.45||x>22.55);
      }
      assert.ok(q.cert.traffic.some(g=>g.leg===0&&g.x< -1800));
      assert.ok(q.cert.traffic.some(g=>g.leg<0&&g.z> -1380&&g.table===q.plan.transition.table));
      assert.ok(q.cert.traffic.some(g=>g.leg>0&&g.z< -1380&&g.table===q.plan.transition.table));
    }
    if(q.proof==='bay-drive-or-exterior'){
      const Bay=require('../scripts/city-shuttle-bay-coverage.cjs');
      const Link=require('../scripts/city-shuttle-link-coverage.cjs');
      const {surfaces}=require('../scripts/city-shuttle-express-coverage.cjs');
      const {measure}=require('../scripts/city-shuttle-surface-area.cjs');
      const catalogue=Width.catalogue(scene,r=>r.id===q.road||r.id==='oldtown-bridge');
      const item=catalogue.get(q.road),deck=surfaces(item);
      const west=Bay.westSupport(scene),east=Bay.eastSupport(catalogue.get('oldtown-bridge'));
      assert.ok(west&&east&&deck);
      assert.deepEqual(q.area,measure(faces));assert.equal(q.area.parts,75);
      assert.ok(q.area.lower>8273&&q.area.upper<8274);
      const link=require('../js/city-shuttle-life').CIRCUITS.find(c=>c.id==='city-link');
      assert.deepEqual(Bay.connected(Link.graph(),item.road,link),q.network);
      assert.deepEqual(q.network.hosts,['financial-west','oldtown-bridge']);
      for(const [k,sign] of [-1,1].entries()){
        const {guards,...run}=Bay.drive(item.road,sign,engine,world,deck,west,east);
        assert.deepEqual(q.runs[k],run);assert.equal(run.sign,sign);
        assert.equal(run.wheels,4*run.tick);assert.ok(run.worst<.4&&run.distance>380&&run.street>3200);
        const bus=Bay.coach(world,sign,engine,deck,west,east);
        assert.deepEqual(q.coaches[k],bus);
        assert.equal(bus.route,'city-link-'+sign);assert.ok(bus.street>1400&&bus.worst<.001);
        for(const g of guards){
          const key=g.sign+'/'+g.tick;
          assert.ok(!ticks.has(key));ticks.set(key,g);
        }
        assert.ok(q.cert.traffic.some(g=>g.sign===sign));
      }
      const prior={domain:q.domain,state:'unknown'};
      catalogue.delete('oldtown-bridge');
      assert.equal(Bay.verifier(scene,()=>engine)(catalogue,prior).state,'unknown');
    }
    if(q.proof==='dock-drive-or-exterior'){
      const Dock=require('../scripts/city-shuttle-dock-coverage.cjs');
      const {surfaces}=require('../scripts/city-shuttle-express-coverage.cjs');
      const graph=require('../scripts/city-shuttle-link-coverage.cjs').graph();
      const catalogue=Width.catalogue(scene,r=>r.id===q.road||r.id==='civic-north');
      const item=catalogue.get(q.road),branch=catalogue.get('civic-north');
      const table=q.road==='port-gate'?Dock.crossing(scene):null;
      const overlays=table?[table.top,...table.arms].map(t=>t.index):[];
      assert.deepEqual(q.overlays,overlays);
      assert.deepEqual(Dock.connected(graph,item.road,branch.road),q.network);
      const replay=Dock.drive(item.road,engine,world,surfaces(item),surfaces(branch),table);
      assert.deepEqual(replay.summary,q.run);
      assert.ok(q.run.distance>Streets.segments(item.road).length*2+100&&q.run.tip>100);
      assert.equal(q.run.wheels,q.run.tick*4);
      assert.ok(q.run.maxGrade<.03&&q.run.worst<1);
      assert.ok(q.run.ends.every(o=>scene.objects[o.index].owner==='metro/road-civic-north'));
      for(const g of replay.points){
        assert.ok(!ticks.has(g.tick));ticks.set(g.tick,g);
      }
      for(const side of [-1,1])assert.ok(q.cert.traffic.some(p=>p.direction===side));
      const prior={domain:q.domain,state:'unknown'};
      catalogue.delete('civic-north');
      assert.equal(Dock.verifier(scene,()=>engine)(catalogue,prior).state,'unknown');
    }
    if(q.proof==='link-drive-or-exterior'){
      const X=require('../scripts/city-shuttle-express-coverage.cjs');
      const Link=require('../scripts/city-shuttle-link-coverage.cjs');
      const catalogue=Width.catalogue(scene,r=>r.type==='express');
      const item=catalogue.get(q.road),ring=catalogue.get('ring-express');
      const deck=X.surfaces(item),host=X.surfaces(ring),graph=Link.graph();
      const track=Link.course(item.road,ring.road,graph);
      assert.equal(track.links,q.connections);
      assert.ok(track.links>=113&&track.lead.every(d=>d>=40));
      assert.equal(q.counts.girders,113);assert.equal(q.counts.faces,196);
      const gap=graph.edges.find(e=>e.road===item.road&&e.a.x>500);
      assert.ok(gap);
      assert.equal(Link.course(item.road,ring.road,{edges:graph.edges.filter(e=>e!==gap)}),null);
      assert.equal(Link.course(item.road,ring.road,{edges:graph.edges.filter(e=>e.road!==ring.road)}),null);
      const samples=[];
      for(const sign of [-1,1]){
        const result=Link.drive(track,item.road,sign,engine,world,deck,host);
        const t=q.runs.find(t=>t.direction===sign);
        assert.deepEqual(result.summary,t);
        assert.ok(t.distance>5100&&t.tick>14000&&t.tyres===4*t.tick&&t.roll<.01);
        assert.equal(t.ring.length,2);
        assert.equal(t.ring[0].tick,1);
        assert.equal(t.ring[1].tick,t.tick);
        for(const g of t.ring){
          assert.equal(scene.objects[g.index].owner,'metro/road-ring-express');
          assert.equal(engine.floor_material(g.x,g.z,g.y+.6,2),11);
          assert.ok(Math.abs(engine.floor_height(g.x,g.z,g.y+.6,2)-g.y)<.002);
          assert.equal(deck.onRoad(g),null);
        }
        assert.ok(q.cert.traffic.some(p=>p.direction===sign));
        for(const p of result.points)ticks.set(p.direction+'/'+p.tick,p);
        samples.push(...result.points);
      }
      const cut=samples.filter(p=>Math.abs(p.x-2388)>10);
      assert.ok(cut.length<samples.length);
      assert.equal(Width.certificate(deck.parts,cut),null);
      const prior={domain:q.domain,state:'unknown'};
      catalogue.delete(ring.road.id);
      assert.equal(Link.proof(catalogue,prior,()=>engine).state,'unknown');
    }
    if(q.proof==='express-drive-or-exterior'){
      const X=require('../scripts/city-shuttle-express-coverage.cjs');
      const item=Width.catalogue(scene,r=>r.id===q.road).get(q.road),deck=X.surfaces(item);
      const flow=X.roll(item.road,world,engine,deck);
      assert.deepEqual(flow.journeys,q.journeys);
      assert.equal(q.journeys.length,2);
      for(const trip of q.journeys){
        assert.equal(trip.fleet.count,55);assert.equal(trip.tyres,trip.samples*10);
        assert.ok(trip.worst<.04&&trip.length>20000&&trip.samples>41000);
        assert.deepEqual(trip.fleet.vehicles.map(v=>v.tyres.length),[4,6]);
      }
      assert.equal(q.counts.pullout,2);
      assert.ok(q.counts.faces>1000&&q.counts.slabs===q.counts.girders);
      const red=X.cape(item.road,engine,deck,2),single=X.cape(item.road,engine,deck,1);
      assert.deepEqual(red.summary,q.lap);assert.ok(q.lap.travel>41000&&q.lap.parkingError<.4);
      for(const t of red.points)ticks.set(t.tick,t);
      for(const t of flow.points)ticks.set(t.route+'/'+t.d,t);
      assert.ok(q.cert.traffic.some(o=>o.tick));
      for(const trip of q.journeys)assert.ok(q.cert.traffic.some(o=>o.route===trip.route));
      // A first-lap return leaves a genuine gap in the witnessed centre
      // set between motorway and parking. Interpolation must not hide it.
      assert.equal(Width.certificate(deck.parts,flow.points.concat(single.points)),null);
      const retained=red.points.filter(o=>Math.hypot(o.x-1339.21,o.z+2414.09)>7.5);
      assert.ok(retained.length<red.points.length);
      assert.equal(Width.certificate(deck.parts,flow.points.concat(retained)),null);
    }
    if(q.proof==='station-drive-or-exterior'||q.proof==='court-drive-or-exterior'){
      const r=Streets.ROADS.find(r=>r.id===q.road);
      assert.ok(r&&q.cert.traffic?.length);
      if(q.proof==='station-drive-or-exterior'){
        assert.ok(q.counts.aprons>=2);
        assert.equal(q.counts.aprons,faces.filter(v=>v[16]===3).length);
        assert.deepEqual(q.parked.map(c=>c.id),r.station.stop.cars.map(c=>c.id));
        assert.equal(q.hosts.host,r.station.host);assert.equal(q.hosts.probes,231*7);
        assert.equal(q.hosts.links.length,2);
      }else{
        assert.equal(q.junctions.length,r.aprons.length+2);
        assert.ok(q.junctions.every(g=>g.arms.length&&g.probes>0));
        const sills=q.indices.filter(i=>scene.objects[i].id.endsWith('-sill'));
        assert.equal(q.counts.courtSills,sills.length);
        assert.deepEqual(q.junctions.flatMap(g=>g.sills).sort((a,b)=>a-b),sills);
      }
      const runs=[];
      for(const sign of [-1,1]){
        const trip=Station.drive(r,sign,engine,world);
        assert.ok(trip&&trip.summary.distance>Streets.segments(r).length-12);
        runs.push(trip.summary);
        for(const o of trip.spots)ticks.set(sign+'/'+o.tick,o);
        assert.ok(!world.vehicles.some(v=>v.id===trip.summary.diagnostic));
      }
      assert.deepEqual(q.runs,runs);
    }
    let offset=0,empty=0,external=0,worst=0,active=0;
    function visit(b){
      const code=codes[offset++], [l,n,r,s]=b,x=(l+r)/2,z=(n+s)/2;
      assert.ok(code>=0&&code<=34);
      if(code===0){
        assert.ok(!supports.some(a=>C.overlap(a,b)));
        empty++;return;
      }
      if(code===1){
        if(r-l>=s-n){visit([l,n,x,s]);visit([x,n,r,s]);}
        else{visit([l,n,r,z]);visit([l,z,r,s]);}
        return;
      }
      if(code===34){
        const g=cert.traffic[active++];
        assert.ok(q.indices.includes(g.index));
        if(['bay-drive-or-exterior','dock-drive-or-exterior','bank-drive-or-exterior'].includes(q.proof)){
          assert.deepEqual(g,ticks.get(q.proof==='bay-drive-or-exterior'?g.sign+'/'+g.tick:g.tick));assert.equal(g.tick%3,1);
          assert.equal(engine.floor_material(g.x,g.z,1,1.6),11);
          assert.equal(engine.floor_height(g.x,g.z,1,1.6),g.y);
          assert.equal(engine.static_space_clear(g.x,g.y+.85,g.z,.42),1);
        }else if(q.proof==='link-drive-or-exterior'){
          assert.deepEqual(g,ticks.get(g.direction+'/'+g.tick));
          assert.equal(g.tick%3,1);
          assert.equal(engine.floor_material(g.x,g.z,g.y+.6,2),11);
          assert.ok(Math.abs(engine.floor_height(g.x,g.z,g.y+.6,2)-g.y)<.002);
          assert.ok(g.y>24&&g.y<34);
        }else if(q.proof==='express-drive-or-exterior'){
          assert.deepEqual(g,ticks.get(g.tick??g.route+'/'+g.d));
          assert.equal(engine.floor_material(g.x,g.z,g.y+.6,2),11);
          assert.ok(Math.abs(engine.floor_height(g.x,g.z,g.y+.6,2)-g.y)<.002);
          if(g.route){
            const r=routes.get(g.route),u=Streets.sample(r,g.d,r.lane);
            assert.equal(u.x,g.x);assert.equal(u.z,g.z);
          }
        }else if(q.proof==='station-drive-or-exterior'||q.proof==='court-drive-or-exterior'){
          const o=ticks.get(g.direction+'/'+g.tick);
          assert.ok(o&&o.x===g.x&&o.z===g.z&&o.y===g.y);
          assert.equal(engine.floor_material(g.x,g.z,1,1.6),11);
          assert.equal(engine.floor_height(g.x,g.z,1,1.6),g.y);
          assert.equal(engine.static_space_clear(g.x,g.y+.85,g.z,.42),1);
        }else{
          const route=routes.get(g.route);
          const trip=q.journeys.find(o=>o.route===g.route),actor=world.vehicles.find(v=>v.id===trip.vehicle);
          assert.ok(route.closed&&actor.route===route&&actor.spec.type==='bus'&&actor.speed>0);
          const pose=Streets.sample(route,g.d,route.lane);
          assert.equal(pose.x,g.x);assert.equal(pose.z,g.z);
          assert.equal(engine.floor_material(g.x,g.z,pose.y+.79,2),11);
          assert.equal(engine.floor_height(g.x,g.z,pose.y+.79,2),g.y);
          assert.equal(engine.static_space_clear(g.x,pose.y+1.5,g.z,.9),1);
        }
        function physical(i,y){
          const v=scene.packed.subarray(i*26,i*26+26),a=g.x-v[0],h=g.z-v[2];
          assert.equal(v[17],1);
          if(v[16]===3){
            assert.equal(v[12],11);
            // Independent signed subtriangle areas at this recorded point.
            const weights=[0,3,6].map(k=>{
              const u=(k+3)%9,w=(k+6)%9;
              return (v[u]-g.x)*(v[w+2]-g.z)-(v[w]-g.x)*(v[u+2]-g.z);
            });
            assert.ok(weights.every(t=>t>0)||weights.every(t=>t<0));
            const sum=weights.reduce((a,b)=>a+b,0);
            const height=weights.reduce((a,t,k)=>a+t*v[k*3+1],0)/sum;
            assert.ok(Math.abs(height-y)<.002);
            return;
          }
          assert.equal(v[10],11);
          if(v[16]===2){
            assert.ok(Math.hypot(a,h)<v[3]&&Math.abs(y-v[1]-v[4])<.002);
          }else{
            assert.equal(v[16],0);
            // Rotate the world point back to the slab's local frame.
            const y0=y-v[1],z0=Math.sin(v[6])*a+Math.cos(v[6])*h;
            assert.ok(Math.abs(Math.cos(v[6])*a-Math.sin(v[6])*h)<v[3]);
            assert.ok(Math.abs(Math.cos(v[24])*z0-Math.sin(v[24])*y0)<v[5]);
            assert.ok(Math.abs(Math.cos(v[24])*y0+Math.sin(v[24])*z0-v[4])<.002);
          }
        }
        if(g.overlay!==undefined){
          assert.equal(q.proof,'dock-drive-or-exterior');assert.equal(q.road,'port-gate');
          assert.ok(q.overlays.includes(g.overlay));
          const a=scene.objects[g.overlay];
          assert.equal(a.owner,'metro/junction-port-cross');
          assert.ok(/^metro\/junction-port-cross\/(raised-crossing-table|north-south-approach--?1)$/.test(a.id));
          const h=.27+Math.max(0,Math.min(.14,(24.5-Math.abs(g.z+860))*.028));
          assert.ok(Math.abs(g.y-h)<.002);
          physical(g.overlay,g.y);physical(g.index,.27);
        }else if(g.table!==undefined){
          const bank=q.proof==='bank-drive-or-exterior';
          assert.ok(bank||q.proof==='court-drive-or-exterior');
          assert.equal(q.road,bank?'financial-north':'oldtown-centre-local');
          const owner=bank?'metro/junction-financial-west-north':'metro/junction-oldtown-centre';
          assert.equal(scene.objects[g.table].id,owner+'/raised-crossing-table');
          assert.equal(scene.objects[g.table].owner,owner);
          assert.ok(Math.abs(g.y-.41)<.002);
          physical(g.table,g.y);physical(g.index,.27);
        }else if(g.overlap!==undefined){
          assert.equal(scene.objects[g.overlap].id,'streets/market-cross');
          physical(g.overlap,g.y);physical(g.index,g.y-.01);
        }else physical(g.index,g.y);
        for(const [cx,cz] of C.corners(b))worst=Math.max(worst,Math.hypot(cx-g.x,cz-g.z));
        assert.ok(worst<7.495);return;
      }
      const d=7.49-Math.hypot(r-l,s-n)/2;
      assert.ok(d>0);
      const angle=(Math.floor((code-2)/2)/16+code%2)*Math.PI;
      const a=x+Math.cos(angle)*d,h=z+Math.sin(angle)*d;
      for(const [cx,cz] of C.corners(b))worst=Math.max(worst,Math.hypot(cx-a,cz-h));
      assert.ok(worst<7.495);
      for(let i=0;i<faces.length;i++){
        if(!C.overlap(C.expand(supports[i],.004),[a,h,a,h]))continue;
        assert.ok(outside(faces[i],a,h),scene.objects[q.indices[i]].id);
      }
      external++;
    }
    visit(cert.domain);
    assert.equal(active,cert.traffic?.length||0);
    assert.equal(codes.length,offset);assert.equal(empty,cert.empty);assert.equal(external,cert.external);
    assert.ok(Math.abs(worst-cert.upper)<1e-9);
    total+=external;
  }
  t.diagnostic('certified exterior witnesses: '+total+' over '+list.length+' carriageways, not whole intersections');
});
test('the physical catalogue rejects substituted cap, girder, raised skin and nominal bounds',()=>{
  const data=Width.catalogue(scene),ref=data.get('south-ramp-east'),id='network/'+ref.road.id;
  const r=m.regions.find(o=>o.id===id);
  const initial={domain:{...r,bounds:C.expand(r.bounds,1)},state:'unknown'};
  assert.equal(Width.proveWidth(data,initial),initial);
  const backup=scene.packed.slice();
  for(const name of ['deck-join-','box-girder-','wearing-course-','surface-']){
    const obj=ref.objects.find(o=>scene.objects[o.index].id.includes('/'+name));
    backup[26*obj.index+17]=0;
    assert.ok(!Width.catalogue({...scene,packed:backup}).has(ref.road.id),name);
    backup[26*obj.index+17]=1;
  }
});

test('a map-only, disconnected or obstructed loop cannot support a traffic proof',()=>{
  const Flow=require('../scripts/city-shuttle-traffic-coverage.cjs');
  const Life=require('../js/city-shuttle-life'),W=new Life.World();
  const name='woodland-bus',c=Life.CIRCUITS.find(o=>o.id===name);
  const road=City.ROADS.find(o=>o.id==='woodland-east-link');
  const domain=m.regions.find(o=>o.id==='network/'+road.id);
  assert.ok(Flow.linked(road,c));
  assert.equal(Flow.linked(road,{...c,points:c.points.slice(2)}),false);
  assert.equal(Flow.drive({...W,vehicles:[]},name,{}),null);
  const catalogue=Width.catalogue(scene,Flow.eligible),base={domain,state:'unknown'};
  const closed=Flow.verifier(scene,()=>({static_space_clear:()=>0}));
  assert.equal(closed(catalogue,base).state,'unknown');
  const onlyPaint=Flow.verifier(scene,()=>({static_space_clear:()=>1,floor_height:()=>.30,floor_material:()=>2}));
  assert.equal(onlyPaint(catalogue,base).state,'unknown');
  const rain=Object.values(p.proofs).find(q=>q.road==='rain-west-detour');
  assert.ok(rain.cert.traffic.some(g=>g.overlap===Flow.marketCross(scene).index));
  for(const journey of rain.journeys)assert.equal(journey.tyres,4*journey.samples);
});

test('a missing apron, disconnected approach or blocked driver cannot be inferred from a 14 m street label',()=>{
  const Streets=require('../js/city-shuttle-streets'),Life=require('../js/city-shuttle-life');
  const Atlas=require('../js/city-shuttle-atlas'),r=Streets.ROADS.find(r=>r.station&&r.width===14);
  const domain=m.regions.find(v=>v.id==='network/'+r.id),prior={domain,state:'unknown'};
  const catalogue=Width.catalogue(scene,Station.eligible),base=catalogue.get(r.id);
  assert.ok(base.counts.aprons>0);assert.equal(Width.proveWidth(catalogue,prior),prior);
  const copy=scene.packed.slice(),face=base.objects.find(o=>o.v[16]===3);
  copy[face.index*26+17]=0;
  assert.ok(!Width.catalogue({...scene,packed:copy},Station.eligible).has(r.id));
  const atlas=new Atlas.WorldMetadataRegistry();atlas.setRoads('city',Streets.ROADS);
  const graph=atlas.graph('drive'),e=require('../scripts/city-shuttle-civic-seams.cjs').loadPhysics(scene);
  assert.ok(Station.connected(graph,r,e));
  assert.equal(Station.connected({edges:graph.edges.filter(o=>o.road.id!==r.station.host)},r,e),null);
  const blocked={...e,static_space_clear:()=>0};
  assert.equal(Station.connected(graph,r,blocked),null);
  assert.equal(Station.drive(r,1,blocked,new Life.World()),null);
  const q=Object.values(p.proofs).find(v=>v.road===r.id),fake=q.parked.map(o=>q.parked[0]);
  assert.equal(Station.approach(base,prior,e,new Life.World(),graph,fake).state,'unknown');
});

test('every extended arcade corner expands the physical centre strip and needs a native open crossing',()=>{
  const engine=require('../scripts/city-shuttle-civic-seams.cjs').loadPhysics(scene);
  const catalogue=Width.catalogue(scene,r=>r.lanes>0),index=Roads.roadIndex(scene,catalogue);
  const sills=[];
  for(const id of ['oldtown-spine','oldtown-east']){
    const item=catalogue.get(id),extra=item.objects.filter(o=>o.kind==='sills');
    const domain=m.regions.find(r=>r.id==='network/'+id);
    const proof=Object.values(p.proofs).find(q=>q.domain.id===domain.id);
    assert.equal(proof.state,'scanned');
    assert.equal(proof.crossings.groups.length,id==='oldtown-spine'?4:2);
    assert.ok(proof.crossings.worst<.003&&proof.crossings.probes>30000);
    const centreWidth=proof.centres[2]-proof.centres[0];
    assert.ok(Math.abs(centreWidth-13)<.001&&centreWidth>domain.bounds[2]-domain.bounds[0]-15);
    assert.deepEqual(proof.crossings.groups.flatMap(g=>g.indices),extra.map(o=>o.index));
    assert.equal(Roads.inspectAxis(index,domain).state,'unknown');
    const blocked={...engine,static_space_clear:()=>0};
    assert.equal(Roads.inspectAxis(index,domain,null,()=>blocked).state,'unknown');
    const changed={...item,objects:item.objects.filter(o=>o!==extra[0])};
    assert.equal(Roads.junctions(changed,engine),null);
    sills.push(...extra);
  }
  assert.equal(sills.length,24);
  const backup=scene.packed.slice();
  for(const slab of sills)backup[slab.index*26+17]=0;
  const cut=Roads.roadIndex({...scene,packed:backup});
  for(const id of ['oldtown-spine','oldtown-east']){
    const domain=m.regions.find(r=>r.id==='network/'+id);
    assert.equal(Roads.inspectAxis(cut,domain,null,()=>engine).state,'unknown');
  }
});

test('court crossings include the lowered sidewalks and report a native blocked branch rather than skipping it',()=>{
  const Court=require('../scripts/city-shuttle-court-coverage.cjs'),Atlas=require('../js/city-shuttle-atlas');
  const Streets=require('../js/city-shuttle-streets'),registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads('city',Streets.ROADS);
  const graph=registry.graph('drive'),e=require('../scripts/city-shuttle-civic-seams.cjs').loadPhysics(scene);
  const catalogue=Width.catalogue(scene,Court.eligible);
  for(const id of ['oldtown-market-local','oldtown-east-local']){
    const item=catalogue.get(id),q=Object.values(p.proofs).find(v=>v.domain.id==='network/'+id);
    assert.equal(Width.certificate(item.objects.map(o=>Width.projection(o.v))),null);
    assert.ok(item.counts.courtSills>=8);
    if(q.state==='scanned'){
      assert.equal(q.proof,'court-drive-or-exterior');
      assert.ok(q.cert.traffic.length>0&&q.cert.external>0);
    }else{
      assert.equal(id,'oldtown-east-local');
      assert.ok(p.scope.pending.includes(q.domain.id));
      assert.equal(q.proof,'unverified-court-connection');
      const {host,x,z,y,material}=q.obstruction;
      assert.ok(['oldtown-centre-local','oldtown-south-local'].includes(host));
      assert.equal(e.floor_material(x,z,1,1.6),material);
      assert.equal(e.floor_height(x,z,1,1.6),y);
      assert.equal(material,2);assert.ok(Math.abs(y-.36)<.001);
    }
    const cut={...item,objects:item.objects.filter(o=>o.kind!=='courtSills')};
    assert.equal(Court.crossings(graph,cut,e),null);
    assert.equal(Court.crossings({edges:[]},item,e),null);
    assert.equal(Court.crossings(graph,item,{...e,static_space_clear:()=>0}),null);
  }
});

test('the express proof refuses phantom traffic, reverse-route substitution and a different layer',()=>{
  const X=require('../scripts/city-shuttle-express-coverage.cjs'),Life=require('../js/city-shuttle-life');
  const item=Width.catalogue(scene,r=>r.id==='ring-express').get('ring-express');
  const world=new Life.World(),route=world.routes.find(r=>r.id==='express--1');
  assert.ok(X.routeMatches(item.road,route,-1));
  assert.ok(!X.routeMatches(item.road,route,1));
  assert.equal(X.fleet({vehicles:world.vehicles.filter(v=>v.spec.type!=='truck')},route),null);
  assert.equal(X.roll(item.road,{routes:world.routes,vehicles:[]},{},{}),null);
  const bay=item.objects.find(o=>o.kind==='pullout'),v=bay.v;
  const [x,y,z]=[0,1,2].map(i=>(v[i]+v[i+3]+v[i+6])/3);
  assert.ok(X.skin(v,{x,y,z}));
  assert.ok(!X.skin(v,{x,y:y-.09,z}));
  assert.ok(!X.surfaces(item).onRoad({x,y:.27,z}));
});

test('a connected horizontal tangent must cover the *whole* arcade pressure box',()=>{
  const r=require('../js/city-shuttle-streets').ROADS.find(r=>r.id==='oldtown-centre-local');
  const x=-530,z=1552,ok=pts=>Roads.tangent(pts,x,z);
  assert.ok(ok(r.points)&&ok(r.points.slice().reverse()));
  const p=d=>[x+d,.08,z];
  assert.ok(ok([p(-21),p(-8),p(0),p(21)]));
  assert.ok(!ok([p(-21),p(-8),p(0),p(20.99)]));
  for(const middle of [[x,.08,z+.01],[x,3,z]])
    assert.ok(!ok([p(-21),p(-1),middle,p(1),p(21)]));
});

test('the centre lane guards the raised intersection on both real plates, not on a parallel layer',()=>{
  const Court=require('../scripts/city-shuttle-court-coverage.cjs'),Streets=require('../js/city-shuttle-streets');
  const road=Streets.ROADS.find(r=>r.id==='oldtown-centre-local');
  const q=Object.values(p.proofs).find(v=>v.domain.id==='network/'+road.id);
  assert.equal(q.proof,'court-drive-or-exterior');
  assert.equal(q.junctions.length,6);assert.equal(q.counts.courtSills,20);
  assert.deepEqual(q.runs.map(r=>r.direction),[-1,1]);
  assert.ok(q.runs.every(r=>r.distance>2400&&r.ticks>18000));
  const tables=Station.profiles(road);
  assert.deepEqual(tables.map(j=>j.id),['oldtown-centre']);
  const [j]=tables,top=Court.raised(scene,j);
  assert.ok(top&&q.cert.traffic.some(t=>t.table===top.index));
  const supports=q.indices.map(i=>Width.projection(scene.packed.subarray(i*26,i*26+26)));
  assert.equal(Width.certificate(supports,q.cert.traffic.filter(t=>t.table===undefined)),null);
  assert.ok(!Station.pavement(tables,j.x,j.z,.27));
  assert.ok(!Station.pavement([],j.x,j.z,.41));
  assert.ok(!Station.pavement(tables,j.x+16,j.z,.41));
  assert.ok(Station.pavement(tables,j.x+j.width/2+6,j.z,.34));
  for(const [slot,value] of [[17,0],[10,24],[1,.20],[3,2.5],[24,.02]]){
    const old=top.v[slot];
    try{top.v[slot]=value;assert.equal(Court.raised(scene,j),null);}
    finally{top.v[slot]=old;}
  }
});

test('the school side street includes its west turning strip and the widened crossings',()=>{
  const id='oldtown-south-local',road=require('../js/city-shuttle-streets').ROADS.find(r=>r.id===id);
  const q=Object.values(p.proofs).find(o=>o.domain.id==='network/'+id);
  assert.equal(q.proof,'court-drive-or-exterior');
  assert.equal(q.counts.turnout,1);assert.equal(q.counts.courtSills,16);
  assert.equal(q.junctions.length,5);
  assert.deepEqual(q.runs.map(o=>o.direction),[-1,1]);
  assert.ok(q.runs.every(o=>o.distance>1850&&o.ticks>13000));
  const index=q.indices.find(i=>scene.objects[i].id==='metro/road-'+id+'/west-turning-strip');
  assert.ok(index>=0);
  const v=scene.packed.subarray(26*index,26*index+26);
  assert.ok([-1469.43,.19,1950,.44,.08,5,0].every((n,k)=>v[k]===Math.fround(n)));
  assert.ok(v[16]===0&&v[17]===1&&v[10]===11);
  assert.ok(C.inside(q.cert.domain,C.envelope(v)));
  assert.ok(Roads.tangent(road.points,-530,1950));
  const support=v[17];
  try{
    v[17]=0;
    assert.ok(!Width.catalogue(scene,r=>r.id===id).has(id));
  }finally{v[17]=support;}
});

test('the mapped port apron is real elevated paving and cannot reuse the water or fishing approach',()=>{
  const proof=Object.values(p.proofs).find(q=>q.proof==='mapped-landside-paving');
  const quay=proof.domain,apron='metro/block-port-crane-yard/quay',land='metro/city-ground/north-east-land';
  const idx=V.indexScene(scene,[apron,land].map(surface=>({surface,bounds:C.expand(quay.bounds,1)})));
  const prior=Object.values(p.proofs).find(q=>q.proof==='paving-over-water'&&q.surfaceIndex===proof.surfaceIndex);
  assert.ok(prior&&prior.emptyRects[0][0]>2810&&proof.emptyRects[0][2]<2810);
  assert.ok(!C.overlap(prior.emptyRects[0],proof.emptyRects[0]));
  const game=require('../js/city-shuttle-toxic-fishing');
  for(const [x,,z] of City.MAP.fishingWalk.points)
    assert.ok(C.inside(proof.fishing,[x,z,x,z]));
  for(const q of game.PEGS)for(const {x,z} of [q,q.cast])
    assert.ok(C.inside(proof.fishing,[x,z,x,z]));
  assert.equal(X.scanPlate(idx,quay,[quay.bounds]).state,'unknown');
  assert.equal(X.scanPlate(idx,{...quay,bounds:C.expand(quay.bounds,.01)}).state,'unknown');
  for(const id of [apron,land]){
    const orig=idx.lookup.get(id);
    idx.lookup.delete(id);assert.equal(X.scanPlate(idx,quay).state,'unknown');
    for(const k of [0,1,2,3,4,5,6,10,16,17,24,25]){
      const v=orig.v.slice();v[k]+=.1;idx.lookup.set(id,{...orig,v});
      assert.equal(X.scanPlate(idx,quay).state,'unknown');
    }
    idx.lookup.set(id,orig);
  }
  const clear=C.expand(proof.emptyRects[0],.3);
  assert.ok(idx.query(clear).every(o=>o.id===apron||o.a[5]+C.PAD<proof.floorY));
});

test('East Bank uses actual coach axles, not a raised west sidewalk or the southern runoff verge',()=>{
  const Life=require('../js/city-shuttle-life'),Flow=require('../scripts/city-shuttle-traffic-coverage.cjs');
  const {BOARDABLE}=require('../js/city-shuttle-actors'),Streets=require('../js/city-shuttle-streets');
  const W=new Life.World(),road=City.ROADS.find(r=>r.id==='wetland-east-link');
  const c=Life.CIRCUITS.find(o=>o.id==='waterfront');
  assert.ok(Flow.linked(road,c));
  const removed=c.points.filter(p=>p!==road.points[10]&&!p.every((a,k)=>a===road.points[10][k]));
  assert.equal(Flow.linked(road,{...c,points:removed}),false);
  const q=Object.values(p.proofs).find(r=>r.road===road.id);
  assert.equal(q.proof,'active-route-or-exterior');
  assert.equal(q.counts.slabs,road.points.length-1);
  assert.ok(q.counts.caps>2&&q.cert.external>0&&q.cert.traffic.length>0);
  const engine=require('../scripts/city-shuttle-civic-seams.cjs').loadPhysics(scene);
  for(const direction of [-1,1]){
    const route=W.routes.find(r=>r.id===c.id+'-'+direction);
    const trip=q.journeys.find(r=>r.route===route.id);
    assert.ok(trip&&trip.tyres===trip.samples*4&&trip.samples>4000&&trip.supportOnly>=0);
    const selected=q.cert.traffic.filter(t=>t.route===route.id);
    assert.ok(selected.length>0);
    for(const g of selected){
      const u=Streets.sample(route,g.d,route.lane),s=Math.sin(u.yaw),c=Math.cos(u.yaw);
      for(const a of [-BOARDABLE.track,BOARDABLE.track])for(const d of [BOARDABLE.frontAxle,BOARDABLE.rearAxle]){
        const x=u.x+a*c+d*s*Math.cos(u.pitch),z=u.z-a*s+d*c*Math.cos(u.pitch),y=u.y+.19-d*Math.sin(u.pitch);
        assert.equal(engine.floor_material(x,z,y+.6,2),11);
        assert.ok(Math.abs(engine.floor_height(x,z,y+.6,2)-y)<.01);
      }
    }
    const g=selected[0],u=Streets.sample(route,g.d,route.lane);
    // The centre remains in the road; only the actual right front tyre is on a kerb.
    const x=u.x+BOARDABLE.track*Math.cos(u.yaw)+BOARDABLE.frontAxle*Math.sin(u.yaw)*Math.cos(u.pitch);
    const z=u.z-BOARDABLE.track*Math.sin(u.yaw)+BOARDABLE.frontAxle*Math.cos(u.yaw)*Math.cos(u.pitch);
    const atTyre=(a,b)=>Math.hypot(a-x,b-z)<.001;
    const fake={static_space_clear:()=>1,floor_height:(a,b)=>atTyre(a,b)?.41:.27,
      floor_material:(a,b)=>atTyre(a,b)?2:11};
    const off=Flow.wheelProbe(fake,route,g.d,BOARDABLE);
    assert.ok(off&&!off.allRoad);
    assert.ok(Flow.wheelProbe(fake,route,g.d).allRoad);
  }
});
