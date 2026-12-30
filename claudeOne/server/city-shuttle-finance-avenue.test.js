'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const G=require('../js/city-shuttle-geometry'),S=require('../js/city-shuttle-streets');
const N=require('../js/city-shuttle-neighborhoods'),Life=require('../js/city-shuttle-life');
const {measure}=require('../scripts/city-shuttle-road-budget.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {driveBothWays,hooks,pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');
const road=S.ROADS.find(r=>r.id==='financial-east');
const owned=new Set(['road-financial-east','road-west-connector','junction-financial-east-south','block-financial-street-life']);
const neighbours=new Set(['road-science-west','road-science-cross','road-financial-north','road-financial-south',
  'road-north-riverwalk','block-civic-birdnest','block-financial-trio-infill-east','block-financial-northeast',
  'block-financial-river-infill','block-financial-southeast']);
function district(compact,full){
  const b=new G.Builder('metro'),site=b.site;
  if(compact)b.paintRuns=[];
  b.site=function(id,...args){
    return owned.has(id)||full&&neighbours.has(id)?site.call(this,id,...args):{};
  };
  S.author(b);N.author(b);
  return {...b.finish(),paintRuns:b.paintRuns};
}
const scene=district(true,true),e=loadPhysics(scene);

test('Finance East retains the four lanes and the original river and stadium ends',t=>{
  const packet=district(true,false),draw=district(false,false),m=measure(road,'motor');
  // This fixture also carries the adjoining connector, originally 90
  // records and 93 just before the west ridge was built. Keep its old
  // junction changes here, accounting for the new survey separately.
  const ridge=packet.objects.filter(o=>o.owner==='metro/road-west-connector').length-93;
  assert.ok(ridge>0&&ridge<=1050);
  const fixtureDelta=packet.objects.length-(119+90+50+35),delta=fixtureDelta-ridge;
  assert.deepEqual(packet.paintRuns.map(p=>p.road),['financial-east','west-connector']);
  assert.deepEqual(S.expandPaint(packet.packed,packet.paintRuns),draw.packed);
  assert.deepEqual(S.expandPaint(packet.packed,S.packPaintRuns(packet.paintRuns)),draw.packed);
  assert.deepEqual([road.width,road.lanes,road.points[0],road.points.at(-1)],[26,4,[-890,.08,-1900],[-890,.08,625]]);
  assert.ok(delta<=1300&&m.majority&&m.off>1700&&m.slope>260);
  for(const z of [-1380,-1050,-710,-630])for(const x of [-902,-890,-878]){
    assert.equal(e.floor_material(x,z,1,2),11);
  }
  const drive=driveBothWays([road],21000,e);
  assert.ok(drive.distance>5100&&drive.worst<.4);
  t.diagnostic(JSON.stringify({m,delta,ridge,fixtureDelta,compact:packet.objects.length,expanded:draw.objects.length,drive}));
});

test('the raised signal table joins both inner tyre lines and the walk behind the cabinet',t=>{
  const p=pedestrian(e);
  function roundTrip(x,start,end){
    assert.equal(e.reset_player(x,e.floor_height(x,start,.95,2),start,0,0),1);
    p.walk(x,end);p.walk(x,start);
  }
  // The old 14 cm lip arrested a pedestrian 5–22 cm inside the lane
  // on the return. Check both approaches, including the next street mouth.
  for(const sign of [-1,1])for(const inset of [.05,.14,.22]){
    const x=-890+sign*(13-inset);
    roundTrip(x,inset===.14?-844:-745,inset===.14?-605:-675);
    for(let z=-734;z<=-686;z+=.125){
      const rise=Math.max(0,Math.min(.14,(21.5-Math.abs(z+710))*.028));
      assert.equal(e.floor_material(x,z,.95,2),11);
      assert.ok(Math.abs(e.floor_height(x,z,.95,2)-.27-rise)<.002);
      assert.equal(e.static_space_clear(x,1.3,z,.48),1);
    }
  }
  for(const x of [-906.1,-905.72])roundTrip(x,-745,-675);
  const result=p.report();
  assert.ok(result.worstStep<.025);
  t.diagnostic(JSON.stringify(result));
});

test('the two bends meet the bus straight without either end catching a heel',t=>{
  const p=pedestrian(e),path=S.segments(road);
  for(const z of [-850,-602]){
    const {start}=path.segments.find(s=>s.a[2]===z);
    for(const side of [-1,1])for(const inset of [.05,.14,.22]){
      const [a,b,c]=[-5,0,5].map(d=>S.sample(road,start+d,side*(13-inset)));
      assert.equal(e.reset_player(a.x,e.floor_height(a.x,a.z,.95,2),a.z,0,0),1);
      for(const point of [b,c,b,a])p.walk(point.x,point.z);
    }
  }
  const result=p.report();
  assert.ok(result.distance>238&&result.worstStep<.002);
  t.diagnostic(JSON.stringify(result));
});

test('the two old east approach endpoints still depend on every intervening link',()=>{
  const Atlas=require('../js/city-shuttle-atlas'),Bank=require('../scripts/city-shuttle-bank-coverage.cjs');
  const registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads('city',S.ROADS.filter(v=>/^(financial-|science-|west-connector)/.test(v.id)));
  const graph=registry.graph('drive'),north=S.ROADS.find(v=>v.id==='financial-north');
  const check=g=>Bank.connected(g,north,Life.CIRCUITS.find(v=>v.id==='financial'));
  assert.equal(check(graph).links,75);
  for(const z of [-1787,-1242]){
    const edge=graph.edges.find(q=>q.road===road&&(q.a.z===z||q.b.z===z));
    assert.ok(edge);
    assert.equal(check({...graph,edges:graph.edges.filter(q=>q!==edge)}),null);
  }
});

test('both coach directions use the office bends and retain the boarding lane',t=>{
  const w=new Life.World(),routes=w.routes.filter(r=>r.id.startsWith('financial-'));
  const fleet=w.vehicles.filter(v=>routes.includes(v.route));
  assert.deepEqual([routes.length,fleet.length,fleet.filter(v=>v.spec.type==='bus').length],[2,40,6]);
  assert.deepEqual(routes.flatMap(r=>r.busStops.map(p=>[r.id,p.x,p.z])),[['financial-1',-890,-829]]);
  let samples=0;
  for(const r of routes){
    let bends=0;
    for(let d=.01;d<r._path.length;d+=.88){
      const p=S.sample(r,d,r.lane);
      if(p.x< -927)continue;
      if(p.x> -874)bends++;
      const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      for(const u of [-1.35,1.35])for(const v of [-4.3,4.3]){
        const x=p.x+c*u+s*v,z=p.z-s*u+c*v,y=e.floor_height(x,z,.95,2);
        assert.equal(e.floor_material(x,z,.95,2),11,[x,z].join());
        assert.ok(Math.abs(y-.27)<(Math.abs(z+710)<23?.142:.01));
        for(const h of [.7,1.7,3.22])assert.equal(e.static_space_clear(x,y+h,z,.38),1);
        samples++;
      }
    }
    assert.ok(bends>50);
  }
  t.diagnostic(JSON.stringify({samples}));
});

test('the paper stand leaves a public through path and a return route for its reader',t=>{
  const w=new Life.World(),h=hooks(e),walk=pedestrian(e);
  const residents=w.people.filter(p=>p.path?.id==='financial-east-sidewalk');
  assert.equal(residents.length,15);
  const p=residents[1],z=S.SCORE_PRESS.z,seg=p.path._path.segments.find(s=>s.a[2]<=z&&s.b[2]>z);
  p.distance=seg.start+seg.length*(z-seg.a[2])/seg.delta[2]-3;
  p.pose=S.sample(p.path,p.distance,p.side);
  assert.equal(e.reset_player(p.pose.x,.41,p.pose.z,0,0),1);
  for(const x of [p.pose.x,-823,-835]){
    walk.walk(x,z);
    if(x===-835){walk.walk(x,z-2.21);walk.walk(x,z);}
  }
  walk.walk(p.pose.x,z);
  let spoken=false,folded=false,returned=false;
  w.people=[p];
  for(let tick=1;tick<620&&!returned;tick++){
    const clock={minutes:990};w.time=tick/10;
    w.walk(.1,h,null,null,{rain:0},clock);
    const trip=p.activityTrip;
    if(!trip){
      returned=folded&&p.pose.z>z+2;
      continue;
    }
    assert.equal(trip.anchor.id,S.SCORE_PRESS.id);
    assert.ok(!p.blocked);
    if(trip.phase!=='dwell'||trip.seconds<.7)continue;
    if(!spoken||!folded&&trip.seconds>3.8){
      const f=w.frame([p.pose.x+1,1.9,p.pose.z+2,0,0],h.ground,390/748,true,null,{clock});
      if(!spoken){
        assert.ok(f.events.some(v=>v.speaker===p.id&&v.id===trip.anchor.id&&v.label.includes('头版')));
        assert.ok(f.audio.some(v=>v.id===p.id&&v.kind==='voice'));
        spoken=true;
      }else{
        assert.ok(f.audio.some(v=>v.id===trip.anchor.id&&v.kind==='paper-rustle'));
        assert.ok(f.objects.some(o=>o.id==='living/score-press/folded-paper'));
        folded=true;
      }
    }
  }
  assert.ok(returned&&!w.activityAnchors.reserved.size);
  t.diagnostic(JSON.stringify({walk:walk.report(),reader:p.id,time:w.time}));
});
