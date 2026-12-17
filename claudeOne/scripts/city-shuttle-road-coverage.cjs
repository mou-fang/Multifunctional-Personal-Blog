/* MOD-11A: verify the physical road layer, never erase its ground or an
 * entire bounding box on the strength of a route name. Offline only. */
'use strict';
const C=require('./city-shuttle-clearance.cjs'),City=require('../js/city-shuttle-city');
const Width=require('./city-shuttle-corridor-width.cjs'),Streets=require('../js/city-shuttle-streets');
const R=C.SIDE/2,roads=new Map(City.ROADS.map(r=>[r.id,r]));
function roadIndex(scene,catalogue=Width.catalogue(scene,r=>r.lanes>0)){
  const owners=new Map(scene.sites.filter(s=>s.kind==='road').map(s=>[s.id,s]));
  const pieces=new Map();
  for(let i=0;i<scene.objects.length;i++){
    const {id,owner}=scene.objects[i],s=owners.get(owner);
    if(!s||!id.startsWith(s.id+'/')||!/^metro\/road-[^/]+\/(surface-|deck-join-|wearing-course-|box-girder-)/.test(id))continue;
    if(pieces.has(id))throw Error('Duplicate physical deck: '+id);
    pieces.set(id,{id,index:i,roadId:s.roadId,v:scene.packed.subarray(i*26,i*26+26)});
  }
  // Axis checks need the complete solid catalogue too. A wide crossing
  // can grow without adding a new segment or changing the map polyline.
  pieces.pavements=catalogue;
  return pieces;
}
function topAt(v,x,z){
  // Invert the XZ projection at the actual top of the pitched OBB. This
  // affine map and convexity let the four corners certify an entire slice.
  if(v[16]!==0||v[25]!==0||Math.abs(v[24])>=Math.PI/2)return null;
  const cy=Math.cos(v[6]),sy=Math.sin(v[6]),cp=Math.cos(v[24]),sp=Math.sin(v[24]);
  const dx=x-v[0],dz=z-v[2],cross=cy*dx-sy*dz,along=(sy*dx+cy*dz-sp*v[4])/cp;
  if(Math.abs(cross)+C.PAD>=v[3]||Math.abs(along)+C.PAD>=v[5])return null;
  return v[1]+cp*v[4]-sp*along;
}
function topPolygon(v){
  const c=Math.cos(v[6]),s=Math.sin(v[6]),cp=Math.cos(v[24]),sp=Math.sin(v[24]);
  return C.corners([-v[3],-v[5],v[3],v[5]]).map(([x,z])=>{
    const d=sp*v[4]+cp*z;
    return [v[0]+c*x+s*d,v[1]+cp*v[4]-sp*z,v[2]-s*x+c*d];
  });
}
const eq=(a,b)=>a===Math.fround(b);
function confirmGrades(scene,getEngine=()=>require('./city-shuttle-civic-seams.cjs').loadPhysics(scene)){
  let engine;
  return road=>{
    const planes=require('./city-shuttle-bridge-faces.cjs').relief(road,scene);
    if(!(planes.least>.01))return null;
    engine??=getEngine();
    const native=require('./city-shuttle-bridge-grades.cjs').bridgeGrade(engine,road);
    return native.probes>0&&!native.errors&&!native.missingFloor&&native.maxJump<.001?{planes,native}:null;
  };
}
function wearingCourse(index,road,prefix,i,p,q){
  const dx=q[0]-p[0],dz=q[2]-p[2],length=Math.hypot(dx,dz),w=road.width/2;
  const edge=(u,sign)=>[u[0]+sign*w*dz/length,u[1]+.19,u[2]-sign*w*dx/length].map(Math.fround);
  const corners=[edge(p,-1),edge(q,-1),edge(q,1),edge(p,1)];
  const a=index.get(prefix+'wearing-course-'+i+'a'),b=index.get(prefix+'wearing-course-'+i+'b');
  const face=(o,indices)=>o&&o.v[16]===3&&o.v[17]===1&&o.v[12]===11&&o.roadId===road.id&&
    indices.flatMap(k=>corners[k]).every((n,j)=>o.v[j]===n);
  if(!face(a,[0,1,2])||!face(b,[0,2,3]))return null;
  // This path is only used on monotone, axial chords. All four corners
  // are verified in render precision; adjacent chords share exact ends.
  return {triangles:[a.index,b.index],corners};
}
// Measure the full physical support, not just named slabs or the nominal
// width. Include any jutting girder and the exact yaw in the render packet.
function extent(item,nominal){
  const envelope=nominal.slice(),indices=[];
  for(const o of item.objects){
    const bounds=C.envelope(o.v);
    if(!C.bounds(bounds.slice(0,4)))return null;
    for(let k=0;k<4;k++)envelope[k]=(k<2?Math.min:Math.max)(bounds[k],envelope[k]);
    indices.push(o.index);
  }
  return {envelope,indices};
}
// A street may bend outside the 42 m inspection box. Through it, demand
// a continuous ordered tangent at the ground level in either direction.
// Checking endpoints alone could miss a detour or an overpass between them.
function tangent(points,x,z){
  let first=null;
  for(const [u,y,w] of points){
    if(y!==.08||w!==z){first=null;continue;}
    if(first===null){
      if(Math.abs(u-x)>=21)first=u;
    }else if((first<=x-21&&u>=x+21)||(first>=x+21&&u<=x-21))return true;
  }
  return false;
}
function junctions(item,e){
  const {road}=item,x=road.points[0][0],half=road.width/2,groups=new Map();
  if(!road.points.every(p=>p[0]===x&&p[1]===.08))return null;
  for(const o of item.objects.filter(o=>o.kind==='sills')){
    const a=/^arcade-sill-(\d+)-(-?1)-(-?1)$/.exec(o.id);
    if(!a)return null;
    const [,z,dx,dz]=a.map(Number),v=o.v;
    const cross=Streets.ROADS.find(r=>r.lanes&&r!==road&&tangent(r.points,x,z));
    if(!cross||v[16]!==0||v[17]!==1||v[10]!==11||v[24]||v[25]||
       ![x+dx*(half+1.98),.19,z+dz*(cross.width/2+1.98),2.02,.078,2.02,0].every((n,i)=>eq(v[i],n)))return null;
    if(!groups.has(z))groups.set(z,{x,z,across:cross.id,width:cross.width,indices:[]});
    groups.get(z).indices.push(o.index);
  }
  if(!groups.size)return null;
  let probes=0,worst=0;
  for(const g of groups.values()){
    if(g.indices.length!==4)return null;
    const table=Streets.JUNCTIONS.find(j=>j.x===x&&j.z===g.z);
    // Compare both arms with the intended raised table + approaches.
    // Bare asphalt below a misplaced kerb must not hide the failure.
    function probe(dx,dz){
      const a=Math.abs(dx),b=Math.abs(dz);
      if(a>half-.25&&b>g.width/2-.25)return true;
      let y=.27;
      if(table&&Math.min(a,b)<table.width/2)
        y+=Math.min(.14,Math.max(0,.028*(table.width/2+8.5-Math.max(a,b))));
      const u=x+dx,w=g.z+dz;
      const error=Math.abs(e.floor_height(u,w,1,1.6)-y);
      if(!(error<.003)||e.floor_material(u,w,1,1.6)!==11||!e.static_space_clear(u,y+.85,w,.18))return false;
      probes++;worst=Math.max(worst,error);return true;
    }
    for(let i=-84;i<=84;i++)for(let j=-84;j<=84;j++)
      if(!probe(i*.25,j*.25))return null;
    // A uniform 14 cm sweep missed full-width breaks at the exact
    // positive slab edge and just after it. Recheck both axes and signs.
    if(table)for(const sign of [-1,1])for(const inset of [3.5,8.5])
      for(const delta of [-.005,-.001,-.000125,0,.000125,.001,.005]){
        const h=sign*(table.width/2+inset+delta);
        for(let k=-40;k<=40;k++)if(!probe(h,k*.25)||!probe(k*.25,h))return null;
      }
  }
  return {groups:[...groups.values()],probes,worst};
}
function inspectAxis(index,r,confirm,getEngine){
  const base={domain:r};
  const unknown=proof=>({...base,state:'unknown',proof});
  const road=roads.get(r.note.ref);
  if(!road||r.layer!=='network'||r.id!=='network/'+road.id||r.note.segments!==road.points.length-1)
    return unknown('missing-route');
  const pts=road.points,a=pts[0],b=pts.at(-1);
  const across=[0,2].find(i=>pts.every(p=>p[i]===a[i]));
  if(across===undefined||road.closed||road.smoothLane)return unknown('non-axial-corridor');
  const run=2-across,j=run/2,sign=Math.sign(b[run]-a[run]),w=road.width/2;
  if(!sign||pts.slice(1).some((p,i)=>(p[run]-pts[i][run])*sign<=0))return unknown('reversed-segment');
  const envelope=C.expand([Math.min(a[0],b[0]),Math.min(a[2],b[2]),Math.max(a[0],b[0]),Math.max(a[2],b[2])],w);
  if(!envelope.every((x,i)=>x===r.bounds[i]))return unknown('changed-route-envelope');
  const walk=road.type==='walk';
  if(!walk){
    const item=index.pavements?.get(road.id);
    if(!item||!(base.support=extent(item,envelope)))return unknown('unverified-carriageway-union');
    if(item.counts.sills&&(!getEngine||!(base.crossings=junctions(item,getEngine()))))
      return unknown('unverified-junction-sills');
  }
  const zone=C.expand(base.support?.envelope||r.bounds,-R),narrow=!C.bounds(zone);
  if((walk&&road.lanes!==0)||(!walk&&(!Number.isInteger(road.lanes)||road.lanes<=0)))return unknown('invalid-route-lanes');
  const prefix='metro/road-'+road.id+'/',height=walk?.12:.19;
  const drop=road.gradeSkin?.045:0;
  const physical=(o,shape)=>o&&o.roadId===road.id&&o.v[16]===shape&&o.v[17]===1&&o.v[10]===(walk?2:11)&&
    o.v[25]===0&&eq(o.v[3],w)&&eq(o.v[4],shape===0?height-drop:height);
  const slice=(x,y)=>{
    const rect=zone.slice();rect[j]=Math.min(x,y);rect[j+2]=Math.max(x,y);return rect;
  };
  const slabs=[],caps=[];
  for(let i=0;i<pts.length-1;i++){
    const p=pts[i],q=pts[i+1],o=index.get(prefix+'surface-'+i);
    if(!physical(o,0))return unknown('missing-or-altered-slab:'+i);
    const v=o.v,dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],length=Math.hypot(dx,dy,dz);
    if(!p.every((n,k)=>eq(v[k],(n+q[k])/2-(k===1?drop:0)))||!eq(v[6],Math.atan2(dx,dz))||
      !eq(v[24],-Math.asin(dy/length))||!eq(v[5],(length+.4)/2))return unknown('wrong-deck-transform:'+i);
    const deck=road.gradeSkin?wearingCourse(index,road,prefix,i,p,q):null;
    if(road.gradeSkin&&!deck)return unknown('missing-or-altered-wearing-course:'+i);
    const rect=narrow?null:slice(Math.fround(p[run]),Math.fround(q[run]));
    if(deck&&rect&&!C.bounds(rect))return unknown('collapsed-physical-chord:'+i);
    if(rect&&C.corners(rect).some(point=>topAt(v,...point)===null))return unknown('uncovered-centres:'+i);
    // Both neighbouring tops must contain the full centre-domain width
    // at their shared cross-section, not just the nominal centreline.
    for(const point of [p,q]){
      const y=topAt(v,point[0],point[2]);
      if(y===null||Math.abs(y-point[1]+drop-(height-drop)/Math.cos(v[24]))>C.PAD)return unknown('mismatched-top:'+i);
    }
    slabs.push({index:o.index,face:topPolygon(v),centres:rect,...(deck?{deck}:{})});
  }
  for(const k of [0,pts.length-1]){
    const p=pts[k],o=index.get(prefix+'deck-join-'+k);
    if(!physical(o,2)||!p.every((x,i)=>eq(o.v[i],x))||!eq(o.v[5],w)||
       o.v[23]!==1||o.v[6]!==0||o.v[24]!==0)return unknown('missing-or-altered-end-cap:'+k);
    const bound=(k===0)===(sign>0)?zone[j]:zone[j+2];
    const rect=narrow?null:slice(bound,p[run]);
    if(rect&&(!C.flatContains(o.v,rect)||C.corners(rect).some(([x,z])=>Math.hypot(x-o.v[0],z-o.v[2])+C.PAD>.8*w)))
      return unknown('uncovered-end-cap:'+k);
    caps.push({index:o.index,centre:[o.v[0],o.v[1]+o.v[4],o.v[2]],radius:o.v[3],centres:rect});
  }
  base.route={id:road.id,lanes:road.lanes,width:road.width,axis:run?'z':'x',slabs,caps};
  // A nominally touching pair of top faces is insufficient when the
  // physics ray can hit the end of a tilted slab first. Require separate
  // physical seam evidence before promoting a graded route.
  if(pts.some(p=>p[1]!==a[1])){
    if(!road.gradeSkin||!confirm)return unknown('native-grade-seam-unverified');
    const certificate=confirm(road);
    if(!certificate||!(certificate.planes?.least>.01)||certificate.planes.id!==road.id||
       certificate.native?.id!==road.id||!certificate.native.probes||certificate.native.errors!==0||
       certificate.native.maxJump>=.001)return unknown('unresolved-grade-seam');
    base.grade=certificate;
  }
  if(narrow)return {...base,state:'scanned',emptyRects:[],proof:'strict-threshold-not-reached'};
  if(walk)return unknown('wide-footway-not-exempt');
  // Not a blanket "excluded" of the envelope. Every possible >15m
  // window (even rotated) has its centre in zone. Its centre lies on an
  // actual protected top. The ground and lower layer are separate records.
  return {...base,state:'scanned',emptyRects:[],proof:'every-centre-on-traffic-deck',centres:zone};
}
module.exports={tangent,roadIndex,inspectAxis,topAt,topPolygon,confirmGrades,extent,junctions};
