const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Ferry = require('../js/city-shuttle-ferry');
const Sites = require('../js/city-shuttle-ferry-sites');
const Transit = require('../js/city-shuttle-transit');
const Geometry = require('../js/city-shuttle-geometry');
const Life = require('../js/city-shuttle-life');
const Scene = require('../js/city-shuttle-scene');

const root = path.resolve(__dirname, '..');
const asset = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8').match(/"([^"]+\.wasm)"/)[1];
const landings = [Sites.SOUTH, Sites.NORTH];
const asCamera = spawn => [spawn.x, spawn.y, spawn.z, spawn.yaw, spawn.pitch];

function commit(e, frame, dynamic) {
  const count = frame.packed.length / Geometry.STRIDE;
  const offset = dynamic ? e.dynamic_buffer(count) : e.scene_buffer(count);
  assert.ok(offset);
  new Float32Array(e.memory.buffer, offset, frame.packed.length).set(frame.packed);
  assert.equal(dynamic ? e.dynamic_commit(count) : e.scene_commit(count), count);
}

function bySuffix(frame, tail) {
  return frame.objects.find(o => o.id.endsWith('/' + tail));
}

function followsFloor(e, pose, boat) {
  const x = Sites.X + pose.x;
  assert.ok(e.static_space_clear(x, pose.y + .68, pose.z, .333), `blocked at ${pose.x}, ${pose.z}`);
  const ground = e.floor_height(x, pose.z, pose.y + .40, 1.60);
  if (Number.isFinite(ground) && Math.abs(ground - pose.y) < .022) return;
  if (Math.abs(pose.z - boat.z) <= Ferry.HALF + .001) {
    assert.ok(Math.abs(pose.x) < 2.52 && Math.abs(pose.y - boat.y) < .001);
    return;
  }
  const ramp = pose.z < boat.z ? boat.north : boat.south;
  assert.ok(ramp.down > .998 && Math.abs(pose.x) < .94 && Math.abs(pose.z - ramp.hinge) <= Ferry.RAMP);
}

test('short crossing delivers one real crate across two connected walk-on landings', async () => {
  const scene = Scene.build();
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset)));
  const e = instance.exports;
  commit(e, scene, false);
  const ground = (x, z, y) => e.floor_height(x, z, y, 2);
  const clear = (x, y, z, r) => e.static_space_clear(x, y, z, r) === 1;
  for (const bank of landings) {
    assert.ok(scene.sites.some(site => site.id === 'metro/' + bank.id));
    for (const f of [.15, .50, .88]) {
      const z = bank.shore + f * (bank.apron - bank.shore);
      assert.ok(Math.abs(ground(Sites.X, z, 1.5) - (.37 + f * (Sites.DECK - .37))) < .013);
    }
    const surface = scene.objects.find(o => o.id === `metro/${bank.id}/delivery-worktop`);
    assert.ok(Math.abs(surface.values[1] + surface.values[4] - bank.counter.y) < .001);
  }

  const world = new Life.World();
  world.people = world.people.filter(p => landings.some(bank => p.id.startsWith(bank.id + '-walk-')));
  world.vehicles = [];
  world.routes = [];
  assert.equal(world.people.length, 6);
  const arrive = world.ferry.depart + Ferry.SAIL;
  const phases = new Set();
  let smallestGap = Infinity;
  for (let i = 0; i <= 1010; i++) {
    const t = i / 10;
    const camera = t < 31 ? asCamera(Sites.SPAWNS[0]) : t < arrive ? [0, 120, 0] : asCamera(Sites.SPAWNS[4]);
    world.update(t, { ground, clear }, camera);
    const s = world.ferry.current;
    phases.add(s.phase);
    followsFloor(e, s.courier, s.boat);
    followsFloor(e, s.passenger, s.boat);
    smallestGap = Math.min(smallestGap, Math.hypot(s.courier.x - s.passenger.x, s.courier.z - s.passenger.z));
    if (s.boat.speed > .02) {
      assert.equal(s.boat.south.down, 0);
      assert.equal(s.boat.north.down, 0);
      assert.equal(s.owner, 'rack');
      assert.equal(s.courier.seatBlend, 1);
      assert.equal(s.passenger.seatBlend, 1);
      assert.ok(Math.abs(s.cargo.y - s.boat.y - Ferry.RACK.y) < .001);
      assert.ok(Math.abs(s.cargo.z - s.boat.z - Ferry.RACK.z) < .001);
    }
  }
  assert.ok(smallestGap > .96, `walkers come within ${smallestGap} metres of each other`);
  assert.ok(world.people.every(p => !p.hidden));
  assert.deepEqual([...phases], ['loading','boarding','seating','casting','crossing','docking','ashore','receiving','delivered']);

  const playback = new Life.World();
  playback.people = [];
  playback.vehicles = [];
  playback.routes = [];
  const shots = [[0,0,'stand'],[17.4,1,'courier'],[28,1,'rack'],[49,2,'rack'],[arrive+3.8,3,'rack'],[100,4,'cafe']];
  let crateId;
  for (const [t, i, owner] of shots) {
    const camera = asCamera(Sites.SPAWNS[i]);
    playback.update(t, { ground, clear }, camera);
    const frame = playback.frame(camera, ground, 1.75, true);
    const s = playback.ferry.current;
    const event = frame.events.find(v => v.id === Sites.ID);
    const allCrates = frame.objects.filter(o => o.id.endsWith('/crate-bottom'));
    assert.equal(event.owner, owner);
    assert.equal(allCrates.length, 1);
    const [crate] = allCrates;
    crateId ||= crate.id;
    assert.equal(crate.id, crateId);
    assert.ok(Math.abs(crate.values[0] - Sites.X - s.cargo.x) < .001);
    assert.ok(Math.abs(crate.values[1] - crate.values[4] - s.cargo.y) < .001);
    assert.ok(Math.abs(crate.values[2] - s.cargo.z) < .001);
    assert.ok(frame.metrics.boats >= 4);
    assert.ok(frame.people.some(p => Math.hypot(p.joints[0] - Sites.X - s.courier.x, p.joints[2] - s.courier.z) < .015),
      'the courier is submitted to the original renderer at the actor pose');
    if (owner === 'rack') {
      const rack = bySuffix(frame, 'cargo-rack-top');
      assert.ok(Math.abs(rack.values[1] + rack.values[4] - s.cargo.y) < .001);
    }
    if (i === 2) {
      assert.ok(frame.objects.some(o => o.id.includes('/wake-')));
      assert.ok(frame.audio.some(a => a.id === Sites.ID + '-motor' && a.speed > 0));
      commit(e, frame, true);
      assert.equal(e.is_space_clear(Sites.X, s.boat.y + .73, s.boat.south.hinge - .26, .35), 0, 'raised ramp closes the boarding gate');
    }
    if (i === 1 && owner === 'courier' || i === 3) {
      const bank = i === 1 ? Sites.SOUTH : Sites.NORTH;
      const ramp = i === 1 ? s.boat.south : s.boat.north;
      assert.equal(ramp.down, 1);
      assert.ok((ramp.tip - bank.edge) * ramp.side > .65);
      assert.equal(ramp.tipY, Sites.DECK);
      const slab = bySuffix(frame, 'plated-ramp-' + ramp.side);
      assert.ok(slab.values[17] === 1 && slab.values[24] === 0);
      assert.ok(Math.abs(slab.values[1] + slab.values[4] - Sites.DECK) < .001);
      commit(e, frame, true);
      for (let z = s.boat.z + ramp.side * 5.3; (z - bank.edge) * ramp.side < 1.6; z += ramp.side * .075) {
        assert.equal(e.is_space_clear(Sites.X, 2.62, z, .79), 1, `open passage at ${bank.id} ${z}`);
      }
    }
  }
  assert.equal(playback.ferry.current.cargo.y, Sites.NORTH.counter.y);
});

test('a busy along-river lane delays castoff until the short ferry has space', () => {
  const desired = 65;
  const ferry = new Ferry.Controller(desired);
  assert.equal(Ferry.crossingClear(desired), false);
  assert.ok(ferry.depart > desired && ferry.depart < desired + 15);
  ferry.update(desired);
  assert.equal(ferry.current.phase, 'waiting');
  assert.equal(ferry.current.boat.south.down, 1);
  assert.equal(ferry.current.boat.z, Sites.SOUTH.berth);
  ferry.update(ferry.depart - .15);
  assert.equal(ferry.current.phase, 'casting');
  assert.equal(ferry.current.boat.south.down, 0);
  for (let dt = .05; dt < Ferry.SAIL; dt += .05) {
    const t = ferry.depart + dt;
    ferry.update(t);
    const short = ferry.current.boat;
    for (const [offset, z] of Transit.FERRY_SERVICES) {
      const long = Transit.ferryPose(t, offset, z);
      assert.ok(Math.abs(short.x - long.x) > 24 || Math.abs(short.z - long.z) > 15);
    }
  }
  ferry.update(ferry.depart + Ferry.SAIL + 3);
  assert.equal(ferry.current.boat.z, Sites.NORTH.berth);
  assert.equal(ferry.current.boat.north.down, 1);
});

test('the wake remains drawable throughout acceleration and deceleration', () => {
  const ferry = new Ferry.Controller();
  const camera = asCamera(Sites.SPAWNS[2]);
  let wakeFrames = 0;
  for (let i = 0; i <= Ferry.SAIL * 100; i++) {
    const t = ferry.depart + i / 100;
    ferry.update(t);
    const b = new Geometry.Builder('short-crossing');
    ferry.draw(b, camera, () => false, t);
    if (b.objects.some(o => o.id.includes('/wake-'))) wakeFrames++;
  }
  assert.ok(wakeFrames > Ferry.SAIL * 90);
});

test('the same ferry serves both docks and keeps its first delivery on the north shore', () => {
  const ferry = new Ferry.Controller();
  const first = ferry.serviceAt(0);
  assert.equal(first.departure, ferry.depart);
  assert.equal(first.atBank, Sites.SOUTH);
  assert.equal(first.destination, Sites.NORTH);
  assert.equal(first.open, true);

  ferry.update(17);
  assert.deepEqual(ferry.peopleAt(17), ['courier', 'passenger'].map(key => {
    const person = ferry.current[key];
    return [Sites.X + person.x, person.y, person.z];
  }));

  ferry.update(first.arrival + 33);
  const delivered = ferry.current;
  assert.equal(delivered.owner, 'cafe');
  assert.deepEqual(ferry.peopleAt(first.arrival + 33), []);

  let service = first;
  let hullId;
  for (let leg = 0; leg < 8; leg++) {
    const direction = leg % 2 === 0 ? -1 : 1;
    const bank = direction < 0 ? Sites.SOUTH : Sites.NORTH;
    const opposite = direction < 0 ? Sites.NORTH : Sites.SOUTH;
    const ramp = direction < 0 ? 'south' : 'north';
    const closedRamp = direction < 0 ? 'north' : 'south';
    assert.equal(service.atBank, bank);
    assert.equal(service.destination, opposite);
    assert.equal(service.direction, direction);
    assert.ok(service.openUntil - service.openFrom > 20);

    const flat = ferry.serviceAt(service.openFrom + .01);
    assert.equal(flat.open, true);
    assert.equal(flat.boat.z, bank.berth);
    assert.equal(flat.boat[ramp].down, 1);
    assert.equal(flat.boat[closedRamp].down, 0);
    assert.equal(flat.boat[ramp].tipY, Sites.DECK);
    assert.ok((flat.boat[ramp].tip - bank.edge) * -direction > .65);

    const casting = ferry.serviceAt(service.openUntil + .40);
    assert.equal(casting.phase, 'casting');
    assert.equal(casting.open, false);
    assert.equal(casting.boat.z, bank.berth);
    assert.ok(casting.boat[ramp].down > 0 && casting.boat[ramp].down < 1);
    assert.ok(Ferry.crossingClear(service.departure, direction));

    for (let sample = 0; sample < Ferry.SAIL * 5; sample++) {
      const t = service.departure + sample / 5;
      const crossing = ferry.serviceAt(t);
      assert.equal(crossing.atBank, null);
      assert.equal(crossing.destination, opposite);
      assert.equal(crossing.open, false);
      assert.equal(crossing.boat.south.down, 0);
      assert.equal(crossing.boat.north.down, 0);
      for (const [offset, z] of Transit.FERRY_SERVICES) {
        const waterBus = Transit.ferryPose(t, offset, z);
        assert.ok(Math.abs(crossing.boat.x - waterBus.x) > 24 || Math.abs(crossing.boat.z - waterBus.z) > 15);
      }
    }

    const midpoint = service.departure + Ferry.SAIL / 2;
    ferry.update(midpoint);
    const {boat} = ferry.current;
    const b = new Geometry.Builder('short-crossing');
    ferry.draw(b, [boat.x, boat.y + 4, boat.z + 8], () => false, midpoint);
    const hull = bySuffix(b, 'walkable-center-deck');
    hullId ||= hull.id;
    assert.equal(hull.id, hullId);
    assert.equal(hull.values[2], boat.z);
    const wake = b.objects.filter(o => o.id.includes('/wake-'));
    assert.ok(wake.length > 0);
    assert.ok(wake.every(part => [2, 5, 8].every(i => (part.values[i] - boat.z) * direction < 0)));
    const helm = Ferry.HELMS[direction];
    assert.ok(Math.abs(ferry.current.captain.x - helm.x) < .001);
    assert.ok(Math.abs(ferry.current.captain.z - boat.z - helm.z) < .001);
    assert.equal(ferry.current.captain.yaw, helm.yaw);
    if (leg > 0) {
      assert.equal(ferry.current.owner, 'cafe');
      for (const key of ['cargo', 'courier', 'passenger', 'barista']) {
        assert.deepEqual(ferry.current[key], delivered[key]);
      }
    }

    service = ferry.serviceAt(service.arrival);
    assert.equal(service.atBank, opposite);
    assert.equal(service.boat.z, opposite.berth);
    assert.equal(service.phase, 'docking');
    assert.equal(service.open, false);
    assert.equal(service.boat.south.down, 0);
    assert.equal(service.boat.north.down, 0);
  }

  const late = 3 * 3600 + 13.75;
  const direct = new Ferry.Controller().serviceAt(late);
  for (let t = 0; t < late; t += 13.25) ferry.serviceAt(t);
  assert.deepEqual(ferry.serviceAt(late), direct);
  assert.deepEqual(ferry.serviceAt(0), first, 'earlier times resolve to the same crossing after later visits');
});
