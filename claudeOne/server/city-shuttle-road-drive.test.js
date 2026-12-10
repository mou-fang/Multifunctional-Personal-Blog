const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const Scene = require('../js/city-shuttle-scene.js');
const Life = require('../js/city-shuttle-life.js');
const Drive = require('../js/city-shuttle-road-drive.js');

function run(road, hooks, seconds, flags) {
  for (let i = 0; i < Math.round(seconds * 60); i++) road.update(1 / 60, flags, hooks);
  return road.vehicle();
}

test('real street vehicles use city paving, brake around traffic, and remain parked at their driven position', async () => {
  const city = Scene.build();
  const root = path.resolve(__dirname, '..');
  const asset = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8').match(/"([^"]+\.wasm)"/)[1];
  const { instance: { exports: engine } } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset)));
  const pointer = engine.scene_buffer(city.objects.length);
  new Float32Array(engine.memory.buffer, pointer, city.packed.length).set(city.packed);
  assert.equal(engine.scene_commit(city.objects.length), city.objects.length);
  const hooks = {
    ground: engine.floor_height,
    floorMaterial: engine.floor_material,
    clear: (x, y, z, radius) => engine.static_space_clear(x, y, z, radius) === 1
  };
  const record = id => Life.PARKED.find(vehicle => vehicle.id === id);
  const driver = Drive.create(null, Life.PARKED);
  const taxi = record('rain-taxi');
  const entry = {x: 8.87, y: .23, z: 112.65, yaw: -Math.PI / 2};
  assert.equal(driver.candidate({...entry, x: 14}, hooks), null);
  assert.equal(driver.candidate(entry, hooks).id, taxi.id);
  assert.equal(driver.board('rain-bus', entry, hooks), false);
  assert.equal(driver.board(taxi.id, entry, hooks), true);
  assert.equal(driver.parked(taxi, hooks.ground), null);
  assert.equal(driver.vehicle().speed, 0);
  const moving = run(driver, hooks, 2, 1);
  assert.ok(moving.pose.z < 104 && moving.speed > 8.5);
  assert.ok(Math.abs(moving.pose.y - .22) < .015);
  assert.equal(driver.leave(hooks), null);
  assert.match(driver.vehicle().notice, /停稳/);
  const stopped = run(driver, hooks, .9, 32);
  assert.equal(stopped.speed, 0);
  assert.ok(stopped.braking);
  assert.equal(driver.leave({...hooks, placePlayer: () => false}), null);
  assert.equal(driver.vehicle().id, taxi.id, 'a failed player reset preserves the occupied car');

  const blocker = stopped.pose.z - 7.9;
  const withTraffic = {...hooks, traffic: (x, z, _y, radius, exclude) => {
    assert.equal(exclude, taxi.id);
    return Math.hypot(x - 7, z - blocker) < radius + .75;
  }};
  const blocked = run(driver, withTraffic, 3, 1);
  assert.equal(blocked.speed, 0);
  assert.equal(blocked.blocked, true);
  assert.ok(blocked.pose.z > blocker + 2.5);
  const reversing = run(driver, withTraffic, 1.3, 2);
  assert.ok(reversing.speed < -3 && reversing.pose.z > blocked.pose.z + 2.1);
  assert.equal(reversing.blocked, false);
  run(driver, hooks, .8, 32);
  const turning = run(driver, hooks, 1.15, 1 | 8);
  assert.ok(turning.pose.x > 7.35, 'right steering follows the car viewpoint');
  run(driver, hooks, 1, 32);
  const parkedAt = driver.vehicle().pose;
  let placed;
  const leaving = driver.leave({...hooks, placePlayer: point => {
    placed = point;
    return engine.reset_player(point.x, point.y, point.z, point.yaw, point.pitch) === 1;
  }});
  assert.deepEqual(leaving, placed);
  assert.ok(leaving);
  assert.equal(driver.vehicle(), null);
  assert.deepEqual(driver.parked(taxi, hooks.ground).pose, parkedAt);
  assert.equal(driver.movedVehicles()[0].id, taxi.id);
  assert.equal(driver.candidate(entry, hooks), null, 'the old parking position stays empty');
  assert.equal(driver.candidate(leaving, hooks).id, taxi.id);

  for (const [id, x, y, z, minTravel] of [
    ['rain-bus', -10.24, .23, 249.4, 6],
    ['fire-tender', 1572.825, .36, -1732.4, 7],
    ['airport-tug', -2053.96, .16, 1690.35, 9],
    ['garage-middle-b', 2471.65, 4.585, 2005.04, 9]
  ]) {
    const road = Drive.create(Life.PARKED), start = {x, y, z};
    assert.equal(road.candidate(start, hooks).id, id);
    assert.ok(road.board(id, start, hooks));
    const result = run(road, hooks, 2.5, 1);
    assert.ok(result.travel > minTravel, id);
    assert.ok(Math.abs(result.pose.y - y) < .03, id + ' stays on its actual street/deck');
    run(road, hooks, 1, 32);
    assert.ok(road.leave(hooks), id);
  }
});

test('a fast car cannot sweep across a thin wall or drive onto unsupported ground', () => {
  const record = {id: 'test', x: 0, y: 0, z: 0, yaw: 0, type: 'car', paint: 'blue'};
  const start = {x: 1.84, y: 0, z: .35};
  const base = {ground: () => 0, floorMaterial: () => 11, clear: () => true};
  for (const hooks of [
    {...base, clear: (_x, _y, z, radius) => z + radius < 16.04 || z - radius > 16.10},
    {...base, floorMaterial: (_x, z) => z > 16.04 ? 3 : 11}
  ]) {
    const road = Drive.create([record]);
    assert.ok(road.board(record.id, start, hooks));
    const state = run(road, hooks, 6, 1);
    assert.ok(state.travel > 13 && state.travel < 15);
    assert.equal(state.speed, 0);
    assert.equal(state.blocked, true);
  }
});
