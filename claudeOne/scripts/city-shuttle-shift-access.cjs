/* Optional shoreside play strip. Not a new vacancy exemption and not a
 * reason to relax a previous port route, load, canopy or viewing limit. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const Scene=require('../js/city-shuttle-scene');
const N=require('./city-shuttle-quay-north.cjs'),X=require('./city-shuttle-quay-voids.cjs');
const Q=require('./city-shuttle-quay-clearance.cjs'),C=require('./city-shuttle-clearance.cjs');
const V=require('./city-shuttle-vacancy.cjs'),Fish=require('../js/city-shuttle-toxic-fishing');
const L=require('../js/city-shuttle-sail-light-lot'),Repair=require('../js/city-shuttle-port-repair-lot');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const {pedestrian}=require('./city-shuttle-corridor-probes.cjs');
const OWNER='port-shift-table/drift-board',Y=.36,TOP=3.8;
const LOT=[2798.6,-1441,2807.2,-1407],FRAME=[2796,-1444,2810,-1358],AISLE=[2801.4,-1444,2804.4,-1358];
const PRIOR=[2768.158,-1444.756,2809.688,-1403.226];
const LAND='metro/city-ground/north-east-land',QUAY='metro/block-port-crane-yard/quay';
function check(o){
  const a=C.envelope(o.v);
  assert.ok(C.inside(LOT,a)&&a[5]<=TOP,'outside shoreline placement: '+o.id);
  assert.ok(!C.overlap(C.expand(AISLE,C.PAD),a),'crosses public aisle: '+o.id);
}
function surroundings(idx){
  const {reserve}=Q.hoist(),sea=idx.query(FRAME).find(o=>o.id==='metro/city-ground/open-water-2');
  const {x,z}=Fish.SPAWN,dx=reserve[2]-x,dz=reserve[1]-z;
  // Rightmost ray to the *entire* moving load. The western lot used
  // the opposite tangent, and cannot supply this check.
  const right=([u,w])=>((w-z)*dx-(u-x)*dz)/Math.hypot(dx,dz);
  assert.ok(C.corners(reserve).every(q=>right(q)<=C.PAD));
  assert.ok([L.SPAWN,Repair.SPAWN].every(s=>Math.max(s.x,reserve[2])<LOT[0]));
  const a=Fish.ACCESS.points.map(([x,,z])=>({x,z})).concat(Fish.PEGS,Fish.PEGS.map(p=>p.cast),Fish.TABLE,Fish.SPAWN);
  const nearCast=Math.min(...a.map(p=>p.z))-Fish.RAMP_WIDTH-LOT[3];
  const ships=Q.vessels();
  assert.ok(sea&&sea.v[10]===3&&sea.v[17]===0&&sea.a[0]===ships.sea[0]);
  const r={sight:Math.min(...C.corners(LOT).map(right)),lift:Q.gap(reserve,LOT),
    east:Q.gap(ships.sea,LOT),channels:Math.min(...ships.channels.map(b=>Q.gap(b,LOT))),
    fishing:nearCast,west:Q.gap(N.FRAME,LOT),repair:Q.gap(Q.FRAME,LOT)};
  assert.ok(r.sight>9&&r.lift>70&&r.east>=2.79&&r.channels>1800&&r.fishing>120&&r.west>2.59&&r.repair>70,
    'lost adjacent operating clearance: '+JSON.stringify(r));
  return r;
}
function access(e){
  const a=L.SPAWN,p=pedestrian(e);
  assert.equal(e.reset_player(a.x,a.y,a.z,a.yaw,a.pitch),1);
  const route=[[a.x,a.z],[2765,-1367],[2765,-1358],[2789,-1358],[2798,-1358],
    [2802.9,-1358],[2802.9,-1424],[2802.9,-1442.8],[2789,-1442.8],[2789,-1358],
    [2765,-1358],[2765,-1367],[a.x,a.z]];
  for(const path of [route,route.slice().reverse()])for(const [x,z] of path)p.walk(x,z);
  const report=p.report();
  assert.ok(report.distance>533&&report.worstStep<C.PAD);
  return report;
}
function inspect(scene=Scene.build({render:true})){
  const bounds=C.expand(X.NORTH,2);
  assert.ok(C.inside(bounds,FRAME)&&C.inside(PRIOR,LOT));
  const idx=V.indexScene(scene,[LAND,QUAY].map(surface=>({surface,bounds})));
  const level=X.support(idx),e=loadPhysics(scene);
  for(const id of [LAND,QUAY])assert.ok(C.flatContains(idx.lookup.get(id).v,C.expand(LOT,.31)));
  const rows=idx.query(FRAME),plots=rows.filter(o=>o.site?.id===OWNER);
  assert.equal(plots.length,scene.objects.filter(o=>o.owner===OWNER).length);
  plots.forEach(check);
  assert.ok(rows.every(o=>o.site?.id===OWNER||o.id===QUAY||o.a[5]<Y-C.PAD),'standing use in access strip');
  assert.deepEqual(V.reservations({bounds:FRAME},Y,idx),[]);
  // Re-run the original square with ALL current meshes, rather than
  // deleting a new business to recover the historical 41.53m example.
  const region=X.sweep(idx,e,level,X.NORTH);
  const remaining=region.examples.map(({rect,side,points})=>({rect,side,points}));
  const near=idx.query(C.expand(PRIOR,.30)).filter(o=>o.id!==QUAY&&o.a[5]>=Y-C.PAD);
  assert.ok(near.every(o=>o.site?.id===OWNER),'re-survey the historical opening against other occupants');
  assert.deepEqual(V.reservations({bounds:C.expand(PRIOR,.30)},Y,idx),[]);
  const occupied=plots.some(o=>o.v[17]===1&&o.a[5]>Y+.1&&C.inside(PRIOR,o.a));
  return {worldKey:crypto.createHash('sha256').update(scene.packed).digest('hex'),added:plots.length,
    aisle:X.probe(e,AISLE,level),priorOnly:near.length?null:X.probe(e,PRIOR,level),occupied,
    near:surroundings(idx),walk:access(e),remaining,count:null};
}
module.exports={OWNER,LOT,FRAME,AISLE,PRIOR,check,inspect};
if(require.main===module)console.log(JSON.stringify(inspect(),null,2));
