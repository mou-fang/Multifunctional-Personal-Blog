/* A bent strip cannot be disposed of by its nominal width. Cover every
 * point of its ACTUAL projected union (all chords, bends and joins) with
 * cells. A single point outside that entire union less than 7.5m from the
 * whole cell rules out even a rotated 15m square centred anywhere in it. */
'use strict';
const C=require('./city-shuttle-clearance.cjs');
const G=require('../js/city-shuttle-geometry'),Streets=require('../js/city-shuttle-streets');
const BUFFER=.01,R=C.SIDE/2-BUFFER,DIR=32;
const rays=Array.from({length:DIR},(_,i)=>{
  const theta=2*Math.PI*(Math.floor(i/2)+(i%2)*DIR/2)/DIR;
  return [Math.cos(theta),Math.sin(theta)];
});
// Include the entire solid projection, not only the visible top. Also
// overestimate each circular cap by the cylinder circumscribing its mesh.
function projection(v){
  if(!v.every(Number.isFinite)||v[17]!==1)return null;
  const bounds=C.expand(C.envelope(v),BUFFER),[x,,z,w,h,d,yaw]=v;
  if(v[16]===2&&v[24]===0&&v[25]===0&&v[23]===1&&w===d&&w>0){
    const r2=(w+BUFFER)**2;
    return {bounds,covers:(a,b)=>(a-x)**2+(b-z)**2<=r2};
  }
  if(v[16]===0&&v[25]===0&&w>0&&h>0&&d>0){
    const dx=w+BUFFER,dz=Math.abs(Math.cos(v[24]))*d+Math.abs(Math.sin(v[24]))*h+BUFFER;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return {bounds,covers:(a,b)=>Math.abs((a-x)*c-(b-z)*s)<=dx&&Math.abs((a-x)*s+(b-z)*c)<=dz};
  }
  if(v[16]===3){
    const sign=Math.sign((v[3]-x)*(v[8]-z)-(v[5]-z)*(v[6]-x));
    if(!sign)return null;
    const sides=[0,3,6].map(i=>{
      const j=(i+3)%9,dx=v[j]-v[i],dz=v[j+2]-v[i+2];
      return [v[i],v[i+2],sign*dx,sign*dz,-BUFFER*Math.hypot(dx,dz)];
    });
    return {bounds,covers:(a,b)=>sides.every(([x,z,dx,dz,t])=>dx*(b-z)-dz*(a-x)>=t)};
  }
  return null;
}
// 0=empty, 1=split longer axis, 2..33=direction of the shared exterior
// point. The tree itself can be independently replayed without a search.
function bisect([a,b,c,d]){
  const x=(a+c)/2,z=(b+d)/2;
  return c-a>=d-b?[[a,b,x,d],[x,b,c,d]]:[[a,b,c,z],[a,z,c,d]];
}
function certificate(parts,guards=[]){
  if(!parts?.length||parts.some(p=>!p||!C.bounds(p.bounds)))return null;
  const boxes=parts.map(p=>p.bounds);
  const domain=[Math.min(...boxes.map(b=>b[0])),Math.min(...boxes.map(b=>b[1])),
    Math.max(...boxes.map(b=>b[2])),Math.max(...boxes.map(b=>b[3]))];
  const tree=[],traffic=[];
  let empty=0,external=0,maxDepth=0,upper=0;
  function prove(b,near,trafficPoints,depth){
    if(depth>40||tree.length>1000000)return false;
    maxDepth=Math.max(maxDepth,depth);
    const cells=near.filter(o=>C.overlap(o.bounds,b));
    if(!cells.length){tree.push(0);empty++;return true;}
    const [a,t,c,u]=b,x=(a+c)/2,z=(t+u)/2;
    const radius=R-Math.hypot(c-a,u-t)/2;
    const halo=C.expand(b,R);
    // Includes all other bends, opposite legs and caps within reach,
    // including primitives that do NOT intersect the cell itself.
    const reachable=near.filter(o=>C.overlap(o.bounds,halo));
    const local=trafficPoints.filter(p=>p.x>=halo[0]&&p.x<=halo[2]&&p.z>=halo[1]&&p.z<=halo[3]);
    if(radius>0){
      // A second kind of witness, an independently checked point on an
      // active driving path. The same point must serve this entire cell.
      for(const p of local){
        const bound=Math.hypot(Math.max(p.x-a,c-p.x),Math.max(p.z-t,u-p.z));
        if(!(bound<R))continue;
        tree.push(DIR+2);traffic.push(p);upper=Math.max(upper,bound);return true;
      }
      for(let i=0;i<rays.length;i++){
        const [dx,dz]=rays[i],s=x+dx*radius,q=z+dz*radius;
        if(reachable.some(o=>o.covers(s,q)))continue;
        const bound=Math.hypot(Math.max(s-a,c-s),Math.max(q-t,u-q));
        if(!(bound<C.SIDE/2-BUFFER/2))continue;
        tree.push(i+2);external++;upper=Math.max(upper,bound);return true;
      }
    }
    tree.push(1);
    return bisect(b).every(child=>prove(child,reachable,local,depth+1));
  }
  if(!prove(domain,parts,guards,0))return null;
  return {domain,empty,external,maxDepth,upper,buffer:BUFFER,...(traffic.length?{traffic}:{}),tree:Buffer.from(tree).toString('base64')};
}
function candidate(road){
  return road.lanes>0&&road.width<C.SIDE&&road.points.length>2;
}
// Independently re-author the route and compare all physical records,
// including material, shape, end caps and solid flags. The ID list is
// derived before the geometric search and is never pruned for success.
function catalogue(scene,extra=()=>false){
  const builder=new G.Builder('metro');
  Streets.author(builder);
  const expected=builder.finish(),catalog=new Map();
  for(const road of Streets.ROADS.filter(r=>candidate(r)||extra(r))){
    const owner='metro/road-'+road.id;
    const site=s=>s.sites.find(o=>o.id===owner&&o.kind==='road'&&o.roadId===road.id);
    const base=site(expected),actual=site(scene);
    if(!base||!actual||actual.count!==base.count)continue;
    const objects=[],counts={slabs:0,caps:0,faces:0,girders:0};
    if(road.station)counts.aprons=0;
    let ok=true;
    for(let j=0;j<actual.count;j++){
      const i=actual.start+j,k=base.start+j,obj=scene.objects[i];
      const v=scene.packed.subarray(26*i,26*i+26),w=expected.packed.subarray(26*k,26*k+26);
      if(!obj||obj.id!==expected.objects[k].id||obj.owner!==owner||v.length!==26||
         v[17]!==w[17]||(w[17]===1&&!v.every((n,l)=>n===w[l]))){ok=false;break;}
      const id=obj.id.slice(owner.length+1);
      const kind=/^surface-\d+$/.test(id)?'slabs':/^deck-join-\d+$/.test(id)?'caps':
        /^wearing-course-\d+[ab]$/.test(id)?'faces':/^box-girder-\d+$/.test(id)?'girders':
        road.station&&/^sidewalk-\d+--?1-bay-[ab]$/.test(id)?'aprons':
        road.bay&&/^bay-paving-(west|east)$/.test(id)?'pullout':
        road.id==='oldtown-south-local'&&id==='west-turning-strip'?'turnout':
        /^arcade-sill-/.test(id)?'sills':
        road.aprons&&/^court-walk-\d+--?1-sill$/.test(id)?'courtSills':null;
      const pavement=v[17]===1&&v[v[16]===3?12:10]===11;
      if(!kind){if(pavement)ok=false;continue;}
      if((kind!=='girders'&&!pavement)||!projection(v)){ok=false;break;}
      counts[kind]=(counts[kind]||0)+1;objects.push({index:i,id,v,kind});
    }
    if(ok&&counts.slabs===road.points.length-1)catalog.set(road.id,{road,objects,counts});
  }
  return catalog;
}
function match(catalog,prior){
  const r=prior.domain,item=catalog.get(r.note.ref);
  if(!item||r.layer!=='network'||r.id!=='network/'+item.road.id||
      r.note.segments!==item.counts.slabs||prior.state!=='unknown')return null;
  const pts=item.road.points,x=pts.map(p=>p[0]),z=pts.map(p=>p[2]);
  const box=C.expand([Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)],item.road.width/2);
  return box.every((n,i)=>n===r.bounds[i])?item:null;
}
function proveWidth(catalog,prior){
  const r=prior.domain,item=match(catalog,prior);
  if(!item||item.road.station||item.road.aprons||!candidate(item.road))return prior;
  const cert=certificate(item.objects.map(o=>projection(o.v)));
  if(!cert)return prior;
  return {domain:r,state:'scanned',proof:'thin-projective-union',emptyRects:[],
    claim:'own-carriageway-layer-only',road:item.road.id,indices:item.objects.map(o=>o.index),counts:item.counts,cert};
}
module.exports={BUFFER,R,rays,bisect,projection,certificate,catalogue,match,proveWidth};
