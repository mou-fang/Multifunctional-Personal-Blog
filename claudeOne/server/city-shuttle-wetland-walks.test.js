const {test,before}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene.js");
const Life=require("../js/city-shuttle-life.js");
const Streets=require("../js/city-shuttle-streets.js");
const Sites=require("../js/city-shuttle-wetland-walk-sites.js");
const Models=require("../js/city-shuttle-animal-models.js");

let engine,scene;
before(async()=>{
  const root=path.join(__dirname,"..");
  const asset=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  engine=instance.exports;
  scene=Scene.build();
  const ptr=engine.scene_buffer(scene.objects.length);
  assert.ok(ptr,"the new wetland sites must fit the existing engine");
  new Float32Array(engine.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(scene.objects.length),scene.objects.length);
});
const ground=(x,z,y)=>engine.floor_height(x,z,y,2);
const clear=(x,y,z,r)=>engine.static_space_clear(x,y,z,r)===1;
const hooks={ground,clear};
const camera=id=>{const p=Sites.SPAWNS.find(p=>p.id===id);return [p.x,p.y,p.z,p.yaw,p.pitch,0,0,0];};
const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

test("the zebra stripe, both dry routes and the basin slopes share the released Wasm ground",()=>{
  const cross=Sites.XING,basin=Sites.BEACH;
  for(const x of [2093.55,2095,2096.45]){
    let prev;
    for(let z=2185;z<=2214.6;z+=.15){
      const y=ground(x,z,1.36);
      assert.ok(y>=.263&&y<=.42&&clear(x,y+1.54,z,.84));
      if(prev!==undefined)assert.ok(Math.abs(y-prev)<.075,"the crossing has a curb or a broken ramp");
      prev=y;
    }
  }
  const water=scene.objects.find(o=>o.id==="metro/wetland-crocodile-canal/canal-water").values;
  assert.ok(Math.abs(water[1]+water[4]-basin.water)<.001&&water[17]===0,"physical water surface must not become ground");
  assert.ok(Math.abs(ground((basin.west+basin.east)/2,2271.72,1.6)-basin.bottom)<.003);
  for(const i of [0,1]){
    const side=i?1:-1,edge=i?basin.east:basin.west;
    let prior;
    for(let d=0;d<=basin.ramp+.1;d+=.15){
      const y=ground(edge-side*d,2271.72,1.6);
      if(prior!==undefined)assert.ok(y<=prior+.005&&prior-y<.045,"the basin entrance must slope down");
      prior=y;
    }
    assert.ok(Math.abs(prior-basin.bottom)<.012);
  }
  for(const walk of Sites.WALKS)for(let i=1;i<walk.points.length;i++){
    const a=walk.points[i-1],b=walk.points[i],n=Math.ceil(gap(a,b)/.43);
    for(let j=0;j<=n;j++){
      const [x,guess,z]=a.map((v,k)=>v+(b[k]-v)*j/n),y=ground(x,z,guess+.62);
      assert.ok(Math.abs(y-guess)<.24&&clear(x,y+1.04,z,.36),`${walk.id} loses its walking lane at ${x}, ${z}`);
    }
  }
  assert.equal(cross.roadWidth,19);
});

test("a bus already at the crossing is allowed to clear the stripe before the elephant steps off",()=>{
  const w=new Life.World(),gate=w.wetland.elephant.gate;
  const bus=w.vehicles.find(v=>v.route.id==="waterfront-1"&&v.spec.type==="bus");
  const l=bus.route._path.length,mark=(bus.distance+gate.signedAhead(bus)+l)%l;
  bus.distance=(mark-2.1+l)%l;bus.speed=5.1;
  gate.request([bus]);
  assert.equal(gate.cap(bus,9.0),9);
  gate.age=3.0;
  assert.equal(gate.cleared([bus]),false,"the actual bus footprint still intersects the reserved crossing");
  bus.distance=(mark+23+l)%l;
  assert.equal(gate.cleared([bus]),true);
  const waiting=w.vehicles.find(v=>v!==bus&&v.route===bus.route);
  waiting.distance=(mark-Sites.XING.stop-waiting.length/2-.39+l)%l;
  assert.equal(gate.cap(waiting,9),0);
  gate.release();
  assert.equal(gate.cap(waiting,9),9);
});

test("the two animals complete their circuits with passing traffic and real spectators",()=>{
  const w=new Life.World(),phases=new Set(),canalPhases=new Set(),photos=new Map(),waiters=new Set();
  w.people=w.people.filter(p=>p.id.startsWith("wetland-"));
  w.vehicles=w.vehicles.filter(v=>v.route.id.startsWith("waterfront-"));
  w.routes=w.routes.filter(r=>r.id.startsWith("waterfront-"));
  const crossing=camera("wetland-elephant-crossing"),canal=camera("wetland-crocodile-channel");
  w.update(0,hooks,crossing);
  let maxMarks=0,waterMatched=false,stampMatched=false,busMoved=false,call=false;
  for(let n=1;n<=1260;n++){
    const time=n*.10;
    w.update(time,hooks,crossing);
    const e=w.wetland.elephant,c=w.wetland.croc,animal=e.state.animal;
    phases.add(e.phase);canalPhases.add(c.state.phase);maxMarks=Math.max(maxMarks,c.prints.length);
    assert.ok(gap(c.state.lead.at(-1),Models.crocClip(c.state.animal))<1e-5,"the crocodile and line must move together");
    for(const v of w.vehicles){
      const p=Streets.sample(v.route,v.distance,v.route.lane);
      if(e.gate.waiting&&v.spec.type==="bus"&&Math.abs(p.z-Sites.XING.z)<4&&Math.abs(p.x-Sites.XING.x)<42&&v.speed<.34)
        waiters.add(v.id);
      if(!e.gate.waiting&&waiters.has(v.id)&&v.speed>2)busMoved=true;
      if(animal.z>2190.12&&animal.z<2209.88&&Math.abs(p.z-Sites.XING.z)<5){
        assert.ok(e.gate.waiting);
        assert.ok(Math.abs(p.x-Sites.XING.x)>v.length*.5+4.15,"the vehicle's full footprint must stay outside the stripes");
      }
    }
    for(const p of w.people)if(p.photoStamp){
      if(!photos.has(p.id))photos.set(p.id,{stamp:p.photoStamp,travel:p.routeTravel||0});
      const photo=photos.get(p.id);
      if(p.photoTime===0&&p.routeTravel-photo.travel>.38)photo.resumed=true;
    }
    if(animal.behavior==="call"&&!call)call=w.frame(crossing,ground,1.78,false).audio.some(s=>s.id==="wetland-elephant"&&s.kind==="elephant");
    if(c.state.phase==="swim"&&c.state.animal.immersion>.99&&!waterMatched){
      const raw=w.frame(canal,ground,1.78,true),ascii=w.frame(canal,ground,1.78,false);
      assert.deepEqual(raw.events,ascii.events);
      const tail=raw.objects.find(o=>o.id.startsWith("living/wetland-crocodile/tail-segment"));
      assert.ok(tail||raw.objects.some(o=>o.id.startsWith("living/wetland-crocodile/tail-")));
      assert.ok(raw.objects.some(o=>o.id.startsWith("living/canal-water-traces/rip-")));
      w.update(time,hooks,canal);
      assert.deepEqual(w.frame(canal,ground,1.78,false).events,raw.events);
      waterMatched=true;
    }
    if(e.phase==="stamp"&&animal.reaching>.999&&e.age>3.10&&!stampMatched){
      const f=w.frame(camera("wetland-elephant-stamp"),ground,1.78,true);
      const trunk=f.objects.find(o=>o.id.endsWith("wetland-elephant/trunk-tip-fold"));
      assert.ok(trunk);
      assert.ok(gap(trunk.values.slice(0,3),[Sites.PAD.x,Sites.PAD.y,Sites.PAD.z])<.071);
      assert.ok(f.objects.some(o=>o.id.endsWith("wetland-trunk-permit/red-approval")));
      stampMatched=true;
    }
  }
  assert.deepEqual([...phases].slice(0,11),["start","walk","hold","cross","north","stamp","turn","holdReturn","crossReturn","south","complete"]);
  for(const tag of ["walk","inspect","wade","swim","climb"])assert.ok(canalPhases.has(tag),tag);
  assert.ok(busMoved&&waiters.size&&call&&waterMatched&&stampMatched&&maxMarks>=4&&w.wetland.croc.cycle>=1,
    JSON.stringify({busMoved,waitingBuses:waiters.size,call,waterMatched,stampMatched,maxMarks,canalRounds:w.wetland.croc.cycle}));
  for(const topic of ["wetland-elephant:","wetland-crocodile:"])
    assert.ok([...photos.values()].some(p=>p.stamp.startsWith(topic)&&p.resumed),"onlookers should pause, then continue walking");
});
