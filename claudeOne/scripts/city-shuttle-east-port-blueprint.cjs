'use strict';
// OFFLINE planning only. This module generates fit-check geometry in memory,
// never loads in the game or replaces production streets, traffic or actors.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const live=path.resolve(process.env.PTA_APP||path.join(__dirname,'..'));
const req=n=>require(path.join(live,'js','city-shuttle-'+n));
const {survey,defaultPlan}=require(path.join(live,'scripts','city-shuttle-vacancy.cjs'));
const C=require(path.join(live,'scripts','city-shuttle-clearance.cjs'));
const d=require('../../docs/city-shuttle-east-port-blueprint.json');
const G=req('geometry'),S=req('scene'),Life=req('life'),Fabric=req('fabric'),Rail=req('rail-loops'),Street=req('streets'),Events=req('events');
const h=crypto.createHash,sha=x=>h('sha256').update(x).digest('hex');
const bytes=fs.readFileSync(path.join(live,fs.readFileSync(path.join(live,'js','city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1]));
// This is the archive of the pre-construction plan. Avoid placing the
// draft on top of both finished phases when replaying in a later build.
const built=S.build({render:true}),baselineObjects=built.objects.filter(o=>!/^east-port\/(shift-row|bank-court)$/.test(o.owner));
const baselineData=new Float32Array(baselineObjects.length*26);
baselineObjects.forEach((o,i)=>baselineData.set(o.values,26*i));
const BASE={...built,objects:baselineObjects,packed:baselineData,sites:built.sites.filter(s=>!/^east-port\/(shift-row|bank-court)$/.test(s.id))};
const old=survey(BASE,defaultPlan());
function meters(p,q){return Math.hypot(p[0]-q[0],p[1]-q[1]);}
function minmax(a){return [Math.min(...a),Math.max(...a)];}
const B=d.bounds,gateT=d.protected.gates.tea,gateD=d.protected.gates.east,F=d.floor;
const palette={'bank-shot':[.27,.458,.461],'night-pot':[.62,.28,.133],'tea-lantern':[.28,.52,.4],'metal-fair':[.32,.391,.407]};
const brick={material:23},tar={material:24},iron={material:21},wood={material:26};
const tc=d.court,rot=(u,v)=>[tc.x+u*Math.cos(tc.angle)-v*Math.sin(tc.angle),tc.z+u*Math.sin(tc.angle)+v*Math.cos(tc.angle)];
function buildCandidate(){
 const g=new G.Builder('east-port-fit');
 const site=g.site('setup','斜码集 · 尺度块',0,0,'仅用于离线验证通行，不是已上线实体资产',()=>{
   for(const w of d.ways){
    for(let i=1;i<w.p.length;i++){
     const a=w.p[i-1],b=w.p[i];
     if(w.id==='changed-shift'&&[1,14].includes(i))continue; // exact portals separately
     const L=meters(a,b),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
     if(w.id==='changed-shift'&&i===13)continue;
     g.part(w.id+'-'+i,x,F-.055,z,w.width,.11,L+.035,'asphalt',{...tar,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])});
    }
   }
   function slope(label,{from:[x,h,z],to:[a,y,t]}){
    assert.equal(a,x);
    const a1=[x-1.45,h,z+.033],a2=[x+1.45,h,z+.033],b1=[a-1.45,y,t-.032],b2=[a+1.45,y,t-.032];
    g.triangle(label+'-left',[a1,b2,b1],'blue',tar);g.triangle(label+'-right',[b2,a1,a2],'blue',tar);
   }
   slope('tea-ramp',gateT);
   // Draw the east ramp in the same northward input direction as the tea ramp.
   slope('dock-ramp',{from:gateD.to,to:gateD.from});
   g.part('practice-floor',tc.x,F-.045,tc.z,tc.length,.09,tc.width,[.24,.49,.38],{...tar,yaw:-tc.angle});
   const post=rot(10.2,0),hoop=rot(tc.sides[0][0],tc.sides[0][1]);
   g.part('board-post',post[0],1.69,post[1],.49,3.44,.64,'ink',{...iron,yaw:-tc.angle});
   const q=rot(8.78,0);
   g.part('chalk-backboard',q[0],3.25,q[1],.13,.80,1.60,'teal',{...brick,yaw:-tc.angle});
   g.ring('free-hoop',Array.from({length:16},(_,k)=>[hoop[0]+.239*Math.cos(Math.PI*k/8),3.02,hoop[1]+.239*Math.sin(Math.PI*k/8)]),.022,'warm',iron);
 },{kind:'micro-lot',bounds:B});
 const fixtures=[];
 for(const f of d.fixtures){
   const [x,z]=f.at,[w,h,dep]=f.size;
   const primary=Object.hasOwn(palette,f.district)?palette[f.district]:palette['night-pot'];
   const opt={yaw:-f.heading},brand=(f.district==='metal-fair'?'silver':f.district==='bank-shot'?'ivory':'warm');
   const s=g.site(f.id,f.type,x,z,'离线原型，占位实体留有实际用途和净空',()=>{
    const c=Math.cos(f.heading),s=Math.sin(f.heading);
    const part=(id,u,y,v,a,b,k,color,props)=>g.part(id,u*c-v*s,y,u*s+v*c,a,b,k,color,{...opt,...props});
    if(['bench','seat','bench-end','stool'].includes(f.type)){
      part('seating',0,.578,0,w,.112,dep,brand,wood);
      part('edge',0,.791,-dep*.42,w,.37,.074,primary,iron);
      for(const u of [-1,1])part('leg-'+u,w*.32*u,.261,0,.13,.61,dep*.71,primary,iron);
    }else if(['table','shade','table-foot','counter','tea-urn','spare-urn','scale-leg'].includes(f.type)){
      part('counter',0,.838,0,w,.135,dep,brand,wood);
      part('plinth',0,.367,0,w*.83,.80,dep*.74,primary,brick);
      if(f.type==='shade')part('shade',0,2.31,0,w,.16,dep,primary,wood);
    }else if(['side','window','wall','recess','sheet-corner','stall-rail','market-sign',
      'road-arrow','signpost','court-sign','worklight','net-post','shade-foot','soft-stop'].includes(f.type)){
      if(h>=1.2){
       part('crossboard',0,h*.55,0,w,h*.45,dep*Math.min(1,.44/dep),primary,iron);
       for(const i of [-1,1])part('upright-'+i,i*w*.398,h*.49,0,.15,h,.15,brand,iron);
      }else{
       part('body',0,Math.max(.51,h*.50),0,w*.91,h,dep*.87,primary,iron);
      }
    }else{
      part('body',0,Math.max(.51,h*.50),0,w*.96,h,dep*.95,primary,brick);
      part('lid',0,h+.005,0,w*.98,.081,dep*.97,brand,wood);
    }
   },{kind:'micro-lot'});
   const blocks=g.objects.slice(s.start,s.start+s.count);
   const ref=blocks.map(q=>q.id);
   s.streetObjects=[{id:s.id+'/fixture',kind:'street-prop',groundY:F,y:F+.62,x,z,render:'native-webgl2-instanced',instanceRefs:ref}];
   fixtures.push({f,s,blocks});
 }
 const local=g.finish();
 const objects=BASE.objects.concat(local.objects),
   sites=BASE.sites.concat(local.sites.map(s=>({...s,start:s.start+BASE.objects.length})));
 const packed=new Float32Array(objects.length*26);
 packed.set(BASE.packed,0);packed.set(local.packed,BASE.packed.length);
 return {full:{...BASE,objects,sites,packed},local,fixtures};
}
const draft=buildCandidate();
const tag='east-port/north-block';
const q=p=>Object.values(p.proofs).find(r=>r.domain.id===tag);
const paired=survey(draft.full,defaultPlan());
const trial=q(paired),original=q(old);
assert.ok(original.emptyRects.length===1);
const supported=trial.occupiedCentres.filter(p=>p.id.startsWith('east-port-fit/'));
const fixtureSet=new Set(supported.map(p=>p.owner));
const rects=(z)=>z.evidence.voids.records.map(r=>[r.id,r.state,r.emptyRects]);
assert.deepEqual(rects(old).filter(v=>v[0]!==tag),rects(paired).filter(v=>v[0]!==tag));
const cut=C.SIDE/2/Math.SQRT2-C.PAD;
const sweep=trial.occupiedCentres.map(({xyz:[x,y,z]})=>[x,z,x,z]);
let safeSlack=0,hi=.17;
for(let i=0;i<23;i++){const m=(safeSlack+hi)/2;if(C.gap(B,sweep,7.5,cut-m)){hi=m;}else safeSlack=m;}
console.log(JSON.stringify({stage:'coverage',base:old.worldKey,trial:paired.worldKey,bounds:B,microlotLength:143,microlotDepth:76,
  before:original.emptyRects,state:trial.state,proof:trial.proof,after:trial.emptyRects,coverageSlack:safeSlack,
  added:draft.local.objects.length,solids:draft.local.objects.filter(r=>r.values[17]).length,occupied:trial.occupiedCentres.length,newOccupied:supported.length,bySemanticObject:fixtureSet.size,pending:paired.scope.pending.length},null,2));
assert.equal(trial.proof,'occupied-any-orientation');
assert.equal(trial.emptyRects?.length,0);
assert.equal(fixtureSet.size,d.fixtures.length);
const unique=new Set(d.fixtures.map(f=>f.at.join(',')));
assert.equal(unique.size,d.fixtures.length);
const surrounding=[];
for(let i=0;i<BASE.objects.length;i++){
 const o=BASE.objects[i];
 if(o.id==='metro/city-ground/north-east-land')continue;
 const a=C.envelope(BASE.packed.subarray(i*26,i*26+26));
 if(a[4]<4&&a[5]>-.155&&C.overlap(C.expand(B,8),a))surrounding.push([o.id,a]);
}
const contacts=[],blocked=[],separated=[];
for(const o of draft.local.objects){
 const a=C.envelope(new Float32Array(o.values));
 for(const [id,r] of surrounding){
  if(a[5]<r[4]-.001||r[5]<a[4]-.001||!C.overlap(a,r))continue;
  if(id==='metro/dock-yard-microlot/raised-pedestrian-island'&&o.id.includes('/tea-ramp-')&&a[3]-r[1]<.06){
   contacts.push([o.id,id,a[3]-r[1]]);continue;
  }
  if(id==='metro/dock-village/foundation'&&o.id.includes('/dock-ramp-')&&a[3]-r[1]<.06){
   contacts.push([o.id,id,a[3]-r[1]]);continue;
  }
  if(id==='metro/dock-yard-microlot/service-bay-asphalt'&&o.id.includes('/tea-ramp-')){
   const y=gateT.to[1]+(gateT.from[1]-gateT.to[1])*(r[1]-gateT.to[2])/(gateT.from[2]-gateT.to[2]+.07);
   if(y-r[5]>.16){separated.push([o.id,id,y-r[5]]);continue;}
  }
  blocked.push([o.id,id]);
 }
}
assert.deepEqual(blocked,[],'only ramp lips may tie to old parcel caps');
console.log(JSON.stringify({stage:'original-static-overlap',candidates:surrounding.length,contacts,separated,blocked}));
function upload(records){
 let solid=0;
 for(let i=0;i<records.length;i+=26)if(records[i+17])solid++;
 const e=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
 const p=e.scene_buffer(solid);assert.ok(p>0);
 const data=new Float32Array(e.memory.buffer,p,solid*26);
 for(let i=0,j=0;i<records.length;i+=26)if(records[i+17]){data.set(records.subarray(i,i+26),j);j+=26;}
 assert.equal(e.scene_commit(solid),solid);
 return e;
}
const E=upload(draft.full.packed),P=upload(BASE.packed);
const floor=(e,x,z,guess=.42)=>e.floor_height(x,z,guess,1.24);
const safe=(e,x,y,z,r=.25)=>e.static_space_clear(x,y,z,r)===1;
let prob=0,bad=[],extreme=[Infinity,-Infinity];
for(const w of d.ways)for(let i=1;i<w.p.length;i++){
 const a=w.p[i-1],b=w.p[i],len=meters(a,b),n=Math.ceil(len/.185);
 for(const s of [-.77,0,.77])for(let j=0;j<=n;j++){
  const x=a[0]+(b[0]-a[0])*j/n+(b[1]-a[1])*s/len,
   z=a[1]+(b[1]-a[1])*j/n-(b[0]-a[0])*s/len,y=floor(E,x,z);
  if(Number.isFinite(y))extreme=[Math.min(extreme[0],y),Math.max(extreme[1],y)];
  for(const up of [.31,.72,1.18,1.58]){
   prob++;if((!Number.isFinite(y)||!safe(E,x,y+up,z))&&bad.length<40)bad.push([w.id,i,s,x,y,z,up]);
  }
 }
}
console.log(JSON.stringify({stage:'standing-clearance',probes:prob,bad,minMax:extreme},null,2));
assert.deepEqual(bad,[]);
let travel=0,steps=0,change=0;
const player=()=>new Float32Array(E.memory.buffer,E.state_ptr(),8);
const entry=d.oldStart[0];
assert.equal(E.reset_player(entry[0],floor(E,...entry),entry[1],0,0),1);
const pathPts=[...d.oldStart,...d.ways[0].p.slice(1),...d.ways[0].p.slice(0,-1).reverse(),
  ...d.ways[0].p.slice(1,4),...d.ways[1].p.slice(1),...d.ways[1].p.slice(0,-1).reverse(),
  ...d.ways[0].p.slice(4,5),...d.ways[2].p.slice(1),...tc.sides.slice(1).map(k=>rot(...k)),
  ...d.ways[2].p.slice(0,-1).reverse(),...d.ways[0].p.slice(0,4).reverse(),
  d.ways[0].p[1],...d.ways[3].p.slice(1),...d.ways[3].p.slice(0,-1).reverse(),
  d.ways[0].p[0],...d.oldStart.slice(0,-1).reverse()];
for(const target of pathPts){
 let run=0;
 while(meters([player()[0],player()[2]],target)>.085&&run++<3800){
   const [x,y,z,a]=player(),t=Math.atan2(target[0]-x,z-target[1])-a;
   E.player_tick(1/60,1,Math.atan2(Math.sin(t),Math.cos(t))*60/1.7,0);
   const p=player();const moved=Math.hypot(p[0]-x,p[2]-z);assert.ok(moved<.085);
   steps++;travel+=moved;change=Math.max(change,Math.abs(p[1]-y));
 }
 assert.ok(run<3800,JSON.stringify({target,st:Array.from(player()),floor:floor(E,...target)}));
}
assert.ok(meters([player()[0],player()[2]],entry)<.09);
console.log(JSON.stringify({stage:'real-wasm-walk',travel,steps,change,waypoints:pathPts.length,end:Array.from(player()).slice(0,3)}));
const cleanDelta=(x,z,y,max)=>{
 const a=floor(P,x,z,y+.22),b=floor(E,x,z,y+.22);
 assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<.009,'protected floor '+[x,z,a,b]);
 for(const dy of [.40,.85,1.28,1.58])assert.equal(safe(P,x,a+dy,z,max),safe(E,x,b+dy,z,max),'protected route '+[x,z,dy]);
};
const bClose=C.expand(B,5.5);
function local(p,q,margin){return C.overlap(bClose,C.expand([Math.min(p[0],q[0]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(p[2],q[2])],margin));}
let neighbours=0;const ids=new Set();
function preserve(world,radius,extra=0){
 const {points,id}=world;
 for(let i=1;i<points.length;i++){
  const p=points[i-1],q=points[i],dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz);
  if(!len||!local(p,q,radius))continue;
  for(let dist=0;dist<=len;dist+=.25)for(const offset of [-radius*.7,0,radius*.7]){
   const x=p[0]+(dist*dx+offset*dz)/len,z=p[2]+(dist*dz-offset*dx)/len;
   if(x<bClose[0]||z<bClose[1]||x>bClose[2]||z>bClose[3])continue;
   cleanDelta(x,z,p[1]+(q[1]-p[1])*dist/len,.32);
   ids.add(id);neighbours++;
  }
 }
}
for(const r of Life.WALK_PATHS)preserve(r,r.corridor||.85);
for(const a of Fabric.ACTIVITY_ANCHORS)for(const q of a.slots){
 const [x,y,z]=q.pose;
 cleanDelta(x,z,y,.31);neighbours++;ids.add(q.id);
 if(q.inbound)preserve({id:q.id+'/in',points:q.inbound},.48);
 if(q.outbound)preserve({id:q.id+'/out',points:q.outbound},.48);
}
for(const route of [...Street.ROADS,...Life.CIRCUITS,...[Events.OUT,Events.HOME].map((r,i)=>({...r,id:'rescue-route-'+i}))]){
 const width=route.width??Math.max(3.5,route.lane??4)*2;
 for(let i=1;i<route.points.length;i++){
  const p=route.points[i-1],q=route.points[i];
  assert.ok(!C.overlap(B,C.expand([Math.min(p[0],q[0]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(p[2],q[2])],width/2)),
    'no new static placed in drive line '+route.id);
 }
}
for(const r of Rail.LINES){
 const n=Math.ceil(r.length);
 for(let j=0;j<n;j++){
  const a=Rail.sample(r,r.length*j/n);if(a.y>12||a.y<-5)continue;
  assert.ok(!C.inside(C.expand(B,4.5),[a.x,a.z,a.x,a.z]),'no nearby surface rail '+r.id);
 }
}
const oldLine=[1591.5,.39,-834.12];
cleanDelta(...[oldLine[0],oldLine[2],oldLine[1],.5]);
const arms=tc.sides.slice(1);
let tossProbes=0;
for(const [i,p] of arms.entries()){
 const a=rot(...p),q=rot(...tc.sides[0]),time=1.40+.05*i,gravity=9.81,h=1.7,tgt=3.02;
 const vy=(tgt-h+.5*gravity*time*time)/time;assert.ok(vy-gravity*time<-.9);
 for(let j=0;j<118;j++){
  const t=time*j/118, x=a[0]+(q[0]-a[0])*j/118,z=a[1]+(q[1]-a[1])*j/118;
  const y=h+vy*t-.5*gravity*t*t;
  assert.ok(safe(E,x,y,z,.117),JSON.stringify({stage:'shot-obstacle',i,j,x,y,z}));
  tossProbes++;
 }
}
console.log(JSON.stringify({stage:'protected-old-routes-and-shot-volumes',neighbours,protected:[...ids],flightLines:arms.length,tossProbes,
 colModel:'prototype-only',wasm:sha(bytes),pass:true}));
