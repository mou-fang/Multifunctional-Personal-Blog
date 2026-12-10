const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Scene = require("../js/city-shuttle-scene");
const City = require("../js/city-shuttle-city");
const Sites = require("../js/city-shuttle-helipads");
const Model = require("../js/city-shuttle-rotorcraft");
const Drive = require("../js/city-shuttle-helicopter-drive");
const Vehicles = require("../js/city-shuttle-vehicle-control");
const Sky = require("../js/city-shuttle-sky");
const Geometry = require("../js/city-shuttle-geometry");
const Core = require("../js/city-shuttle-core");

async function loadCity() {
  const root = path.resolve(__dirname, "..");
  const file = fs.readFileSync(path.join(root, "js/city-shuttle-engine-url.js"), "utf8").match(/"([^"]+\.wasm)"/)[1];
  const { instance: { exports: engine } } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, file)));
  const scene = Scene.build();
  const pointer = engine.scene_buffer(scene.objects.length);
  assert.ok(pointer);
  new Float32Array(engine.memory.buffer, pointer, scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(scene.objects.length), scene.objects.length);
  return engine;
}

test("pad markings, map landmarks and pedestrian connections have the same physical endpoints", async () => {
  const engine = await loadCity();
  assert.ok(Scene.PLAYER_SPAWNS.includes(Sites.SPAWN));
  const arrival = Sites.ARRIVAL;
  assert.ok(Scene.PLAYER_SPAWNS.includes(arrival));
  assert.equal(engine.reset_player(arrival.x, arrival.y, arrival.z, arrival.yaw, arrival.pitch), 1);
  assert.equal(City.MAP.helipadWalks, Sites.ROUTES);
  for (const site of Sites.MARKS) assert.ok(City.MAP.landmarks.includes(site));
  for (const pad of Sites.PADS) {
    const floor = engine.floor_height(pad.x, pad.z, 1, 2);
    assert.ok(Math.abs(floor - pad.y) < .006, pad.name + " floor");
    const walk = Sites.ROUTES.find(route => route.id === pad.id + "-walk");
    for (let i = 1; i < walk.points.length; i++) {
      const [x0, y0, z0] = walk.points[i - 1], [x1, y1, z1] = walk.points[i];
      const intervals = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 2);
      for (let n = 0; n <= intervals; n++) {
        const t = n / intervals, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t;
        const ground = engine.floor_height(x, z, y + .65, 1.5);
        assert.ok(Number.isFinite(ground) && Math.abs(ground - y) < .28, `${walk.id} has no approach at ${x},${z}`);
        assert.equal(engine.static_space_clear(x, ground + .96, z, .24), 1, `${walk.id} is obstructed`);
      }
    }
  }
});

test("the player boards a hollow-cabin helicopter, crosses the city, lands and walks out at the second pad", async () => {
  const e = await loadCity(), start = Sites.SPAWN, destination = Sites.WEST;
  const hooks = {
    time: () => e.world_time(),
    ground: (x, z, above, depth) => e.floor_height(x, z, above, depth),
    clear: (x, y, z, radius) => e.static_space_clear(x, y, z, radius) === 1,
    cameraClear: (a, b) => e.static_camera_distance(...a, ...b),
    placePlayer: p => e.reset_player(p.x, p.y, p.z, p.yaw, p.pitch) === 1,
  };
  const heli = Drive.create(), control = Vehicles.create({ helicopter: heli }, hooks), dt = 1 / 60;
  const state = () => new Float32Array(e.memory.buffer, e.state_ptr(), 8);
  const feet = () => { const [x, y, z, yaw] = state(); return { x, y, z, yaw }; };
  const flags = keys => Core.driveFlags(Object.fromEntries(keys.map(key => [key, true])));
  assert.ok(hooks.placePlayer(start));
  assert.equal(control.nearby(feet()), null);
  for (let i = 0; i < 320 && !control.nearby(feet()); i++) e.player_tick(dt, 1, 0, 0);
  assert.equal(control.nearby(feet())?.id, Drive.ID);
  assert.ok(control.board(Drive.ID, feet()));
  assert.equal(control.current().phase, "starting");

  function step(keys) { e.player_tick(dt, 0, 0, 0); control.update(dt, flags(keys)); }
  function advance(seconds, keys) { for (let i = 0; i < seconds * 60; i++) step(keys); }
  function gap() { const p = control.current().pose; return Math.hypot(p.x - destination.x, p.z - destination.z); }
  assert.equal(control.leave(), false, "the seat stays occupied during rotor startup");
  advance(16, ["KeyR"]);
  const lift = control.current();
  assert.ok(lift.pose.y > 133 && lift.pose.y < 170, JSON.stringify(lift.pose));
  assert.ok(Math.hypot(lift.pose.x - Sites.EAST.x, lift.pose.z - Sites.EAST.z) < .025);
  assert.equal(lift.pose.door, 0);
  assert.notEqual(lift.pose.rotor, .45);
  assert.equal(control.leave(), false, "the pilot cannot bail out in the air");

  advance(.45, ["KeyA"]);
  assert.ok(Math.abs(control.current().pose.yaw - lift.pose.yaw) > .26);
  advance(.45, ["KeyD"]);
  assert.ok(Math.abs(control.current().pose.yaw - lift.pose.yaw) < .025);
  for (let i = 0; i < 5850 && gap() > 194; i++) {
    step(["KeyW"]);
    assert.equal(control.current().blocked, false, `flight was obstructed at ${JSON.stringify(control.current().pose)}`);
  }
  const cruise = control.current();
  assert.ok(cruise.travel > 4000 && gap() <= 194 && cruise.speed > 49);
  const inside = control.frame(true, 0, 0, 0), outside = control.frame(false, 0, 0, 0);
  assert.ok(inside.state[1] > cruise.pose.y + Model.EYE[1] - .7);
  assert.ok(Math.hypot(...inside.state.slice(0, 3).map((v, i) => v - outside.state[i])) > 9);
  assert.equal(outside.player.transport, "helicopter");
  const model = new Geometry.Builder("cruise");
  Model.author(model, Drive.ID, cruise.pose, hooks.time(), 2, { training: true });
  const dial = model.objects.find(o => o.id.endsWith("/dial-1")).values;
  const [ex, ey, ez, yaw, pitch] = inside.state;
  const along = (dial[0] - ex) * Math.sin(yaw) - (dial[2] - ez) * Math.cos(yaw);
  const depression = Math.atan2(dial[1] - ey, along) - pitch;
  assert.ok(along > 1 && Math.abs(depression) < Math.atan(.62) - .04, "instruments are inside the initial cockpit view");

  advance(6, ["Space"]);
  assert.ok(control.current().speed < .08 && gap() < 205);
  step(["KeyQ"]);
  assert.equal(control.current().phase, "approach");
  const phases = new Set();
  for (let i = 0; i < 3900 && !control.current().canLeave; i++) {
    step([]);
    phases.add(control.current().phase);
    assert.equal(control.current().blocked, false, `landing was obstructed at ${JSON.stringify(control.current().pose)}`);
  }
  assert.ok(phases.has("descent"));
  const arrived = control.current();
  assert.ok(arrived.canLeave && arrived.phase === "parked" && gap() < .12, JSON.stringify(arrived));
  assert.ok(Math.abs(arrived.pose.y + Model.SKID_Y - destination.y) < .012);
  assert.ok(control.leave());
  assert.equal(control.current(), null);
  assert.ok(Math.hypot(feet().x - destination.x, feet().z - destination.z) < 4);
  assert.ok(Math.abs(feet().y - destination.y) < .014);
  assert.ok(Math.cos(feet().yaw - (Math.PI - arrived.pose.yaw)) > .999, "the walking camera starts parallel to the cabin");
  assert.equal(heli.display(hooks.time() + 3).pose.spool, 0);
  assert.ok(Math.abs(heli.display().pose.x - destination.x) < .12, "the same craft remains at the destination");

  const builder = new Geometry.Builder("view");
  const live = Sky.draw(builder, hooks.time() + 4, [destination.x, destination.y + 2, destination.z], heli, false, null);
  const craft = builder.objects.filter(o => o.owner === "view/" + Drive.ID);
  assert.ok(craft.some(o => o.id.endsWith("/windscreen-1-a") && o.values[12] === 16));
  assert.ok(craft.some(o => o.id.endsWith("/dial-needle-2")));
  assert.ok(craft.some(o => o.id.endsWith("/lower-skin-1-1-a") && o.values[17] === 1));
  assert.equal(live.audio.some(item => item.id === Drive.ID + "-rotor"), false);
});
