'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../js/city-shuttle-streets'),Life=require('../js/city-shuttle-life');
const {measure}=require('../scripts/city-shuttle-road-budget.cjs');
const Scene=require('../js/city-shuttle-scene'),Flow=require('../scripts/city-shuttle-traffic-coverage.cjs');
const {driveBothWays,pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const road=S.ROADS.find(r=>r.id==='port-waterfront'),path=S.segments(road);
const scene=Scene.build(),e=loadPhysics(scene);
function asphalt(e,x,z){
  const y=e.floor_height(x,z,.92,1.6),m=e.floor_material(x,z,.92,1.6);
  assert.ok(m===11&&Math.abs(y-.27)<.001,'wrong road '+[x,z,m,y]);
  for(const h of [.86,2.0,3.7])assert.ok(e.static_space_clear(x,h,z,.29),'body contact '+[x,h,z]);
}
test('the quay bypass keeps both full freight turns and lets the player drive the two bends in both directions',t=>{
  assert.deepEqual([road.width,road.lanes],[22,2]);
  assert.deepEqual(road.points.slice(0,2),[[1740,.08,254],[1780,.08,254]]);
  assert.deepEqual(road.points.slice(-2),[[2340,.08,254],[2380,.08,254]]);
  const m=measure(road,'motor'),site=scene.sites.find(s=>s.roadId===road.id);
  assert.ok(site.count-31<=600&&scene.objects.length<=460000);
  assert.ok(m.majority&&m.off-.35*(m.meters-640)>475);
  let samples=0;
  for(let d=.01;d<path.length;d+=.75)for(const offset of [-9.8,-5.5,0,5.5,9.8]){
    const p=S.sample(road,d,offset);asphalt(e,p.x,p.z);samples++;
  }
  const drive=driveBothWays([road],7000,e);
  assert.ok(drive.distance>1300&&drive.worst<.5);
  t.diagnostic(JSON.stringify({m,samples,drive,netCompact:site.count-31,packet:scene.objects.length}));
});
test('the return and outbound shift fleet use both bows and have room for the bus body at both junctions',t=>{
  const trip=Life.CIRCUITS.find(c=>c.id==='port-shift');
  assert.ok(Flow.eligible(road)&&Flow.linked(road,trip));
  const w=new Life.World(),routes=w.routes.filter(r=>r.id.startsWith('port-shift-'));
  const vehicles=w.vehicles.filter(v=>routes.includes(v.route));
  assert.deepEqual([routes.length,vehicles.length,vehicles.filter(v=>v.spec.type==='bus').length],[2,26,10]);
  let samples=0;
  for(const r of routes){
    let west=0,east=0;
    for(const seg of r._path.segments){
      if(Math.max(seg.a[2],seg.b[2])<165)continue;
      const n=Math.ceil(seg.length/.75);
      for(let i=0;i<n;i++){
        const d=seg.start+seg.length*i/n,p=S.sample(r,d,r.lane),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
        if(Math.abs(p.x-1936)<8&&p.z<208)west++;
        if(Math.abs(p.x-2242)<8&&p.z<235)east++;
        for(const u of [-1.27,1.27])for(const v of [-5.4,0,5.4]){
          asphalt(e,p.x+c*u+s*v,p.z-s*u+c*v);samples++;
        }
      }
    }
    assert.ok(west>10&&east>10,r.id+' missed a bend');
  }
  t.diagnostic(JSON.stringify({samples}));
});
test('both pavements, the housing passage and the river path connect to the factory yard without a jump',t=>{
  const walker=pedestrian(e);
  function both(line){
    const p=line[0];
    assert.equal(e.reset_player(p.x,e.floor_height(p.x,p.z,.92,1.6),p.z,0,0),1);
    for(const p of line.slice(1).concat(line.slice().reverse().slice(1)))walker.walk(p.x,p.z);
  }
  for(const side of [-1,1]){
    both(path.segments.map(s=>s.start).concat(path.length-.01).map(d=>S.sample(road,d,side*13.5)));
  }
  both([{x:1936,z:80},{x:1936,z:395},{x:2032,z:395},{x:2032,z:341}]);
  const river=Life.WALK_PATHS.find(r=>r.id==='dock-river-walk');
  both([{x:2134,z:80},...river.points.map(([x,,z])=>({x,z}))]);
  for(const x of [1933.35,1936,1938.65])for(const z of [223,244,265]){
    assert.equal(e.static_space_clear(x,1.6,z,.43),1);
    assert.ok(e.static_camera_distance(x,2,z,x,26,z)<.985,'exposed passage '+[x,z]);
  }
  for(const z of [220,268])assert.ok(e.static_camera_distance(1936,2,z,1936,26,z)>=.985);
  t.diagnostic(JSON.stringify(walker.report()));
});
