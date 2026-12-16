const assert = require('node:assert/strict');
const test = require('node:test');
const Afterhours = require('../js/city-shuttle-afterhours.js');
const Districts = require('../js/city-shuttle-districts.js');
const Scene = require('../js/city-shuttle-scene.js');
const Blocks = require('../js/city-shuttle-block-buildings.js');
const Show = require('../js/city-shuttle-finance-show.js');

test('façade prosperity: lazy cell cache, independent builds and safe fallback', () => {
  const calls = [];
  const sample = Afterhours.sampler({at(x, z) {
    calls.push([x, z]);
    return {prosperityScore: x < 0 ? -.04 : x > 31 ? 1.34 : .62};
  }});
  assert.equal(sample(-.2, 6), 0);
  assert.equal(sample(-29, 11), 0);
  assert.equal(sample(0, 0), .62);
  assert.equal(sample(31.1, 31.9), .62);
  assert.equal(sample(32, 0), 1);
  assert.equal(calls.length, 3, 'one lookup per occupied 32 m cell');
  assert.equal(Afterhours.sampler()(0, 0), .55);
  assert.equal(Afterhours.sampler({at: () => ({prosperityScore: NaN})})(0, 0), .55);
});

test('the media façades, deep windows and relay use authored scene envelopes in distinct districts', () => {
  const scene = Scene.build();
  const score = Afterhours.sampler(Districts);
  const volumes = new Map();
  const districts = new Set();
  const screens = new Set();
  const sources = [0, 0, 0, 0];
  const officeBlocks = new Set();
  for (const {id, values: v} of scene.objects) {
    const mat = v[v[16] === 3 ? 12 : 10];
    if (mat === Show.MATERIAL) {
      assert.equal(v[17], 1, 'no floating screen in front of a real tower');
      screens.add(id.includes('landmark-pingan') ? 'centre' : id.includes('chamfered-financial-') ? 'west' : 'east');
    }
    if (mat === 21 && v[16] !== 3 && v[18] >= 61 && v[18] <= 64) {
      const tag = v[18], effect = [], saved = v.slice();
      Afterhours.emit(effect, v, 0);
      assert.deepEqual(v, saved, 'GPU derivatives must leave collision data alone');
      assert.equal(effect.length, 26);
      assert.equal(effect[17], 0);
      assert.equal(effect[10], Afterhours.EFFECT);
      assert.ok(effect.every(Number.isFinite));
      if (tag < 63) {
        assert.match(id, /litchi-lanes.*-ac-unit-/);
        assert.ok((effect[0] - v[0]) * (tag === 61 ? -1 : 1) > v[3], 'drain clears the wall');
        assert.ok(effect[1] - effect[4] > .36 && effect[1] + effect[4] < v[1] - v[4]);
      } else {
        assert.match(id, /-lid-[01]$/);
        assert.ok(effect[1] - effect[4] > v[1] + v[4] && effect[1] + effect[4] < v[1] + .85,
          'vapour stays between the lid and extraction hood');
      }
      sources[tag - 61]++;
    }
    if (mat !== 30) continue;
    const finish = Math.floor(v[15] / Blocks.WINDOW_FINISH_STEP);
    volumes.set(finish, (volumes.get(finish) || 0) + 1);
    districts.add(score(v[0], v[2]));
    if (finish === 1 && v[1] + v[4] > 38) officeBlocks.add(id.split('/').slice(0, 2).join('/'));
  }
  assert.deepEqual([...volumes.keys()].sort(), [0, 1, 2, 3, 4, 5]);
  assert.ok(volumes.get(0) > 2000 && volumes.get(1) > 100 && volumes.get(4) > 60);
  assert.ok(districts.has(.1) && districts.has(.95));
  assert.deepEqual([...officeBlocks].sort(), ['metro/east-river-blocks', 'metro/financial-south-blocks']);
  assert.equal(screens.size, 3);
  assert.ok(sources[0] >= 170 && sources[0] === sources[1]);
  assert.ok(sources[2] > 60 && sources[3] > 60);
  assert.equal(Afterhours.SHOW_SECONDS, 66);
});
