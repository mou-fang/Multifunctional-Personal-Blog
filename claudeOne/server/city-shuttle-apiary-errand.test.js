const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene");
const Village=require("../js/city-shuttle-mountain-village");
const Apiary=require("../js/city-shuttle-apiary-errand");
const Interactions=require("../js/city-shuttle-interactions");

test("the farmhouse honey batch follows the playable terraces in both directions and waits for the extractor",async()=>{
  const {ID,CARRY_ID,HOST,PICKUP,EXTRACTOR,LABEL,SPAWN,SPIN_SECONDS,POUR_SECONDS}=Apiary;
  const root=path.resolve(__dirname,"..");
  const asset=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:engine}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const city=Scene.build();
  const buffer=engine.scene_buffer(city.objects.length);
  new Float32Array(engine.memory.buffer,buffer,city.packed.length).set(city.packed);
  assert.equal(engine.scene_commit(city.objects.length),city.objects.length);

  const session=Interactions.createSession([Apiary.MISSION]);
  const spawn=Scene.PLAYER_SPAWNS.find(point=>point.id===SPAWN.id);
  assert.deepEqual(spawn,SPAWN);
  const reset=()=>engine.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch);
  const player=()=>new Float32Array(engine.memory.buffer,engine.state_ptr(),8);
  const eye=()=>({x:player()[0],y:player()[1]+engine.player_eye_height(),z:player()[2]});
  const context=()=>({
    time:engine.world_time(),
    carry:Apiary.carrying(session.step(ID))?CARRY_ID:null,
    canReach:(p,zone)=>engine.static_camera_distance(p.x,p.y,p.z,zone.x,zone.y,zone.z)>.98,
  });
  const step=()=>session.step(ID);
  const open=(target,extra)=>session.interact(eye(),target.id,{...context(),...extra});
  const choose=(choice,extra)=>session.respond(choice,eye(),{...context(),...extra});
  const openAt=(target)=>assert.equal(open(target)?.dialogue?.targetId,target.id,`reach ${target.name}`);
  function walk([u,y,v]){
    const [x,,z]=Village.at(u,y,v);
    for(let i=0;i<1100;i++){
      const state=player(),dx=x-state[0],dz=z-state[2];
      if(Math.hypot(dx,dz)<.08){
        assert.ok(Math.abs(state[1]-y)<.24,`expected terrace support at ${u},${v}`);
        return;
      }
      const targetYaw=Math.atan2(dx,-dz);
      const turn=Math.atan2(Math.sin(targetYaw-state[3]),Math.cos(targetYaw-state[3]));
      engine.player_tick(1/60,1,turn/(1.7/60),0);
    }
    assert.fail(`the actual footpath is blocked near ${u},${v}`);
  }
  function wait(seconds){
    const frames=Math.ceil(seconds/.04);
    for(let i=0;i<frames;i++)engine.player_tick(seconds/frames,0,0,0);
    session.tick(context());
  }

  assert.equal(reset(),1);
  const start=Array.from(player());
  for(let i=0;i<60;i++)engine.player_tick(1/60,1,0,0);
  assert.ok(Math.hypot(player()[0]-start[0],player()[2]-start[2])>1.15,"the public entry has room to walk forward");
  assert.equal(reset(),1);
  assert.equal(step(),"offer");
  openAt(HOST);
  assert.ok(choose("accept-shikan-honey"));
  assert.equal(step(),"collect");
  assert.equal(open(PICKUP),null,"the upper frame cannot be reached from the yard");

  for(const point of [[-3.9,16.04,29.95],[-15.6,16.04,29.31],[-17.98,15.80,29.31],
    [-17.23,18.39,37.22],[-10.15,18.39,37.69]])walk(point);
  assert.ok(player()[1]>18.35,"the stone slope reaches the upper apiary");
  openAt(PICKUP);
  assert.equal(choose("lift-shikan-honey-frame",{carry:"parcel"}),null,"a parcel occupies the worker's hands");
  assert.ok(choose("lift-shikan-honey-frame"));
  assert.equal(step(),"carry");
  assert.equal(context().carry,CARRY_ID);

  for(const point of [[-17.23,18.39,37.22],[-17.98,16.31,30.68],[-15.60,16.04,30.68],
    [-3.9,16.04,29.95],[-2,16.04,31.22]])walk(point);
  assert.ok(player()[1]<16.10,"the same stone slope is walkable downhill");
  openAt(EXTRACTOR);
  assert.equal(choose("start-shikan-honey-extractor",{carry:null}),null);
  assert.ok(choose("start-shikan-honey-extractor"));
  assert.equal(Apiary.carrying(step()),false);
  assert.equal(Apiary.view(session,context().time).phase,"spin");
  assert.equal(open(LABEL),null);
  wait(SPIN_SECONDS-.18);
  assert.equal(step(),"spin");
  wait(.27);
  assert.equal(step(),"fill");
  openAt(EXTRACTOR);
  assert.ok(choose("bottle-shikan-honey"));
  wait(POUR_SECONDS-.18);
  assert.equal(step(),"pour");
  assert.equal(open(LABEL),null);
  wait(.27);
  assert.equal(step(),"label");

  walk([-.65,16.04,31.11]);
  openAt(LABEL);
  assert.ok(choose("label-shikan-honey"));
  assert.equal(step(),"report");
  walk([-3.60,16.04,29.60]);
  openAt(HOST);
  const finished=choose("report-shikan-honey");
  assert.equal(Apiary.view(session,context().time).phase,"done");
  assert.equal(finished.tasks.find(task=>task.id===ID).status,"complete");
});
