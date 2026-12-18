/* MOD-11A: offline extension of the first eight survey windows.
 * A positive witness disproves "zero" locally. It never enumerates a lot,
 * certifies an entire layer, or licenses placing geometry on a player path. */
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const Scene=require('../js/city-shuttle-scene'),City=require('../js/city-shuttle-city');
const Audit=require('../js/city-shuttle-city-audit');
const V=require('./city-shuttle-vacancy.cjs'),C=require('./city-shuttle-clearance.cjs');
const Roads=require('./city-shuttle-road-coverage.cjs');
const Under=require('./city-shuttle-under-coverage.cjs');
const Water=require('./city-shuttle-water-coverage.cjs');
const Terrain=require('./city-shuttle-terrain-coverage.cjs');
const Width=require('./city-shuttle-corridor-width.cjs');
const Flow=require('./city-shuttle-traffic-coverage.cjs');
const Station=require('./city-shuttle-station-coverage.cjs');
const Court=require('./city-shuttle-court-coverage.cjs');
const Express=require('./city-shuttle-express-coverage.cjs');
const Link=require('./city-shuttle-link-coverage.cjs');
const Bay=require('./city-shuttle-bay-coverage.cjs');
const Bank=require('./city-shuttle-bank-coverage.cjs');
const Dock=require('./city-shuttle-dock-coverage.cjs');
const R=C.SIDE/2,SPAN=128;
const QUAY='metro/city-ground/port-crane-quay',APRON='metro/block-port-crane-yard/quay';
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const plates=new Map(City.MAP.surfaces.map(s=>['metro/city-ground/'+s.id,s]));
const side=b=>Math.min(b[2]-b[0],b[3]-b[1]);
const intersect=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
function strip(a,b){
  const [l,t,r,u]=intersect(a,b);
  if(l>=r||t>=u)return [a];
  return [[a[0],a[1],a[2],t],[a[0],u,a[2],a[3]],[a[0],t,l,u],[r,t,a[2],u]].filter(C.bounds);
}
// Split the CENTER domain, not the physical ground. Every tile sees a full
// half-window outside all four sides, including the final short tile.
function *tiles(centres,span=SPAN){
  if(!C.bounds(centres)||!Number.isFinite(span)||span<=0)throw Error('Invalid centre domain or tile size');
  for(let z=centres[1];z<centres[3];z+=span)for(let x=centres[0];x<centres[2];x+=span)
    yield [x,z,Math.min(x+span,centres[2]),Math.min(z+span,centres[3])];
}
function tileSweep(centres,obstacles,span=SPAN){
  const hits=[],hash=crypto.createHash('sha256');
  let queries=0,blocked=0;
  for(const b of centres.filter(C.bounds))for(const tile of tiles(b,span)){
    const window=C.expand(tile,R),outer=obstacles(window);
    // A full cover by envelopes means only "no positive from this method".
    // It cannot establish occupancy at human height, nor rule out rotation.
    const rect=outer.some(o=>C.inside(o,tile))?null:C.witness(window,outer);
    hash.update(JSON.stringify([tile,outer.length,rect]));
    queries++;
    if(rect)hits.push({tile,rect});else blocked++;
  }
  return {queries,blocked,hits,digest:hash.digest('hex')};
}
function plateMatches(s,m){
  if(!s||!m||s.site?.id!=='metro/city-ground')return false;
  const v=s.v;
  return v[16]===0&&v[6]===0&&v[24]===0&&v[25]===0&&v[4]>0&&
    v[0]===Math.fround(m.x)&&v[2]===Math.fround(m.z)&&v[3]===Math.fround(m.width/2)&&
    v[5]===Math.fround(m.depth/2)&&v[10]===(m.water?3:7)&&v[17]===(m.water?0:1);
}
// This map-only plate is authored as a port site rather than as a
// city-ground mesh. Resolve that one alias explicitly. The previously
// checked eastern half lies over water and must not serve twice.
function craneQuay(index,r,used){
  const missing=proof=>({domain:r,state:'unknown',proof});
  const m=plates.get(QUAY),s=index.lookup.get('metro/city-ground/north-east-land');
  const o=index.lookup.get(APRON);
  if(!s||s.id!=='metro/city-ground/north-east-land'||!plateMatches(s,plates.get(s.id))||
     s.v[17]!==1||s.v[10]!==7||Math.abs(s.a[5]+.1)>.001||!C.envelope(s.v).every((v,i)=>v===s.a[i])||
     !o||!Water.validPaving(o)||o.id!==APRON||!m||m.water||
     r.layer!=='ground'||r.note.ref!==QUAY||r.id!=='index/'+QUAY+'/0'||
     ![m.x,m.z,m.width/2,m.depth/2].every((n,j)=>o.v[[0,2,3,5][j]]===Math.fround(n))||
     !r.bounds.every((x,i)=>x===o.a[i]))return missing('unverified-quay-bounds');
  const game=require('../js/city-shuttle-toxic-fishing');
  const access=City.MAP.fishingWalk;
  if(access!==game.ACCESS)return missing('unverified-quay-walk');
  const zone=access.points.map(([x,,z])=>({x,z})).concat(game.TABLE,game.SPAWN,game.PEGS,game.PEGS.map(p=>p.cast));
  const xs=zone.map(p=>p.x),zs=zone.map(p=>p.z);
  const fishing=C.expand([Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],game.RAMP_WIDTH);
  const extra=[{id:access.id,rect:fishing},...used.map(rect=>({id:'earlier-witness',rect}))];
  const hit=Water.pavedWindow(index,r,s,o,extra);
  if(!hit)return missing('unverified-landside-paving');
  return {...hit,proof:'mapped-landside-paving',landIndex:s.index,landY:s.a[5],fishing};
}
function scanPlate(index,r,used=[]){
  if(r.note.ref===QUAY)return craneQuay(index,r,used);
  const ref=r.note.ref,m=plates.get(ref),s=index.lookup.get(ref);
  const base={domain:r,surfaceIndex:s?.index};
  const unknown=proof=>({...base,state:'unknown',proof});
  if(!plateMatches(s,m))return unknown('missing-or-changed-plate');
  const halo=r.note.includeHalo||C.expand(r.bounds,R);
  if(m.water)return Water.overlay(index,s,Water.certifyWater(r,s,index));
  if(r.layer!=='ground'&&r.layer!=='seam')return unknown('wrong-layer');
  const y=s.a[5],safe=C.expand(s.a,-(R+2*C.PAD));
  const all=intersect(r.bounds,safe),inner=intersect(C.expand(r.bounds,-R),safe);
  if(!C.bounds(all))return unknown('inadequate-support');
  // Search each residual piece WITH its cross-boundary centre band. A
  // witness outside the manifest rectangle is diagnostic, not credited.
  // A seam additionally has to straddle the original named window.
  const avoid=V.reservations({bounds:halo},y,index);
  function blockers(window){
    const outer=[];
    for(const o of index.query(window)){
      if(o===s||o.a[5]+C.PAD<y)continue;
      if(o.a[4]-C.PAD>y+15&&o.site?.kind!=='road')continue;
      outer.push(C.expand(o.a,C.PAD));
    }
    for(const a of avoid)if(C.overlap(a.rect,window))outer.push(a.rect);
    return outer;
  }
  const inside=tileSweep([inner],blockers),band=tileSweep(strip(all,inner),blockers);
  const crosses=rect=>r.layer!=='seam'||(C.bounds(intersect(rect,r.note.inner))&&!C.inside(r.note.inner,rect));
  const hits=inside.hits.filter(h=>crosses(h.rect)).sort((a,b)=>side(b.rect)-side(a.rect));
  const summary=t=>({queries:t.queries,blocked:t.blocked,withOpenings:t.hits.length,digest:t.digest});
  base.floorY=y;base.volume=[y,y+15];base.halo=halo;base.reservations=avoid.length;
  base.sweep={centres:all,span:SPAN,inBounds:summary(inside),crossBoundary:summary(band)};
  if(band.hits.length)base.sweep.boundaryExample=band.hits[0];
  if(!hits.length)return unknown('no-certified-interior-witness');
  // Independent, untiled replay of the full rectangle, including passage,
  // spawn and lane reservations as well as all non-colliding artwork.
  for(const {tile,rect} of hits){
    if(!C.inside(r.bounds,rect)||side(rect)<=C.SIDE||blockers(rect).length)continue;
    const replay=V.inspect(index,{id:r.id,layer:'ground',surface:ref,bounds:rect});
    if(replay.proof!=='clear-prism'||replay.emptyRects.length!==1||replay.volume[0]!==y)continue;
    return {...base,state:'scanned',proof:'continuous-plate-witness',claim:'existence-only',
      emptyRects:[rect],tile,replay};
  }
  return unknown('witness-recheck-failed');
}
function recordProof(packet,proof){
  const {domain:r}=proof,ref='proof/'+digest({worldKey:packet.worldKey,proof});
  const row={id:r.id,layer:r.layer,bounds:r.bounds,scanRef:ref};
  const records=packet.evidence.voids.records;
  packet.proofs[ref]=proof;
  const key=b=>b.map(x=>Math.round(x*100)).join(',');
  const used=new Set(records.flatMap(a=>a.emptyRects.map(key)));
  if(proof.state==='unknown'||proof.emptyRects.some(b=>used.has(key(b)))){
    packet.scope.unresolved.push({...row,issue:proof.state==='unknown'?proof.proof:'duplicate-window'});return;
  }
  records.push({...row,state:proof.state,emptyRects:proof.emptyRects,...(proof.reason?{reason:proof.reason}:{})});
}
function expandSurvey(scene=Scene.build({render:true})){
  const packet=V.survey(scene),{scope,manifests}=packet;
  const regions=manifests.voids.regions.filter(r=>r.note);
  const plateRegions=regions.filter(r=>['surface','cross-boundary-centres'].includes(r.note.kind));
  const lower=regions.filter(r=>r.layer==='underpass').map(r=>[r,Under.deckWindows(r)]);
  const views=plateRegions.map(r=>({bounds:r.note.includeHalo||C.expand(r.bounds,R),surface:r.note.ref===QUAY?APRON:r.note.ref}));
  const shores=regions.filter(r=>r.layer==='coast'&&r.note.ref===Terrain.MAP);
  for(const r of shores)views.push({bounds:C.expand(r.bounds,R+Terrain.MARGIN)});
  const index=V.indexScene(scene,views.concat(lower.flatMap(([,windows])=>windows)));
  for(const r of plateRegions)recordProof(packet,scanPlate(index,r,packet.evidence.voids.records.flatMap(o=>o.emptyRects)));
  let engine;
  const getEngine=()=>engine??=require('./city-shuttle-civic-seams.cjs').loadPhysics(scene);
  const catalogue=Width.catalogue(scene,r=>r.lanes>0);
  const physical=Roads.roadIndex(scene,catalogue),confirm=Roads.confirmGrades(scene,getEngine);
  const dock=Dock.verifier(scene,getEngine),bay=Bay.verifier(scene,getEngine),bank=Bank.verifier(scene,getEngine);
  const traffic=Flow.verifier(scene,getEngine),station=Station.verifier(scene,getEngine),court=Court.verifier(scene,getEngine);
  for(const r of regions.filter(r=>r.layer==='network')){
    const axis=Roads.inspectAxis(physical,r,confirm,getEngine);
    const through=traffic(catalogue,Width.proveWidth(catalogue,axis));
    const local=court(catalogue,station(catalogue,through));
    const elevated=Link.proof(catalogue,Express.proof(catalogue,local,getEngine),getEngine);
    const port=bay(catalogue,dock(catalogue,elevated));
    recordProof(packet,bank(catalogue,port));
  }
  for(const [r,windows] of lower)
    recordProof(packet,Under.lowerProof(index,r,windows,packet.evidence.voids.records.flatMap(o=>o.emptyRects)));
  for(const r of shores)
    recordProof(packet,Terrain.scan(index,r,packet.evidence.voids.records.flatMap(o=>o.emptyRects),tileSweep));
  packet.version=20;
  packet.audit=Audit.report(packet).voids;
  scope.method='halo-centre-sweep-v20';
  scope.observedWitnesses=packet.audit.observedEmpty.length;
  scope.pending=packet.audit.missing.slice();
  scope.limits.push('Network proofs concern the road surface only. Ground, coast and lower layers are not excluded by the road envelope.',
    'A thin union is the carriageway of one route only. Crossings between routes and all footways must be reviewed separately.',
    'A traffic witness uses a sampled active route position or a measured driver tick, never the interpolated space between positions.',
    'The express proof includes the full test bay and both live streams. It makes no claim on the northern connector or lower layers.',
    'A raised court witness requires the real traffic table and same-lane asphalt directly below it. Sloping table entries are not used as guards.',
    'The north link uses two separate 60Hz drives from and back to ring pavement with the initial traffic snapshot; no assumption about congestion or underpass clearance.',
    'Each port road uses one 60Hz round trip with an initial traffic snapshot. The original blind ends, east raised platform and both sloping arms retain separate physical checks. This is not a scheduled southern bus service or a shoulder exemption.',
    'West Bay uses two 60Hz turns with initial traffic, plus both scheduled coaches only to the 16m marks on adjacent approaches. Its horizontal asphalt union is not net usable area, an exemption on either host, drainage, sidewalks or an entire bus circuit.',
    'Financial North uses one continuous 60Hz drive from Science West through the western blind cap and back. It keeps initial traffic and avoids one occupied line within its lane. The platform needs its own underlying asphalt. No slope, adjoining host or sidewalk is exempted.',
    'Station proofs include all asphalt aprons; diagnostic drivers are not additional cars and do not certify adjacent pavements.',
    'The mapped crane apron is checked over the land plate only, outside the full fishing approach. A static opening is not a construction permit.',
    'Over-water positives concern only proven static concrete paving above the waterline. Dock operations still need separate review.',
    'A horizontal triangle-sheet witness is local. It neither covers all coastal land nor certifies neighboring grades.',
    'Underpass templates only propose windows for a continuous positive proof; ramps and water crossings may have no candidates.',
    'Pending includes attempted but inconclusive sweeps. Opening tiles can overlap; never sum them as lots.',
    'Positive records certify one rectangle, not the rest of its parent plate. High road projections are reserved for separate lower-layer checks.');
  if(packet.audit.errors.some(e=>e!=='missing-or-incomplete-evidence'&&e!=='unverified-count:'+scope.pending.length))throw Error('Invalid coverage packet: '+packet.audit.errors.join(','));
  return packet;
}
module.exports={tiles,tileSweep,plateMatches,scanPlate,recordProof,expandSurvey};
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.length&&(args.length!==2||args[0]!=='--out'))throw Error('Usage: node scripts/city-shuttle-coverage.cjs [--out evidence.json]');
  const p=expandSurvey(),a=p.audit;
  if(args.length)fs.writeFileSync(args[1],JSON.stringify(p,null,2)+'\n');
  console.log(JSON.stringify({worldKey:p.worldKey,objects:p.objects,status:a.status,
    observed:a.observed,expected:a.expected,pending:p.scope.pending.length,count:a.count,
    attemptedUnresolved:p.scope.unresolved.map(o=>[o.id,o.issue]),
    examplesNotLotCount:a.observedEmpty},null,2));
}
