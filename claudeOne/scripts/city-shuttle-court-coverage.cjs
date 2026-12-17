/* Oldtown: a nominal 10m lane and both lowered sidewalks can hold a
 * 15m incircle. Preserve every widened sill; if it will not fit the
 * exterior-only proof, supply positions actually reached by RoadDrive. */
'use strict';
const Atlas=require('../js/city-shuttle-atlas'),Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life'),Station=require('./city-shuttle-station-coverage.cjs');
const Width=require('./city-shuttle-corridor-width.cjs'),Traffic=require('./city-shuttle-traffic-coverage.cjs');
function eligible(r){return !!(r.lanes&&r.aprons?.length&&r.smoothLane);}
function crossings(graph,item,e,fail=()=>null){
  const r=item.road;
  if(!eligible(r))return null;
  const tables=Station.profiles(r);
  const nodes=new Set(graph.edges.filter(o=>o.road===r).flatMap(o=>[o.a,o.b]));
  const centres=[r.points[0],r.points.at(-1)].map(([x,,z])=>[x,z]).concat(r.aprons);
  const junctions=centres.map(([x,z])=>({x,z,arms:[],sills:[],probes:0}));
  for(const o of item.objects.filter(o=>o.kind==='courtSills')){
    const a=/^court-walk-(\d+)-(-?1)-sill$/.exec(o.id),v=o.v;
    if(!a||v[16]!==0||v[17]!==1||v[10]!==11||v[24]||v[25]||
       Math.abs(v[1]+v[4]-.268)>.001)return null;
    const i=Number(a[1]),p=r.points[i],q=r.points[i+1];
    const g=junctions.find(g=>[p,q].some(v=>v?.[0]===g.x&&v[2]===g.z));
    if(!g)return null;
    g.sills.push(o.index);
  }
  for(const [k,g] of junctions.entries()){
    if(g.sills.length!==(k<2?2:4))return null;
    const node=[...nodes].find(o=>Math.hypot(o.x-g.x,o.z-g.z)<.001);
    if(!node)return null;
    for(const [,edge] of node.links){
      if(!edge.road?.lanes||edge.road===r)continue;
      const end=edge.a===node?edge.b:edge.a,dist=Math.hypot(end.x-node.x,end.z-node.z);
      if(!(dist>0))return null;
      const dx=(end.x-node.x)/dist,dz=(end.z-node.z)/dist;
      for(let d=0;d<=Math.min(10,dist);d+=.25)for(const side of [-1,0,1]){
        const x=g.x+d*dx+side*dz,z=g.z+d*dz-side*dx,y=e.floor_height(x,z,1,1.6);
        const material=e.floor_material(x,z,1,1.6),clear=e.static_space_clear(x,y+.85,z,.36);
        if(!Station.pavement(tables,x,z,y)||material!==11||!clear)
          return fail({x,z,y,material,clear,host:edge.road.id});
        g.probes++;
      }
      g.arms.push({road:edge.road.id,dx,dz});
    }
    if(!g.arms.length)return null;
  }
  return junctions;
}
function raised(scene,j){
  const owner='metro/junction-'+j.id;
  const s=scene?.sites.find(s=>s.id===owner&&s.kind==='junction'&&s.junctionId===j.id);
  if(!s)return null;
  const index=scene.objects.findIndex(o=>o.owner===owner&&o.id===owner+'/raised-crossing-table');
  if(index<s.start||index>=s.start+s.count)return null;
  const v=scene.packed.subarray(26*index,26*index+26);
  if(v[16]!==0||v[17]!==1||v[10]!==11||v[24]||v[25]||
     ![j.x,.34,j.z,j.width/2+3.5,.07,j.width/2+3.5,0].every((n,k)=>Math.fround(n)===v[k]))return null;
  return {index,v};
}
function proof(item,prior,e,world,graph,scene){
  const road=item.road,failure={...prior,proof:'unverified-court-connection'};
  const junctions=crossings(graph,item,e,obstruction=>{failure.obstruction=obstruction;return null;});
  if(!junctions)return failure;
  const tables=Station.profiles(road).map(j=>raised(scene,j));
  if(tables.some(t=>!t))return {...prior,proof:'unverified-raised-court'};
  const runs=[],points=[];
  for(const direction of [-1,1]){
    const trip=Station.drive(road,direction,e,world);
    if(!trip)return {...prior,proof:'unverified-court-drive:'+direction};
    runs.push(trip.summary);
    for(const p of trip.spots){
      // Guards are only needed at widened places. The complementary
      // bends, caps, joins and shoulders all stay in the union.
      if(!junctions.some(g=>Math.hypot(g.x-p.x,g.z-p.z)<22))continue;
      const piece=item.objects.find(o=>(o.kind==='slabs'||o.kind==='caps')&&Traffic.onSurface(o.v,p));
      if(piece)points.push({...p,index:piece.index});
      else{
        // Coincidence in projection is insufficient. The *same* tick
        // must be on the physical raised plate over this road's solid
        // lane. Slopes, nearby pavements and other layers never qualify.
        const table=tables.find(t=>Traffic.onSurface(t.v,p));
        if(!table)continue;
        const under=item.objects.find(o=>(o.kind==='slabs'||o.kind==='caps')&&
          Traffic.onSurface(o.v,{...p,y:.27}));
        if(under)points.push({...p,index:under.index,table:table.index});
      }
    }
  }
  if(!junctions.every(g=>runs.every(t=>points.some(p=>p.direction===t.direction&&Math.hypot(g.x-p.x,g.z-p.z)<8))))
    return {...prior,proof:'unverified-court-arm'};
  const cert=Width.certificate(item.objects.map(o=>Width.projection(o.v)),points);
  if(!cert?.traffic?.length)return {...prior,proof:'unresolved-court-apron'};
  return {domain:prior.domain,state:'scanned',proof:'court-drive-or-exterior',emptyRects:[],
    claim:'own-carriageway-layer-only',road:road.id,indices:item.objects.map(o=>o.index),
    counts:item.counts,junctions,runs,cert};
}
function verifier(scene,getEngine){
  let graph,world;
  return (catalogue,prior)=>{
    const item=Width.match(catalogue,prior);
    if(!item||!eligible(item.road))return prior;
    if(!graph){
      const registry=new Atlas.WorldMetadataRegistry();
      registry.setRoads('city',Streets.ROADS);graph=registry.graph('drive');
      world=new Life.World();
    }
    return proof(item,prior,getEngine(),world,graph,scene);
  };
}
module.exports={raised,eligible,crossings,proof,verifier};
