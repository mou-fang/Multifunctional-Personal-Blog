const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Scene=require('../js/city-shuttle-scene');
const City=require('../js/city-shuttle-city');
const Life=require('../js/city-shuttle-life');
const Zoo=require('../js/city-shuttle-zoo');
const Westland=require('../js/city-shuttle-westland');
const Foothill=require('../js/city-shuttle-foothill');

test('the cut hillside streets have supported approaches, three elevations and a reachable parcel counter',async()=>{
  const scene=Scene.build();
  const root=path.resolve(__dirname,'..');
  const asset=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const pointer=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,pointer,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const ground=(x,z,y)=>e.floor_height(x,z,y,2);
  const clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
  const cityTrail=Zoo.PATHS.find(route=>route.id==='westland-entry');
  const access=Zoo.WALKS.find(route=>route.id===Foothill.ID+'-gateway');
  assert.ok(cityTrail.points.includes(access.points[0]),'the new street starts on a real point of the existing public approach');
  const pieces=scene.objects.filter(o=>o.owner===`metro/${Foothill.ID}`);
  assert.equal(pieces.filter(o=>o.id.endsWith('-housing-upper')).length,9);
  assert.equal(pieces.filter(o=>o.id.endsWith('-front-wall-core')).length,3);
  for(const shelf of Westland.FOOTHILL.shelves){
    assert.ok(Math.abs(ground(shelf.x,-1010,shelf.y+.55)-shelf.y)<.03);
    assert.equal(City.district(shelf.x,-1010),'青岬坡脚里');
  }
  const ridge=Westland.heightAt(-2696,-1024);
  const cut=Westland.heightAt(-2686,-1024);
  assert.ok(ridge-cut>1.8,'the upper settlement steps down from the existing uphill rock');
  assert.ok(Math.abs(ground(-2686,-1024,cut+.18)-cut)<.015,'the earth collision mesh uses the same excavated elevation');

  for(const passage of Scene.PASSAGES.filter(p=>p.id.startsWith(Foothill.ID))){
    for(let index=1;index<passage.points.length;index++){
      const a=passage.points[index-1],b=passage.points[index];
      const samples=Math.ceil(Math.hypot(...b.map((value,i)=>value-a[i]))/.23);
      for(let i=0;i<=samples;i++){
        const [x,y,z]=a.map((value,j)=>value+(b[j]-value)*i/samples);
        assert.ok(clear(x,y,z,.8),passage.id+' blocks the camera');
        assert.ok(clear(x,y-.68,z,.42),passage.id+' blocks an adult resident');
        assert.ok(Math.abs(ground(x,z,y-.96)-(y-1.72))<.19,passage.id+' loses foot support');
      }
    }
  }

  const world=new Life.World();
  world.people=world.people.filter(p=>p.id.startsWith(Foothill.ID)||p.id.startsWith(cityTrail.id));
  world.vehicles=[];
  world.routes=[];
  const residents=world.people.filter(p=>p.id.startsWith(Foothill.ID));
  const walkers=residents.filter(p=>p.id.includes('-cross-level-'));
  const parcelResident=residents.find(p=>p.id===Foothill.ID+'-parcel-stop-0');
  assert.equal(residents.length,19);
  const limits=new Map(walkers.map(person=>[person.id,[Infinity,-Infinity]]));
  const counter=pieces.find(o=>o.id.endsWith('/middle-frontage-0-counter')).values;
  let parcelStops=0,wasCollecting=false;
  for(let frame=0;frame<=2900;frame++){
    world.update(frame*.1,{ground,clear});
    for(const person of walkers){
      const range=limits.get(person.id);
      range[0]=Math.min(range[0],person.pose.y);
      range[1]=Math.max(range[1],person.pose.y);
    }
    const collecting=parcelResident.activity==='collect';
    if(collecting){
      if(!wasCollecting)parcelStops++;
      const {x,y,z}=parcelResident.pose;
      assert.ok(Math.abs(y-Westland.FOOTHILL.shelves[1].y)<.06);
      assert.ok(Math.hypot(x-counter[0],z-counter[2])<2.1,'the resident comes inside the bay near its physical counter');
    }
    wasCollecting=collecting;
  }
  assert.ok(residents.every(p=>p.routeTravel>12),'each new resident makes progress on their assigned corridor');
  assert.ok([...limits.values()].some(([low,high])=>low<1.72&&high>6.28),'a resident passes between the lowest and uppermost terraces');
  assert.ok(parcelStops>=2,'the resident returns to the parcel bay on later rounds');
});
