const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Scene = require('../js/city-shuttle-scene.js');
const Show = require('../js/city-shuttle-finance-show.js');

test('the finance promenade joins both pedestrian surfaces and looks at three real media façades', async () => {
  const city = Scene.build();
  const view = Scene.SPAWNS.find(spawn => spawn.id === Show.ID);
  assert.deepEqual(view, Show.SPAWN);
  const glassPanels = city.objects.filter(({values}) => values[values[16] === 3 ? 12 : 10] === Show.MATERIAL);
  for (const surface of ['tapered-tower-', 'chamfered-financial-', 'east-offset-office', 'east-offset-top']) {
    const panels = glassPanels.filter(p => p.id.split('/').at(-1).startsWith(surface));
    assert.ok(panels.length > 0, surface);
    assert.ok(panels.every(({values}) => values[17] === 1), surface + ' remains a physical façade');
  }

  const root = path.resolve(__dirname, '..');
  const asset = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8').match(/"([^"]+\.wasm)"/)[1];
  const {instance: {exports: engine}} = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset)));
  const ptr = engine.scene_buffer(city.objects.length);
  new Float32Array(engine.memory.buffer, ptr, city.packed.length).set(city.packed);
  assert.equal(engine.scene_commit(city.objects.length), city.objects.length);
  const clear = (x, y, z, radius) => engine.static_space_clear(x, y, z, radius) === 1;
  const ground = (x, z) => engine.floor_height(x, z, 1.2, 2);
  for (let x = 1059; x <= 1161; x += .8) {
    assert.ok(clear(x, view.y, view.z, .8));
    assert.ok(Math.abs(ground(x, view.z) - .374) < .015);
  }
  for (let z = -396; z <= -370; z += .24) {
    assert.ok(clear(view.x, view.y, z, .8));
    assert.ok(Math.abs(ground(view.x, z) - ground(view.x, z + .24)) < .13, 'walkable paving between street and square');
  }
  for (const target of [[1002,125,-566],[1150,355,-822],[1210,115,-545]]) {
    for (let distance = .02; distance < .95; distance += .017) {
      const ray = [view.x, view.y, view.z].map((start, i) => start + (target[i] - start) * distance);
      assert.ok(clear(...ray, .35), 'the promenade sees each tower above the adjacent podiums');
    }
  }
});
