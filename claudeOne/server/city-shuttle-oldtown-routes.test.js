'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Streets=require('../js/city-shuttle-streets'),Fabric=require('../js/city-shuttle-fabric');
const Audit=require('../js/city-shuttle-city-audit'),Atlas=require('../js/city-shuttle-atlas');
const {physics,driveBothWays,pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');
const lanes=Streets.ROADS.filter(r=>r.aprons);
const junctions={
  'oldtown-south-local':[[-1464,1950,'oldtown-centre-local'],[-1060,1950,'oldtown-west-local'],
    [-530,1950,'oldtown-spine'],[-162,1950,'oldtown-east-local'],[350,1950,'oldtown-east']],
  'oldtown-centre-local':[[-1450,2170,'oldtown-south'],[-1464,1950,'oldtown-south-local'],
    [-1060,1552,'oldtown-west-local'],[-530,1552,'oldtown-spine'],[-170,1552,'oldtown-east-local'],[350,1552,'oldtown-east']],
  'oldtown-west-local':[[-1060,1200,'oldtown-north'],[-1060,1444,'oldtown-market-local'],
    [-1060,1552,'oldtown-centre-local'],[-1060,1950,'oldtown-south-local'],[-1060,2170,'oldtown-south']],
  'oldtown-east-local':[[-170,1200,'oldtown-north'],[-170,1552,'oldtown-centre-local'],
    [-162,1950,'oldtown-south-local'],[-160.5,2170,'oldtown-south']],
  'oldtown-market-local':[[-1450,1200,'oldtown-north'],[-1060,1444,'oldtown-west-local'],[-530,1450,'oldtown-spine']]
};

test('former dirt ends and buried streets meet actual drive-graph junctions, not map-only links',t=>{
  assert.deepEqual(new Set(lanes.map(r=>r.id)),new Set(Object.keys(junctions)));
  const registry=new Atlas.WorldMetadataRegistry();registry.setRoads('city',Streets.ROADS);
  const graph=registry.graph('drive');
  for(const road of lanes){
    const nodes=graph.edges.filter(e=>e.road.id===road.id).flatMap(e=>[e.a,e.b]);
    for(const [x,z,host] of junctions[road.id]){
      const n=nodes.find(v=>Math.hypot(v.x-x,v.z-z)<.001);
      assert.ok(n&&n.links.some(([,e])=>e.road?.id===host),'detached '+host+' near '+[x,z]);
    }
    const {length}=Streets.segments(road);
    const {nonOrthogonalMeters:off,nonOrthogonalRoutes:curved}=Audit.roadAudit([road],Fabric.LANES).motor;
    assert.ok(curved===1&&off>length*.55);
    t.diagnostic(JSON.stringify({id:road.id,length,off}));
  }
});

test('continuous two-way 10.96m coach clearance and three foot lines per side through every bend',t=>{
  const e=physics();let wheels=0,feet=0;
  for(const road of lanes){
    const {length,segments}=Streets.segments(road);
    for(const seg of segments.slice(1))for(const side of [-1,1]){
      const a=Streets.sample(road,seg.start-.0001,side*road.width*.25);
      const b=Streets.sample(road,seg.start+.0001,side*road.width*.25);
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.001&&Math.cos(a.yaw-b.yaw)>.99999);
    }
    for(let d=.01;d<length;d+=.16)for(const lane of [-1,0,1]){
      const p=Streets.sample(road,d,lane*road.width*.25),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      for(const u of [-1.35,1.35])for(const v of [-5.48,-2.5,0,2.5,5.48]){
        const x=p.x+c*u+s*v,z=p.z-s*u+c*v;
        const top=e.floor_height(x,z,1,1.6),material=e.floor_material(x,z,1,1.6);
        const ramp=road.id==='oldtown-centre-local'?Math.min(.14,Math.max(0,.028*(18.5-Math.abs(x+530)))):0;
        if(Math.abs(top-.27-ramp)>.0015||material!==11)assert.fail('bad wheel at '+[road.id,x,z,top,material]);
        for(const h of [.85,1.65,2.74,3.64])if(!e.static_space_clear(x,h,z,.16))assert.fail('blocked coach at '+[road.id,x,h,z]);
        wheels++;
      }
      if(lane)for(const margin of [1.65,2.02,2.45]){
        const {x,z}=Streets.sample(road,d,lane*(road.width*.5+margin)),y=e.floor_height(x,z,1,1.6);
        if(y<.24||y>.453||!e.static_space_clear(x,y+.65,z,.28))assert.fail('footway '+[road.id,x,y,z,d]);
        feet++;
      }
    }
  }
  assert.ok(wheels>1400000&&feet>280000);
  t.diagnostic(JSON.stringify({wheels,feet}));
});

test('lowered corners close the five-centimetre gutters and the crescent outside the old northern end cap',()=>{
  const e=physics();
  for(const road of lanes){
    const {length,segments}=Streets.segments(road);
    for(const [x,z] of junctions[road.id]){
      const at=segments.find(s=>s.a[0]===x&&s.a[2]===z)?.start??length;
      for(let d=Math.max(.001,at-16);d<Math.min(at+16,length);d+=.018){
        for(const side of [-1,1])for(const margin of [.68,1.62,2.49,2.98]){
          const p=Streets.sample(road,d,side*(road.width*.5+margin));
          if(e.floor_height(p.x,p.z,1,1.6)<.26)assert.fail('broken apron at '+[p.x,p.z]);
        }
      }
    }
  }
});

test('physical steering, final stop, safe exit and re-entry in each direction',t=>{
  t.diagnostic(JSON.stringify(driveBothWays(lanes,25000)));
});

test('original WASM walker follows both raised footways and crosses intersecting roads without jumping',t=>{
  const e=physics(),{walk,pose,report}=pedestrian(e);
  for(const road of lanes)for(const dir of [-1,1]){
    const {length}=Streets.segments(road);
    const at=d=>Streets.sample(road,dir>0?d:length-d,dir*(road.width*.5+2.02));
    const p=at(.01);
    assert.equal(e.reset_player(p.x,e.floor_height(p.x,p.z,1,1.6),p.z,0,0),1);
    assert.ok(Math.hypot(pose[0]-p.x,pose[2]-p.z)<.001);
    for(let d=1;d<length;d++){
      const q=at(d);walk(q.x,q.z);
    }
  }
  const {distance,frames,worstStep}=report();
  assert.ok(distance>15000&&worstStep<.17);
  t.diagnostic(JSON.stringify({distance,frames,worstStep}));
});

test('all twelve inhabited west mouths of the old midrise courts can reach the new book lane and return',t=>{
  const Life=require('../js/city-shuttle-life');
  const road=lanes.find(r=>r.id==='oldtown-east-local');
  const mouths=Life.WALK_PATHS.filter(p=>/^oldtown-midrise-(court-\d-0-0-(north|south)|frontage-\d-0-(north|south)-0)$/.test(p.id));
  assert.equal(mouths.length,12);assert.equal(mouths.reduce((sum,v)=>sum+v.people,0),198);
  const {segments}=Streets.segments(road);
  const e=physics(),{walk,report}=pedestrian(e);let checks=0;
  for(const mouth of mouths){
    const [x,,z]=mouth.points[0];
    const seg=segments.find(s=>s.a[2]<=z&&s.b[2]>=z);
    const west=seg.a[0]+(z-seg.a[2])*seg.delta[0]/seg.delta[2]+7.35;
    for(const off of [-.55,0,.55])for(let u=west;u<=x+.1;u+=.04){
      const y=e.floor_height(u,z+off,1,1.6);
      if(y<.30||y>.44||!e.static_space_clear(u,y+.64,z+off,.28))assert.fail(mouth.id+' gap '+[u,z+off,y]);
      checks++;
    }
    assert.equal(e.reset_player(x,e.floor_height(x,z,1,1.6),z,0,0),1);
    walk(west,z);walk(x,z);
  }
  const {distance,worstStep,frames}=report();
  assert.ok(distance>100&&worstStep<.11);
  t.diagnostic(JSON.stringify({mouths:mouths.length,checks,distance,worstStep,frames}));
});

test('Banyan Lane joins 21 real aisle ends on both sides, including the occupied market west ramp',t=>{
  const Life=require('../js/city-shuttle-life');
  const mouths=Life.WALK_PATHS.filter(p=>/^(nancang-(cross-street-|tailor-row|south-row|market-through)|loom-(court-cross-street-|market-east))/.test(p.id));
  assert.equal(mouths.length,21);assert.equal(mouths.reduce((n,q)=>n+q.people,0),110);
  const road=lanes.find(r=>r.id==='oldtown-west-local'),{segments}=Streets.segments(road);
  const e=physics(),{walk,report}=pedestrian(e);let checks=0;
  for(const p of mouths){
    const dir=p.id.startsWith('nancang')?1:-1;
    const [x,,z]=dir>0?p.points[0]:p.points.at(-1);
    const seg=segments.find(s=>s.a[2]<=z&&s.b[2]>=z);
    const shoulder=seg.a[0]+(z-seg.a[2])*seg.delta[0]/seg.delta[2]+dir*7.35;
    const end=p.id==='nancang-market-through'?-1046.25:x;
    for(const off of [-.49,0,.49])for(let u=shoulder;dir*(end-u)>=0;u+=dir*.05){
      const y=e.floor_height(u,z+off,1,1.6);
      if(y<.30||y>.44||!e.static_space_clear(u,y+.64,z+off,.28))assert.fail(p.id+' gap '+[u,z+off,y]);
      checks++;
    }
    assert.equal(e.reset_player(end,e.floor_height(end,z,1,1.6),z,0,0),1);
    walk(shoulder,z);walk(end,z);
  }
  const {distance,worstStep,frames}=report();
  assert.ok(distance>250&&worstStep<.12);
  t.diagnostic(JSON.stringify({mouths:mouths.length,checks,distance,worstStep,frames}));
});

test('four school approaches cross at grade, and the market slope also clears passing pedestrians',t=>{
  const e=physics(),{walk,report}=pedestrian(e);
  let probes=0;
  function roundTrip(x,z,gx,gz){
    assert.equal(e.reset_player(x,e.floor_height(x,z,1,1.6),z,0,0),1);
    walk(gx,gz);walk(x,z);
  }
  for(const [cx,n,s] of [[-1443,1942,1957],[-1100.55,1944,1959],
    [-991.65,1939.35,1961.95],[-609.6,1936.65,1968.28]]){
    for(let i=-24;i<=24;i++){
      const x=cx+i*.05;
      roundTrip(x,n,x,s);
      for(let z=n;z<=s;z+=.02){
        const y=e.floor_height(x,z,.9,1.4);
        if(y<.26||y>.45||!e.static_space_clear(x,y+.66,z,.28))assert.fail('gate '+[x,y,z]);
        probes++;
      }
    }
  }
  // A 3.9 m tilted pavement used to meet Shidong's shorter ramp
  // with a perpendicular ledge, snagging walkers at 1.65 m in.
  for(const side of [-1,1]){
    const z=1950+side*6.75;
    assert.ok(Math.abs(e.floor_height(-609.6,z,1,1.6)-.41)<.001);
    for(const off of [1.65,2.02,2.45])roundTrip(-616,1950+side*(5+off),-603,1950+side*(5+off));
  }
  const {distance,frames,worstStep}=report();
  assert.ok(distance>8300&&probes>200000&&worstStep<.17);
  t.diagnostic(JSON.stringify({probes,distance,frames,worstStep}));
});
