/* Physical layer of the West Bay connector. Test two real turns from
 * different host roads, scheduled coach support and the player's car.
 * Only actual car frames on this asphalt serve as traffic witnesses. */
'use strict';
const S=require('../js/city-shuttle-streets'),Life=require('../js/city-shuttle-life');
const W=require('./city-shuttle-corridor-width.cjs'),E=require('./city-shuttle-express-coverage.cjs');
const A=require('./city-shuttle-traffic-coverage.cjs'),Link=require('./city-shuttle-link-coverage.cjs');
const axles=require('../js/city-shuttle-actors').BOARDABLE;
const {measure}=require('./city-shuttle-surface-area.cjs');
const Drive=require('../js/city-shuttle-road-drive'),{hooks}=require('./city-shuttle-corridor-probes.cjs');
function course(road,sign,offset=6.5){
  const r=14,lane=offset*sign,a=r-lane,c=r+lane,h=Math.PI/2;
  const arc0=6,run=arc0+a*h,arc1=run+S.segments(road).length-r*2,out=arc1+c*h,length=out+3;
  function at(t){
    const d=sign===1?t:length-t,back=sign===1?0:Math.PI;
    if(d<arc0)return {x:-1750+lane,z:590+d,yaw:back};
    if(d<run){
      const angle=(d-arc0)/a;
      return {x:-1736-a*Math.cos(angle),z:596+a*Math.sin(angle),yaw:angle+back};
    }
    if(d<arc1){
      const p=S.sample(road,r+d-run,lane);
      return {x:p.x,z:p.z,yaw:p.yaw+back};
    }
    if(d<out){
      const angle=(d-arc1)/c;
      return {x:-1414+c*Math.sin(angle),z:624-c*Math.cos(angle),yaw:h-angle+back};
    }
    return {x:-1400+lane,z:624+d-out,yaw:back};
  }
  return {length,at};
}
function drive(road,sign,e,world,deck,west,east,fail=()=>null){
  const path=course(road,sign),p=path.at(0),id='west-bay-survey-'+sign;
  const h=hooks(e),driver=Drive.create([{id,x:p.x,z:p.z,y:.27,yaw:p.yaw,type:'car',paint:'teal'}]);
  world.trafficFootprints=null;
  h.traffic=(x,z,y,r,skip)=>world.trafficNear(x,z,y,r,skip,driver);
  if(sign!==1&&sign!==-1)return null;
  if(!driver.board(id,{x:p.x+1.62*Math.cos(p.yaw),z:p.z-1.62*Math.sin(p.yaw),y:.27},h))return fail('entry',p);
  const entry=sign===1?west:east,exit=sign===1?east:west;
  let d=0,tick=0,wheels=0,worst=0,street=0,v=driver.vehicle();
  const guards=[],ends=[];
  while(tick<6800){
    const slow=d<48||path.length-d<56,limit=slow?4.3:7.9;
    const goal=path.at(d+(slow?2.4:3.2)),old=v.pose,raw=Math.atan2(goal.x-old.x,goal.z-old.z)-old.yaw;
    const err=Math.atan2(Math.sin(raw),Math.cos(raw)),brake=path.length-d<=v.speed*v.speed/25.2+.12;
    v=driver.update(1/60,(brake||v.speed>limit+.22?32:v.speed>limit?0:1)|(err>.003?4:err<-.003?8:0),h);
    tick++;
    const {x,z,yaw}=v.pose,delta=Math.hypot(x-old.x,z-old.z);
    if(v.blocked||!(delta<.15))return fail('hit',{tick,d,x,z,goal});
    d+=delta;
    const guide=path.at(d),u=x-guide.x,t=z-guide.z;
    d+=Math.max(-.18,Math.min(.18,u*Math.sin(guide.yaw)+t*Math.cos(guide.yaw)));
    worst=Math.max(worst,Math.hypot(u,t));
    if(!(worst<.74))return fail('error',{tick,d,x,z,worst,goal});
    const check=(a,b)=>{
      const y=e.floor_height(a,b,1,1.6),m=e.floor_material(a,b,1,1.6),point={x:a,y,z:b};
      if(!(Math.abs(y-.27)<.001)||m!==11)return null;
      return deck.onRoad(point)||west.onRoad(point)||east.onRoad(point);
    };
    const centre=check(x,z);
    if(!centre||!(Math.abs(centre.y-v.pose.y-.01)<.002)||!e.static_space_clear(x,centre.y+.85,z,.42))return fail('centre',{tick,x,z,d,centre});
    if(tick===1&&(!entry.onRoad(centre)||deck.onRoad(centre)))return fail('wrong-entry',centre);
    if(tick===1)ends.push(entry.onRoad(centre));
    for(const side of [-.43,.43])for(const axle of [-1.46,1.46]){
      const a=x+1.94*side*Math.cos(yaw)+axle*Math.sin(yaw);
      const b=z-1.94*side*Math.sin(yaw)+axle*Math.cos(yaw);
      if(!check(a,b))return fail('wheel',{d,tick,a,b,y:e.floor_height(a,b,1,1.6),m:e.floor_material(a,b,1,1.6)});
      wheels++;
    }
    if(deck.onRoad(centre)){
      street++;
      if(tick%3===1)guards.push({...centre,sign,tick});
    }
    if(brake&&v.speed===0){
      if(!exit.onRoad(centre)||deck.onRoad(centre))return fail('wrong-exit',centre);
      ends.push(exit.onRoad(centre));
      break;
    }
  }
  const passenger=driver.leave(h);
  if(ends.length!==2||tick>=6800||!(Math.abs(path.length-d)<.38)||v.speed!==0||street<1700||
     !passenger||!driver.board(id,passenger,h))return fail('stop',{tick,d,path:path.length,street,v:v.speed,passenger});
  return {sign,tick,street,wheels,worst,distance:v.travel,ends,guards};
}

function westSupport(scene){
  const road=S.ROADS.find(q=>q.id==='financial-west'),owner='metro/road-financial-west';
  const last=road.points.length-2,id=owner+'/surface-'+last;
  const ids=[];for(const [i,o] of scene.objects.entries())if(o.id===id&&o.owner===owner)ids.push(i);
  if(ids.length!==1)return null;
  const index=ids[0],v=scene.packed.subarray(index*26,index*26+26);
  if(v[16]||v[6]||v[24]||v[25]||v[10]!==11||v[17]!==1||
     v[0]!==-1750||v[3]!==14||v[1]!==Math.fround(.08)||v[4]!==Math.fround(.19)||
     v[2]!==595.83642578125||v[5]!==19.363548278808594)return null;
  return {index,onRoad:p=>A.onSurface(v,p)?{...p,index}:null};
}
function eastSupport(branch){
  if(branch?.road?.id!=='oldtown-bridge')return null;
  const parts=branch.objects.filter(o=>/^wearing-course-0[ab]$/.test(o.id));
  const m=-1412,n=-1388,h=.27;
  const both=[[m,h,610,m,h,631,n,h,631],[m,h,610,n,h,631,n,h,610]];
  if(parts.length!==2||parts.some(({v},i)=>v[16]!==3||v[12]!==11||v[17]!==1||
     !both[i].every((x,j)=>Math.fround(x)===v[j])))return null;
  // The welded pair is one closed rectangular landing. Its common
  // diagonal is not a gap or an invented extra centimetre of asphalt.
  const shell=E.surfaces(branch);
  if(!shell)return null;
  return {indices:parts.map(o=>o.index),onRoad:p=>{
    if(p.x>m+.01&&p.x<n-.01&&p.z>610.01&&p.z<630.99&&Math.abs(p.y-h)<.001)
      return {...p,index:parts[(p.x-m)/24<=(p.z-610)/21?0:1].index};
    return shell.onRoad(p);
  }};
}

const ID='west-bridge-approach',WEST='financial-west',EAST='oldtown-bridge';
function connected(graph,road,circuit){
  if(road?.id!==ID||road.width!==22||road.lanes!==2||road.closed||!road.smoothLane||
     circuit?.id!=='city-link'||!A.linked(road,circuit))return null;
  const points=road.points;
  const same=(p,n)=>n&&Math.hypot(n.x-p[0],n.y-p[1],n.z-p[2])<1e-6;
  if(points.length!==38||points.some(p=>p[1]!==.08)||
     ![[-1750,610],[-1722,610],[-1440,610],[-1400,610]].every(([x,z],i)=>{
       const p=points.at([0,1,-2,-1][i]);return p[0]===x&&p[2]===z;
     }))return null;
  const edges=graph.edges.filter(e=>e.road===road);
  if(edges.length!==points.length-1)return null;
  // Verify both links of each edge, not just reachability through some
  // other part of the graph. Reject coincident but unconnected endpoints.
  const nodes=[...new Set(edges.flatMap(e=>[e.a,e.b]))];
  const chain=points.map(p=>nodes.find(n=>same(p,n)));
  if(nodes.length!==points.length||chain.includes(undefined)||new Set(chain).size!==nodes.length)return null;
  const linked=(a,b,e)=>a.links.some(([q,g])=>q===b&&g===e)&&b.links.some(([q,g])=>q===a&&g===e);
  const joins=(a,b,e)=>((e.a===a&&e.b===b)||(e.b===a&&e.a===b))&&linked(a,b,e);
  for(let i=0;i<edges.length;i++)if(!edges.some(e=>joins(chain[i],chain[i+1],e)))return null;
  const approach=(n,id,p)=>{
    const host=S.ROADS.find(r=>r.id===id);
    return host?.lanes&&n.links.some(([q,e])=>e.road===host&&graph.edges.includes(e)&&
      same(p,q)&&joins(n,q,e));
  };
  if(!approach(chain[0],WEST,[-1750,.08,577])||!approach(chain.at(-1),EAST,[-1400,.08,631]))return null;
  return {links:edges.length,hosts:[WEST,EAST],circuit:circuit.id};
}

// Only the scheduled stretch between the two physical landings. The
// remainder of the city circuit is not an exemption for this road.
function coach(world,sign,e,deck,west,east,fail=()=>null){
  const r=world.routes.find(o=>o.id==='city-link-'+sign);
  const bus=r&&world.vehicles.find(v=>v.route===r&&v.spec.type==='bus'&&v.speed>0);
  if(!bus||r.lane!==3||!r.closed||!r._path?.segments||!Number.isFinite(r._path.length))return fail('inactive-coach');
  const station=(x,z)=>{
    const pieces=r._path.segments.filter(({a,b})=>a[0]===x&&b[0]===x&&a[1]===.08&&b[1]===.08&&
      (a[2]-z)*(b[2]-z)<0);
    if(pieces.length!==1)return NaN;
    const {start,a}=pieces[0];
    return start+Math.abs(a[2]-z);
  };
  const westGate=station(-1750,594),eastGate=station(-1400,626);
  const [from,to]=sign===1?[westGate,eastGate]:[eastGate,westGate];
  if(!(from>0&&to<r._path.length&&to-from>370&&to-from<410))return fail('coach-window');
  const report={route:r.id,vehicle:bus.id,from,to,samples:0,wheels:0,street:0,worst:0};
  const entry=sign===1?west:east,exit=sign===1?east:west;
  const supported=p=>deck.onRoad(p)||west.onRoad(p)||east.onRoad(p);
  for(let i=0;i<=Math.ceil((to-from)*4);i++){
    const d=Math.min(to,from+i/4),state=A.wheelProbe(e,r,d,axles);
    if(!state?.allRoad||!(state.worst<.001))return fail('coach',d);
    const {x,y,z,yaw,pitch}=state.p,s=Math.sin(yaw),c=Math.cos(yaw);
    const centre={x,z,y:e.floor_height(x,z,1,1.6)};
    if(!(Math.abs(y-.08)<1e-6&&Math.abs(pitch)<.00015&&Math.abs(centre.y-.27)<.001)||
       e.floor_material(x,z,1,1.6)!==11||!supported(centre))return fail('coach-deck',{d,centre});
    if(d===from&&!entry.onRoad(centre)||d===to&&!exit.onRoad(centre))return fail('coach-end',centre);
    for(const dx of [-axles.track,axles.track])for(const dz of [axles.frontAxle,axles.rearAxle]){
      const w={x:x+dx*c+dz*s*Math.cos(pitch),z:z-dx*s+dz*c*Math.cos(pitch),y:.27};
      if(!supported(w))return fail('coach-wheel',{d,w});
      report.wheels++;
    }
    report.samples++;if(deck.onRoad(centre))report.street++;
    report.worst=Math.max(report.worst,state.worst);
  }
  return report.street>1300?report:fail('coach-short',report);
}

function verify(item,prior,scene,e,graph,world,branch){
  const road=item.road,reject=proof=>({...prior,proof});
  const network=connected(graph,road,Life.CIRCUITS.find(c=>c.id==='city-link'));
  if(!network||item.counts.caps!==road.points.length||item.counts.slabs!==road.points.length-1||
     item.objects.length!==item.counts.caps+item.counts.slabs)return reject('unverified-bay-graph');
  const deck=E.surfaces(item),west=westSupport(scene),east=eastSupport(branch);
  if(!deck||!west||!east)return reject('unverified-bay-landing');
  const guards=[],runs=[],coaches=[];
  for(const sign of [-1,1]){
    const bus=coach(world,sign,e,deck,west,east);
    if(!bus)return reject('unverified-bay-coach');
    const trip=drive(road,sign,e,world,deck,west,east);
    if(!trip)return reject('unverified-bay-drive');
    const {guards:points,...summary}=trip;
    runs.push(summary);coaches.push(bus);guards.push(...points);
  }
  const cert=W.certificate(deck.parts,guards);
  if(!cert?.traffic?.length||![-1,1].every(sign=>cert.traffic.some(p=>p.sign===sign)))
    return reject('unverified-bay-union');
  const area=measure(item.objects.map(o=>o.v));
  if(!area||Math.abs(area.height-.27)>.000001||area.upper-area.lower>=.5)
    return reject('unverified-bay-area');
  return {domain:prior.domain,state:'scanned',proof:'bay-drive-or-exterior',emptyRects:[],
    claim:'own-carriageway-layer-only',road:road.id,indices:item.objects.map(o=>o.index),
    counts:item.counts,network,runs,coaches,area,cert};
}
function verifier(scene,getEngine){
  let graph,world;
  return (catalogue,prior)=>{
    const item=W.match(catalogue,prior);
    if(item?.road.id!==ID)return prior;
    graph??=Link.graph();world??=new Life.World();
    return verify(item,prior,scene,getEngine(),graph,world,catalogue.get(EAST));
  };
}
module.exports={connected,course,drive,westSupport,eastSupport,coach,verify,verifier};
