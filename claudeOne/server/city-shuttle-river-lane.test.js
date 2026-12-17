'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life'),Drive=require('../js/city-shuttle-road-drive');
const Aurora=require('../js/city-shuttle-aurora-traffic');
const Audit=require('../js/city-shuttle-city-audit'),Atlas=require('../js/city-shuttle-atlas');
const {upload}=require('../scripts/city-shuttle-audit-physics.cjs');
const river=Streets.ROADS.find(r=>r.id==='oldtown-riverlane');
const route={_path:Streets.segments(river)},length=route._path.length;
const sample=(d,lane)=>Streets.sample(route,d,lane);
let engine;
function physics(){
  if(engine)return engine;
  const root=path.resolve(__dirname,'..');
  const url=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
  engine=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root,url)))).exports;
  const scene=Scene.build();
  assert.ok(scene.objects.length<=460000);
  upload(engine,scene);
  return engine;
}
function hooks(e){
  return {ground:(x,z,y,d=2)=>e.floor_height(x,z,y,d),floorMaterial:e.floor_material,
    clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1,
    placePlayer:p=>e.reset_player(p.x,p.y,p.z,p.yaw,p.pitch)===1};
}

test('River Lane meets the low bridge foot, two existing shore streets and every driving graph edge',t=>{
  const registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads('city',Streets.ROADS);
  const graph=registry.graph('drive');
  assert.deepEqual(river.points[0],[-1400,.08,1176]);
  assert.deepEqual(river.points.at(-1),[350,.08,1090]);
  const links=[...new Set(graph.edges.filter(e=>e.road.id===river.id).flatMap(e=>[e.a,e.b])
    .flatMap(n=>n.links.map(([,e])=>e.road?.id)))];
  for(const id of ['oldtown-bridge','oldtown-spine','oldtown-east'])assert.ok(links.includes(id));
  assert.ok(length>1800&&length<1950);
  const metrics=Audit.roadAudit([river],require('../js/city-shuttle-fabric').LANES).motor;
  assert.ok(metrics.lengthShare>.60&&metrics.nonOrthogonalRoutes===1);
  assert.ok(graph.edges.filter(e=>e.road.id===river.id).length>=river.points.length-1);
  for(const [x,z] of [[-1400,1160],[-530,1120],[350,1120]]){
    const target=sample(x===-1400?53:x===-530?1030:length-105,0);
    const planned=graph.route({x,y:.08,z},target);
    assert.ok(planned&&planned.lengthTotal<170,'disconnected junction '+[x,z]);
  }
  t.diagnostic(JSON.stringify({length,links,curved:metrics.nonOrthogonalMeters}));
});

test('a complete 10.96 m coach clears the road on both offsets, including seams and the bridge approach',t=>{
  const e=physics();let checks=0,highest=0;
  for(let d=0;d<length;d+=.16)for(const lane of [-3.35,0,3.35]){
    const p=sample(d,lane),cos=Math.cos(p.yaw),sin=Math.sin(p.yaw);
    for(const u of [-1.35,1.35])for(const v of [-5.48,0,5.48]){
      const x=p.x+cos*u+sin*v,z=p.z-sin*u+cos*v;
      const ground=e.floor_height(x,z,.90,1.5);
      const material=e.floor_material(x,z,.90,1.5);
      assert.ok(Math.abs(ground-.27)<.016&&material===11,'lost asphalt at '+[d,lane,x,z,ground,material]);
      highest=Math.max(highest,Math.abs(ground-.27));
      for(const h of [.85,1.9,3.21])assert.equal(e.static_space_clear(x,h,z,.16),1,'body intrusion at '+[x,h,z]);
      checks++;
    }
  }
  for(const seg of route._path.segments.slice(1))for(const side of [-3.35,3.35]){
    const a=sample(seg.start-.0001,side),b=sample(seg.start+.0001,side);
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.001&&Math.cos(a.yaw-b.yaw)>.9999);
  }
  for(const x of [-1253,-994,-736,-413,-154,69])
    assert.notEqual(e.floor_material(x,1090,1,1.5),11,'obsolete straight still paved under '+x);
  t.diagnostic(JSON.stringify({checks,highest}));
});

test('real steering and braking traverse the entire river road in each direction',t=>{
  const e=physics(),world=hooks(e);
  for(const direction of [1,-1]){
    const at=d=>sample(Math.min(length-.01,Math.max(.01,direction>0?d:length-d)),direction*3.35);
    const p=at(3),car={id:'test-car',type:'car',paint:'red',x:p.x,z:p.z,y:.27,yaw:p.yaw+(direction>0?0:Math.PI)};
    const entry={x:p.x+1.65*Math.cos(car.yaw),y:.27,z:p.z-1.65*Math.sin(car.yaw)};
    const driver=Drive.create([car]);assert.ok(driver.board(car.id,entry,world));
    let v=driver.vehicle(),d=3,worst=0,n=0;
    for(;n<15000;n++){
      const remaining=length-3-d,tight=direction>0?d<144:d>length-145;
      const target=at(d+(tight?4:9));
      const turn=Math.atan2(target.x-v.pose.x,target.z-v.pose.z)-v.pose.yaw;
      const err=Math.atan2(Math.sin(turn),Math.cos(turn))+.12*v.speed*Math.sign(v.steering)*Math.log(Math.cos(v.steering));
      const gas=remaining<=v.speed*v.speed/25.2+.15?32:tight&&v.speed>8?v.speed>9?32:0:1;
      const old=v.pose;
      v=driver.update(1/60,gas|(err>.002?4:err<-.002?8:0),world);
      assert.equal(v.blocked,false,'road blocked near '+d);
      const step=Math.hypot(v.pose.x-old.x,v.pose.z-old.z);assert.ok(step<.368);d+=step;
      const near=at(d);
      d+=direction*Math.max(-.2,Math.min(.2,(v.pose.x-near.x)*Math.sin(near.yaw)+(v.pose.z-near.z)*Math.cos(near.yaw)));
      worst=Math.max(worst,Math.hypot(v.pose.x-near.x,v.pose.z-near.z));
      assert.ok(worst<1.5,'left travel lane at '+[direction,d,worst]);
      if(gas===32&&v.speed===0)break;
    }
    assert.ok(n<15000&&v.speed===0&&d>length-4&&v.travel>length-15);
    const exit=driver.leave(world);assert.ok(exit&&driver.board(car.id,exit,world));
    t.diagnostic(JSON.stringify({direction,frames:n,worst,travel:v.travel}));
  }
});

test('both original shop routes and the aurora driver still have a physical return path',t=>{
  const e=physics(),world=hooks(e);
  const shops=Life.WALK_PATHS.filter(p=>['oldtown-river-shops','oldtown-river-east'].includes(p.id));
  assert.deepEqual(shops.map(p=>p.people),[35,32]);
  let walking=0;
  for(const l of shops)for(let x=l.points[0][0];x<=l.points[1][0];x+=.25)for(const z of [1099.1,1100,1100.9]){
    const ground=e.floor_height(x,z,1,2);
    assert.ok(Math.abs(ground-.39)<.06,'old pedestrian route lost '+[x,z,ground]);
    for(const y of [.63,1.1,1.56])assert.ok(world.clear(x,ground+y,z,.43));
    walking++;
  }
  const driver=Aurora.create(),camera=[303.1,1.9,1047.1],phases=new Set();
  let parked=0,away=false;
  for(let i=0;i<4000;i++){
    driver.update(.05,{aurora:away?0:1},camera,world);
    const hazard=driver.hazards()[0];
    if(!hazard){assert.ok(away);break;}
    const state=driver.draw(null,{camera,time:i*.05,inView:()=>false}).events[0];
    phases.add(state.phase);
    if(state.phase==='photo'){
      assert.ok(Math.hypot(hazard.pose.x-301.85,hazard.pose.z-1084.57)<.05);
      parked++;if(parked>80)away=true;
    }
    if(['walking','returning','photo'].includes(state.phase)){
      assert.ok(world.clear(state.x,state.y+1.19,state.z,.35));
      assert.ok(Math.abs(e.floor_height(state.x,state.z,state.y+.55,1.5)-state.y)<.02);
    }
  }
  assert.deepEqual([...phases],['arrival','settle','exit','walking','photo','returning','board','leave']);
  assert.equal(driver.hazards().length,0);
  t.diagnostic(JSON.stringify({walking,parked,phases:[...phases]}));
});

test('no rotated 15 m square fits the new south-side quay aprons without a grounded fixture',t=>{
  const scene=Scene.build(),physical=physics();
  const facets=[],fixtures=[],sites=scene.sites.filter(s=>s.kind==='river-market');
  assert.deepEqual(sites.map(s=>s.id),['buns','ticket','fish','chess','coffee','fruit'].map(k=>'metro/river-cove-'+k));
  for(let i=0;i<scene.objects.length;i++){
    const o=scene.objects[i];
    if(o.owner!=='metro/road-oldtown-riverlane'&&!o.owner.startsWith('metro/river-cove-'))continue;
    const v=scene.packed.subarray(i*26,i*26+26);
    if(o.id.match(/\/river-walk-\d+--1-[ab]$/)){
      assert.equal(v[16],3);assert.equal(v[17],1);assert.equal(v[12],24);
      facets.push([[v[0],v[2]],[v[3],v[5]],[v[6],v[8]]]);
    }else if(o.owner.startsWith('metro/river-cove-')&&v[17]===1&&[0,2].includes(v[16])&&
        Math.abs(v[1]-v[4]-.43)<.001&&v[1]>.58){
      // Never count a decorative sign, canopy, edge marking or hidden helper.
      assert.equal(physical.static_space_clear(v[0],v[1],v[2],.05),0,o.id);
      fixtures.push([v[0],v[2]]);
    }
  }
  const radius=7.5;
  // Intersect each *actual Float32* triangle with a vertical strip and
  // bound its z extent. A square in this tiled apron contains a radius-7.5
  // disk. Its centre must therefore be at least 7.5 from BOTH z extremes.
  let worst=0,columns=0;
  for(let x=-1349;x<179;x+=.25){
    const cut=[];
    for(const triangle of facets)for(let i=0;i<3;i++){
      const [x0,z0]=triangle[i],[x1,z1]=triangle[(i+1)%3];
      if(x0>=x&&x0<=x+.25)cut.push(z0);
      if(x1!==x0)for(const edge of [x,x+.25])if((x0-edge)*(x1-edge)<=0)
        cut.push(z0+(z1-z0)*(edge-x0)/(x1-x0));
    }
    if(!cut.length)continue;
    const lo=Math.min(...cut)+radius,hi=Math.max(...cut)-radius;
    if(hi<lo)continue;
    // A single solid fixture reaching all four corners also reaches
    // this whole rectangle (convexity), including the gaps between probes.
    let bound=Infinity;
    for(const [u,v] of fixtures){
      const dx=Math.max(Math.abs(x-u),Math.abs(x+.25-u)),dz=Math.max(Math.abs(lo-v),Math.abs(hi-v));
      bound=Math.min(bound,Math.hypot(dx,dz));
    }
    assert.ok(bound<radius,'uncovered candidate centre '+[x,lo,hi,bound]);
    worst=Math.max(worst,bound);columns++;
  }
  assert.ok(columns>3100&&fixtures.length>95);
  t.diagnostic(JSON.stringify({columns,grounded:fixtures.length,worst,localOnly:true}));
});

function pedestrian(e){
  const pose=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let distance=0,worstStep=0,frames=0;
  function walk(x,z){
    for(let i=0;i<12000;i++){
      const [px,py,pz,yaw]=pose,delta=Math.hypot(x-px,z-pz);
      if(delta<.035)return;
      const turn=Math.atan2(x-px,pz-z)-yaw,dt=Math.min(1/60,delta/2.12);
      e.player_tick(dt,1,Math.atan2(Math.sin(turn),Math.cos(turn))/(dt*1.7),0);
      const step=Math.hypot(pose[0]-px,pose[2]-pz);
      assert.ok(step<.055&&pose[1]>.24&&pose[1]<.46,'left walkway '+[px,py,pz,step]);
      distance+=step;frames++;worstStep=Math.max(worstStep,Math.abs(pose[1]-py));
    }
    assert.fail('blocked crossing to '+[x,z]+' at '+pose.slice(0,3));
  }
  return {pose,walk,report:()=>({distance,frames,worstStep})};
}

test('six waterfront crossings take a walker off the cycleway and back past both sides of the counter',t=>{
  const e=physics(),{walk,pose,report}=pedestrian(e);
  for(const {x,z,bank} of Streets.RIVER_COVES){
    for(const side of [-1.7,0,1.7])for(let d=1055.5;d<bank-9.9;d+=.02){
      const h=e.floor_height(x+side,d,1,1.5);
      assert.ok(h>.366&&h<.436,'unbridged mud '+[x+side,d,h]);
    }
    assert.equal(e.reset_player(x,.37,1050,0,0),1);
    assert.ok(Math.hypot(pose[0]-x,pose[2]-1050)<.001);
    walk(x,z-1.9);walk(x-2,z-1.9);walk(x-2,z+1.26);walk(x,z+1.26);walk(x,1100);
    walk(x,z+1.26);walk(x+2,z+1.26);walk(x+2,z-1.9);walk(x,z-1.9);walk(x,1050);
  }
  const {distance,worstStep,frames}=report();
  assert.ok(distance>620&&worstStep<.17);
  t.diagnostic(JSON.stringify({distance,frames,worstStep}));
});

test('original river shoppers branch off, meet seven real hosts, and rejoin without losing a route metre',t=>{
  const e=physics(),h=hooks(e),world=new Life.World();
  const ids=Streets.RIVER_COVES.map(c=>c.id);
  const {ActivityAnchors}=require("../js/city-shuttle-street-visits");
  // This legacy contract measures the original six counters and their
  // original closing hours. The new adjacent covered desks have their
  // own high/low stance, interruption and full-population replay tests.
  const original=[...world.activityAnchors.index.anchors.values()].filter(a=>ids.includes(a.id));
  assert.equal(original.length,6);
  const slots=world.activityAnchors=new ActivityAnchors(original);
  // Keep the isolated clock loop on the six indexed counters.
  world.dailyStaff=world.dailyStaff.filter(host=>ids.includes(host.activityAnchor));
  world.people=world.people.filter(p=>['oldtown-river-shops','oldtown-river-east'].includes(p.path?.id)||ids.includes(p.activityAnchor));
  world.vehicles=[];world.routes=[];
  const walkers=world.people.filter(p=>p.path);
  assert.equal(walkers.length,67);assert.equal(world.riverStaff.length,7);
  for(const host of world.riverStaff){
    const {x,y,z}=host.pose,site=slots.match(host);
    assert.equal(site.anchor.facilityId,'metro/'+host.activityAnchor+'/counter');
    assert.equal(site.slot.fixed,host.id);
    assert.ok(Math.abs(e.floor_height(x,z,y+.06,.5)-y)<.01);
    if(host.mode==='sit'){
      for(const dx of [-.15,0,.15])assert.ok(Math.abs(e.floor_height(x+dx,z,y+.65,1)-y-.41)<.01);
    }else assert.equal(e.static_space_clear(x,y+.62,z,.38),1);
    assert.equal(e.static_space_clear(x,y+1.34,z,.25),1);
  }
  const live=new Map(),arrivals=new Map(),rendered=new Set(),closing=125;
  let longest=0,completed=0,peak=0,afterClosing=0,guestSeconds=0;
  for(let i=0;i<=1700;i++){
    const now=i/10,env={clock:{minutes:now<closing?720:1380,quiet:0}};
    world.update(now,h,null,env);
    peak=Math.max(peak,slots.active.size);
    const observed=new Set();
    for(const p of walkers){
      const trip=p.activityTrip;
      let prior=live.get(p.id);
      if(!trip&&!prior)continue;
      if(prior){
        assert.equal(p.distance,prior.meter);
        assert.equal(p.path.id,prior.path);
        const step=Math.hypot(p.pose.x-prior.x,p.pose.z-prior.z);
        assert.ok(step<.144,'walked through a stall: '+p.id);longest=Math.max(longest,step);
      }
      if(!trip){
        assert.deepEqual(prior.phases,['approach','dwell','return']);
        assert.ok(Math.hypot(p.pose.x-prior.entry[0],p.pose.z-prior.entry[2])<.035);
        live.delete(p.id);completed++;if(now>=closing)afterClosing++;
        continue;
      }
      const id=trip.anchor.id;
      assert.ok(!observed.has(id),'two guests in one counter aisle');observed.add(id);
      assert.equal(slots.reserved.get(trip.slot.id),p.id);
      assert.ok(Math.abs(e.floor_height(p.pose.x,p.pose.z,.91,1.5)-p.pose.y)<.024);
      assert.equal(e.static_space_clear(p.pose.x,p.pose.y+1.30,p.pose.z,.22),1);
      if(!prior){
        assert.ok(now<closing);
        prior={entry:trip.entry.slice(),meter:p.distance,path:p.path.id,phases:[]};
        live.set(p.id,prior);
      }
      if(prior.phases.at(-1)!==trip.phase)prior.phases.push(trip.phase);
      prior.x=p.pose.x;prior.z=p.pose.z;
      if(trip.phase!=='dwell')continue;
      assert.ok(slots.match(p).mobile);
      const hosts=world.riverStaff.filter(q=>q.activityAnchor===id&&!q.hidden);
      assert.equal(hosts.length,id.endsWith('chess')?2:1);
      if(!arrivals.has(id))arrivals.set(id,new Set());
      arrivals.get(id).add(p.id);guestSeconds+=.1;
      if(rendered.has(id))continue;
      const {x,z}=Streets.RIVER_COVES.find(c=>c.id===id),actors=new Map();
      world.frame([x,1.9,z+6,0,0],h.ground,16/9,true,null,env,(id,at,profile,mode)=>actors.set(id,mode));
      for(const host of hosts)assert.equal(actors.get(host.id),host.mode);
      assert.equal(actors.get(p.id),trip.slot.mode);rendered.add(id);
    }
    assert.equal(slots.active.size,live.size);
    assert.equal(slots.reserved.size,live.size);
  }
  assert.deepEqual(new Set(ids),rendered);
  assert.ok(peak>=3&&afterClosing>0&&completed>=12);
  for(const q of arrivals.values())assert.ok(q.size>=2);
  assert.equal(live.size,0);assert.ok(world.riverStaff.every(p=>p.hidden));
  assert.ok(walkers.every(p=>p.routeTravel>10));
  t.diagnostic(JSON.stringify({completed,peak,longest,afterClosing,guestSeconds,localOnly:true}));
});

test('walking the full six-shop music route works in both directions across Qilou Middle Street',t=>{
  const e=physics(),{pose,walk,report}=pedestrian(e);
  const {RiverChime}=require('../js/city-shuttle-street-visits');
  const Sessions=require('../js/city-shuttle-interactions');
  const session=Sessions.createSession([new RiverChime(Streets.RIVER_COVES).mission]);
  const stops=require('../js/city-shuttle-city').MAP.landmarks.filter(p=>p.id.startsWith('river-chime-'));
  assert.equal(stops.length,6);
  let probes=0;
  for(let z=1097.20;z<=1100.91;z+=.1)for(let x=-545;x<=-515;x+=.02){
    const floor=e.floor_height(x,z,1.2,1.7);
    assert.ok(floor>.258&&floor<.446,'fall at '+[x,z,floor]);probes++;
  }
  for(const series of [stops,stops.slice().reverse()]){
    assert.equal(e.reset_player(series[0].x,.43,1100,0,0),1);
    for(const q of series){
      walk(q.x,1100);walk(q.x,q.z);
      const eye={x:pose[0],y:pose[1]+e.player_eye_height(),z:pose[2]};
      const canReach=(a,b)=>e.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98;
      assert.equal(session.nearby(eye,{canReach})?.id,q.id);
      walk(q.x,1100);
    }
  }
  assert.ok(report().distance>2880&&report().worstStep<.17);
  t.diagnostic(JSON.stringify({...report(),probes}));
});
