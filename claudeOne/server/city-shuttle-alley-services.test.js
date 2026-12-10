const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Scene=require('../js/city-shuttle-scene');
const Fabric=require('../js/city-shuttle-fabric');

test('the Shijing retrofit frontages are mounted to both walls and preserve full alley clearance',async()=>{
  const scene=Scene.build();
  const root=path.resolve(__dirname,'..');
  const asset=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const ptr=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);

  for(const [quarter,laneId,meters] of [['herbs','2-1',6],['tiles','4-0',5]]){
    const passage=Fabric.PASSAGES.find(p=>p.id===`shijing-wai-${quarter}-service-lane`);
    const lane=Fabric.LANES.find(l=>l.id===`shijing-wai-${quarter}-side-alley-${laneId}`);
    const kit=scene.objects.filter(o=>o.id.startsWith(`metro/shijing-wai/${lane.id}-service-`));
    assert.equal(kit.filter(o=>o.id.includes('-meter-dial-')).length,meters);
    assert.equal(kit.filter(o=>o.id.endsWith('-drain-slot')).length,2);
    assert.equal(kit.filter(o=>o.id.endsWith('-tile-dado')).length,2);
    for(const o of kit.filter(o=>o.id.endsWith('-tile-dado'))){
      const [x,y,z,w,h,d]=o.values;
      assert.ok(Math.abs(Math.abs(x-lane.cross)-(lane.width*.5-.020))<.00001);
      assert.ok(z-d>lane.start&&z+d<lane.end);
      assert.ok(Math.abs(y-h-.3775)<.00001&&w<.03);
    }
    const [start,end]=passage.points;
    assert.equal(start[0],lane.cross);
    assert.equal(end[0],lane.cross);
    for(let z=end[2];z<=start[2];z+=.033){
      assert.equal(e.static_space_clear(lane.cross,2.13,z,.80),1,`flight camera at ${quarter} / ${z}`);
      assert.ok(Math.abs(e.floor_height(lane.cross,z,1.20,2)-.3775)<.011,`floor at ${quarter} / ${z}`);
    }
  }
});
