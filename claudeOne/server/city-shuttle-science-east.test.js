"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),S=require("../js/city-shuttle-streets");
const N=require("../js/city-shuttle-neighborhoods"),F=require("../js/city-shuttle-fabric");
const I=require("../js/city-shuttle-icey-service-lanes"),Life=require("../js/city-shuttle-life");
const {driveBothWays,pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");
const {loadPhysics,axle}=require("../scripts/city-shuttle-civic-seams.cjs");
const {measure}=require("../scripts/city-shuttle-road-budget.cjs");
const {drive}=require("../scripts/city-shuttle-flower-inlets.cjs");

// Include both ends of the old courts, the repair lanes, and the adjacent
// avenue. Testing just the two new decks misses kerbs crossing their mouths.
const b=new G.Builder(),site=b.site,local=new Set(["block-fabric-science-north","block-fabric-science-south",
  "east-river-blocks","road-old-west-extension","road-west-connector",I.ID,I.ID+"-arcade"]);
b.paintRuns=[];
b.site("land","北岸",0,0,"",()=>b.part("north-west-land",-1180,-1.1,-950,2940,2,3250,"green",{material:7}));
b.site=function(id,...args){
  return local.has(id)||/^(road|junction)-science-/.test(id)?site.call(this,id,...args):{};
};
N.author(b);F.author(b);I.author(b);S.author(b);
const scene=b.finish(),e=loadPhysics(scene);
const roads=["science-east","science-south"].map(id=>S.ROADS.find(r=>r.id===id));

test("the two Science lines use the banked street, the shared approach and the reopened turn",t=>{
  const [east,south]=roads.map(r=>measure(r,"motor"));
  assert.ok(east.majority&&east.off>495&&east.slope>219&&south.majority&&south.off>310);
  const world=new Life.World(),routes=world.routes.filter(r=>r.id.startsWith("science-"));
  const fleet=world.vehicles.filter(v=>routes.includes(v.route));
  assert.deepEqual([routes.length,fleet.length,fleet.filter(v=>v.spec.type==="bus").length],[4,64,12]);
  let samples=0;
  for(const route of routes)for(let d=.005;d<route._path.length;d+=1.4){
    const p=S.sample(route,d,route.lane);
    if(p.x< -300&&p.z< -655)continue;
    for(const side of [-1.35,1.35])for(const end of [-5.48,5.48]){
      const [x,y,z]=axle(route,d,side,end),h=e.floor_height(x,z,y+.6,2);
      assert.ok(Math.abs(h-y)<.145,route.id+" off grade at "+[x,y,z]);
      assert.equal(e.floor_material(x,z,y+.6,2),11);
      for(const dy of [.8,2.1,3.38])assert.ok(e.static_space_clear(x,h+dy,z,.41));
      samples++;
    }
  }
  assert.ok(samples>13000);
  for(const side of [-1,1]){
    // The taper must meet the outer lane as well as the 9 m half-deck.
    for(let x=-719;x< -698;x+=.5){
      const z=-630+side*(9+4*(-698-x)/22-.35);
      assert.equal(e.floor_material(x,z,1,1.6),11);
    }
    const H=Math.PI/2;
    for(const [start,end] of [[0,H],[H,Math.PI]]){
      const r=drive(e,[-810,-630,start,end,14,19,19],side,4.5);
      assert.ok(r.reboard&&!r.blocked&&!r.nonRoad.length);
    }
  }
  const trip=driveBothWays(roads,8000,e);
  assert.ok(trip.distance>2760&&trip.worst<.33);
  t.diagnostic(JSON.stringify({east,south,trip,samples}));
});

test("four continuous walks return over the hill and the three wider alley mouths",t=>{
  const player=pedestrian(e,(x,y,z)=>{
    const floor=e.floor_height(x,z,y+.55,1);
    // Plain 14 cm kerbs remain on the older adjoining streets. At the
    // science ramps require continuous contact, including the corners.
    const terminal=x< -787||x> -235;
    return y>.24&&y<2.4&&floor>.24&&Math.abs(y-floor)<(terminal?.141:.015);
  });
  function thereAndBack([a,...rest]){
    assert.ok(e.reset_player(a.x,e.floor_height(a.x,a.z,1,1.6),a.z,0,0));
    for(const p of rest)player.walk(p.x,p.z);
    for(const p of rest.reverse().slice(1))player.walk(p.x,p.z);
    player.walk(a.x,a.z);
  }
  for(const r of roads)for(const sign of [-1,1]){
    const path=S.segments(r),line=path.segments.map(s=>s.start).concat(path.length-.1)
      .map(d=>S.sample(r,d,sign>0?12:-11.3));
    if(r===roads[1])line.splice(0,1,{x:-810,z:-630-sign*15.7},{x:-720,z:-630-sign*15.7});
    thereAndBack(line);
  }
  for(const x of [-820.7,-769,-724.1])thereAndBack([{x,z:-614.3},{x,z:-602}]);
  const trip=player.report();
  assert.ok(trip.distance>5635&&trip.worstStep<.141);
  t.diagnostic(JSON.stringify(trip));
});
