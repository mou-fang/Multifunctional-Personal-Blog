const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Scene = require("../js/city-shuttle-scene");
const Life = require("../js/city-shuttle-life");

const base = path.resolve(__dirname, "..");
const engine = fs.readFileSync(path.join(base, "js/city-shuttle-engine-url.js"), "utf8").match(/"([^"]+\.wasm)"/)[1];
const visits = new Map([
  ["dieyan-lanes-flower-cistern", "wash"],
  ["dieyan-lanes-flower-aerial", "phone"],
  ["dieyan-lanes-tiles-planters", "wait"]
]);

test("each reworked roof supports its resident through the doorway and delivers the correct visit", async () => {
  const scene = Scene.build();
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(base, engine)));
  const e = instance.exports;
  const memory = e.scene_buffer(scene.objects.length);
  assert.ok(memory);
  new Float32Array(e.memory.buffer, memory, scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length), scene.objects.length);
  const ground = (x, z, y) => e.floor_height(x, z, y, 2);
  const clear = (x, y, z, r) => e.static_space_clear(x, y, z, r) === 1;
  assert.equal(Scene.SPAWNS[0].id, "dieyan-lanes-linked-roofs");

  const cameras = new Map();
  for (const id of visits.keys()) {
    const spawn = Scene.SPAWNS.find(s => s.id === id);
    assert.ok(spawn && clear(spawn.x, spawn.y, spawn.z, .80));
    cameras.set(id, [spawn.x, spawn.y, spawn.z, spawn.yaw, spawn.pitch, 0]);
    const site = scene.sites.find(s => s.id === "metro/" + id);
    const slab = scene.objects.find(o => o.owner === "metro/dieyan-lanes" && o.id.endsWith("/" + site.support));
    assert.ok(slab && slab.values[17], "existing roof slab supports the addition");
    assert.ok(scene.objects.filter(o => o.owner === site.id).every(o => {
      const v = o.values;
      return v[16] === 3 ? [1, 4, 7].every(i => v[i] > slab.values[1]) : v[1] > slab.values[1] - .04;
    }));
  }

  const world = new Life.World();
  world.people = world.people.filter(p => visits.has(p.id.replace(/-resident-0$/, "")));
  world.vehicles = [];
  world.routes = [];
  assert.equal(world.people.length, 3);
  const completed = new Map();
  const before = new Map();
  const cycles = new Map();
  for (let tick = 0; tick <= 690; tick++) {
    world.update(tick * .1, { ground, clear });
    for (const resident of world.people) {
      const id = resident.id.replace(/-resident-0$/, "");
      const p = resident.pose, floor = ground(p.x, p.z, p.y + .8);
      assert.ok(Math.abs(p.y - floor) < .045 && floor > 35, id + " stays on the solid roof");
      assert.ok(clear(p.x, p.y + 1.04, p.z, .37), id + " clears the roof fittings");
      assert.equal(resident.stuck || 0, 0, id + " keeps moving along its visit route");
      if (resident.activity === visits.get(id) && !before.get(id)) {
        cycles.set(id, (cycles.get(id) || 0) + 1);
        if (!completed.has(id)) {
          assert.ok(resident.path.points.at(-1).every((v, k) =>
            Math.abs(v - [p.x, p.y, p.z][k]) < .047));
          const frame = world.frame(cameras.get(id), ground, 1.7, true);
          if (id.endsWith("cistern")) {
            const tap = resident.path.visit.tap;
            const flow = frame.objects.find(o => o.id.endsWith("/" + resident.id + "-tap/stream"));
            assert.ok(flow && frame.audio.some(s => s.id === resident.id + "-tap" && s.kind === "water"));
            const fixtures = scene.objects.filter(o => o.owner === "metro/" + id);
            assert.ok(fixtures.some(o => o.id.endsWith("/spout") && Math.abs(o.values[1] - o.values[4] - tap[1]) < .002));
            assert.ok(fixtures.some(o => o.id.endsWith("/bowl-water") && Math.abs(o.values[1] - tap[3]) < .002));
            assert.ok(Math.abs(flow.values[0] - tap[0]) < .001 && Math.abs(flow.values[2] - tap[2]) < .001);
          }
          if (id.endsWith("aerial")) {
            assert.ok(frame.objects.some(o => o.owner === "living/person-" + resident.id && o.id.endsWith("phone")));
          }
          completed.set(id, resident.activity);
        }
      }
      before.set(id, Boolean(resident.activity));
    }
  }
  assert.deepEqual(completed, visits);
  assert.ok([...cycles.values()].every(count => count >= 2));
});
