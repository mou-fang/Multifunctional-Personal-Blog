/* Offline, one highway's top layer only. All graded bearings, underdecks,
 * the entire flared cape apron and both live traffic directions are kept. */
'use strict';
const Life=require('../js/city-shuttle-life'),Streets=require('../js/city-shuttle-streets');
const Actors=require('../js/city-shuttle-actors'),G=require('../js/city-shuttle-geometry');
const Width=require('./city-shuttle-corridor-width.cjs'),Flow=require('./city-shuttle-traffic-coverage.cjs');
const {lap}=require('./city-shuttle-ring-lap.cjs');
function skin(v,p){
  if(v[16]!==3||v[17]!==1||v[12]!==11)return false;
  const a=v[3]-v[0],b=v[5]-v[2],c=v[6]-v[0],d=v[8]-v[2],x=p.x-v[0],z=p.z-v[2];
  const det=a*d-b*c;
  if(!det)return false;
  const u=(x*d-z*c)/det,w=(z*a-x*b)/det,t=1-u-w;
  // Only credit the supported interior, not an extrapolated sloping plane.
  if(Math.min(u,w,t)<.0002)return false;
  return Math.abs(v[1]*t+v[4]*u+v[7]*w-p.y)<.002;
}
function surfaces(item){
  const bins=new Map(),parts=[],key=(x,z)=>x+':'+z;
  for(const o of item.objects){
    const p=Width.projection(o.v);
    if(!p)return null;
    parts.push(p);
    const [left,top,right,bottom]=p.bounds.map(x=>Math.floor(x/64));
    if(o.kind==='girders')continue;
    for(let x=left;x<=right;x++)for(let z=top;z<=bottom;z++){
      const k=key(x,z);
      if(!bins.has(k))bins.set(k,[]);
      bins.get(k).push(o);
    }
  }
  function onRoad(p){
    const cells=bins.get(key(Math.floor(p.x/64),Math.floor(p.z/64)));
    const face=cells?.find(o=>o.v[16]===3?skin(o.v,p):Flow.onSurface(o.v,p));
    return face?{...p,index:face.index}:null;
  }
  return {onRoad,parts};
}
function routeMatches(road,r,direction){
  if(!r?.closed||!road.closed||!r.smoothLane||!road.smoothLane||!r._path?.length||
     r.points.length!==road.points.length||!(r.lane>0&&r.lane<road.width/2))return false;
  return road.points.every((p,i)=>p.every((x,k)=>x===r.points[direction===1?i:r.points.length-i-1][k]));
}
function fleet(world,r){
  const active=world.vehicles.filter(v=>v.route===r&&v.speed>0),vehicles=[];
  for(const type of ['car','truck']){
    const v=active.find(v=>v.spec.type===type);
    if(!v)return null;
    const b=new G.Builder('sample');
    Actors.drawVehicle(b,v.id,{x:0,y:0,z:0,pitch:0,yaw:0},v.spec,0,5);
    const tyres=b.finish().objects.filter(o=>o.id.endsWith('rubber')).map(o=>{
      const [x,y,z,radius]=o.values;
      return [x,y-radius,z];
    });
    if(tyres.length!==(type==='car'?4:6))return null;
    vehicles.push({id:v.id,type,tyres});
  }
  return {count:active.length,vehicles};
}
function roll(road,world,e,deck){
  const journeys=[],points=[];
  for(const direction of [-1,1]){
    const r=world.routes.find(r=>r.id==='express-'+direction);
    if(!routeMatches(road,r,direction))return null;
    const actors=fleet(world,r);
    if(!actors)return null;
    const trip={route:r.id,fleet:actors,length:r._path.length,samples:0,tyres:0,worst:0};
    for(let d=.125;d<r._path.length-.01;d+=.5){
      const pose=Streets.sample(r,d,r.lane),{x,z}=pose;
      const y=e.floor_height(x,z,pose.y+.8,2);
      if(!(Math.abs(y-pose.y-.19)<.04)||e.floor_material(x,z,pose.y+.8,2)!==11||
         !e.static_space_clear(x,pose.y+1.5,z,.9))return null;
      for(const v of actors.vehicles){
        const emitter=new Actors.Emitter(null,{...pose,y:y-(v.type==='car'?.01:0)},'');
        for(const tyre of v.tyres){
          // Actor x/z are relative to the vehicle site's origin; y is absolute.
          const [dx,b,dz]=emitter.point(tyre),a=x+dx,c=z+dz,height=e.floor_height(a,c,b+.8,2);
          const error=Math.abs(height-b);
          if(!(error<.12)||e.floor_material(a,c,b+.8,2)!==11||!e.static_space_clear(a,b+1.2,c,.12))return null;
          trip.tyres++;trip.worst=Math.max(trip.worst,error);
        }
      }
      trip.samples++;
      const support=deck.onRoad({x,z,y,route:r.id,d});
      if(support)points.push(support);
    }
    journeys.push(trip);
  }
  return {journeys,points};
}
function cape(road,e,deck,rounds=2){
  const points=[],{bay}=road;
  if(!bay||!Life.PARKED.includes(bay.car))return null;
  const summary=lap(e,rounds,(pose,tick)=>{
    const {x,z}=pose;
    if(tick%2===0||Math.abs(z-bay.z)>70||Math.abs(x-bay.x)>200)return;
    const y=e.floor_height(x,z,pose.y+.8,2);
    if(e.floor_material(x,z,pose.y+.8,2)!==11||!(Math.abs(y-pose.y-.01)<.002))return;
    const support=deck.onRoad({x,z,y,tick});
    if(support)points.push(support);
  });
  return {summary,points};
}
function proof(catalogue,prior,getEngine){
  const item=Width.match(catalogue,prior);
  if(!item||item.road.id!=='ring-express')return prior;
  const unknown=reason=>({...prior,proof:reason});
  if(item.counts.pullout!==2||!item.counts.faces)return unknown('missing-express-apron-or-grade');
  const deck=surfaces(item);
  if(!deck)return unknown('invalid-express-geometry');
  const e=getEngine(),flow=roll(item.road,new Life.World(),e,deck);
  if(!flow)return unknown('unverified-express-wheel-or-connection');
  let red;
  try{red=cape(item.road,e,deck);}
  catch(error){if(error.code!=='ERR_ASSERTION')throw error;}
  if(!red)return unknown('unverified-express-driving');
  const cert=Width.certificate(deck.parts,flow.points.concat(red.points));
  if(!cert?.traffic?.some(p=>p.tick)||!flow.journeys.every(t=>cert.traffic.some(p=>p.route===t.route)))
    return unknown('incomplete-express-union');
  return {domain:prior.domain,state:'scanned',proof:'express-drive-or-exterior',emptyRects:[],
    claim:'own-carriageway-layer-only',road:item.road.id,indices:item.objects.map(o=>o.index),
    counts:item.counts,journeys:flow.journeys,lap:red.summary,cert};
}
module.exports={skin,surfaces,routeMatches,fleet,roll,cape,proof};
