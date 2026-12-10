const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Scene = require('../js/city-shuttle-scene');
const Fabric = require('../js/city-shuttle-fabric');
const Life = require('../js/city-shuttle-life');
const Sites = require('../js/city-shuttle-mill-sites');

const site = Fabric.MILL;
const root = path.resolve(__dirname, '..');
const asset = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8').match(/"([^"]+\.wasm)"/)[1];
const camera = ({x,y,z,yaw,pitch}) => [x,y,z,yaw,pitch];

test('residents use all three doors and the loft while the mill keeps serving real customers', async () => {
  const scene = Scene.build();
  const { instance: { exports: e } } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset)));
  const ptr = e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer, ptr, scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length), scene.objects.length);
  const ground = (x,z,y) => e.floor_height(x,z,y,2);
  const clear = (x,y,z,r) => e.static_space_clear(x,y,z,r) === 1;
  assert.ok(Math.abs(site.side.width - 1.92) < .001);

  const world = new Life.World();
  world.vehicles = [];
  world.routes = [];
  world.people = world.people.filter(p => Math.hypot(p.pose.x-site.x-5,p.pose.z-site.z-8) < 49);
  const newPeople = world.people.filter(p => p.id.startsWith(site.id + '-'));
  assert.equal(newPeople.length, 6);
  assert.equal(world.mill.customer.profile.jewelry, 3);
  const takeout = new Map();
  const passages = new Map(newPeople.map(p => [p.id, {north:false, south:false, east:false, upper:false, bottom:false}]));
  let samePackageId, lastOrder = 0;
  const millPositions = [];
  for (let i=0; i<=1450; i++) {
    const t = i/10;
    const view = i%300<150 ? camera(site.spawns[3]) : camera(site.spawns[1]);
    world.update(t, {ground,clear}, view);
    for (const p of newPeople) {
      const v = p.pose, x = v.x-site.x, z = v.z-site.z, seen = passages.get(p.id);
      assert.ok(Math.abs(ground(v.x,v.z,v.y+.50)-v.y) < .024, `${p.id} foot height at ${t}`);
      if(z< -2.11) seen.north=true;
      if(z>site.d+1.38) seen.south=true;
      if(x>site.w+.53) seen.east=true;
      if(v.y>3.19 && z<8.10) seen.upper=true;
      if(v.y<.54 && x>3.52 && z>19.20) seen.bottom=true;
    }

    const {load,owner,age} = world.mill.current;
    const order = world.mill.orders;
    if (order !== lastOrder) {
      assert.ok(world.mill.customer.activity === 'buy' && world.mill.customer.waiting > 0);
      assert.equal(order, lastOrder+1);
      lastOrder = order;
    }
    if(i===0 || i===12 || load && (age>=0&&age<.11 || age>=3.4&&age<3.51)) {
      const frame = world.frame(view, ground, 1.75, true);
      const cartons = frame.objects.filter(o => o.id.endsWith('/' + site.id + '-paper-bowl/base'));
      const event = frame.events.find(ev => ev.id === site.id);
      assert.equal(event.orders, order);
      assert.equal(cartons.length, load?1:0);
      if (load) {
        const [paper] = cartons;
        const [x,y,z,,halfHeight] = paper.values;
        samePackageId ||= paper.id;
        assert.equal(paper.id, samePackageId);
        assert.ok(Math.hypot(x-load.x,z-load.z) < .001);
        assert.ok(Math.abs(y-halfHeight-load.y) < .001);
        if(owner==='counter') assert.ok(Math.abs(load.y-Sites.COUNTER.y)<.002);
        if(owner==='customer') {
          const v=world.mill.customer.pose;
          assert.ok(Math.abs(Math.hypot(load.x-v.x,load.z-v.z)-.438)<.001);
        }
        const owners=takeout.get(order)||new Set();owners.add(owner);takeout.set(order,owners);
      }
      if(i<13){
        const handle=frame.objects.find(o=>o.id.endsWith('/crank-wooden-grip'));
        const millers=frame.objects.filter(o=>o.owner.endsWith('/person-'+site.id+'-miller'));
        assert.ok(handle && millers.length>15);
        millPositions.push(handle.values.slice(0,3));
      }
    }
  }
  assert.ok(lastOrder>=2);
  assert.ok([...takeout.values()].filter(s=>s.has('counter')&&s.has('customer')).length>=2);
  assert.notDeepEqual(...millPositions);
  const main = [...passages].filter(([id])=>id.includes('-through-')).map(([,visits])=>visits);
  assert.ok(main.filter(v=>v.north&&v.south).length>=2, JSON.stringify(main));
  const side = passages.get(site.id+'-side-0');
  const clerk = passages.get(site.id+'-loft-clerk-0');
  assert.ok(side.east&&side.north, JSON.stringify(side));
  assert.ok(clerk.upper&&clerk.bottom, JSON.stringify(clerk));
  const at=world.mill.current;
  world.update(world.time, {ground,clear}, camera(site.spawns[3]));
  assert.equal(world.mill.current, at);
});
