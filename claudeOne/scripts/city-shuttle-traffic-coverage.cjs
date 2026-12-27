/* A physical road is not necessarily used. Restrict traffic witnesses to
 * live, closed, both-direction bus circuits with native clearance checks. */
'use strict';
const Life=require('../js/city-shuttle-life'),Streets=require('../js/city-shuttle-streets');
const {BOARDABLE}=require('../js/city-shuttle-actors');
const Width=require('./city-shuttle-corridor-width.cjs'),Roads=require('./city-shuttle-road-coverage.cjs');
const bindings=new Map([['rain-west-detour','rain-avenue'],['woodland-east-link','woodland-bus'],
  ['woodland-return','woodland-bus'],['woodland-west-link','woodland-bus'],
  ['wetland-east-link','waterfront'],['port-waterfront','port-shift']]);
const eligible=r=>bindings.has(r.id);
const same=(a,b)=>a.every((x,i)=>x===b[i]);
function linked(road,circuit){
  if(!circuit||!road.lanes||!circuit.bus||road.points.length>circuit.points.length)return false;
  const p=circuit.points;
  return p.some((a,k)=>same(a,road.points[0])&&[-1,1].some(d=>
    road.points.every((q,i)=>same(q,p[(k+i*d+p.length)%p.length]))));
}
function wheelProbe(e,r,d,axles={track:1.15,frontAxle:4.3,rearAxle:-4.3}){
  const p=Streets.sample(r,d,r.lane),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  if(e.static_space_clear(p.x,p.y+1.5,p.z,.9)!==1)return null;
  let worst=0,allRoad=true;
  for(const side of [-axles.track,axles.track])for(const along of [axles.frontAxle,axles.rearAxle]){
    const x=p.x+side*c+along*s*Math.cos(p.pitch),z=p.z-side*s+along*c*Math.cos(p.pitch);
    const y=p.y+.19-along*Math.sin(p.pitch);
    const actual=e.floor_height(x,z,y+.6,2),m=e.floor_material(x,z,y+.6,2);
    if(!Number.isFinite(actual)||![2,5,11].includes(m)||Math.abs(actual-y)>=.16||
       e.static_space_clear(x,y+1.4,z,.1)!==1)return null;
    if(m!==11||Math.abs(actual-y)>=.01)allRoad=false;
    worst=Math.max(worst,Math.abs(actual-y));
  }
  return {p,worst,allRoad};
}
function drive(world,id,e){
  const journeys=[],spots=[];
  for(const direction of [-1,1]){
    const r=world.routes.find(r=>r.id===id+'-'+direction);
    const bus=world.vehicles.find(v=>v.route===r&&v.spec.type==='bus'&&v.speed>0);
    if(!r?.closed||!(r._path?.length>0)||!bus)return null;
    const trip={route:r.id,vehicle:bus.id,length:r._path.length,samples:0,tyres:0,maxError:0};
    // A native bus can stay supported on intersecting pavement. Do not
    // let that become affirmative evidence for a bend on the host road.
    const strict=id==='waterfront'||id==='port-shift';
    if(strict)trip.supportOnly=0;
    for(let d=.125;d<r._path.length-.01;d+=.5){
      const state=wheelProbe(e,r,d,strict?BOARDABLE:undefined);
      if(!state)return null;
      trip.samples++;trip.tyres+=4;trip.maxError=Math.max(trip.maxError,state.worst);
      if(strict&&!state.allRoad){trip.supportOnly++;continue;}
      const {x,y,z}=state.p;
      if(e.floor_material(x,z,y+.79,2)!==11)continue;
      const h=e.floor_height(x,z,y+.79,2);
      if(!Number.isFinite(h)||Math.abs(h-y-.19)>.04)continue;
      spots.push({route:r.id,d,x,z,y:h});
    }
    journeys.push(trip);
  }
  return {journeys,spots};
}
function onSurface(v,p){
  if(v[17]!==1||v[10]!==11||v[25]!==0)return false;
  if(v[16]===0){
    const y=Roads.topAt(v,p.x,p.z);
    return y!==null&&Math.abs(y-p.y)<.002;
  }
  return v[16]===2&&v[24]===0&&v[23]===1&&Math.abs(v[1]+v[4]-p.y)<.002&&
    Math.hypot(p.x-v[0],p.z-v[2])<Math.min(v[3],v[5])-.02;
}
function marketCross(scene){
  // The authored market crossing is 10 mm above the rain detour.
  // Do not simply enlarge the tolerance on every bridge and crossing.
  const index=scene.objects.findIndex(o=>o.id==='streets/market-cross'&&o.owner==='streets');
  if(index<0)return null;
  const v=scene.packed.subarray(26*index,26*index+26);
  if(v[16]!==0||v[17]!==1||v[10]!==11||v[24]!==0||v[25]!==0||
    ![-105,.05,-73,325.5,.19,12,0].every((x,i)=>v[i]===Math.fround(x)))return null;
  return {index,v};
}
function activeProof(item,prior,track,market){
  const r=prior.domain;
  if(!track)return {...prior,proof:'unverified-active-route'};
  const points=[];
  for(const p of track.spots){
    const [x,z,u,w]=r.bounds;
    if(p.x<x||p.z<z||p.x>u||p.z>w)continue;
    const found=item.objects.find(o=>onSurface(o.v,p));
    if(found)points.push({...p,index:found.index});
    else if(market&&item.road.id==='rain-west-detour'&&onSurface(market.v,p)){
      const own=item.objects.find(o=>onSurface(o.v,{...p,y:p.y-.01}));
      if(own)points.push({...p,index:own.index,overlap:market.index});
    }
  }
  if(!track.journeys.every(t=>points.some(p=>p.route===t.route)))return {...prior,proof:'incomplete-directions'};
  const cert=Width.certificate(item.objects.map(o=>Width.projection(o.v)),points);
  if(!cert?.traffic?.length)return {...prior,proof:'unresolved-intersection'};
  if(track.journeys.some(t=>t.supportOnly!==undefined&&!cert.traffic.some(p=>p.route===t.route)))
    return {...prior,proof:'one-sided-coach-evidence'};
  return {domain:r,state:'scanned',proof:'active-route-or-exterior',emptyRects:[],
    claim:'own-carriageway-layer-only',road:item.road.id,indices:item.objects.map(o=>o.index),
    counts:item.counts,journeys:track.journeys,cert};
}
function verifier(scene,getEngine){
  let world;
  const cache=new Map(),market=marketCross(scene);
  return (catalogue,prior)=>{
    const item=Width.match(catalogue,prior);
    if(!item||!eligible(item.road))return prior;
    const id=bindings.get(item.road.id),circuit=Life.CIRCUITS.find(c=>c.id===id);
    if(!linked(item.road,circuit))return {...prior,proof:'unlinked-traffic'};
    if(!cache.has(id))cache.set(id,drive(world??=new Life.World(),id,getEngine()));
    return activeProof(item,prior,cache.get(id),market);
  };
}
module.exports={eligible,linked,wheelProbe,drive,onSurface,marketCross,verifier};
