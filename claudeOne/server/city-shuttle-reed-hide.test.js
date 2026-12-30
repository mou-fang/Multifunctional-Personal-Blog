'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),N=require('../js/city-shuttle-neighborhoods');
const S=require('../js/city-shuttle-streets'),City=require('../js/city-shuttle-city');
const {WorldMetadataRegistry}=require('../js/city-shuttle-atlas');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');

test('both sides of the reed bay lead to the hide, only pedestrians take the gate',()=>{
  const registry=new WorldMetadataRegistry();
  const road=S.ROADS.find(r=>r.id==='wetland-road');
  registry.setRoads('city',[road,...City.MAP.reedWalks]);
  const graph=registry.graph('foot');
  for(const from of [{x:2185,z:2200},{x:2273,z:2545},{x:2259,z:2344}]){
    const t=graph.route(from,{x:2371,z:2504});
    assert.ok(t&&t.last<.01&&t.approach<.01&&t.lengthTotal>80);
  }
  assert.ok(!registry.graph('drive').edges.some(e=>e.road.id.startsWith('reed-')));
});

test('the reed bridge crest, the east opening and the original south door are continuous',t=>{
  const b=new G.Builder('metro'),site=b.site;
  b.site=function(id,...args){return id==='block-southeast-wetland'?site.call(this,id,...args):{};};
  N.author(b);
  const scene=b.finish(),e=loadPhysics(scene);
  const [east,south]=N.REED_WALKS;
  const points=east.points.slice(-5).concat(south.points.slice(1,4));
  const p=pedestrian(e,(x,y,z)=>y>.33&&y<2.91);
  for(const route of [east.points.slice(4,11),points]){
    const [x,y,z]=route[0];
    assert.equal(e.reset_player(x,y,z,0,0),1);
    for(const [u,,v] of route.slice(1).concat(route.slice(0,-1).reverse()))p.walk(u,v);
  }
  const result=p.report();
  assert.ok(result.worstStep<.024);
  assert.ok(scene.objects.length-120<=1650);
  t.diagnostic(JSON.stringify({objects:scene.objects.length,...result}));
});
