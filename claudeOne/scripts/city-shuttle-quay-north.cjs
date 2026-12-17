/* Offline construction envelope north of Crane Seven. Coordinates are
 * ground-truth design limits, not a promise that all other land is used. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const Scene=require('../js/city-shuttle-scene');
const Q=require('./city-shuttle-quay-clearance.cjs'),X=require('./city-shuttle-quay-voids.cjs');
const V=require('./city-shuttle-vacancy.cjs'),C=require('./city-shuttle-clearance.cjs');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const {pedestrian}=require('./city-shuttle-corridor-probes.cjs');
const Fish=require('../js/city-shuttle-toxic-fishing'),Repair=require('../js/city-shuttle-port-repair-lot');
const Tug=require('../js/city-shuttle-port-repair-live'),Game=require('../js/city-shuttle-port-repair');
const G=require('../js/city-shuttle-geometry');
const Y=.36,OWNER='port-repair-north/sail-light',TOP=4;
const LOT=[[2732,-1429],[2767,-1429],[2781,-1367],[2732,-1367]];
const OUTER=[2732,-1429,2781,-1367],FRAME=C.expand(OUTER,15);
const LANES={spine:[2750,-1429,2758,-1367],cross:[2732,-1386,2781,-1380],entry:[2762.75,-1380,2767.25,-1367]};
const APPROACH=[[Fish.SPAWN.x,Fish.SPAWN.z],[2817,-1198],[2817,-1226],
  [2807,-1226],[2807,-1340],[2798,-1340],[2798,-1358],[2765,-1358],[2765,-1367]];
const LAND='metro/city-ground/north-east-land',APRON='metro/block-port-crane-yard/quay';

// Dot support of an oriented box, not its axis-aligned enclosure. Thus a
// beam parallel to the diagonal frontage is tested at its own corners.
// Tapered rounds use the enclosing rotated prism; triangles are literal.
function upper(v,nx,nz){
  if(v[16]===3)return Math.max(...[0,3,6].map(k=>v[k]*nx+v[k+2]*nz));
  assert.ok([0,1,2].includes(v[16]));
  const c=Math.cos(v[6]),s=Math.sin(v[6]),cp=Math.cos(v[24]),sp=Math.sin(v[24]);
  const cr=Math.cos(v[25]),sr=Math.sin(v[25]);
  const u=nx*c-nz*s,w=nx*s+nz*c,scale=v[16]===2?Math.max(1,Math.abs(v[23])):1;
  return nx*v[0]+nz*v[2]+scale*(Math.abs(u*cr+w*sp*sr)*v[3]+Math.abs(w*cp)*v[5])+
    Math.abs(-u*sr+w*sp*cr)*v[4];
}
function check(o){
  const {v,a,id}=o,m=14/62;
  assert.ok(C.inside(C.expand(OUTER,C.PAD),a)&&upper(v,1,-m)<=2767+1429*m+C.PAD,
    'outside trapezoid: '+id);
  assert.ok(a[5]<=TOP+C.PAD,'above sight cap: '+id);
  if(a[5]<Y-C.PAD||v[17]===0&&a[5]<Y+.04)return;
  for(const [name,b] of Object.entries(LANES)){
    if(name==='entry'&&a[4]>Y+2.8+C.PAD)continue;
    assert.ok(!C.overlap(C.expand(b,-C.PAD),a),'intrusion in '+name+': '+id);
  }
}
function sight(){
  const {reserve,low}=Q.hoist();
  const {x,z}=Fish.SPAWN,dx=reserve[0]-x,dz=reserve[3]-z;
  const signed=([u,w])=>((u-x)*dz-(w-z)*dx)/Math.hypot(dx,dz);
  assert.ok(C.corners(reserve).every(p=>signed(p)<=C.PAD));
  const distance=Math.min(...LOT.map(signed));
  // Even a ray starting at the bottom of the player's foot must clear
  // the 4m roof at the nearest z. Real eye elevation gives more room.
  const start=Repair.SPAWN,t=(OUTER[3]-start.z)/(reserve[1]-start.z);
  const floorRay=start.y+(low-start.y)*t;
  assert.ok(t>0&&t<1&&distance>5.6&&floorRay>TOP+.01);
  return {distance,floorRay,hoistClearance:Q.gap(reserve,OUTER)};
}
const span=([x,z],[u,w])=>[Math.min(x,u),Math.min(z,w),Math.max(x,u),Math.max(z,w)];
const spans=line=>line.slice(1).map((q,i)=>span(q,line[i]));
function tugRadius(){
  const live=Tug.create(),game=Game.create(),p=Repair.SPAWN,b=new G.Builder('motion');
  game.update({p,dt:.1,minutes:770,rain:0});live.update(.1,.1,game.world().shift,p);
  const q=live.fleet();
  Tug.draw(b,[],game,live,[q.x,q.y+2,q.z],false);
  const s=b.finish(),owner=s.sites.find(o=>o.id==='motion/freight-tug');
  assert.ok(owner?.count>0);
  // The tug body is rigid. A circle around every projected corner covers
  // arbitrary heading, including the endpoint direction change.
  let radius=0;
  for(let i=owner.start;i<owner.start+owner.count;i++){
    const a=C.envelope(s.packed.subarray(26*i,26*i+26));
    for(const [x,z] of C.corners(a))radius=Math.max(radius,Math.hypot(q.x-x,q.z-z));
  }
  assert.ok(radius+C.PAD<2);
  return radius;
}
function road(){
  const tug=spans(Tug.FREIGHT).map(a=>C.expand(a,2));
  const walk=spans(APPROACH).map(a=>C.expand(a,.35));
  const distance=Math.min(...tug.flatMap(a=>walk.map(b=>Q.gap(a,b))));
  assert.ok(distance>3,'pedestrian approach reaches the old tug');
  // Distinct from the 2m body allowance, test the entire older yard reserve.
  assert.ok(Q.gap(FRAME,Q.FRAME)>=18);
  return {tugRadius:tugRadius(),approachToTug:distance,betweenReserves:Q.gap(FRAME,Q.FRAME)};
}
function ledgers(scene,visit){
  const search=C.expand(OUTER,300);
  const idx=V.indexScene(scene,[LAND,APRON].map(surface=>({surface,bounds:search})));
  const level=X.support(idx);
  assert.ok(C.inside(X.NORTH,FRAME));
  const rows=idx.query(search),added=rows.filter(o=>o.site?.id===OWNER);
  assert.equal(added.length,scene.objects.filter(o=>o.owner===OWNER).length);
  added.forEach(check);
  for(const o of rows)if(o.id!==APRON&&o.site?.id!==OWNER&&o.a[5]+C.PAD>=Y)
    assert.ok(!C.overlap(o.a,FRAME),'old operation in work envelope: '+o.id);
  const allowed=new Set(Scene.PLAYER_SPAWNS.filter(p=>p.siteId===OWNER).map(p=>'entry/'+p.id));
  for(const {id,rect} of V.reservations({bounds:FRAME},Y,idx))
    assert.ok(allowed.has(id)&&C.inside(OUTER,rect),'old reservation: '+id);
  const groups={
    ring:o=>o.site?.id==='metro/road-ring-express',
    pier:o=>o.site?.id==='metro/road-ring-express'&&/\/(?:pier-|viaduct-pier)/.test(o.id),
    rail:o=>o.site?.id==='metro/metro-loop-L1',
    crane:o=>o.id.startsWith('metro/block-port-crane-yard/crane-'),
    stores:o=>o.id.startsWith('metro/block-port-crane-yard/container-stack-'),
    sea:o=>o.id==='metro/city-ground/open-water-2'&&o.v[10]===3&&o.v[17]===0,
    repair:o=>o.site?.id==='port-repair/crane-seven'
  };
  const clearances={};
  for(const [key,filter] of Object.entries(groups)){
    const a=rows.filter(filter).map(o=>({id:o.id,distance:Q.gap(o.a,OUTER)})).sort((a,b)=>a.distance-b.distance)[0];
    assert.ok(a&&a.distance>15&&a.distance<300,'unresolved '+key);
    clearances[key]=a;
  }
  if(visit)visit(idx,level);
  return {level,added:added.length,clearances};
}
function walk(e){
  const s=Fish.SPAWN;assert.equal(e.reset_player(s.x,s.y,s.z,s.yaw,s.pitch),1);
  const p=pedestrian(e);
  const through=[[2765,-1383],[2776,-1383],[2734,-1383],[2754,-1383],[2754,-1427],
    [2754,-1369],[2754,-1383],[2765,-1383],[2765,-1367]];
  const around=[[2740,-1358],[2724,-1358],[2724,-1437],[2789,-1437],[2789,-1358],[2765,-1358]];
  const move=path=>path.forEach(([x,z])=>p.walk(x,z));
  move(APPROACH);
  const approach=p.report();
  move(through);move(around);move(APPROACH.slice(0,-1).reverse());
  const total=p.report();
  assert.ok(total.worstStep<C.PAD&&total.distance>900);
  return {approach,total};
}
// Revisit the actual intersection. Unlike the general conservative search,
// allow ONLY the existing, flat, non-solid 1cm guide paint through here.
// This is a separate positive witness, never a vacancy exemption.
function guide(o){
  const {v,a,id}=o;
  return id.startsWith(OWNER+'/')&&/\/(spine|cross|gate)-print-\d+-\d+$/.test(id)&&
    v[16]===0&&v[17]===0&&v[10]===2&&v[6]===0&&v[24]===0&&v[25]===0&&
    Math.abs(a[4]-Y)<C.PAD&&a[5]<=Y+.013&&
    Math.max(v[3],v[5])<1.12&&Math.min(v[3],v[5])<.042;
}
function crossing(idx,e,level){
  const items=idx.query(FRAME).filter(o=>o.id!==APRON&&o.a[5]+C.PAD>=Y);
  const paint=items.filter(guide),blocks=items.filter(o=>!guide(o)).map(o=>C.expand(o.a,.31+C.PAD));
  const rect=C.witness(OUTER,blocks);
  assert.ok(rect&&C.inside(OUTER,C.expand(rect,.30)),'reassess the old crossing');
  const halo=C.expand(rect,.30);
  for(const [x,z] of C.corners(halo))assert.ok(x<=2767+14*(z+1429)/62);
  const inside=idx.query(halo).filter(o=>o.id!==APRON&&o.a[5]+C.PAD>=Y);
  assert.ok(inside.length&&inside.every(guide),'not purely guide paint');
  const reservations=V.reservations({bounds:halo},Y,idx);
  const overlaps=Object.entries(LANES).filter(([,b])=>C.overlap(b,rect)).map(([name])=>name);
  return {rect,side:Math.min(rect[2]-rect[0],rect[3]-rect[1]),points:X.probe(e,rect,level),
    overlaps,paint:paint.length,inside:inside.length,reservations,shifts:[750,1270].map(m=>traverse(e,m,rect)),
    status:'working-crossing-observed',excludedArea:0};
}
function traverse(e,minutes,rect){
  const game=require('../js/city-shuttle-sail-light').create();
  const live=require('../js/city-shuttle-sail-light-live').create();
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,1.02),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const id=minutes===750?'gate-cloth-shift':'gate-night-light';
  const on=(p,b)=>p.x>b[0]+.26&&p.x<b[2]-.26&&p.z>b[1]+.26&&p.z<b[3]-.26;
  let previous=null,arrival=false,departed=false,stopped=false,points=0;
  const outbound=[0,0],returning=[0,0];
  const dt=.08;
  for(let frame=0;frame<2300;frame++){
    game.update({minutes,time:dt*frame,dt,rain:0});
    const w=game.world();
    live.update(dt,w,null,hooks);
    const p=live.poses(w).find(q=>q.id===id);
    if(!p){assert.ok(!previous,'unexplained disappearance');continue;}
    const d=previous?Math.hypot(previous.x-p.x,previous.z-p.z):0;
    assert.ok(d<.1&&Math.abs(p.y-Y)<.002,'interrupted walk');
    if(!previous)assert.ok(on(p,LANES.entry),'not from gate');
    if(on(p,rect)){
      assert.ok(e.floor_material(p.x,p.z,Y+.7,1.1)===2);
      assert.ok([.31,.74,1.15,1.55].every(h=>hooks.clear(p.x,p.y+h,p.z,.25)));
      if(d>.002&&p.mode==='walk'&&on(previous,rect)){
        const leg=stopped?returning:outbound;
        leg[0]+=d;points++;
        if(on(p,LANES.cross)&&on(p,LANES.spine))leg[1]+=d;
      }
    }
    if(p.realVisit&&p.z<rect[1])arrival=true;
    if(arrival&&p.mode==='walk')stopped=true;
    if(stopped&&on(p,LANES.entry)){departed=true;break;}
    previous=p;
  }
  assert.ok(arrival&&departed&&[outbound,returning].every(([d,c])=>d>10&&c>2),
    'no measured through movement '+id+' '+[outbound,returning]);
  return {minutes,id,points,outbound,returning};
}
function inspect(scene=Scene.build({render:true})){
  const e=loadPhysics(scene);let handoff;
  const old=ledgers(scene,(idx,level)=>{handoff=crossing(idx,e,level);});
  const open=Object.entries(LANES).map(([name,box])=>[name,X.probe(e,C.expand(box,-.35),old.level)]);
  return {worldKey:crypto.createHash('sha256').update(scene.packed).digest('hex'),
    lot:LOT,top:TOP,lanes:LANES,frame:FRAME,old,open,handoff,sight:sight(),road:road(),walk:walk(e),
    limit:'Design clearance only. Neither stationary props nor activity beyond this envelope are inferred.'};
}
module.exports={OWNER,LOT,OUTER,FRAME,LANES,TOP,APPROACH,upper,check,guide,sight,road,ledgers,walk,inspect};
if(require.main===module)console.log(JSON.stringify(inspect(),null,2));
