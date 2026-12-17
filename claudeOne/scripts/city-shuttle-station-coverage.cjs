/* Station streets have 4 m angled aprons. Keep these physical asphalt
 * triangles in the union even on nominally 14 m roads. Use only points
 * achieved by the real vehicle controller, not ideal guide coordinates. */
'use strict';
const Atlas=require('../js/city-shuttle-atlas'),Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life'),Drive=require('../js/city-shuttle-road-drive');
const Width=require('./city-shuttle-corridor-width.cjs'),Traffic=require('./city-shuttle-traffic-coverage.cjs');
const Parking=require('./city-shuttle-station-parking.cjs');
function eligible(r){return !!r.station?.stop;}
function connected(graph,r,e){
  const host=Streets.ROADS.find(a=>a.id===r.station.host);
  if(!host?.lanes||!graph.edges.some(e=>e.road===host)||
     graph.edges.filter(e=>e.road===r).length<r.points.length-1)return null;
  const [x,y,z]=r.points.at(-1),target=Streets.sample(r,4,0),length=Streets.segments(r).length,links=[];
  for(const side of [-1,1]){
    const route=graph.route({x:x+side*23,y,z},target);
    if(!route||Math.abs(route.lengthTotal-length-11)>16||
       !route.points.some(p=>p.x===x&&p.z===z))return null;
    links.push(route.lengthTotal);
  }
  // The two directions must also be physically open. Check the whole
  // join sampled across both arms, including the original sidewalk line.
  let probes=0;
  for(let i=-115;i<=115;i++)for(const dz of [-12,-9,-4.4,0,4.4,9,12]){
    const a=x+i*.2,b=z+dz,h=e.floor_height(a,b,1,1.6);
    if(!(Math.abs(h-.27)<.014)||e.floor_material(a,b,1,1.6)!==11||
       !e.static_space_clear(a,h+.85,b,.42))return null;
    probes++;
  }
  return {host:host.id,links,probes};
}
// Only explicitly intersected tables can raise a street above its own
// deck. Other overlapping surfaces must still fail the ordinary check.
function profiles(r){
  return Streets.JUNCTIONS.filter(j=>r.aprons?.some(([x,z])=>x===j.x&&z===j.z));
}
function pavement(tables,x,z,y){
  for(const j of tables){
    const a=Math.abs(x-j.x),b=Math.abs(z-j.z),h=j.width/2,d=Math.max(a,b);
    if(d<=h+3.5)return Math.abs(y-.41)<.002;
    if(Math.min(a,b)<h&&d<=h+8.5)return Math.abs(y-.27-.028*(h+8.5-d))<.002;
  }
  return Math.abs(y-.27)<.014;
}
function drive(r,direction,e,world){
  const tables=profiles(r);
  const length=Streets.segments(r).length,lane=direction*r.width*.25;
  const maxTicks=Math.max(3500,Math.ceil(length*18));
  const guide=d=>Streets.sample(r,Math.min(length-.01,Math.max(.01,direction>0?d:length-d)),lane);
  const p=guide(3);
  // A labelled diagnostic car, never an extra entry in Life.PARKED.
  const car={id:'audit-'+r.id,type:'car',paint:'teal',x:p.x,y:.27,z:p.z,
    yaw:p.yaw+(direction<0?Math.PI:0)};
  const driver=Drive.create([car]);
  const h={...Parking.hooks(e),traffic:(x,z,y,rad,id)=>world.trafficNear(x,z,y,rad,id,driver)};
  world.trafficFootprints=null;
  const entry={x:p.x+1.62*Math.cos(car.yaw),y:.27,z:p.z-1.62*Math.sin(car.yaw)};
  if(!driver.board(car.id,entry,h))return null;
  const spots=[];
  let v=driver.vehicle(),d=3,worst=0,tick=0;
  while(tick<maxTicks){
    const remain=length-3-d,target=guide(d+4),last=v.pose;
    const raw=Math.atan2(target.x-last.x,target.z-last.z)-last.yaw;
    const turn=Math.atan2(Math.sin(raw),Math.cos(raw));
    const steer=turn>.003?4:turn<-.003?8:0;
    const throttle=remain<=v.speed**2/25.2+.16?32:v.speed>8?v.speed>9?32:0:1;
    v=driver.update(1/60,steer|throttle,h);tick++;
    const {x,z}=v.pose,delta=Math.hypot(x-last.x,z-last.z);
    if(v.blocked||!(delta<.16))return null;
    d+=delta;
    const q=guide(d),ex=x-q.x,ez=z-q.z;
    d+=direction*Math.max(-.2,Math.min(.2,ex*Math.sin(q.yaw)+ez*Math.cos(q.yaw)));
    worst=Math.max(worst,Math.hypot(ex,ez));
    const y=e.floor_height(x,z,1,1.6);
    if(worst>1.54||e.floor_material(x,z,1,1.6)!==11||!pavement(tables,x,z,y)||
       !e.static_space_clear(x,y+.85,z,.42))return null;
    if(tick%3===1)spots.push({direction,tick,x,z,y});
    if(throttle===32&&v.speed===0)break;
  }
  const exit=driver.leave(h);
  if(tick>=maxTicks||v.speed!==0||d<=length-4||v.travel<=length-12||!exit||!driver.board(car.id,exit,h))return null;
  return {summary:{direction,diagnostic:car.id,ticks:tick,distance:v.travel,maxOffset:worst,entry,exit},spots};
}
function approach(item,prior,e,world,graph,parked){
  const {road}=item,r=prior.domain;
  const unknown=proof=>({...prior,proof});
  const hosts=connected(graph,road,e);
  if(!hosts||!item.counts.aprons||parked.length!==road.station.stop.cars.length||!parked.length||
     !parked.every((p,i)=>p.id===road.station.stop.cars[i].id&&p.road===road.id))
    return unknown('station-not-connected');
  const points=[],runs=[];
  for(const direction of [-1,1]){
    const trip=drive(road,direction,e,world);
    if(!trip)return unknown('station-drive-failed:'+direction);
    runs.push(trip.summary);
    for(const p of trip.spots){
      const face=item.objects.find(o=>Traffic.onSurface(o.v,p));
      if(face)points.push({...p,index:face.index});
    }
  }
  if(!runs.every(v=>points.some(p=>p.direction===v.direction)))return unknown('station-drive-unsupported');
  const cert=Width.certificate(item.objects.map(o=>Width.projection(o.v)),points);
  if(!cert?.traffic?.length)return unknown('unresolved-station-apron');
  return {domain:r,state:'scanned',proof:'station-drive-or-exterior',emptyRects:[],
    claim:'own-carriageway-layer-only',road:road.id,indices:item.objects.map(o=>o.index),counts:item.counts,
    hosts,runs,parked,cert};
}
function verifier(scene,getEngine){
  let graph,world,records;
  return (catalogue,prior)=>{
    const item=Width.match(catalogue,prior);
    if(!item||!eligible(item.road))return prior;
    if(!graph){
      const registry=new Atlas.WorldMetadataRegistry();
      registry.setRoads('city',Streets.ROADS);graph=registry.graph('drive');
      world=new Life.World();records=Parking.survey(scene,getEngine()).records;
    }
    return approach(item,prior,getEngine(),world,graph,records.filter(o=>o.road===item.road.id));
  };
}
module.exports={profiles,pavement,eligible,connected,drive,approach,verifier};
