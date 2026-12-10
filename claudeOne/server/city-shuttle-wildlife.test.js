const {test,before}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene.js");
const Geometry=require("../js/city-shuttle-geometry.js");
const Westland=require("../js/city-shuttle-westland.js");
const Zoo=require("../js/city-shuttle-zoo.js");
const Wildlife=require("../js/city-shuttle-wildlife.js");
const Life=require("../js/city-shuttle-life.js");

let engine,scene;
before(async()=>{
  const root=path.join(__dirname,"..");
  const url=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,url)));
  engine=instance.exports;
  scene=Scene.build();
  const count=scene.objects.length, ptr=engine.scene_buffer(count);
  assert.ok(ptr,"the extended city fits the published engine");
  new Float32Array(engine.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(count),count);
});
const height=(x,z,above)=>engine.floor_height(x,z,above,2);
const ground=(x,z)=>height(x,z,Westland.heightAt(x,z)+.72);
const clear=(x,y,z,r)=>engine.static_space_clear(x,y,z,r)===1;

test("the mountain, water basins and connected walks have real slopes and continuous Wasm support",()=>{
  const hills=[[-3372,-1678],[-3382,-1663],[-3096,-1512],[-3067,-1512],[-2910,-1170]];
  const elevations=hills.map(([x,z])=>{
    const terrain=Westland.heightAt(x,z);
    assert.ok(Math.abs(ground(x,z)-terrain)<.035,`${x}, ${z} mesh and sampled height disagree`);
    return terrain;
  });
  assert.ok(Math.max(...elevations)>185&&Math.min(...elevations)<13);
  for(const pool of Object.values(Westland.POOLS)){
    assert.ok(ground(pool.x,pool.z)<pool.level-1.15);
    for(const [dx,dz] of [[1.25,0],[-1.25,0],[0,1.25],[0,-1.25]]){
      assert.ok(ground(pool.x+dx*pool.rx,pool.z+dz*pool.rz)>pool.level+.18,"shore contains the water mesh");
    }
  }
  for(const route of Zoo.PATHS){
    for(let i=1;i<route.points.length;i++){
      const a=route.points[i-1],b=route.points[i],run=Math.hypot(b[0]-a[0],b[2]-a[2]);
      assert.ok(Math.abs(b[1]-a[1])<run*.281);
      for(const u of [.2,.5,.8]){
        const [x,y,z]=a.map((value,j)=>value+(b[j]-value)*u);
        const floor=height(x,z,y+.65);
        assert.ok(Math.abs(y-floor)<.085,`${route.id} #${i} has no continuous deck at ${x}, ${z}, ${y}. Actual ${floor}`);
        assert.ok(clear(x,floor+1.04,z,.39)&&clear(x,floor+1.54,z,.24),`${route.id} #${i} has an obstacle at ${x}, ${z}`);
      }
    }
  }
});

test("actual routes keep the herd on its slope and the crocodiles move between land and water",()=>{
  const states=new Map();
  for(let t=0;t<194;t+=.38){
    const actors=Wildlife.animals(t,ground);
    assert.equal(actors.length,9);
    for(const actor of actors){
      if(!states.has(actor.id))states.set(actor.id,new Set());
      states.get(actor.id).add(actor.behavior);
      assert.ok(Number.isFinite(actor.y),actor.id);
      if(actor.behavior==="swim"){
        assert.equal(actor.species,"crocodile");
        assert.ok(Math.abs(actor.y-Westland.POOLS.crocodile.level+.45)<.001);
      }else{
        assert.ok(Math.abs(actor.y-ground(actor.x,actor.z))<.025);
        const radius=actor.species==="elephant"?.83*actor.scale:.25*actor.scale;
        assert.ok(clear(actor.x,actor.y+1.05*actor.scale,actor.z,radius),`${actor.id} blocked at ${t}, ${actor.x}, ${actor.z}`);
      }
    }
  }
  assert.ok(states.get("qing-croc-bask").has("bask"));
  assert.ok(states.get("qing-croc-bask").has("swim"));
  assert.ok(states.get("qing-deer-0").has("graze"));
  assert.ok(states.get("qing-elephant-calf").has("drink"));
});

test("zoo outing opens the collision gate, reacts to a visitor, returns the elephant and closes the gate",()=>{
  const ctrl=new Wildlife.Controller(), gate=Zoo.ELEPHANT_GATE, camera=[-2828,14,-1023,-Math.PI/2,-.11];
  const watcher={id:"zoo-promenade-2",pose:{x:-2828,y:11.75,z:-1021},waiting:0};
  const elsewhere={id:"zoo-promenade-5",pose:{x:-2828,y:11.75,z:-982},waiting:0};
  const phases=new Set();
  let outward=false,returned=false;
  for(let time=0;time<Wildlife.finishTime+2;time+=.12){
    ctrl.update(time,[watcher,elsewhere]);
    phases.add(ctrl.phase);
    const lead=Wildlife.animals(time,ground)[0];
    if(lead.x>gate.x+4) outward=true;
    if(outward&&lead.x<gate.x-5) returned=true;
    if(Math.abs(lead.x-gate.x)<3.8) assert.equal(Wildlife.opening(time),1,"body crosses only after both leaves have opened");
  }
  assert.deepEqual([...phases],["idle","latch","notice","outbound","inspect","turn","return","closing","recover","complete"]);
  assert.ok(outward&&returned);
  assert.equal(watcher.waiting,4.6);
  assert.equal(watcher.yaw,-Math.PI/2);
  assert.equal(elsewhere.waiting,0);

  for(const [time,open] of [[0,false],[17,true],[Wildlife.finishTime+1,false]]){
    ctrl.update(time,[]);
    const b=new Geometry.Builder("life"), frame=ctrl.draw(b,camera,height,()=>true),packed=b.finish().packed;
    const parts=packed.length/Geometry.STRIDE,ptr=engine.dynamic_buffer(parts);
    new Float32Array(engine.memory.buffer,ptr,packed.length).set(packed);
    assert.equal(engine.dynamic_commit(parts),parts);
    assert.equal(engine.is_space_clear(gate.x,ground(gate.x,gate.z)+1.2,gate.z,.84),open?1:0);
    assert.equal(frame.metrics.visibleAnimals,9);
    if(time===17) assert.ok(frame.audio.some(a=>a.kind==="elephant"));
  }
  const world=new Life.World();
  world.wildlife.update(58,[]);
  const chars=world.frame(camera,height,1.7,false), original=world.frame(camera,height,1.7,true);
  assert.deepEqual(chars.events,original.events);
  assert.equal(chars.metrics.visibleAnimals,original.metrics.visibleAnimals);
  assert.ok(chars.objects.some(o=>o.id.endsWith("qing-elephant-lead/trunk-1")));
  assert.ok(original.objects.some(o=>o.id.endsWith("qing-elephant-lead/trunk-1")));
  const trunk=chars.objects.find(o=>o.id.endsWith("qing-elephant-lead/trunk-joint-6"));
  const toy=chars.objects.find(o=>o.id.endsWith("qing-enrichment-ball/shell"));
  assert.ok(Math.hypot(...trunk.values.slice(0,3).map((v,i)=>v-toy.values[i]))<.43,
    "the rendered trunk reaches the rendered ball before rolling it");
});
