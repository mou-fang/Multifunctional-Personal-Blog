'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),N=require('../js/city-shuttle-neighborhoods');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');

test('the station bakery keeps both serving windows clear of the original entrance',t=>{
  const b=new G.Builder('metro'),site=b.site;
  b.site=function(id,...args){return id==='block-fabric-north-station-shops'?site.call(this,id,...args):{};};
  N.author(b);
  const scene=b.finish(),e=loadPhysics(scene),p=pedestrian(e);
  for(const x of [-324.6,-321,-317.4]){
    assert.equal(e.reset_player(x,.36,-2101,0,0),1);
    p.walk(x,-2162);
    p.walk(x,-2101);
  }
  assert.equal(e.reset_player(-366,.36,-2109,0,0),1);
  p.walk(-276,-2109);
  p.walk(-366,-2109);
  assert.ok(p.report().distance>544);
  t.diagnostic(JSON.stringify({objects:scene.objects.length,...p.report()}));
});
