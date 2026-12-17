/* MOD-11A: clearance for the crane-yard crew portrait. Never treat
 * an aisle, a sight line or an old witness as a citywide waiver. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const Scene=require('../js/city-shuttle-scene'),L=require('../js/city-shuttle-sail-light-lot');
const C=require('./city-shuttle-clearance.cjs'),V=require('./city-shuttle-vacancy.cjs');
const Q=require('./city-shuttle-quay-clearance.cjs'),X=require('./city-shuttle-quay-voids.cjs');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const {pedestrian}=require('./city-shuttle-corridor-probes.cjs');
const LAND='metro/city-ground/north-east-land',QUAY='metro/block-port-crane-yard/quay';
const OWNER='port-shift-photo/rollcall',PRIOR=X.PORTRAIT,LOT=[2734,-1687,2791,-1628];
const FRAME=C.expand(LOT,15),AISLE=[2806.35,-1652.5,2809.65,-1443];
const SOUTH=[2750,-1687,2758,-1628],EAST=[2788.65,-1654.5,2806.35,-1647.5];
const EYES=[2752,-1661,2756,-1659,1.74,2.3],Y=.36;
const bounds=[2500,-1870,3000,-1340];
function check(o){
  const a=C.envelope(o.v);
  assert.ok(C.inside(LOT,a)&&a[5]<=4,'outside portrait lot: '+o.id);
  if(C.overlap(C.expand(EAST,C.PAD),a))throw Error('east gate: '+o.id);
  if(C.overlap(C.expand(SOUTH,C.PAD),a)){
    assert.ok(/^port-shift-photo\/rollcall\/(footprint-[012]--?1|guide-cyan-[01])$/.test(o.id)&&
      o.v[17]===0&&a[4]>=Y&&a[5]<=Y+.012,'intrusion on filming axis: '+o.id);
  }
}
// For a finite-volume target and viewing box, bound every segment
// parameter that may occupy some depth in a prop's world-space AABB.
// The x/y extrema of the remaining affine interval occur at endpoints.
function beam(a,box,target){
  if(a[3]<box[1]||a[1]>target[3])return null;
  assert.ok(box[3]<target[1]);
  const lo=Math.max(0,(a[1]-box[3])/(target[3]-box[3]));
  const hi=Math.min(1,(a[3]-box[1])/(target[1]-box[1]));
  const at=(k,t)=>box[k]+t*(target[k]-box[k]);
  const low=k=>Math.min(at(k,lo),at(k,hi)),high=k=>Math.max(at(k,lo),at(k,hi));
  const b=[low(0),a[1],high(2),a[3],low(4),high(5)];
  return C.overlap(a,b)&&a[5]>=b[4]&&a[4]<=b[5]?b:null;
}
// A west diagonal leg's full projection reaches into the frame, but
// its low end is far to the west. Clip its centreline to the part
// whose cross-section can reach the ray, then pad by the full radius.
function westLimit(v,y){
  assert.ok(v[16]===2&&v[23]===1&&v[3]===v[5]&&v[25]===0);
  const r=v[3]+C.PAD,dx=Math.sin(v[6])*Math.sin(v[24]),dy=Math.cos(v[24]);
  assert.ok(dx>0&&dy>0);
  const along=Math.min(v[4],(y+r-v[1])/dy);
  return v[0]+along*dx+r;
}
function sight(rows){
  const {reserve,low,high}=Q.hoist(),target=[2753,reserve[1],2763,reserve[3],low,high];
  let clearance=Infinity,count=0;
  for(const {id,v,a} of rows){
    const b=beam(a,EYES,target);
    if(!b)continue;
    assert.equal(id,'metro/block-port-crane-yard/crane-west-leg-1','static photo obstruction: '+id);
    clearance=Math.min(clearance,b[0]-westLimit(v,b[5]));
    count++;
  }
  assert.ok(count===1&&clearance>8);
  return {target,clearance};
}
function access(e){
  const a=L.SPAWN,p=pedestrian(e);
  assert.equal(e.reset_player(a.x,a.y,a.z,a.yaw,a.pitch),1);
  const shared=[[a.x,a.z],[2765,-1367],[2765,-1358],[2789,-1358],[2798,-1358],
    [2802.9,-1358],[2802.9,-1424],[2802.9,-1442.8],[2808,-1442.8],[2808,-1651]];
  const east=[[2791,-1651]],south=[[2808,-1618],[2754,-1618],[2754,-1628],[2754,-1660]];
  for(const spur of [east,south]){
    const path=shared.concat(spur);
    for(const [x,z] of [...path,...path.slice(0,-1).reverse()])p.walk(x,z);
  }
  const report=p.report();
  assert.ok(report.distance>1430&&report.worstStep<C.PAD);
  return report;
}
function inspect(scene=Scene.build({render:true})){
  const idx=V.indexScene(scene,[LAND,QUAY].map(surface=>({surface,bounds})));
  const level=X.support(idx),e=loadPhysics(scene),rows=idx.query(bounds);
  for(const id of [LAND,QUAY])assert.ok(C.flatContains(idx.lookup.get(id).v,C.expand(PRIOR,.30)));
  assert.ok(C.inside(PRIOR,FRAME));
  const prior=idx.query(C.expand(PRIOR,.30)).filter(o=>o.id!==QUAY&&o.a[5]>=Y-C.PAD);
  const plots=rows.filter(o=>o.site?.id===OWNER);
  assert.equal(plots.length,scene.objects.filter(o=>o.owner===OWNER).length);
  plots.forEach(check);
  const frame=rows.filter(o=>o.id!==QUAY&&o.a[5]>=Y-C.PAD&&o.site?.id!==OWNER&&C.overlap(o.a,FRAME));
  assert.deepEqual(frame.map(o=>o.id),[],'encroached on protected apron');
  const occupied=plots.some(o=>o.v[17]===1&&o.a[5]>Y+.25);
  const reserved=V.reservations({bounds:C.expand(PRIOR,.30)},Y,idx);
  assert.deepEqual(reserved,[]);
  const accessPoints={};
  for(const [key,rect] of Object.entries({AISLE,SOUTH,EAST})){
    const hit=idx.query(rect).filter(o=>o.id!==QUAY&&o.a[5]>=Y-C.PAD);
    if(key==='AISLE'){
      assert.deepEqual(hit.map(o=>o.id.split('/').pop()).sort(),['crane-seaward-boom-1','crane-seaward-cable-1']);
      assert.ok(hit.every(o=>o.a[4]>Y+69));
    }else if(key==='SOUTH'&&plots.length){
      assert.equal(hit.length,8);
      assert.ok(hit.every(o=>o.site?.id===OWNER&&o.v[17]===0));
    }else assert.deepEqual(hit.map(o=>o.id),[],key+' blocked');
    assert.deepEqual(V.reservations({bounds:rect},Y,idx),[]);
    accessPoints[key]=X.probe(e,rect,level);
  }
  const nearest={};
  const kinds={crane:/\/crane-/,sea:/\/open-water-2$/,ring:/\/road-ring-express\//,freight:/\/container-stack-/,tracks:/\/metro-loop-L1\//};
  for(const [k,re] of Object.entries(kinds)){
    const q=rows.filter(o=>re.test(o.id)).map(o=>({id:o.id,distance:Q.gap(o.a,LOT)})).sort((a,b)=>a.distance-b.distance)[0];
    assert.ok(q&&q.distance>=15&&q.distance<200,'lost '+k+' clearance');
    nearest[k]=q;
  }
  const remaining=X.portrait(scene,e).examples.map(({rect,side,points})=>({rect,side,points}));
  return {remaining,occupied,worldKey:crypto.createHash('sha256').update(scene.packed).digest('hex'),
    priorOnly:prior.length||reserved.length?null:X.probe(e,PRIOR,level),added:plots.length,reserved,nearest,
    accessPoints,view:sight(rows),walk:access(e),count:null};
}
module.exports={OWNER,check,PRIOR,LOT,FRAME,AISLE,SOUTH,EAST,EYES,beam,westLimit,sight,inspect};
if(require.main===module)console.log(JSON.stringify(inspect(),null,2));
