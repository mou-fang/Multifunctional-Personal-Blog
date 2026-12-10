const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Ferry = require("../js/city-shuttle-ferry");
const Drive = require("../js/city-shuttle-ferry-drive");
const Ride = require("../js/city-shuttle-ferry-ride");
const Sites = require("../js/city-shuttle-ferry-sites");
const Scene = require("../js/city-shuttle-scene");
const Geometry = require("../js/city-shuttle-geometry");
const Life = require("../js/city-shuttle-life");

const root = path.join(__dirname, "..");
const asset = fs.readFileSync(path.join(root, "js/city-shuttle-engine-url.js"), "utf8").match(/"([^"\n]+\.wasm)"/)[1];
const [south, north] = Sites.PASSENGER_PORTS;
const STEP = 1 / 60;

test("the player takes the public ferry's helm, yields to a waterbus and hands back the same working ferry", async () => {
  const wasm = await WebAssembly.compile(fs.readFileSync(path.join(root, asset)));
  const engine = (await WebAssembly.instantiate(wasm)).exports;
  const walking = (await WebAssembly.instantiate(wasm)).exports;
  const city = Scene.build().packed;
  const ferry = new Ferry.Controller();
  const initial = ferry.serviceAt(0);
  const drive = Drive.create(ferry);
  const ride = Ride.create(ferry);
  let now = 1;
  let placed = null;

  function loadScene(e, pieces = new Float32Array()) {
    const length = city.length + pieces.length;
    const count = length / Geometry.STRIDE;
    const ptr = e.scene_buffer(count);
    const packed = new Float32Array(e.memory.buffer, ptr, length);
    packed.set(city);
    packed.set(pieces, city.length);
    assert.equal(e.scene_commit(count), count);
  }
  loadScene(engine);

  const hooks = {
    time: () => now,
    ground: (x, z, above, depth = 2) => engine.floor_height(x, z, above, depth),
    floorMaterial: (x, z, above, depth = 2) => engine.floor_material(x, z, above, depth),
    clear: (x, y, z, radius) => engine.static_space_clear(x, y, z, radius) === 1,
    placePlayer: target => {
      assert.equal(engine.reset_player(target.x, target.y, target.z, target.yaw, target.pitch), 1);
      placed = target;
      return true;
    },
  };

  function mesh() {
    const { boat } = ferry.current;
    const b = new Geometry.Builder("river-07-proof");
    ferry.draw(b, [boat.x, boat.y + 1.7, boat.z, 0, 0], () => false, now);
    return b.finish();
  }
  function advance(flags = 0) {
    now += STEP;
    drive.update(STEP, flags, hooks);
    ferry.update(now);
  }
  function until(done, seconds, flags, inspect) {
    const maximum = now + seconds;
    while (!done()) {
      assert.ok(now < maximum, JSON.stringify({ now, vehicle: drive.vehicle(), boat: ferry.current.boat }));
      advance(flags);
      inspect?.();
    }
  }
  function runFor(seconds, flags = 0) {
    const end = now + seconds;
    until(() => now >= end, seconds + 1, flags);
  }
  function walkingThrough(port, phase, done) {
    const { packed } = mesh();
    loadScene(walking, packed);
    const boat = ferry.serviceAt(now).boat;
    const ramp = port === south ? boat.south : boat.north;
    let steppedOnPlank = false;
    let previous = drive.vehicle().passenger;
    until(done, 13, 0, () => {
      const pose = drive.vehicle()?.passenger;
      if (!pose) return;
      assert.ok(Math.hypot(pose.x - previous.x, pose.y - previous.y, pose.z - previous.z) < .068);
      for (const [x, y, z] of ferry.peopleAt(now, boat)) {
        assert.ok(Math.abs(y - pose.y) >= 1 || Math.hypot(x - pose.x, z - pose.z) > .57,
          "the player shares the gangway without clipping the two passengers");
      }
      if (pose.mode === "walk") {
        for (const height of [.35, .84, 1.49]) {
          assert.equal(walking.static_space_clear(pose.x, pose.y + height, pose.z, .24), 1,
            phase + " clips the actual hull at " + [pose.x, pose.y + height, pose.z]);
        }
        assert.ok(Math.abs(walking.floor_height(pose.x, pose.z, pose.y + .15, .25) - pose.y) < .022);
        steppedOnPlank ||= (pose.z - ramp.hinge) * ramp.side > .16 && (ramp.tip - pose.z) * ramp.side > .16;
      }
      previous = pose;
    });
    assert.ok(steppedOnPlank, phase + " uses the same working gangway");
  }

  ferry.update(now);
  const originalHull = mesh().objects.find(o => o.id.endsWith("/walkable-center-deck")).id;
  assert.equal(drive.candidate(north.crew, hooks), null);
  assert.equal(drive.candidate(south.crew, hooks)?.id, Drive.ID);
  assert.equal(drive.board(Drive.ID, south.crew, hooks), true);
  assert.equal(ferry.claim(now), null, "only one driver can control the public ferry");
  assert.equal(ride.candidate({ x: south.boarding[0], y: south.boarding[1], z: south.boarding[2], yaw: 0 }, hooks), null);
  walkingThrough(south, "boarding", () => drive.vehicle().phase === "docked");
  assert.equal(drive.vehicle().pose.z, south.bank.berth);
  advance(Drive.FLAGS.operate | Drive.FLAGS.forward);
  assert.match(drive.vehicle().detail, /等乘客/);
  until(() => drive.vehicle().phase === "casting", 26, Drive.FLAGS.forward);
  assert.ok(now >= 31.2);
  assert.equal(ferry.current.owner, "rack");
  until(() => drive.vehicle().phase === "sailing", 3, Drive.FLAGS.forward, () => {
    assert.equal(drive.vehicle().speed, 0);
    assert.equal(drive.vehicle().pose.z, south.bank.berth);
  });
  assert.equal(drive.vehicle().doors, 0);
  assert.equal(drive.leave(hooks), null);

  runFor(2.5, Drive.FLAGS.forward);
  const beforeTurn = drive.vehicle().pose;
  runFor(.65, Drive.FLAGS.forward | Drive.FLAGS.right);
  const afterTurn = drive.vehicle().pose;
  assert.ok(Math.abs(afterTurn.yaw) > .075 && Math.abs(afterTurn.x - beforeTurn.x) > .16,
    JSON.stringify({ now, beforeTurn, vehicle: drive.vehicle() }));
  const turned = mesh().objects;
  const hull = turned.find(o => o.id === originalHull);
  assert.ok(Math.abs(hull.values[0] - afterTurn.x) < .001 && Math.abs(hull.values[6] - afterTurn.yaw) < .001);
  const bowHelm = Ferry.HELMS[-1];
  const helmDesk = turned.find(o => o.id.endsWith("/helm--1-desk"));
  const deskPoint = Ferry.deckPoint(afterTurn, bowHelm.x, .953, bowHelm.z - .62);
  assert.ok(deskPoint.every((v, i) => Math.abs(v - helmDesk.values[i]) < .001));
  const rack = Ferry.deckPoint(afterTurn, Ferry.RACK.x, Ferry.RACK.y, Ferry.RACK.z);
  assert.ok(Math.abs(ferry.current.cargo.x + Sites.X - rack[0]) < .001);
  assert.ok(Math.abs(ferry.current.cargo.z - rack[2]) < .001);
  runFor(1.06, Drive.FLAGS.forward | Drive.FLAGS.left);
  runFor(.45, Drive.FLAGS.forward);
  assert.ok(Math.abs(drive.vehicle().pose.yaw) < .016);
  until(() => drive.vehicle().pose.z <= 824, 35, Drive.FLAGS.forward);
  until(() => drive.vehicle().speed < .03, 5, Drive.FLAGS.brake);
  assert.ok(Math.abs(drive.vehicle().pose.z - 811) < 8);

  let heldBus;
  until(() => {
    heldBus = ferry.river.pose(now, 0);
    const gap = Math.abs(heldBus.x - drive.vehicle().pose.x);
    return gap > 20.95 && gap < 22 && heldBus.speed < .3;
  }, 130);
  const holdAt = heldBus.x;
  runFor(1.25);
  assert.ok(Math.abs(ferry.river.pose(now, 0).x - holdAt) < .4);
  assert.ok(Math.abs(drive.vehicle().pose.x - holdAt) > 20.3);
  assert.ok(now > initial.arrival && ferry.current.owner === "rack", "cargo remains aboard after the former timetable");
  until(() => drive.vehicle().pose.z < 754, 22, Drive.FLAGS.forward);
  assert.ok(Math.abs(ferry.river.pose(now, 0).x - holdAt) > 3);
  until(() => drive.vehicle().speed < .05, 5, Drive.FLAGS.brake);

  advance(Drive.FLAGS.operate);
  assert.equal(drive.vehicle().phase, "aligning");
  until(() => drive.vehicle().phase === "berthing", 16, 0);
  assert.deepEqual([drive.vehicle().pose.x, drive.vehicle().pose.z, drive.vehicle().pose.yaw],
    [Sites.X, north.bank.berth, 0]);
  assert.equal(drive.leave(hooks), null);
  until(() => drive.vehicle().canLeave, 4, 0);
  assert.equal(drive.vehicle().pose.north.down, 1);
  until(() => drive.leave(hooks) === "pending", 25, 0);
  const exit = drive.vehicle().passenger;
  const observer = [exit.x + 5, exit.y + 4, exit.z + 9, 0, -.28];
  const world = new Life.World();
  world.ferry = ferry;
  world.time = now;
  world.update(now, hooks, observer);
  assert.equal(ferry.current.service.crew.leaving, true, "a frame without a tick still sees the change of driver");
  assert.ok(world.frame(observer, hooks.ground, 1.78, true,
    { ...exit, transport: "ferry-drive", showBody: true }, { firstPerson: false }).packed.length);
  walkingThrough(north, "disembarking", () => !drive.vehicle());
  assert.deepEqual([placed.x, placed.z], [north.crew.x, north.crew.z]);
  assert.ok(Math.abs(placed.y - north.crew.y) < .001);
  assert.equal(ferry.serviceAt(now).manual, undefined);
  assert.equal(ferry.serviceAt(now).atBank, north.bank);
  const next = ferry.serviceAt(now).departure;
  until(() => now > ferry.firstArrival() + 31.1, 35, 0);
  assert.equal(ferry.current.owner, "cafe");

  // The captain uses the opposite end of the same vessel on the return leg.
  now = next + 12.5;
  ferry.update(now);
  assert.equal(ferry.current.service.direction, 1);
  assert.ok(Math.abs(ferry.current.captain.z - ferry.current.boat.z - Ferry.HELMS[1].z) < .001);
  assert.equal(mesh().objects.find(o => o.id.endsWith("/walkable-center-deck")).id, originalHull);

  now = next + Ferry.SAIL + 2.5;
  ferry.update(now);
  assert.equal(drive.board(Drive.ID, south.crew, hooks), true);
  until(() => drive.vehicle().phase === "docked", 13, 0);
  advance(Drive.FLAGS.operate);
  until(() => drive.vehicle().phase === "sailing", 3, 0);
  runFor(8, Drive.FLAGS.forward);
  const recoveryStart = ferry.current.boat.z;
  assert.ok(recoveryStart < south.bank.berth - 30);
  drive.reset(hooks);
  assert.equal(drive.vehicle(), null);
  assert.equal(ferry.serviceAt(now).boat.z, recoveryStart);
  const recoveryDeadline = now + 58;
  let previous = recoveryStart;
  while (ferry.serviceAt(now).manual) {
    assert.ok(now < recoveryDeadline, "the unattended ferry resumes its route and docks");
    now += STEP;
    drive.background(STEP, hooks);
    ferry.update(now);
    assert.ok(Math.abs(ferry.current.boat.z - previous) < .26, "the captain resumes from the actual boat position");
    previous = ferry.current.boat.z;
  }
  assert.equal(ferry.serviceAt(now).atBank, north.bank);
  assert.equal(ferry.current.owner, "cafe");
});
