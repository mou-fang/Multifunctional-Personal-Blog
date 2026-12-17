'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Bay=require('../scripts/city-shuttle-bay-coverage.cjs');
const Life=require('../js/city-shuttle-life'),S=require('../js/city-shuttle-streets');
const W=require('../scripts/city-shuttle-corridor-width.cjs'),V=require('../scripts/city-shuttle-vacancy.cjs');
const Link=require('../scripts/city-shuttle-link-coverage.cjs'),E=require('../scripts/city-shuttle-express-coverage.cjs');
const G=require('../js/city-shuttle-geometry');
const builder=new G.Builder('metro');S.author(builder);
const scene=builder.finish(),id='west-bridge-approach',west='financial-west',east='oldtown-bridge';
const graph=Link.graph(),road=S.ROADS.find(r=>r.id===id);
const circuit=Life.CIRCUITS.find(c=>c.id==='city-link');
const e=require('../scripts/city-shuttle-civic-seams.cjs').loadPhysics(scene),world=new Life.World();
const filter=r=>r.id===id||r.id===east;
const cat=W.catalogue(scene,filter),item=cat.get(id),branch=cat.get(east);
const domain=V.planIndex(scene,V.defaultPlan()).pending.find(r=>r.id==='network/'+id);
const prior={state:'unknown',domain},prove=Bay.verifier(scene,()=>e);
const deck=E.surfaces(item),left=Bay.westSupport(scene),right=Bay.eastSupport(branch);

test('West Bay cannot borrow an alternative route for missing or one-way drive links and coach points',()=>{
  const actual=Bay.connected(graph,road,circuit);
  assert.deepEqual(actual,{links:37,hosts:[west,east],circuit:'city-link'});
  const cut=graph.edges.filter(o=>o.road===road||
    ([west,east].includes(o.road.id)&&[o.a,o.b].some(n=>n.z===610)&&[o.a,o.b].some(n=>n.z===577||n.z===631)));
  assert.equal(cut.length,39);
  for(const removed of cut){
    const amputated={...graph,edges:graph.edges.filter(e=>e!==removed)};
    assert.equal(Bay.connected(amputated,road,circuit),null);
    for(const n of [removed.a,removed.b]){
      const row=n.links,old=n.y;
      try{
        n.links=row.filter(([,e])=>e!==removed);
        assert.equal(Bay.connected(graph,road,circuit),null);
        n.links=row;n.y+=.01;
        assert.equal(Bay.connected(graph,road,circuit),null);
      }finally{n.links=row;n.y=old;}
    }
  }
  const without={...circuit,points:circuit.points.filter(p=>p[0]!==road.points[17][0])};
  assert.equal(Bay.connected(graph,road,without),null);
  assert.equal(Bay.connected(graph,road,circuit).links,37);
});
test('altered host ground, missing caps, a cracked bridge landing and unrelated records cannot certify the bay',()=>{
  assert.equal(left.index,scene.objects.findIndex(o=>o.id==='metro/road-financial-west/surface-138'));
  for(const [k,field] of [[left.index,4],[right.indices[0],7],[right.indices[1],12]]){
    const j=k*26+field,old=scene.packed[j];
    try{
      scene.packed[j]+=.02;
      assert.equal(prove(cat,prior).state,'unknown');
    }finally{scene.packed[j]=old;}
  }
  const cap=item.objects.find(o=>o.id==='deck-join-18');
  try{
    cap.v[17]=0;
    assert.equal(W.catalogue(scene,filter).has(id),false);
  }finally{cap.v[17]=1;}
  const absent=new Map(cat);absent.delete(east);
  assert.equal(prove(absent,prior).state,'unknown');
  for(const change of [{layer:'underpass'},{bounds:[-2000,600,-1200,650]},
      {note:{...domain.note,segments:36}}]){
    const q={...prior,domain:{...domain,...change}};
    assert.equal(prove(cat,q),q);
  }
});
test('an actual mid-curve loss of asphalt and a missing scheduled vehicle fail closed in either direction',()=>{
  const bad={...e,floor_material:(x,z,y,d)=>Math.abs(x+1570)<1?2:e.floor_material(x,z,y,d)};
  for(const sign of [-1,1]){
    const lost={routes:world.routes,vehicles:world.vehicles.filter(v=>v.route?.id!=='city-link-'+sign)};
    assert.equal(Bay.coach(lost,sign,e,deck,left,right),null);
    assert.equal(Bay.coach(world,sign,bad,deck,left,right),null);
    assert.equal(Bay.drive(road,sign,bad,world,deck,left,right),null);
  }
});
test('both controller legs board, turn and reboard off the bay; scheduled service crosses the entire same layer',t=>{
  const q=prove(cat,prior);
  assert.equal(q.proof,'bay-drive-or-exterior');
  assert.equal(q.state,'scanned');assert.deepEqual(q.emptyRects,[]);
  assert.deepEqual(q.indices,item.objects.map(o=>o.index));
  assert.equal(q.claim,'own-carriageway-layer-only');assert.ok(q.cert.upper<7.5);
  assert.equal(q.area.parts,75);assert.ok(q.area.lower>8273&&q.area.upper<8274);
  for(const [i,sign] of [-1,1].entries()){
    const c=q.coaches[i],run=q.runs[i];
    assert.equal(c.route,'city-link-'+sign);assert.equal(c.wheels,c.samples*4);
    assert.ok(c.to-c.from>380&&c.samples>1500&&c.street>1400&&c.worst<.001);
    assert.equal(run.sign,sign);assert.equal(run.wheels,4*run.tick);
    assert.ok(run.distance>380&&run.street>3200&&run.worst<.4);
    const hosts=run.ends.map(o=>scene.objects[o.index].owner);
    assert.deepEqual(hosts,(sign===1?[west,east]:[east,west]).map(s=>'metro/road-'+s));
    assert.ok(q.cert.traffic.some(g=>g.sign===sign));
  }
  t.diagnostic(JSON.stringify({upper:q.cert.upper,exterior:q.cert.external,traffic:q.cert.traffic.length,
    controller:q.runs.map(o=>o.wheels),coach:q.coaches.map(o=>o.wheels),area:q.area}));
});
