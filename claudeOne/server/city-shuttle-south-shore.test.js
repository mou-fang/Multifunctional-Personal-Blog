const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene.js");
const City=require("../js/city-shuttle-city.js");
const Coast=require("../js/city-shuttle-south-shore.js");
const Geometry=require("../js/city-shuttle-geometry.js");
const Life=require("../js/city-shuttle-life.js");

async function load(){
  const root=path.join(__dirname,"..");
  const wasm=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:engine}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,wasm)));
  // Water is a render-only surface. Inspect the actual authored sea,
  // and commit exactly the collision records used by the Worker.
  const scene=Scene.build({render:true});
  require("../scripts/city-shuttle-audit-physics.cjs").upload(engine,scene);
  return {scene,engine};
}
let loaded;
function city(){return loaded??=load();}

function onTriangle(x,z,v){
  const [ax,,az,bx,,bz,cx,,cz]=v;
  const u=bx-ax,w=bz-az,p=cx-ax,q=cz-az;
  const det=u*q-w*p,i=((x-ax)*q-(z-az)*p)/det,j=(u*(z-az)-w*(x-ax))/det;
  return i>=-1e-7&&j>=-1e-7&&i+j<=1+1e-7;
}
function waterAt(objects,x,z){
  return objects.some(({values:v})=>v[16]===3?onTriangle(x,z,v):Math.abs(x-v[0])<v[3]&&Math.abs(z-v[2])<v[5]);
}

test("the mapped headlands and islands use the waterline of the actual sea mesh",async()=>{
  const {scene,engine}=await city();
  const water=scene.objects.filter(o=>o.owner==="metro/south-open-water");
  assert.equal(City.MAP.coast[0].vertices,Coast.WATERLINE);
  assert.equal(City.MAP.coastalWalk,Coast.ROUTE);
  assert.equal(City.MAP.landmarks.find(point=>point.id===Coast.MARK.id),Coast.MARK);
  assert.ok(water.length>300&&water.every(o=>o.values[17]===0));
  for(const [x,z] of [[543,3180],[1600,2742],[-1500,3346],[2280,2620]]){
    const y=Coast.heightAt(x,z);
    assert.ok(y>Coast.SEA+.1,`coastal dry ground at ${x},${z}`);
    assert.equal(waterAt(water,x,z),false,"the sea never draws beneath dry ground");
    assert.ok(Math.abs(engine.floor_height(x,z,y+.2,.7)-y)<.02);
  }
  for(const [x,z] of [[550,3350],[1600,2824],[-1510,3185],[1500,3420]]){
    assert.equal(Coast.heightAt(x,z),-Infinity);
    assert.equal(waterAt(water,x,z),true);
    assert.ok(!Number.isFinite(engine.floor_height(x,z,1,3)));
  }
  const drySamples=[[-2130,1780],[-820,1890],[750,2370],[529,2993],[2104,2240]];
  for(const [x,z] of drySamples)assert.equal(waterAt(water,x,z),false,"the inland scene has no ocean overlay");
});

test("the character walks from Old Town to the beacon and back over the real terrain",async()=>{
  const {engine}=await city(),walk=Coast.ROUTE.points;
  const seam={x:535.81567,z:2961.95142};
  const floor=engine.floor_height(seam.x,seam.z,26,1.2);
  assert.ok(floor>25.3&&floor<25.6);
  assert.equal(engine.static_space_clear(seam.x,floor+.30,seam.z,.24),1,
    "a long terrain triangle must not block the path past its short end");
  const foot={x:361.8,y:.41,z:2350.8,yaw:Math.PI,pitch:0};
  assert.equal(Scene.PLAYER_SPAWNS.find(p=>p.id===Coast.SPAWN.id),Coast.SPAWN);
  assert.ok(engine.reset_player(foot.x,foot.y,foot.z,foot.yaw,foot.pitch));
  const state=new Float32Array(engine.memory.buffer,engine.state_ptr(),8),dt=.036;
  function follow(points,sprint){
    let index=0;
    for(let ticks=0;ticks<8500&&index<points.length;ticks++){
      const [x,,z]=points[index],dx=x-state[0],dz=z-state[2],distance=Math.hypot(dx,dz);
      if(distance<(sprint?.63:.43)){index++;continue;}
      const turn=Math.atan2(dx,-dz)-state[3],heading=Math.atan2(Math.sin(turn),Math.cos(turn));
      engine.player_tick(dt,sprint||distance>1?17:1,heading/(dt*1.7),0);
    }
    assert.equal(index,points.length,`walk reached point ${index} at ${[...state].slice(0,3)}`);
  }
  follow([...walk,[530,walk.at(-1)[1],2993]],true);
  assert.ok(state[1]>23&&state[2]>2992.35);
  follow([...walk].reverse().concat([[foot.x,foot.y,foot.z]]));
  assert.ok(Math.abs(state[1]-foot.y)<.13);
  assert.ok(new Life.World().people.filter(person=>person.id.startsWith("tide-cape")).length>=15);
  function lens(time){
    const builder=new Geometry.Builder("coastal-test");
    Coast.draw(builder,time,[530,24,2990]);
    return builder.objects.find(object=>object.id.endsWith("fresnel-face")).values;
  }
  assert.notEqual(lens(0)[6],lens(4)[6]);
});
