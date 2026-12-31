'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),N=require('../js/city-shuttle-neighborhoods');
const Streets=require('../js/city-shuttle-streets'),City=require('../js/city-shuttle-city');
const {WorldMetadataRegistry}=require('../js/city-shuttle-atlas');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');

test('the canal bridge connects to both doors of the reading room on foot',()=>{
  const index=new WorldMetadataRegistry();
  const streets=Streets.ROADS.filter(r=>['civic-north','civic-north-bridge'].includes(r.id));
  index.setRoads('metro',[...streets,...City.MAP.quayWalks]);
  for(const [x,z] of [[514.5,-1825],[552,-1804],[637,-1771]]){
    const r=index.graph('foot').route({x:530,z:-2010},{x,z});
    assert.ok(r&&r.last<.01&&r.approach<.01&&r.lengthTotal<500);
  }
  assert.ok(!index.graph('drive').edges.some(e=>e.road.id.startsWith('quay-')));
});

test('the round opening and the inset south porch leave a level public route',t=>{
  const b=new G.Builder('metro'),site=b.site;
  b.site=function(id,...args){return id==='block-zun-canal-quay'?site.call(this,id,...args):{};};
  N.author(b);
  const scene=b.finish(),e=loadPhysics(scene);
  const route=N.QUAY_WALKS.find(r=>r.id==='quay-moon').points;
  assert.equal(e.reset_player(...route[0],0,0),1);
  const p=pedestrian(e,(x,y,z)=>y>=.35&&y<=.38);
  for(const [x,,z] of route.slice(1).concat(route.slice(0,-1).reverse()))p.walk(x,z);
  const result=p.report();
  assert.ok(result.distance>230&&result.worstStep<.01);
  assert.ok(scene.objects.length<1050);
  t.diagnostic(JSON.stringify({objects:scene.objects.length,...result}));
});
