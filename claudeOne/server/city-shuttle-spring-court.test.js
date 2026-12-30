'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),N=require('../js/city-shuttle-neighborhoods');
const S=require('../js/city-shuttle-streets'),W=require('../js/city-shuttle-life');
const {MAP}=require('../js/city-shuttle-city'),{WorldMetadataRegistry}=require('../js/city-shuttle-atlas');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {hooks}=require('../scripts/city-shuttle-corridor-probes.cjs');

test('Spring Court keeps its four entrances on the avenue and all residents on the pavement',()=>{
  const registry=new WorldMetadataRegistry();
  registry.setRoads('metro',[S.ROADS.find(r=>r.id==='civic-north'),...MAP.springWalks]);
  const foot=registry.graph('foot'),car=registry.graph('drive');
  assert.equal(N.SPRING_WALKS.length,5);
  for(const path of N.SPRING_WALKS){
    const map=MAP.springWalks.find(r=>r.id===path.id);
    assert.deepEqual(map.points.slice(path.id==='spring-east'?0:1),path.points);
    assert.ok(!car.edges.some(e=>e.road.id===path.id));
    const [x,,z]=path.points.at(-1);
    const r=foot.route({x:914,z:-2010},{x,z});
    assert.ok(r&&r.approach<.01&&r.last<.01&&r.lengthTotal>=100,path.id);
  }
});

test('kite pattern, parcel window and pond visits finish away from the through paths',t=>{
  const b=new G.Builder('metro'),site=b.site;
  b.site=function(id,...args){return id==='block-civic-north-housing'?site.call(this,id,...args):{};};
  N.author(b);
  const scene=b.finish(),h=hooks(loadPhysics(scene)),world=new W.World();
  const active=new Map(),away=new Set();
  world.people=world.people.filter(p=>p.path?.id.startsWith('spring-')&&p.path.visit);
  assert.equal(world.people.length,3);
  for(let tick=1;tick<=640;tick++){
    world.time=tick*.1;
    world.walk(.1,h,null,null,{rain:0},{minutes:881});
    for(const p of world.people){
      assert.ok(!p.blocked,p.id);
      if(p.activity)active.set(p.path.id,p.activity);
      else if(active.has(p.path.id)&&p.direction<0&&p.distance<p.path._path.length-2)away.add(p.path.id);
    }
  }
  assert.deepEqual(Object.fromEntries(active),{'spring-patterns':'browse','spring-parcel':'browse','spring-water':'photograph'});
  assert.equal(away.size,3);
  t.diagnostic(JSON.stringify({objects:scene.objects.length,departed:[...away]}));
});
