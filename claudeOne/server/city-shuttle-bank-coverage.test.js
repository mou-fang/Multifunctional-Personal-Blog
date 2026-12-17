'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),S=require('../js/city-shuttle-streets');
const {CIRCUITS}=require('../js/city-shuttle-life');
const W=require('../scripts/city-shuttle-corridor-width.cjs'),B=require('../scripts/city-shuttle-bank-coverage.cjs');
const {graph}=require('../scripts/city-shuttle-link-coverage.cjs');
const J=require('../scripts/city-shuttle-junction-seams.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {measure}=require('../scripts/city-shuttle-surface-area.cjs');
const builder=new G.Builder('metro');S.author(builder);
const scene=builder.finish(),engine=loadPhysics(scene),id='financial-north';
const item=W.catalogue(scene,r=>r.id===id).get(id),road=item.road;
const circuit=CIRCUITS.find(r=>r.id==='financial');
test('the full North road is not the shorter route of the financial circuit',()=>{
  const g=graph(),ok=()=>B.connected(g,road,circuit);
  assert.deepEqual(ok(),{links:75,blind:[-1800,.08,-1380],host:'science-west',circuit:'financial',
    service:[[-1750,.08,-1380],[-890,.08,-1380]]});
  const edges=g.edges.filter(e=>e.road===road);
  const nodes=new Set(edges.flatMap(e=>[e.a,e.b]));
  const all=g.edges.filter(e=>nodes.has(e.a)||nodes.has(e.b));
  assert.equal(all.length,80);
  for(const e of all){
    const omit={...g,edges:g.edges.filter(q=>q!==e)};
    assert.equal(B.connected(omit,road,circuit),null);
    for(const n of [e.a,e.b]){
      const i=n.links.findIndex(pair=>pair[1]===e),[edge]=n.links.splice(i,1);
      try{assert.equal(ok(),null);}finally{n.links.splice(i,0,edge);}
    }
  }
  for(const n of nodes){
    const h=n.y;n.y+=.003;
    try{assert.equal(ok(),null);}finally{n.y=h;}
  }
  const replacement={...circuit,points:circuit.points.map(p=>p.slice())};
  replacement.points[9][2]+=.01;
  assert.equal(B.connected(g,road,replacement),null);
  assert.ok(ok());
});
test('219 overlapping convex supports cover the trimmed strips, not extra junction or walkway area',t=>{
  assert.deepEqual(B.strips(item),{pieces:219,width:21.5,scope:'tangent-strip-substrate'});
  for(const o of item.objects){
    const h=o.v[1];o.v[1]+=.01;
    try{assert.equal(B.strips(item),null,o.id);}finally{o.v[1]=h;}
  }
  const area=measure(item.objects.map(o=>o.v));
  assert.equal(area.parts,147);
  assert.ok(area.lower>=22968.4&&area.upper<=22969.43&&area.upper>area.lower);
  t.diagnostic(JSON.stringify(area));
});
test('on the real west table, both east-west lips need their own overlap and native support',t=>{
  const q=B.layout(scene,item,engine);
  assert.deepEqual(q.transition.arms.map(a=>[a.sign,a.samples]),[[-1,5220],[1,5220]]);
  assert.ok(q.transition.arms.every(a=>a.lap.every(d=>d>.037&&d<.041)));
  assert.equal(B.platform(scene,{floor_height:()=>NaN,floor_material:()=>11}),null);
  const old={...scene,packed:scene.packed.slice()};
  const arms=J.catalogue(scene).filter(a=>a.id==='financial-west-north'&&a.axis==='x');
  assert.equal(arms.length,2);
  for(const a of arms){
    assert.ok(q.transition.arms.some(v=>v.ramp===a.ramp&&v.sign===a.sign));
    old.packed[a.ramp*26+3]=2.5;
    assert.equal(B.platform(old,engine),null);
  }
  const prior=loadPhysics(old);let faults=0;
  for(const a of arms)for(const d of [.000125,.001,.002])for(const y of [.9,1.1])for(let k=-43;k<=43;k++){
    const [x,z]=J.point(a,a.inner+d,k*.25);
    if(prior.floor_height(x,z,y,1.6)<.30)faults++;
    assert.ok(Math.abs(engine.floor_height(x,z,y,1.6)-J.expected(a,a.inner+d))<.002);
  }
  assert.equal(faults,1044);
  t.diagnostic(JSON.stringify({samples:10440,shortenedLipFaults:faults}));
});

test('the geometric guide turns on the original cap without borrowing a western street',()=>{
  const path=B.course(road),p=path.at(0),q=path.at(path.length);
  assert.equal(p.z,-1310);assert.equal(q.z,-1310);
  assert.equal(p.x,-816.5);assert.equal(q.x,-803.5);
  assert.ok(Math.abs(path.at((path.start+path.end)/2).x+1806.5)<1e-7);
  for(const d of [...path.turns,path.start,path.end]){
    const a=path.at(d-.000001),b=path.at(d+.000001);
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.000003);
    assert.ok(Math.cos(a.yaw-b.yaw)>.99999999);
  }
  const cap=item.objects.find(o=>o.id==='deck-join-0').v;
  for(let i=0;i<=240;i++){
    const {x,z}=path.at(path.start+(path.end-path.start)*i/240);
    assert.ok(Math.hypot(x-cap[0],z-cap[2])<cap[3]-.02);
  }
});

test('the first route must refuse parked and initial traffic, not convert a guide into a travel certificate',()=>{
  const E=require('../scripts/city-shuttle-express-coverage.cjs');
  const host=W.catalogue(scene,r=>r.id==='science-west').get('science-west');
  const w=new(require('../js/city-shuttle-life').World)(),near=w.trafficNear;
  const hits=[];
  w.trafficNear=function(...args){
    const blocked=near.call(this,...args);
    if(blocked)hits.push(args.slice(0,4));
    return blocked;
  };
  const stop=[];
  const d=B.drive(road,engine,w,E.surfaces(item),E.surfaces(host),B.platform(scene,engine),scene,
    (reason,pose)=>{stop.push({reason,pose});return null;});
  assert.equal(d,null);
  assert.equal(stop.length,1);
  assert.equal(stop[0].reason,'hit');
  assert.ok(Math.abs(stop[0].pose.x+1742.627)<.03);
  assert.ok(Math.abs(stop[0].pose.z+1373.41)<.03);
  assert.equal(hits.length,1);
  const [x,z,y,r]=hits[0];
  assert.ok(Math.abs(x+1744.368)<.02&&Math.abs(z+1373.305)<.02&&Math.abs(y-1.15)<.01&&r>.95);
  const v=w.trafficFootprints.find(v=>v.id==='financial--1-16');
  assert.ok(v&&Math.hypot(v.pose.x-x,v.pose.z-z)<3);
});

test('the alternate pass stays on its own side with the complete initial traffic footprint set',t=>{
  const E=require('../scripts/city-shuttle-express-coverage.cjs');
  const host=W.catalogue(scene,r=>r.id==='science-west').get('science-west');
  const Life=require('../js/city-shuttle-life'),w=new Life.World(),near=w.trafficNear;
  const recorded=[],group=[];
  // The three real traffic probes have offsets (-.36,0,.36)*length.
  // Preserve every 1/90 or residual substep, including those between ticks.
  w.trafficNear=function(...args){
    const result=near.apply(this,args);
    if(args[3]===1.94*.51){
      assert.equal(result,false);
      group.push(args.slice(0,2));
      if(group.length===3){
        const [[u,v],[x,z],[p,q]]=group;
        assert.ok(Math.hypot(u+p-2*x,v+q-2*z)<1e-8);
        const sin=(p-u)/(.72*4.6),cos=(q-v)/(.72*4.6);
        assert.ok(Math.abs(sin*sin+cos*cos-1)<1e-8);
        recorded.push({x,z,sin,cos});
        group.length=0;
      }
    }
    return result;
  };
  const trip=B.drive(road,engine,w,E.surfaces(item),E.surfaces(host),B.platform(scene,engine),scene,
    reason=>assert.fail(reason),true);
  const {guards,...r}=trip;
  // occupied() is also called while boarding and reboarding; exclude
  // those two groups. A stationary final brake tick has no moving probes.
  assert.equal(recorded.length-2,2*(r.tick-1));assert.equal(group.length,0);
  assert.deepEqual([recorded[0].x,recorded[0].z],[-816.5,-1310]);
  assert.equal(recorded.at(-1).x,r.ends[1].x);
  assert.equal(recorded.at(-1).z,r.ends[1].z);
  assert.equal(r.wheels,4*r.tick);assert.ok(r.blind>270&&r.distance>2205&&r.worst<.42);
  assert.equal(w.trafficFootprints.length,w.vehicles.length+Life.PARKED.length);
  const obstruction=w.trafficFootprints.find(v=>v.id==='financial--1-16');
  const {pose,halfWidth,halfLength}=obstruction;
  assert.ok(Math.hypot(pose.x+1746.444,pose.z+1372.230)<.001);
  const edge=pose.z-halfWidth*Math.abs(Math.sin(pose.yaw))-halfLength*Math.abs(Math.cos(pose.yaw));
  let obstacle=Infinity,centre=Infinity,outer=Infinity,samples=0;
  for(const p of recorded){
    if(p.x< -1774||p.x> -1726||p.z< -1380)continue;
    // Here the entire car lies on the original straight portion.
    // Expand to the traffic envelope (larger than the player's model).
    const depth=1.02*Math.abs(p.sin)+2.48*Math.abs(p.cos);
    obstacle=Math.min(obstacle,edge-p.z-depth);
    centre=Math.min(centre,p.z+1380-depth);
    outer=Math.min(outer,-1369-p.z-depth);
    samples++;
  }
  assert.ok(samples>720&&obstacle>.55&&centre>1.7&&outer>6);
  // Require continuity from the original western cap to the unchanged
  // eastern bend. No line joins, interpolated guard or frozen parked prop.
  assert.ok(guards.some(q=>q.leg===0&&q.x< -1806));
  for(const q of guards){
    const pose=recorded[q.tick*2];
    assert.equal(pose.x,q.x);assert.equal(pose.z,q.z);
    assert.ok(!q.approach&&!q.transition);
    const dx=Math.abs(q.x+1750);
    assert.ok(dx<17.45||dx>22.55);
  }
  const cert=W.certificate(E.surfaces(item).parts,guards);
  assert.ok(cert?.upper<7.49&&cert.traffic.length>1000);
  assert.equal(W.certificate(E.surfaces(item).parts,guards.filter(g=>g.leg===-1)),null);
  assert.equal(W.certificate(E.surfaces(item).parts,guards.filter(g=>g.leg===1)),null);
  t.diagnostic(JSON.stringify({traffic:w.trafficFootprints.length,samples,obstacle,centre,outer,
    substeps:recorded.length-2,trafficLeaves:cert.traffic.length,exterior:cert.external,...r}));
});

test('the verifier requires ALL supports, approach and native unobstructed passage through the real turn',t=>{
  const C=require('../scripts/city-shuttle-clearance.cjs');
  const catalog=W.catalogue(scene,r=>[id,'science-west'].includes(r.id));
  const range=k=>road.points.map(p=>p[k]);
  const domain={id:'network/'+id,layer:'network',note:{ref:id,segments:road.points.length-1},
    bounds:C.expand([Math.min(...range(0)),Math.min(...range(2)),Math.max(...range(0)),Math.max(...range(2))],11)};
  const prior={domain,state:'unknown',emptyRects:[]};
  const verify=B.verifier(scene,()=>engine),result=verify(catalog,prior);
  assert.equal(result.state,'scanned',result.proof);assert.equal(result.area.parts,147);
  assert.equal(result.proof,'bank-drive-or-exterior');assert.equal(result.claim,'own-carriageway-layer-only');
  assert.equal(result.run.wheels,74572);assert.equal(result.emptyRects.length,0);
  assert.equal(result.initialTraffic,new (require('../js/city-shuttle-life').World)().vehicles.length+
    require('../js/city-shuttle-life').PARKED.length);
  const branch=new Map(catalog);branch.delete('science-west');
  assert.equal(verify(branch,prior).proof,'unverified-bank-access');
  const damaged=new Map(catalog);
  damaged.set(id,{...item,objects:item.objects.filter(o=>o.id!=='deck-join-0')});
  assert.equal(verify(damaged,prior).proof,'unverified-bank-layout');
  const blocked=B.verifier(scene,()=>({...engine,static_space_clear(x,y,z,r){
    if(x< -1805&&z> -1385&&z< -1375)return 0;
    return engine.static_space_clear(x,y,z,r);
  }}))(catalog,prior);
  assert.equal(blocked.state,'unknown');
  assert.equal(blocked.proof,'unverified-bank-drive');assert.ok(!blocked.cert);
  t.diagnostic(JSON.stringify({bounds:result.area,upper:result.cert.upper,count:result.cert.traffic.length,
    guardsOnTable:result.cert.traffic.filter(p=>p.table!==undefined).length,
    guardsOnTurn:result.cert.traffic.filter(p=>p.leg===0).length}));
});
