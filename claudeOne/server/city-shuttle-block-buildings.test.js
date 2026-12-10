const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Scene = require('../js/city-shuttle-scene');
const Blocks = require('../js/city-shuttle-block-buildings');

const root = path.resolve(__dirname, '..');
const wasm = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8').match(/"([^"]+\.wasm)"/)[1];

test('mid-rise blocks use distinct solid envelopes and the street recesses leave the full walks open', async (t) => {
  const scene = Scene.build();
  const { instance: { exports: e } } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, wasm)));
  const buf = e.scene_buffer(scene.objects.length);
  assert.notEqual(buf, 0);
  new Float32Array(e.memory.buffer, buf, scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length), scene.objects.length);

  const byId = new Map(scene.objects.map(item => [item.id, item.values]));
  const areas = scene.sites.filter(site => site.kind === 'infill');
  assert.equal(areas.length, 8);
  let towers = 0, airwells = 0, sawtooths = 0, displayWindows = 0;
  const crownProfiles = new Set();
  for (const area of areas) {
    const finish = Blocks.FINISHES[area.id.slice('metro/'.length)];
    assert.ok(finish, area.id);
    const geometry = scene.objects.slice(area.start, area.start + area.count);
    const walls = geometry.filter(o => /\/parcel-\d+-\d+-\d+-wall$/.test(o.id));
    const surfaces = geometry.filter(o => o.values[10] === 24 && /-walkable-slab$|-court-.*-walk-[+-]?\d$/.test(o.id));
    assert.ok(walls.length > 35 && surfaces.length > 20, area.id);
    for (const { id, values } of surfaces) {
      assert.equal(values[18], 70 + finish.age, id);
      assert.equal(values[22], finish.upkeep, id);
    }
    for (const { id, values: wall } of walls) {
      const prefix = id.slice(0, -'wall'.length);
      if (Math.floor(wall[15] / Blocks.WINDOW_FINISH_STEP) !== finish.window) {
        assert.ok(id.startsWith('metro/west-river-blocks/parcel-2-1-') && wall[4] > 6, id);
        continue;
      }
      towers++;
      const deck = byId.get(prefix + 'airwell-deck');
      const terrace = byId.get(prefix + 'terrace-body');
      const fin = byId.get(prefix + 'glazed-wing');
      const slope = byId.get(prefix + 'sawtooth-0-slope-a');
      const fold = byId.get(prefix + 'folded-curtain-wall-cap-2-0');
      assert.equal([deck, terrace, fin, slope, fold].filter(Boolean).length, 1, id);
      const fits = (x,z) => Math.abs(x-wall[0]) <= wall[3]+.22 && Math.abs(z-wall[2]) <= wall[5]+.22;
      for (const volume of [deck, terrace, fin].filter(Boolean)) {
        assert.ok(fits(volume[0]-volume[3],volume[2]-volume[5]) && fits(volume[0]+volume[3],volume[2]+volume[5]), id);
      }
      if (deck) {
        airwells++;
        const a = byId.get(prefix + 'airwell-tall-wing'), b = byId.get(prefix + 'airwell-short-wing');
        const [left, right] = a[0] < b[0] ? [a,b] : [b,a];
        const x = (left[0]+left[3]+right[0]-right[3])/2, y = deck[1]+deck[4], z = deck[2];
        assert.ok(right[0]-right[3]-(left[0]+left[3]) > 1.6, prefix + 'sealed airwell');
        assert.equal(e.static_space_clear(x,y+1.55,z,.42),1,prefix + 'closed above the deck');
        assert.ok(Math.abs(e.floor_height(x,z,y+1.55,2)-y)<.007,prefix + 'missing walkable deck');
        assert.equal(e.static_space_clear(a[0],a[1],a[2],.22),0,prefix + 'hollow wing');
      }
      if (fold) {
        crownProfiles.add(byId.get(prefix + 'recessed-screen')[1]-fold[1]);
        for (let i=0; i<8; i++) {
          const facet = byId.get(prefix + 'folded-curtain-wall-1-' + i + 'a');
          assert.equal(facet[17],1);
          for (let j=0; j<9; j+=3) assert.ok(fits(facet[j],facet[j+2]),prefix + 'oversailing a street');
        }
      }
      if (slope) {
        sawtooths++;
        const point = [0,1,2].map(i => (slope[i]+slope[i+3]+slope[i+6])/3);
        const [x,y,z] = point;
        assert.ok(fits(x,z) && Math.abs(slope[7]-slope[1])>1.6);
        assert.ok(Math.abs(e.floor_height(x,z,y+.60,1)-y)<.013,prefix + 'roof merely painted');
      }
    }
    const windows = geometry.filter(o => o.id.endsWith('-display-glass'));
    assert.ok(windows.length > 22,area.id);
    for (const { id, values: glass } of windows) {
      displayWindows++;
      const tag = id.slice(0, -'display-glass'.length);
      const back = byId.get(tag + 'display-back'), sign = byId.get(tag + 'sign');
      const [x,y,z] = glass, side = Math.sign(z-back[2]);
      const cavity = z-side*.25, pav = z+side*1.27;
      assert.equal(glass[10],16);
      assert.ok(Math.abs(z-back[2])-back[5]>.55,id+' insufficient recess');
      const headroom = y+glass[4]*.61;
      assert.equal(e.static_space_clear(x,headroom,cavity,.08),1,id+' plaster fills the window recess');
      assert.equal(e.static_space_clear(x,y,z,.08),0,id+' glass has no surface');
      assert.equal(e.static_space_clear(x,1.6,pav,.34),1,id+' obstructs the sidewalk');
      const signs = finish.window === 5 ? [43,44] : [38+finish.window];
      assert.ok(signs.includes(sign[18]),id+' borrowed the wrong street sign');
    }
  }
  assert.equal(towers,467);
  assert.ok(airwells > 75 && sawtooths === 50 && displayWindows > 280);
  const distinctCrowns = new Set([...crownProfiles].map(height => height.toFixed(2)));
  assert.equal(distinctCrowns.size,4);
  for (const spawn of Blocks.SPAWNS) {
    assert.ok(Scene.SPAWNS.some(view => view.id === spawn.id),spawn.name);
    assert.equal(e.static_space_clear(spawn.x,spawn.y,spawn.z,.42),1,spawn.name+' obstructed');
  }

  await t.test('village replacement sheets follow their load-bearing slopes', () => {
    const counts = new Map();
    const villages = ['metro/litchi-lanes', 'metro/shijing-wai', 'metro/shijing-wellback', 'metro/dieyan-lanes'];
    for (const {owner, id, values: panel} of scene.objects) {
      if (!villages.includes(owner) || !id.endsWith('-replacement-sheet')) continue;
      const sheet = byId.get(id.slice(0, -'-replacement-sheet'.length));
      assert.equal(sheet[17], 1, id);
      assert.equal(panel[17], 0, id);
      assert.equal(sheet[24], panel[24], id);
      const sin = Math.sin(sheet[24]), cos = Math.cos(sheet[24]);
      const dy = panel[1] - sheet[1], dz = panel[2] - sheet[2];
      assert.ok(Math.abs(dy*cos + dz*sin - .097) < .0001, id + ' plane separation');
      assert.ok(Math.abs(dz*cos - dy*sin) + panel[5] < sheet[5], id + ' bottom lap');
      assert.ok(Math.abs(panel[0] - sheet[0]) + panel[3] < sheet[3], id + ' side lap');
      assert.notDeepEqual(sheet.slice(7,10), panel.slice(7,10), id);
      counts.set(owner, (counts.get(owner) || 0) + 1);
    }
    assert.ok(villages.every(owner => counts.get(owner) > 40));
  });

  await t.test('the flower district has pitched market roofs and a clear gap between the apartment wings', () => {
    const block = 'metro/block-fabric-flower-west/';
    const deck = byId.get(block + 'south-transfer-deck');
    const west = byId.get(block + 'south-west-wing'), east = byId.get(block + 'south-east-wing');
    const [x,y,z] = [(west[0]+west[3]+east[0]-east[3])*.5, deck[1]+deck[4], deck[2]];
    assert.ok(east[0]-east[3] - (west[0]+west[3]) > 2);
    assert.ok(east[1]+east[4] - (west[1]+west[4]) > 7);
    assert.equal(e.static_space_clear(x,y+1.71,z,.43),1);
    assert.ok(Math.abs(e.floor_height(x,z,y+1.71,2)-y)<.008);
    for (const i of [0, 1, 2]) {
      const panel = byId.get(block + 'mart-monitor-' + i + '-fold');
      const pane = byId.get(block + 'mart-monitor-' + i + '-clerestory');
      const [cx,cy,cz] = panel;
      assert.equal(pane[10],16);
      assert.equal(e.static_space_clear(pane[0],pane[1],pane[2],.10),0);
      const low = e.floor_height(cx,cz-2.4,cy+3,7);
      const high = e.floor_height(cx,cz+2.4,cy+3,7);
      assert.ok(high-low > 1.7 && high > cy, 'monitor ' + i);
    }
  });
});
