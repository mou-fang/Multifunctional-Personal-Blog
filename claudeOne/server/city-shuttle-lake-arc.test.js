"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-neighborhoods");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");
const b=new G.Builder(),site=b.site;
b.site=function(id,...args){return id==="block-west-lake-park"?site.call(this,id,...args):{};};
N.author(b);
const park=b.finish();

test("the curved lake bridge returns to the old boardwalk without dropping to the water",t=>{
  const e=loadPhysics(park),p=pedestrian(e,(_x,y)=>y>.32&&y<7.31);
  const path=[[-134,96],[-144,90],[-143,77],[-139,63],[-132,49],[-124,35],[-117,20],[-113,4],
    [-112,-10],[-115,-24],[-121,-39],[-130,-53],[-140,-67],[-148,-81],[-151,-92],[-143,-99]];
  const [x,z]=path[0];
  assert.equal(e.reset_player(x-2298,.37,z-849,0,0),1);
  for(const [u,v] of [...path.slice(1),...path.slice(0,-1).reverse()])p.walk(u-2298,v-849);
  assert.ok(e.floor_height(-2410,-859,7.6,1)>7.24);
  assert.ok(p.report().worstStep<.03);
  t.diagnostic(JSON.stringify(p.report()));
});

test("the lily pads sit inside the water line",()=>{
  const lake=park.objects.find(o=>o.id.endsWith("/lake")).values;
  const pads=park.objects.filter(o=>o.id.includes("/lily-")&&o.id.endsWith("-pad"));
  assert.ok(pads.length>0);
  for(const {id,values:v} of pads){
    const r=Math.max(v[3],v[5]);
    assert.ok(Math.hypot((v[0]-lake[0])/lake[3],(v[2]-lake[2])/lake[5])+r/Math.min(lake[3],lake[5])<1,id);
    assert.ok(Math.abs(v[1]-lake[1]-lake[4])<v[4],id);
  }
});
