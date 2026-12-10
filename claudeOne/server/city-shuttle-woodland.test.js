const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene");
const Life=require("../js/city-shuttle-life");
const Sites=require("../js/city-shuttle-woodland-sites");
const build=require("../libs/city-shuttle-20261008/build.json");
const wasm=fs.readFileSync(path.join(__dirname,"../libs/city-shuttle-20261008/city-shuttle-"+build.sha256.slice(0,16)+".wasm"));

function part(frame,owner,name){
  const found=frame.objects.find(o=>o.owner==="living/"+owner&&o.id.endsWith(name));
  assert.ok(found,owner+" "+name);
  return found.values;
}

test("two woodland groups use supported surfaces while real bus traffic waits and resumes",async()=>{
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm);
  const scene=Scene.build(),ptr=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const spawn=Sites.SPAWNS[0],camera=[spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch];
  const world=new Life.World(),activity=world.woodland;
  world.people=world.people.filter(p=>p.id.startsWith(Sites.ID));
  world.vehicles=world.vehicles.filter(v=>v.route.id.startsWith(Sites.CROSS.routePrefix));
  world.routes=world.routes.filter(r=>r.id.startsWith(Sites.CROSS.routePrefix));
  assert.ok(world.vehicles.some(v=>v.spec.type==="bus"&&v.route.busStops.length));
  const event=frame=>frame.events.find(o=>o.id===Sites.ID);
  const shot=(original=false)=>world.frame(camera,hooks.ground,1.7,original);
  let time=0,photoed=null,photoOrigin=0,heard=new Set(),largestQueue=0,stoppedBus=null;
  function step(observer){time+=.08;world.update(time,hooks,observer);}
  function until(ready){
    for(let i=0;i<1390&&!ready();i++){
      step(camera);
      if(!photoed){photoed=world.people.find(p=>p.photoTime>0);photoOrigin=photoed?.routeTravel||0;}
      if(activity.gate.waiting){
        largestQueue=Math.max(largestQueue,activity.gate.stopped);
        stoppedBus??=world.vehicles.find(v=>v.spec.type==="bus"&&v.speed<.34&&
          activity.gate.signedAhead(v)-v.length*.5>5&&activity.gate.signedAhead(v)-v.length*.5<12);
      }
      for(const a of activity.herd.concat(activity.troop)){
        const p=a.pose,boar=p.species==="boar";
        for(const longitudinal of boar?[-.53,0,.57]:[-.27,0,.28]){
          const x=p.x+longitudinal*p.scale*Math.sin(p.yaw),z=p.z+longitudinal*p.scale*Math.cos(p.yaw);
          const floor=hooks.ground(x,z,p.y+.58);
          assert.ok(Number.isFinite(floor)&&Math.abs(floor-p.y)<(boar?.30:.36),p.id+" remains on the graded route");
          assert.ok(hooks.clear(x,p.y+(boar?.62:.49)*p.scale,z,.19*p.scale),p.id+" clears the structure");
        }
        if(boar&&Math.abs(p.z-Sites.Z)<4.5)for(const v of world.vehicles){
          assert.ok(Math.abs(activity.gate.signedAhead(v))>v.length*.5+1.1,"a vehicle enters the occupied crossing");
        }
      }
      if(Math.round(time*12.5)%5===0)for(const source of shot().audio)heard.add(source.kind);
    }
    assert.ok(ready(),"the requested activity did not occur");
    return shot();
  }

  for(let i=0;i<60;i++)activity.update(.08,[Sites.X+350,4,Sites.Z],hooks.ground,world.vehicles);
  const before=shot(),button=frame=>part(frame,Sites.ID+"-signals","switch-cap");
  const home=activity.herd[0].pose.z;
  assert.equal(event(before).localTime,0);
  const requested=until(()=>activity.pressedAt!==null);
  assert.equal(event(requested).phase,"waiting");assert.equal(event(requested).closed,true);
  assert.ok(Math.abs(button(requested)[0]-button(before)[0]+.032)<.00001);
  const hand=part(requested,"person-"+Sites.ID+"-ranger","hand-1");
  assert.ok(Math.hypot(...hand.slice(0,3).map((v,i)=>v-button(requested)[i]))<.055);

  const crossing=until(()=>activity.phase==="crossing"&&activity.elapsed>=37);
  const upper=crossing.events.find(o=>o.id===Sites.ID+"-canopy");
  assert.equal(upper.onSpan,3);assert.equal(upper.phase,"woodland-on-bridge");
  assert.ok(activity.herd[0].pose.z>home+36);
  assert.ok(stoppedBus&&largestQueue>=2,"the actual bus and another vehicle have formed a queue");
  const infant=Sites.ID+"-boar-1";
  assert.ok(crossing.objects.some(o=>o.owner==="living/"+infant&&o.id.includes("juvenile-band")));
  assert.ok(part(crossing,Sites.ID+"-macaque-0","face-mask")[1]>6.3);
  world.update(time,hooks,camera);
  const original=shot(true),located=frame=>frame.objects.filter(o=>o.owner.startsWith("living/"+Sites.ID));
  assert.equal(original.time,crossing.time);assert.deepEqual(event(original),event(crossing));
  assert.deepEqual(located(original),located(crossing));

  const recovered=until(()=>activity.phase==="settled"&&activity.herd.every(a=>a.pose.sniff>.75));
  assert.equal(event(recovered).passed,5);assert.equal(event(recovered).closed,false);
  assert.ok(activity.herd.every(a=>a.pose.z>Sites.Z+30&&a.pose.sniff>.75));
  assert.ok(activity.troop.every(a=>a.pose.z>Sites.Z+29&&a.pose.y<1.4));
  assert.ok(photoed&&photoed.photoTime<=0&&photoed.routeTravel>photoOrigin+10,"a real visitor resumes walking after the photo");
  assert.ok(stoppedBus.speed>2,"the same bus that yielded is again driving");
  assert.ok(heard.has("boar-grunt")&&heard.has("macaque-contact"));
});
