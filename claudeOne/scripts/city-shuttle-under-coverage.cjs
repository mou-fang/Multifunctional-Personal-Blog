/* Strictly positive-only underpass witnesses. Candidate generation selects
 * windows; all acceptance decisions use continuous geometry, not a grid. */
'use strict';
const C=require('./city-shuttle-clearance.cjs'),V=require('./city-shuttle-vacancy.cjs');
const City=require('../js/city-shuttle-city');
const roads=new Map(City.ROADS.map(r=>[r.id,r]));
const land=City.MAP.surfaces.filter(s=>!s.water).map(s=>({
  id:'metro/city-ground/'+s.id,bounds:[s.x-s.width/2,s.z-s.depth/2,s.x+s.width/2,s.z+s.depth/2]
}));
function deckWindows(r){
  const result=[],road=roads.get(r.note.ref);
  if(!road||!road.lanes||r.layer!=='underpass'||r.id!=='under/'+road.id)return result;
  for(let i=0;i<road.points.length-1;i++){
    const a=road.points[i],b=road.points[i+1];
    if(a[1]!==b[1]||a[1]<=4)continue;
    const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
    if(length<=C.SIDE)continue;
    // Fit inside the narrower girder, not the visual parapets. The L1
    // support function gives the projected half-width in both deck axes.
    const norm=(Math.abs(dx)+Math.abs(dz))/length;
    const half=(Math.min(length,road.width-1.2)-.08)/(2*norm);
    if(!(half>C.SIDE/2))continue;
    const margin=half*norm+.02,span=length-2*margin;
    const n=Math.max(1,Math.ceil(span/half));
    for(let k=0;k<=n;k++){
      const t=(margin+span*k/n)/length,x=a[0]+t*dx,z=a[2]+t*dz;
      const box=[x-half,z-half,x+half,z+half];
      if(!C.inside(r.bounds,box))continue;
      for(const floor of land){
        if(!C.inside(floor.bounds,C.expand(box,C.PAD)))continue;
        const prefix='metro/road-'+road.id+'/';
        result.push({id:'deck/'+road.id+'/'+i+'/'+k,layer:'underpass',bounds:box,
          surface:floor.id,overhead:prefix+'surface-'+i,paired:prefix+'box-girder-'+i});
      }
    }
  }
  return result.sort((a,b)=>(b.bounds[2]-b.bounds[0])-(a.bounds[2]-a.bounds[0]));
}
function lowerProof(index,r,windows,accepted){
  const summary={domain:r,candidates:windows.length,attempted:0};
  for(const w of windows){
    summary.attempted++;
    const deck=index.lookup.get(w.overhead),beam=index.lookup.get(w.paired);
    if(!beam||!deck||beam.site!==deck.site||deck.site?.roadId!==r.note.ref||
       beam.v[16]!==0||beam.v[17]!==1||!C.flatContains(beam.v,w.bounds))continue;
    const proof=V.inspect(index,w);
    if(proof.proof!=='clear-prism'||proof.overhead?.girderIndex!==beam.index||
      proof.overhead.soffit!==beam.a[4]||proof.overhead.route.roadId!==r.note.ref)continue;
    const rect=proof.emptyRects[0];
    if(!C.inside(r.bounds,rect)||accepted.some(b=>C.overlap(b,rect)))continue;
    const replay=V.inspect(index,{...w,bounds:rect});
    if(replay.proof!=='clear-prism'||replay.candidateMeshes.length||replay.reservations.length||
       replay.volume[1]-replay.volume[0]<4)continue;
    return {...summary,state:'scanned',claim:'existence-only',proof:'continuous-lower-witness',
      floorY:replay.floorY,volume:replay.volume,overhead:replay.overhead,emptyRects:[rect],replay};
  }
  // A ramp, a mixed waterline or a short chord may need a joined multi-
  // segment or rotated search. Failure to fit a template is never a pass.
  return {...summary,state:'unknown',proof:'unresolved-under-deck'};
}
module.exports={deckWindows,lowerProof};
