'use strict';
const test=require("node:test");
const fs=require("node:fs"),path=require('node:path'),assert=require("node:assert/strict"),G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-neighborhoods"),S=require("../js/city-shuttle-streets"),F=require("../js/city-shuttle-fabric");
const {upload}=require("../scripts/city-shuttle-audit-physics.cjs"),A=require("../js/city-shuttle-city-audit");
const b=new G.Builder("metro"),site=b.site,id='old-west-extension',r=S.ROADS.find(r=>r.id===id);
const roads=new Set([id,'science-east','civic-south-west','canal-city-cross','science-north','science-cross','science-south','civic-north-west','north-link']);
// Only this street and its neighbours. Include the foot of the
// original west lane and the west edge of the landmark plaza.
b.site('land','北岸',0,0,'',()=>{
 b.part('north-west-land',-1180,-1.1,-950,2940,2,3250,'green',{material:7});
 b.part('west-lane-north',-215,.04,-367.75,18,.38,455.5,[.11,.14,.16],{material:11});
 b.part('media-plaza',0,.18,-1540,267,.36,220,'stone',{material:2});
 b.part('west-lawn',-106.8,.3,-1540,26.7,.3,154,'green',{material:7});
 b.part('broadcast-block',-74,11,-1626,95,22,53,'stone');
});
b.site=function(id,n,x,z,...args){
 if(roads.has(id.slice(5))||id==="media-editing-lane"||id.startsWith("block-")&&x<=230&&x>-572&&z> -2300&&z< -414)return site.call(this,id,n,x,z,...args);
 return {};
};
b.paintRuns=[];N.author(b);S.author(b);F.author(b);
const url=fs.readFileSync(require.resolve('../js/city-shuttle-engine-url'),'utf8').match(/"([^"]+\.wasm)"/)[1];
const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(__dirname,'../',url)))).exports;
const scene=b.finish(); upload(e,scene);
const Life=require("../js/city-shuttle-life");
const {driveBothWays,pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");

test("old west extension climbs the south bank and carries the civic buses past the studio",t=>{
  const summary=A.roadAudit([r],[]).motor;
  assert.ok(summary.meters>1600&&summary.meters<1660&&summary.lengthShare>.58&&summary.knownSlopeMeters>345);
  const w=new Life.World(),routes=w.routes.filter(o=>/^civic--?1$/.test(o.id));
  const cars=w.vehicles.filter(v=>routes.includes(v.route));
  assert.deepEqual([routes.length,cars.length,cars.filter(v=>v.spec.type==="bus").length],[2,36,6]);
  let samples=0;
  for(const route of routes)for(let d=.05;d<route._path.length;d+=.51){
    const p=S.sample(route,d,route.lane);
    if(p.x>-132)continue;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    for(const u of [-1.27,1.27])for(const v of [-3.38,3.32]){
      const x=p.x+c*u+s*v,z=p.z-s*u+c*v;
      assert.equal(e.floor_material(x,z,1,1.6),11);
      assert.ok(e.static_space_clear(x,2.62,z,.45));
      samples++;
    }
  }
  assert.ok(samples>=12000);
  const drive=driveBothWays([r],15000,e);
  assert.ok(drive.distance>2*summary.meters-17&&drive.worst<.5);
  t.diagnostic(JSON.stringify({summary,drive,samples}));
});

test("graded walks follow their own surface including both returns to the station",t=>{
  const sm=S.segments(r),results=[];
  for(const side of [-12.22,12.22]){
    const line=sm.segments.map(s=>s.start).concat(sm.length-.05).map(d=>S.sample(r,d,side));
    const player=pedestrian(e,(x,y,z)=>{
      if(z<=-1016||z>=-669)return y>.24&&y<.46;
      // The hillside is curved. Interpolate along the actual offset,
      // since the same z on the carriageway can be several metres away.
      const i=line.findIndex(p=>p.z>=z),p=line[i-1],q=line[i];
      return Math.abs(y-(p.y+(q.y-p.y)*(z-p.z)/(q.z-p.z)+S.PRESS_WALK.rise))<.036;
    });
    for(const points of [line,line.slice().reverse()]){
      const a=points[0];
      assert.equal(e.reset_player(a.x,e.floor_height(a.x,a.z,1,2),a.z,0,0),1);
      for(const p of points.slice(1))player.walk(p.x,p.z);
    }
    const trip=player.report();
    assert.ok(trip.distance>3280&&trip.worstStep<.15);
    results.push(trip);
  }
  t.diagnostic(JSON.stringify(results));
});

test("the sidewalk and the media plaza connect to five distinct sights at street level",t=>{
  const player=pedestrian(e),{x,z,places}=N.WEATHER_STUDIO;
  const start=x-12.28;
  assert.equal(e.reset_player(start,.41,z,Math.PI/2,0),1);
  player.walk(-129,z);
  for(const {stand:p,reach:q} of places){
    player.walk(p.x,z);
    player.walk(p.x,p.z);
    assert.ok(e.static_camera_distance(p.x,p.y+1.64,p.z,q.x,q.y,q.z)>.98);
    player.walk(p.x,z);
  }
  player.walk(start,z);
  const trip=player.report();
  assert.ok(trip.distance>113&&trip.worstStep<.09);
  t.diagnostic(JSON.stringify(trip));
});
