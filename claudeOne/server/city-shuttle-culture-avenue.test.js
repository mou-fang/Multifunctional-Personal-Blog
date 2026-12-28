'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const G=require('../js/city-shuttle-geometry'),S=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life'),N=require('../js/city-shuttle-neighborhoods');
const F=require('../js/city-shuttle-fabric'),Atlas=require('../js/city-shuttle-atlas');
const {driveBothWays,pedestrian,hooks}=require('../scripts/city-shuttle-corridor-probes.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {measure}=require('../scripts/city-shuttle-road-budget.cjs');
const roads=['cultural-east','cultural-cross','civic-south'];
const avenue=S.ROADS.find(r=>r.id===roads[0]),path=S.segments(avenue);
const edited=new Set([...roads.map(id=>'road-'+id),'junction-cultural-east-cross','block-culture-east-living']);
const neighbours=new Set(['block-culture-east-business','block-civic-school','block-culture-south-business',
  'block-culture-library-museum','block-port-construction','road-north-riverwalk-east','dock-village']);
function district(compact,includeNeighbours){
  const b=new G.Builder('metro'),site=b.site;
  if(compact)b.paintRuns=[];
  b.site=function(id,...rest){
    return edited.has(id)||includeNeighbours&&neighbours.has(id)?site.call(this,id,...rest):{};
  };
  S.author(b);N.author(b);
  if(includeNeighbours)F.author(b);
  return {...b.finish(),paintRuns:b.paintRuns};
}
const scene=district(true,true),e=loadPhysics(scene);

test('the street packet keeps both signal approaches, the market landing and physical slopes',t=>{
  const compact=district(true,false),draw=district(false,false),m=measure(avenue,'motor');
  assert.deepEqual(compact.paintRuns.map(r=>r.road).sort(),roads.slice().sort());
  assert.deepEqual(S.expandPaint(compact.packed,compact.paintRuns),draw.packed);
  const delta=compact.objects.length-(92+66+65+50+184);
  assert.ok(delta<=1130);
  assert.ok(m.majority&&m.off>1500&&m.slope>440);
  assert.deepEqual([avenue.width,avenue.lanes],[28,4]);
  const registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads('city',S.ROADS.filter(r=>roads.includes(r.id)));
  const graph=registry.graph('drive');
  for(const dir of [-1,1]){
    const a={x:1410,y:.08,z:-1390},b={x:1470,y:.08,z:-410};
    const trip=dir>0?graph.route(a,b):graph.route(b,a);
    assert.ok(trip&&trip.lengthTotal>1055&&trip.lengthTotal<1100);
  }
  for(const z of [-760,-749,-740])for(const x of [1427,1440,1453]){
    assert.ok(Math.abs(e.floor_height(x,z,1,1.5)-.27)<.001);
  }
  for(const x of [1471,1511,1583,1662])for(const z of [-423,-410,-397]){
    assert.equal(e.floor_material(x,z,1,1.5),11);
  }
  t.diagnostic(JSON.stringify({m,delta,expanded:draw.objects.length}));
});

test('two hill crests support both bus directions and a driveable car',t=>{
  const w=new Life.World(),routes=w.routes.filter(r=>r.id.startsWith('cultural-'));
  const cars=w.vehicles.filter(v=>routes.includes(v.route));
  assert.deepEqual([routes.length,cars.length,cars.filter(v=>v.spec.type==='bus').length],[2,36,10]);
  let samples=0,worst=0;
  for(const r of routes){
    let high=0,low=0;
    for(let d=.01;d<r._path.length;d+=.65){
      const p=S.sample(r,d,r.lane),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
      if(p.x<1374)continue;
      if(p.y>2.35&&p.z< -765)high++;
      if(p.y>1.1&&p.z> -733)low++;
      for(const u of [-1.35,1.35])for(const v of [-5.48,0,5.48]){
        const x=p.x+c*u+s*v*Math.cos(p.pitch),z=p.z-s*u+c*v*Math.cos(p.pitch);
        const expected=p.y+.19-v*Math.sin(p.pitch);
        const y=e.floor_height(x,z,expected+.6,2),error=Math.abs(y-expected);
        assert.equal(e.floor_material(x,z,expected+.6,2),11,r.id+' '+[x,z]);
        assert.ok(error<(Math.abs(z+410)<23?.142:.08),'wheel at '+[x,z,y,expected]);
        for(const h of [.72,1.65,3.38])assert.equal(e.static_space_clear(x,y+h,z,.41),1);
        samples++;worst=Math.max(worst,error);
      }
    }
    assert.ok(high>10&&low>10,r.id);
  }
  const drive=driveBothWays([avenue],17000,e);
  assert.ok(drive.distance>4250&&drive.worst<.45);
  t.diagnostic(JSON.stringify({samples,worst,drive}));
});

test('both hills connect on foot to the campus, repair market and covered shop turns',t=>{
  const player=pedestrian(e,(x,y,z)=>y>.24&&y<2.8&&Math.abs(y-e.floor_height(x,z,y+.6,1.6))<.04);
  function both(points){
    const a=points[0];
    assert.equal(e.reset_player(a.x,e.floor_height(a.x,a.z,.95,1.6),a.z,0,0),1);
    for(const p of [...points.slice(1),...points.slice(0,-1).reverse()])player.walk(p.x,p.z);
  }
  for(const side of [-1,1]){
    const points=path.segments.filter(s=>s.a[2]>=-1101&&s.a[2]<=-370).map(s=>S.sample(avenue,s.start,side*17.1));
    both(points);
  }
  both([{x:1457,z:-749},{x:1485,z:-749}]);
  for(const {id,x,z,front} of S.CULTURE_STOPS){
    const start=id==='work-cafe'?1376:1406;
    both([{x:start,z},{x,z},{x,z:front+1.79}]);
    for(const dz of [-1.74,0,1.74])for(const px of [1471,x-10,x]){
      assert.equal(e.static_space_clear(px,1.35,z+dz,.46),1);
      assert.ok(e.static_camera_distance(px,2,z+dz,px,25,z+dz)<.985);
    }
  }
  const report=player.report();
  assert.ok(report.distance>3370&&report.worstStep<.15);
  t.diagnostic(JSON.stringify(report));
});

test('the original east-side walkers take turns, speak at the correct counter and rejoin their own route',t=>{
  const w=new Life.World(),h=hooks(e);
  const residents=w.people.filter(p=>p.path?.id==='cultural-east-sidewalk');
  assert.equal(residents.length,16);
  assert.deepEqual(residents[0].path.stops.map(s=>s.junction.id),['cultural-east-cross']);
  const stops=w.activityAnchors.index.gateByRoute.get('cultural-east-sidewalk');
  assert.equal(stops.length,2);
  w.people=stops.map(({anchor},i)=>{
    assert.ok(scene.objects.some(o=>o.id===anchor.facilityId&&o.values[17]===1));
    const p=residents[i?5:1],z=anchor.gate.pose[2];
    const seg=p.path._path.segments.find(s=>s.a[2]<=z&&s.b[2]>z);
    p.distance=seg.start+seg.length*(z-seg.a[2])/seg.delta[2]-4;
    p.pose=S.sample(p.path,p.distance,p.side);
    return p;
  });
  const spoken=new Set(),sounds=new Set(),back=new Set(),clock={minutes:720};
  for(let tick=1;tick<1400&&back.size<2;tick++){
    w.time=tick/10;
    w.walk(.1,h,null,null,{rain:0},clock);
    for(const [i,p] of w.people.entries()){
      const {anchor,slot}=stops[i],trip=p.activityTrip;
      if(!trip){
        if(spoken.has(p.id)&&p.pose.z>anchor.gate.pose[2]+2)back.add(p.id);
        continue;
      }
      assert.equal(trip.anchor,anchor);
      assert.ok(!p.blocked,'blocked at '+[p.id,p.pose.x,p.pose.z]);
      if(trip.phase!=='dwell'||trip.seconds<.6)continue;
      assert.ok(Math.hypot(p.pose.x-slot.pose[0],p.pose.z-slot.pose[2])<.02);
      const frame=()=>w.frame([p.pose.x+1,1.9,p.pose.z+2,0,0],h.ground,390/748,true,null,{clock});
      if(!spoken.has(p.id)){
        const f=frame();
        assert.ok(f.events.some(v=>v.speaker===p.id&&v.id===anchor.id&&v.phase==='shop-chat'));
        assert.ok(f.audio.some(v=>v.id===p.id&&v.kind==='voice'));
        spoken.add(p.id);
      }
      if(trip.seconds>3.8&&!sounds.has(p.id)){
        const f=frame();
        assert.ok(f.audio.some(v=>v.id===anchor.id&&v.kind===(i?'paper-rustle':'browse-bell')&&v.oneShot));
        if(!i)assert.equal(f.objects.filter(o=>o.id.startsWith('living/work-cafe/cup-')).length,2);
        sounds.add(p.id);
      }
    }
  }
  assert.deepEqual([spoken.size,sounds.size,back.size,w.activityAnchors.reserved.size],[2,2,2,0]);
  t.diagnostic(JSON.stringify({returned:[...back],seconds:w.time}));
});
