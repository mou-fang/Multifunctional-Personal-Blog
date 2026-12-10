const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Fabric = require("../js/city-shuttle-fabric");
const Scene = require("../js/city-shuttle-scene");
const Life = require("../js/city-shuttle-life");

const hall = Fabric.MENDING_HALL;
const files = path.resolve(__dirname, "..");
const asset = fs.readFileSync(path.join(files, "js/city-shuttle-engine-url.js"), "utf8").match(/"([^"]+\.wasm)"/)[1];

function state(engine) {
  return new Float32Array(engine.memory.buffer, engine.state_ptr(), 8);
}

function walk(engine, points) {
  const [x, y, z] = points[0];
  const dt = 1 / 60;
  assert.equal(engine.reset_player(x, y, z, Math.PI, 0), 1);
  const body = state(engine);
  let highest = body[1];
  for (const [index, [targetX, targetY, targetZ]] of points.slice(1).entries()) {
    let left = 1800;
    while (Math.hypot(targetX - body[0], targetZ - body[2]) > .065 && left-- > 0) {
      const facing = Math.atan2(targetX - body[0], body[2] - targetZ);
      const turn = Math.atan2(Math.sin(facing - body[3]), Math.cos(facing - body[3]));
      engine.player_tick(dt, 1, turn / (dt * 1.7), 0);
      highest = Math.max(highest, body[1]);
    }
    assert.ok(left > 0, `body stuck at ${Array.from(body.slice(0, 3))} before ${[targetX, targetY, targetZ]}`);
    // At the foot of a staircase the support disk can still touch the last two treads.
    const tolerance = index === points.length - 2 ? .05 : .27;
    assert.ok(Math.abs(body[1] - targetY) < tolerance, `wrong surface at ${[targetX, targetY, targetZ]}: ${body[1]}`);
  }
  return highest;
}

test("the mending hall joins both streets at ground level and over its two stairs", async () => {
  const { instance } = await WebAssembly.instantiate(fs.readFileSync(path.join(files, asset)));
  const engine = instance.exports;
  const scene = Scene.build();
  const { packed } = scene;
  const pointer = engine.scene_buffer(scene.objects.length);
  new Float32Array(engine.memory.buffer, pointer, packed.length).set(packed);
  assert.equal(engine.scene_commit(scene.objects.length), scene.objects.length);

  const spawn = Scene.PLAYER_SPAWNS.find(point => point.id === hall.id);
  assert.ok(spawn && spawn.x === hall.spawn.x && spawn.z === hall.spawn.z && Math.abs(spawn.y - hall.spawn.y) < .001);
  assert.ok(Life.WALK_PATHS.some(route => route.id === hall.upperRoute.id && route.followTreads));
  const lowest = hall.route.points[0][1];
  const upperFloor = Math.max(...hall.upperRoute.points.map(point => point[1]));
  assert.ok(upperFloor - lowest > 2.5);
  for (const direction of [points => points, points => points.slice().reverse()]) {
    assert.ok(walk(engine, direction(hall.route.points)) < lowest + .15);
    assert.ok(walk(engine, direction(hall.upperRoute.points)) >= upperFloor - .05);
  }

  // The roll is placed on a solid counter, while the visitor stands on the same floor as the player.
  const [cx, cy, cz] = hall.life.counter;
  assert.ok(Math.abs(engine.floor_height(cx, cz, cy + .03, .14) - cy) < .025);
  for (const [px, py, pz] of hall.life.approach.concat(hall.life.depart)) {
    assert.ok(Math.abs(engine.floor_height(px, pz, py + .16, .27) - py) < .12);
    for (const height of [.35, .95, 1.55]) assert.equal(engine.static_space_clear(px, py + height, pz, .24), 1);
  }

  const world = new Life.World();
  const hooks = {
    ground: (x, z, above) => engine.floor_height(x, z, above, 2),
    clear: (x, y, z, radius) => engine.static_space_clear(x, y, z, radius) === 1,
  };
  world.preparePeople(hooks);
  const resident = world.people.find(person => person.path?.id === hall.upperRoute.id);
  assert.ok(resident);
  world.people = world.people.filter(person => Math.hypot(person.pose.x - spawn.x, person.pose.z - spawn.z) < 85);
  const observer = [cx, cy + 1, cz];
  let north = Infinity;
  let south = -Infinity;
  let high = 0;
  for (let tick = 0; tick < 1800; tick++) {
    world.time += .067;
    world.passageLife.update(.067, observer, hooks.ground);
    world.walk(.067, hooks, observer);
    north = Math.min(north, resident.pose.z);
    south = Math.max(south, resident.pose.z);
    high = Math.max(high, resident.pose.y);
  }
  assert.ok(north < hall.route.points[0][2] + .18, "the resident descends all the way to the north market");
  assert.ok(south > hall.route.points.at(-1)[2] - .18, "the resident descends all the way to the south alley");
  assert.ok(high > upperFloor - .04, "the resident walks on the same upper landing");
});
