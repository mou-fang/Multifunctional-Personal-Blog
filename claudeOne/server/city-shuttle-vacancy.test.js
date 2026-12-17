'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const C=require('../scripts/city-shuttle-clearance.cjs');
const {survey,defaultPlan,planIndex}=require('../scripts/city-shuttle-vacancy.cjs');
const Audit=require('../js/city-shuttle-city-audit'),Scene=require('../js/city-shuttle-scene');
const Westland=require('../js/city-shuttle-westland');
const sum=data=>crypto.createHash('sha256').update(data).digest('hex');
const current=Scene.build({render:true}),plan=defaultPlan(),post=survey(current,plan);
// Retain both known positives as counterfactual regression fixtures. Drop
// only the named bridge and east-port extensions, never the original piers,
// decks, station, street or anything built by another district.
const radio=id=>/^bridge\/north-ring-(greenway|radio)(\/|$)/.test(id);
const added=id=>radio(id)||/^east-port\/(?:shift-row|bank-court)(\/|$)/.test(id);
const prior=current.objects.filter(o=>!added(o.id));
const buffer=new Float32Array(prior.length*26);
prior.forEach((o,i)=>buffer.set(o.values,26*i));
const scene={...current,sites:current.sites.filter(s=>!added(s.id)),objects:prior,packed:buffer};
const packet=survey(scene,plan);
const proof=id=>Object.values(packet.proofs).find(x=>x.domain.id===id);
const records=packet.evidence.voids.records;
const wasm=fs.readFileSync(path.join(__dirname,'..',
  fs.readFileSync(path.join(__dirname,'../js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1]));
let e;
test.before(async()=>{
  const {instance}=await WebAssembly.instantiate(wasm);
  e=instance.exports;
  // Same upload contract as the production Worker. Render-only meshes
  // still participate in the separate clearance test and scene signature.
  let n=0;
  for(let i=0;i<scene.packed.length;i+=26)if(scene.packed[i+17]>.5)n++;
  const ptr=e.scene_buffer(n);assert.ok(ptr,'static physics capacity');
  const solid=new Float32Array(e.memory.buffer,ptr,n*26);
  for(let i=0,j=0;i<scene.packed.length;i+=26)if(scene.packed[i+17]>.5){
    solid.set(scene.packed.subarray(i,i+26),j);j+=26;
  }
  assert.equal(e.scene_commit(n),n);
});

test('strict side, sub-sample slits, overlapping blockers and an axis seam',()=>{
  assert.equal(C.gap([0,0,15,60],[]),null);
  assert.equal(C.gap([0,0,16,15],[]),null);
  assert.ok(C.gap([0,0,15.00001,15.00001],[]));
  assert.equal(C.gap([0,0,40,40],[[0,0,10,40],[25,0,40,40]]),null);
  const b=[0,0,40,40],obs=[[0,0,9.021,40],[24.022,0,40,40],[0,0,40,3.242],[0,18.243,40,40]];
  const rect=C.witness(b,obs);
  assert.ok(rect&&rect[0]>9.021&&rect[2]<24.022&&rect[1]>3.242&&rect[3]<18.243);
  assert.ok(rect[2]-rect[0]>15&&rect[3]-rect[1]>15);
  assert.equal(C.gap([0,0,20,40],obs),null);
  assert.equal(C.gap([20,0,40,40],obs),null);
  assert.ok(C.gap(C.expand([0,0,20,40],7.5),obs));
  const all=[[0,0,20,20]];
  assert.equal(C.classify([0,0,20,20],all,[]).state,'unknown','AABB alone must not prove occupancy');
  assert.equal(C.classify([0,0,20,20],all,[[6.2,6.2]]).proof,'unresolved-rotation');
  assert.equal(C.classify([0,0,20,20],all,[[10,10]]).proof,'occupied-any-orientation');
});

test('coordinate sweep agrees with independent open-cell enumeration including negative axes and ties',()=>{
  let seed=5381;
  function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed>>>8)%149;}
  for(let trial=0;trial<200;trial++){
    const domain=[-10,-10,29,29],xs=new Set([-2.5,21.5]),zs=new Set([-2.5,21.5]);
    const blockers=Array.from({length:trial%14},()=>{
      const x=rnd()*.5-22,z=rnd()*.5-22,w=rnd()%13,h=rnd()%15;
      xs.add(x-7.5);xs.add(x+w+7.5);zs.add(z-7.5);zs.add(z+h+7.5);
      return [x,z,x+w,z+h];
    });
    const spans=s=>[...s].filter(v=>v>=-2.5&&v<=21.5).sort((a,b)=>a-b)
      .map((x,i,r)=>i?(x+r[i-1])/2:null).slice(1);
    const free=(x,z)=>blockers.every(([l,t,r,b])=>x+7.5<l||x-7.5>r||z+7.5<t||z-7.5>b);
    const expected=spans(xs).some(x=>spans(zs).some(z=>free(x,z)));
    const actual=C.gap(domain,blockers);
    assert.equal(!!actual,expected,'trial '+trial);
    if(actual)assert.ok(free(...actual));
  }
});

test('all packed primitive types: pitched roofs, tapered cylinders, triangles and tilted supports',()=>{
  const box=Array(26).fill(0);box.splice(0,7,20,4,40,1,2,6,Math.PI/2);
  assert.deepEqual(C.envelope(box).map(Math.round),[14,39,26,41,2,6]);
  assert.ok(C.flatContains(box,[18,39.1,22,40.9]));
  assert.ok(!C.flatContains(box,[18,39.1,22,41.1]));
  box[24]=Math.PI/2;
  assert.deepEqual(C.envelope(box).map(Math.round),[18,39,22,41,-2,10]);
  assert.equal(C.flatContains(box,[19,39.5,21,40.5]),false);
  box[16]=1;assert.equal(C.envelope(box)[4],-2);
  box[16]=2;box[23]=1.5;assert.equal(C.envelope(box)[4],-5);
  box[16]=3;box.splice(0,9,22,8,-4,8,-2,-2,26,6,16);
  assert.deepEqual(C.envelope(box),[8,-4,26,16,-2,8]);
  box[16]=4;assert.throws(()=>C.envelope(box));
});

test('before the listening post, two disjoint empty prisms, not a global count',t=>{
  assert.equal(packet.worldKey,sum(scene.packed));
  assert.deepEqual(packet.audit.observedEmpty.map(r=>r.id),['east-port/north-block','north-ring/below']);
  assert.equal(packet.audit.count,null);assert.equal(packet.audit.status,'incomplete');
  assert.equal(packet.evidence.voids.coverage,'partial');
  assert.ok(packet.scope.pending.length>0&&packet.scope.pending.some(id=>id==='boundary/east-port/north-block'));
  assert.deepEqual(packet.audit.missing,packet.scope.pending);
  assert.ok(packet.manifests.voids.regions.filter(r=>r.note?.kind==='surface')
    .every(r=>C.inside(r.note.includeHalo,r.bounds)));
  assert.equal(packet.audit.observed,8);assert.equal(packet.scope.unresolved.length,0);
  assert.deepEqual(Audit.report(packet).voids,packet.audit);
  for(const r of records)assert.equal(r.scanRef,'proof/'+sum(JSON.stringify({worldKey:packet.worldKey,proof:packet.proofs[r.scanRef]})));
  const swapped={...packet,worldKey:'b'.repeat(64)};
  assert.equal(Audit.report(swapped).voids.observed,0);
  const inflated=structuredClone(packet);inflated.evidence.voids.coverage='complete';
  assert.equal(Audit.report(inflated).voids.count,null,'independent manifest prevents promoting the partial scan');
  const planOnly=planIndex(scene,defaultPlan());assert.deepEqual(packet.manifests.voids.regions,[...planOnly.planned,...planOnly.pending]);
  const [port,bridge]=packet.audit.observedEmpty.map(r=>r.rect);
  assert.ok(C.inside(port,[1518,-915,1593,-841]));
  assert.ok(C.inside(bridge,[1522,-2409,1541,-2391]));
  // A sampled floor test is a cross-check only. Proof is the enclosed
  // volume above a complete flat support, using ALL meshes including paint.
  let probes=0;
  for(const {id,rect} of packet.audit.observedEmpty){
    const p=proof(id);
    assert.equal(p.proof,'clear-prism');
    assert.ok(p.floorY<0&&p.floorY>-.11);
    assert.ok(rect[2]-rect[0]>15&&rect[3]-rect[1]>15);
    const q=p.surfaceIndex*26;
    const v=scene.packed.subarray(q,q+26);
    assert.equal(v[16],0);assert.equal(v[17],1);assert.equal(v[24],0);assert.equal(v[25],0);
    for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
      const x=rect[0]+(rect[2]-rect[0])*i/20,z=rect[1]+(rect[3]-rect[1])*j/20;
      assert.ok(Math.abs(e.floor_height(x,z,.56,1.2)-p.floorY)<.001);
      assert.equal(e.floor_material(x,z,.56,1.2),7);
      for(const h of [.3,.7,1.1,1.55]){assert.equal(e.static_space_clear(x,p.floorY+h,z,.24),1);probes++;}
    }
  }
  t.diagnostic(JSON.stringify({scene:packet.worldKey,objects:packet.objects,wasm:sum(wasm),
    prisms:packet.audit.observedEmpty,probes,expected:packet.audit.expected,observed:packet.audit.observed,
    pending:packet.scope.pending.length,count:packet.audit.count}));
});

test('tea yard is occupied by real solids even at the dark outer margin; removing only the authored addition reopens it',t=>{
  const yard=proof('east-port/tea-yard'),b=yard.domain.bounds;
  assert.deepEqual(b,[1474,-861,1494,-840]);
  assert.equal(yard.proof,'occupied-any-orientation');assert.deepEqual(yard.emptyRects,[]);
  assert.ok(yard.occupiedCentres.length>20);
  for(const ref of yard.occupiedCentres){
    assert.equal(ref.id,scene.objects[ref.index].id);
    assert.equal(e.static_space_clear(...ref.xyz,.008),0,ref.id);
  }
  // Independent Euclidean proof: in this particular 20 x 21 yard one
  // physical car wheel is within 7.5 m of EVERY allowed window centre.
  const wheel=yard.occupiedCentres.find(o=>o.id.endsWith('saloonrear-wheel--1-rubber'));
  assert.ok(wheel);
  const farthest=Math.max(...C.corners(C.expand(b,-7.5)).map(([x,z])=>Math.hypot(x-wheel.xyz[0],z-wheel.xyz[2])));
  assert.ok(farthest<6.63);
  const belongs=id=>/^metro\/(?:dock-yard-|vehicle-dock-yard-)/.test(id);
  const objects=scene.objects.filter(o=>!belongs(o.id)),packed=new Float32Array(objects.length*26);
  objects.forEach((o,i)=>packed.set(o.values,i*26));
  const omitted=survey({...scene,sites:scene.sites.map(s=>belongs(s.id)?{...s,streetObjects:[]}:s)},[yard.domain]);
  assert.equal(omitted.worldKey,packet.worldKey);
  assert.equal(omitted.audit.observed,0,'unlabelled meshes cannot masquerade as audited site furniture');
  const reset=survey({...scene,objects,packed,sites:scene.sites.filter(s=>!belongs(s.id))},[yard.domain]);
  assert.notEqual(reset.worldKey,packet.worldKey);
  assert.deepEqual(reset.audit.observedEmpty.map(r=>r.rect),[b]);
  assert.equal(reset.audit.count,null);
  t.diagnostic(JSON.stringify({priorWithoutYard:reset.worldKey,removedParts:scene.objects.length-objects.length,
    solidCentres:yard.occupiedCentres.length,owners:new Set(yard.occupiedCentres.map(v=>v.owner)).size,farthest}));
});

test('traffic on the upper deck does not exempt the grade below; water, slope and gameplay have distinct geometric evidence',()=>{
  const lower=proof('north-ring/below'),upper=proof('north-ring/carriageway'),street=proof('east-port/port-cross');
  assert.deepEqual(lower.domain.bounds,upper.domain.bounds);assert.ok(upper.floorY-lower.floorY>24);
  assert.equal(upper.reason,'active-traffic');assert.equal(street.reason,'active-traffic');
  assert.equal(upper.route.roadId,'ring-express');assert.equal(street.route.roadId,'port-cross');
  assert.ok(lower.candidateMeshes.some(v=>v.includes('pier-footing-')));
  assert.ok(lower.candidateMeshes.some(v=>v.includes('viaduct-pier-')));
  assert.equal(lower.overhead.surfaceIndex,upper.surfaceIndex);
  assert.ok(Math.abs(lower.overhead.soffit-21.95)<.001);
  assert.ok(scene.objects[lower.overhead.girderIndex].id.endsWith('/box-girder-0'));
  assert.equal(lower.emptyRects.length,1);
  const [x,z]=C.corners(lower.emptyRects[0])[0];
  assert.ok(Math.abs(e.floor_height(x,z,25,2)-upper.floorY)<.001);
  assert.ok(Math.abs(e.floor_height(x,z,.5,1)-lower.floorY)<.001);
  const sea=proof('canal/water'),slope=proof('qing-cape/grade'),game=proof('sky-ring/game-floor');
  assert.equal(sea.reason,'water');assert.equal(sea.material,3);
  assert.equal(slope.reason,'slope');assert.ok(slope.facets.minGrade>.5);
  for(const [x,z] of C.corners(slope.domain.bounds)){
    const y=Westland.heightAt(x,z);
    assert.ok(Math.abs(e.floor_height(x,z,y+.4,1)-y)<.005);
  }
  assert.equal(game.reason,'playable-space');
  assert.ok(Math.abs(e.floor_height(-530,1351,280.6,1)-game.floorY)<.08);
});

test('missing support, crossed waterline, counterfeit road and false slope stay unresolved, never pass',()=>{
  const risk=[
    {...plan[0],id:'bad/missing',surface:'metro/city-ground/no-plate'},
    {...plan[5],id:'bad/water',bounds:[280,-885,414,-857]},
    {...plan[1],id:'bad/not-road',layer:'traffic'},
    {...plan[6],id:'bad/not-steep',bounds:[-3106,-1649,-3078,-1626]},
    {...plan[3],id:'bad/no-overhead',overhead:plan[2].surface},
    {...plan[3],id:'bad/ignore-upper-floor',layer:'ground'},
    {...plan[7],id:'bad/other-game',bounds:[-546,1340,-521,1361]}
  ];
  const result=survey(scene,risk);
  assert.equal(result.scope.unresolved.length,risk.length);
  assert.equal(result.audit.observed,0);assert.equal(result.audit.count,null);
  assert.deepEqual(result.audit.missing.slice(0,risk.length),risk.map(r=>r.id));
  assert.throws(()=>planIndex(scene,[plan[0],{...plan[0],id:'fake/duplicate'}]));
  assert.throws(()=>planIndex(scene,[{...plan[0],bounds:[5,1,1,4]}]));
});

test('live 60 x 20 lower window now has continuous occupancy; the deck is unchanged and both port phases occupy the parent window',t=>{
  const find=(doc,id)=>Object.values(doc.proofs).find(p=>p.domain.id===id);
  const under=find(post,'north-ring/below');
  assert.equal(post.worldKey,sum(current.packed));
  assert.notEqual(post.worldKey,packet.worldKey);
  assert.deepEqual(under.domain.bounds,[1500,-2410,1560,-2390]);
  assert.equal(under.proof,'occupied-any-orientation');
  assert.equal(under.state,'scanned');assert.deepEqual(under.emptyRects,[]);
  assert.ok(under.occupiedCentres.length>20);
  for(const p of under.occupiedCentres)assert.ok(radio(p.id));
  assert.deepEqual(find(post,'north-ring/carriageway'),proof('north-ring/carriageway'));
  const port=find(post,'east-port/north-block');
  assert.equal(port.proof,'occupied-any-orientation');
  assert.ok(port.reservations.some(item=>item.id==='entry/east-port-bank-shot'));
  assert.deepEqual(post.audit.observedEmpty,[]);
  assert.deepEqual(post.scope.unresolved,[]);
  assert.equal(post.audit.count,null);assert.equal(post.audit.status,'incomplete');
  assert.deepEqual(post.audit.missing,packet.audit.missing);
  t.diagnostic(JSON.stringify({prior:packet.worldKey,current:post.worldKey,
    added:current.objects.length-prior.length,observed:post.audit.observedEmpty,
    solidCentres:under.occupiedCentres.length,mainObjects:new Set(under.occupiedCentres.map(p=>p.owner)).size}));
});

test('a compact diagnostic packet cannot silently sign a different world',()=>{
  assert.throws(()=>survey({paintRuns:[{road:'example',at:0}]}),/render:true/);
});
