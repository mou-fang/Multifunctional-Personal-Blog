/* Measure a local curb run from the uploaded physical feet and the two
 * triangular sidewalk faces. Do not use nominal stations or a centreline
 * length as the answer: the inside and outside of a bend differ. */
'use strict';
const C=require('./city-shuttle-clearance.cjs');
const check=(ok,why)=>{if(!ok)throw Error('unverified-curb:'+why);};
const packed=(scene,i)=>scene.packed.subarray(i*26,i*26+26);
const equal=(a,b)=>a.every((u,k)=>u===b[k]);
const vertex=(v,k)=>[v[k],v[k+2]];
const offset=(p,u)=>p.map((x,k)=>x+.26*(u[k]-x)); // 0.845m into 3.25m of paving
function paving(scene,roadId){
  const road=scene.sites.find(s=>s.kind==='road'&&s.roadId===roadId);
  check(road,'road');
  const strips=[];
  for(const side of [-1,1]){
    const keys=new RegExp('/court-walk-([0-9]+)-'+side+'-a$');
    let prev=null,strip=null;
    for(let i=road.start;i<road.start+road.count;i++){
      const o=scene.objects[i],match=keys.exec(o.id);
      if(!match)continue;
      const b=scene.objects[i+1],a0=packed(scene,i),b0=packed(scene,i+1);
      check(o.owner===road.id&&b.owner===road.id&&b.id===o.id.slice(0,-1)+'b','owners');
      for(const v of [a0,b0])check(v[16]===3&&v[17]===1&&v[12]===24&&
        [1,4,7].every(k=>v[k]===Math.fround(.43)),'sidewalk');
      const a=vertex(a0,0),c=vertex(a0,3),v=vertex(a0,6),u=vertex(b0,6);
      check(equal(a,vertex(b0,0))&&equal(v,vertex(b0,3)),'diagonal');
      // A diagonal join alone could also describe a folded strip.
      // Check a convex winding and both mitered end widths.
      const quad=[a,c,v,u];
      for(const [k,[x,z]] of quad.entries()){
        const [l,n]=quad[(k+1)%4],[r,s]=quad[(k+2)%4];
        check(((l-x)*(s-z)-(n-z)*(r-x))*side<0,'fold');
      }
      for(const [inner,outer] of [[a,u],[c,v]])
        check(Math.abs(Math.hypot(inner[0]-outer[0],inner[1]-outer[1])-3.25)<.04,'width');
      if(!prev||!equal(a,prev.c)||!equal(u,prev.v)||prev.segment+1!==Number(match[1])){
        strip={side,metres:0,faces:[]};strips.push(strip);
      }
      const p=offset(a,u),q=offset(c,v),dx=q[0]-p[0],dz=q[1]-p[1],d=Math.hypot(dx,dz);
      check(d>0,'collapsed');
      strip.faces.push({i,p,dx,dz,d,at:strip.metres});
      strip.metres+=d;
      prev={c,v,segment:Number(match[1])};
    }
  }
  return strips;
}
function locate(scene,strips,r,proof){
  check(r.kind==='street-prop'&&proof?.evidence.level==='eye','fixture');
  const feet=proof.indices.filter(i=>{
    const v=packed(scene,i);
    return v[17]===1&&Math.abs(C.envelope(v)[4]-proof.ground.median)<.02;
  });
  check(feet.length,'no-foot');
  const average=k=>feet.reduce((sum,i)=>sum+packed(scene,i)[k],0)/feet.length;
  const x=average(0),z=average(2);
  check(Math.hypot(r.x-x,r.z-z)<.001,'anchor');
  let hit=null;
  for(const [run,strip] of strips.entries())for(const f of strip.faces){
    const u=x-f.p[0],w=z-f.p[1],t=Math.min(1,Math.max(0,(u*f.dx+w*f.dz)/(f.d*f.d)));
    const miss=Math.hypot(u-t*f.dx,w-t*f.dz);
    if(!hit||miss<hit.miss)hit={run,side:strip.side,arc:f.at+t*f.d,miss,face:f.i};
  }
  check(hit&&hit.miss<.04&&hit.side===r.side,'side');
  return {...hit,id:r.id,fixture:r.fixture,feet};
}
function section(scene,records,proofs,owner,roadId){
  const strips=paving(scene,roadId),index=new Map(proofs.map(q=>[q.id,q]));
  const local=records.filter(r=>r.id.startsWith(owner+'/')&&r.roadId===roadId);
  const anchors=local.map(r=>locate(scene,strips,r,index.get(r.id)));
  check(new Set(anchors.map(g=>g.id)).size===anchors.length,'repeated');
  const sides=[];
  for(const side of [-1,1]){
    const points=anchors.filter(a=>a.side===side).sort((a,b)=>a.arc-b.arc);
    check(points.length>=4&&new Set(points.map(g=>g.run)).size===1,'broken-strip');
    const groups=[];
    for(const point of points){
      const last=groups.at(-1);
      if(!last||point.arc-last[0].arc>=4)groups.push([point]);
      else last.push(point);
    }
    const centres=groups.map(group=>{
      check(group.length===2&&group[0].fixture!==group[1].fixture,'group');
      return (group[0].arc+group[1].arc)/2;
    });
    const gaps=centres.slice(1).map((d,i)=>d-centres[i]);
    check(gaps.every(d=>d>=15&&d<=25),'spacing');
    sides.push({side,points,centres,gaps,span:centres.at(-1)-centres[0]});
  }
  return {owner,roadId,sides,scope:'between-first-and-last-measured-groups-only'};
}
module.exports={paving,locate,section};
