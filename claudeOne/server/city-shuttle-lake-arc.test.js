"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-neighborhoods");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");
const b=new G.Builder(),site=b.site;
b.site("city-ground","都市地形",0,0,"",b=>{
  b.part("west-park-earth",-2250,.02,-1000,720,.14,2210,"green",{material:7});
});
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

test("the skiff can be boarded from the pavilion and left over the same gangway",t=>{
  const e=loadPhysics(park),p=pedestrian(e,(_x,y)=>y>.4&&y<.82);
  const path=[[69,130],[65.3,118],[64,114],[62,105],[54,101],[46,99],[42,92],[41,83],[41,78.29],[54.7,78.29]];
  const [x,z]=path[0];
  assert.equal(e.reset_player(x-2298,.52,z-849,0,0),1);
  for(const [u,v] of [...path.slice(1),...path.slice(0,-1).reverse()])p.walk(u-2298,v-849);
  assert.ok(p.report().worstStep<.34);
  t.diagnostic(JSON.stringify(p.report()));
});

test("the east greenhouse threshold and the outside of the quay fork stay on the boardwalk",()=>{
  const b=new G.Builder(),site=b.site;
  b.site=function(id,...args){return id==="block-west-river-garden"?site.call(this,id,...args):{};};
  N.author(b);
  const e=loadPhysics(b.finish());
  const along=(a,c,d,k)=>{
    const dx=c[0]-a[0],dz=c[2]-a[2],len=Math.hypot(dx,dz);
    return [a[0]+(dx*k-dz*d)/len,a[2]+(dz*k+dx*d)/len];
  };
  const fork=N.MARSH_WALKS.find(r=>r.id==="west-marsh-rim").points;
  const wing=N.MARSH_WALKS.find(r=>r.id==="west-marsh-wing").points;
  for(const [a,c,offset] of [[fork[5],fork[4],1.82],[wing[5],wing[6],-.85]]){
    const [x,z]=along(a,c,offset,0),p=pedestrian(e,(_x,y)=>y>.34&&y<.39);
    assert.equal(e.reset_player(x,.37,z,0,0),1);
    p.walk(...along(a,c,offset,10));
    p.walk(x,z);
  }
});

test("the hill between the cafe and marsh uses the route heights and ties into both paths",()=>{
  const b=new G.Builder(),site=b.site;
  b.site=function(id,...a){
    if(id==="block-west-playground"||id==="block-west-river-garden")return site.call(this,id,...a);
    return {};
  };
  N.author(b);
  const e=loadPhysics(b.finish()),hill=N.MARSH_WALKS.find(r=>r.id==="west-marsh-snail").points;
  const rim=N.MARSH_WALKS.find(r=>r.id==="west-marsh-rim").points;
  assert.deepEqual(hill.at(-1),rim[0]);
  assert.ok(Math.max(...hill.map(p=>p[1]))>8);
  for(const [x,y,z] of hill)assert.ok(Math.abs(e.floor_height(x,z,y+.21,.65)-y)<.012,[x,y,z].join());
  for(const pair of [[[-2396,.37,-178],...hill.slice(0,2)],[...hill.slice(-2),[-2439,.37,150.65]]]){
    const [[x,y,z],...rest]=pair,p=pedestrian(e,(_x,h)=>h>.34&&h<.44);
    assert.equal(e.reset_player(x,y,z,0,0),1);
    for(const [u,,v] of rest)p.walk(u,v);
  }
});
