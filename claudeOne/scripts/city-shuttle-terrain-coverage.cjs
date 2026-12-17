/* A map polygon alone is neither footing nor empty space. Require both the
 * author polygon AND a continuous sheet of actual physical ground. */
'use strict';
const C=require('./city-shuttle-clearance.cjs'),V=require('./city-shuttle-vacancy.cjs');
const City=require('../js/city-shuttle-city');
const SHORE='metro/south-shore',MAP='south-coast-waterline',MARGIN=.31;
const box=([x,z],[u,v])=>[Math.min(x,u),Math.min(z,v),Math.max(x,u),Math.max(z,v)];
const inside=(p,r)=>p[0]>=r[0]&&p[0]<=r[2]&&p[1]>=r[1]&&p[1]<=r[3];
const area=([x,z],[u,v],[s,t])=>(u-x)*(t-z)-(v-z)*(s-x);
const finite=p=>p.length===2&&p.every(Number.isFinite);
function edges(ring){
  return ring.map((p,i)=>[p,ring[(i+1)%ring.length]]);
}
function contains(boundary,rect){
  // A box is connected. If it cannot touch the boundary, winding is
  // constant throughout it. We also reject a hole entirely INSIDE it.
  if(!C.bounds(rect)||!boundary?.length)return false;
  const x=(rect[0]+rect[2])/2,z=(rect[1]+rect[3])/2;
  let odd=false;
  for(const [a,b] of boundary){
    if(!finite(a)||!finite(b)||C.overlap(box(a,b),rect))return false;
    if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))odd=!odd;
  }
  return odd;
}
function weld(faces){
  // Exact Float32 shared vertices; never round a nearly coincident pair.
  // Opposite internal edges cancel in the sum of oriented triangles.
  // Nonmanifold or back-facing patches are not accepted.
  const all=new Map();
  for(const f of faces){
    if(f.length!==3||!f.every(finite)||!(area(...f)<0))return null;
    for(const [a,b] of edges(f)){
      const k=[a.join(','),b.join(',')].sort().join('|'),prev=all.get(k);
      if(!prev)all.set(k,{a,b});
      else if(prev.closed||prev.a[0]!==b[0]||prev.a[1]!==b[1])return null;
      else prev.closed=true;
    }
  }
  const rim=Array.from(all.values()).filter(e=>!e.closed).map(e=>[e.a,e.b]);
  return rim.length?rim:null;
}
function physical(o){
  const v=o.v;
  return o.site?.kind==='terrain'&&o.site.id===SHORE&&/^metro\/south-shore\/inland-\d+$/.test(o.id)&&
    v[16]===3&&v[17]===1&&v[12]===7&&v[1]===Math.fround(-.1)&&v[4]===v[1]&&v[7]===v[1];
}
function scan(index,r,used,tileSweep){
  const base={domain:r},unknown=proof=>({...base,state:'unknown',proof});
  const polygon=City.MAP.coast.find(p=>p.id===r.note.ref);
  if(r.layer!=='coast'||r.note.ref!==MAP||polygon?.type!=='land')return unknown('unverified-coast');
  const halo=C.expand(r.bounds,C.SIDE/2+MARGIN);
  const ground=index.query(halo).filter(physical);
  const points=ground.map(o=>[0,3,6].map(i=>[o.v[i],o.v[i+2]]));
  const boundary=edges(polygon.vertices),rim=weld(points);
  if(!rim||!points.every(t=>t.every(v=>inside(v,r.bounds))))return unknown('unverified-terrain-sheet');
  const supports=new Set(ground.map(o=>o.index)),y=ground[0].v[1];
  const reservations=V.reservations({bounds:halo},y,index);
  const outer=[...used,...reservations.map(a=>a.rect),...rim.map(([a,b])=>box(a,b))];
  const xs=points.flat().map(v=>v[0]),zs=points.flat().map(v=>v[1]);
  const centres=C.expand([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],-C.SIDE/2-MARGIN);
  if(!C.bounds(centres))return unknown('insufficient-flat-land');
  const blockers=b=>{
    const region=C.expand(b,MARGIN+C.PAD);
    const boxes=outer.filter(a=>C.overlap(a,region));
    for(const o of index.query(region)){
      if(supports.has(o.index)||o.a[5]+C.PAD<y)continue;
      boxes.push(o.a);
    }
    return boxes.map(a=>C.expand(a,MARGIN+C.PAD));
  };
  const {queries,blocked,digest,hits}=tileSweep([centres],blockers);
  base.search={centres,queries,blocked,digest,openings:hits.length,halo};
  const width=x=>Math.min(x.rect[2]-x.rect[0],x.rect[3]-x.rect[1]);
  for(const h of hits.sort((a,b)=>width(b)-width(a))){
    const {tile,rect}=h,b=C.expand(rect,MARGIN);
    if(width(h)<=C.SIDE||!C.inside(r.bounds,b)||!contains(boundary,b)||!contains(rim,b)||blockers(rect).length)continue;
    // Fresh query, no tiling. Keep the exact list of overlapping physical
    // footing faces and independently regenerate the route reservations.
    const seen=index.query(b),footing=seen.filter(physical).map(o=>o.index);
    const candidateMeshes=seen.filter(o=>!physical(o)&&o.a[5]+C.PAD>=y).map(o=>o.index);
    const reserved=V.reservations({bounds:b},y,index);
    if(!footing.length||candidateMeshes.length||reserved.length)continue;
    const replay={proof:'clear-prism',domain:{...r,bounds:rect,surface:SHORE},floorY:y,
      candidateMeshes,reservations:reserved,footing};
    return {...base,state:'scanned',proof:'welded-terrain-witness',claim:'existence-only',
      tile,emptyRects:[rect],replay,material:7,floorY:y,margin:MARGIN,
      surfaceIndices:[...supports],exposedEdges:rim.length};
  }
  return unknown('no-certified-terrain-witness');
}
module.exports={MAP,MARGIN,edges,weld,contains,physical,scan};
