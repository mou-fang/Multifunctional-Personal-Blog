const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene.js");
const Interactions=require("../js/city-shuttle-interactions.js");
const Errand=require("../js/city-shuttle-boardroom-errand.js");
const Sites=require("../js/city-shuttle-boardroom-sites.js");
const build=require("../libs/city-shuttle-20261008/build.json");
const wasm=fs.readFileSync(path.join(__dirname,"../libs/city-shuttle-20261008/city-shuttle-"+build.sha256.slice(0,16)+".wasm"));

test("the public meeting entry leads on foot through both seat programs and back to the physical return tray",async()=>{
  const {instance:{exports:engine}}=await WebAssembly.instantiate(wasm);
  const scene=Scene.build(),pointer=engine.scene_buffer(scene.objects.length);
  new Float32Array(engine.memory.buffer,pointer,scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(scene.objects.length),scene.objects.length);
  const start=Scene.PLAYER_SPAWNS.find(spawn=>spawn.id==="bronze-court-meeting");
  assert.ok(start,"the meeting is available in the published on-foot entry list");
  assert.equal(engine.reset_player(start.x,start.y,start.z,start.yaw,start.pitch),1);

  const state=()=>Array.from(new Float32Array(engine.memory.buffer,engine.state_ptr(),8));
  const eye=()=>{
    const [x,y,z]=state();
    return {x,y:y+engine.player_eye_height(),z};
  };
  const canReach=(p,q)=>engine.static_camera_distance(p.x,p.y,p.z,q.x,q.y,q.z)>.98;
  const context=()=>({time:engine.world_time(),canReach});
  const session=Interactions.createSession([Errand.MISSION]);
  const phase=()=>session.step(Errand.ID);
  const view=()=>Errand.view(session,engine.world_time());
  const HOST="bronze-chair-interview",AGENDA="bronze-agenda-check",CONSOLE="bronze-seat-console";
  const trayStand=[Sites.X+Sites.TRAY[0],Sites.Z+Sites.TRAY[2]-1.26];
  const consoleStand=[Sites.X+Sites.SEAT_CONSOLE.x,Sites.Z+Sites.SEAT_CONSOLE.z+1.38];

  function walk([x,z]){
    const dt=.016;
    for(let i=0;i<300;i++){
      const [px,,pz,yaw]=state(),dx=x-px,dz=z-pz;
      if(Math.hypot(dx,dz)<.10)return;
      const angle=Math.atan2(dx,-dz)-yaw;
      engine.player_tick(dt,1,Math.atan2(Math.sin(angle),Math.cos(angle))/(dt*1.7),0);
    }
    assert.fail("could not walk to "+[x,z]+" from "+state().slice(0,3));
  }
  function wait(seconds){
    const until=engine.world_time()+seconds;
    while(engine.world_time()<until){
      engine.player_tick(.05,0,0,0);
      session.tick(context());
    }
  }
  function open(targetId){
    const state=session.interact(eye(),targetId,context());
    assert.equal(state?.dialogue?.targetId,targetId);
    return state.dialogue;
  }
  function choose(choice,step){
    const state=session.respond(choice,eye(),context());
    assert.ok(state,choice+" is available in the current dialogue");
    assert.equal(phase(),step);
    return state;
  }

  assert.equal(open(HOST).speaker,"梁叙");
  assert.equal(session.residentName("copper-chair"),"梁叙");
  assert.equal(session.interact(eye(),CONSOLE,context()),null);
  choose("accept-pigeon-seat-errand","agenda");
  session.dismiss(eye(),context());
  walk(trayStand);
  assert.match(open(AGENDA).text,/露台摆椅方向/);
  assert.equal(choose("inspect-pigeon-agenda","choose").dialogue,null);
  assert.equal(session.interact(eye(),CONSOLE,context()),null,"standing at the tray cannot start a vote at the table");
  walk(consoleStand);
  assert.deepEqual(open(CONSOLE).choices.slice(0,2).map(choice=>choice.id),["seat-pigeon-director","seat-pigeon-observer"]);

  for(const [index,program] of ["director","observer"].entries()){
    if(index){
      walk(consoleStand);
      open(CONSOLE);
      const replay=choose("repeat-pigeon-seating","choose");
      assert.equal(replay.dialogue?.targetId,CONSOLE);
      assert.equal(view().program,undefined,"changing seats clears the prior playback selection");
    }
    assert.equal(choose("seat-pigeon-"+program,"present").dialogue,null);
    assert.deepEqual(view(),{phase:"present",elapsed:0,program,run:index+1});
    const freeze=view();
    session.tick(context());
    assert.deepEqual(view(),freeze,"a zero-time tick leaves the meeting unchanged");
    wait(Errand.DURATION-1);
    assert.equal(phase(),"present");
    wait(1.2);
    assert.deepEqual(view(),{phase:"file",elapsed:Errand.DURATION,program,run:index+1});
    assert.equal(session.interact(eye(),AGENDA,context()),null,"filing requires a walk back to the tray");
    walk(trayStand);
    assert.match(open(AGENDA).text,/三趾脚印/);
    assert.equal(choose("file-pigeon-minutes","done").task.status,"complete");
  }
});
