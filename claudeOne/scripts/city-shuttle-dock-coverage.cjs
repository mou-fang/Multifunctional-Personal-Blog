/* MOD-11A, one controller round trip per port boulevard. The south
 * ends really are dead ends; no ferry or invented extension is a link. */
'use strict';
const Streets=require('../js/city-shuttle-streets'),Drive=require('../js/city-shuttle-road-drive');
const Life=require('../js/city-shuttle-life'),Link=require('./city-shuttle-link-coverage.cjs');
const Express=require('./city-shuttle-express-coverage.cjs'),Width=require('./city-shuttle-corridor-width.cjs');
const Court=require('./city-shuttle-court-coverage.cjs'),Station=require('./city-shuttle-station-coverage.cjs');
const Traffic=require('./city-shuttle-traffic-coverage.cjs'),{hooks}=require('./city-shuttle-corridor-probes.cjs');
const HOST='civic-north',LANE=6.8,LEAD=58,BEND=16;
const configs={'port-west':{x:1740,z:552,west:true},'port-gate':{x:2380,z:500,west:false}};
const config=road=>Object.hasOwn(configs,road.id)?configs[road.id]:null;
function connected(graph,road,host){
  const spec=config(road);
  if(!spec||host?.id!==HOST||!host.lanes||road.lanes!==4||!road.smoothLane||road.closed)return null;
  const same=(p,n)=>Math.hypot(n.x-p[0],n.y-p[1],n.z-p[2])<.00002;
  const from=road.points[0],to=road.points.at(-1);
  if(from[0]!==1740||from[2]!==-2010||to[0]!==spec.x||to[2]!==spec.z||
      !road.points.every(p=>p[1]===.08)||!host.points.every(p=>p[1]===.08&&p[2]===-2010))return null;
  if(road.points[1][spec.west?0:2]!==from[spec.west?0:2]||
     road.points.at(-2)[0]!==to[0]||road.points.at(-2)[2]>=to[2])return null;
  const segments=graph.edges.filter(e=>e.road===road),edges=new Set(graph.edges);
  const nodes=[...new Set(segments.flatMap(e=>[e.a,e.b]))];
  if(nodes.length!==segments.length+1||!road.points.every(p=>nodes.some(n=>same(p,n))))return null;
  const first=nodes.find(n=>same(from,n)),last=nodes.find(n=>same(to,n));
  if(!first||!last)return null;
  const open=new Set([first]),feeder=new Set([first]);
  for(const n of open){
    const legs=n.links.filter(([,e])=>e.road===road&&edges.has(e));
    if(legs.length!==(n===first||n===last?1:2))return null;
    for(const [q] of legs)open.add(q);
  }
  if(open.size!==nodes.length||!open.has(last))return null;
  for(const n of feeder)for(const [q,e] of n.links)if(e.road===host&&edges.has(e))feeder.add(q);
  if(![...feeder].some(n=>n.x<=from[0]-LEAD&&n.z===from[2]))return null;
  return {host:host.id,links:segments.length,feeder:feeder.size-1,turnWithinEndCap:true};
}
function course(road,lane=LANE){
  const {x,z,west}=config(road);
  const n=Streets.segments(road).length;
  const path=sign=>{
    const r=west?BEND:0,u=r+sign*lane;
    const arc=west?u*Math.PI/2:0,line=LEAD-r,d0=line+arc;
    function at(d){
      if(d<line)return {x:1740-LEAD+d,z:-2010-sign*lane,yaw:Math.PI/2};
      if(d<d0){
        const a=(d-line)/u;
        return {x:1740-r+u*Math.sin(a),z:-2010+r-u*Math.cos(a),yaw:Math.PI/2-a};
      }
      const s=Math.min(n-.00001,r+d-d0),p=Streets.sample(road,s,sign*lane);
      if(west||sign>0)return p;
      // Pass to the west of the waiting truck on the port crossing.
      // The outbound carriage keeps its line alongside the other truck.
      const t=Math.min(1,Math.max(0,(72-Math.abs(p.z+860))/43));
      return t?Streets.sample(road,s,sign*lane-1.15*t*t*(3-2*t)):p;
    }
    return {at,line,arc,length:d0+n-r};
  };
  const a=path(1),b=path(-1),end=a.length+Math.PI*lane,total=end+b.length;
  function at(d){
    if(d<a.length)return a.at(d);
    if(d<=end){
      const alpha=(d-a.length)/lane;
      return {x:x+lane*Math.cos(alpha),z:z+lane*Math.sin(alpha),yaw:-alpha};
    }
    const p=b.at(total-d);return {...p,yaw:p.yaw+Math.PI};
  }
  return {length:total,at,turn:[a.length,end]};
}
function crossing(scene){
  const owner='metro/junction-port-cross',j=Streets.JUNCTIONS.find(j=>j.id==='port-cross');
  const top=j&&Court.raised(scene,j);
  if(!top||j.x!==2380||j.z!==-860||j.width!==32)return null;
  const arms=[];
  for(const sign of [-1,1]){
    const id=owner+'/north-south-approach-'+sign;
    const rows=[];
    scene.objects.forEach((o,i)=>{if(o.id===id&&o.owner===owner)rows.push(i);});
    if(rows.length!==1)return null;
    const index=rows[0],v=scene.packed.subarray(26*index,26*index+26);
    if(v[16]!==0||v[17]!==1||v[10]!==11||v[24]!==Math.fround(.028*sign)||v[25]||
       ![j.x,.27,j.z+sign*22,16,.07,2.54,0].every((n,k)=>Math.fround(n)===v[k]))return null;
    arms.push({v,index});
  }
  return {j,top,arms};
}
function drive(r,e,world,deck,host,table,fail=()=>null){
  const route=course(r),p=route.at(0),{length,turn}=route;
  const car={id:'audit-'+r.id,type:'car',paint:'teal',x:p.x,y:.27,z:p.z,yaw:p.yaw};
  const driver=Drive.create([car]),h=hooks(e);
  if(world)h.traffic=(x,z,y,rad,id)=>world.trafficNear(x,z,y,rad,id,driver);
  if(world)world.trafficFootprints=null;
  const door={x:p.x+1.62*Math.cos(car.yaw),z:p.z-1.62*Math.sin(car.yaw),y:.27};
  if(!driver.board(car.id,door,h))return fail('entry',p);
  const guards=[],ends=[],tableProfile=table?[table.j]:[];
  let v=driver.vehicle(),d=0,tick=0,worst=0,wheels=0,maxGrade=0,tip=0,hostSamples=0;
  while(tick<70000){
    const left=length-d,slow=d>turn[0]-15&&d<turn[1]+6;
    const goal=route.at(d+(slow?2.1:4)),old=v.pose;
    const raw=Math.atan2(goal.x-old.x,goal.z-old.z)-old.yaw;
    const err=Math.atan2(Math.sin(raw),Math.cos(raw));
    const flags=left<=v.speed*v.speed/25.2+.16?32:slow?(v.speed>3.1?32:129):v.speed>8?v.speed>9?32:0:1;
    v=driver.update(1/60,flags|(err>.003?4:err<-.003?8:0),h);tick++;
    const {x,z,yaw,pitch}=v.pose,delta=Math.hypot(x-old.x,z-old.z);
    if(v.blocked||!(delta<.16))return fail('collision',{tick,d,x,z,left,goal});
    d+=delta;
    const q=route.at(d),dx=x-q.x,dz=z-q.z;
    d+=Math.max(-.2,Math.min(.2,dx*Math.sin(q.yaw)+dz*Math.cos(q.yaw)));
    worst=Math.max(worst,Math.hypot(dx,dz));
    const y=e.floor_height(x,z,1,1.6),m=e.floor_material(x,z,1,1.6);
    if(!(worst<1)||!(Math.abs(y-v.pose.y-.01)<.002)||m!==11||!Station.pavement(tableProfile,x,z,y)||
       !e.static_space_clear(x,y+.85,z,.42))return fail('deck',{tick,d,x,z,goal,y,m,worst});
    for(const side of [-.43,.43])for(const axle of [-1.46,1.46]){
      const a=x+1.94*side*Math.cos(yaw)+axle*Math.sin(yaw),b=z-1.94*side*Math.sin(yaw)+axle*Math.cos(yaw);
      const ground=e.floor_height(a,b,1,1.6),mat=e.floor_material(a,b,1,1.6);
      const lower={x:a,z:b,y:.27};
      if(mat!==11||!Station.pavement(tableProfile,a,b,ground)||(!deck.onRoad(lower)&&!host.onRoad(lower)))
        return fail('wheel',{tick,d,a,b,ground,mat});
      maxGrade=Math.max(maxGrade,Math.abs(ground-(y-axle*Math.sin(pitch))));wheels++;
    }
    const sign=d<(turn[0]+turn[1])/2?1:-1,state={x,z,y,direction:sign,tick};
    if(tick===1||flags===32&&v.speed===0){
      const a=host.onRoad(state);
      if(!a||deck.onRoad(state))return fail('missing-host',state);
      ends.push(a);
    }
    if(z>config(r).z+5.8&&deck.onRoad(state))tip++;
    if(tick%3===1){
      const supported=deck.onRoad(state);
      if(supported)guards.push(supported);
      else if(table&&Math.abs(z+860)<25&&Math.abs(x-2380)<10){
        const overlay=[table.top,...table.arms].find(q=>Traffic.onSurface(q.v,state));
        // An exact joint may be supported while neither *strict* face
        // interior contains its hit. Do not interpolate a guard there.
        if(!overlay)continue;
        const under=deck.onRoad({...state,y:.27});
        if(!under)return fail('outside-raised',state);
        guards.push({...state,index:under.index,overlay:overlay.index});
      }else if(host.onRoad(state))hostSamples++;
      else return fail('offroad',state);
    }
    if(flags===32&&v.speed===0)break;
  }
  const exit=driver.leave(h);
  if(tick>=70000||ends.length!==2||v.speed!==0||Math.abs(length-d)>.3||v.travel<length-5||
     !(maxGrade<.03)||tip<60||!exit||!driver.board(car.id,exit,h))return fail('unfinished',{tick,d,length,tip,exit,ends,worst,travel:v.travel});
  return {points:guards,summary:{diagnostic:car.id,tick,distance:v.travel,worst,wheels,maxGrade,tip,ends,hostSamples}};
}
function verify(item,prior,scene,e,graph,world,branch){
  const road=item.road,reject=proof=>({...prior,proof});
  const network=connected(graph,road,branch?.road);
  if(!network||item.counts.caps!==road.points.length)return reject('unverified-port-end');
  const table=config(road).west?null:crossing(scene);
  if(!config(road).west&&!table)return reject('unverified-port-crossing');
  const deck=Express.surfaces(item),host=Express.surfaces(branch);
  if(!deck||!host)return reject('unverified-port-surfaces');
  const trip=drive(road,e,world,deck,host,table);
  if(!trip)return reject('unverified-port-drive');
  const cert=Width.certificate(deck.parts,trip.points);
  if(!cert?.traffic?.length||![-1,1].every(sign=>cert.traffic.some(p=>p.direction===sign)))
    return reject('unverified-port-turn');
  const overlays=table?[table.top,...table.arms].map(q=>q.index):[];
  return {domain:prior.domain,state:'scanned',proof:'dock-drive-or-exterior',emptyRects:[],
    claim:'own-carriageway-layer-only',road:road.id,indices:item.objects.map(o=>o.index),
    counts:item.counts,network,run:trip.summary,overlays,cert};
}
function verifier(scene,getEngine){
  let graph,world;
  return (catalogue,prior)=>{
    const item=Width.match(catalogue,prior);
    if(!item||!config(item.road))return prior;
    graph??=Link.graph();world??=new Life.World();
    return verify(item,prior,scene,getEngine(),graph,world,catalogue.get(HOST));
  };
}
module.exports={connected,crossing,course,drive,verify,verifier};
