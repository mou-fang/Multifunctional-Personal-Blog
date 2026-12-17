'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const root=path.join(__dirname,'..');
const Scene=require('../js/city-shuttle-scene'),Street=require('../js/city-shuttle-streets');
const W=require('../js/city-shuttle-east-port-row'),G=require('../js/city-shuttle-geometry');
const I=require('../js/city-shuttle-interactions'),C=require('../scripts/city-shuttle-clearance.cjs');
const {survey,defaultPlan}=require('../scripts/city-shuttle-vacancy.cjs');
const Life=require('../js/city-shuttle-life'),F=require('../js/city-shuttle-fabric');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const S=Scene.build({render:true}),own=S.sites.find(v=>v.id==='east-port/shift-row'),ownPrefix=own.id+'/';
const assets=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(root,assets));
const solids=S.objects.filter(o=>o.values[17]>.5).length;
const e=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
const ptr=e.scene_buffer(solids);assert.ok(ptr>0);
const mem=new Float32Array(e.memory.buffer,ptr,solids*26);
for(let i=0,j=0;i<S.packed.length;i+=26)if(S.packed[i+17]>.5){mem.set(S.packed.subarray(i,i+26),j);j+=26;}
assert.equal(e.scene_commit(solids),solids);
const floor=(x,z)=>e.floor_height(x,z,.55,1.2);
const canSee=(a,b)=>e.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.983;
const safe=(x,y,z,r=.243)=>e.static_space_clear(x,y,z,r)===1;
const state=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
const eye=()=>({x:state()[0],y:state()[1]+e.player_eye_height(),z:state()[2]});
const head=p=>({x:p[0],y:floor(...p)+1.64,z:p[1]});
const siteGeometry=S.objects.slice(own.start,own.start+own.count);
const refs=new Set(siteGeometry.map(o=>o.id));
const old=S.objects.filter(o=>!o.id.startsWith(ownPrefix));
const priorBuf=new Float32Array(old.length*26);
old.forEach((o,i)=>priorBuf.set(o.values,i*26));
const prior={...S,objects:old,sites:S.sites.filter(v=>v!==own),packed:priorBuf};
const named=(q,id)=>Object.values(q.proofs).find(p=>p.domain.id===id);
const lot={id:'east-port/shift-row',layer:'ground',bounds:W.BOUNDS,surface:'metro/city-ground/north-east-land'};

test('west support kills only the west vacancy; removing the court restores the actual east vacancy',t=>{
 const plan=defaultPlan().concat(lot);
 const a=survey(prior,plan),b=survey(S,plan),was=named(a,lot.id),now=named(b,lot.id);
 assert.equal(was.emptyRects.length,1);
 assert.equal(now.proof,'occupied-any-orientation');assert.deepEqual(now.emptyRects,[]);
 const court='east-port/bank-court',keep=S.objects.filter(o=>o.owner!==court);
 const data=new Float32Array(keep.length*26);
 keep.forEach((o,i)=>data.set(o.values,i*26));
 const west=survey({...S,objects:keep,sites:S.sites.filter(s=>s.id!==court),packed:data},plan);
 assert.deepEqual(named(b,'east-port/north-block').emptyRects,[]);
 assert.equal(named(west,'east-port/north-block').emptyRects.length,1);
 const tile=named(west,'east-port/north-block').emptyRects[0];
 assert.ok(tile[0]>1538&&tile[2]-tile[0]>60&&tile[3]-tile[1]>70);
 const exclude=new Set([lot.id,'east-port/north-block']);
 const record=p=>p.evidence.voids.records.filter(r=>!exclude.has(r.id)).map(r=>[r.id,r.state,r.emptyRects,r.reason]);
 assert.deepEqual(record(a),record(b));assert.deepEqual(a.scope.pending,b.scope.pending);
 assert.equal(b.scope.count,null);assert.equal(a.scope.count,null);
 const ids=new Set();
 for(const obj of own.streetObjects){
  assert.equal(obj.kind,'street-prop');
  assert.equal(obj.render,'native-webgl2-instanced');
  for(const id of obj.instanceRefs){assert.ok(refs.has(id)&&!ids.has(id));ids.add(id);}
 }
 for(const target of W.MISSION.targets)assert.ok(refs.has(target.objectId),target.id);
 assert.ok(now.occupiedCentres.filter(p=>p.id.startsWith(ownPrefix)).length>=80);
 assert.equal(own.streetObjects.length,W.FIXTURES.length);
 t.diagnostic(JSON.stringify({before:a.worldKey,after:b.worldKey,objects:S.objects.length,added:own.count,solids,
  props:own.streetObjects.length,countedComponents:ids.size,siteCentres:now.occupiedCentres.length,beforeCourt:tile,unscanned:b.scope.pending.length}));
});

test('new shells and side props use their own land; the only contact is a 3cm graded entrance',t=>{
 const prox=[],collisions=[],allowed=[],separated=[];
 for(let i=0;i<S.objects.length;i++){
   const o=S.objects[i];
   if(refs.has(o.id)||o.id==='metro/city-ground/north-east-land')continue;
   const c=C.envelope(S.packed.subarray(i*26,i*26+26));
   if(c[4]<6&&c[5]>-.14&&C.overlap(c,C.expand(W.BOUNDS,2)))prox.push([o.id,c]);
 }
 for(const o of siteGeometry){
  const a=C.envelope(new Float32Array(o.values));
  assert.ok(C.inside(W.BOUNDS,a),o.id);
  for(const [id,c] of prox){
   if(a[5]<=c[4]+.001||a[4]>=c[5]+.001||!C.overlap(c,a))continue;
   if(o.id.startsWith(ownPrefix+'tea-ramp-')&&a[3]-c[1]<.05){
    if(id==='metro/dock-yard-microlot/raised-pedestrian-island'){allowed.push([o.id,id]);continue;}
    if(id==='metro/dock-yard-microlot/service-bay-asphalt'){
     const h=.35-(.35+.04)*(a[3]-c[1])/7.565;
     if(h-c[5]>.16){separated.push([o.id,id]);continue;}
    }
   }
   collisions.push([o.id,id]);
  }
 }
 assert.deepEqual(collisions,[]);
 const oldPhysics=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
 const preSolid=old.filter(o=>o.values[17]>.5).length;
 const basePtr=oldPhysics.scene_buffer(preSolid);assert.ok(basePtr>0);
 const baseMem=new Float32Array(oldPhysics.memory.buffer,basePtr,preSolid*26);
 for(let i=0,j=0;i<priorBuf.length;i+=26)if(priorBuf[i+17]>.5){baseMem.set(priorBuf.subarray(i,i+26),j);j+=26;}
 assert.equal(oldPhysics.scene_commit(preSolid),preSolid);
 const positions=F.FRONTAGE_ACTIVITIES.map(a=>[a.x,a.y,a.z]);
 const d=F.ACTIVITY_ANCHORS.flatMap(a=>a.slots.flatMap(s=>[s.pose,...(s.inbound||[]),...(s.outbound||[])]));
 let tested=0;
 for(const [x,y,z] of [...positions,...d]){
   const y0=floor(x,z);assert.ok(Math.abs(y-y0)<.08);
   const was=oldPhysics.floor_height(x,z,.55,1.2);
   assert.equal(y0,was);
   for(const h of [.31,.72,1.18,1.58]){assert.equal(safe(x,y0+h,z,.21),oldPhysics.static_space_clear(x,was+h,z,.21)===1);tested++;}
 }
 for(const r of Street.ROADS){
  for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i],p=C.expand([Math.min(a[0],b[0]),Math.min(a[2],b[2]),Math.max(a[0],b[0]),Math.max(a[2],b[2])],r.width/2);
   assert.ok(!C.overlap(p,W.BOUNDS),r.id);
  }
 }
 t.diagnostic(JSON.stringify({nearbyStatic:prox.length,allowed,separated,oldAnchors:tested}));
});

test('three tangent walking bands in market alleys and graded tea ramp',t=>{
 let checked=0;const bad=[];
 for(const [id,list] of Object.entries(W.WALK))for(let i=1;i<list.length;i++){
  const [x,z]=list[i-1],[u,v]=list[i],d=Math.hypot(u-x,v-z),n=Math.ceil(d/.14);
  for(const offset of [-.59,0,.59])for(let k=0;k<=n;k++){
   const px=x+(u-x)*k/n+(v-z)*offset/d,pz=z+(v-z)*k/n-(u-x)*offset/d,py=floor(px,pz);
   assert.ok(py>-.12&&py<.44,id+' '+JSON.stringify([px,py,pz]));
   for(const h of [.31,.72,1.18,1.58]){
    if(!safe(px,py+h,pz,.243)&&bad.length<10)bad.push([id,i,px,py,pz,h,offset]);
    checked++;
   }
  }
 }
 assert.deepEqual(bad,[]);
 t.diagnostic(JSON.stringify({checked}));
});

test('scale puzzle has real front side line-of-sight, wrong guesses and repeatable physical outcome',t=>{
 const story=I.createSession([W.MISSION]),steps=Object.fromEntries(Object.entries(W.TURN).map(([k,p])=>[k,head(p)]));
 const ctx={time:0,canReach:canSee};
 const names=['eastscale-request','eastscale-parts','eastscale-balance'];
 for(const [i,k] of Object.keys(steps).entries()){
  const p=steps[k];assert.ok(canSee(p,W.STOPS[k]),k+' occluded: '+JSON.stringify(p));
  assert.equal(story.nearby(p,ctx)?.id,names[i]);
 }
 const a=steps.marker,b=steps.parts,c=steps.scale;
 assert.ok(story.interact(a,names[0],ctx));assert.equal(story.respond('eastscale-take',b,ctx),null);
 assert.equal(story.snapshot(a,ctx).dialogue,null);
 assert.ok(story.interact(a,names[0],ctx));
 story.respond('eastscale-take',a,ctx);story.respond('close',a,ctx);
 assert.ok(story.interact(b,names[1],ctx));story.respond('eastscale-pick',b,ctx);story.respond('close',b,ctx);
 assert.ok(story.interact(c,names[2],ctx));ctx.time=.3;
 assert.equal(story.respond('eastscale-low',c,ctx).task.step,'scale');
 assert.equal(story.respond('eastscale-right',c,ctx),null,'must undo a wrong placement before adding another');
 story.respond('eastscale-again',c,ctx);assert.equal(story.respond('eastscale-high',c,ctx).task.step,'scale');
 story.respond('eastscale-again',c,ctx);
 assert.equal(story.respond('eastscale-right',c,ctx).task.status,'complete');
 const world=(t,reduced)=>{
  const b=new G.Builder('living'),audio=[];
  W.draw(story,[c.x,c.y,c.z],t,reduced)(b,audio);
  const hold=b.finish().objects.filter(row=>/pan-|pointer/.test(row.id));
  return {dyn:hold.map(row=>row.values.slice(0,7).join(',')),audio};
 };
 assert.equal(world(.4,false).audio[0].kind,'browse-bell');
 assert.equal(world(.8,false).audio.length,0);
 assert.notDeepEqual(world(.5,false).dyn,world(.8,false).dyn);
 assert.deepEqual(world(.5,true).dyn,world(.8,true).dyn);
 assert.equal(W.draw(story,[999,2,-222],1,false),null);
 story.respond('close',c,ctx);assert.ok(story.interact(c,names[2],ctx));
 assert.equal(story.respond('eastscale-restart',c,ctx).task.step,'scale');
 assert.equal(story.respond('eastscale-right',c,ctx).task.status,'complete');
 assert.equal(story.outcome(W.ID).run,2);
 t.diagnostic(JSON.stringify({positions:steps,misses:2,activeFrames:world(.5,false).dyn.length,source:world(.4,true).audio.map(a=>a.id)}));
});

test('ramp into the old-goods lane, reach all three workpoints and return through the winding south lane',t=>{
 const task=I.createSession([W.MISSION]),ctx={time:0,canReach:canSee};
 const reached=[];let meters=0,maxDy=0,rows=0;
 const start=W.WALK.tea[0];
 assert.equal(e.reset_player(start[0],floor(...start),start[1],0,0),1);
 function go([u,v],id){
  let count=0;
  while(Math.hypot(state()[0]-u,state()[2]-v)>.08&&count++<2580){
   const [x,y,z,a]=state(),dyaw=Math.atan2(u-x,z-v)-a;
   e.player_tick(1/60,1,Math.atan2(Math.sin(dyaw),Math.cos(dyaw))*60/1.7,0);
   const p=state(),delta=Math.hypot(p[0]-x,p[2]-z);assert.ok(delta<.067);
   meters+=delta;rows++;maxDy=Math.max(maxDy,Math.abs(y-p[1]));
  }
  assert.ok(count<2580,JSON.stringify({to:[u,v],st:[...state()]}));
  if(id){assert.equal(task.nearby(eye(),ctx)?.id,id);reached.push(id);}
 }
 W.WALK.tea.slice(1).forEach(p=>go(p));
 go([1491.7,-871.62]);go(W.TURN.marker,'eastscale-request');
 go([1492.3,-872.4]);go([1496,-873.2]);go([1502.3,-874.11]);go(W.TURN.parts,'eastscale-parts');
 go([1502.3,-874.11]);go([1514,-875.8]);go([1512,-884.4]);go([1513,-888.1]);go([1512,-884.4]);go([1514,-875.8]);
 go([1518.5,-868.7]);go(W.TURN.scale,'eastscale-balance');
 go([1520.1,-864.9]);go([1518.24,-861.7]);go([1519.6,-857.5]);go([1517.8,-853.7]);
 W.WALK.lantern.slice(0,-2).reverse().forEach(p=>go(p));
 W.WALK.tea.slice(0,-1).reverse().forEach(p=>go(p));
 assert.ok(meters>112&&maxDy<.07);
 t.diagnostic(JSON.stringify({meters,simulationTicks:rows,maxStepHeight:maxDy,reached,end:[...state()].slice(0,3)}));
});

test('departing the east-port scale discards pending choices without forgetting the task',()=>{
 const a=head(W.TURN.marker),b=head(W.TURN.parts),c=head(W.TURN.scale),out=head([1518.24,-861.7]);
 const ctx={time:1,canReach:canSee};
 for(const first of ['snapshot','stale-message','lost-sight']){
   const story=I.createSession([W.MISSION]);
   assert.ok(story.interact(a,'eastscale-request',ctx));
   assert.ok(story.respond('eastscale-take',a,ctx));story.dismiss(a,ctx);
   assert.ok(story.interact(b,'eastscale-parts',ctx));
   assert.ok(story.respond('eastscale-pick',b,ctx));story.dismiss(b,ctx);
   assert.ok(story.interact(c,'eastscale-balance',ctx));
   if(first!=='stale-message')assert.ok(story.respond('eastscale-low',c,ctx));
   assert.equal(story.snapshot(null,ctx).dialogue,null);
   assert.ok(story.snapshot(c,ctx).dialogue,'suppressed frame is not a departure');
   if(first==='snapshot')assert.equal(story.snapshot(out,ctx).dialogue,null);
   if(first==='stale-message')assert.equal(story.respond('eastscale-right',out,ctx),null);
   if(first==='lost-sight')assert.equal(story.snapshot(c,{...ctx,canReach:()=>false}).dialogue,null);
   assert.equal(story.snapshot(c,ctx).dialogue,null);
   assert.equal(story.respond('eastscale-again',c,ctx),null);
   assert.equal(story.respond('eastscale-right',c,ctx),null);
   assert.equal(story.step(W.ID),'scale');
   assert.ok(!story.outcome(W.ID));
   assert.ok(story.interact(c,'eastscale-balance',ctx)?.dialogue.choices.some(x=>x.id==='eastscale-right'));
   assert.equal(story.respond('eastscale-right',c,ctx).task.status,'complete');
 }
 const legacy=I.createSession([W.MISSION]),vendor={x:-853.148,y:2.018,z:532.8};
 assert.ok(legacy.interact(vendor,'ferry-fish-vendor',ctx)?.dialogue);
 assert.equal(legacy.snapshot(out,ctx).dialogue,null);
 assert.ok(legacy.snapshot(vendor,ctx).dialogue,'legacy dialogue did not opt in');
});
