const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Geometry = require('../js/city-shuttle-geometry.js');
const Scene = require('../js/city-shuttle-scene.js');
const Fabric = require('../js/city-shuttle-fabric.js');
const Life = require('../js/city-shuttle-life.js');
const Sites = require('../js/city-shuttle-stool-lane-sites.js');
const root = path.resolve(__dirname, '..');
const wasm = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8').match(/"([^"]+\.wasm)"/)[1];

function position(record) { return record.values.slice(0,3); }
function distance(a,b) { return Math.hypot(...a.map((v,i)=>v-b[i])); }

test('the narrow alley keeps through traffic while the same stool is fitted, tested and returned', async () => {
  const city = Scene.build();
  const {instance:{exports:e}} = await WebAssembly.instantiate(fs.readFileSync(path.join(root, wasm)));
  const pointer = e.scene_buffer(city.objects.length);
  assert.notEqual(pointer,0);
  new Float32Array(e.memory.buffer,pointer,city.packed.length).set(city.packed);
  assert.equal(e.scene_commit(city.objects.length),city.objects.length);
  const ground = (x,z,y) => e.floor_height(x,z,y,2);
  const clear = (x,y,z,r) => e.static_space_clear(x,y,z,r) === 1;
  const site = Fabric.STOOL_LANE;
  const lane = Fabric.LANES.find(row=>row.id==='shijing-wai-mill-side-alley-3-0');
  assert.ok(Math.abs(site.repair.x-site.loan.x-2.03)<.001 && lane.cross===site.loan.lane);
  for (const room of [site.loan,site.repair,...site.rooms]) {
    assert.ok(clear(...Sites.at(room,1.05,2.08,0),.42),room.name);
    const [x,,z] = Sites.at(room,1.05,2.08,0);
    assert.ok(Math.abs(ground(x,z,1)-.421)<.024);
  }
  for(const s of site.spawns) assert.ok(clear(s.x,s.y,s.z,.8),s.name);

  const world = new Life.World(), control = world.stoolLane, actor = control.runner;
  world.people=world.people.filter(person=>person.id.startsWith('shijing-wai-mill-'));
  world.routes=[];world.vehicles=[];
  const hooks={ground,clear}, camera=[lane.cross,2.16,site.loan.z,.35,0,0];
  world.update(0,hooks);
  const neighbour=world.people.find(person=>person.id==='shijing-wai-mill-stool-neighbour-0');
  const shelf=city.objects.find(o=>o.id.endsWith('/mill-parcel-3-0-0-room-stool-loan-loan-shelf-1.074'));
  assert.ok(shelf);
  const shelfTop=shelf.values[1]+shelf.values[4];
  const batten=Sites.ID+'-stool/seat-batten-0';
  const cap=Sites.ID+'-stool/brass-cap';
  function draw(time) {
    const builder=new Geometry.Builder('living'), result=control.draw(builder,camera,()=>true,time);
    return {result,frame:builder.finish()};
  }
  const part=(frame,name)=>frame.objects.find(object=>object.id==='living/'+name);
  function restingOnShelf(frame) {
    const low=part(frame,Sites.ID+'-stool/seat-batten--1').values;
    const extent=Math.abs(Math.cos(low[24]))*low[4]+Math.abs(Math.sin(low[24]))*low[5];
    assert.ok(Math.abs(low[1]-extent-shelfTop)<.018,'the folded seat reaches the same shelf');
  }
  const initial=draw(0).frame;
  restingOnShelf(initial);
  const phases=new Set(),notes=new Set();
  let carried=false,tested=false,fitted=false,finished=false,passingAt;
  for(let step=1;step<=1000;step++){
    const time=step*.05;
    world.update(time,hooks,camera);
    const {state,pose} = actor;
    phases.add(state);
    assert.ok(clear(pose.x,pose.y+1.34,pose.z,.247),state+' head intersects the real passage');
    const horizontal=Math.hypot(neighbour.pose.x-pose.x,neighbour.pose.z-pose.z);
    assert.ok(horizontal>.58,state+' pedestrian overlap');
    if(state==='yield'&&control.waited>.14&&!passingAt)passingAt=neighbour.routeTravel;
    if(state==='across' && Math.abs(pose.x-lane.cross)<.09){
      const {frame}=draw(time);
      assert.ok(control.held && control.stool.fold===1);
      assert.ok(distance(position(part(frame,batten)),[pose.x,pose.y+1.065,pose.z])<.50);
      assert.ok(frame.objects.some(o=>o.owner==='living/person-stool-lane-borrower'&&o.id.endsWith('hand-1')));
      carried=true;
    }
    if(state==='bench'){
      const {frame,result}=draw(time);
      for(const a of result.audio) if(a.id.startsWith('stool-lane-tap')) notes.add(a.id);
      if(control.fixed){
        assert.deepEqual(position(part(frame,batten)).map(v=>v.toFixed(2)),
          [control.jig.x,control.jig.y+.005,control.jig.z].map(v=>v.toFixed(2)));
        assert.ok(distance(position(part(frame,cap)),control.tray)>.55);
        fitted=true;
      }
    }
    if(state==='sit' && pose.seatBlend===1 && !tested){
      const {frame}=draw(time);
      const feet=frame.objects.filter(o=>o.id.includes('/rubber-foot-') || o.id==='living/'+cap);
      assert.equal(feet.length,4);
      for(const {values:v} of feet){
        assert.ok(Math.abs(v[1]-v[4]-ground(v[0],v[2],.76))<.009,'each foot rests on the test slab');
      }
      assert.ok(Math.abs(pose.x-control.stool.x)<.001 && Math.abs(pose.z-control.stool.z)<.001);
      assert.equal(control.stool.fold,0);
      tested=true;
    }
    if(state==='done'){
      const {frame,result}=draw(time);
      restingOnShelf(frame);
      assert.deepEqual(position(part(frame,batten)),position(part(initial,batten)));
      assert.ok(distance(position(part(frame,cap)),control.tray)>6);
      assert.equal(result.events[0].fitted,true);
      world.update(time,hooks,camera);
      assert.deepEqual(draw(time).frame.packed,frame.packed);
      finished=true;
      break;
    }
  }
  assert.ok(fitted && carried && tested && finished);
  assert.ok(passingAt>0 && neighbour.routeTravel>passingAt+5);
  assert.ok(phases.has('yield-back') && actor.travel>13);
  assert.equal(notes.size,3);
});
