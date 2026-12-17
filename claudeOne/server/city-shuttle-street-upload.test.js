'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),U=require('../scripts/city-shuttle-street-upload.cjs');

function fixtures(){
  const b=new G.Builder('sample');
  b.site('awning','',315,-422,'',()=>{
    for(const id of ['post','second-copy'])b.cylinder(id,3,1,4,.1,2,.1,'silver',{material:21,parameter:.7});
    b.triangle('skin',[[0,3,0],[0,2,2],[2,2,2]],'brick',{solid:false,material:22});
    b.beam('brace',[0,3,0],[1,2,2],.1,'silver');
    b.ball('lamp',5,4,1,.25,.2,.26,'gold',{material:6,emission:2});
  });
  return b.finish();
}
test('native batching preserves solid, thin triangular, illuminated and repeated components, one slot each',()=>{
  const scene=fixtures(),packet={packed:scene.packed,paintRuns:[]};
  const ids=scene.objects.map((o,i)=>i);
  const result=U.verify(scene,packet,ids);
  assert.equal(result.renderer.preCullInstances,ids.length);
  assert.equal(new Set(result.slots.values()).size,ids.length);
  const upload=U.compile(packet);
  for(const [i,slot] of result.slots){
    const shape=scene.packed[i*26+16];
    const batch=upload.batches.find(b=>b.offset<=slot*96&&b.offset+b.count*96>slot*96);
    assert.equal(batch.shape,shape);
    assert.deepEqual(upload.data.slice(slot*24,slot*24+24),U.channels(scene.packed.slice(i*26,i*26+26)));
  }
  // A missing duplicate must not be concealed by an unregistered twin.
  const lost=result.slots.get(1);upload.data[lost*24+13]+=.1;
  assert.throws(()=>U.locate(scene,upload,[0]),/absent-or-duplicated/);
  const wrong=scene.packed.slice();wrong[0]+=.1;
  assert.throws(()=>U.matchWorld(scene,{...packet,packed:wrong}),/mismatch/);
  assert.throws(()=>U.matchWorld({...scene,paintRuns:[{}]},packet),/expected-full/);
});
test('changed batch shape, bad offsets and unsupported dynamic-score materials fail closed',()=>{
  const s=fixtures(),p={packed:s.packed,paintRuns:[]},a=U.compile(p);
  const first=a.batches[0],original=first.shape;
  first.shape=99;
  assert.throws(()=>U.locate(s,a,[0]),/absent-or-duplicated/);
  first.shape=original;first.offset=1;
  assert.throws(()=>U.locate(s,a,[0]),/non-contiguous/);
  const v=p.packed.slice(0,26);v[10]=30;
  assert.throws(()=>U.channels(v),/unsupported/);
});
