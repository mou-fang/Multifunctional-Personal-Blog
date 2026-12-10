const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Fabric = require("../js/city-shuttle-fabric");
const Life = require("../js/city-shuttle-life");
const Scene = require("../js/city-shuttle-scene");

const root = path.resolve(__dirname, "..");
const asset = fs.readFileSync(path.join(root, "js/city-shuttle-engine-url.js"), "utf8").match(/"([^"]+\.wasm)"/)[1];
const site = Fabric.AQUARIUM;
const views = site.spawns.map(s => [s.x, s.y, s.z, s.yaw, s.pitch]);

function point(p, x, z) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return site.world(p.x + c * x + s * z, p.z - s * x + c * z);
}

test("the Loom Court resident yields to the actual trolley and the same fish tank arrives on the shop rack", async () => {
  const scene = Scene.build();
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset)));
  const e = instance.exports;
  const ptr = e.scene_buffer(scene.objects.length);
  assert.ok(ptr);
  new Float32Array(e.memory.buffer, ptr, scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length), scene.objects.length);
  const ground = (x, z, y) => e.floor_height(x, z, y, 2);
  const clear = (x, y, z, radius) => e.static_space_clear(x, y, z, radius) === 1;

  assert.ok(Math.abs(Fabric.LANES.find(l => l.id === site.lane).width - 2.28) < .001);
  for (const bay of [site.shop, site.store]) {
    assert.ok(clear(bay.wall - bay.side * .9, 2.1, bay.z, .8));
    assert.ok(Math.abs(ground(bay.wall - bay.side * .9, bay.z, .9) - site.floor) < .002);
  }
  const stand = scene.objects.find(o => o.id.endsWith("/loom-aquarium-store-delivery-rack-worktop"));
  assert.ok(Math.abs(stand.values[1] + stand.values[4] - site.stand.y) < .001);

  const world = new Life.World();
  const resident = world.people.find(p => p.id === site.lane + "-0");
  world.people = [resident];
  world.vehicles = [];
  world.routes = [];
  const hooks = { clear, ground };
  const phases = new Set(), frames = new Map();
  let waited = false, resumed = false, nearReservation = false, minRollingZ = Infinity;
  const marks = [[2,"cart"],[8.5,"cart"],[19,"cart"],[34.8,"sliding"],[42,"stand"],[46,"stand"]];
  for (let i = 0; i <= 1120; i++) {
    const t = i * .05;
    const observer = t < 11 ? views[0] : t < 14 ? [0,120,0] : t < 30 ? views[1] : views[2];
    world.update(t, hooks, observer);
    const aquarium = world.aquarium, state = aquarium.current;
    phases.add(state.phase);
    if (aquarium.reserved && world.aquarium.holds(resident) && resident.blocked) waited = true;
    if (waited && !aquarium.reserved && resident.movingSpeed > .15) resumed = true;
    if (aquarium.reserved && Math.abs(state.cart.x) < .25) nearReservation = true;
    if (state.cart.speed > .1) minRollingZ = Math.min(minRollingZ,state.cart.z);
    for (const actor of [state.pusher, state.keeper]) {
      const [x,z] = site.world(actor.x,actor.z);
      assert.ok(Math.abs(ground(x,z,actor.y+.50)-actor.y)<.035);
      assert.ok(clear(x,actor.y+.68,z,.371) && clear(x,actor.y+1.44,z,.285));
    }
    for (const wheel of state.cart.wheels) {
      const [x,z] = site.world(wheel.x,wheel.z);
      assert.ok(Math.abs(wheel.y-ground(x,z,1.12))<.02);
    }
    for (const x of [-.34,.34]) for (const z of [-.57,.57]) {
      const p = point(state.cart,x,z);
      assert.ok(clear(p[0],state.cart.y+.83,p[1],.067), `the trolley has room at ${t}s`);
    }
    if (i % 7 === 0) world.frame(views[2],ground,1.78,true);
    const mark = marks[frames.size];
    if (mark && aquarium.t >= mark[0]) {
      const frame = world.frame(observer,ground,1.78,true);
      const event = frame.events.find(ev => ev.id === site.id);
      const glass = frame.objects.filter(o => o.id.endsWith("/delivery-tank-bottom"));
      assert.equal(glass.length,1);
      assert.equal(event.owner,mark[1]);
      const fish = frame.objects.filter(o => /\/delivery-tank-fish-[01]-body$/.test(o.id));
      assert.equal(fish.length,2);
      for(const body of fish){
        const bottom=glass[0].values, values=body.values,dx=values[0]-bottom[0],dz=values[2]-bottom[2];
        const r=Math.cos(bottom[6]),s=Math.sin(bottom[6]);
        assert.ok(Math.abs(dx*r-dz*s)<.18 && Math.abs(dx*s+dz*r)<.32);
        assert.ok(values[1]>bottom[1]+.13 && values[1]<bottom[1]+.37);
      }
      frames.set(mark[0],{frame,event,glass:glass[0],fish});
    }
  }
  assert.deepEqual([...phases],["loading","waiting","turning","alley","parking","aligning","transfer","settled"]);
  assert.ok(waited && resumed && nearReservation && minRollingZ < -4.7);
  assert.equal(new Set([...frames.values()].map(v=>v.glass.id)).size,1);
  assert.ok(frames.get(19).frame.audio.some(s=>s.id===site.id+"-cart"));
  const finished=frames.get(42),last=frames.get(46);
  assert.ok(Math.abs(finished.glass.values[1]-finished.glass.values[4]-site.stand.y)<.001);
  assert.deepEqual(last.glass.values,finished.glass.values);
  assert.notDeepEqual(last.fish[0].values,finished.fish[0].values);
  const at=world.aquarium.t;
  world.update(world.time,hooks,views[0]);
  assert.equal(world.aquarium.t,at);

  const late = new Life.World();
  const walker = late.people.find(p => p.id === site.lane + "-0");
  late.people = [walker];
  late.vehicles = [];
  late.routes = [];
  let heldForOccupiedLane = false;
  for (let tick = 0; tick <= 1600; tick++) {
    const t = tick * .05;
    late.update(t,hooks,t<19.5?[0,120,0]:views[0]);
    if (late.aquarium.t > 10 && late.aquarium.current.phase === "waiting" && Math.abs(walker.pose.z-site.z)<5.5) {
      assert.equal(late.aquarium.current.cart.x,site.waitX);
      heldForOccupiedLane = true;
    }
  }
  assert.ok(heldForOccupiedLane);
  assert.equal(late.aquarium.current.owner,"stand");
});
