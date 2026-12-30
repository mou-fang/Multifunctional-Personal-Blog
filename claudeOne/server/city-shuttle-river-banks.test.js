"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-neighborhoods");
const S=require("../js/city-shuttle-streets"),Shore=require("../js/city-shuttle-south-shore");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");
const Foot=require("../scripts/city-shuttle-footprints.cjs"),Audit=require("../js/city-shuttle-city-audit");
function riverside(bank,coves,neighbors=[]){
  const b=new G.Builder(),site=b.site;
  const sites=new Set(["block-fabric-river-"+bank,"road-oldtown-riverlane","road-oldtown-bridge",
    "road-oldtown-north","south-shore",...neighbors,...coves.map(cove=>"river-cove-"+cove)]);
  b.site=function(id,...args){return sites.has(id)?site.call(this,id,...args):{};};
  Shore.author(b);S.author(b);N.author(b);
  return b.finish();
}
function checkHouses(scene,site,houses,floorY=.36){
  const plans=houses.map(name=>({id:"metro/"+site+"/"+name,floorY,kind:"prism"}));
  const groups=Foot.collect(scene,new Map(plans.map(p=>[p.id,p])));
  const records=plans.map(plan=>Foot.verify(plan,groups.get(plan.id)));
  for(const record of records)assert.ok(Audit.outline(record.firstFloor).nonRectangular,record.id);
  assert.deepEqual(Foot.conflicts(records),[]);
}
const west=riverside("west",["buns","ticket","fish"]);

test("the five west bank houses have recessed ground floors beneath the old roofs",()=>{
  checkHouses(west,"block-fabric-river-west",["west-pitched-home","west-courtyard-home","centre-home","east-courtyard-home","east-step-home"]);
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
  checkHouses(east,"block-fabric-river-east",["west-guesthouse","middle-home","east-home","east-hotel"]);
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

test("the bridge foot, four west lanes and three old shop addresses meet North Street",t=>{
  const e=loadPhysics(west),p=pedestrian(e,(_x,y)=>y>.345&&y<.445);
  function walkBoth(x,z,tx,tz){
    assert.equal(e.reset_player(x,e.floor_height(x,z,.8,1),z,0,0),1);
    p.walk(tx,tz);
    p.walk(x,z);
  }
  // Cross the whole block from the existing pavement, including the old
  // low strip between z=1171.5 and 1185. Shop axes are fixed world positions.
  for(const x of [-1240,-1127,-1003,-881])walkBoth(x,1187,x,1100);
  for(const x of [-1295,-1065,-822])walkBoth(x,1187,x,1166.8);
  for(const x of [-1355,-1352.5,-760])walkBoth(x,1187,x,1166.8);
  walkBoth(-1361.25,1172.6,-1342.6,1186.8);
  walkBoth(-1369.9,1181.52,-1352.5,1186.8);
  t.diagnostic(JSON.stringify(p.report()));
  assert.ok(p.report().worstStep<.075);
});

test("the bridge returns and the kerb cuts beside the grocer have no exposed soil",()=>{
  const e=loadPhysics(west);
  for(const [x,z] of [[-1387.5,1165.01],[-1387.3,1168.98],[-1387.5,1184],[-1387.2,1185.04]])
    assert.ok(e.floor_height(x,z,1,2)>.26);
  for(const x of [-1387.98,-1382.03,-1070.99,-1065,-1060,-1049.01])
    for(const z of [1188.956,1188.991,1189])assert.ok(e.floor_height(x,z,1,2)>.26);
});

test("a climber can back away from the heron, lantern frame and vertical tail",()=>{
  const e=loadPhysics(west),s=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  for(const [x,z] of [[-1187.64,1174.3],[-938.68,1173.4],[-936,1173.6],[-934.4,1173.6]]){
    assert.equal(e.reset_player(x,e.floor_height(x,z,1.28,1.5),z,Math.PI,0),1);
    for(let i=0;i<200;i++)e.player_tick(1/60,i===0?2048|1:1,0,0);
    assert.ok(s[1]>.79&&s[1]<1.05&&s[2]<1179,x+" support");
    for(let i=0;i<240;i++)e.player_tick(1/60,2,0,0);
    assert.ok(s[2]<z&&s[1]>.34&&s[1]<.42,x+" return");
  }
});

test("six recessed dye houses leave the hill, both cross alleys and the lamp cabin accessible",t=>{
  const L=require("../js/city-shuttle-lightning-sites");
  const b=new G.Builder(),site=b.site;
  const sites=new Set(["block-dye-wharf","block-fabric-river-west","road-oldtown-riverlane",
    "road-oldtown-north","road-oldtown-spine","river-cove-fish","south-shore"]);
  b.site=function(id,...args){return sites.has(id)||id.startsWith("lightning-")?site.call(this,id,...args):{};};
  Shore.author(b);S.author(b);N.author(b);L.author(b);
  const scene=b.finish();
  checkHouses(scene,"block-dye-wharf",["wash-house","loom","drying-house","printer","cloth-hall","thread-shed"],.356);
  const e=loadPhysics(scene),p=pedestrian(e,(_x,y)=>y>.345&&y<1.2);
  const both=points=>{
    const [x,z]=points[0];
    assert.equal(e.reset_player(x,e.floor_height(x,z,1.3,2),z,0,0),1);
    for(const [u,v] of [...points.slice(1),...points.slice(0,-1).reverse()])p.walk(u,v);
  };
  both([[-763,1143],[-738,1142],[-697,1144.4],[-654,1143.2],[-609,1141],[-567,1144],[-542,1144]]);
  both([[-690,1100],[-692,1131],[-693,1151],[-691,1187]]);
  both([[-625,1100],[-622,1134],[-621,1162],[-620,1187]]);
  both(L.PASSAGES[0].points.map(([x,y,z])=>[x,z]));
  assert.ok(e.floor_height(-697,1144.4,1.5,2)>1.15);
  t.diagnostic(JSON.stringify(p.report()));
  assert.ok(p.report().worstStep<.08);
});

test("the tea roofs span four recessed rooms and leave the old market crossing in service",()=>{
  const scene=riverside("east",["chess","crossing"],["block-rain-tower","road-oldtown-spine"]);
  checkHouses(scene,"block-rain-tower",["cup-room","kettle-room","chestnut","rain-room"],.356);
  const e=loadPhysics(scene);
  // Only the crossing has a lower asphalt surface than the raised arcade.
  const p=pedestrian(e,(x,y,z)=>(Math.abs(x+530)<10.1&&z<1101?y>.26:y>.345)&&y<.5);
  function both(points){
    const [x,z]=points[0];
    assert.equal(e.reset_player(x,e.floor_height(x,z,1,2),z,0,0),1);
    for(const [u,v] of [...points.slice(1),...points.slice(0,-1).reverse()])p.walk(u,v);
  }
  both([[-542,1100],[-407,1100]]);
  both([[-462,1100],[-463,1137],[-469,1150],[-470,1187]]);
  assert.ok(p.report().worstStep<.145);
  const foam=scene.objects.filter(o=>o.id.startsWith("metro/block-rain-tower/milk-cloud-"));
  assert.equal(foam.length,6);
  assert.ok(foam.every(o=>!o.values[17]&&o.values[10]!==17));
});
