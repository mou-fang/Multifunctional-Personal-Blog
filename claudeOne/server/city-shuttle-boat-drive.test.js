const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Scene = require('../js/city-shuttle-scene.js');
const Geometry = require('../js/city-shuttle-geometry.js');
const Life = require('../js/city-shuttle-life.js');
const Transit = require('../js/city-shuttle-transit.js');
const Boat = require('../js/city-shuttle-boat-drive.js');

test('the launch boards beside the riverwalk and crosses to a physical berth on the opposite bank', async () => {
  const city = Scene.build();
  assert.ok(Scene.PLAYER_SPAWNS.some(spawn => spawn.id === Boat.SPAWN.id));
  assert.ok(Boat.DOCKS.every(dock => city.sites.some(site => site.id === 'metro/' + dock.id)));
  const root = path.resolve(__dirname, '..');
  const asset = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8').match(/"([^"]+\.wasm)"/)[1];
  const {instance: {exports: engine}} = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset)));
  const pointer = engine.scene_buffer(city.objects.length);
  new Float32Array(engine.memory.buffer, pointer, city.packed.length).set(city.packed);
  assert.equal(engine.scene_commit(city.objects.length), city.objects.length);

  let time = 0;
  const hooks = {
    time: () => time,
    ground: engine.floor_height,
    clear: (x, y, z, r) => engine.static_space_clear(x, y, z, r) === 1
  };
  const [south, north] = Boat.DOCKS;
  const start = Scene.PLAYER_SPAWNS.find(spawn => spawn.id === Boat.SPAWN.id);
  for (const dock of Boat.DOCKS) {
    const side = Math.sign(dock.z - dock.inner);
    const x = start.x - 1.75;
    for (let z = dock.inner; (dock.z - z) * side >= 0; z += side * .23) {
      const y = hooks.ground(x, z, 1.13, 2);
      assert.ok(y >= .145 && y <= .40, 'the sloped connection has continuous physical paving');
      assert.ok(hooks.clear(x, y + .80, z, .29));
    }
  }
  const boat = Boat.create(new Life.World());
  assert.equal(boat.candidate({...start, z: start.z + 5}, hooks), null);
  assert.equal(boat.candidate(start, hooks).id, Boat.ID);
  assert.equal(boat.board(Boat.ID, start, hooks), true);
  assert.equal(boat.vehicle().kind, 'boat');
  for (let i = 0; i < 470; i++) {
    boat.update(1 / 60, 1, hooks);
    time += 1 / 60;
  }
  const middle = boat.vehicle();
  assert.ok(middle.pose.z < .5 * (south.z + north.z) + 110 && middle.speed > 9);
  assert.equal(boat.leave(hooks), null);
  assert.match(boat.vehicle().notice, /停稳/);
  const builder = new Geometry.Builder('living');
  const inView = [middle.pose.x, middle.pose.y + 2, middle.pose.z, 0, 0];
  const draw = Transit.draw(builder, time, inView, {boat, firstPerson: true});
  const live = builder.finish();
  assert.ok(live.objects.some(part => part.id.startsWith('living/' + Boat.ID + '/wake-')));
  assert.ok(!live.objects.some(part => part.id === 'living/' + Boat.ID + '/driver-head'));
  assert.equal(draw.audio.filter(source => source.id === Boat.ID).length, 1);

  let braking = false;
  while (time < 55) {
    const current = boat.vehicle();
    if (current.pose.z <= north.z + .58) braking = true;
    const flags = braking ? 32 : current.pose.z > north.z + 16 ? 1 : 1 | 128;
    boat.update(1 / 60, flags, hooks);
    time += 1 / 60;
    if (braking && boat.vehicle().speed === 0) break;
  }
  const docked = boat.vehicle();
  assert.ok(docked.canLeave && Math.abs(docked.pose.z - north.z) < 1.3);
  assert.equal(boat.leave({...hooks, placePlayer: () => false}), null);
  assert.ok(boat.vehicle());
  const exited = boat.leave({...hooks, placePlayer: point => engine.reset_player(point.x, point.y, point.z, point.yaw, point.pitch) === 1});
  assert.ok(exited);
  assert.ok(Math.abs(exited.y - .16) < .015 && Math.abs(exited.z - north.z) < 1.3);
  assert.equal(boat.vehicle(), null);
  assert.equal(boat.candidate(exited, hooks).id, Boat.ID);
  assert.equal(boat.candidate(start, hooks), null, 'the launch now remains at the other bank');

  const boundary = Boat.create();
  assert.ok(boundary.board(Boat.ID, start, hooks));
  for (let i = 0; i < 800; i++) boundary.update(1 / 60, 2, hooks);
  const edge = boundary.vehicle();
  assert.ok(edge.blocked && edge.speed === 0);
  assert.ok(edge.pose.z > 1000 && edge.pose.z < 1024);
  assert.equal(boundary.leave(hooks), null);
  assert.match(boundary.vehicle().notice, /木栈桥/);
});
