const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Ferry = require("../js/city-shuttle-ferry");
const Ride = require("../js/city-shuttle-ferry-ride");
const Sites = require("../js/city-shuttle-ferry-sites");
const Scene = require("../js/city-shuttle-scene");
const Geometry = require("../js/city-shuttle-geometry");

const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "js/city-shuttle-engine-url.js"), "utf8");
const asset = source.match(/"([^"\n]+\.wasm)"/)[1];
const [south, north] = Sites.PASSENGER_PORTS;
const actor = ([x, y, z]) => ({x, y, z, yaw: 0});

test("the player walks the real ferry ramps, rides the same hull and reaches both docks", async () => {
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset)));
  const e = instance.exports;
  const city = Scene.build().packed;
  const ferry = new Ferry.Controller();
  const ride = Ride.create(ferry);
  const step = 1 / 60;
  let now = 0;
  let placed = null;
  let rejectOnce = false;
  let placementFailed = false;
  const hooks = {
    time: () => now,
    ground: (x, z, above, depth) => e.floor_height(x, z, above, depth),
    floorMaterial: (x, z, above, depth) => e.floor_material(x, z, above, depth),
    clear: (x, y, z, radius) => e.static_space_clear(x, y, z, radius) === 1,
    placePlayer: target => {
      if (rejectOnce) {
        rejectOnce = false;
        placementFailed = true;
        return false;
      }
      assert.equal(e.reset_player(target.x, target.y, target.z, target.yaw, target.pitch), 1,
        "the walk-off endpoint accepts the real on-foot capsule");
      placed = target;
      return true;
    },
  };
  function installHull() {
    ferry.update(now);
    const { boat } = ferry.current;
    const b = new Geometry.Builder("ferry-ride-proof");
    ferry.draw(b, [boat.x, boat.y + 1.7, boat.z, 0, 0], () => false, now);
    const hull = b.finish().packed;
    const count = (city.length + hull.length) / Geometry.STRIDE;
    const ptr = e.scene_buffer(count);
    const packed = new Float32Array(e.memory.buffer, ptr, city.length + hull.length);
    packed.set(city);
    packed.set(hull, city.length);
    assert.equal(e.scene_commit(count), count);
  }
  function at(time) {
    now = time;
    ride.update(step, 0, hooks);
    return ferry.serviceAt(now);
  }
  function walkUntil(done, phase, bank) {
    const start = now;
    let walkedOnRamp = false;
    let previous = ride.vehicle().passenger;
    const boat = ferry.serviceAt(now).boat;
    const ramp = bank === south.bank ? boat.south : boat.north;
    while (!done()) {
      now += step;
      assert.ok(now - start < 12, `${phase} failed to finish`);
      ride.update(step, 0, hooks);
      const p = ride.vehicle()?.passenger;
      if (!p) continue;
      assert.ok(Math.hypot(p.x - previous.x, p.y - previous.y, p.z - previous.z) < .065, "the body moves continuously");
      for (const [x, y, z] of ferry.peopleAt(now, boat)) {
        assert.ok(Math.abs(y - p.y) >= 1 || Math.hypot(x - p.x, z - p.z) > .49, `${phase} yields to the residents`);
      }
      if (p.mode === "walk") {
        for (const h of [.35, .84, 1.49]) assert.ok(hooks.clear(p.x, p.y + h, p.z, .24),
          `${phase} clips the hull at ${[p.x, p.y, p.z, h].join(", ")}`);
        assert.ok(Math.abs(hooks.ground(p.x, p.z, p.y + .15, .25) - p.y) < .022,
          `${phase} loses support at ${[p.x, p.y, p.z].join(", ")}`);
        walkedOnRamp ||= (p.z - ramp.hinge) * ramp.side > .15 && (ramp.tip - p.z) * ramp.side > .15;
      }
      previous = p;
    }
    assert.ok(walkedOnRamp, `${phase} uses the actual gangway`);
  }

  const initial = at(1);
  installHull();
  assert.ok(ride.status(south.spawn, hooks).detail.includes("跳板已放下"));
  assert.equal(ride.candidate(north.spawn, hooks), null);
  assert.equal(ride.candidate(actor([Sites.X, Sites.DECK + 1, south.boarding[2]]), hooks), null);
  assert.equal(ride.candidate(actor([Sites.X, Sites.DECK, south.bank.edge - .27]), hooks), null);
  assert.equal(ride.board("other-vehicle", actor(south.boarding), hooks), false);
  at(8.25);
  assert.equal(ride.candidate(actor(south.boarding), hooks), null, "let the approaching resident use the gangway first");
  assert.match(ride.status(actor(south.boarding), hooks).detail, /乘客先通过/);
  at(initial.openUntil - 1);
  assert.equal(ride.candidate(actor(south.boarding), hooks), null, "do not start a walk with a closing ramp");
  assert.match(ride.status(south.spawn, hooks).detail, /下一班/);
  at(2);
  const player = actor([south.boarding[0] - .33, south.boarding[1], south.boarding[2] + .50]);
  assert.equal(ride.candidate(player, hooks).id, Ride.ID);
  assert.equal(ride.board(Ride.ID, player, hooks), true);
  assert.equal(ride.vehicle().passenger.x, player.x);
  assert.equal(ride.vehicle().passenger.z, player.z);
  assert.equal(ride.leave(hooks), null, "cannot disembark while crossing the ramp to board");
  walkUntil(() => ride.vehicle().passenger.mode === "sit", "boarding south", south.bank);

  var underway = at(initial.departure + 15.7);
  var onboard = ride.vehicle();
  assert.equal(onboard.phase, "crossing");
  assert.equal(onboard.direction, -1);
  assert.equal(onboard.passenger.seatBlend, 1);
  assert.ok(Math.abs(onboard.passenger.y - underway.boat.y) < 1e-9);
  assert.ok(Math.abs(onboard.passenger.z - underway.boat.z + 1.73) < 1e-9);
  assert.equal(onboard.canLeave, false);
  assert.equal(ride.leave(hooks), null);
  ride.update(0, 15, hooks);
  assert.deepEqual(ride.vehicle().passenger, onboard.passenger, "pause and movement keys leave the rider attached");

  const openedNorth = at(initial.arrival + .7);
  assert.equal(ride.vehicle().canLeave, false);
  at(openedNorth.openFrom + .08);
  installHull();
  assert.equal(ride.vehicle().canLeave, true);
  rejectOnce = true;
  assert.equal(ride.leave(hooks), "pending");
  walkUntil(() => placementFailed, "exit north", north.bank);
  assert.equal(ride.vehicle().phase, "leaving", "failed placement keeps the visible passenger managed");
  now += step;
  ride.update(step, 0, hooks);
  assert.equal(ride.vehicle(), null);
  assert.equal(placed.z, north.boarding[2]);
  assert.equal(placed.yaw, 0);

  assert.equal(ride.board(Ride.ID, placed, hooks), true);
  walkUntil(() => ride.vehicle().passenger.mode === "sit", "boarding north", north.bank);
  underway = at(openedNorth.departure + 13.1);
  onboard = ride.vehicle();
  assert.equal(onboard.direction, 1);
  assert.equal(onboard.nextStation, south.bank.name);
  assert.equal(onboard.pose.z, underway.boat.z);
  const openedSouth = at(openedNorth.arrival + .7);
  at(openedSouth.openFrom + .08);
  installHull();
  assert.equal(ride.leave(hooks), "pending");
  walkUntil(() => !ride.vehicle(), "exit south", south.bank);
  assert.equal(placed.z, south.boarding[2]);
  assert.equal(placed.yaw, Math.PI);
  ride.reset();
  assert.equal(ride.vehicle(), null);
});
