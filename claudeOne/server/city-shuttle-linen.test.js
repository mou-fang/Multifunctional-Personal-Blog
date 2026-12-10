const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene");
const Life=require("../js/city-shuttle-life");
const Sites=require("../js/city-shuttle-linen-sites");
const build=require("../libs/city-shuttle-20261008/build.json");
const wasm=fs.readFileSync(path.join(__dirname,"../libs/city-shuttle-20261008/city-shuttle-"+build.sha256.slice(0,16)+".wasm"));

function pieces(frame,owner){return frame.objects.filter(o=>o.owner==="living/"+owner);}
function part(frame,owner,name){
  const found=pieces(frame,owner).find(o=>o.id.endsWith(name));
  assert.ok(found,owner+" "+name);
  return found.values;
}
function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);}

test("the new valet and the old mend shop exchange one labelled parcel over supported pavement",async()=>{
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm);
  const scene=Scene.build(),ptr=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const spawn=Sites.SPAWNS[0],camera=[spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch];
  const world=new Life.World(),props=Sites.ID+"-props",actor=role=>"person-"+Sites.ID+"-"+role;
  world.people=world.people.filter(p=>p.id.startsWith(Sites.ID));world.routes=[];world.vehicles=[];
  const event=frame=>frame.events.find(a=>a.id===Sites.ID);
  const shot=(original=false)=>world.frame(camera,hooks.ground,1.68,original);
  let time=0,checkedWheels=0;
  function until(seconds){
    for(let i=0;i<1040&&world.linen.elapsed<seconds;i++){
      time+=.08;world.update(time,hooks,camera);
      if(i%10!==0)continue;
      const f=shot(true);
      for(const o of pieces(f,props).filter(o=>o.id.includes("/cart-tyre-"))){
        const [x,y,z]=o.values;
        assert.ok(Math.abs(y-.205-hooks.ground(x,z,y+.2))<.089,"all four wheels follow the yard and grade");
        assert.ok(hooks.clear(x,y+.15,z,.18),"the cart must clear the fixed scenery");checkedWheels++;
      }
      for(const skin of f.people.filter(p=>f.objects[p.first].owner.startsWith("living/person-"+Sites.ID))){
        for(const index of [5,9]){
          assert.ok(distance(skin.joints.slice(3*index),skin.joints.slice(3*(index+2)))<.67,
            f.objects[skin.first].owner+" keeps wrists within reach during the handoffs");
        }
      }
    }
    assert.ok(world.linen.elapsed>=seconds);
    return shot();
  }
  for(let i=0;i<60;i++)world.linen.update(.08,[Sites.X+80,2,Sites.Z]);
  const before=shot(),start=event(before),rest=part(before,actor("resting"),"head").slice(0,3);
  assert.equal(start.phase,"waiting");assert.equal(start.transfer,"counter");assert.equal(start.localTime,0);
  assert.ok(rest[1]>Sites.SECOND_COT[1]+.11&&rest[1]<Sites.SECOND_COT[1]+.36);
  assert.ok(rest[2]<Sites.Z+Sites.SECOND_COT[2]-.35,"the resting actor has their head toward the pillow");

  const picking=until(23.12),client=pieces(picking,actor("client"));
  assert.equal(client.filter(o=>/gold-pendant-\d$/.test(o.id)).length,4);
  assert.ok(pieces(picking,actor("neighbour")).some(o=>o.id.endsWith("cloth-patch-chest")));
  const bag=part(picking,props,"valet-loop-grip");
  assert.ok(distance(bag,part(picking,actor("client"),"hand-1"))<.014);

  const lifted=until(29.55),handoff=event(lifted);
  assert.equal(handoff.phase,"loading");assert.equal(handoff.transfer,"valet");
  assert.ok(handoff.parcel[1]>start.parcel[1]+.15);
  for(const side of [-1,1])assert.ok(distance(handoff.parcel,part(lifted,actor("valet"),"hand-"+side))<.36);

  const moving=until(43.3),movingState=event(moving);
  assert.equal(movingState.transfer,"cart");
  assert.ok(movingState.parcel[0]<Sites.X+12&&movingState.parcel[0]>Sites.X+3);
  const deck=part(moving,props,"cart-plywood-deck");
  assert.ok(Math.abs(movingState.parcel[1]-deck[1]-deck[4]-.005)<.00001);
  const grip=part(moving,props,"cart-grip");
  for(const side of [-1,1])assert.ok(Math.abs(distance(grip,part(moving,actor("porter"),"hand-"+side))-.252)<.001);
  assert.ok(moving.audio.some(s=>s.kind==="cart-rattle"));
  world.update(time,hooks,camera);
  const original=shot(true);
  assert.deepEqual(event(original),movingState);assert.equal(original.time,moving.time);
  assert.deepEqual(pieces(original,props),pieces(moving,props));

  const accepted=until(63.1);
  assert.equal(event(accepted).transfer,"resident");
  assert.ok(event(accepted).parcel[0]<Sites.X-13.9);
  for(const side of [-1,1])assert.ok(distance(event(accepted).parcel,part(accepted,actor("neighbour"),"hand-"+side))<.34);
  const finished=until(78.1),done=event(finished);
  assert.equal(done.phase,"complete");assert.equal(done.transfer,"pressing-table");assert.equal(done.spread,1);
  assert.ok(Math.abs(done.parcel[1]-Sites.STORE_AT[1])<.000001);
  assert.ok(pieces(finished,props).filter(o=>o.id.includes("/linen-spread-")).length>=80);
  assert.equal(pieces(finished,props).filter(o=>o.id.endsWith("/linen-gold-label")).length,1);
  assert.ok(checkedWheels>330);
});
