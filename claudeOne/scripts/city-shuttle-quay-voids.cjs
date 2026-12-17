/* Offline, positive-only. An unobstructed walking prism beneath a canopy
 * is not the same thing as a prop-free opening, or a free building permit. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const Scene=require('../js/city-shuttle-scene');
const C=require('./city-shuttle-clearance.cjs'),V=require('./city-shuttle-vacancy.cjs');
const Guard=require('./city-shuttle-quay-clearance.cjs');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const QUAY='metro/block-port-crane-yard/quay',LAND='metro/city-ground/north-east-land';
// Inward-rounded footprints of the two historical land-side examples.
// No command here modifies the manifest or counts their parts as lots.
const PARENT=[2695.01455,-1333.71272,2809.68999,-1219.03728];
const PORTRAIT=[2718.453,-1703.051,2809.689,-1611.815];
const NORTH=[2716.221,-1444.872,2809.689,-1351.403];
const AREA=[2694,-1446,2811,-1218],MARGIN=.31;
function support(index){
  const deck=index.lookup.get(QUAY),land=index.lookup.get(LAND);
  for(const [item,material,top] of [[deck,2,.36],[land,7,-.1]]){
    assert.ok(item&&item.v[10]===material&&item.v[17]===1&&item.v[16]===0&&
      Math.abs(item.a[5]-top)<C.PAD&&C.envelope(item.v).every((v,i)=>item.a[i]===v),'missing physical support');
    for(const domain of [PARENT,NORTH])
      assert.ok(C.flatContains(item.v,C.expand(domain,.3)),'observation exceeds actual plate');
  }
  return {floorY:deck.a[5],material:deck.v[10],buriedY:land.a[5],physicalPlate:deck.id,landPlate:land.id};
}
function probe(engine,rect,level){
  const [x0,z0,x1,z1]=rect,nx=Math.ceil((x1-x0)*2),nz=Math.ceil((z1-z0)*2);
  let points=0;
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const x=x0+i*(x1-x0)/nx,z=z0+j*(z1-z0)/nz;
    const y=engine.floor_height(x,z,level.floorY+.7,1.1);
    if(!Number.isFinite(y)||Math.abs(y-level.floorY)>C.PAD||engine.floor_material(x,z,level.floorY+.7,1.1)!==level.material)
      throw Error('lost walkable surface at '+[x,z,y]);
    for(const h of [.31,.74,1.15,1.55])
      if(engine.static_space_clear(x,y+h,z,.28)!==1)throw Error('occupied prism at '+[x,y+h,z]);
    points++;
  }
  return points;
}
function candidates(index,bounds,floorY){
  const halo=C.expand(bounds,MARGIN+C.PAD);
  const items=index.query(halo).filter(o=>o.id!==QUAY&&o.a[5]+C.PAD>=floorY);
  const reserved=V.reservations({bounds:halo},floorY,index);
  return {items,reserved};
}
function sweep(index,engine,level,bounds){
  assert.ok(C.inside(AREA,C.expand(bounds,MARGIN+C.PAD))&&C.bounds(bounds));
  return sweepIndexed(index,engine,level,bounds);
}
// The third historic window lies beyond AREA. Build its own spatial bins
// rather than querying an index whose empty cells mean "not inspected".
function portrait(scene,engine){
  const bounds=C.expand(PORTRAIT,MARGIN+C.PAD);
  const index=V.indexScene(scene,[LAND,QUAY].map(surface=>({surface,bounds})));
  for(const id of [LAND,QUAY])assert.ok(C.flatContains(index.lookup.get(id).v,C.expand(PORTRAIT,.30)));
  return sweepIndexed(index,engine,support(index),PORTRAIT);
}
function sweepIndexed(index,engine,level,bounds){
  const {items,reserved}=candidates(index,bounds,level.floorY);
  const blocks=reserved.map(o=>o.rect).concat(items.map(o=>o.a)).map(a=>C.expand(a,MARGIN+C.PAD));
  const examples=[];
  // Every iteration sweeps ALL critical x/z boundaries continuously.
  // Greedy non-overlap makes a reproducible lower bound, not a census.
  for(;;){
    const hit=C.witness(bounds,blocks);
    if(!hit)break;
    const x=(hit[0]+hit[2])/2,z=(hit[1]+hit[3])/2;
    const side=Math.min(hit[2]-hit[0],hit[3]-hit[1]),r=side/2;
    const rect=[x-r,z-r,x+r,z+r];
    assert.ok(C.inside(bounds,rect)&&side>C.SIDE&&!blocks.some(t=>C.overlap(t,rect)));
    const halo=C.expand(rect,.30);
    const actual=index.query(halo).filter(o=>o.id!==QUAY&&o.a[5]+C.PAD>=level.floorY);
    assert.equal(actual.length,0,'stale or incomplete static opening');
    assert.equal(V.reservations({bounds:halo},level.floorY,index).length,0);
    assert.ok(C.flatContains(index.lookup.get(QUAY).v,halo)&&C.flatContains(index.lookup.get(LAND).v,halo));
    const points=probe(engine,rect,level);
    // Deliberately annotate, never subtract, apron and logistics space.
    const overlaps=Object.entries(Guard.BANDS).filter(([,b])=>C.overlap(b,rect)).map(([id])=>id);
    examples.push({rect,side,points,overlaps});
    blocks.push(C.expand(rect,.02));
  }
  return {bounds,levels:level,claim:examples.length?'existence-only':'unknown',examples,
    checkedMeshes:items.length,registeredReservations:reserved.map(o=>o.id)};
}
function inspect(scene=Scene.build({render:true})){
  const idx=V.indexScene(scene,[LAND,QUAY].map(surface=>({surface,bounds:AREA})));
  const level=support(idx),engine=loadPhysics(scene);
  const parent=sweep(idx,engine,level,PARENT),core=sweep(idx,engine,level,Guard.CORE),north=sweep(idx,engine,level,NORTH);
  return {worldKey:crypto.createHash('sha256').update(scene.packed).digest('hex'),objects:scene.objects.length,
    parent,core,north,count:null,limits:[
      'The core overlaps the historical parent; reports are not additive.',
      'The buried land plate supplies no independent ground-level example.',
      'A crossing movement or a new operation needs separate review; the reserve itself is not evidence of occupation.',
      'No measured gap is not evidence of absence; tilted or mixed-boundary windows can remain.'
    ]};
}
module.exports={PARENT,NORTH,PORTRAIT,portrait,support,probe,candidates,sweep,inspect};
if(require.main===module)console.log(JSON.stringify(inspect(),null,2));
