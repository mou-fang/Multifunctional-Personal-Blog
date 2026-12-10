const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Scene = require("../js/city-shuttle-scene.js");
const Life = require("../js/city-shuttle-life.js");
const Geometry = require("../js/city-shuttle-geometry.js");
const Litchi = require("../js/city-shuttle-litchi.js");
const Court = require("../js/city-shuttle-litchi-court.js");

test("the market bridge has two usable stairwells and the same bouquet travels by the working hoist", async () => {
  const city = Scene.build();
  const root = path.resolve(__dirname, "..");
  const asset = fs.readFileSync(path.join(root, "js/city-shuttle-engine-url.js"), "utf8").match(/"([^"]+\.wasm)"/)[1];
  const { exports: engine } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset))).then(result => result.instance);
  const pointer = engine.scene_buffer(city.objects.length);
  assert.notEqual(pointer, 0);
  new Float32Array(engine.memory.buffer, pointer, city.packed.length).set(city.packed);
  assert.equal(engine.scene_commit(city.objects.length), city.objects.length);
  const ground = (x, z, above) => engine.floor_height(x, z, above, 2);
  const clear = (x, y, z, radius) => engine.static_space_clear(x, y, z, radius) === 1;
  const access = Litchi.COURT_WALK;
  assert.equal(Litchi.LANES.find(lane => lane.id === "litchi-lanes-side-alley-0-4-5").width, 2.27);
  for (const spawn of Litchi.SPAWNS.filter(spawn => spawn.id.startsWith(Court.ID))) {
    assert.ok(clear(spawn.x, spawn.y, spawn.z, .8), spawn.name);
  }
  // Check the crossed route against each actual tread and the flight's larger collider.
  for (let i = 1; i < access.points.length; i++) {
    const a = access.points[i-1], b = access.points[i], steps = Math.ceil(Math.hypot(b[0]-a[0], b[2]-a[2]) / .23);
    for (let k = 0; k <= steps; k++) {
      const [x,y,z] = a.map((v,j) => v+(b[j]-v)*k/steps);
      const floor = ground(x, z, y+.45);
      assert.ok(Math.abs(floor-y)<.205, "there is a physical supporting tread");
      assert.ok(clear(x, floor+.85, z, .36), "pedestrian clearance at " + [x,floor,z].join(", "));
      assert.ok(clear(x, y+1.72, z, .8), "flight clearance at " + [x,y,z].join(", "));
    }
  }
  const B = Court.BASKET;
  for (let y = B.low+.04; y < B.high+.363; y += .09) {
    for (const x of [B.x-.337, B.x+.337]) {
      for (const z of [B.z-.247, B.z+.247]) {
        assert.ok(clear(...Court.point(x,y,z),.021), "the opening clears the basket at " + y);
      }
    }
  }
  for (let x = -6; x <= 6; x += .25) {
    assert.ok(clear(...Court.point(x,2.13,.32),.8), "the market remains open beneath the bridge");
  }

  const world = new Life.World(), hoist = world.litchiHoist;
  world.routes = [];
  world.vehicles = [];
  const [siteX,,siteZ] = Court.point(0,0,0);
  world.people = world.people.filter(person => person.id.startsWith("litchi-hoist-") ||
    (Math.hypot(person.pose.x-siteX,person.pose.z-siteZ)<19 && person.id.startsWith("litchi-lanes")));
  const resident = world.people.find(person => person.id === access.id + "-0");
  const hooks = { ground, clear };
  const market = Court.point(3,2.16,0), landing = Court.point(.6,9.45,-.2);
  const parts = (time, camera = market) => {
    const builder = new Geometry.Builder("living");
    const outcome = hoist.draw(builder, camera, () => true, time);
    const frame = builder.finish();
    return { ...frame, event: outcome.events[0] };
  };
  const find = (frame, name) => frame.objects.find(record => record.id === "living/" + Court.ID + "-" + name);
  world.update(.10, hooks, [0,10,0,0,0]);
  assert.equal(hoist.started, false, "the near-market scene waits for a visitor");
  let overlane = false, farExit = false, nearExit = false;
  const phases = new Set(), frameByPhase = new Map();
  for (let step=2; step<=1100; step++) {
    const time = step*.10;
    const camera = step<160 ? market : landing;
    world.update(time, hooks, camera);
    phases.add(hoist.phase);
    if (!frameByPhase.has(hoist.phase)) frameByPhase.set(hoist.phase,parts(time,camera));
    const p = resident.pose, active = hoist.operator.pose;
    if (p.y>7.6 && Math.abs(p.z-siteZ)<1.2) overlane = true;
    if (p.y<.65 && p.z>siteZ+7.7 && p.x<siteX-2.4) farExit = true;
    if (p.y<.65 && p.z>siteZ-1.90 && p.z<siteZ+.0) nearExit = true;
    assert.ok(clear(active.x,active.y+1.49,active.z,.23), "the carrier clears both doors");
    assert.ok(clear(p.x,p.y+.90,p.z,.348), "the resident stays clear on the stairs");
    if (time>11 && time<11.15) {
      assert.ok(hoist.basketY>B.low+2.9 && hoist.basketY<B.high);
      assert.ok(Math.abs(hoist.bundle[1]-hoist.basketY-.05)<.006);
      const before=parts(time);
      world.update(time,hooks,landing);
      assert.deepEqual(parts(time).packed,before.packed);
    }
  }
  assert.ok(overlane && nearExit && farExit, "one resident walks through both street entrances and the bridge");
  assert.deepEqual([...phases], ["ready","load","lift","take","carry","set","done"]);
  for (const [phase,frame] of frameByPhase) {
    assert.equal(frame.event.phase,phase);
    assert.equal(frame.objects.filter(record => record.id.endsWith("/folded-leaf-0")).length,1);
    assert.ok(find(frame,"lift/lifting-rope"));
  }
  const final = parts(world.time,landing);
  const basket = find(final,"lift/basket-base"), shelf = Court.point(...Court.SHELF);
  assert.ok(Math.abs(basket.values[1]-basket.values[4]-B.low)<.001,"the empty basket returns to its lower position");
  assert.deepEqual(hoist.bundle,shelf);
  assert.ok(Math.abs(ground(shelf[0],shelf[2],shelf[1]+.07)-shelf[1])<.002, "the bundle rests on the actual tea table");
});
