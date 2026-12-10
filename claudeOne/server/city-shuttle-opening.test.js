const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Scene = require("../js/city-shuttle-scene");
const Life = require("../js/city-shuttle-life");
const Geometry = require("../js/city-shuttle-geometry");
const Audio = require("../js/city-shuttle-audio");
const Sites = require("../js/city-shuttle-opening-sites");

const root = path.resolve(__dirname, "..");
const engine = fs.readFileSync(path.join(root, "js/city-shuttle-engine-url.js"), "utf8").match(/"([^"]+\.wasm)"/)[1];
const wasm = fs.readFileSync(path.join(root, engine));
const cameras = Sites.SPAWNS.map(p => [p.x, p.y, p.z, p.yaw, p.pitch, 0]);
const far = [1000, 70, 1820, 0, 0, 0];

function centre(frame, item, person) {
  const matches = frame.objects.filter(o => o.id.endsWith(item) &&
    (!person || o.owner === "living/person-" + Sites.ID + "-" + person));
  assert.equal(matches.length, 1, item);
  return matches[0].values.slice(0, 3);
}

function separation(a, b) {
  return Math.hypot(...a.map((v, i) => v - b[i]));
}

test("Golden Court keeps the old alley connected while the same breakfast travels from pan to opening table", async () => {
  const { instance } = await WebAssembly.instantiate(wasm);
  const e = instance.exports;
  const scene = Scene.build();
  const buffer = e.scene_buffer(scene.objects.length);
  assert.ok(buffer);
  new Float32Array(e.memory.buffer, buffer, scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length), scene.objects.length);
  const ground = (x, z, y) => e.floor_height(x, z, y, 2);
  const clear = (x, y, z, r) => e.static_space_clear(x, y, z, r) === 1;

  for (const spawn of Sites.SPAWNS) {
    assert.ok(clear(spawn.x, spawn.y, spawn.z, .8), spawn.name);
  }
  for (const passage of Sites.PASSAGES) {
    assert.ok(Scene.PASSAGES.includes(passage));
    for (let n = 1; n < passage.points.length; n++) {
      const a = passage.points[n - 1];
      const b = passage.points[n];
      for (let i = 0; i <= 60; i++) {
        const p = a.map((v, axis) => v + (b[axis] - v) * i / 60);
        assert.ok(clear(...p, .8), passage.id);
      }
    }
  }

  const world = new Life.World();
  world.people = [];
  world.vehicles = [];
  world.routes = [];
  const sceneHooks = { ground, clear };
  world.update(.1, sceneHooks, far);
  assert.equal(world.opening.started, false);
  world.update(.2, sceneHooks, cameras[0]);
  assert.equal(world.opening.started, true);
  const checkAt = [
    { time: 10, camera: 0, holder: "griddle", phase: "outbound" },
    { time: 28.9, camera: 1, holder: "spatula", phase: "cooking" },
    { time: 31, camera: 1, holder: "tray", phase: "served" },
    { time: 41, camera: 2, holder: "tray", phase: "returning" },
    { time: 54.7, camera: 0, holder: "manager", phase: "presentation" },
    { time: 58.2, camera: 0, holder: "manager", phase: "celebration" },
    { time: 72.4, camera: 0, holder: "pedestal", phase: "open" }
  ];
  const captured = new Map();
  let next = 0;
  let peopleBefore = null;
  for (let tick = 4; tick <= 1250; tick++) {
    const time = tick * .06;
    const camera = time > 35 && time < 46 ? far : cameras[time < 20 || time > 49 ? 0 : 1];
    world.update(time, sceneHooks, camera);
    const state = world.opening.current;
    const people = Object.values(state.people);
    for (const [i, p] of people.entries()) {
      const [x, y, z] = Sites.world([p.x, p.y, p.z]);
      assert.equal(y, ground(x, z, .79));
      assert.ok(clear(x, y + 1.12, z, .32), `actor ${i} at ${time.toFixed(2)}`);
      if (peopleBefore) assert.ok(Math.hypot(p.x - peopleBefore[i].x, p.z - peopleBefore[i].z) < .105);
      for (const q of people.slice(0, i)) {
        assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > .57, `crowding at ${time.toFixed(2)}`);
      }
    }
    peopleBefore = people;
    if (time > 54.8 && time < 59.4) {
      const b = new Geometry.Builder("transition");
      world.opening.draw(b, cameras[0], () => true, time, ground);
    }
    const sample = checkAt[next];
    if (!sample || time < sample.time) continue;
    next++;
    const frame = world.frame(cameras[sample.camera], ground, 1.7, true);
    const event = frame.events.find(e => e.id === Sites.ID);
    assert.equal(event.phase, sample.phase);
    assert.equal(event.holder, sample.holder);
    assert.ok(separation(event.meal, Sites.world(state.meal.at)) < .0001);
    const meal = centre(frame, "/" + Sites.ID + "-props/breakfast-dough");
    assert.ok(separation(meal, event.meal) < .035);
    assert.ok(frame.people.length >= 5);
    captured.set(sample.phase, { frame, event, meal });
  }

  assert.equal(captured.size, checkAt.length);
  const spatula = captured.get("cooking");
  assert.ok(spatula.frame.audio.some(s => s.kind === "opening-sizzle"));
  const handle = centre(spatula.frame, "/spatula-handle");
  assert.ok(separation(handle, centre(spatula.frame, "hand-1", "chef")) < .060);
  const served = captured.get("served");
  const carried = captured.get("returning");
  assert.ok(separation(served.meal, carried.meal) > 5);
  assert.ok(separation(carried.meal, centre(carried.frame, "/tray-liner")) < .062);
  const portrait = captured.get("presentation");
  assert.ok(portrait.frame.objects.some(o => o.owner === "living/person-" + Sites.ID + "-photographer" && o.id.endsWith("phone")));
  assert.ok(separation(portrait.meal, centre(portrait.frame, "hand--1", "manager")) < .13);
  assert.equal(portrait.event.ribbonOpen, false);
  const ribbonParts = f => f.objects.filter(o => o.id.includes("-props/ribbon-") && o.values[16] === 3);
  const centreZ = Sites.Z + (Sites.RIBBON.far + Sites.RIBBON.near) / 2;
  const settled = captured.get("open");
  assert.ok(ribbonParts(portrait.frame).some(o => [2, 5, 8].some(k => Math.abs(o.values[k] - centreZ) < .12)));
  assert.ok(ribbonParts(settled.frame).every(o => [2, 5, 8].every(k => Math.abs(o.values[k] - centreZ) > .65)));
  assert.equal(settled.event.ribbonOpen, true);
  assert.ok(separation(settled.event.meal, Sites.world([Sites.DISH[0], Sites.DISH[1] + .022, Sites.DISH[2]])) < .001);
  for (const kind of ["opening-sizzle", "opening-clap"]) {
    assert.ok(Audio.synthesize(kind, 12000, 1.6).some(v => Math.abs(v) > .036));
  }
});
