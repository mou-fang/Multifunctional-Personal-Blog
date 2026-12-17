/* Elevated cross-city link. Reach both ends from a different road with
 * the actual vehicle controller. Run the game collision hooks at each
 * tick, including a traffic snapshot. No simulated pose is interpolated. */
'use strict';
const Streets=require('../js/city-shuttle-streets'),Drive=require('../js/city-shuttle-road-drive');
const Life=require('../js/city-shuttle-life'),Atlas=require('../js/city-shuttle-atlas');
const Express=require('./city-shuttle-express-coverage.cjs'),Width=require('./city-shuttle-corridor-width.cjs');
const {hooks}=require('./city-shuttle-corridor-probes.cjs');
const same=(p,q)=>p.every((x,i)=>Math.abs(x-q[i])<1e-7);
function course(road,ring,graph){
  // Trace only edges belonging to this street. An alternative path via
  // the express ring cannot rescue a missing link.
  const edges=graph.edges.filter(e=>e.road===road);
  const nodes=[...new Set(edges.flatMap(e=>[e.a,e.b]))];
  const ends=[road.points[0],road.points.at(-1)],legs=[];
  for(const [k,end] of ends.entries()){
    const j=ring.points.findIndex(p=>same(p,end));
    const n=nodes.find(n=>same([n.x,n.y,n.z],end));
    if(j<0||!n||n.links.filter(([,e])=>e.road===ring&&graph.edges.includes(e)).length!==2)return null;
    const leg=[];
    let a=end,d=0;
    for(let i=j;d<40;){
      const q=ring.points[i+=k?1:-1];
      if(!q)return null;
      d+=Math.hypot(...q.map((x,m)=>x-a[m]));leg.push(q);a=q;
    }
    legs.push({n,leg,d});
  }
  const open=new Set([legs[0].n]);
  for(const n of open)for(const [q,e] of n.links)
    if(e.road===road&&edges.includes(e))open.add(q);
  if(!open.has(legs[1].n)||open.size!==nodes.length)return null;
  if(!road.points.every(p=>nodes.some(n=>same([n.x,n.y,n.z],p))))return null;
  const points=[...legs[0].leg.reverse(),...road.points,...legs[1].leg];
  return {_path:Streets.segments({points,smoothLane:true}),lead:legs.map(o=>o.d),links:edges.length};
}
function drive(track,road,direction,e,world,link,host){
  const length=track._path.length,lane=direction*road.width/(2*road.lanes);
  const guide=d=>Streets.sample(track,Math.min(length-.01,Math.max(.01,direction>0?d:length-d)),lane);
  const start=guide(4);
  const car={id:'audit-'+road.id,type:'car',paint:'teal',x:start.x,z:start.z,y:start.y+.19,
    yaw:start.yaw+(direction<0?Math.PI:0)};
  const driver=Drive.create([car]),h={...hooks(e),
    traffic:(x,z,y,r,id)=>world.trafficNear(x,z,y,r,id,driver)};
  world.trafficFootprints=null;
  const door={x:car.x+1.62*Math.cos(car.yaw),z:car.z-1.62*Math.sin(car.yaw),y:car.y};
  if(!driver.board(car.id,door,h))return null;
  let v=driver.vehicle(),d=4,tick=0,worst=0,tyres=0,roll=0;
  const points=[],ring=[];
  while(tick<20000){
    const left=length-4-d,goal=guide(d+(left<48?4:12)),old=v.pose;
    const turn=Math.atan2(goal.x-old.x,goal.z-old.z)-old.yaw;
    const err=Math.atan2(Math.sin(turn),Math.cos(turn))+.12*v.speed*Math.sign(v.steering)*Math.log(Math.cos(v.steering));
    const flags=left<=v.speed*v.speed/25.2+.14?32:left<50&&v.speed>9?(v.speed>10?32:0):1;
    v=driver.update(1/60,flags|(err>.002?4:err<-.002?8:0),h);tick++;
    const {x,z,yaw,pitch}=v.pose,delta=Math.hypot(x-old.x,z-old.z);
    if(v.blocked||!(delta<.368))return null;
    d+=delta;
    const p=guide(d);
    d+=direction*Math.max(-.2,Math.min(.2,(x-p.x)*Math.sin(p.yaw)+(z-p.z)*Math.cos(p.yaw)));
    worst=Math.max(worst,Math.hypot(x-p.x,z-p.z));
    const y=e.floor_height(x,z,v.pose.y+.8,2);
    if(!(worst<1.5)||!(Math.abs(y-p.y-.19)<.05)||!(Math.abs(y-v.pose.y-.01)<.002)||
       e.floor_material(x,z,v.pose.y+.8,2)!==11)return null;
    // Recheck the car's actual axle and lateral wheel offsets in
    // addition to the four wheel and body checks inside RoadDrive.
    for(const width of [-1.94*.43,1.94*.43])for(const depth of [-1.46,1.46]){
      const a=x+width*Math.cos(yaw)+depth*Math.sin(yaw),b=z-width*Math.sin(yaw)+depth*Math.cos(yaw);
      const target=y-depth*Math.sin(pitch),h=e.floor_height(a,b,target+.6,2);
      roll=Math.max(roll,Math.abs(h-target));tyres++;
      if(!(roll<.04)||e.floor_material(a,b,target+.6,2)!==11)return null;
    }
    const state={x,y,z,direction,tick};
    if(tick===1||flags===32&&v.speed===0){
      const cap=host.onRoad(state);
      if(!cap||Math.min(d,length-d)>6)return null;
      ring.push(cap);
    }
    if(tick%3===1){
      const support=link.onRoad(state);
      if(support)points.push(support);
    }
    if(flags===32&&v.speed===0)break;
  }
  const exit=driver.leave(h);
  if(tick>=20000||ring.length!==2||v.speed!==0||d<=length-5||v.travel<=length-12||
     !exit||!driver.board(car.id,exit,h))return null;
  return {points,summary:{direction,diagnostic:car.id,tick,distance:v.travel,worst,tyres,roll,ring}};
}
function graph(){
  const registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads('city',Streets.ROADS);
  return registry.graph('drive');
}
function proof(catalogue,prior,getEngine){
  const item=Width.match(catalogue,prior);
  if(!item||item.road.id!=='north-link')return prior;
  const reject=proof=>({...prior,proof});
  const ring=catalogue.get('ring-express');
  if(!ring||!ring.road.closed||!item.counts.faces||!item.counts.girders)
    return reject('missing-north-structure');
  const road=item.road,track=course(road,ring.road,graph());
  if(!track)return reject('unlinked-north-fork');
  const link=Express.surfaces(item),host=Express.surfaces(ring);
  if(!link||!host)return reject('unverified-north-surfaces');
  const world=new Life.World(),runs=[],guards=[];
  for(const direction of [-1,1]){
    const q=drive(track,road,direction,getEngine(),world,link,host);
    if(!q)return reject('unverified-north-driving:'+direction);
    runs.push(q.summary);guards.push(...q.points);
  }
  const cert=Width.certificate(link.parts,guards);
  if(!cert?.traffic||!runs.every(t=>cert.traffic.some(p=>p.direction===t.direction)))
    return reject('unresolved-north-edges');
  return {domain:prior.domain,state:'scanned',proof:'link-drive-or-exterior',emptyRects:[],
    claim:'own-carriageway-layer-only',road:road.id,indices:item.objects.map(o=>o.index),
    counts:item.counts,connections:track.links,runs,cert};
}
module.exports={course,drive,graph,proof};
