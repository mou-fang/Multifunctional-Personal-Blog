'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life'),Drive=require('../js/city-shuttle-road-drive');
const Audit=require('../js/city-shuttle-city-audit'),Atlas=require('../js/city-shuttle-atlas');
const {physics,hooks,driveBothWays}=require('../scripts/city-shuttle-corridor-probes.cjs');
const stations=Streets.ROADS.filter(r=>r.station);
test('station spurs go around the halls and still reach all four original avenue intersections',t=>{
  assert.deepEqual(stations.map(r=>r.id),['rail-access-west','rail-terminal-west','rail-access-east','rail-terminal-east']);
  assert.deepEqual(stations.map(r=>r.points.at(-1)),[-1660,-2230,1710,2300].map(x=>[x,.08,-2010]));
  const registry=new Atlas.WorldMetadataRegistry();registry.setRoads('city',Streets.ROADS);
  const graph=registry.graph('drive'),meters=[];
  for(const road of stations){
    const {length}=Streets.segments(road),[x,y,z]=road.points.at(-1);
    const target=Streets.sample(road,4,0),links=graph.edges.filter(e=>e.road.id===road.id);
    assert.ok(links.length>=road.points.length-1);
    for(const s of [-1,1]){
      const route=graph.route({x:x+s*23,y,z},target);
      assert.ok(route&&route.lengthTotal>length-5&&route.lengthTotal<length+27,road.id+' lost junction');
    }
    const motor=Audit.roadAudit([road],require('../js/city-shuttle-fabric').LANES).motor;
    assert.equal(motor.nonOrthogonalRoutes,1);
    meters.push({id:road.id,length,off:motor.nonOrthogonalMeters});
  }
  t.diagnostic(JSON.stringify(meters));
});

test('continuous 10.96 m coach support and clearance including the last bay wall and both arterial edges',t=>{
  const e=physics();let probes=0,largest=0;
  function check(x,z,label){
    const top=e.floor_height(x,z,1,1.6),material=e.floor_material(x,z,1,1.6);
    if(Math.abs(top-.27)>.014||material!==11)assert.fail('bad wheel at '+[label,x,z,top,material]);
    for(const h of [.85,1.65,2.74,3.64])if(!e.static_space_clear(x,h,z,.16))assert.fail('blocked coach at '+[label,x,h,z]);
    probes++;largest=Math.max(largest,Math.abs(top-.27));
  }
  for(const road of stations){
    const path=Streets.segments(road);
    for(let d=0;d<path.length;d+=.12)for(let lane of [-1,0,1]){
      const p=Streets.sample(road,d,lane*road.width*.25),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      for(const u of [-1.35,1.35])for(const v of [-5.48,-2.5,0,2.5,5.48])
        check(p.x+c*u+s*v,p.z-s*u+c*v,road.id);
    }
    for(const seg of path.segments.slice(1))for(const side of [-1,1]){
      const a=Streets.sample(road,seg.start-.0001,side*road.width*.25);
      const b=Streets.sample(road,seg.start+.0001,side*road.width*.25);
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.001&&Math.cos(a.yaw-b.yaw)>.99999);
    }
    const [x,,z]=road.points.at(-1);
    for(let dx=-19;dx<19;dx+=.12)for(const dz of [-12,-9,-4.4,0,4.4,9,12])check(x+dx,z+dz,road.station.host);
    for(const dx of [-5,0,5]){
      const south=z+Streets.ROADS.find(r=>r.id===road.station.host).width*.5+2;
      assert.ok(Math.abs(e.floor_height(x+dx,south,.95,1.4)-.41)<.01,'opposite walk removed');
    }
  }
  // The eastern transfer is 30 m upstream of a T-junction. Both the
  // port arm and the opposite through arm used to carry an uncut sidewalk.
  for(let x=1692;x<=1758;x+=.2)for(let z=-2024.8;z< -1995.1;z+=.2)check(x,z,'east-west');
  for(let x=1726.2;x<1753.9;x+=.2)for(let z=-2010;z< -1984;z+=.2)check(x,z,'port-turn');
  assert.ok(probes>210000);
  t.diagnostic(JSON.stringify({probes,largest}));
});

test('both retained passenger walks and the old hall and bus doorways reach the new pavement',t=>{
  const e=physics(),h=hooks(e),w=new Life.World(),walks=['western-terminal-approach','rail-access-east'];
  w.people=w.people.filter(p=>walks.includes(p.path?.id));w.routes=[];w.vehicles=[];
  assert.equal(w.people.length,28);
  let probes=0;
  for(const route of Life.WALK_PATHS.filter(p=>walks.includes(p.id))){
    const [a,b]=route.points;
    for(let z=a[2];z<=b[2];z+=.05)for(const side of [-.92,-.48,0,.48,.92]){
      const x=a[0]+side,y=e.floor_height(x,z,1.22,2);
      assert.ok(Math.abs(y-.39)<.09&&e.static_space_clear(x,y+.63,z,.44),route.id+' passenger clipped');
      probes++;
    }
  }
  for(let i=0;i<=760;i++)w.update(i/10,h);
  for(const p of w.people)assert.ok(p.routeTravel>46,p.id+' did not leave the platform');
  for(const [x0,x1,z] of [[-1660,-1672,-2122],[2298,2285,-2157]]){
    for(let x=x0;x>x1;x-=.04){
      const floor=e.floor_height(x,z,1,1.5);
      assert.ok(floor>=.34&&floor<=.44&&e.static_space_clear(x,floor+.75,z,.36),'station door '+[x,z]);
      probes++;
    }
  }
  t.diagnostic(JSON.stringify({probes,residents:w.people.length}));
});

test('on-foot boarding, real steering in both lanes, braking and re-boarding at the other end',t=>{
  t.diagnostic(JSON.stringify(driveBothWays(stations)));
});

test('eight parked station cars have eight supported bays and emerge past their real neighbours',t=>{
  const e=physics(),w=new Life.World(),cars=Streets.STATION_CARS,scene=Scene.build();
  assert.equal(new Set(cars.map(v=>v.id)).size,8);
  assert.deepEqual(cars,stations.flatMap(r=>r.station.stop.cars));
  assert.deepEqual(Life.PARKED.filter(p=>cars.includes(p)),cars);
  w.people=w.people.filter(p=>['western-terminal-approach','rail-access-east'].includes(p.path?.id));
  let ticks=0,meters=0,probes=0,walkers=new Set();
  for(const r of stations){
    const stop=r.station.stop,side=stop.side,owner='metro/road-'+r.id;
    const marks=scene.objects.filter(o=>o.owner===owner&&o.id.includes('/stand-'));
    assert.equal(marks.length,16);
    const eye=[stop.x,1.9,stop.z-10,Math.PI,0];
    const f=w.frame(eye,hooks(e).ground,16/9,true);
    for(const car of stop.cars){
      const driver=Drive.create(w),h={...hooks(e),traffic:(x,z,y,rad,id)=>w.trafficNear(x,z,y,rad,id,driver)};
      w.trafficFootprints=null;
      const shell=f.objects.filter(o=>o.owner==='living/vehicle-'+car.id&&o.id.endsWith('chassis'));
      assert.equal(shell.length,1,'not one real rendered car for '+car.id);
      assert.ok(driver.parked(car,h.ground).spec.parked);
      const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
      for(let u=-1;u<=1;u+=.25)for(let j=-24;j<=24;j++){
        const x=car.x+c*u+s*j/10,z=car.z-s*u+c*j/10;
        assert.ok(Math.abs(e.floor_height(x,z,.94,1.48)-.272)<.004,'parking apron unsupported '+[car.id,x,z]);
        assert.equal(e.floor_material(x,z,.94,1.48),11);
        assert.equal(e.static_space_clear(x,1.1,z,.20),1);probes++;
      }
      // Walk up on the curb side, not an arbitrary point in the travel lane.
      const entry={x:car.x+1.65*side*c,y:.272,z:car.z-1.65*side*s};
      assert.equal(e.reset_player(entry.x,entry.y,entry.z,0,0),1);
      assert.equal(driver.candidate(entry,h)?.id,car.id);
      assert.ok(driver.board(car.id,entry,h));
      assert.equal(driver.parked(car,h.ground),null);
      let v=driver.vehicle();
      for(let n=0;n<500;n++){
        if(!(ticks%6))w.update(ticks/60,h,null,{road:driver,clock:{minutes:720,quiet:0}});
        const {x,z,yaw}=v.pose,targetZ=z+6.35,i=r.points.findIndex(q=>q[2]>=targetZ);
        const a=r.points[i-1],b=r.points[i];
        const targetX=a[0]+(b[0]-a[0])*(targetZ-a[2])/(b[2]-a[2])+side*r.width*.25;
        const turn=Math.atan2(targetX-x,targetZ-z)-yaw;
        const flags=(v.travel>=14?32:v.speed<=4.2?1:0)|(turn>.015?4:turn<-.015?8:0);
        v=driver.update(1/60,flags,h);ticks++;
        assert.equal(v.blocked,false,car.id+' is boxed in');
        assert.ok(v.pose.y>.241&&v.pose.y<.28,'drove over a curb');
        if(v.travel>=14&&v.speed===0)break;
      }
      assert.ok(v.travel>=14&&v.speed===0);
      meters+=v.travel;
      const exit=driver.leave(h);assert.ok(exit&&driver.board(car.id,exit,h));
    }
  }
  for(const p of w.people)if(p.routeTravel>10)walkers.add(p.id);
  assert.equal(walkers.size,28);
  t.diagnostic(JSON.stringify({ticks,meters,probes,vehicles:w.vehicles.length,activePassengers:walkers.size}));
});
