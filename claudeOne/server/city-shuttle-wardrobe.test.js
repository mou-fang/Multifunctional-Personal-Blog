const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Scene = require('../js/city-shuttle-scene');
const Life = require('../js/city-shuttle-life');
const Actors = require('../js/city-shuttle-actors');
const Visits = require('../js/city-shuttle-street-visits');

const root = path.resolve(__dirname, '..');
const wasm = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8').match(/"([^"]+\.wasm)"/)[1];

test('district clothing varies ordinary adults while named routes retain their people', () => {
  const world = new Life.World();
  const grouped = new Map(Object.entries({
    'east-river-blocks':'office','north-courts':'civic','port-mixed':'port',
    'west-river-blocks':'river','oldtown-courts':'market'
  }));
  for (const [area, role] of grouped) {
    const residents = world.people.filter(person => person.id.startsWith(area+'-'));
    const dressed = residents.filter(person => person.profile.wardrobe === role);
    assert.ok(dressed.length > 160 && dressed.length/residents.length > .85, area);
    const fabrics = new Set(dressed.map(person => person.profile.cloth.join('/')));
    assert.ok(fabrics.size >= 2,area+' reuses a single cloth');
    const colours = new Set(dressed.map(person => person.profile.top.join('/')));
    assert.ok(colours.size > 20,area+' repeats one uniform');
    const widths = new Set(dressed.map(person => person.profile.bodyWidth));
    assert.ok(widths.size > 10,area+' repeats one silhouette');
    for (const person of dressed) {
      assert.equal(person.profile.height,Actors.PROFILES.find(profile=>profile.id===person.profile.id).height);
    }
  }
  const authored = Life.WALK_PATHS.find(walk => !walk.wardrobe && walk.profiles && walk.id.startsWith('shijing-'));
  assert.ok(authored);
  const original = world.people.find(person => person.id===authored.id+'-0');
  assert.equal(original.profile.wardrobe,undefined);
  assert.equal(original.profile.skin,Actors.PROFILES[authored.profiles[0]].skin);
});

test('the same visitors step off per-area sidewalks, read the actual displays and resume their rounds', async () => {
  const scene = Scene.build();
  const { instance: { exports: e } } = await WebAssembly.instantiate(fs.readFileSync(path.join(root,wasm)));
  const ptr = e.scene_buffer(scene.objects.length);
  assert.notEqual(ptr,0);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const ground = (x,z,y) => e.floor_height(x,z,y,2);
  const hooks = {ground,clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const world = new Life.World();
  world.update(0,hooks);
  world.people = world.people.filter(p => Visits.WINDOWS.some(s=>Math.hypot(p.pose.x-s.at[0],p.pose.z-s.at[2])<28));
  world.vehicles = []; world.routes = [];
  const visitors = Visits.WINDOWS.map((site,i) => {
    const id = site.id+'-window-visitor-0',person=world.people.find(p=>p.id===id), view=Visits.SPAWNS[i];
    const display=scene.objects.find(object=>object.id===site.display);
    assert.ok(display && Math.abs(display.values[0]-site.at[0])<.001 && Math.abs(display.values[2]-site.at[2])<.001);
    const signs={office:45,river:46,civic:47};
    if (signs[site.wear.role]) {
      const directory=scene.objects.find(o=>o.id===site.display.replace(/display-glass$/,'directory'));
      assert.equal(directory?.values[10],20);
      assert.equal(directory.values[18],signs[site.wear.role]);
    }
    assert.equal(hooks.clear(view.x,view.y,view.z,.42),true,site.title);
    assert.ok(Scene.SPAWNS.some(s=>s.id===view.id));
    assert.equal(person.profile.wardrobe,site.wear.role);
    return {person,site,camera:[view.x,view.y,view.z,view.yaw,view.pitch,0],arrivals:0,released:false,lower:0,raised:0};
  });
  const capture = (visit) => {
    const frame=world.frame(visit.camera,ground,1.78,true),owner='living/person-'+visit.person.id;
    const index=frame.objects.findIndex(o=>o.owner===owner&&o.id.endsWith('wardrobe-inspect-item'));
    assert.ok(index>=0,owner+' lacks the actual phone or paper');
    const pose=frame.people.find(p=>p.accessories.includes(index));
    assert.ok(pose?.grounded && pose.cloth.length===2,owner+' loses the prop in the original mesh');
    const item=frame.objects[index];
    const print=frame.objects.find(o=>o.owner===owner&&o.id.endsWith('wardrobe-inspect-ink-1'));
    const yaw=item.values[6],pitch=item.values[24];
    const facing=[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
    assert.ok(facing.reduce((sum,axis,i)=>sum+axis*(print.values[i]-item.values[i]),0)>.004,
      owner+' looks at the back of the phone or paper');
    const hands=pose.joints.slice(33,36);
    assert.ok(Math.hypot(...hands.map((value,i)=>value-item.values[i]))<.075,owner+' separates the hand from its prop');
    const left=pose.joints.slice(21,24);
    const carries=frame.objects.filter(o=>o.owner===owner&&/(?:case|tote|tin|folio)-body$/.test(o.id));
    assert.equal(carries.length,1);
    assert.ok(Math.hypot(...left.map((value,i)=>value-carries[0].values[i]))<.30);
    assert.ok(frame.events.some(ev=>ev.id===visit.person.id&&ev.phase==='browse'));
    if(visit.site.wear.chains){
      assert.equal(frame.objects.filter(o=>o.owner===owner&&/gold-pendant-[0-3]$/.test(o.id)).length,4);
      assert.ok(pose.accessories.some(i=>frame.objects[i].id.endsWith('cat-tail-tip')));
    }
    return item.values[1];
  };
  for (let tick=1;tick<=620;tick++) {
    world.update(tick/10,hooks);
    for (const visit of visitors) {
      const p=visit.person,reading=p.activity==='browse';
      if(reading&&!visit.reading)visit.arrivals++;
      if(!reading&&visit.reading)visit.released=true;
      visit.reading=reading;
      if(!reading)continue;
      const [x,y,z]=visit.site.at;
      assert.ok(Math.abs(p.pose.x-x)<.06&&Math.abs(p.pose.z-z-.93)<.02);
      assert.ok(Math.abs(ground(p.pose.x,p.pose.z,p.pose.y+.8)-y)<.024);
      assert.ok(Math.cos(p.yaw)<-.99&&p.movingSpeed===0);
      const progress=1-p.waiting/p.path.visit.seconds;
      if(visit.lower===0&&progress<.08)visit.lower=capture(visit);
      if(visit.raised===0&&progress>.41)visit.raised=capture(visit);
    }
  }
  for(const visit of visitors) {
    assert.ok(visit.arrivals>=2&&visit.released&&visit.person.routeTravel>25,visit.site.id+' did not reuse its path');
    assert.ok(visit.raised-visit.lower>.32,visit.site.id+' does not raise the list or phone');
  }
});
