/* MOD-11A street-object census. Offline, independent from the runtime HUD.
 * Count a registered object once, never one sign per glyph or one vehicle
 * per wheel. Unregistered portions of the world stay explicitly unknown. */
'use strict';
const fs=require('node:fs'),{isDeepStrictEqual}=require('node:util');
const Scene=require('../js/city-shuttle-scene'),G=require('../js/city-shuttle-geometry');
const Audit=require('../js/city-shuttle-city-audit'),C=require('./city-shuttle-clearance.cjs');
const Upload=require('./city-shuttle-street-upload.cjs');
const Cadence=require('./city-shuttle-curb-cadence.cjs');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const requireThat=(condition,error)=>{if(!condition)throw Error(error);};
const near=(x,y,d=.002)=>Math.abs(x-y)<d;
const packed=(scene,i)=>scene.packed.subarray(i*26,i*26+26);
const band=(y,r)=>y>=r.groundY&&y<=r.groundY+4;
const mid=v=>v[16]===3?(v[1]+v[4]+v[7])/3:v[1];
function inventory(){
  const sites=new Map(),objects=new Map(),records=new Map(),used=new Set();
  // These dispatches seed the manifest independently of the render packet.
  // It remains a partial inventory even when every selected object passes.
  function author(prefix,draw){
    const b=new G.Builder(prefix);
    draw(b);
    for(const site of b.sites){
      if(!site.streetObjects)continue;
      requireThat(!sites.has(site.id),'duplicate-site:'+site.id);
      sites.set(site.id,site.kind);
      for(const o of b.objects.slice(site.start,site.start+site.count))objects.set(o.id,o);
      for(const item of site.streetObjects){
        requireThat(item.id.startsWith(site.id+'/')&&!records.has(item.id),'duplicate-or-misplaced-object:'+item.id);
        requireThat(item.instanceRefs?.length>0,'empty-object:'+item.id);
        records.set(item.id,{owner:site.id,item});
        for(const ref of item.instanceRefs){
          requireThat(!used.has(ref)&&objects.get(ref)?.owner===site.id,'shared-or-misplaced-component:'+ref);
          used.add(ref);
        }
      }
    }
  }
  author('metro',b=>require('../js/city-shuttle-frontages').author(b,require('../js/city-shuttle-alley')));
  author('metro',b=>require('../js/city-shuttle-fabric').authorElmSigns(b));
  author('metro',b=>require('../js/city-shuttle-streets').author(b));
  author('bridge',b=>require('../js/city-shuttle-bridge-radio').author(b));
  author('east-port',b=>{
    require('../js/city-shuttle-east-port-row').author(b);
    require('../js/city-shuttle-east-court').author(b);
  });
  author('neon',b=>require('../js/city-shuttle-night-lot').author(b));
  author('daily-street',b=>require('../js/city-shuttle-daily-street').author(b));
  author('port-repair',b=>require('../js/city-shuttle-port-repair-lot').author(b));
  author('quay-game',b=>require('../js/city-shuttle-quay-game-lot').author(b));
  author('port-repair-north',b=>require('../js/city-shuttle-sail-light-lot').author(b));
  author('port-shift-table',b=>require('../js/city-shuttle-drift-table-lot').author(b));
  author('port-shift-photo',b=>require('../js/city-shuttle-shift-photo-lot').author(b));
  author('river-duty',b=>require('../js/city-shuttle-river-duty').author(b));
  author('port-park-wait',b=>require('../js/city-shuttle-shift-parking-lot').author(b));
  return {sites,objects,records,used};
}
function bind(scene,plans){
  const indices=new Map(),records=new Map(),unindexedSites=[];
  for(const site of scene.sites){
    if(!site.streetObjects)continue;
    if(!plans.sites.has(site.id)){unindexedSites.push(site.id);continue;}
    requireThat(plans.sites.get(site.id)===site.kind,'changed-site:'+site.id);
    for(const item of site.streetObjects){
      const expected=plans.records.get(item.id);
      requireThat(expected?.owner===site.id&&!records.has(item.id)&&isDeepStrictEqual(expected.item,item),'changed-registration:'+item.id);
      records.set(item.id,item);
    }
    for(let i=site.start;i<site.start+site.count;i++){
      const raw=scene.objects[i];
      if(!plans.used.has(raw.id))continue;
      const expected=plans.objects.get(raw.id),v=packed(scene,i);
      requireThat(!indices.has(raw.id)&&raw.owner===site.id&&expected.owner===site.id&&v.length===26&&
        v.every((x,k)=>x===Math.fround(expected.values[k])),'changed-mesh:'+raw.id);
      indices.set(raw.id,i);
    }
  }
  for(const id of plans.records.keys())requireThat(records.has(id),'missing-registration:'+id);
  for(const id of plans.used)requireThat(indices.has(id),'missing-component:'+id);
  return {records,indices,unindexedSites};
}
function sign(scene,r,parts){
  const shell=parts.find(o=>/-(loop|body)$/.test(o.id));
  const arms=parts.filter(o=>/-(hanger--?1|arm[01])$/.test(o.id));
  requireThat(r.mount==='projecting'&&arms.length===2&&shell,'missing-sign-support:'+r.id);
  const v=shell.v,b=arms[0].v;
  // Legacy perpendicular signs have a pair of visible rods running from
  // the wall to the panel centre. Recover the wall end from their midpoints.
  const [x,z]=r.wall||[2*b[0]-v[0],2*b[2]-v[2]];
  const d=Math.hypot(v[0]-x,v[2]-z),nx=(v[0]-x)/d,nz=(v[2]-z)/d;
  requireThat(v[16]===0&&v[24]===0&&v[25]===0&&near(v[1],r.y)&&v[1]>r.groundY+4&&
    v[1]<=r.groundY+15&&Math.abs(nx*Math.cos(v[6])-nz*Math.sin(v[6]))>.999&&
    d>.6&&near(d+v[3],r.projection,.07),'unproven-projection:'+r.id);
  if(r.normal)requireThat(near(nx,r.normal[0])&&near(nz,r.normal[1]),'wrong-sign-normal:'+r.id);
  for(const {v:a} of arms){
    const axis=a[16]===2?[Math.sin(a[6])*Math.sin(a[24]),Math.cos(a[6])*Math.sin(a[24])]:
      [Math.cos(a[6]),-Math.sin(a[6])];
    const half=a[16]===2?a[4]:a[3];
    requireThat(a[17]===1&&Math.abs(nx*axis[0]+nz*axis[1])>.999&&near(half*2,d,.02)&&
      near(a[0],v[0]-half*nx)&&near(a[2],v[2]-half*nz)&&Math.abs(a[1]-v[1])<v[4],
      'loose-bracket:'+r.id);
  }
  requireThat((arms[0].v[1]-v[1])*(arms[1].v[1]-v[1])<0,'unbalanced-brackets:'+r.id);
  const glyphs=parts.filter(o=>o.v[10]===56);
  if(glyphs.length){
    requireThat(glyphs.length>=2&&glyphs.every(({v:g},i)=>g[23]===i+1&&g[22]===glyphs.length&&
      g[18]===glyphs[0].v[18]&&near(g[0],v[0])&&near(g[2],v[2])),'broken-letter-stack:'+r.id);
  }else requireThat(parts.some(o=>o.id.includes('-border-')&&o.v[12]>1),'missing-sign-face:'+r.id);
  let wallIndex=-1;
  for(let i=0;i<scene.objects.length;i++){
    const a=packed(scene,i);
    if(a[16]!==0||a[17]!==1||a[24]!==0||a[25]!==0||Math.min(a[3],a[5])<.4||
       arms.some(o=>Math.abs(o.v[1]-a[1])>a[4]+.001))continue;
    const c=Math.cos(a[6]),s=Math.sin(a[6]),dx=x-a[0],dz=z-a[2];
    const rx=c*dx-s*dz,rz=s*dx+c*dz,ux=c*nx-s*nz,uz=s*nx+c*nz;
    if((Math.abs(ux)>.999&&near(rx*Math.sign(ux),a[3],.03)&&Math.abs(rz)<=a[5])||
       (Math.abs(uz)>.999&&near(rz*Math.sign(uz),a[5],.03)&&Math.abs(rx)<=a[3])){
      wallIndex=i;break;
    }
  }
  requireThat(wallIndex>=0,'no-facing-wall:'+r.id);
  const evidence={wall:scene.objects[wallIndex].id,wallIndex,normal:[nx,nz],extension:d+v[3],glyphs:glyphs.length};
  if(r.id.startsWith('metro/elm-blades/')){
    // These mounts belong to actual recessed upper walls. A nearby shop
    // facade at a similar height is not a substitute for the named host.
    const key=r.id.match(/^metro\/elm-blades\/(parcel-\d+-\d+-\d+)-blade-(-?1)$/);
    requireThat(key&&+key[2]===r.normal?.[0]&&
      evidence.wall==='metro/oldtown-east-courts/'+key[1]+'-wall','wrong-elm-wall:'+r.id);
    const tile=require('../js/city-shuttle-night-lot').elmBlades.find(t=>t.detail===glyphs[0]?.v[18]);
    requireThat(tile&&tile.title.length===glyphs.length&&parts.length===3+glyphs.length&&
      glyphs.every(({id,v:g},i)=>id===r.id+'-char'+i&&g[17]===0&&g[5]>v[5]&&
        Math.abs(g[1]-v[1])+g[4]<v[4]&&(i===0||g[1]+g[4]<glyphs[i-1].v[1]-glyphs[i-1].v[4])),
      'unlit-or-overlapping-elm-glyphs:'+r.id);
    requireThat(v[1]-v[4]>r.groundY+4&&v[1]+v[4]<r.groundY+15,'off-band-elm-blade:'+r.id);
    evidence.tile=tile.detail;evidence.label=tile.title;
  }
  if(r.fixture==='market-blade'){
    // Both sides must actually display the same projected pictogram.
    // These are drawn strokes, not a 56-material character stack.
    const panels=[-1,1].map(side=>{
      const face=parts.find(o=>o.id===r.id+'-face-'+side)?.v;
      const prefix=r.id+'-market-icon-'+side+'-';
      const strokes=parts.filter(o=>o.id.startsWith(prefix));
      requireThat(face?.[16]===0&&near(side*(face[0]-v[0]),.089)&&near(face[1],v[1])&&near(face[2],v[2])&&
        strokes.length>=3&&strokes.every(({v:g})=>g[16]===2&&g[12]>0&&near(side*(g[0]-v[0]),.106)&&
          Math.abs(g[1]-v[1])<face[4]&&Math.abs(g[2]-v[2])<face[5]),'missing-market-icon:'+r.id);
      return strokes.map(o=>[o.id.slice(prefix.length),...o.v.subarray(1,7),o.v[24],o.v[25]]);
    });
    requireThat(isDeepStrictEqual(panels[0],panels[1]),'changed-market-icon:'+r.id);
    evidence.iconStrokesPerFace=panels[0].length;
  }
  return evidence;
}
function parked(scene,r,parts){
  const tyres=parts.filter(o=>o.id.endsWith('rubber')),body=parts.find(o=>o.id.endsWith('chassis'));
  requireThat(r.stationary===true&&r.placement==='curb'&&body?.v[17]===1&&
    near(body.v[0],r.x)&&near(body.v[2],r.z)&&near(2*body.v[3],r.width)&&near(2*body.v[5],r.length)&&
    tyres.length===4&&!parts.some(o=>o.id.replace(/driver-wiper$/,'').includes('driver')),
    'not-a-parked-car:'+r.id);
  const find=id=>scene.objects.findIndex(o=>o.id==='metro/dock-yard-microlot/'+id);
  const floorIndex=find('service-bay-asphalt'),curbIndex=find('island-curb');
  const floor=packed(scene,floorIndex),curb=packed(scene,curbIndex);
  requireThat(floorIndex>=0&&curbIndex>=0&&floor[17]===1&&curb[17]===1&&
    floor[16]===0&&curb[16]===0&&floor[6]===0&&curb[6]===0&&
    near(floor[1]+floor[4],r.groundY)&&near(curb[4]*2,.17,.01),'missing-parking-strip:'+r.id);
  const offsets=[];
  for(const {v} of tyres){
    const bounds=C.envelope(v);
    requireThat(v[17]===1&&C.flatContains(floor,bounds)&&near(bounds[4],r.groundY,.01)&&
      Math.abs(v[2]-curb[2])<curb[5],'unsupported-wheel:'+r.id);
    offsets.push(curb[0]-curb[3]-bounds[2]);
  }
  requireThat(Math.min(...offsets)>.01&&offsets.filter(x=>x<.5).length===2,'not-at-curb:'+r.id);
  return {floorIndex,curbIndex,wheelGaps:offsets};
}
// Off-street parking is not a second source of roadside cars. Its
// substrate belongs to the old market, while each curb and all four
// physical tyres have independent, addressable render records.
function lotParked(scene,r,parts){
  const side=r.side,row=side===1?'west':'east',prefix='port-park-wait/';
  const floorRef='metro/block-port-shift-market/shift-square';
  const tyres=parts.filter(o=>o.id.endsWith('rubber')),body=parts.find(o=>o.id.endsWith('chassis'));
  requireThat(r.kind==='lot-parked-car'&&r.placement==='lot'&&r.stationary===true&&
    (side===1||side===-1)&&r.slot?.startsWith(row[0])&&r.id===prefix+'parked-'+r.slot+'/parked'&&
    body?.v[17]===1&&body.v[16]===0&&near(body.v[0],r.x)&&near(body.v[2],r.z)&&
    near(2*body.v[3],r.width)&&near(2*body.v[5],r.length)&&near(body.v[6],r.yaw)&&
    tyres.length===4&&!parts.some(o=>o.id.replace(/driver-wiper$/,'').includes('driver')),
    'not-a-lot-car:'+r.id);
  requireThat(r.floorRef===floorRef&&r.curbRef===prefix+'square/curb-'+row&&
    !r.instanceRefs.includes(r.floorRef)&&!r.instanceRefs.includes(r.curbRef),'wrong-lot-neighbour:'+r.id);
  const floorIndex=scene.objects.findIndex(o=>o.id===r.floorRef&&o.owner==='metro/block-port-shift-market');
  const curbIndex=scene.objects.findIndex(o=>o.id===r.curbRef&&o.owner===prefix+'square');
  const floor=packed(scene,floorIndex),curb=packed(scene,curbIndex);
  requireThat(floorIndex>=0&&curbIndex>=0&&[floor,curb].every(v=>v[16]===0&&v[17]===1&&!v[6]&&!v[24]&&!v[25])&&
    floor[10]===2&&curb[10]===41&&near(floor[1]+floor[4],r.groundY)&&
    near(curb[1]-curb[4],r.groundY)&&near(curb[4]*2,.17)&&C.flatContains(floor,C.envelope(body.v)),
    'missing-lot-support:'+r.id);
  const wheelGaps=[],corners=new Set();
  for(const {v} of tyres){
    const b=C.envelope(v);
    requireThat(v[17]===1&&C.flatContains(floor,b)&&near(b[4],r.groundY)&&
      b[1]>curb[2]-curb[5]&&b[3]<curb[2]+curb[5]&&Math.abs(v[0]-r.x)>.5&&
      Math.abs(v[2]-r.z)>1,'unsupported-lot-wheel:'+r.id);
    corners.add(Math.sign(v[0]-r.x)+','+Math.sign(v[2]-r.z));
    wheelGaps.push(side===1?b[0]-curb[0]-curb[3]:curb[0]-curb[3]-b[2]);
  }
  requireThat(corners.size===4&&Math.min(...wheelGaps)>.01&&wheelGaps.filter(d=>d<.5).length===2,
    'not-at-lot-curb:'+r.id);
  return {floorIndex,curbIndex,wheelGaps,slot:r.slot,placement:'lot'};
}
function substrate(scene,indices){
  // Casting through a stool or a parked tyre can hit that object instead
  // of the paving. Keep the original immutable; remove only registered
  // component collisions from a separate native substrate replay.
  const copy=scene.packed.slice();
  for(const i of indices)copy[i*26+17]=0;
  return loadPhysics({packed:copy});
}
function floors(engine,r,parts){
  const samples=parts.map(({v})=>{
    const at=k=>v[16]===3?(v[k]+v[k+3]+v[k+6])/3:v[k];
    const x=at(0),z=at(2),y=r.groundY+.12;
    const ground=engine.floor_height(x,z,y,1.3),material=engine.floor_material(x,z,y,1.3);
    requireThat(Number.isFinite(ground)&&[2,7,23,24].includes(material)&&Math.abs(ground-r.groundY)<.51,
      'unproven-ground:'+r.id);
    requireThat(band(r.y,r)===band(r.y,{groundY:ground}),'multi-level-object:'+r.id);
    return [material,ground];
  });
  const levels=samples.map(a=>a[1]).sort((a,b)=>a-b),median=levels[Math.floor(levels.length/2)];
  requireThat(near(median,r.groundY,.10),'ground-level-conflict:'+r.id);
  return {samples,median,nominal:r.groundY};
}
function inspect(scene,plans,bound,upload){
  const records=[],proofs=[],seen=new Set();
  const engine=substrate(scene,bound.indices.values());
  let eyeCentreInstances=0;
  for(const [id] of plans.records){
    const r=bound.records.get(id),indices=r.instanceRefs.map(k=>bound.indices.get(k));
    const parts=indices.map((index,i)=>({index,v:packed(scene,index),id:r.instanceRefs[i]}));
    const slots=indices.map(i=>upload.slots.get(i));
    for(const slot of slots){
      requireThat(Number.isInteger(slot)&&slot>=0&&slot<upload.renderer.preCullInstances&&!seen.has(slot),'missing-or-shared-slot:'+id);
      seen.add(slot);
    }
    const bounds=parts.map(o=>C.envelope(o.v)),low=Math.min(...bounds.map(a=>a[4])),high=Math.max(...bounds.map(a=>a[5]));
    requireThat(r.render==='native-webgl2-instanced'&&Number.isFinite(r.groundY)&&
      r.y>=low-.03&&r.y<=high+.03,'invalid-object-elevation:'+id);
    const ground=floors(engine,r,parts);
    let evidence;
    if(r.kind==='sign')evidence=sign(scene,r,parts);
    else if(r.kind==='vehicle')evidence=parked(scene,r,parts);
    else if(r.kind==='lot-parked-car')evidence=lotParked(scene,r,parts);
    else{
      requireThat(r.kind==='street-prop','unknown-registration:'+id);
      const centres=parts.filter((o,i)=>band(mid(o.v),{groundY:ground.samples[i][1]})).length;
      if(band(r.y,r)){
        requireThat(centres>0,'no-eye-level-geometry:'+id);
        eyeCentreInstances+=centres;
      }
      evidence={level:band(r.y,r)?'eye':'other',centres};
    }
    proofs.push({id,indices,slots,low,high,ground,evidence});
    // The shared city report understands a vehicle/lot record but must
    // never classify it as a roadside vehicle. Keep the original type.
    const row=r.kind==='lot-parked-car'?{...r,sourceKind:r.kind,kind:'vehicle'}:r;
    records.push({...row,groundY:ground.median});
  }
  return {records,proofs,eyeCentreInstances};
}
function survey(scene=Scene.build({render:true}),packet=Scene.buildPacket(),plans=inventory()){
  const bound=bind(scene,plans),upload=Upload.verify(scene,packet,bound.indices.values());
  const {worldKey,renderer}=upload,{records,proofs,eyeCentreInstances}=inspect(scene,plans,bound,upload);
  const sources=Audit.SOURCES.props;
  const result={worldKey,renderer,manifests:{props:{source:sources.manifest,scene:worldKey,ids:[...plans.records.keys()]}},
    evidence:{props:{source:sources.evidence,scene:worldKey,coverage:'partial',records}},proofs,
    scope:{sites:[...plans.sites.keys()],unindexedSites:bound.unindexedSites,
      components:bound.indices.size,eyeCentreInstances,
      verifiedLotCars:proofs.filter(q=>q.evidence.placement==='lot').length,
      otherSceneSites:scene.sites.length-plans.sites.size,
      registrationOnly:true,preCullOnly:true,citywideCount:null,
      limits:['Unregistered districts and older street furniture remain uncounted.',
        'Fixture counts and per-component heights differ. Ground uses a separate replay without registered bodies.',
        'No counts for player stops, moving vehicles, complete junctions or rendered frame rate.']}};
  result.cadence=[
    Cadence.section(scene,records,proofs,'daily-street/banyan-north','oldtown-west-local'),
    Cadence.section(scene,records,proofs,'daily-street/market-west','oldtown-market-local')
  ];
  result.scope.curbRuns=result.cadence.flatMap(q=>q.sides.map(s=>({owner:q.owner,side:s.side,span:s.span,
    groups:s.centres.length,min:Math.min(...s.gaps),max:Math.max(...s.gaps),scope:q.scope})));
  result.audit=Audit.report(result).props;
  requireThat(isDeepStrictEqual(result.audit.errors,['missing-or-incomplete-evidence']),'invalid-props:'+result.audit.errors.join(','));
  return result;
}
module.exports={inventory,bind,sign,parked,lotParked,substrate,floors,inspect,survey};
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.length&&(args.length!==2||args[0]!=='--out'))throw Error('Usage: node scripts/city-shuttle-props.cjs [--out evidence.json]');
  const result=survey();
  if(args.length)fs.writeFileSync(args[1],JSON.stringify(result,null,2)+'\n');
  const {worldKey,renderer,scope,audit}=result;
  console.log(JSON.stringify({worldKey,renderer,scope,audit},null,2));
}
