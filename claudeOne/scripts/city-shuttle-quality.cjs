/* Offline generation only. No CLI accepting hand-entered totals, no user
 * telemetry. The compact game module receives one small verified summary.
 * Run from claudeOne: node --max-old-space-size=1700 scripts/city-shuttle-quality.cjs --write
 * --check rebuilds from scratch and rejects stale committed samples. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {isDeepStrictEqual:same}=require('node:util');
const Q=require('../js/city-shuttle-quality'),A=require('../js/city-shuttle-city-audit');
const S=require('../js/city-shuttle-streets'),F=require('../js/city-shuttle-fabric');
const Night=require('../js/city-shuttle-night-lot'),Cast=require('../js/city-shuttle-night-cast');
const {ActivitySample}=require('../js/city-shuttle-street-visits');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const output=path.join(__dirname,'../js/city-shuttle-quality-snapshot.js');
function check(condition,message){if(!condition)throw Error('City quality: '+message);}

// Fingerprints for the Worker, the actual classic import list and WASM.
// No source bytes or network origins are shipped in the public report.
// --check compares the content digests even if an URL was not bumped.
function release(read=file=>fs.readFileSync(path.join(__dirname,'..',file))){
  const worker=read('js/city-shuttle-worker.js').toString();
  const entry=read('js/city-shuttle.js').toString().match(/new URL\("(city-shuttle-worker\.js\?v=[\w.-]+)"/)?.[1];
  const engine=read('js/city-shuttle-engine-url.js').toString().match(/"(libs\/[\w-]+\/city-shuttle-[a-f0-9]+\.wasm)"/)?.[1];
  check(entry&&engine,'unknown engine release');
  const urls=[entry];
  for(const [,list] of worker.matchAll(/importScripts\(([^)]+)\)/g)){
    for(const x of list.split(',')){
      const id=x.trim().match(/^"(city-shuttle-[\w-]+\.js\?v=[\w.-]+)"$/)?.[1];
      check(id,'unsupported script declaration');
      urls.push(id);
    }
  }
  check(urls.length>1&&new Set(urls.map(q=>q.split('?')[0])).size===urls.length,'invalid import set');
  const files=urls.map(url=>[url,hash(read('js/'+url.split('?')[0]))]);
  files.push([path.basename(engine),hash(read(engine))]);
  return files.sort(([a],[b])=>a<b?-1:a>b?1:0);
}
function guard(previous,next,strict){
  const old=new Map(previous);
  for(const [id,sha] of next)
    check(!old.has(id)||old.get(id)===sha,'changed without version bump: '+id);
  if(strict)check(same(previous,next),'stale resident sample release');
}

// Deliberately a local time slice, never all residents or even all hours
// in this one district. Include passers-by in the denominator. The dance
// circle, performers, hosts and workers cannot earn seated/standing credit.
function evening(scene){
  const lot=scene.sites.find(s=>s.id===Night.SPAWN.siteId);
  const engine=loadPhysics(scene),world=new (require('../js/city-shuttle-life').World)();
  const slots=new Map(),minute=1270;
  function add(anchor,id,u,v,h=0){
    check(!slots.has(id),'duplicate reservation '+id);
    const {x,z}=Night.PT(u,v);
    slots.set(id,{anchor,slot:{id,pose:[x,Night.F+h,z]}});
  }
  for(const a of Cast.ANCHORS){
    if(a.id.startsWith('dance'))continue;
    a.slots.forEach(([x,z],i)=>add(a,'neon-'+a.id+'-'+i,x,z,a.id==='balcony'?.54:0));
  }
  Night.TABLES.forEach(([x,z],i)=>{
    const a={id:lot.id+'/table'+i};
    check(lot.streetObjects.some(r=>r.id===a.id),'missing table '+i);
    Night.STOOLS.forEach(([u,v],j)=>add(a,'neon-table-'+i+'-'+j,x+u,z+v));
  });
  const ground=(x,z,y)=>engine.floor_height(x,z,y,2);
  const clear=(x,y,z,r)=>engine.static_space_clear(x,y,z,r)===1;
  const sample=new ActivitySample({match:p=>slots.get(p.id)},{
    bounds:Night.BOUNDS,layer:[Night.F-.11,Night.F+.68],minDwell:3,
    clear(p,record,locals){
      const {x,y,z,yaw}=p.pose,reach=p.role==='seated'?.416:0;
      if(reach&&!(Math.abs(engine.floor_height(x,z,y+.64,.32)-y-.498)<.024))return false;
      const feet=engine.floor_height(x+reach*Math.sin(yaw),z+reach*Math.cos(yaw),y+.18,.63);
      return Math.abs(feet-y)<.055&&clear(x,y+.81,z,.265)&&clear(x,y+1.5,z,.211)&&
        !locals.some(q=>q!==p&&Math.hypot(x-q.pose.x,z-q.pose.z)<.68);
    }
  });
  for(let i=0;i<=72;i++){
    const time=i*.1;
    world.update(time,{ground,clear},Night.SPAWN,{clock:{minutes:minute},weather:{rain:0}});
    const cast=Cast.ensemble({time,program:Cast.schedule(minute),observer:Night.SPAWN,rain:0,clear});
    sample.observe(world.people.concat(cast.people),time);
  }
  const {coverage,elapsed,skippedSeconds,uniqueResidents,personSeconds,purposefulSeconds}=sample.report();
  check(coverage==='partial'&&Math.abs(elapsed-7.2)<1e-7&&skippedSeconds===0,'incomplete night-street time sample');
  return {site:lot.id,minute,weather:'dry',duration:7.2,uniqueResidents,personSeconds,purposefulSeconds,release:release()};
}
function section(name,packet,worldKey){
  check(packet.worldKey===worldKey,'mixed worlds: '+name);
  const audit=A.report(packet)[name];
  const admissible=['missing-or-incomplete-evidence'];
  if(audit.missing.length)admissible.push('unverified-count:'+audit.missing.length);
  check(same(audit,packet.audit)&&audit.status==='incomplete'&&same(audit.errors,admissible)&&
    packet.evidence[name].coverage==='partial'&&audit.observed>0,'unattributable '+name);
  return audit;
}
function buildings(packet,worldKey){
  const a=section('buildings',packet,worldKey);
  check(a.share===null&&same(a.missing.slice().sort(),packet.pending.map(x=>x.id).sort()),'footprint denominator');
  return {observed:a.observed,expected:a.expected,nonRectangular:a.observedNonRectangular,pending:a.missing.length};
}
function props(packet,worldKey,compactHash,index){
  const a=section('props',packet,worldKey);
  const {scope,renderer,proofs}=packet;
  const rows=packet.evidence.props.records;
  check(a.counts===null&&scope.registrationOnly&&scope.preCullOnly&&scope.citywideCount===null&&
    renderer.packet===compactHash&&renderer.compactObjects===index.compactObjects&&
    renderer.fullObjects===index.compactObjects+index.visualObjects,'renderer identity');
  let centres=0,parked=0;
  const slots=new Set(),indices=new Set();
  check(proofs.length===rows.length,'incomplete upload');
  for(const [i,row] of rows.entries()){
    const q=proofs[i];
    check(q.id===row.id&&q.indices.length===row.instanceRefs.length&&q.slots.length===q.indices.length,'component count');
    for(const [j,id] of q.slots.entries()){
      const mesh=q.indices[j];
      check(Number.isInteger(id)&&id>=0&&id<renderer.preCullInstances&&!slots.has(id)&&
        Number.isInteger(mesh)&&mesh>=0&&mesh<renderer.fullObjects&&!indices.has(mesh),'reused upload slot');
      slots.add(id);indices.add(mesh);
    }
    if(row.kind==='vehicle'&&row.placement==='lot'&&row.stationary){
      check(q.evidence.placement==='lot','missing off-street parking proof');parked++;
    }
    if(row.kind==='street-prop'&&row.y-row.groundY>=0&&row.y-row.groundY<=4){
      const n=q.evidence.centres;
      check(q.evidence.level==='eye'&&Number.isInteger(n)&&n>0&&n<=q.slots.length,'eye height');
      centres+=n;
    }
  }
  check(centres===scope.eyeCentreInstances&&slots.size===scope.components&&parked===scope.verifiedLotCars,'street inventory');
  return {sites:scope.sites.length,observed:a.observed,expected:a.expected,components:slots.size,
    ...a.observedCounts,lotParked:parked,eyeCentres:centres};
}
function voids(packet,worldKey){
  const a=section('voids',packet,worldKey),scope=packet.scope;
  check(a.count===null&&scope.count===null&&scope.coverage==='partial'&&scope.side===15&&
    scope.method==='halo-centre-sweep-v'+packet.version&&scope.observedWitnesses===a.observedEmpty.length&&
    same(scope.pending,a.missing),'vacancy coverage');
  for(const r of packet.evidence.voids.records){
    const q=packet.proofs[r.scanRef];
    check(q&&q.state===r.state&&same(r.emptyRects,q.emptyRects)&&
      r.scanRef==='proof/'+hash(JSON.stringify({worldKey,proof:q})),'vacancy witness '+r.id);
  }
  return {method:scope.method,observed:a.observed,expected:a.expected,pending:a.missing,witnesses:a.observedEmpty};
}
// Traverse the same span order as the renderer, but hash the contiguous
// byte stream offline. This independently binds the four lookup keys to
// the public WorldKey (full placement data, before batching and culling).
async function bind(worldKey,packet,layers=S.paintLayers(packet.packed,packet.paintRuns)){
  const h=crypto.createHash('sha256');
  for(const {paint,start,end} of layers.spans)h.update((paint?layers.packed:packet.packed).subarray(start,end));
  check(h.digest('hex')===worldKey,'full stream does not match recorded world');
  return Q.identity(packet.packed,packet.paintRuns,layers,crypto.webcrypto.subtle);
}

// A narrow shortcut for changes to the night ensemble alone. In particular
// a Worker version bump does not authorize different Worker logic. Replacing
// its one changed import with the old URL must reproduce the OLD digest.
// All other URLs and content hashes, including the engine, must be identical.
function nightRelease(old,fresh,worker){
  guard(old,fresh,false);
  const head=name=>'city-shuttle-'+name+'.js?v=';
  const one=(rows,name)=>{
    const matches=rows.filter(([id])=>id.startsWith(head(name)));
    check(matches.length===1,'missing or duplicate '+name);
    return matches[0];
  };
  const other=rows=>rows.filter(([id])=>!id.startsWith(head('worker'))&&!id.startsWith(head('night-cast')));
  check(same(other(old),other(fresh)),'unrelated module changed; rebuild all evidence');
  const [pastCast,pastDigest]=one(old,'night-cast'),[cast,digest]=one(fresh,'night-cast');
  const [pastEntry,pastWorker]=one(old,'worker'),[entry,currentWorker]=one(fresh,'worker');
  check(pastCast!==cast&&pastDigest!==digest&&pastEntry!==entry&&pastWorker!==currentWorker,
    'only a versioned cast change and its Worker import are eligible');
  const token=JSON.stringify(cast),code=worker.toString();
  check(hash(worker)===currentWorker&&code.split(token).length===2&&
    hash(code.replace(token,JSON.stringify(pastCast)))===pastWorker,
    'Worker change is not just one cast import');
}
function preserve(previous,worldKey,index,roads){
  const {body,checksum}=previous;
  check(hash(JSON.stringify(body))===checksum,'previous evidence checksum');
  Q.validate(body,roads,index.compactObjects);
  check(body.worldKey===worldKey&&same(body.index,index),'render identity changed; rebuild all evidence');
  return body;
}
async function generate(previous=null){
  if(previous)nightRelease(previous.body.actors.release,release(),
    fs.readFileSync(path.join(__dirname,'../js/city-shuttle-worker.js')));
  const Scene=require('../js/city-shuttle-scene');
  const scene=Scene.build({render:true}),packet=Scene.buildPacket();
  const worldKey=hash(scene.packed),index=await bind(worldKey,packet);
  const roads=A.roadAudit(S.ROADS,F.LANES);
  let body;
  if(previous){
    const prior=preserve(previous,worldKey,index,roads);
    body={...prior,actors:evening(scene)};
    nightRelease(prior.actors.release,body.actors.release,
      fs.readFileSync(path.join(__dirname,'../js/city-shuttle-worker.js')));
  }else{
    body={protocol:Q.PROTOCOL,worldKey,index,roads:Q.roadKey(roads)};
    body.buildings=buildings(require('./city-shuttle-footprints.cjs').survey(scene),worldKey);
    body.props=props(require('./city-shuttle-props.cjs').survey(scene,packet),worldKey,hash(packet.packed),index);
    body.actors=evening(scene);
    body.voids=voids(require('./city-shuttle-coverage.cjs').expandSurvey(scene),worldKey);
  }
  check(hash(scene.packed)===worldKey,'scene changed during audit');
  Q.validate(body,roads,packet.packed.length/26);
  const snapshot={body,checksum:hash(JSON.stringify(body))};
  const result=await Q.verify(snapshot,roads,index.compactObjects,packet.packed,packet.paintRuns,
    S.paintLayers(packet.packed,packet.paintRuns),crypto.webcrypto.subtle);
  check(same(result,body),'offline/reader disagreement');
  return snapshot;
}
function script(snapshot){
  return '/* Generated by scripts/city-shuttle-quality.cjs --write. Local samples only. */\n'+
    'window.CityShuttleQualitySnapshot='+JSON.stringify(snapshot).replace(/</g,'\\u003c')+';\n';
}
if(require.main===module){
  const args=process.argv.slice(2),mode=args[0],actors=mode==='--actors-only';
  if(args.length>1||args.length&&!['--write','--check','--actors-only'].includes(mode))
    throw Error('Usage: node scripts/city-shuttle-quality.cjs [--check|--write|--actors-only]');
  let previous=null;
  if(args.length&&fs.existsSync(output)){
    const old=fs.readFileSync(output,'utf8').match(/window\.CityShuttleQualitySnapshot=(.*);\s*$/);
    check(old,'cannot read old snapshot');
    previous=JSON.parse(old[1]);
    guard(previous.body.actors.release,release(),mode==='--check');
  }
  if(actors)check(previous,'no existing snapshot to preserve');
  generate(actors?previous:null).then(snapshot=>{
    if(mode==='--write'||actors){
      const tmp=output+'.'+process.pid;
      fs.writeFileSync(tmp,script(snapshot),{flag:'wx'});fs.renameSync(tmp,output);
    }
    if(mode==='--check')check(fs.readFileSync(output,'utf8')===script(snapshot),'outdated snapshot');
    console.log(JSON.stringify(snapshot.body,null,2));
  }).catch(err=>{console.error(err);process.exitCode=1;});
}
module.exports={release,guard,nightRelease,preserve,bind,buildings,props,voids,evening,generate,script};
