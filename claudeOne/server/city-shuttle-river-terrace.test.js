const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Scene = require('../js/city-shuttle-scene');
const Life = require('../js/city-shuttle-life');
const River = require('../js/city-shuttle-river-terrace');
const Lighting = require('../js/city-shuttle-lighting');

const root = path.resolve(__dirname, '..');
const asset = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8').match(/"([^"]+\.wasm)"/)[1];
function camera(spawn) { return [spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch]; }

test('the river terraces connect to the old alley and all three levels support residents', async () => {
  const scene = Scene.build();
  const { instance: { exports: e } } = await WebAssembly.instantiate(fs.readFileSync(path.join(root, asset)));
  const ptr = e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer, ptr, scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length), scene.objects.length);
  const ground = (x,z,y) => e.floor_height(x,z,y,2);
  const clear = (x,y,z,r) => e.static_space_clear(x,y,z,r)===1;
  const through = River.WALKS.find(w=>w.id.endsWith('-underpass'));
  for (let z=594.67; z<596.46; z+=.065) {
    assert.ok(Math.abs(ground(through.points[0][0],z,1.21)-River.GROUND)<.029, `alley joint at ${z}`);
  }
  const terrace = River.WALKS.find(w=>w.id.endsWith('-terrace'));
  for (let i=1; i<terrace.points.length; i++) {
    const a=terrace.points[i-1],c=terrace.points[i];
    if(a[1]===c[1])continue;
    for(let step=1; step<40; step++){
      const f=step/40, x=a[0]+(c[0]-a[0])*f,y=a[1]+(c[1]-a[1])*f;
      assert.ok(Math.abs(ground(x,a[2],y+.8)-y)<.014, `ramp support at ${x}`);
    }
  }

  const shaped = new Map();
  for (const id of Object.keys(River.RIVER_FORMS)) {
    const name=`metro/west-river-blocks/${id}-`;
    const main = scene.objects.find(o=>o.id===name+'wall').values;
    const facets = scene.objects.filter(o=>o.id.startsWith(name)&&o.values[16]===3);
    assert.ok(facets.length>=32 && facets.every(o=>o.values[17]===1));
    const vertices = facets.flatMap(o=>[o.values.slice(0,3),o.values.slice(3,6),o.values.slice(6,9)]);
    const top = Math.max(...vertices.map(v=>v[1]));
    assert.ok(top>main[1]+main[4]+8);
    for (const [x,,z] of vertices) {
      assert.ok(Math.abs(x-main[0]) <= main[3]+.26 && Math.abs(z-main[2]) <= main[5]+.26, 'terrace does not intrude on an alley');
    }
    const crown = vertices.filter(v=>Math.abs(v[1]-top)<.001);
    assert.ok(Math.max(...crown.map(v=>v[0]))-Math.min(...crown.map(v=>v[0])) < main[3]*1.91);
    const strips = scene.objects.filter(o=>o.id.startsWith(name+'strip-')&&o.values[18]===Lighting.FACADE_LENS);
    assert.ok(strips.length>=10, 'each tower has strips on its base volume, setback or angled glass and crown');
    const envelope = facets.filter(o=>o.id.startsWith(name+'folded-glass-tower')||o.id.startsWith(name+'cut-corner-top'));
    const litTop = Math.max(...envelope.flatMap(o=>[o.values[1],o.values[4],o.values[7]]));
    assert.ok(strips.every(strip=>{
      const v=strip.values;
      return v[10]===6&&v[17]===0&&v[12]<1.8&&v[23]===River.RIVER_FORMS[id].lightOrder&&
        Math.abs(v[22]+v[15]-litTop)<.001&&v[2]>main[2]&&
        scene.objects.some(o=>o.id===strip.id.replace(/-lens$/,'-case'));
    }),'lens records carry the tower timing and are mounted in non-solid housings');
    shaped.set(id,top);
  }
  assert.equal(new Set(shaped.values()).size,3);

  const world = new Life.World(), view=camera(River.SPAWNS[1]);
  world.people=world.people.filter(p=>Math.abs(p.pose.x-River.X)<120&&Math.abs(p.pose.z-River.Z)<70);
  world.vehicles=[];
  world.routes=[];
  const residents=world.people.filter(p=>p.id.startsWith(River.ID+'-'));
  assert.equal(residents.length,30);
  const washCamera=camera(River.SPAWNS.find(s=>s.id===River.ID+'-wash-station'));
  const washer=residents.find(p=>p.id===River.ID+'-wash-station-0');
  const aerator=scene.objects.find(o=>o.id===`metro/${River.ID}/wash-station-aerator`).values;
  const strainer=scene.objects.find(o=>o.id===`metro/${River.ID}/wash-station-strainer`).values;
  let washes=false,returns=false;
  const seen=new Map(residents.map(p=>[p.id,new Set()]));
  for(let i=0; i<=2150; i++){
    world.update(i/10,{ground,clear},view);
    if(washer.activity==='wash'&&!washes){
      const frame=world.frame(washCamera,ground,1.77,true);
      const stream=frame.objects.find(o=>o.id.endsWith(`/${washer.id}-tap/stream`)).values;
      assert.ok(Math.hypot(stream[0]-aerator[0],stream[2]-aerator[2])<.00001);
      assert.ok(Math.hypot(stream[0]-strainer[0],stream[2]-strainer[2])<.00001);
      assert.ok(Math.abs(stream[1]+stream[4]-(aerator[1]-aerator[4]))<.00001);
      assert.ok(frame.audio.some(a=>a.id===washer.id+'-tap'&&a.kind==='water'));
      washes=true;
    }
    if(washes&&washer.activity!=='wash'&&washer.pose.z>River.Z+12)returns=true;
    for(const p of residents){
      const v=p.pose, x=v.x-River.X,z=v.z-River.Z,visited=seen.get(p.id);
      assert.ok(Math.abs(ground(v.x,v.z,v.y+.47)-v.y)<.027, p.id+' lost its supporting floor');
      if(z< -28.3)visited.add('alley');
      if(z>31.3)visited.add('riverwalk');
      if(z>31.3&&x< -86.4)visited.add('west');
      if(z>31.3&&x>91.3)visited.add('east');
      if(v.y>River.MID-.04&&v.y<River.MID+.04)visited.add('middle');
      if(v.y>River.HIGH-.043&&x< -19.4)visited.add('high');
      if(z< -3.4&&x>18.6&&x<21.0)visited.add('cafe');
    }
  }
  function complete(route,visits){
    return [...seen].filter(([id,states])=>id.startsWith(River.ID+'-'+route+'-')&&visits.every(v=>states.has(v))).length;
  }
  assert.ok(complete('underpass',['alley','riverwalk'])>=2);
  assert.ok(complete('terrace',['west','middle'])>=5);
  assert.ok(complete('terrace',['east','middle'])>=5);
  assert.equal(complete('upper-steps',['middle','high']),2);
  assert.equal(complete('cafe-entry',['middle','cafe']),2);
  assert.ok(washes&&returns,'a resident uses the reachable basin and then returns to the walkway');

  const lookout=camera(River.SPAWNS[3]), working=camera(River.SPAWNS[4]);
  const first=world.frame(lookout,ground,1.77,true);
  world.update(218,{ground,clear},lookout);
  const second=world.frame(lookout,ground,1.77,true);
  const telescope=frame=>frame.objects.find(o=>o.id.endsWith('/silver-terraces-binoculars/front-flared-housing'));
  assert.equal(telescope(first).id,telescope(second).id);
  assert.notEqual(telescope(first).values[6],telescope(second).values[6]);
  assert.equal(second.events.find(e=>e.id===River.ID).phase,'scope');
  const cafe=world.frame(working,ground,1.77,true);
  assert.equal(cafe.events.find(e=>e.id===River.ID).phase,'work');
  assert.equal(cafe.objects.filter(o=>o.owner.endsWith('/silver-terraces-laptop')&&o.id.includes('/notebook-key-')&&!o.id.endsWith('key-tray')).length,40);
  const chains = cafe.objects.filter(o=>o.owner.endsWith('/person-silver-terraces-analyst'))
    .map(o=>o.id.match(/gold-chain-(\d+)-\d+$/)?.[1]).filter(v=>v!==undefined);
  assert.equal(new Set(chains).size,4);
  assert.ok(cafe.objects.some(o=>o.id.endsWith('/silver-terraces-polishing-cup/porcelain-body')));
});
