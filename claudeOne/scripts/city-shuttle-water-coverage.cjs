/* Positive proof of water crossing inside every possible centre window.
 * Every static solid at or above the waterline is treated as potentially
 * walkable, even if far overhead. Nothing outside the plate is assumed. */
'use strict';
const C=require('./city-shuttle-clearance.cjs'),V=require('./city-shuttle-vacancy.cjs');
const intersect=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
const S=C.SIDE/(2*Math.SQRT2)-2*C.PAD;
function waterCells(domain,boxes){
  if(!C.bounds(domain))return [];
  const [l,t,r,b]=domain,xs=new Set([l,r]),spans=[];
  for(const rect of boxes){
    const cut=intersect(domain,rect);
    if(!C.bounds(cut))continue;
    xs.add(cut[0]);xs.add(cut[2]);spans.push(cut);
  }
  const axis=[...xs].sort((x,y)=>x-y),cells=[];
  spans.sort((a,b)=>a[1]-b[1]);
  // Consecutive x endpoints have constant vertical occlusion. Each
  // complement cell means its OPEN interior is water, not its boundary.
  for(let i=1;i<axis.length;i++){
    const x0=axis[i-1],x1=axis[i];
    let cursor=t;
    for(const [west,north,east,south] of spans){
      if(west>=x1||east<=x0||south<=cursor)continue;
      if(cursor<north)cells.push([x0,cursor,x1,north]);
      cursor=Math.max(cursor,south);
      if(cursor>=b)break;
    }
    if(cursor<b)cells.push([x0,cursor,x1,b]);
  }
  return cells;
}
function certifyWater(r,s,index){
  const base={domain:r,surfaceIndex:s.index,floorY:s.a[5]};
  const unknown=proof=>({...base,state:'unknown',proof});
  if(!C.inside(s.a,r.bounds)||s.v[10]!==3||s.v[17]!==0||s.v[16]!==0||s.v[6]||s.v[24]||s.v[25])
    return unknown('unsupported-water-domain');
  const halo=r.note.includeHalo||C.expand(r.bounds,C.SIDE/2);
  const water=intersect(C.expand(s.a,-2*C.PAD),halo);
  const centres=C.expand(r.bounds,C.PAD);
  if(!C.bounds(water))return unknown('insufficient-water-extent');
  const avoid=[],indices=[];
  for(const o of index.query(water)){
    if(!o.v[17]||o.a[5]+C.PAD<base.floorY)continue;
    const rect=intersect(C.expand(o.a,C.PAD),water);
    if(!C.bounds(rect))continue;
    const blocked=intersect(C.expand(rect,-S),centres);
    if(C.bounds(blocked))return {...unknown('possible-solid-over-water'),obstruction:o.id,blocked};
    avoid.push(rect);indices.push(o.index);
  }
  const cells=waterCells(water,avoid),gap=C.gap(centres,cells,0,S);
  if(gap)return {...unknown('unresolved-water-edge'),gap};
  // All orientations contain the disk of radius 7.5, hence a square
  // with half-side 7.5/sqrt(2). It must meet the OPEN interior of one
  // pure-water cell. Extra Float32 margins protect equality and tile ties.
  return {...base,state:'excluded',reason:'water',proof:'water-intersects-every-centre',emptyRects:[],
    material:s.v[10],water,centres,halo,inset:S,possibleSupports:indices,cells};
}
// Only authored, static, walkable concrete paving. A floating pier,
// water bus boarding area or moving platform does not enter this roster.
const paving=new Map([
  ['ground/east-quay',{site:'ground',top:0}],
  ['metro/block-port-crane-yard/quay',{site:'metro/block-port-crane-yard',kind:'port',top:.36}],
  ['metro/block-fabric-north-station-shops/concourse',{site:'metro/block-fabric-north-station-shops',kind:'urban-block',top:.36}]
]);
function validPaving(o){
  const role=paving.get(o.id),v=o.v;
  return !!role&&o.site?.id===role.site&&o.site.kind===role.kind&&v[16]===0&&v[17]===1&&v[10]===2&&
    v[6]===0&&v[24]===0&&v[25]===0&&v[4]>.1&&v[3]>0&&v[5]>0&&Math.abs(o.a[5]-role.top)<C.PAD&&
    C.envelope(v).every((coord,i)=>coord===o.a[i]);
}
// A paved apron may straddle a coastline. Each observation is limited
// to the common interior of both real surfaces, never the map envelope.
function pavedWindow(index,r,s,o,extra=[]){
  const margin=.31;
  if(!validPaving(o)||o.a[5]<=s.a[5])return null;
  const floorY=o.a[5],bounds=C.expand(intersect(intersect(r.bounds,o.a),s.a),-margin);
  if(!C.bounds(bounds)||!C.flatContains(o.v,bounds)||!C.flatContains(s.v,bounds))return null;
  // Reserve every higher mesh, even non-colliding detail far above 15m.
  // Expand the query too: a nearby prop need not overlap the centre tile.
  const query=rect=>{
    const b=C.expand(rect,margin+C.PAD);
    // Spatial buckets already add their own PAD. Retain only objects
    // touching this same padded envelope, not the extra broad-phase rim.
    const objects=index.query(b).filter(t=>t!==o&&t.a[5]+C.PAD>=floorY&&C.overlap(t.a,b));
    const reserved=V.reservations({bounds:b},floorY,index).concat(extra.filter(t=>C.overlap(b,t.rect)));
    return {objects,reserved};
  };
  const {objects,reserved}=query(bounds);
  const blocks=objects.map(t=>C.expand(t.a,margin+C.PAD)).concat(reserved.map(a=>C.expand(a.rect,margin+C.PAD)));
  const hit=C.witness(bounds,blocks);
  if(!hit)return null;
  // The broad witness can be an entire kilometre-long wall-free strip.
  // Keep a square example; do not infer an actionable construction lot.
  const half=Math.min(hit[2]-hit[0],hit[3]-hit[1])/2;
  const x=(hit[0]+hit[2])/2,z=(hit[1]+hit[3])/2,rect=[x-half,z-half,x+half,z+half];
  if(!C.inside(r.bounds,rect)||!C.flatContains(o.v,rect)||!C.flatContains(s.v,rect)||
     rect[2]-rect[0]<=C.SIDE||rect[3]-rect[1]<=C.SIDE)return null;
  const again=query(rect);
  if(again.objects.length||again.reserved.length)return null;
  return {domain:r,state:'scanned',claim:'existence-only',
    surfaceIndex:o.index,floorY,margin,material:o.v[10],emptyRects:[rect],
    replay:{proof:'clear-prism',domain:{id:r.id,bounds:rect,layer:'paving',surface:o.id},
      floorY,candidateMeshes:again.objects.map(t=>t.id),reservations:again.reserved}};
}
function overlay(index,s,waterProof){
  const r=waterProof.domain;
  if(r.layer!=='water'||waterProof.state!=='unknown'||waterProof.proof!=='possible-solid-over-water')return waterProof;
  for(const o of index.query(r.bounds)){
    const q=pavedWindow(index,r,s,o);
    if(q)return {...q,proof:'paving-over-water',waterIndex:s.index,waterY:s.a[5],waterConflict:waterProof.obstruction};
  }
  return waterProof;
}
module.exports={waterCells,certifyWater,validPaving,pavedWindow,overlay};
