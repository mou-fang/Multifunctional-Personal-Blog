/* Offline controller replay at the first bend of the airport boulevard.
 * Surface probes alone miss the front bumper's collision with the old walk. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const Scene=require('../js/city-shuttle-scene'),G=require('../js/city-shuttle-geometry');
const Streets=require('../js/city-shuttle-streets'),Drive=require('../js/city-shuttle-road-drive');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs'),{hooks,pedestrian}=require('./city-shuttle-corridor-probes.cjs');
const C=require('./city-shuttle-clearance.cjs');
const ROAD=Streets.ROADS.find(r=>r.id==='airport-link'),OWNER='metro/road-airport-link';
const OFFSETS=[2.5,4.25,6.5,8.5,11,12.75],RADIUS=21,LEAD=55;
const OLD='4bb34d77cab547f9a4f69c678272ce2ebbf9bdd82cd71ccbf4b20c2fe9796756';
const BLOCK='metro/block-airport-living',APRON=BLOCK+'/airport-community';
const extra=id=>id.startsWith(OWNER+'/corner-walk-');
function inventory(scene){
  const map=new Map();
  for(const [i,o] of scene.objects.entries())if(o.owner===OWNER){
    assert.ok(!map.has(o.id));
    map.set(o.id,{i,v:scene.packed.subarray(i*26,i*26+26)});
  }
  return map;
}
function oldWalk(){
  // Recreate only the four original records. Check the exact Float32
  // bytes against 38e0c54 before using them in a comparison.
  const b=new G.Builder('metro');
  b.site('road-airport-link','',0,0,'',()=>{
    for(const [i,seg] of Streets.segments(ROAD).segments.slice(0,2).entries()){
      const [x,y,z]=seg.a,yaw=Math.atan2(seg.delta[0],seg.delta[2]);
      const c=Math.cos(yaw),s=Math.sin(yaw),side=ROAD.width/2;
      const rim=d=>[x+d*s-side*c,y+.25,z+d*c+side*s];
      b.beam('curb-'+i+'--1-0',rim(12),rim(seg.length-12),.28,'ivory');
      b.part('sidewalk-'+i+'--1',x+seg.delta[0]/2-c*(side+2),y+.19,z+seg.delta[2]/2+s*(side+2),
        3.9,.28,seg.length,'stone',{material:2,wx:2.7,wy:3,yaw});
    }
  });
  const mesh=b.finish();
  assert.equal(crypto.createHash('sha256').update(mesh.packed).digest('hex'),OLD);
  return inventory(mesh);
}
function restore(scene){
  const map=inventory(scene),packed=scene.packed.slice();
  for(const [id,{v}] of oldWalk())packed.set(v,map.get(id).i*26);
  for(const [id,{i}] of map)if(extra(id))packed[26*i+17]=0;
  const oldPlate=new G.Builder('metro');
  oldPlate.site('block-airport-living','',-1758,1317,'',()=>{
    oldPlate.part('airport-community',0,.18,0,563,.36,191,'stone',{material:2,wx:2.8,wy:3.1});
  });
  const j=scene.objects.findIndex(o=>o.id===APRON);
  assert.ok(j>=0);
  const v=oldPlate.finish().packed;
  assert.equal(crypto.createHash('sha256').update(v).digest('hex'),
    '99831b57e9d41d0570bad03ee0352bb154f112b47fe50426c7953c113db64ddf');
  packed.set(v,j*26);
  scene.objects.forEach((o,i)=>{if(o.id.startsWith(APRON+'-'))packed[26*i+17]=0;});
  return {...scene,packed};
}
// Tangent circular turn, not a jump from one offset to the next at the
// corner vertex. Eastbound uses the outside of the curve; westbound the inside.
function path(dir,offset,radius=RADIUS,tail=LEAD){
  const [x,,z]=ROAD.points[1],phi=Math.atan2(450,70),cx=x-radius*Math.tan(phi/2),cz=z+radius;
  const r=radius+dir*offset,length=LEAD+tail+r*phi;
  function at(d){
    const approach=(dir>0?d:length-d)-LEAD;
    const angle=Math.max(0,Math.min(phi,approach/r)),u=approach-r*angle;
    const s=Math.sin(angle),c=Math.cos(angle);
    return {x:cx+r*s+u*c,z:cz-r*c+u*s,yaw:Math.PI*.5-angle+(dir>0?0:Math.PI)};
  }
  return {length,at};
}
function run(e,surfaces,dir,offset,radius=RADIUS,tail=LEAD){
  const route=path(dir,offset,radius,tail),start=route.at(0);
  const car={id:'turn',type:'car',paint:'teal',...start,y:.27};
  const drive=Drive.create([car]),h=hooks(e),clear=h.clear;
  let hit=null;
  h.clear=(...q)=>{if(clear(...q))return true;hit=q;return false;};
  assert.ok(drive.board(car.id,{x:start.x+1.62*Math.cos(start.yaw),z:start.z-1.62*Math.sin(start.yaw),y:.27},h));
  let v=drive.vehicle(),d=0,worst=0,frames=0,wheels=0,covered=0;
  while(frames<4200){
    const aim=route.at(d+(dir<0?2.5:3.4)),delta=Math.atan2(aim.x-v.pose.x,aim.z-v.pose.z)-v.pose.yaw;
    const err=Math.atan2(Math.sin(delta),Math.cos(delta)),steer=err>.004?4:err<-.004?8:0;
    const brake=route.length-d<v.speed*v.speed/25.2+.09;
    const prev=v.pose;
    v=drive.update(1/60,steer|(brake?32:v.speed>6.5?0:1),h);frames++;
    const p=v.pose,s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    const deltaD=Math.hypot(p.x-prev.x,p.z-prev.z);
    assert.ok(deltaD<.12);
    d+=deltaD;
    const target=route.at(d);
    d+=Math.min(.3,Math.max(-.3,(p.x-target.x)*Math.sin(target.yaw)+(p.z-target.z)*Math.cos(target.yaw)));
    worst=Math.max(worst,Math.hypot(p.x-target.x,p.z-target.z));
    assert.ok(worst<.5,'deviated from the target arc');
    for(const side of [-.43,.43])for(const axle of [-1.46,1.46]){
      const x=p.x+1.94*side*c+axle*s,z=p.z-1.94*side*s+axle*c;
      assert.ok(surfaces.some(q=>C.flatContains(q,[x,z,x,z])),'outside the road');
      const material=e.floor_material(x,z,.81,1.2),height=e.floor_height(x,z,.81,1.2);
      if(material!==11||!Number.isFinite(height)||Math.abs(height-.27)>=C.PAD){
        assert.ok(material===2&&Math.abs(height-.36)<C.PAD,'lost original support '+[x,z,height,material]);
        covered++;
      }
      wheels++;
    }
    if(v.blocked||brake&&v.speed===0)break;
  }
  if(!v.blocked){
    assert.ok(!hit&&v.speed===0&&Math.abs(d-route.length)<.2);
    const exit=drive.leave(h);assert.ok(exit&&drive.board(car.id,exit,h));
  }
  return {dir,offset,worst,distance:v.travel,frames,wheels,covered,blocked:v.blocked,hit};
}
function traffic(scene,e=loadPhysics(scene),tail=LEAD){
  const map=inventory(scene),surfaces=[...map.values()].map(o=>o.v).filter(v=>v[10]===11&&v[17]===1);
  return [-1,1].flatMap(dir=>OFFSETS.map(d=>run(e,surfaces,dir,d,RADIUS,tail)));
}
// Independent culprit check: re-upload the real offending instance on
// its own; a bounding-box overlap is not proof of a body collision.
function blame(scene,hit){
  const [x,y,z,r]=hit,found=[];
  for(let i=0;i<scene.objects.length;i++){
    const o=scene.objects[i],v=scene.packed.subarray(i*26,i*26+26);
    if(!v[17]||o.owner!==OWNER&&o.owner!==BLOCK)continue;
    const a=C.envelope(v);
    if(a[4]>y+r||a[5]<y-r||!C.overlap(a,[x-r,z-r,x+r,z+r]))continue;
    if(!loadPhysics({packed:v}).static_space_clear(...hit))found.push(o.id);
  }
  return found;
}
// Sample along the true offset lines, on both slab ends and either side
// of the common bisector. The twelve-metre default curb gap used to put
// both inside rims over the adjacent leg of the bend.
function walk(e){
  const [x,,z]=ROAD.points[1],phi=Math.atan2(450,70),c=Math.cos(phi),s=Math.sin(phi),t=Math.tan(phi/2);
  const west=(r,d)=>[x-d,z+r],east=(r,d)=>[x+d*c-r*s,z+d*s+r*c];
  let samples=0,worst=0,meters=0,frames=0;
  function probe([u,w]){
    const h=e.floor_height(u,w,.92,1.1),m=e.floor_material(u,w,.92,1.1);
    assert.ok(m===2&&Math.abs(h-.41)<.0015,'pavement seam '+[u,w,h,m]);
    samples++;
  }
  for(const leg of [west,east])for(const r of [17.35,17.65,18,18.5,19,19.5,20,20.4,20.72]){
    for(const d of [t*20.95-.035,t*r])
      for(let i=-250;i<=250;i++)probe(leg(r,d+i*.0002));
  }
  for(const r of [17.62,19,20.42]){
    const line=[west(r,75),west(r,t*r),east(r,75)];
    for(const a of [line,line.slice().reverse()]){
      const [u,w]=a[0],yaw=Math.atan2(a[1][0]-u,w-a[1][1]);
      assert.equal(e.reset_player(u,.41,w,yaw,0),1);
      const p=pedestrian(e);
      for(const [px,pz] of a.slice(1))p.walk(px,pz);
      const q=p.report();meters+=q.distance;frames+=q.frames;worst=Math.max(worst,q.worstStep);
    }
  }
  assert.ok(worst<.0015&&meters>695);
  return {samples,meters,frames,worst};
}

// Validate both sides of the cut in world space. These are independent
// probes of the real outer rectangle and carriage line, not the formula
// used to emit the wedges. Sample right up to the 8 mm overlap.
function frontage(e){
  let roadway=0,walkway=0,plaza=0,joints=0;
  function probe(x,z,y,m){
    const h=e.floor_height(x,z,y+.45,1.1),mat=e.floor_material(x,z,y+.45,1.1);
    assert.ok(mat===m&&Math.abs(h-y)<.001,'bad frontage '+[x,z,h,mat]);
  }
  const u=Math.hypot(70,450)/450;
  for(const side of [-1,1])for(let i=0;i<=764;i++){
    const z=1221.5+Math.min(190.997,Math.max(.003,i*.25)),x=-1650+(z-1200)*70/450;
    for(const r of [0,5,9,13,15,16,16.75]){probe(x+side*r*u,z,.27,11);roadway++;}
    for(const r of [17.3,18,19.1,20.6]){probe(x+side*r*u,z,.41,2);walkway++;}
    for(const r of [21.05,21.35,22,24,26,29,31]){probe(x+side*r*u,z,.36,2);plaza++;}
    const edge=-1650+(side===1?212.5:21.5)*70/450+side*(17.01*u-.008);
    if((edge-x)*side/u>21.05)for(const d of [-.03,-.001,-.0001,0,.0001,.001,.03]){
      probe(edge+d,z,.36,2);joints++;
    }
  }
  return {roadway,walkway,plaza,joints};
}

// Compare old and current supports of both airport circuits at their
// normal running offset. Include the physical wheel centres from Actors,
// terminal footpaths and seats. This is a non-regression check, not a
// claim that every historical route is level or every bus stop accessible.
function airportLife(e){
  const Life=require('../js/city-shuttle-life'),{BOARDABLE}=require('../js/city-shuttle-actors');
  const w=new Life.World(),h=crypto.createHash('sha256');
  const routes=w.routes.filter(r=>r.id.startsWith('airport-'));
  const vehicles=w.vehicles.filter(v=>routes.includes(v.route)),fleet={};
  for(const {spec} of vehicles)fleet[spec.type]=(fleet[spec.type]||0)+1;
  const data=new Float32Array(5);
  let wheels=0,feet=0,residents=0,seats=0;
  function probe(x,z,y){
    const ground=e.floor_height(x,z,y+.8,1.2);
    data.set([x,z,ground,e.floor_material(x,z,y+.8,1.2),e.static_space_clear(x,ground+.8,z,.29)]);
    assert.ok(Number.isFinite(ground));
    h.update(data);
  }
  for(const r of routes){
    const types=new Set(vehicles.filter(v=>v.route===r).map(v=>v.spec.type));
    const steps=Math.ceil(r._path.length);
    for(let i=0;i<steps;i++){
      const p=Streets.sample(r,r._path.length*i/steps,r.lane);
      const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
      probe(p.x,p.z,p.y);
      for(const type of types){
        const bus=type==='bus',track=bus?BOARDABLE.track:.49*(type==='van'?2.12:1.94);
        const axles=bus?[BOARDABLE.frontAxle,BOARDABLE.rearAxle]:[1.46,-1.45];
        for(const d of axles)for(const t of [-track,track]){
          probe(p.x+t*c+d*s,p.z-t*s+d*c,p.y);wheels++;
        }
      }
    }
  }
  for(const path of Life.WALK_PATHS.filter(v=>v.id.startsWith('airport-'))){
    residents+=path.people;
    for(let j=1;j<path.points.length;j++){
      const [x,y,z]=path.points[j-1],[u,v,k]=path.points[j];
      const n=Math.ceil(Math.hypot(u-x,k-z)*4);
      for(let i=0;i<=n;i++){
        const t=i/n;probe(x+(u-x)*t,z+(k-z)*t,y+(v-y)*t);feet++;
      }
    }
  }
  for(const a of Life.SOCIAL.filter(v=>v.id.startsWith('airport-'))){probe(a.x,a.z,a.y);seats++;}
  return {fleet,routes:routes.length,wheels,feet,residents,seats,digest:h.digest('hex')};
}
module.exports={frontage,airportLife,walk,ROAD,OWNER,APRON,OFFSETS,inventory,oldWalk,restore,path,run,traffic,blame};
if(require.main===module){
  const scene=Scene.build({render:true});
  console.log(JSON.stringify({actual:traffic(scene),before:traffic(restore(scene))},null,2));
}
