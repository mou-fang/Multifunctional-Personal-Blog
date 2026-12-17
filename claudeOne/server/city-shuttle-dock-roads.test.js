'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Streets=require('../js/city-shuttle-streets'),Audit=require('../js/city-shuttle-city-audit');
const Life=require('../js/city-shuttle-life'),Fabric=require('../js/city-shuttle-fabric'),Events=require('../js/city-shuttle-events');
const {physics,driveBothWays,pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');
const west=Streets.ROADS.find(r=>r.id==='port-west');

function asphalt(e,x,z){
  const y=e.floor_height(x,z,.91,1.6),mat=e.floor_material(x,z,.91,1.6);
  assert.ok(mat===11&&Math.abs(y-.27)<.001,'wrong road '+[x,z,y,mat]);
  for(const h of [.91,2.32,3.62])assert.ok(e.static_space_clear(x,h,z,.24),'body contact '+[x,h,z]);
}

test('the dry-dock spine bends through its seven yards but preserves the real approaches and four traffic lanes',t=>{
  const e=physics(),r=west,metrics=Audit.roadAudit([r],[]).motor,{length}=Streets.segments(r);
  assert.equal(r.width,28);assert.equal(r.lanes,4);
  assert.deepEqual([r.points[0],r.points.at(-1)],[[1740,.08,-2010],[1740,.08,552]]);
  assert.equal(metrics.nonOrthogonalRoutes,1);assert.ok(metrics.nonOrthogonalMeters>1700&&metrics.lengthShare>.65);
  let samples=0;
  for(let d=.01;d<length;d+=.17)for(const o of [-12,-7,-4,0,4,7,12]){
    const p=Streets.sample(r,d,o);
    asphalt(e,p.x,p.z);samples++;
  }
  for(const z of [-1390,-1190,-860,-410,254]){
    const h=z===-410?14:z===-860?11.5:11;
    for(const dir of [-1,1])for(const gap of [-.001,0,.001])for(let u=-13.99;u<14;u+=.125){
      asphalt(e,1740+u,z+dir*(h+2)+gap);
      asphalt(e,1740+u,z+dir*(h+3.95)+gap);
    }
  }
  const result=driveBothWays([r],30000);
  assert.ok(samples>105000&&result.distance>5200&&result.worst<.65&&result.turns>5000);
  t.diagnostic(JSON.stringify({samples,...result}));
});

function thereAndBack(e,walker,line){
  const p=line[0];
  assert.equal(e.reset_player(p.x,.41,p.z,0,0),1);
  for(const q of line.slice(1).concat(line.slice().reverse().slice(1)))walker.walk(q.x,q.z);
}

test('both new quayside pavements reach the original cross streets, village entrances and fire bay without jumping',t=>{
  const e=physics(),walker=pedestrian(e),{segments,length}=Streets.segments(west);
  for(const side of [-1,1])for(const offset of [2.4,3.08]){
    const at=d=>Streets.sample(west,d,side*(14+offset));
    thereAndBack(e,walker,segments.map(q=>at(q.start)).concat(at(length-.02)));
  }
  for(const [z,half,tee] of [[-1390,11],[-1190,11,true],[-860,11.5],[-410,14],[254,11,true]]){
    for(const s of [-1,1]){
      const stripe=z+s*(half+2.25);
      thereAndBack(e,walker,[{x:1759.4,z:stripe},{x:tee?1723.6:1720.6,z:stripe}]);
    }
  }
  const mouths=Fabric.LANES.filter(q=>q.id.startsWith('dock-village-cross-street-'));
  assert.equal(mouths.length,6);
  for(const q of mouths)for(const u of [-.72,0,.72])
    thereAndBack(e,walker,[{x:1719,z:q.cross+u},{x:1724.3,z:q.cross+u}]);
  thereAndBack(e,walker,[{x:1719,z:-1730},{x:1740,z:-1730}]);
  const m=walker.report();assert.ok(m.distance>21600&&m.worstStep<.18);
  t.diagnostic(JSON.stringify(m));
});

test('the live shift buses, freight routes and both response directions share the new west road rather than the previous axis',t=>{
  const e=physics(),w=new Life.World(),routes=w.routes.filter(r=>/^port(-shift)?--?1$/.test(r.id));
  const vehicles=w.vehicles.filter(v=>routes.includes(v.route));
  assert.equal(routes.length,4);assert.equal(vehicles.length,52);
  assert.equal(vehicles.filter(v=>v.spec.type==='bus').length,10);
  let tires=0;
  for(const r of routes){
    let left=0,right=0;
    for(let d=.01;d<r._path.length;d+=.27){
      const p=Streets.sample(r,d,r.lane),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
      if(p.x>=1820)continue;
      // Compare the centreline, not a 3.5 m or 4 m lane on opposite sides.
      const centre=Streets.sample(r,d,0);
      if(centre.z>-1160&&centre.z<-910){
        if(centre.x<1730)left++;
        if(centre.x>1750)right++;
      }
      for(const u of [-1.27,1.27])for(const v of [-3.38,3.32]){
        asphalt(e,p.x+c*u+s*v,p.z-s*u+c*v);tires++;
      }
    }
    assert.ok(left>10&&right>10,r.id+' did not take both bends');
  }
  for(const trip of [Events.OUT,Events.HOME]){
    const part=trip.points.filter(p=>p[2]>-1707&&p[2]<-1223&&p[0]<1770);
    assert.ok(part.some(p=>p[0]>1751)&&part.some(p=>p[0]<1731));
    for(const p of part)asphalt(e,p[0],p[2]);
  }
  assert.ok(tires>80000);t.diagnostic(JSON.stringify({tires}));
});

test('both live traffic directions yield on the bends; the response corridor is not widened onto the old axis',t=>{
  const w=new Life.World(),incident=w.events,routes=w.routes.filter(r=>/^port--?1$/.test(r.id));
  assert.equal(routes.length,2);
  const counts=[];
  for(const [phase,path] of [['dispatch',Events.OUT],['return',Events.HOME]]){
    incident.phase=phase;
    const samples=[];
    for(let d=0;d<path._path.length;d+=.95){
      const p=Streets.sample(path,d,0);
      if(p.z>-1700&&p.z<-1225&&p.x<1770)samples.push(p);
    }
    let n=0,oldMisses=0;
    for(const route of routes)for(let d=0;d<route._path.length;d+=.95){
      const p=Streets.sample(route,d,route.lane);
      if(p.z<=-1690||p.z>=-1235||p.x>1770)continue;
      const truck=samples.find(q=>Math.hypot(q.x-p.x,q.z-p.z)<=10);
      if(!truck)continue;
      incident.truck=truck;
      const v={route,distance:d,maxSpeed:9.24,pullOver:0};
      assert.ok(incident.traffic(v,.1)<v.maxSpeed&&v.pullOver>0,phase+' '+[route.id,d,p.x,p.z]);
      if(Math.abs(p.x-1740)>=9)oldMisses++;
      n++;
    }
    assert.ok(n>850&&oldMisses>240);
    counts.push([phase,n,oldMisses]);
  }
  const d=Streets.segments(west).segments.find(q=>q.a[2]===-1299).start;
  incident.truck=Streets.sample(west,d);
  for(const lane of [-10.5,-8.5,8.5,10.5]){
    const v={route:{_path:Streets.segments(west),lane},distance:d,maxSpeed:10,pullOver:0};
    assert.equal(incident.traffic(v,.1)<10,Math.abs(lane)<9);
  }
  const old={points:[[1740,.08,-1300],[1740,.08,-1298]],lane:0};
  assert.equal(incident.traffic({route:old,distance:1,maxSpeed:10,pullOver:0},.1),10);
  t.diagnostic(JSON.stringify(counts));
});

const gate=Streets.ROADS.find(r=>r.id==='port-gate');
function gateSurface(e,x,z){
  // The raised junction has the same driving material and two real slopes.
  if(Math.abs(x-2380)>24.6||Math.abs(z+860)>24.6)return asphalt(e,x,z);
  const y=e.floor_height(x,z,.91,1.6),mat=e.floor_material(x,z,.91,1.6);
  assert.ok(y>=.269&&y<.411&&mat===11,'gate table '+[x,z,y,mat]);
  for(const h of [.91,2.32,3.62])assert.ok(e.static_space_clear(x,h,z,.24),'blocked at '+[x,h,z]);
}

test('the gate boulevard turns beyond the station, passes its original elevated ramp and carries both full-size vehicle loops',t=>{
  const e=physics(),r=gate,metrics=Audit.roadAudit([r],[]).motor,{length}=Streets.segments(r);
  assert.deepEqual([r.points[0],r.points.at(-1)],[[1740,.08,-2010],[2380,.08,500]]);
  assert.equal(r.lanes,4);assert.equal(r.width,32);
  assert.equal(metrics.nonOrthogonalRoutes,1);assert.ok(metrics.nonOrthogonalMeters>1950&&metrics.lengthShare>.61);
  let samples=0;
  for(let d=.01;d<length;d+=.17)for(const o of [-14,-8,-4,0,4,8,14]){
    const p=Streets.sample(r,d,o);
    gateSurface(e,p.x,p.z);samples++;
  }
  // Truck entry: original slanted 12 m ramp footprint, including its two shoulders.
  const originalRamp=require('node:crypto').createHash('sha256');
  for(let d=0;d<26;d+=.11)for(const u of [-4.9,-3,0,3,4.9]){
    const scale=Math.hypot(30,8),x=2380+(30*d+8*u)/scale,z=-1400+(-8*d+30*u)/scale;
    if(d<22)asphalt(e,x,z);
    else{
      // Here the ramp already rises. Preserve its actual pre-bend heights
      // and materials; do not flatten the first 2.6 cm of the grade.
      const y=e.floor_height(x,z,.91,1.6),mat=e.floor_material(x,z,.91,1.6);
      assert.ok(y>.269&&y<.297&&mat===11&&e.static_space_clear(x,1.15,z,.24));
      originalRamp.update(new Float32Array([y,mat]));
    }
  }
  assert.equal(originalRamp.digest('hex'),'1be9ba712eceb88059c17a480298deb9079d2e2788fd50c1d7d4f56cd1c4af5a');
  const w=new Life.World(),routes=w.routes.filter(r=>/^port(-shift)?--?1$/.test(r.id));
  let tires=0;
  for(const route of routes){
    let bends=0;
    for(let d=.011;d<route._path.length;d+=.32){
      const p=Streets.sample(route,d,route.lane),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      if(p.x<2371&&p.x>2355&&p.z>-1150&&p.z<-960)bends++;
      for(const u of [-1.27,1.27])for(const v of [-3.38,3.32]){
        gateSurface(e,p.x+c*u+s*v,p.z-s*u+c*v);tires++;
      }
      for(const u of [-1.43,1.43])for(const v of [-5.48,0,5.48]){
        const x=p.x+c*u+s*v,z=p.z-s*u+c*v;
        assert.ok(e.static_space_clear(x,1.22,z,.22)&&e.static_space_clear(x,3.38,z,.22),
          'full coach envelope '+[route.id,d,x,z]);
      }
    }
    assert.ok(bends>55,route.id+' missed the repair-yard bend');
  }
  const result=driveBothWays([r],35000);
  assert.ok(samples>130000&&tires>190000&&result.distance>6350&&result.turns>5000&&result.worst<.6);
  t.diagnostic(JSON.stringify({samples,tires,...result}));
});

test('east terminal and four freight arms retain two continuous walks past signal equipment and the ramp',t=>{
  const e=physics(),walker=pedestrian(e),{segments,length}=Streets.segments(gate);
  for(const side of [-1,1])for(const offset of [2.4,3.08]){
    const at=d=>Streets.sample(gate,d,side*(16+offset));
    thereAndBack(e,walker,segments.map(q=>at(q.start)).concat(at(length-.02)));
  }
  for(const [z,half,tee] of [[-1190,11,true],[-860,11.5],[254,11,true]]){
    for(const s of [-1,1]){
      const stripe=z+s*(half+2.25);
      thereAndBack(e,walker,[{x:2357,z:stripe},{x:tee?2398.65:2403,z:stripe}]);
    }
  }
  let seams=0;
  for(const lip of [2293,2307])for(let i=-250;i<=250;i++)for(const z of [-2030,-2029.38,-2028.73,-2027.87,-2026]){
    const x=lip+i*.001,y=e.floor_height(x,z,.91,1.6);
    assert.ok(y>.26&&y<.44,'station edge '+[x,z,y]);seams++;
  }
  // At the gate the west pavement passes outside the signal post. It used
  // to end midway across the control box, blocking both usable tracks.
  for(let z=-884;z<-835;z+=.05)for(const offset of [2.4,2.7,3.08,3.42]){
    const x=2364-offset,y=e.floor_height(x,z,.91,1.6);
    assert.ok(y>.26&&y<.44&&e.static_space_clear(x,1.1,z,.335),'cabinet at '+[x,z,y]);
  }
  const m=walker.report();assert.ok(m.distance>25800&&m.worstStep<.18);
  t.diagnostic(JSON.stringify({seams,...m}));
});
