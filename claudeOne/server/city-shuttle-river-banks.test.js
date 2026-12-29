"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-neighborhoods");
const S=require("../js/city-shuttle-streets"),Shore=require("../js/city-shuttle-south-shore");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");
const Foot=require("../scripts/city-shuttle-footprints.cjs"),Audit=require("../js/city-shuttle-city-audit");
function riverside(bank,coves){
  const b=new G.Builder(),site=b.site;
  const sites=new Set(["block-fabric-river-"+bank,"road-oldtown-riverlane","road-oldtown-bridge",
    "road-oldtown-north","south-shore",...coves.map(cove=>"river-cove-"+cove)]);
  b.site=function(id,...args){return sites.has(id)?site.call(this,id,...args):{};};
  Shore.author(b);S.author(b);N.author(b);
  return b.finish();
}
function checkHouses(scene,bank,houses){
  const plans=houses.map(name=>({id:"metro/block-fabric-river-"+bank+"/"+name,floorY:.36,kind:"prism"}));
  const groups=Foot.collect(scene,new Map(plans.map(p=>[p.id,p])));
  const records=plans.map(plan=>Foot.verify(plan,groups.get(plan.id)));
  for(const record of records)assert.ok(Audit.outline(record.firstFloor).nonRectangular,record.id);
  assert.deepEqual(Foot.conflicts(records),[]);
}
const west=riverside("west",["buns","ticket","fish"]);

test("the five west bank houses have recessed ground floors beneath the old roofs",()=>{
  checkHouses(west,"west",["west-pitched-home","west-courtyard-home","centre-home","east-courtyard-home","east-step-home"]);
});

test("the quay joins the brick arcade in both directions and both sides of the rain chains stay open",t=>{
  const e=loadPhysics(west),p=pedestrian(e,(x,y,z)=>y>.34&&y<.44);
  function outAndBack(x,z,tx,tz){
    const y=e.floor_height(x,z,.8,1);
    assert.equal(e.reset_player(x,y,z,0,0),1);
    p.walk(tx,tz);
    p.walk(x,z);
  }
  // The diagonal seam used to block z=1100 while a parallel path two
  // metres inland worked. Include the two heels beside the old route.
  for(const z of [1099.1,1100,1100.9,1102])outAndBack(-1359.1,z,-1320,z);
  for(const x of [-1359.6,-1351.25])outAndBack(x,1104,x,1164);

  for(const [x,z] of [[-1352.54,1171.46],[-1352.64,1171.475]])
    assert.ok(e.floor_height(x,z,1,2)>.35);
  t.diagnostic(JSON.stringify(p.report()));
  assert.ok(p.report().worstStep<.02);
});

test("east quay lanes and all four shop doors join North Street above the low ground",t=>{
  const east=riverside("east",["chess","coffee","fruit"]);
  checkHouses(east,"east",["west-guesthouse","middle-home","east-home","east-hotel"]);
  const e=loadPhysics(east),p=pedestrian(e,(_x,y)=>y>.345&&y<.445);
  function fromNorth(x,z){
    assert.equal(e.reset_player(x,e.floor_height(x,1187,.8,1),1187,0,0),1);
    p.walk(x,z);
    p.walk(x,1187);
  }
  for(const x of [-273,-106,98,259])fromNorth(x,1100);
  for(const x of [-344,-191,-8,185])fromNorth(x,1166.8);
  t.diagnostic(JSON.stringify(p.report()));
  assert.ok(p.report().worstStep<.075);
});
