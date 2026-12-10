const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene.js");
const Frontages=require("../js/city-shuttle-frontages.js");

test("paint stays on the working shutter while both public frontages keep their existing routes",async()=>{
  const scene=Scene.build();
  const byId=new Map(scene.objects.map(o=>[o.id,o.values]));
  const shutters=[
    ["parcel-2-0-1",1,Frontages.PAINT_BASE],
    ["parcel-3-0-0",-1,Frontages.PAINT_BASE+1]
  ];
  for(const [parcel,outward,motif] of shutters){
    const shutter=byId.get(`metro/dock-village/${parcel}-rolling-shutter`);
    assert.equal(shutter[10],22);
    assert.equal(shutter[17],1);
    assert.equal(shutter[22],outward);
    assert.equal(shutter[23],motif);
  }

  const root=path.join(__dirname,"..");
  const target=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:engine}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,target)));
  const count=scene.packed.length/Scene.STRIDE;
  const buffer=engine.scene_buffer(count);
  new Float32Array(engine.memory.buffer,buffer,scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(count),count);
  for(const spawn of Frontages.SPAWNS)assert.equal(engine.static_space_clear(spawn.x,spawn.y,spawn.z,.80),1,spawn.id);
  for(const [a,b,z] of [[1504,1518,-749],[-847,-824,-565.70],[-847,-824,-555.30]]){
    for(let x=a;x<=b;x+=.17){
      const base=engine.floor_height(x,z,1.2,1.8);
      assert.ok(Math.abs(base-.36)<.055,"the original street supports a passing resident");
      assert.equal(engine.static_space_clear(x,base+.77,z,.42),1,"a full adult can pass the furniture");
      assert.equal(engine.static_space_clear(x,base+1.78,z,.80),1,"the low flight corridor stays open");
    }
  }
});
