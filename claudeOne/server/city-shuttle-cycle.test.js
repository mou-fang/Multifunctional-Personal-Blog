const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Scene = require("../js/city-shuttle-scene");
const City = require("../js/city-shuttle-city");
const Cycle = require("../js/city-shuttle-cycle");
const Geometry = require("../js/city-shuttle-geometry");
const Actors = require("../js/city-shuttle-actors");

test("both marked bicycles share their public starts and the actual city's wheel supports", async () => {
  const root = path.resolve(__dirname,"..");
  const loader = fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8");
  const asset = loader.match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:engine}} = await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const scene = Scene.build(), pointer = engine.scene_buffer(scene.objects.length);
  new Float32Array(engine.memory.buffer,pointer,scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(scene.objects.length),scene.objects.length);
  const place = spawn => engine.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch) === 1;
  const hooks = {ground:engine.floor_height,floorMaterial:engine.floor_material,placePlayer:place,
    clear:(...args) => engine.static_space_clear(...args) === 1};
  const cycle = Cycle.create();
  const [river,workshop] = Cycle.SPAWNS;

  for (const spawn of Cycle.SPAWNS) {
    assert.ok(Scene.PLAYER_SPAWNS.includes(spawn));
    const record = Cycle.PARKED.find(item => item.id === spawn.id);
    const mark = City.MAP.landmarks.find(item => item.id === spawn.id);
    assert.deepEqual([mark.x,mark.z],[record.x,record.z]);
    assert.ok(scene.sites.some(site => site.id === "metro/"+record.id+"-bay"));
    assert.ok(place(spawn),spawn.name);
    assert.equal(cycle.candidate(spawn,hooks).id,record.id);
  }

  function advance(seconds, flags = 0) {
    for(let tick=0;tick<Math.ceil(seconds*50);tick++)cycle.update(.02,flags,hooks);
    return cycle.vehicle();
  }
  assert.ok(cycle.board(river.id,river,hooks));
  assert.equal(cycle.vehicle().phase,"mounting");
  assert.equal(advance(.64).phase,"riding");
  const sprint = advance(4.2,1);
  assert.ok(sprint.speed > 10 && sprint.pose.x > river.x+23);
  assert.equal(cycle.leave(hooks),null,"rider must stop before dismounting");
  const stable = advance(1.45,32);
  assert.equal(stable.speed,0);
  const walkedBackward = advance(.8,16|2);
  assert.ok(walkedBackward.speed < -.9 && walkedBackward.pose.x < stable.pose.x);
  const turned = advance(1.16,16|1|4);
  assert.ok(turned.pose.yaw > stable.pose.yaw+.12,"left steering follows the actual frame's heading");
  assert.ok(turned.pose.roll < -.03);
  assert.ok(turned.wheel > 0 && turned.crank > 0);

  const render = (bike, profile, first) => {
    const b = new Geometry.Builder("check");
    Cycle.draw(b,bike,2,profile,first,3);
    return b.finish().objects;
  };
  const close = render(turned,Actors.PROFILES[0],false);
  const fromBars = render(turned,Actors.PROFILES[0],true);
  assert.ok(close.some(part => part.id.endsWith("/rider-head")));
  assert.ok(close.some(part => part.id.endsWith("/brake-lever-1")));
  assert.ok(fromBars.some(part => part.id.endsWith("/rider-hand-1")));
  assert.ok(!fromBars.some(part => part.id.includes("/rider-head")));
  assert.ok(close.every(part => part.values.every(Number.isFinite)));

  const stop = advance(.55,32);
  assert.equal(cycle.leave(hooks),"pending");
  assert.equal(advance(.21).phase,"dismounting");
  assert.equal(advance(.40),null);
  const parked = cycle.parked().find(item => item.id === river.id);
  assert.deepEqual([parked.pose.x,parked.pose.z,parked.wheel],[stop.pose.x,stop.pose.z,stop.wheel]);
  const shell = render(parked,null,false);
  assert.ok(shell.some(part => part.id.endsWith("/kickstand")));
  assert.ok(shell.some(part => part.id.includes("/tyre-")&&part.values[17]===1),"parked wheels are solid for a walking player");

  assert.ok(cycle.board(workshop.id,workshop,hooks));
  advance(.64);
  const second = advance(11,16|1);
  assert.ok(second.pose.z>2033.15&&second.pose.z<2035.5,"the bike crosses the rough sill and stays outside the next wall");
  assert.equal(second.speed,0);
  assert.equal(second.blocked,true);
  const reverse = advance(1.4,16|2);
  assert.ok(reverse.pose.z<second.pose.z-.8,"rider can back away from a dead end");
});
