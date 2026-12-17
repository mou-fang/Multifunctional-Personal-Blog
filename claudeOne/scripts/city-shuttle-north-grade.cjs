/* Native checks of the two elevated routes' eastern merge. No traffic
 * interpolation: the test car advances on W and then brakes from speed.
 * Geometry is audited independently of transient congestion. */
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const Streets=require('../js/city-shuttle-streets'),Scene=require('../js/city-shuttle-scene');
const Drive=require('../js/city-shuttle-road-drive'),{hooks}=require('./city-shuttle-corridor-probes.cjs');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const ring=Streets.ROADS.find(r=>r.id==='ring-express'),link=Streets.ROADS.find(r=>r.id==='north-link');
const lanes=[.5,2.5,3.25,4,5.5,6.5,7.5,9.75,11.25];
const hash=a=>crypto.createHash('sha256').update(a).digest('hex');
function run(e,side,direction){
  const lane=side*direction,d=Streets.segments(link).length-(direction>0?214:67),p=Streets.sample(link,d,lane);
  const car={id:'merge-probe',type:'car',paint:'teal',x:p.x,z:p.z,y:p.y+.19,yaw:p.yaw+(direction>0?0:Math.PI)};
  const driver=Drive.create([car]),h=hooks(e),clear=h.clear;
  const fail=(why,o={})=>({lane,failure:why,...o});
  const enter={x:car.x+1.62*Math.cos(car.yaw),y:car.y,z:car.z-1.62*Math.sin(car.yaw)};
  if(!driver.board(car.id,enter,h))return fail('board');
  let contact=null;
  h.clear=(x,y,z,r)=>{
    const ok=clear(x,y,z,r);
    if(!ok&&!contact)contact={x,y,z,r,floor:e.floor_height(x,z,y+.6,2)};
    return ok;
  };
  let v=driver.vehicle(),ticks=0,wheels=0,worst=0;
  while(ticks++<1700){
    const braking=147-v.travel<v.speed*v.speed/25.2+.1;
    v=driver.update(1/60,braking?32:v.speed<8?1:0,h);
    const {x,z}=v.pose;
    if(v.blocked)return fail('blocked',{x,z,ticks,contact});
    for(const width of [-.8342,.8342])for(const depth of [-1.46,1.46]){
      const a=x+width*Math.cos(car.yaw)+depth*Math.sin(car.yaw);
      const b=z-width*Math.sin(car.yaw)+depth*Math.cos(car.yaw);
      const floor=e.floor_height(a,b,25,2);
      if(e.floor_material(a,b,25,2)!==11||!Number.isFinite(floor))return fail('unsupported',{x,z,ticks});
      wheels++;worst=Math.max(worst,Math.abs(floor-24.19));
    }
    if(braking&&v.speed===0)break;
  }
  const exit=driver.leave(h);
  if(ticks>=1700||Math.abs(v.travel-147)>.2||!exit||!driver.board(car.id,exit,h))return fail('return');
  return {lane,ticks,wheels,worst,travel:v.travel};
}
function rake(e){
  const last=Streets.segments(link).segments.at(-1);
  let probes=0,raised=0,unsupported=0,highest=0;
  for(let i=0;i<=1500;i++)for(let j=-52;j<=52;j++){
    const {x,z}=Streets.sample(link,last.start+last.length-215+i*.1,j*.249);
    const h=e.floor_height(x,z,25,2);
    probes++;
    if(!Number.isFinite(h)||e.floor_material(x,z,25,2)!==11||h<24.188)unsupported++;
    if(h>24.192)raised++;
    highest=Math.max(highest,h-24.19);
  }
  return {probes,raised,unsupported,highest};
}
function joins(e){
  const segments=Streets.segments(ring).segments;
  let probes=0,worst=0,maxStep=0,failed=0;
  for(const s of segments){
    if(!(s.a[0]>2300&&s.a[0]<2440&&s.a[2]<-2390))continue;
    for(let k=-72;k<=72;k++){
      let previous;
      for(const offset of [-.01,-.005,-.001,-.000125,0,.000125,.001,.005,.01]){
        const {x,z,y}=Streets.sample(ring,s.start+offset,k*.249);
        const h=e.floor_height(x,z,y+.8,2);
        if(!Number.isFinite(h)||e.floor_material(x,z,y+.8,2)!==11||Math.abs(h-y-.19)>.002)failed++;
        if(previous!==undefined)maxStep=Math.max(maxStep,Math.abs(h-previous));
        previous=h;probes++;worst=Math.max(worst,Math.abs(h-y-.19));
      }
    }
  }
  return {probes,failed,maxStep,worst};
}
// Recover the two endpoints of the actual float32 beam/box. Paint marks
// are keyed by distance, unlike parapets keyed by segment and side.
function fittings(scene){
  const survey={_path:Streets.segments(ring)},segments=survey._path.segments;
  const site=scene.sites.find(s=>s.roadId===ring.id&&s.kind==='road');
  const stats={rails:0,rims:0,medians:0,paint:0,lights:0,checks:0,worst:0};
  function measure(p,q){
    stats.worst=Math.max(stats.worst,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]));
    stats.checks++;
  }
  for(let i=site.start;i<site.start+site.count;i++){
    const id=scene.objects[i].id.slice(site.id.length+1),v=scene.packed.subarray(i*26,i*26+26);
    const rail=/^(guardrail|curb)-(\d+)-(-?1)-\d+$/.exec(id);
    const wall=/^central-barrier-(\d+)-\d+$/.exec(id);
    const paint=/^lane-line-(\d+)-(\d+)$/.exec(id),light=/^lamp-post-(\d+)$/.exec(id);
    if(light){
      const p=Streets.sample(survey,+light[1],ring.width/2+1.1);
      measure(v,[p.x,p.y+4.8,p.z]);stats.lights++;
      continue;
    }
    if(!rail&&!wall&&!paint)continue;
    const cylinder=paint||rail?.[1]==='guardrail';
    if(v[16]!== (cylinder?2:0)||v[17]!== (paint?0:1))throw Error('wrong fixture: '+id);
    const r=cylinder?v[4]:v[5]-.0325,t=cylinder?v[24]:v[24]+Math.PI/2;
    const d=[Math.sin(v[6])*Math.sin(t),Math.cos(t),Math.cos(v[6])*Math.sin(t)];
    const ends=[-r,r].map(a=>d.map((n,k)=>v[k]+a*n));
    if(paint){
      stats.paint++;
      const s=(+paint[1]/ring.lanes-.5)*ring.width,start=+paint[2];
      for(const [j,u] of [start,Math.min(start+19*3/7,survey._path.length-.1)].entries()){
        const p=Streets.sample(survey,u,s);measure(ends[j],[p.x,p.y+.25,p.z]);
      }
      continue;
    }
    const h=cylinder?1.25:.64,side=rail?+rail[3]*ring.width/2:0;
    const seg=segments[rail?+rail[2]:+wall[1]];
    const at=(p,n)=>[p[0]+n.x*side,p[1]+h,p[2]+n.z*side];
    const a=at(seg.a,seg.incoming),b=at(seg.b,seg.outgoing);
    const delta=b.map((x,k)=>x-a[k]),span=delta.reduce((s,n)=>s+n*n,0);
    for(const u of ends){
      const t=Math.max(0,Math.min(1,delta.reduce((s,x,k)=>s+x*(u[k]-a[k]),0)/span));
      measure(u,delta.map((n,k)=>a[k]+t*n));
    }
    if(wall)stats.medians++;else if(cylinder)stats.rails++;else stats.rims++;
  }
  return stats;
}
function survey(scene=Scene.build({render:true}),e=loadPhysics(scene)){
  return {worldKey:hash(scene.packed),fittings:fittings(scene),rake:rake(e),joins:joins(e),
    drives:lanes.flatMap(lane=>[run(e,lane,1),run(e,lane,-1)])};
}
module.exports={fittings,lanes,run,rake,joins,survey};
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.length&&(args.length!==2||args[0]!=='--out'))throw Error('Usage: node scripts/city-shuttle-north-grade.cjs [--out evidence.json]');
  const q=survey(),failures=q.drives.filter(t=>t.failure);
  if(args.length)fs.writeFileSync(args[1],JSON.stringify(q,null,2)+'\n');
  console.log(JSON.stringify({worldKey:q.worldKey,fittings:q.fittings,rake:q.rake,joins:q.joins,drives:q.drives.length,
    wheels:q.drives.reduce((n,t)=>n+(t.wheels||0),0),failed:failures.map(t=>t.lane),first:failures[0]}));
}
