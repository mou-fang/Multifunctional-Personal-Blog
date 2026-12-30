"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const Geometry=require("../js/city-shuttle-geometry");
const Neighborhoods=require("../js/city-shuttle-neighborhoods");
const Streets=require("../js/city-shuttle-streets");
const City=require("../js/city-shuttle-city");
const Life=require("../js/city-shuttle-life");
const {WorldMetadataRegistry}=require("../js/city-shuttle-atlas");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");

test("the tidal works walk joins the waterfront graph without taking cars into the yard",()=>{
  const route=City.MAP.tidePath;
  const staff=Life.WALK_PATHS.find(w=>w.id===route.id);
  assert.equal(staff.people,8);
  assert.deepEqual(staff.points,route.points.slice(1));
  const registry=new WorldMetadataRegistry();
  registry.setRoads("city",[...Streets.ROADS.filter(r=>["port-gate","port-waterfront"].includes(r.id)),route]);
  const trip=registry.graph("foot").route({x:2341,z:254},{x:2594,z:33});
  assert.ok(trip.lengthTotal>470&&trip.lengthTotal<480);
  assert.equal(trip.last,0);
  assert.equal(trip.approach,0);
  assert.ok(!registry.graph("drive").edges.some(e=>e.road.id===route.id));
});

test("the staff path skirts the transformer and pedestrians pass under the utility header",()=>{
  const b=new Geometry.Builder(),site=b.site;
  b.site=function(id,...args){return id==="block-port-utilities"?site.call(this,id,...args):{};};
  Neighborhoods.author(b);
  const scene=b.finish();
  assert.ok(scene.objects.length<=740);
  const physics=loadPhysics(scene);
  for(const path of [[[2521,81],[2520,43],[2558,33]],[[2627,223],[2651,223]]]){
    const [x,z]=path[0];
    assert.equal(physics.reset_player(x,.36,z,0,0),1);
    const p=pedestrian(physics,(x,y,z)=>y>.34&&y<.38);
    for(const [u,v] of [...path.slice(1),...path.slice(0,-1).reverse()])p.walk(u,v);
  }
});
