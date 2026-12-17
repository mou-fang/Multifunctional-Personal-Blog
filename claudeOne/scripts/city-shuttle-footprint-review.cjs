'use strict';
// Run from claudeOne in the exact checkout. No writes or runtime dependencies.
// Section 1 reconstructs shape classification from the verified solid rings using
// an independent area calculation. Section 2 pre-screens only possible designs:
// no geometry, traversability, ownership or threshold gain is asserted there.
const A=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene'),P=require('./city-shuttle-footprints.cjs');
const C=require('./city-shuttle-clearance.cjs');
function area(p){
  const [x0,z0]=p[0];
  return Math.abs(p.reduce((sum,[x,z],i)=>{
    const [X,Z]=p[(i+1)%p.length];
    return sum+(x-x0)*(Z-z0)-(X-x0)*(z-z0);
  },0))*.5;
}
function tightBox(p){
  return p.reduce((best,[x,z],i)=>{
    const [a,b]=p[(i+1)%p.length],dx=a-x,dz=b-z,n=Math.hypot(dx,dz);
    if(!n)return best;
    const along=p.map(([x,z])=>(x*dx+z*dz)/n),across=p.map(([x,z])=>(z*dx-x*dz)/n);
    return Math.min(best,(Math.max(...along)-Math.min(...along))*(Math.max(...across)-Math.min(...across)));
  },Infinity);
}
function classify(poly){
  const a=area(poly),box=tightBox(poly),ratio=(box-a)/box;
  A.ok(a>0&&ratio>=-1e-8);
  // Dimensionless tolerance for Float32 arithmetic only. Do not substitute
  // polygon area tests for physical wall, holding-floor or overlap evidence.
  return {area:a,box,ratio,nonRectangular:ratio>.0001};
}
function survey(s=Scene.build({render:true}),{allOptions=false}={}){
const raw=P.survey(s),plans=P.inventory(),groups=P.collect(s,plans);
const missing={},districts={},corners={},shape=[],protectedNames=/(?:window|door|opening|shop|preserv|mission|anchor|service-box|reception|stairs|notice|display|gear|tie|booth|signboard|waterpipe|meter|awning|counter|owner|bunk)/i;
const rect=(x,z,r)=>[x-r,z-r,x+r,z+r],spawns=Scene.PLAYER_SPAWNS;
const districtCandidates={},buckets=new Map(),join=(x,z)=>Math.floor(x/16)+' '+Math.floor(z/16);
for(const o of s.objects){
  if(!protectedNames.test(o.id))continue;
  const v=o.values,box=C.envelope(v);
  if(box[4]>7||box[5]<.38)continue;
  for(let x=Math.floor(box[0]/16);x<=Math.floor(box[2]/16);x++)for(let z=Math.floor(box[1]/16);z<=Math.floor(box[3]/16);z++){
    const k=join(x*16,z*16);if(!buckets.has(k))buckets.set(k,[]);
    buckets.get(k).push({id:o.id,box});
  }
}
function landmarksTouch(b){return spawns.some(({x,z})=>C.overlap(b,rect(x,z,3.5)));}
function protectedPart(b,plan){
  const affected=new Set();
  for(let x=Math.floor(b[0]/16);x<=Math.floor(b[2]/16);x++)for(let z=Math.floor(b[1]/16);z<=Math.floor(b[3]/16);z++){
    for(const q of buckets.get(join(x*16,z*16))||[]){
      if(q.box[4]>plan.floorY+5.4||q.box[5]<plan.floorY+.15||!C.overlap(q.box,b))continue;
      affected.add(q.id);
    }
  }
  return [...affected];
}
function options(plan, p){
  // Rectangular registered houses only. Lower hall, annex, passage and
  // real upper stair are out of scope; they have no verified wall ring.
  if(!['podium','village'].includes(plan.kind)||plan.cuts?.length!==4||plan.skip||p.length!==4)return [];
  const [x0,x1,z0,z1]=plan.bounds, W=x1-x0,D=z1-z0;
  if(W<10||D<9)return [];
  let opts=[];
  for(const sx of [-1,1])for(const sz of [-1,1]){
    let x=sx<0?x0:x1,z=sz<0?z0:z1,key=(sz<0?'N':'S')+(sx<0?'W':'E');
    for(const [form,a,b] of [['L',Math.min(8,W*.27),Math.min(8,D*.27)],['45deg',Math.min(8,.32*Math.min(W,D)),Math.min(8,.32*Math.min(W,D))]]){
      const u=x-sx*a,v=z-sz*b,w=[Math.min(x,u),Math.min(z,v),Math.max(x,u),Math.max(z,v)],halo=C.expand(w,.25);
      const ratio=(form==='L'?1:.5)*a*b/(W*D);
      if(ratio<.0225||Math.min(a,b)<2.3||landmarksTouch(w)||
        plan.cuts.some(([l,r,n,s])=>C.overlap([l-2.26,n-2.26,r+2.26,s+2.26],halo)))continue;
      const touched=protectedPart(halo,plan);
      const shared=touched.filter(k=>!k.startsWith(plan.id+'-'));
      if(shared.length)continue;
      // An own window/cladding piece affected by the cut must be preserved
      // and re-hung, not deleted; give no grade "ready" to such frontage.
      opts.push({form,key,window:w,ratio,area:a*b*(form==='L'?1:.5),ownLowerFeatures:touched});
    }
  }
  // Prefer less displacement; then choose the larger physically meaningful notch.
  return opts.sort((a,b)=>a.ownLowerFeatures.length-b.ownLowerFeatures.length||b.area-a.area||a.key.localeCompare(b.key));
}
for(const r of raw.evidence.buildings.records){
  const owner=r.id.split('/')[1],poly=r.firstFloor,{ratio,nonRectangular}=classify(poly),
    k=districts[owner]??={verified:0,nonRectangular:0,ratioMin:1,ratioMax:0};
  A.ok(groups.get(r.id)?.every(o=>o.v[17]===1));
  k.verified++;
  if(nonRectangular){
    k.nonRectangular++;k.ratioMin=Math.min(k.ratioMin,ratio);k.ratioMax=Math.max(k.ratioMax,ratio);
    corners[poly.length]=(corners[poly.length]||0)+1;
    shape.push({id:r.id,corners:poly.length,ratio});
  }else{
    const opts=options(plans.get(r.id),poly);
    if(opts.length)(districtCandidates[owner]??=[]).push({id:r.id,floor:r.floorY,bounds:plans.get(r.id).bounds,options:opts});
  }
}
for(const r of raw.pending)missing[r.reason]=(missing[r.reason]||0)+1;
A.strictEqual(shape.length,raw.audit.observedNonRectangular);
A.strictEqual(raw.pending.length+raw.audit.observed,plans.size);
A.strictEqual(raw.audit.share,null);
const top=district=>districtCandidates[district].sort((a,b)=>a.options[0].ownLowerFeatures.length-b.options[0].ownLowerFeatures.length||b.options[0].area-a.options[0].area||a.id.localeCompare(b.id));
const scores=Object.keys(districtCandidates).map(district=>({district,options:top(district),verified:districts[district].verified})).map(x=>({
  ...x,eligible:x.options.length,noLowerFeaturesTouched:x.options.filter(o=>o.options[0].ownLowerFeatures.length===0).length
})).sort((a,b)=>b.noLowerFeaturesTouched-a.noLowerFeaturesTouched||b.eligible-a.eligible);
const outsideSample=s.sites.filter(x=>x.kind==='landmark'&&!plans.has(x.id)).map(x=>x.id);
return {
  worldKey:raw.worldKey,scope:raw.scope,
  registered:plans.size,verified:raw.audit.observed,nonRectangular:shape.length,pending:raw.pending.length,citywideShare:null,
  missing,outsideRegisteredLandmarkSites:outsideSample,
  outsideRegisteredScope:'Landmark authoring sites are not a list of ground-floor addresses. The present manifest has no per-structure ground wall witness for these sites; their building counts and shapes have not been verified.',corners,
  districts:Object.fromEntries(Object.entries(districts).filter(x=>x[1].nonRectangular>0)),
  minNotch:shape.sort((a,b)=>a.ratio-b.ratio)[0],
  optionsScope:"Design pre-screen, zero acceptance gain. Preserves current registered denominator and endpoint coordinates. Requires actual geometry, terrain and gamer walking/door checks.",
  candidateDistricts:scores.map(x=>({...x,options:allOptions?x.options:x.options.slice(0,2)}))
};
}
if(require.main===module){
  const allOptions=process.argv.includes('--full');
  console.log(JSON.stringify(survey(undefined,{allOptions}),null,allOptions?0:2));
}
module.exports={classify,survey};