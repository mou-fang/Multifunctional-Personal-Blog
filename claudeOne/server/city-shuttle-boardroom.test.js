const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene");
const Life=require("../js/city-shuttle-life");
const Sites=require("../js/city-shuttle-boardroom-sites");
const Boardroom=require("../js/city-shuttle-boardroom");
const Errand=require("../js/city-shuttle-boardroom-errand");
const Geometry=require("../js/city-shuttle-geometry");
const build=require("../libs/city-shuttle-20261008/build.json");
const wasm=fs.readFileSync(path.join(__dirname,"../libs/city-shuttle-20261008/city-shuttle-"+build.sha256.slice(0,16)+".wasm"));

function part(frame,owner,tag){
  const found=frame.objects.find(o=>o.owner==="living/"+owner&&o.id.endsWith(tag));
  assert.ok(found,owner+" "+tag);
  return found.values;
}
function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);}
function beamTip(values){
  const yaw=values[6],pitch=values[24],half=values[4];
  return [values[0]+Math.sin(yaw)*Math.sin(pitch)*half,values[1]+Math.cos(pitch)*half,
    values[2]+Math.cos(yaw)*Math.sin(pitch)*half];
}

test("the real pavilion carries residents and a shared pigeon vote through the original and ASCII views",async()=>{
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm);
  const scene=Scene.build(),ptr=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const meeting=Sites.SPAWNS.find(s=>s.id.endsWith("-meeting"));
  const camera=[meeting.x,meeting.y,meeting.z,meeting.yaw,meeting.pitch];
  for(const p of Sites.PASSAGES[0].points)assert.ok(hooks.clear(...p,.8),p.join(","));
  const world=new Life.World();
  world.people=world.people.filter(p=>p.id.startsWith("bronze-court-"));
  world.vehicles=[];world.routes=[];
  const event=frame=>frame.events.find(a=>a.id===Sites.ID);
  const shot=(original=false)=>world.frame(camera,hooks.ground,1.7,original);
  const track=new Map();
  let time=0;
  function step(observer){
    time+=.08;world.update(time,hooks,observer);
    for(const person of world.people.filter(p=>p.id.includes("street-cafe-walk"))){
      const z=person.pose.z-Sites.Z;
      const bits=(z< -17?1:0)|(z>7?2:0);
      track.set(person.id,(track.get(person.id)||0)|bits);
    }
  }
  function wait(local){
    for(let i=0;i<860&&world.boardroom.elapsed<local;i++)step(camera);
    assert.ok(world.boardroom.elapsed>=local,"the meeting clock did not advance");
    return shot();
  }
  for(let i=0;i<115;i++)step([Sites.X+150,2,Sites.Z+190]);
  assert.equal(world.boardroom.elapsed,0,"the event should wait for a nearby observer");
  const first=shot();
  const waitingSwitch=part(first,"copper-meeting-props","switch-cap");
  const agenda=frame=>part(frame,"copper-meeting-props","agenda-sheet").slice(0,3);
  const pigeon=frame=>part(frame,"copper-pigeon","/body").slice(0,3);
  assert.equal(event(first).votes,0);
  assert.ok(Math.abs(pigeon(first)[1]-Sites.PERCH[1]-.155)<.016);

  const approaching=wait(10.85);
  assert.equal(event(approaching).phase,"arrival");
  assert.ok(pigeon(approaching)[2]<Sites.Z+6.2,"the bird has walked through the rear entrance");
  assert.ok(Math.abs(pigeon(approaching)[1]-Sites.FLOOR-.155)<.021);
  const seated=wait(24.22);
  assert.equal(event(seated).phase,"seated");
  const [seatX,seatY,seatZ]=pigeon(seated);
  assert.ok(Math.abs(seatY-Sites.SEAT-.155)<.016);
  assert.ok(Math.abs(hooks.ground(seatX,seatZ,Sites.SEAT+.09)-Sites.SEAT)<.003);
  assert.ok(seated.audio.some(a=>a.kind==="pigeon-coo"));

  const offered=wait(28.20);
  assert.ok(agenda(offered)[0]-agenda(first)[0]>.26);
  assert.ok(distance(agenda(offered),part(offered,"person-copper-secretary","hand--1"))<.16,
    "the participant slides the sheet with the hand closest to it");

  const voting=wait(33.41);
  assert.equal(event(voting).votes,1);
  const pressed=part(voting,"copper-meeting-props","switch-cap");
  const toe=beamTip(part(voting,"copper-pigeon","/toe--1"));
  assert.ok(Math.abs(waitingSwitch[1]-pressed[1]-Sites.BUTTON.stroke)<.002);
  assert.ok(Math.hypot(toe[0]-pressed[0],toe[2]-pressed[2])<.012);
  assert.ok(Math.abs(toe[1]-.005-(pressed[1]+pressed[4]))<.003);
  assert.ok(voting.audio.some(a=>a.kind==="vote-tap"));
  world.update(time,hooks,camera);
  const original=shot(true);
  assert.equal(original.time,voting.time);assert.deepEqual(event(original),event(voting));
  assert.deepEqual(pigeon(original),pigeon(voting));
  assert.deepEqual(agenda(original),agenda(voting));
  const partner=original.people.find(p=>original.objects[p.first].owner==="living/person-copper-gold-partner");
  assert.ok(partner,"the partner uses a close-range person mesh");
  assert.equal(partner.accessories.filter(i=>/gold-pendant-\d$/.test(original.objects[i].id)).length,3);

  const floor=wait(38.00);
  assert.equal(event(floor).phase,"recovery");
  assert.ok(Math.abs(agenda(floor)[1]-Sites.FLOOR-.008)<.001);
  const recovered=wait(45.10);
  assert.ok(distance(agenda(recovered),part(recovered,"person-copper-cleaner","hand-1"))<.053,
    "the sheet is held by the same hand as it leaves the floor");
  const carried=wait(48.37);
  assert.ok(agenda(carried)[1]>Sites.FLOOR+.72);
  assert.ok(distance(agenda(carried),part(carried,"person-copper-cleaner","hand-1"))<.053);
  const filed=wait(55.05);
  assert.equal(event(filed).phase,"complete");
  assert.equal(event(filed).votes,1);
  assert.ok(distance(agenda(filed),Sites.world(Sites.TRAY[0],Sites.TRAY[1]+.008,Sites.TRAY[2]))<.002);
  assert.ok(Math.abs(pigeon(filed)[1]-Sites.PERCH[1]-.155)<.016);
  assert.ok([...track.values()].includes(3),"a resident connects the existing street to the new courtyard");
});

test("the two guest seats change the rendered vote, bird, audio and the same filed receipt",()=>{
  const room=new Boardroom.Controller();
  const camera=[Sites.X+7.6,Sites.FLOOR+1.64,Sites.Z+2.88,0,-.08];
  for(let i=0;i<1400;i++)room.update(.04,camera);
  const autonomousTime=room.elapsed;
  assert.ok(room.voteAt!=null,"verify the guest tally over an already finished autonomous vote");

  function shot(program,elapsed,phase="present",run=1){
    const b=new Geometry.Builder("living");
    const control={phase,program,elapsed,run};
    room.update(.08,camera,control);
    const frame=room.draw(b,camera,()=>true,60+elapsed,control);
    return {...b.finish(),...frame};
  }
  const prop=(frame,tag)=>part(frame,"copper-meeting-props","/"+tag);
  const body=frame=>part(frame,"copper-pigeon","/body").slice(0,3);
  assert.ok(shot("director",.40).audio.some(sound=>sound.kind==="boardroom-call"&&sound.event===1));
  const approachingSwitch=body(shot("director",6.25));
  assert.ok(approachingSwitch[1]>Sites.TABLE+.12&&approachingSwitch[0]>Sites.X+Sites.BUTTON.x,
    "the director walks across the tabletop before reaching the switch");

  const director=shot("director",7.62),observer=shot("observer",7.62,"present",2);
  assert.equal(room.elapsed,autonomousTime,"an active guest run holds the autonomous movement");
  assert.equal(director.events[0].errand.votes,1);
  assert.equal(observer.events[0].errand.votes,0);
  assert.equal(prop(director,"vote-count-1")[11],"1".charCodeAt(0));
  assert.equal(prop(observer,"vote-count-1")[11],"0".charCodeAt(0));
  assert.ok(body(director)[1]-body(observer)[1]>.22,"only the director steps from the chair onto the table");
  assert.ok(director.audio.some(sound=>sound.kind==="vote-tap"));
  assert.ok(observer.audio.every(sound=>sound.kind!=="vote-tap"));

  const inFlight=shot("observer",10.70,"present",2);
  const carried=prop(inFlight,"guest-receipt").slice(0,3);
  assert.ok(distance(carried,body(inFlight))<.42,"the receipt travels with the pigeon");
  assert.ok(shot("observer",12.64,"present",2).audio.some(sound=>sound.kind==="boardroom-filed"&&sound.event===2));
  const filed=shot("observer",Errand.DURATION,"file",2);
  const tray=Sites.world(...Sites.TRAY);
  assert.ok(distance(prop(filed,"guest-receipt").slice(0,3),tray)<.09);
  const collected=shot("observer",Errand.DURATION,"done",2);
  prop(collected,"guest-archive-seal");
  assert.ok(!collected.objects.some(object=>object.id.endsWith("/guest-receipt")));
});
