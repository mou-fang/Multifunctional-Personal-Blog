const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Scene = require("../js/city-shuttle-scene");
const Life = require("../js/city-shuttle-life");
const Zoo = require("../js/city-shuttle-zoo");
const Sites = require("../js/city-shuttle-capybara-sites");

const root = path.resolve(__dirname, "..");
const asset = fs.readFileSync(path.join(root, "js/city-shuttle-engine-url.js"), "utf8").match(/"([^"]+\.wasm)"/)[1];
const wasm = fs.readFileSync(path.join(root, asset));
const camera = Sites.SPAWNS.map(p => [p.x, p.y, p.z, p.yaw, p.pitch, 0]);

test("the pond is mesh-supported and the swimming family, visitors and keeper finish their complete visit", async () => {
  const scene = Scene.build();
  const { instance } = await WebAssembly.instantiate(wasm);
  const e = instance.exports;
  const ptr = e.scene_buffer(scene.objects.length);
  assert.ok(ptr);
  new Float32Array(e.memory.buffer, ptr, scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length), scene.objects.length);
  const ground = (x, z, y) => e.floor_height(x, z, y, 2);
  const clear = (x, y, z, r) => e.static_space_clear(x, y, z, r) === 1;
  const pool = Sites.POOL;
  assert.ok(ground(pool.x, pool.z, pool.level) < pool.level - 1.45);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = pool.x + dx * pool.rx, z = pool.z + dz * pool.rz;
    assert.ok(ground(x, z, Sites.terrain(x - Sites.X, z - Sites.Z) + .5) > pool.level + .18);
  }
  assert.ok(scene.objects.some(o => o.id.endsWith("/capybara-water") && !o.values[17]));
  assert.ok(Zoo.PATHS.some(p => p.points.some(point => Math.hypot(...point.map((v, i) => v - Sites.LINK.points[0][i])) < .001)));
  for (const p of Sites.LINK.points) assert.ok(Math.abs(ground(p[0], p[2], p[1] + .45) - p[1]) < .08);
  for (const [x, y, z] of camera) assert.ok(clear(x, y, z, .8));

  const world = new Life.World();
  world.people = world.people.filter(p => p.id.startsWith(Sites.ID));
  world.vehicles = [];
  world.routes = [];
  const hooks = { ground, clear };
  world.update(.1, hooks, [1000, 120, 600]);
  assert.equal(world.capybaras.started, false);
  world.update(.2, hooks, camera[0]);
  assert.equal(world.capybaras.started, true);

  const checkpoints = [13.7, 46.8, 48.1, 56.9, 60, 69.1, 73.6, 89];
  const sampled = [];
  const swimmers = new Set();
  const baseline = new Map(world.people.map(p => [p.id, p.routeTravel || 0]));
  let next = 0;
  for (let tick = 4; tick <= 1600; tick++) {
    const t = tick * .06;
    const observer = t > 30 && t < 36 ? [1000, 120, 600] : camera[t < 32 ? 0 : 1];
    world.update(t, hooks, observer);
    const state = world.capybaras.current;
    for (const [i, a] of state.animals.entries()) {
      assert.ok(clear(a.x, a.y + a.scale * .434, a.z, a.scale * .26), a.id);
      if (a.float > .9) {
        swimmers.add(a.id);
        assert.ok(Math.abs(a.y - (pool.level - a.scale * .507)) < .11);
      }
      for (const q of state.animals.slice(0, i)) assert.ok(Math.hypot(a.x - q.x, a.z - q.z) > 1.45);
    }
    for (const [id, p] of Object.entries(state.people)) {
      const x = Sites.X + p.x, z = Sites.Z + p.z;
      assert.ok(Math.abs(ground(x, z, p.y + .48) - p.y) < .03);
      assert.ok(clear(x, p.y + 1.12, z, .31), id);
    }
    if (next < checkpoints.length && world.capybaras.elapsed >= checkpoints[next]) {
      const f = world.frame(camera[next === 0 ? 0 : next > 3 ? 3 : 1], ground, 1.78, true);
      const event = f.events.find(e => e.id === Sites.ID);
      assert.ok(event);
      const pad = f.objects.filter(o => o.id.endsWith("/nap-pad-canvas"));
      assert.equal(pad.length, 1);
      sampled.push({ frame: f, event, pad: pad[0], state });
      next++;
    }
  }
  assert.equal(swimmers.size, 4, "the two young and both adults spend time floating");
  assert.deepEqual(sampled.map(s => s.event.phase),
    ["swimming","queue","queue","unloading","returning","settled","open","open"]);
  assert.ok(sampled[0].event.swimmers >= 3);
  assert.ok(sampled[0].frame.audio.some(p => p.kind === "water" && p.y === pool.level));
  const afloat = sampled[0].state.animals.filter(a => a.float > .9);
  for (const a of afloat) {
    const model = sampled[0].frame.objects.filter(o => o.owner === "living/" + a.id);
    assert.ok(model.some(o => o.id.endsWith("/eye-1") && o.values[1] > pool.level));
    assert.ok(model.some(o => o.id.endsWith("/webbed-paw-1-1") && o.values[1] < pool.level));
  }
  assert.equal(sampled[1].event.detour, true);
  assert.ok(sampled[2].frame.objects.some(o => o.owner === "living/person-" + Sites.ID + "-guest" && o.id.endsWith("phone")));
  assert.ok(sampled[1].frame.audio.some(p => p.kind === "cart-rattle"));
  assert.equal(sampled[3].state.pad.onGround,false);
  assert.ok(sampled[3].state.people.keeper.handTargets.every(Boolean));
  assert.equal(sampled[4].state.pad.onGround,true);
  assert.ok(sampled[4].state.people.friend.x > 11 && sampled[4].state.people.friend.z > 4.7);
  for (const s of sampled) assert.equal(s.pad.id, sampled[0].pad.id);
  const settled = sampled[5], a = settled.state.animals[0];
  const [x, z] = [Sites.X + Sites.MAT[0], Sites.Z + Sites.MAT[1]];
  assert.ok(Math.hypot(a.x - x, a.z - z) < .013);
  assert.ok(Math.abs(a.y - settled.pad.values[1] - settled.pad.values[4]) < .02);
  assert.ok(a.rest > .8 && !sampled[6].event.detour && sampled[7].state.animals[0].z < a.z - .6);
  for (const p of world.people) assert.ok((p.routeTravel || 0) - baseline.get(p.id) > 15, p.id);
});
