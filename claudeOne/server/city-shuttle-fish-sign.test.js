const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Scene=require('../js/city-shuttle-scene.js');
const Geometry=require('../js/city-shuttle-geometry.js');
const Life=require('../js/city-shuttle-life.js');
const Fish=require('../js/city-shuttle-fish-sign.js');

const root=path.resolve(__dirname,'..');
const asset=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];

test('the middle market sign folds, travels to its wall hooks, and opens while the pedestrian lane remains connected',async()=>{
  const city=Scene.build();
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const ptr=e.scene_buffer(city.objects.length);
  assert.ok(ptr);
  new Float32Array(e.memory.buffer,ptr,city.packed.length).set(city.packed);
  assert.equal(e.scene_commit(city.objects.length),city.objects.length);
  const ground=(x,z,y)=>e.floor_height(x,z,y,2);
  const clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;

  for(const view of Fish.SPAWNS){
    assert.ok(Scene.SPAWNS.some(spawn=>spawn.id===view.id));
    assert.ok(clear(view.x,view.y,view.z,.8),view.name);
  }
  for(let x=663;x<679;x+=.18){
    assert.ok(clear(x,4.04,1695.55,.8),'the adjacent through lane remains available');
    assert.ok(Math.abs(ground(x,1695.55,Fish.FLOOR+.34)-Fish.FLOOR)<.04);
  }

  const view=Fish.SPAWNS[1],camera=[view.x,view.y,view.z,view.yaw,view.pitch];
  const cityLife=new Life.World(),scene=cityLife.fishSign;
  cityLife.people=cityLife.people.filter(p=>p.pose.x>646&&p.pose.x<696&&p.pose.z>1681&&p.pose.z<1710);
  cityLife.vehicles=[];
  cityLife.routes=[];
  const hooks={ground,clear},phases=new Set(),drawings=new Map();
  for(let tick=0;tick<=430;tick++){
    const time=tick*.1;
    cityLife.update(time,hooks,camera);
    phases.add(scene.phase);
    for(const actor of scene.people){
      const p=actor.pose;
      assert.ok(clear(p.x,p.y+.67,p.z,.34)&&clear(p.x,p.y+1.53,p.z,.22),actor.id+' on '+time+'s');
      assert.ok(Math.abs(ground(p.x,p.z,p.y+.50)-p.y)<.085,actor.id+' stays on the actual pavement or mounting step');
    }
    if([0,66,99,145,220,245,272,315,430].includes(tick)){
      const b=new Geometry.Builder('living'),state=scene.draw(b,camera,()=>true);
      assert.equal(state.events[0].phase,scene.phase);
      assert.equal(state.visiblePeople,3);
      drawings.set(tick,{state,parts:b.finish().objects,fish:{...scene.fish},cart:{...scene.cart}});
    }
  }
  assert.deepEqual([...phases],['delivery','rattle','fold','position','mount','unfold','clear','done']);
  function finWidth(tick){
    const z=drawings.get(tick).parts.filter(p=>p.id.includes('/hinged-fin-')).flatMap(p=>[p.values[2],p.values[5],p.values[8]]);
    return Math.max(...z)-Math.min(...z);
  }
  assert.ok(finWidth(145)<finWidth(0)*.78,'the two fins actually reduce the cargo width');
  assert.ok(finWidth(315)>finWidth(145)*1.21,'the fitted sign opens again');
  assert.ok(drawings.get(66).state.audio.some(source=>source.id===Fish.ID+'-fin-knock'&&source.oneShot));
  assert.ok(drawings.get(272).state.audio.some(source=>source.id===Fish.ID+'-hook-seat'&&source.oneShot));
  assert.ok(drawings.get(220).fish.x-drawings.get(0).fish.x>10.5);
  assert.ok(drawings.get(245).fish.y>drawings.get(220).fish.y+.50,'the same sign leaves the vehicle cradle');
  const final=drawings.get(430);
  assert.deepEqual(final.fish,drawings.get(315).fish);
  assert.ok(final.fish.x-final.cart.x>9.2,'the cart clears the storefront');
  const hanger=city.objects.find(part=>part.id==='metro/'+Fish.ID+'/steel-hanger-1').values;
  const eye=final.parts.find(part=>part.id==='living/'+Fish.ID+'-panel/load-eye-1-1').values;
  assert.ok(Math.hypot(hanger[0]-eye[0],hanger[1]-eye[1],hanger[2]-eye[2])<.09,'the load eye sits over its preinstalled hook');
  const before=cityLife.frame(camera,ground,1.77,true);
  cityLife.update(cityLife.time,hooks,camera);
  const paused=cityLife.frame(camera,ground,1.77,true);
  assert.equal(paused.events.find(event=>event.id===Fish.ID).phase,'done');
  assert.deepEqual(paused.objects.filter(part=>part.id.includes(Fish.ID)),before.objects.filter(part=>part.id.includes(Fish.ID)));
});
