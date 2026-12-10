const {test,before}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene.js");
const G=require("../js/city-shuttle-geometry.js");
const Life=require("../js/city-shuttle-life.js");
const Sites=require("../js/city-shuttle-pet-sites.js");
const Models=require("../js/city-shuttle-dog-models.js");
const Pets=require("../js/city-shuttle-pets.js");
const Audio=require("../js/city-shuttle-audio.js");

let engine,scene;
before(async()=>{
  const root=path.join(__dirname,"..");
  const url=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,url)));
  engine=instance.exports;
  scene=Scene.build();
  const ptr=engine.scene_buffer(scene.objects.length);
  assert.ok(ptr,"the terrace and fittings must fit the released Wasm");
  new Float32Array(engine.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(scene.objects.length),scene.objects.length);
});
const ground=(x,z,above)=>engine.floor_height(x,z,above,2);
const clear=(x,y,z,r)=>engine.static_space_clear(x,y,z,r)===1;
const hooks={ground,clear};
const near=(a,b,tolerance=.006)=>Math.hypot(...a.map((v,i)=>v-b[i]))<tolerance;
const camera=[1524,3.23,2713.9,0,-.15,0,0,0];

test("the dog terrace has two continuously supported approaches from the sea path",()=>{
  for(const approach of Sites.PASSAGES){
    const [x]=approach.points[0],surfaces=[];
    for(let i=0;i<=60;i++){
      const z=2717.0-i*.10,y=ground(x,z,2.22);
      assert.ok(clear(x,y+1.08,z,.44),approach.id+" does not have adult clearance");
      if(surfaces.length)assert.ok(Math.abs(surfaces.at(-1)-y)<.045,approach.id+" has a step or unsupported seam");
      surfaces.push(y);
    }
    assert.ok(surfaces[0]<.91&&Math.abs(surfaces.at(-1)-1.42)<.003);
  }
  for(const w of Sites.WALKS){
    const bowl=scene.objects.find(o=>o.id.endsWith("/bowl-water")&&Math.abs(o.values[0]-w.bowl[0])<.01);
    assert.ok(bowl,"the stop needs water modelled in the actual bowl");
    assert.ok(Math.abs(bowl.values[1]+bowl.values[4]-w.bowl[1])<.002);
    assert.equal(bowl.values[17],0);
  }
});

test("the two dog bodies plant a stance paw as the root climbs the same sloped pavement",()=>{
  const floor=(x,z)=>.36+z*.115;
  function paw(model,z,travel){
    const b=new G.Builder("dog-pose");
    Models.draw(b,{id:model,model,pose:{x:0,y:floor(0,z),z,yaw:0},travel,action:"walk",age:1,inspect:0,speed:.91},floor,true);
    const o=b.objects.find(o=>o.id.endsWith("/hind--1-paw")).values;
    return [o[0],o[1]-o[4],o[2]-.026];
  }
  for(const model of ["shiba","hound"]){
    const before=paw(model,0,.065),after=paw(model,.077,.142);
    assert.ok(near(before,after,.001),"a stance paw must stay planted in world space");
    assert.ok(Math.abs(before[1]-floor(before[0],before[2]))<.002,"the planted paw reaches the surface");
  }
});

test("a blocked dog and handler stop as a pair and resume with the same attachments",()=>{
  const pets=new Pets.Controller();
  pets.prepare(hooks);
  const walk=pets.walks[0],before=walk.state,at=walk.distance;
  const blocker={pose:{...before.dog.pose}};
  pets.update(.10,hooks,[blocker]);
  assert.equal(walk.yielding,true);
  assert.equal(walk.distance,at);
  assert.deepEqual(walk.state.rope,before.rope);
  assert.equal(walk.state.handler.speed,0);
  assert.ok(pets.blocks(before.handler.pose,.42),"the shared pedestrian clearance includes the dog walker");
  pets.update(.10,hooks,[]);
  assert.equal(walk.yielding,false);
  assert.ok(walk.distance>at&&walk.state.dog.travel>0&&walk.state.handler.travel>0);
  assert.ok(near(walk.state.rope.at(-1),Models.anchor(walk.state.dog)));
  assert.ok(near(walk.state.rope[0],Models.world(walk.state.handler.pose,walk.state.handler.pose.handTargets[0])));
});

test("both dogs finish a lap amid local pedestrians and the demonstration releases the strap",()=>{
  const world=new Life.World(),events=new Set(),walkPhases=Sites.WALKS.map(()=>new Set());
  world.people=world.people.filter(p=>p.path?.points.some(([x,,z])=>Math.hypot(x+829,z-1796)<64||Math.hypot(x-1529,z-2711)<90)
    ||Math.hypot(p.pose.x+829,p.pose.z-1796)<64||Math.hypot(p.pose.x-1529,p.pose.z-2711)<90);
  world.vehicles=[];
  world.update(0,hooks,camera);
  let bark=false,lap=false,demoPose=null,drinkPose=null,observerResume=false,passerTravel=0;
  for(let i=1;i<=960;i++){
    const now=i/10;
    world.update(now,hooks,camera);
    const d=world.pets.demo.state;
    events.add(d.phase);
    if(d.phase==="herbs"&&d.members[1].pose.inspect>.99&&demoPose===null){
      assert.equal(d.members[3].mode,"photograph");
      assert.equal(d.members[4].mode,"talk");
      assert.ok(d.rope.length>2);
      assert.ok(near(d.rope[0],Models.world(d.members[0].pose,d.members[0].pose.handTargets[0])));
      assert.ok(near(d.rope.at(-1),Models.world(d.members[1].pose,d.members[1].pose.handTargets[1])));
      passerTravel=d.members[3].travel;
      demoPose=world.frame(camera,ground,1.78,true);
      const ascii=world.frame(camera,ground,1.78,false);
      assert.deepEqual(demoPose.events,ascii.events);
      world.update(now,hooks,camera);
      assert.deepEqual(world.frame(camera,ground,1.78,true).events,demoPose.events,"paused or switched views must not progress the events");
      for(const token of ["/canine-snout","/dog-tail-section-","/human-walk-strap/clip-8","human-walk-onlooker-0phone"]){
        const found=demoPose.objects.find(o=>o.id.includes(token));
        assert.ok(found,token+" must be modelled in the shared scene");
        assert.deepEqual(ascii.objects.find(o=>o.id===found.id)?.values,found.values);
      }
    }
    if(d.phase==="complete"){
      assert.equal(d.rope.length,0,"returned strap is no longer attached");
      observerResume||=d.members[3].mode==="walk"&&d.members[3].travel>passerTravel+.6;
    }
    world.pets.walks.forEach((w,j)=>{
      const {dog}=w.state;
      walkPhases[j].add(dog.action);
      if(dog.bark)bark=true;
      if(dog.action!=="drink"||dog.inspect<.999)return;
      const [x,y,z]=w.layout.bowl;
      assert.ok(near(Models.mouthWorld(dog),[x,y+.018,z],.002),"mouth must reach the real water bowl");
      if(j===1&&drinkPose===null){
        drinkPose=world.frame([1539.3,2.65,2708.42,0,-.28,0,0,0],ground,1.78,false);
        assert.ok(drinkPose.objects.some(o=>o.id.includes("/shallow-bay-shiba-water-rings/")));
        lap=drinkPose.audio.some(source=>source.kind==="dog-lap"&&near([source.x,source.y,source.z],w.layout.bowl));
      }
    });
  }
  assert.deepEqual([...events],["idle","queue","rules","walk","herbs","return","checkin","complete"]);
  assert.ok(world.pets.demo.cycle>=1&&observerResume&&demoPose&&drinkPose&&bark&&lap);
  for(const [i,w] of world.pets.walks.entries()){
    assert.ok(w.cycle>=1&&w.state.dog.travel>=w.length,w.layout.id+" failed to complete a circuit");
    assert.deepEqual([...walkPhases[i]].sort(),["drink","sniff","walk"]);
  }
  for(const sound of ["dog-bark","dog-lap"]){
    const waveform=Audio.synthesize(sound,16000,.38,0);
    assert.ok(waveform.some(v=>v>.06)&&waveform.every(Number.isFinite));
  }
});
