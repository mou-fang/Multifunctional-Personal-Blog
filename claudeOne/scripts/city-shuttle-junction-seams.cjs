/* Offline junction inspection. Do not call a missing arm a drive lane, or
 * replace an overlapping pedestrian apron with asphalt in the audit. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const Roads=require('./city-shuttle-road-coverage.cjs'),{loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const Drive=require('../js/city-shuttle-road-drive'),{hooks,pedestrian}=require('./city-shuttle-corridor-probes.cjs');
const TRIM=.25,EPS=.003;
const OFFSETS=[-.042,-.005,-.003,-.002,-.001,-.000125,-.00003,0,.00003,.000125,.001,.002,.003,.005,.042];
const point=(a,u,t)=>a.axis==='x'?[a.x+u*a.sign,a.z+t]:[a.x+t,a.z+u*a.sign];
const expected=(a,u)=>.27+Math.max(0,Math.min(.14,(a.outer-u)*.028));
function catalogue(scene){
  const rows=[],roads=Streets.ROADS.filter(r=>r.lanes>0),slabs=[];
  const get=i=>scene.packed.subarray(i*26,i*26+26);
  for(const s of scene.sites.filter(s=>s.kind==='road')){
    const road=roads.find(r=>r.id===s.roadId);
    if(!road)continue;
    for(let i=s.start;i<s.start+s.count;i++){
      if(!scene.objects[i].id.startsWith(s.id+'/surface-'))continue;
      const v=get(i);
      if(v[17]===1&&v[16]===0&&v[10]===11&&v[24]===0&&v[25]===0)slabs.push({v,i,road});
    }
  }
  for(const j of Streets.JUNCTIONS){
    const s=scene.sites.find(s=>s.kind==='junction'&&s.junctionId===j.id);
    assert.ok(s&&s.id==='metro/junction-'+j.id);
    const parts=new Map();
    for(let i=s.start;i<s.start+s.count;i++)parts.set(scene.objects[i].id.slice(s.id.length+1),i);
    const table=parts.get('raised-crossing-table'),top=get(table);
    const solid=v=>v[17]===1&&v[16]===0&&v[10]===11;
    assert.ok(solid(top)&&[j.x,.34,j.z,j.width/2+3.5,.07,j.width/2+3.5,0].every((n,i)=>Math.fround(n)===top[i]));
    for(const axis of ['x','z'])for(const sign of [-1,1]){
      const along=axis==='x',prefix=along?'east-west':'north-south';
      const ramp=parts.get(prefix+'-approach-'+sign),v=get(ramp),centre=j.width/2+6;
      const a={id:j.id,x:j.x,z:j.z,axis,sign,table,ramp,inner:top[3],outer:j.width/2+8.5};
      const [x,z]=point(a,centre,0);
      const theta=along?-sign*v[25]:sign*v[24],run=v[along?3:5],half=v[along?5:3];
      assert.ok(solid(v)&&v[6]===0&&v[along?24:25]===0&&theta===Math.fround(.028));
      assert.ok([x,.27,z,run,.07,half].every((n,i)=>v[[0,1,2,along?3:5,4,along?5:3][i]]===Math.fround(n)));
      assert.equal(half,j.width/2);
      // Project the exact rotated top, not the nominal 5m footprint.
      const t=centre+v[4]*Math.sin(theta),span=run*Math.cos(theta);
      a.overlap=a.inner-(t-span);a.run=run*2;
      const hosts=slabs.filter(o=>Math.abs((along?Math.sin:Math.cos)(o.v[6]))>.99999&&
        Math.abs((Roads.topAt(o.v,x,z)??-10)-.27)<.001);
      if(hosts.length){
        assert.equal(new Set(hosts.map(o=>o.road)).size,1,j.id+' ambiguous driving arm');
        const {v:deck,i,road}=hosts[0];
        a.road=road.id;a.slab=i;a.half=Math.min(half,deck[3]);a.limit=a.half-TRIM;
        // The cross street may be split into several straight tangencies
        // at the junction. Certify the entire interval with a union of
        // actual full-width convex rectangles, not a single midpoint.
        const first=a.inner-TRIM,last=a.outer+TRIM;
        const spans=[];
        for(const o of slabs.filter(o=>o.road===road)){
          const mid=(o.v[along?0:2]-a[axis])*sign;
          const lo=Math.max(first,mid-o.v[5]+.01),hi=Math.min(last,mid+o.v[5]-.01);
          if(lo>=hi)continue;
          if(![lo,hi].every(u=>[-a.limit,a.limit].every(t=>
            Math.abs((Roads.topAt(o.v,...point(a,u,t))??-10)-.27)<.001)))continue;
          spans.push({index:o.i,lo,hi});
        }
        a.slices=spans.sort((l,r)=>l.lo-r.lo);
        let cursor=first;
        for(const s of a.slices)if(s.lo<=cursor)cursor=Math.max(cursor,s.hi);
        assert.ok(cursor>=last,j.id+' missing physical approach '+axis+sign);
      }
      rows.push(a);
    }
  }
  return rows;
}
function sweep(a,e){
  assert.ok(a.road);
  const stats={samples:0,drops:0,voids:0,above:0,covered:0,worst:0};
  const evidence={},exposed=new Set();
  for(const edge of ['inner','outer'])for(const offset of OFFSETS)for(let i=-a.limit*4;i<=a.limit*4;i++){
    const u=a[edge]+offset,t=i/4,[x,z]=point(a,u,t),goal=expected(a,u);
    for(const start of [.9,1.1]){
      const y=e.floor_height(x,z,start,1.6),material=e.floor_material(x,z,start,1.6);
      assert.ok(Number.isFinite(y));
      stats.samples++;
      const diff=goal-y;
      const code=diff>EPS?'drops':diff< -EPS?'above':material!==11?'covered':null;
      if(code){
        stats[code]++;
        if(code==='drops'){
          if(y<.26)stats.voids++;
          if(edge==='inner'&&diff>.139)exposed.add(t);
        }
        evidence[code]??={edge,offset,x,z,start,y,material,goal};
      }
      stats.worst=Math.max(stats.worst,diff);
    }
  }
  stats.exposedLanes=exposed.size;
  return {stats,evidence};
}
function driver(a,e,direction,lip=false,short=false){
  const outward=direction>0,sign=direction*a.sign,dt=1/120;
  // One genuine throttle step from rest is exactly v' * dt / 2. Aim
  // the first centre probe at the join instead of trusting a lucky FPS.
  const u=lip?a.inner-4.6*dt*dt/2:outward?a.inner-5:a.outer+5;
  const lane=Math.min(3.25,a.half*.45)*(outward?1:-1);
  const [x,z]=point(a,u,lane),yaw=a.axis==='x'?sign*Math.PI/2:sign>0?0:Math.PI;
  const y=e.floor_height(x,z,1,1.6);
  const car={id:'seam-test',type:'car',paint:'teal',x,y,z,yaw},drive=Drive.create([car]),h=hooks(e);
  const entry={x:x+1.62*Math.cos(yaw),z:z-1.62*Math.sin(yaw),y};
  if(!drive.board(car.id,entry,h))return {failure:'boarding',x,z};
  if(lip){
    const v=drive.update(dt,1,h);
    const [tx,tz]=point(a,a.inner,lane);
    const atEdge=Math.fround(v.pose.x)===Math.fround(tx)&&Math.fround(v.pose.z)===Math.fround(tz);
    return {atEdge,blocked:v.blocked,x:tx,z:tz,y:v.pose.y+.01,
      floor:e.floor_height(tx,tz,1,1.6),material:e.floor_material(tx,tz,1,1.6)};
  }
  let v=drive.vehicle(),wheels=0,ticks=0,maxStep=0,raised=0,apex=0;
  // Traverse the high lip with both axles, brake, then back over it.
  // This isolates the 2.94 mm seam from any old obstruction farther on.
  if(short){
    assert.ok(outward);
    for(const reverse of [false,true]){
      const goal=reverse?2*apex:6.72;
      let stopping=false;
      while(ticks++<900){
        if(goal-v.travel<v.speed*v.speed/25.2+.03)stopping=true;
        const last=v.pose;
        v=drive.update(1/60,stopping?32:reverse?130:129,h);
        if(v.blocked)return {failure:'high-lip',ticks,x:v.pose.x,z:v.pose.z};
        maxStep=Math.max(maxStep,Math.abs(v.pose.y-last.y));
        if(stopping&&v.speed===0)break;
      }
      if(ticks>=900||v.speed||Math.abs(v.travel-goal)>.11)return {failure:'lip-braking',ticks,travel:v.travel};
      if(!reverse)apex=v.travel;
    }
    const exit=drive.leave(h);
    if(!exit||!drive.board(car.id,exit,h))return {failure:'lip-exit'};
    return {apex,rearPastSeam:apex-5-1.46,distance:v.travel,maxStep,ticks};
  }
  while(ticks++<600){
    const braking=15-v.travel<v.speed*v.speed/25.2+.08;
    const before=v.pose;
    v=drive.update(1/60,braking?32:v.speed<5?1:0,h);
    if(v.blocked)return {failure:'body',ticks,x:v.pose.x,z:v.pose.z};
    maxStep=Math.max(maxStep,Math.abs(v.pose.y-before.y));
    for(const side of [-.43,.43])for(const d of [-1.46,1.46]){
      const px=v.pose.x+Math.cos(yaw)*v.width*side+Math.sin(yaw)*d;
      const pz=v.pose.z-Math.sin(yaw)*v.width*side+Math.cos(yaw)*d;
      const h=e.floor_height(px,pz,1,1.6),m=e.floor_material(px,pz,1,1.6);
      if(h<.26||h>.42||![2,11].includes(m))return {failure:'wheel',x:px,z:pz,h,m};
      if(m===2)raised++;
      wheels++;
    }
    if(braking&&v.speed===0)break;
  }
  if(v.speed||Math.abs(v.travel-15)>.2)return {failure:'braking',distance:v.travel};
  const exit=drive.leave(h);
  if(!exit||!drive.board(car.id,exit,h))return {failure:'door',exit};
  return {direction,wheels,ticks,maxStep,raised,distance:v.travel};
}
function walk(a,e,sign,offset=7.25){
  const side=Math.min(a.limit-1,offset)*sign;
  const [x,z]=point(a,a.inner-3,side),[u,w]=point(a,a.outer+3,side);
  if(!e.reset_player(x,e.floor_height(x,z,1,1.6),z,Math.atan2(u-x,z-w),0))return {failure:'entry'};
  const person=pedestrian(e);
  try{person.walk(u,w);person.walk(x,z);}
  catch(error){return {failure:error.message,x:person.pose[0],z:person.pose[2]};}
  return {sign,...person.report()};
}
function replay(a,e){
  return {lip:driver(a,e,1,true),roundTrip:driver(a,e,1,false,true),drives:[-1,1].map(d=>driver(a,e,d)),walks:[-1,1].map(d=>walk(a,e,d))};
}
function survey(scene=Scene.build({render:true}),e=loadPhysics(scene)){
  assert.equal(scene.packed.length,scene.objects.length*26);
  const worldKey=crypto.createHash('sha256').update(scene.packed).digest('hex');
  const arms=catalogue(scene).map(a=>a.road?{...a,...sweep(a,e),...replay(a,e)}:a);
  const total={};
  for(const a of arms.filter(a=>a.road))for(const [k,n] of Object.entries(a.stats))
    total[k]=k==='worst'?Math.max(total[k]||0,n):(total[k]||0)+n;
  return {worldKey,trim:TRIM,tolerance:EPS,offsets:OFFSETS,total,arms};
}
module.exports={TRIM,EPS,OFFSETS,point,expected,catalogue,sweep,driver,walk,replay,survey};
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.length&&(args.length!==2||args[0]!=='--out'))throw Error('Usage: node scripts/city-shuttle-junction-seams.cjs [--out evidence.json]');
  const p=survey(),driving=p.arms.filter(o=>o.road);
  if(args.length)fs.writeFileSync(args[1],JSON.stringify(p,null,2)+'\n');
  console.log(JSON.stringify({worldKey:p.worldKey,driving:driving.length,other:p.arms.length-driving.length,...p.total,
    failedDrive:driving.flatMap(o=>o.drives).filter(d=>d.failure).length,
    failedWalk:driving.flatMap(o=>o.walks).filter(d=>d.failure).length,
    stoppedAtLip:driving.filter(o=>o.lip.blocked).length,
    failed:driving.filter(o=>o.stats.drops).map(o=>[o.id,o.axis,o.sign,o.stats.drops])}));
}
