/* MOD-11A. Offline Node census. Never import from the Worker or a game page. */
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const C=require('./city-shuttle-clearance.cjs'),Audit=require('../js/city-shuttle-city-audit');
const Scene=require('../js/city-shuttle-scene'),City=require('../js/city-shuttle-city');
const Fabric=require('../js/city-shuttle-fabric'),Front=require('../js/city-shuttle-frontages');
const Duel=require('../js/city-shuttle-duel-stage');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const fingerprint=obj=>sha(JSON.stringify(obj));
const prefix='metro/city-ground/',source=Audit.SOURCES.voids;
const marker='arena/mist-bell-arena/deck',east=prefix+'north-east-land';
const size=64; // broad phase only. Every decision uses the original coordinates.
const layers=new Map(City.MAP.surfaces.map(s=>[prefix+s.id,s]));
const roadById=new Map(City.ROADS.map(r=>[r.id,r]));
const xy=s=>[s.x-s.width/2,s.z-s.depth/2,s.x+s.width/2,s.z+s.depth/2];
function boxOf(points){
  const b=[Infinity,Infinity,-Infinity,-Infinity];
  for(const [x,z] of points){
    b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);
    b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z);
  }
  return b;
}
function defaultPlan(){
  const [x,,z]=Duel.ORIGIN,tea=Front.YARD_BOUNDS.slice();
  const high='metro/road-ring-express/surface-0',north=[1500,-2410,1560,-2390];
  return [
    // One continuous pass across the entire parent block INCLUDING the lot
    // entrance. The contained lot gets its own opposite-direction proof.
    {id:'east-port/north-block',layer:'ground',bounds:[tea[0],-916,1617,tea[3]],surface:east},
    {id:'east-port/tea-yard',layer:'ground',bounds:tea,surface:east},
    {id:'east-port/port-cross',layer:'traffic',bounds:[1642,-869,1708,-851],surface:'metro/road-port-cross/surface-0'},
    {id:'north-ring/below',layer:'underpass',bounds:north,surface:east,overhead:high},
    {id:'north-ring/carriageway',layer:'traffic',bounds:north.slice(),surface:high},
    {id:'canal/water',layer:'water',bounds:[338,-885,414,-857],surface:prefix+'north-canal'},
    {id:'qing-cape/grade',layer:'slope',bounds:[-3099,-1649,-3078,-1626],
      surface:'metro/qing-cape-terrain/ground-9-31a',paired:'metro/qing-cape-terrain/ground-9-31b'},
    {id:'sky-ring/game-floor',layer:'playable',bounds:[x-9,z-9,x+9,z+9],surface:marker}
  ];
}
function subtract(base,cut){
  const [a,b,c,d]=base,l=Math.max(a,cut[0]),t=Math.max(b,cut[1]),
    r=Math.min(c,cut[2]),u=Math.min(d,cut[3]);
  if(l>=r||t>=u)return [base];
  return [[a,b,c,t],[a,u,c,d],[a,t,l,u],[r,t,c,u]].filter(C.bounds);
}
function planIndex(scene,plan){
  // Built BEFORE reading blocker sets. Expected IDs include outstanding work;
  // a negative finding or a failed verification cannot shrink this index.
  const pending=[],reserved=new Set(),seen=new Set();
  function add(id,layer,bounds,note){
    if(!C.bounds(bounds)||reserved.has(id)||!/^[\w.-]+(?:\/[\w.-]+)+$/.test(id)||
       id.split('/').some(s=>s==='.'||s==='..')||id.length>240)throw Error('Invalid or duplicate region: '+id);
    reserved.add(id);pending.push({id,layer,bounds,note});
  }
  if(!Array.isArray(plan)||!plan.length)throw Error('No named survey windows');
  for(const r of plan){
    if(!['ground','underpass','traffic','water','slope','playable'].includes(r.layer)||
       typeof r.surface!=='string')throw Error('Invalid layer or missing surface: '+r.id);
    const key=r.layer+':'+r.bounds.map(n=>Math.round(n*100)).join(',');
    if(seen.has(key))throw Error('Duplicate physical window: '+r.id);
    seen.add(key);add(r.id,r.layer,r.bounds);
  }
  const planned=pending.splice(0);
  // Margins: each unvisited cell also owns a half-window halo. A 15m
  // candidate crossing a tile edge must not disappear at the partition.
  for(const [id,base] of layers){
    const b=xy(base);
    let rest=[b];
    for(const r of plan){
      if(r.surface===id&&['ground','underpass','water'].includes(r.layer))
        rest=rest.flatMap(piece=>subtract(piece,r.bounds));
    }
    for(const [i,piece] of rest.entries()){
      const halo=C.expand(piece,C.SIDE/2);
      add('index/'+id+'/'+i,base.water?'water':'ground',piece,{kind:'surface',ref:id,includeHalo:halo});
    }
    // Explicitly preserve a seam obligation even when the whole base has
    // been partitioned into checked subrectangles.
    for(const r of plan.filter(p=>p.surface===id)){
      add('boundary/'+r.id,'seam',C.expand(r.bounds,C.SIDE/2),
        {kind:'cross-boundary-centres',ref:id,inner:r.bounds,halo:C.SIDE/2});
    }
  }
  for(const p of City.MAP.coast){
    if(!p.vertices?.length)continue;
    add('coastal/'+p.id,'coast',boxOf(p.vertices),{kind:'nonrectangular-envelope',ref:p.id});
  }
  for(const s of scene.sites){
    if(s.kind!=='terrain'||!s.bounds)continue;
    const [w,e,n,h]=s.bounds;
    add('terrain/'+s.id,'terrain',[w,n,e,h],{kind:'terrain-envelope',ref:s.id});
  }
  for(const road of City.ROADS){
    const bounds=C.expand(boxOf(road.points.map(([x,,z])=>[x,z])),road.width/2);
    add('network/'+road.id,'network',bounds,{kind:'unverified-route-envelope',ref:road.id,segments:road.points.length-1});
    if(road.points.some(p=>p[1]>4))add('under/'+road.id,'underpass',bounds,
      {kind:'lower-layer-envelope',ref:road.id});
  }
  return {planned,pending};
}

function indexScene(scene,plan){
  if(scene.stride!==26||scene.packed.length!==26*scene.objects.length)throw Error('Scene ABI mismatch');
  const owners=new Map(scene.sites.map(s=>[s.id,s]));
  const groups=new Map(),lookup=new Map(),bins=new Map();
  for(const s of scene.sites)for(const obj of s.streetObjects||[]){
    if(!['vehicle','street-prop'].includes(obj.kind)||obj.kind==='vehicle'&&!obj.stationary)continue;
    for(const ref of obj.instanceRefs||[]){
      if(groups.has(ref))throw Error('Shared component: '+ref);
      groups.set(ref,obj);
    }
  }
  function eachCell(a,f){
    for(let z=Math.floor((a[1]-C.PAD)/size);z<=Math.floor((a[3]+C.PAD)/size);z++)
      for(let x=Math.floor((a[0]-C.PAD)/size);x<=Math.floor((a[2]+C.PAD)/size);x++)f(x,z);
  }
  const id=(x,z)=>z*10000+x;
  for(const r of plan)eachCell(r.bounds,(x,z)=>{
    const key=id(x,z);
    if(!bins.has(key))bins.set(key,[]);
  });
  const refs=new Set(plan.flatMap(r=>[r.surface,r.overhead,r.paired]).filter(Boolean));
  for(let i=0;i<scene.objects.length;i++){
    const object=scene.objects[i],v=scene.packed.subarray(26*i,26*i+26);
    const a=C.envelope(v);
    if(!a.every(Number.isFinite))throw Error('Non-finite primitive: '+object.id);
    // Do not silently truncate long beams, tilted faces or huge earth plates.
    let o=null;
    function record(){
      return o||= {id:object.id,index:i,v,a,site:owners.get(object.owner),group:groups.get(object.id)};
    }
    if(refs.has(object.id))lookup.set(object.id,record());
    eachCell(a,(x,z)=>{const bucket=bins.get(id(x,z));if(bucket)bucket.push(record());});
  }
  function query(b){
    const result=new Set();
    eachCell(b,(x,z)=>{for(const item of bins.get(id(x,z))||[])if(C.overlap(C.expand(item.a,C.PAD),b))result.add(item);});
    return [...result].sort((a,b)=>a.index-b.index);
  }
  return {query,lookup,hasSite:id=>owners.has(id)};
}
function traffic(o,b){
  if(!o||o.site?.kind!=='road'||o.v[16]!==0||o.v[10]!==11||o.v[17]!==1||!C.flatContains(o.v,b))return null;
  const road=roadById.get(o.site.roadId),m=o.id.match(/\/surface-(\d+)$/);
  if(!m||!road||!road.lanes)return null;
  const k=Number(m[1]),p=road.points[k],q=road.points[k+1];
  if(!q||q[1]!==p[1])return null;
  const dx=q[0]-p[0],dz=q[2]-p[2],length=Math.hypot(dx,dz);
  if(!length||Math.abs(p[1]-o.v[1])>.002)return null;
  for(const [x,z] of C.corners(b)){
    const along=((x-p[0])*dx+(z-p[2])*dz)/length;
    const side=Math.abs((x-p[0])*dz-(z-p[2])*dx)/length;
    if(along<=C.PAD||along>=length-C.PAD||side+C.PAD>=road.width/2)return null;
  }
  return {roadId:road.id,lanes:road.lanes,width:road.width,from:p,to:q,top:o.a[5]};
}
function reservations(r,y,index){
  const a=[];
  function protect(id,rect){
    if(C.overlap(rect,r.bounds))a.push({id,rect});
  }
  for(const l of Fabric.LANES){
    const h=Math.max(l.width,...(l.widths||[]))/2,w=Math.min(l.start,l.end),e=Math.max(l.start,l.end);
    const pts=l.points?.map(p=>[p[0],p[2]]);
    const rect=pts?C.expand(boxOf(pts),h):l.axis==='x'?[w,l.cross-h,e,l.cross+h]:[l.cross-h,w,l.cross+h,e];
    if(!C.bounds(rect))throw Error('Unknown lane format: '+l.id);
    // Legacy lanes lack Y. Overlap prevents a positive, not a negative.
    protect('lane/'+l.id,rect);
  }
  for(const p of [...Scene.PLAYER_SPAWNS,...Scene.SPAWNS]){
    // Counterfactual scenes must remove the entrance along with its site.
    // Never let the addition of a spawn alone hide a pre-existing clear prism.
    if(p.siteId&&!index.hasSite(p.siteId))continue;
    if(Math.abs(p.y-y)>4)continue;
    protect('entry/'+p.id,[p.x-.5,p.z-.5,p.x+.5,p.z+.5]);
  }
  for(const path of City.PASSAGES){
    for(let i=1;i<path.points.length;i++){
      const p=path.points[i-1],q=path.points[i];
      if(Math.min(p[1],q[1])>y+4||Math.max(p[1],q[1])<y)continue;
      protect('passage/'+path.id+'/'+i,C.expand(boxOf([[p[0],p[2]],[q[0],q[2]]]),.5));
    }
  }
  return a;
}
function occupied(o,base,rect){
  const {group:g,v}=o;
  if(!g||!v[17]||![0,1,2].includes(v[16]))return false;
  if(g.kind==='street-prop'&&(!Number.isFinite(g.groundY)||Math.abs(g.groundY-base)>1.1))return false;
  if(v[16]===2&&v[23]<=0)return false;
  // The centre is inside the physical body even for a tilted box, ellipsoid
  // or tapered cylinder. No facade paint, lane stripe or overhead cable.
  return v[0]>rect[0]&&v[0]<rect[2]&&v[2]>rect[1]&&v[2]<rect[3]&&
    v[1]-base>.55&&v[1]-base<2.5&&Math.min(v[3],v[4],v[5])>.02&&Math.max(v[3],v[4],v[5])>.14;
}
function inspect(index,r){
  const b=r.bounds,s=index.lookup.get(r.surface);
  const base={domain:r,surfaceIndex:s?.index};
  const unknown=reason=>({...base,state:'unknown',proof:reason});
  const excluded=(reason,data)=>({...base,state:'excluded',emptyRects:[],reason,proof:'supported-'+reason,...data});
  if(!s)return unknown('missing-support');
  const all=index.query(b);
  if(r.layer==='slope'){
    const pair=index.lookup.get(r.paired);
    if(!pair||s.site?.kind!=='terrain'||pair.site!==s.site)return unknown('missing-slope-topology');
    const facets=C.slopePair(s.v,pair.v,b);
    if(!facets)return unknown('unproven-slope');
    if(all.some(o=>o!==s&&o!==pair&&o.v[17]&&o.a[5]>Math.min(s.a[4],pair.a[4])-.002))
      return unknown('mixed-grade');
    return excluded('slope',{facets,pairedIndex:pair.index});
  }
  if(!C.flatContains(s.v,b))return unknown('unsupported-or-mixed-surface');
  const y=s.a[5],land=layers.get(s.id);
  base.floorY=y;
  if(r.layer==='traffic'){
    const route=traffic(s,b);
    return route?excluded('active-traffic',{route}):unknown('unverified-road');
  }
  if(r.layer==='water'){
    if(!land?.water||s.v[17]||s.v[10]!==3)return unknown('unverified-water');
    if(all.some(o=>o!==s&&o.v[17]&&o.a[5]>=y-C.PAD&&o.a[4]<=y+2.5))
      return unknown('mixed-waterline');
    return excluded('water',{material:s.v[10],hydrograph:land.id});
  }
  if(r.layer==='playable'){
    const [x,h,z]=Duel.ORIGIN;
    if(s.id!==marker||s.site?.kind!=='arena'||!s.v[17]||Math.abs(h-y)>.002||
      C.corners(b).some(p=>Math.hypot(p[0]-x,p[1]-z)>=15))return unknown('unverified-play-space');
    return excluded('playable-space',{game:s.site.id,origin:Duel.ORIGIN,innerRadius:15});
  }
  if(!land||land.water||s.v[16]!==0||s.v[17]!==1||s.v[10]!==7||!C.inside(xy(land),b))
    return unknown('unverified-ground');
  let limit=y+15;
  if(r.layer==='underpass'){
    const cover=index.lookup.get(r.overhead),route=traffic(cover,b);
    if(!route||cover.a[4]-y<4)return unknown('no-continuous-overhead');
    const girder=all.find(o=>o.id===cover.id.replace('/surface-','/box-girder-'));
    const bottom=Math.min(cover.a[4],girder?.a[4]??Infinity);
    if(bottom-y<4+2*C.PAD)return unknown('low-or-uncertain-clearance');
    limit=Math.min(limit,bottom-2*C.PAD);
    base.overhead={surfaceIndex:cover.index,girderIndex:girder?.index,soffit:bottom,route};
  }else if(all.some(o=>o.a[4]>y+4&&traffic(o,b))){
    return unknown('elevated-deck-needs-lower-layer');
  }
  const points=[],solidRefs=[],outer=[],meshRefs=[],avoid=reservations(r,y,index);
  for(const o of all){
    if(o===s||o.a[5]+C.PAD<y||o.a[4]-C.PAD>limit)continue;
    outer.push(C.expand(o.a,C.PAD));
    meshRefs.push(o.id);
    if(occupied(o,y,b)){
      points.push([o.v[0],o.v[2]]);
      solidRefs.push({id:o.id,owner:o.group.id,index:o.index,xyz:Array.from(o.v.slice(0,3))});
    }
  }
  for(const a of avoid)outer.push(a.rect);
  const verdict=C.classify(b,outer,points);
  return {...base,...verdict,volume:[y,limit],candidateMeshes:meshRefs,occupiedCentres:solidRefs,
    reservations:avoid,referenceCount:all.length};
}
function survey(scene=Scene.build({render:true}),plan=defaultPlan()){
  if(scene.paintRuns?.length)throw Error('Audit requires Scene.build({render:true}) with aligned lane paint IDs');
  const worldKey=sha(scene.packed);
  const {planned,pending}=planIndex(scene,plan),regions=[...planned,...pending];
  const index=indexScene(scene,plan);
  const proofs={},records=[],unresolved=[],used=new Set();
  for(const r of plan){
    const proof=inspect(index,r);
    const ref='proof/'+fingerprint({worldKey,proof});
    proofs[ref]=proof;
    const row={id:r.id,bounds:r.bounds,layer:r.layer,scanRef:ref};
    if(proof.state==='unknown'){
      unresolved.push({...row,issue:proof.proof});continue;
    }
    if(proof.emptyRects.some(b=>used.has(b.map(x=>Math.round(x*100)).join(',')))){
      unresolved.push({...row,issue:'duplicate-window'});continue;
    }
    proof.emptyRects.forEach(b=>used.add(b.map(x=>Math.round(x*100)).join(',')));
    records.push({...row,state:proof.state,emptyRects:proof.emptyRects,...(proof.reason?{reason:proof.reason}:{})});
  }
  const manifests={voids:{source:source.manifest,scene:worldKey,regions,ids:regions.map(r=>r.id)}};
  const evidence={voids:{source:source.evidence,scene:worldKey,coverage:'partial',records}};
  const audit=Audit.report({worldKey,manifests,evidence}).voids;
  const scope={coverage:'partial',method:'open-centre-sweep-v1',side:C.SIDE,unit:'m',
    count:null,observedWitnesses:audit.observedEmpty.length,unresolved,
    pending:pending.map(r=>r.id),blockPlan:fingerprint(plan),
    limits:['At most one positive witness per block, not a count of disjoint lots.',
      'Unlisted terrain, additional stacked floors, cross-boundary windows and non-static use still require review.',
      'A negative certificate concerns this window only, not aesthetic quality or playability.']};
  return {version:1,worldKey,objects:scene.objects.length,scope,manifests,evidence,proofs,audit};
}
module.exports={defaultPlan,planIndex,survey,indexScene,reservations,inspect};
if(require.main===module){
  const args=process.argv.slice(2);
  let out,plan;
  for(let i=0;i<args.length;i++){
    if(args[i]==='--out'&&args[i+1])out=args[++i];
    else if(args[i]==='--plan'&&args[i+1])plan=JSON.parse(fs.readFileSync(args[++i],'utf8'));
    else throw Error('Usage: node scripts/city-shuttle-vacancy.cjs [--plan survey-regions.json] [--out evidence.json]');
  }
  const result=survey(undefined,plan),{worldKey,objects,scope,evidence,proofs,audit}=result;
  if(out)fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({worldKey,objects,status:audit.status,coverage:scope.coverage,
    expected:audit.expected,observed:audit.observed,count:audit.count,
    pending:scope.pending.length,unresolved:scope.unresolved,confirmed:audit.observedEmpty,
    windows:evidence.voids.records.map(r=>({id:r.id,state:r.state,proof:proofs[r.scanRef].proof}))},null,2));
}
