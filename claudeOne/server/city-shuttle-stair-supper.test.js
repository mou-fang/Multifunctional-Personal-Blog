const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Fabric = require("../js/city-shuttle-fabric");
const Life = require("../js/city-shuttle-life");
const Scene = require("../js/city-shuttle-scene");

const root = path.resolve(__dirname, "..");
const asset = fs.readFileSync(path.join(root, "js/city-shuttle-engine-url.js"), "utf8").match(/"([^"]+\.wasm)"/)[1];
const site = Fabric.SUPPER;
const camera = site.spawns.map(p => [p.x, p.y, p.z, p.yaw, p.pitch]);

function roomPoint(guest, local) {
  const [x, y, z] = local;
  const sin = Math.sin(guest.yaw), cos = Math.cos(guest.yaw);
  return site.world([guest.x + cos * x + sin * z, guest.y + y, guest.z - sin * x + cos * z]);
}

test("the two Flower Back stairwells stay connected while neighbours relay the same supper basket", async () => {
  const scene = Scene.build();
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset)));
  const e = instance.exports;
  const ptr = e.scene_buffer(scene.objects.length);
  assert.ok(ptr);
  new Float32Array(e.memory.buffer, ptr, scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length), scene.objects.length);
  const ground = (x, z, y) => e.floor_height(x, z, y, 2);
  const clear = (x, y, z, r) => e.static_space_clear(x, y, z, r) === 1;

  const alley = Fabric.LANES.find(l => l.id === "dieyan-lanes-flower-back-side-alley-10-0");
  assert.ok(Math.abs(alley.width - 1.83) < .001);
  for (const inGap of [.24, .915, 1.59]) {
    const [x, , z] = site.world([inGap, 0, -1.38]);
    assert.ok(Math.abs(ground(x, z, site.upper + .7) - site.upper) < .005);
    assert.ok(Math.abs(ground(x, z, site.ground + .8) - site.ground) < .005);
  }
  assert.ok(clear(alley.cross, site.ground + 1.65, site.z - 1.38, .8));
  for (const [x, y, z] of camera) assert.ok(clear(x, y, z, .8));

  const world = new Life.World();
  const resident = world.people.find(p => p.id === site.id + "-evening-resident-0");
  const locksmith = world.people.find(p => p.id === "dieyan-lanes-flower-back-parcel-10-0-0-vendor");
  const laneWalker = world.people.find(p => p.id === alley.id + "-0");
  world.people = [resident, locksmith, laneWalker];
  world.vehicles = [];
  world.routes = [];
  const hooks = { ground, clear };
  const far = [0, 150, 0];
  world.update(.04, hooks, far);
  assert.equal(world.supper.started, false);

  const marks = [1, 7.1, 12.9, 27.23, 46.5, 51.18, 57.0, 64.2, 71];
  const observed = [];
  let lastBasket = world.supper.current.basket.at, elapsed = 0, street = false, bothHomes = false;
  for (let i = 2; i <= 2340; i++) {
    const t = i * .06;
    const view = t < 22 ? camera[0] : t < 30 ? camera[1] : t < 41 ? far : t < 53 ? camera[2] : camera[3];
    world.update(t, hooks, view);
    const state = world.supper.current;
    elapsed = world.supper.elapsed;
    for (const [name, p] of Object.entries(state.people)) {
      const [x, y, z] = site.world([p.x, p.y, p.z]);
      assert.ok(Math.abs(ground(x, z, y + .39) - y) < .028, `${name} loses support at ${t}s`);
      assert.ok(clear(x, y + .68, z, .37) && clear(x, y + 1.44, z, .29), `${name} clips through the site at ${t}s`);
      if (Math.abs(resident.pose.y - y) < 1.12) assert.ok(Math.hypot(resident.pose.x - x, resident.pose.z - z) > .78);
    }
    const basket = state.basket.at;
    assert.ok(Math.hypot(...basket.map((v, j) => v - lastBasket[j])) < .26, `basket skips through space near ${t}s`);
    lastBasket = basket;
    street ||= resident.pose.y < site.ground + .03 && resident.pose.z > site.z + .3;
    bothHomes ||= resident.pose.y > site.upper - .03 && resident.pose.x < site.x - .56;
    if (elapsed >= marks[observed.length]) {
      const frame = world.frame(view, ground, 1.78, true);
      const event = frame.events.find(e => e.id === site.id);
      const base = frame.objects.filter(o => o.id.endsWith("/supper-basket-base"));
      assert.equal(base.length, 1);
      observed.push({ state, event, base: base[0], frame });
    }
  }
  assert.ok(street && bothHomes, "an ordinary neighbour can walk from the street through both buildings");
  assert.ok(laneWalker.routeTravel > 50, "the existing resident continues through the lower alley");
  assert.deepEqual(observed.map(a => a.event.phase), ["shop", "lift", "climb", "landing", "bridge", "handoff", "table", "serve", "supper"]);
  assert.equal(new Set(observed.map(a => a.base.id)).size, 1);
  for (const a of [observed[2], observed[4], observed[6]]) {
    const hands = a.state.people[a.event.owner];
    const handles = a.frame.objects.filter(o => o.id.includes("/basket-loop-"));
    assert.equal(handles.length, 2);
    for (const hand of hands.handTargets) {
      const centre = roomPoint(hands, hand);
      assert.ok(handles.some(h => Math.hypot(...centre.map((v, j) => v - h.values[j])) < .035), "hands follow the modelled loops");
    }
  }
  assert.deepEqual(observed[3].state.basket.contact, ["runner", "neighbour"]);
  assert.deepEqual(observed[5].state.basket.contact, ["neighbour", "host"]);
  assert.equal(observed[3].event.lit, false);
  const final = observed.at(-1);
  assert.equal(final.event.owner, "table");
  assert.ok(final.event.lidOpen && final.event.lit);
  assert.ok(Math.abs(final.base.values[1] - final.base.values[4] - site.table[1]) < .001);
  assert.ok(Math.hypot(final.state.lid[0] - final.state.basket.at[0], final.state.lid[2] - final.state.basket.at[2]) > .54);

  world.update(world.time, hooks, camera[0]);
  assert.equal(world.supper.elapsed, elapsed);
});
