/* Financial North. The stop-to-stop service covers only the central
 * stretch. Its blind western apron and the eastern science turn are part
 * of this road too. A graph, width or seam check is NOT a traffic proof. */
'use strict';
const S=require('../js/city-shuttle-streets'),Life=require('../js/city-shuttle-life');
const A=require('./city-shuttle-traffic-coverage.cjs'),Link=require('./city-shuttle-link-coverage.cjs');
const J=require('./city-shuttle-junction-seams.cjs'),Court=require('./city-shuttle-court-coverage.cjs');
const ID='financial-north',HOST='science-west',LIGHT='financial-west-north';
const match=(n,p)=>n&&Math.hypot(n.x-p[0],n.y-p[1],n.z-p[2])<1e-6;
const light=S.JUNCTIONS.find(j=>j.id===LIGHT);
function connected(graph,road,circuit){
  if(road?.id!==ID||road.width!==22||road.lanes!==2||road.closed||!road.smoothLane||
     circuit?.id!=='financial'||road.points.length!==74)return null;
  const points=road.points;
  if(points.some((p,i)=>p[1]!==.08||i&&!(p[0]>points[i-1][0]))||
     ![-1800,-1716,-928,-810].every((x,i)=>{
       const p=points.at([0,1,-2,-1][i]);return p[0]===x&&p[2]===-1380;
     }))return null;
  const way=[points[0],[-1750,.08,-1380],...points.slice(1,-1),[-890,.08,-1380],points.at(-1)];
  const service=way.slice(1,-1);
  if(!service.every((p,i)=>p.every((n,k)=>circuit.points[i]?.[k]===n)))return null;
  const edges=graph.edges.filter(e=>e.road===road);
  const local=[...new Set(edges.flatMap(e=>[e.a,e.b]))];
  const nodes=way.map(p=>local.find(n=>match(n,p)));
  if(edges.length+1!==way.length||local.length!==way.length||new Set(nodes).size!==way.length||
     nodes.some(n=>!n||!graph.nodes.includes(n)))return null;
  const joined=(a,b,e)=>((e.a===a&&e.b===b)||(e.a===b&&e.b===a))&&
    a.links.some(([n,g])=>n===b&&g===e)&&b.links.some(([n,g])=>n===a&&g===e);
  for(let i=1;i<nodes.length;i++)if(!edges.some(e=>joined(nodes[i-1],nodes[i],e)))return null;
  const approach=(n,id,z)=>{
    const host=S.ROADS.find(r=>r.id===id);
    return host?.lanes&&n.links.some(([q,e])=>e.road===host&&graph.edges.includes(e)&&
      graph.nodes.includes(q)&&match(q,[n.x,.08,z])&&joined(n,q,e));
  };
  // The former two direct edges now pass through the stadium and office
  // turns. Walk every authored joint, still requiring both original endpoints.
  function eastApproach(z){
    const host=S.ROADS.find(r=>r.id==='financial-east');
    if(!host?.lanes)return false;
    const points=S.bankSpan(host.id,-1380,z);
    if(!points.length||points[0][2]!== (z===-1900?-1413:-1338))return false;
    points.push([-890,.08,z]);
    let node=nodes.at(-2);
    for(const point of points){
      const next=node.links.find(([q,e])=>e.road===host&&graph.edges.includes(e)&&
        graph.nodes.includes(q)&&match(q,point)&&joined(node,q,e));
      if(!next)return false;
      node=next[0];
    }
    return true;
  }
  if(nodes[0].links.length!==1||!approach(nodes.at(-1),HOST,-1340)||
     ![-1421,-1339].every(z=>approach(nodes[1],'financial-west',z))||
     ![-1900,-1050].every(eastApproach))return null;
  return {links:edges.length,blind:way[0],host:HOST,circuit:circuit.id,service:[service[0],service.at(-1)]};
}
// Continuous support of the original tangent strips. Each piece is
// convex, so four strict interior corners prove the entire rectangle.
// The raised table is a separate layer, not extra width for this proof.
function strips(item){
  const road=item.road,points=road.points;
  if(road.id!==ID||road.width!==22||item.objects.length!==2*points.length-1)return null;
  const byId=new Map(item.objects.map(o=>[o.id,o.v]));
  let pieces=0;
  for(let i=1;i<points.length;i++){
    const p=points[i-1],q=points[i];
    const dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz),trim=Math.min(1.5,len/2);
    const ends=[byId.get('deck-join-'+(i-1)),byId.get('deck-join-'+i)],slab=byId.get('surface-'+(i-1));
    if(!(len>0)||!slab||slab[16]!==0||slab[24]||slab[25]||slab[3]!==11||
      ends.some((v,k)=>!v||v[16]!==2||v[0]!==Math.fround(points[i-1+k][0])||
        v[2]!==Math.fround(points[i-1+k][2])||v[3]!==11||v[5]!==11))return null;
    for(const [v,a,b] of [[ends[0],0,trim],[slab,trim,len-trim],[ends[1],len-trim,len]]){
      for(const d of [a,b])for(const off of [-10.75,10.75]){
        const x=p[0]+(dx*d+dz*off)/len,z=p[2]+(dz*d-dx*off)/len;
        if(!A.onSurface(v,{x,y:.27,z}))return null;
      }
      pieces++;
    }
  }
  return {pieces,width:21.5,scope:'tangent-strip-substrate'};
}
function platform(scene,e){
  if(!light||light.x!==-1750||light.z!==-1380||light.width!==28)return null;
  const top=Court.raised(scene,light);
  if(!top)return null;
  const {x,z}=light,owner='metro/junction-'+LIGHT;
  const site=scene.sites.find(s=>s.id===owner),parts=new Map();
  for(let i=site.start;i<site.start+site.count;i++){
    const obj=scene.objects[i];
    if(!obj||obj.owner!==owner||parts.has(obj.id))return null;
    parts.set(obj.id,i);
  }
  const arms=[];
  for(const sign of [-1,1]){
    const ramp=parts.get(owner+'/east-west-approach-'+sign);
    if(ramp===undefined)return null;
    const v=scene.packed.subarray(ramp*26,ramp*26+26);
    if(v[16]!==0||v[17]!==1||v[10]!==11||v[24]||v[25]!==Math.fround(-sign*.028)||
       ![x+sign*20,.27,z,2.54,.07,14,0].every((n,k)=>v[k]===Math.fround(n)))return null;
    const centre=20+v[4]*Math.sin(Math.abs(v[25])),span=v[3]*Math.cos(v[25]);
    const inner=17.5,outer=22.5,lap=[inner-centre+span,centre+span-outer];
    if(lap.some(n=>n<.035))return null;
    const a={id:LIGHT,x,z,axis:'x',road:ID,sign,inner,outer,limit:10.75};
    let stats;
    try{stats=J.sweep(a,e).stats;}
    catch(error){if(error.code==='ERR_ASSERTION')return null;throw error;}
    if(stats.drops||stats.voids||stats.above||stats.covered||stats.samples!==5220)return null;
    arms.push({sign,ramp,lap,samples:stats.samples});
  }
  return {table:top.index,arms};
}
function layout(scene,item,e,graph=Link.graph(),circuit=Life.CIRCUITS.find(r=>r.id==='financial')){
  const route=connected(graph,item.road,circuit);
  if(!route)return null;
  const substrate=strips(item);
  if(!substrate)return null;
  const transition=platform(scene,e);
  return transition?{route,substrate,transition}:null;
}

// The west end is a real blind head. One continuous turn on its own
// circular cap; the access and return both use Science West. No jump
// between cars or synthetic strip between separate journeys.
function course(road,lane=6.5,inside=false){
  const n=S.segments(road).length;
  function leg(side){
    // On the final straight, the original miter interpolates a small
    // along-road correction (about 22mm). Meet that actual offset point.
    const turn=S.sample(road,n-14,side*lane),r=-810+lane*side-turn.x;
    const centreZ=turn.z+r,line=-1310-centreZ,out=line+r*Math.PI/2,length=out+n-14;
    function at(d){
      if(d<line)return {x:-810+side*lane,z:-1310-d,yaw:Math.PI};
      if(d<out){
        const a=(d-line)/r;
        return {x:turn.x+r*Math.cos(a),z:centreZ-r*Math.sin(a),yaw:Math.PI+a};
      }
      const along=Math.max(0,n-14-d+out);
      // Over the western crossing take a shallower line *within*
      // the same lane. Taper into a straight pass before the raised lips.
      // The other vehicles, their hit tests and the raised table stay put.
      const delta=along-50;
      if(inside&&side<0&&Math.abs(delta)<47){
        const u=Math.PI*Math.max(0,Math.abs(delta)-29)/18;
        const inset=lane-3.2;
        const slope=Math.sign(delta)*inset*Math.PI/36*Math.sin(u);
        const p=S.sample(road,along,side*(lane-inset*.5*(1+Math.cos(u))));
        return {x:p.x,z:p.z,yaw:p.yaw+Math.PI-Math.atan(slope)};
      }
      const p=S.sample(road,along,side*lane);
      return {x:p.x,z:p.z,yaw:p.yaw+Math.PI};
    }
    return {length,at,line,out};
  }
  const out=leg(-1),back=leg(1),end=out.length+Math.PI*lane,length=end+back.length;
  function at(d){
    if(d<out.length)return out.at(d);
    if(d<end){
      const a=(d-out.length)/lane;
      return {x:-1800-lane*Math.sin(a),z:-1380+lane*Math.cos(a),yaw:-Math.PI/2-a};
    }
    const p=back.at(length-d);
    return {x:p.x,z:p.z,yaw:p.yaw+Math.PI};
  }
  return {start:out.length,end,length,at,turns:[out.line,out.out,length-back.out,length-back.line]};
}

const Drive=require('../js/city-shuttle-road-drive'),{hooks}=require('./city-shuttle-corridor-probes.cjs');
const Station=require('./city-shuttle-station-coverage.cjs');
function drive(road,e,world,deck,host,platform,scene,fail=()=>null,inside=false){
  const path=course(road,6.5,inside),p=path.at(0),id='bank-north-survey';
  const h=hooks(e),driver=Drive.create([{id,x:p.x,z:p.z,y:.27,yaw:p.yaw,type:'car',paint:'teal'}]);
  world.trafficFootprints=null;
  h.traffic=(x,z,y,r,skip)=>world.trafficNear(x,z,y,r,skip,driver);
  if(!driver.board(id,{x:p.x+1.62*Math.cos(p.yaw),z:p.z-1.62*Math.sin(p.yaw),y:.27},h))return fail('entry',p);
  const table=scene.packed.subarray(platform.table*26,platform.table*26+26);
  const support=(x,z)=>{
    const y=e.floor_height(x,z,1,1.6),m=e.floor_material(x,z,1,1.6),base={x,y:.27,z};
    if(m!==11||!Station.pavement([light],x,z,y))return null;
    const here=deck.onRoad(base);
    if(!here){
      const landing=host.onRoad(base);
      return landing&&Math.abs(y-.27)<.001?{...landing,y,approach:true}:null;
    }
    // Never use the tilted lip as a point witness: it is checked through
    // platform() and every actual wheel, but not a horizontal surface.
    // Discard the *entire* ramp (including its overlaps), even a
    // tip less than one millimetre above the horizontal pavement.
    const span=Math.abs(x-light.x);
    if(span>=17.45&&span<=22.55)return {...here,y,transition:true};
    if(Math.abs(y-.27)<.0001)return {...here,y};
    if(A.onSurface(table,{x,y,z}))return {...here,y,table:platform.table};
    return null;
  };
  let d=0,tick=0,wheels=0,worst=0,street=0,v=driver.vehicle(),blind=0;
  const guards=[],ends=[];
  while(tick<23000){
    const slow=d<96||d>path.length-110||d>path.start-27&&d<path.end+19;
    const limit=slow?4.1:7.9;
    const goal=path.at(d+(slow?2.35:3.2)),old=v.pose,raw=Math.atan2(goal.x-old.x,goal.z-old.z)-old.yaw;
    const err=Math.atan2(Math.sin(raw),Math.cos(raw)),brake=path.length-d<=v.speed*v.speed/25.2+.12;
    v=driver.update(1/60,(brake||v.speed>limit+.22?32:v.speed>limit?0:1)|(err>.003?4:err<-.003?8:0),h);
    tick++;
    const {x,z,yaw}=v.pose,delta=Math.hypot(x-old.x,z-old.z);
    if(v.blocked||!(delta<.15))return fail('hit',{tick,d,x,z,goal});
    d+=delta;
    const guide=path.at(d),u=x-guide.x,t=z-guide.z;
    d+=Math.max(-.18,Math.min(.18,u*Math.sin(guide.yaw)+t*Math.cos(guide.yaw)));
    worst=Math.max(worst,Math.hypot(u,t));
    if(!(worst<.78))return fail('error',{tick,d,x,z,worst,goal});
    const centre=support(x,z);
    if(!centre||!(Math.abs(centre.y-v.pose.y-.01)<.002)||!e.static_space_clear(x,centre.y+.85,z,.42))
      return fail('centre',{tick,x,z,d,centre});
    if(tick===1){
      if(!centre.approach)return fail('wrong-entry',centre);
      ends.push(centre);
    }
    for(const side of [-.43,.43])for(const axle of [-1.46,1.46]){
      const a=x+1.94*side*Math.cos(yaw)+axle*Math.sin(yaw);
      const b=z-1.94*side*Math.sin(yaw)+axle*Math.cos(yaw);
      if(!support(a,b))return fail('wheel',{d,tick,a,b,y:e.floor_height(a,b,1,1.6),m:e.floor_material(a,b,1,1.6)});
      wheels++;
    }
    if(!centre.approach){
      street++;
      if(x< -1800)blind++;
      if(!centre.transition&&tick%3===1){
        const leg=d<path.start?-1:d>path.end?1:0;
        guards.push({...centre,tick,leg});
      }
    }
    if(brake&&v.speed===0){
      if(!centre.approach)return fail('wrong-exit',centre);
      ends.push(centre);
      break;
    }
  }
  const passenger=driver.leave(h);
  if(ends.length!==2||tick>=23000||!(Math.abs(path.length-d)<.38)||v.speed!==0||street<13000||blind<200||
     !passenger||!driver.board(id,passenger,h))return fail('stop',{tick,d,path:path.length,street,blind,v:v.speed,passenger});
  return {tick,street,wheels,worst,blind,distance:v.travel,ends,guards};
}

const Width=require('./city-shuttle-corridor-width.cjs'),Express=require('./city-shuttle-express-coverage.cjs');
const {measure}=require('./city-shuttle-surface-area.cjs');
function verifier(scene,getEngine){
  return (catalogue,prior)=>{
    const item=Width.match(catalogue,prior);
    if(item?.road.id!==ID)return prior;
    const reject=why=>({...prior,proof:'unverified-bank-'+why});
    const host=catalogue.get(HOST);
    if(host?.road.id!==HOST)return reject('access');
    const e=getEngine(),plan=layout(scene,item,e);
    if(!plan)return reject('layout');
    const area=measure(item.objects.map(o=>o.v));
    if(!area||area.parts!==item.objects.length)return reject('substrate');
    const deck=Express.surfaces(item),approach=Express.surfaces(host);
    if(!deck||!approach)return reject('faces');
    // Rebuild every actual initial footprint. A failed constant offset
    // never deletes a vehicle or permits interpolation around the stop.
    const world=new Life.World();
    const trip=drive(item.road,e,world,deck,approach,plan.transition,scene,undefined,true);
    if(!trip)return reject('drive');
    const ids=new Set(world.trafficFootprints?.map(v=>v.id));
    const expected=world.vehicles.concat(Life.PARKED);
    if(ids.size!==expected.length||expected.some(v=>!ids.has(v.id)))return reject('fleet');
    const {guards,...run}=trip,cert=Width.certificate(deck.parts,guards);
    if(!cert?.traffic?.length||![-1,0,1].every(k=>cert.traffic.some(p=>p.leg===k))||
       !cert.traffic.some(p=>p.table===plan.transition.table))return reject('turn');
    return {domain:prior.domain,state:'scanned',proof:'bank-drive-or-exterior',emptyRects:[],
      claim:'own-carriageway-layer-only',road:ID,indices:item.objects.map(o=>o.index),counts:item.counts,
      plan,area,run,initialTraffic:ids.size,cert};
  };
}
module.exports={connected,strips,platform,layout,course,drive,verifier};
