const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene");
const Life=require("../js/city-shuttle-life");
const Sites=require("../js/city-shuttle-rain-sites");
const build=require("../libs/city-shuttle-20261008/build.json");
const wasm=fs.readFileSync(path.join(__dirname,"../libs/city-shuttle-20261008/city-shuttle-"+build.sha256.slice(0,16)+".wasm"));

function part(frame,tag){
  const found=frame.objects.find(o=>o.owner==="living/"+Sites.ID+"-water"&&o.id.endsWith("/"+tag));
  assert.ok(found,tag);
  return found.values;
}
function tip(values){
  const yaw=values[6],pitch=values[24],half=values[4];
  return [values[0]+Math.sin(yaw)*Math.sin(pitch)*half,values[1]+Math.cos(pitch)*half,
    values[2]+Math.cos(yaw)*Math.sin(pitch)*half];
}

test("persistent rain fills the old market basin, sends walkers under the awning, and carries the rubber duck",async()=>{
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm);
  const scene=Scene.build(),ptr=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const spawn=Sites.SPAWNS[0],camera=[spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch];
  const world=new Life.World();
  world.people=world.people.filter(p=>p.id.startsWith(Sites.ID));
  world.vehicles=[];world.routes=[];
  const wet=world.rain;
  const shot=(original=false)=>world.frame(camera,hooks.ground,1.7,original);
  const event=frame=>frame.events.find(s=>s.id===Sites.ID);
  const duck=frame=>part(frame,"duck-belly").slice(0,3);
  const film=frame=>part(frame,"film-bundle").slice(0,3);
  const waterOwner="living/"+Sites.ID+"-water";
  let time=0,wentUnder=false,walkedLowAgain=false;
  function advance(observer){time+=.08;world.update(time,hooks,observer);}
  function until(at){
    for(let i=0;i<860&&wet.elapsed<at;i++){
      advance(camera);
      for(const p of wet.people){
        const [x,y,z]=Sites.world([p.pose.x,p.pose.y,p.pose.z]);
        assert.ok(Math.abs(hooks.ground(x,z,y+.8)-y)<.045,"residents follow the material pavement height");
        assert.ok(hooks.clear(x,y+.88,z,.36),"residents keep the width of a body clear");
        if(p.way==="covered"&&p.pose.z< -3.35&&p.pose.x> -25.8&&p.pose.x< -3.0)wentUnder=true;
        if(wentUnder&&!wet.closed&&p.choices>=2&&p.way==="low"&&p.pose.x> -24&&p.pose.x< -3.3)walkedLowAgain=true;
      }
    }
    assert.ok(wet.elapsed>=at,"the in-world rain clock did not advance");
    return shot();
  }
  for(let i=0;i<78;i++)advance([Sites.X+140,2,Sites.Z+150]);
  assert.equal(wet.elapsed,0);
  const dry=shot();
  assert.equal(event(dry).phase,"waiting");
  assert.ok(!dry.objects.some(o=>o.owner===waterOwner&&o.id.includes("/pool-")));

  const flooded=until(21.1),flood=event(flooded);
  assert.equal(flood.phase,"detour");
  assert.ok(wentUnder,"the detour puts real residents beneath the iron roof");
  assert.ok(flood.levels[0]-flood.levels[1]>.09);
  assert.ok(wet.water[0].volume>wet.water[1].volume*14);
  assert.ok(duck(flooded)[0]>duck(dry)[0]+9,"the toy moves along the graded trough");
  assert.ok(duck(flooded)[1]>flood.levels[0]+.06);
  assert.equal(flooded.audio.filter(a=>a.kind==="rain"&&a.id.includes(Sites.ID)).length,2);
  for(const i of [0,1]){
    const pool=flooded.objects.filter(o=>o.owner===waterOwner&&o.id.includes("/pool-"+i+"-"));
    assert.ok(pool.length>10);
    for(const face of pool){
      for(const a of [0,3,6]){
        const [x,y,z]=face.values.slice(a,a+3);
        assert.ok(Math.abs(y-flood.levels[i]-.0015)<.00001);
        assert.ok(Sites.height(Sites.BASINS[i],x-Sites.X,z-Sites.Z)<=y,"the polygon stays on the wet side of the grade");
      }
    }
  }
  world.update(time,hooks,camera);
  const original=shot(true);
  assert.equal(original.time,flooded.time);
  assert.deepEqual(event(original),flood);
  assert.deepEqual(duck(original),duck(flooded));
  assert.deepEqual(original.objects.filter(o=>o.owner===waterOwner),flooded.objects.filter(o=>o.owner===waterOwner));

  const cleared=until(28.1);
  assert.equal(event(cleared).phase,"draining");
  assert.ok(film(cleared)[1]-film(dry)[1]>.13);
  assert.ok(cleared.audio.some(s=>s.id===Sites.ID+"-gully"));
  assert.ok(wet.water[0].out>.4);
  const draining=until(41.1);
  assert.ok(event(draining).levels[0]<event(cleared).levels[0]-.06);
  assert.ok(Math.abs(film(draining)[0]-Sites.world(Sites.BIN)[0])<.08,"the obstruction drops into the physical bin");

  const reopened=until(49.5);
  assert.equal(event(reopened).phase,"reopened");
  assert.ok(walkedLowAgain,"after drainage someone walks the low lane again");
  const carried=until(55.5);
  assert.equal(event(carried).phase,"carrying");
  const claw=tip(part(carried,"grabber-tip-1")),toy=duck(carried);
  assert.ok(Math.hypot(toy[0]-claw[0],toy[1]-claw[1],toy[2]-claw[2])<.11);
  const shelved=until(64.2);
  assert.equal(event(shelved).phase,"shelf");
  const [x,y,z]=Sites.world(Sites.DUCK_SHELF);
  assert.deepEqual(duck(shelved),[x,y+.097,z]);
  assert.ok(wet.water.every(w=>w.level<.424&&w.overflow===0));
});
