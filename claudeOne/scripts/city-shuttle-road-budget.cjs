/* Independent, offline check of the four road thresholds. Areas below
 * are accounting categories, never a claim that a straight stretch is
 * safely movable. Only the authored network goes into the actual totals. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const S=require('../js/city-shuttle-streets'),F=require('../js/city-shuttle-fabric');
const Audit=require('../js/city-shuttle-city-audit');
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const EPS=1e-10;
function line(r){
  if(r.points)return r.points;
  assert.ok(['x','z'].includes(r.axis)&&[r.start,r.end,r.cross].every(Number.isFinite));
  return [r.start,r.end].map(t=>r.axis==='x'?[t,0,r.cross]:[r.cross,0,t]);
}
// A sorted bag of undirected edges between turns, not a copy of the
// production cyclic path string. Repeated vertices are rejected upstream.
function key(r){
  let a=line(r).map(p=>p.map(x=>Math.round(x*100)));
  const same=(p,q)=>p.every((v,i)=>q[i]===v);
  if(r.closed&&same(a[0],a.at(-1)))a.pop();
  assert.equal(new Set(a.map(p=>p.join(','))).size,a.length,'repeated vertex '+r.id);
  const dir=(p,q)=>{
    const d=q.map((x,i)=>x-p[i]);
    const gcd=(u,v)=>v?gcd(v,u%v):u;
    const divisor=d.map(Math.abs).reduce(gcd);
    assert.ok(divisor>0);
    return d.map(x=>x/divisor);
  };
  const n=a.length;
  a=a.filter((p,i)=>!r.closed&&(!i||i===n-1)||!same(dir(a[(i+n-1)%n],p),dir(p,a[(i+1)%n])));
  assert.ok(a.length>=(r.closed?3:2),'collapsed line '+r.id);
  if(r.closed)a.push(a[0]);
  return JSON.stringify([!!r.closed,...a.slice(1).map((p,i)=>[a[i].join(','),p.join(',')].sort().join('/')).sort()]);
}
function measure(r,group){
  const p=line(r).slice();
  if(r.closed&&p[0].some((v,i)=>v!==p.at(-1)[i]))p.push(p[0]);
  let off=0,meters=0,slope=0;
  for(let i=1;i<p.length;i++){
    const dx=Math.abs(p[i][0]-p[i-1][0]),dz=Math.abs(p[i][2]-p[i-1][2]),length=Math.hypot(dx,dz);
    assert.ok(length>=.01,'negligible horizontal length '+r.id);
    // Express the tolerance in the same metre units as the axis offsets.
    if(Math.atan2(Math.min(dx,dz)-EPS,Math.max(dx,dz))>Math.PI/36)off+=length;
    if(Math.abs(p[i][1]-p[i-1][1])>.01)slope+=length;
    meters+=length;
  }
  return {id:r.id,group,kind:r.kind||r.type||group,meters,off,slope,majority:2*off>meters};
}
function totals(rows){
  const sum=k=>rows.reduce((s,r)=>s+r[k],0),routes=rows.length,majority=sum('majority');
  const meters=sum('meters'),off=sum('off');
  const minRoutes=Math.floor(7*routes/20)+1,strictBalance=off-.35*meters;
  return {routes,majority,meters,off,slope:sum('slope'),some:rows.filter(r=>r.off>0).length,
    routeShare:routes?majority/routes:null,lengthShare:meters?off/meters:null,
    minRoutes,missingRoutes:Math.max(0,minRoutes-majority),strictBalance,
    passed:majority>=minRoutes&&strictBalance>0};
}
function check(a,b){
  assert.equal(a.routes,b.routes);assert.equal(a.majority,b.nonOrthogonalRoutes);
  assert.equal(a.some,b.positiveOffAxis);
  for(const [k,l] of [['meters','meters'],['off','nonOrthogonalMeters'],['slope','knownSlopeMeters']])
    assert.ok(Math.abs(a[k]-b[l])<1e-6,k+' disagrees with roadAudit');
}
function reconstruct(roads=S.ROADS,lanes=F.LANES){
  const seen=new Map(),aliases=[],rows=[];
  for(const list of [roads,lanes])for(const r of list){
    const k=key(r),group=list===lanes?'fabric':r.lanes?'motor':'footways';
    if(seen.has(k)){aliases.push({id:r.id,of:seen.get(k)});continue;}
    seen.set(k,r.id);rows.push(measure(r,group));
  }
  const motor=rows.filter(r=>r.group==='motor'),fabric=rows.filter(r=>r.group==='fabric');
  const network=[...motor,...fabric],footways=rows.filter(r=>r.group==='footways');
  const groups={};
  for(const [k,items] of Object.entries({motor,fabric,network,footways})){
    groups[k]=totals(items);
  }
  const status=groups.motor.passed&&groups.network.passed?'pass':'fail';
  function inventory(items){
    const grouped=new Map();
    for(const r of items){
      if(!grouped.has(r.kind))grouped.set(r.kind,[]);
      grouped.get(r.kind).push(r);
    }
    return [...grouped].sort(([a],[b])=>cmp(a,b)).map(([kind,x])=>{
      const {routes,meters,majority,off}=totals(x);
      const straight=x.filter(r=>r.off===0);
      return {kind,routes,meters,majority,off,unchangedAxis:straight.length,
        axisMeters:straight.reduce((s,r)=>s+r.meters,0)};
    });
  }
  const sourceKey=crypto.createHash('sha256').update(JSON.stringify([roads,lanes])).digest('hex');
  return {sourceKey,status,groups,aliases,byKind:{motor:inventory(motor),fabric:inventory(fabric)},rows};
}
function census(roads=S.ROADS,lanes=F.LANES){
  const ref=Audit.roadAudit(roads,lanes);
  assert.deepEqual(ref.errors,[]);assert.equal(Audit.THRESHOLDS.road,.35);
  const p=reconstruct(roads,lanes);
  assert.deepEqual(p.aliases,ref.aliases);
  for(const [k,g] of Object.entries(p.groups))check(g,ref[k]);
  assert.equal(p.status,ref.status);
  return p;
}
// Only compare ledgers for the same complete set of real IDs. New roads,
// removed roads or changes in alias relationships require a new census.
function delta(before,after){
  const order=r=>JSON.stringify([r.group,r.id]);
  assert.deepEqual(before.rows.map(order).sort(),after.rows.map(order).sort(),'different route sets');
  assert.deepEqual(before.aliases,after.aliases,'different aliases');
  function diff(x,y){return {majority:y.majority-x.majority,meters:y.meters-x.meters,off:y.off-x.off,
    effective:y.strictBalance-x.strictBalance};}
  return Object.fromEntries(['motor','fabric','network'].map(k=>[k,diff(before.groups[k],after.groups[k])]));
}
module.exports={line,key,measure,totals,reconstruct,census,delta};
if(require.main===module){
  const r=census();if(!process.argv.includes('--details'))delete r.rows;
  console.log(JSON.stringify(r,null,2));
}
