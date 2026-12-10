const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Scene=require('../js/city-shuttle-scene');
const Life=require('../js/city-shuttle-life');
const Zoo=require('../js/city-shuttle-zoo');
const Mountain=require('../js/city-shuttle-mountain-village');
const Geometry=require('../js/city-shuttle-geometry');
const Harvest=require('../js/city-shuttle-apiary-errand');
const Work=require('../js/city-shuttle-apiary-work');

test('the hillside hamlet has supported terraces, intact clear paths, and a repeating apiary visit',async()=>{
  const scene=Scene.build();
  const root=path.resolve(__dirname,'..');
  const asset=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const pointer=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,pointer,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const ground=(x,z,y)=>e.floor_height(x,z,y,2);
  const clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
  const pieces=scene.objects.filter(o=>o.owner===`metro/${Mountain.ID}`);
  const garden=pieces.filter(o=>o.id.endsWith('-earth-fill'));
  assert.equal(garden.length,6);
  assert.equal(new Set(garden.map(({values:v})=>v[1]+v[4])).size,6);
  assert.equal(pieces.filter(o=>o.id.includes('-brood-box')).length,5);
  const topStep=pieces.find(o=>o.id.endsWith('/short-stone-stair-9')).values;
  assert.ok(Math.abs(ground(topStep[0],topStep[2],topStep[1]+topStep[4]+.43)-Mountain.LEVELS[4].y)<.03);

  const pathWalk=Zoo.WALKS.find(w=>w.id===Mountain.ID+'-field-ascent');
  assert.ok(Zoo.PATHS.find(r=>r.id==='westland-ridge-trail').points.includes(pathWalk.points[0]),'the village starts on the existing public trail');
  for(const passage of Zoo.PASSAGES.filter(p=>p.id.startsWith(Mountain.ID))){
    for(let i=1;i<passage.points.length;i++){
      const a=passage.points[i-1],b=passage.points[i],steps=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.19);
      for(let j=0;j<=steps;j++){
        const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*j/steps);
        assert.ok(clear(x,y,z,.80),`${passage.id} blocks the flight camera`);
        assert.ok(clear(x,y-.68,z,.42),`${passage.id} blocks an adult`);
        assert.ok(Math.abs(ground(x,z,y-.98)-(y-1.78))<.13,`${passage.id} loses foot support`);
      }
    }
  }

  const world=new Life.World();
  world.people=world.people.filter(person=>person.id.startsWith(Mountain.ID));
  world.vehicles=[];
  world.routes=[];
  const keeper=world.people.find(person=>person.id===Mountain.ID+'-beekeeper-0');
  const tray=pieces.find(o=>o.id.endsWith('/apiary-tray-pull')).values;
  assert.ok(!keeper.profile.child);
  const visitors=world.people.filter(person=>person.id.startsWith(pathWalk.id));
  const coverage=new Map(visitors.map(person=>[person.id,{min:Infinity,max:-Infinity}]));
  const visits=[];
  let collecting=false;
  for(let i=0;i<=1550;i++){
    world.update(i/10,{ground,clear});
    for(const person of visitors){
      const entry=coverage.get(person.id);
      entry.min=Math.min(entry.min,person.pose.y);
      entry.max=Math.max(entry.max,person.pose.y);
    }
    if(keeper.activity==='collect'){
      if(!collecting)visits.push(i/10);
      assert.ok(Math.abs(keeper.pose.y-Mountain.LEVELS[5].y)<.06);
      assert.ok(Math.hypot(keeper.pose.x-tray[0],keeper.pose.z-tray[2])<.37,'the inspection tray is within reach');
      collecting=true;
    }else collecting=false;
  }
  assert.ok(visits.length>=2,'the keeper returns to the hive on a later circuit');
  assert.ok([...coverage.values()].some(({min,max})=>min<8.4&&max>17.5),'a resident travels between the trail and top terraces');
});

test('the honey frame follows both hands, drives the extractor and fills the same jar before sealing',()=>{
  const camera=[Harvest.EXTRACTOR.x,Harvest.EXTRACTOR.y+1.64,Harvest.EXTRACTOR.z-2,0,0];
  function render(phase,elapsed=0,player){
    const builder=new Geometry.Builder('living');
    const draw=Work.draw(builder,camera,()=>true,{phase,elapsed},player,15+elapsed);
    return {...builder.finish(),...draw};
  }
  const pieces=(frame,tag)=>frame.objects.filter(object=>object.id.endsWith('/'+tag));
  const part=(frame,tag)=>{
    const matches=pieces(frame,tag);
    assert.equal(matches.length,1,tag);
    return matches[0].values;
  };
  const rack=render('collect');
  const player={x:Harvest.PICKUP.x-.55,y:Harvest.PICKUP.y,z:Harvest.PICKUP.z+1,yaw:.3,bodyYaw:.3,carry:Harvest.CARRY_ID};
  const carrying=render('carry',1,player),grips=Work.carryHands(player),load=Work.carryPose(player);
  assert.notDeepEqual(part(rack,'wax-core').slice(0,3),part(carrying,'wax-core').slice(0,3));
  assert.deepEqual(part(carrying,'wax-core').slice(0,3),[load.x,load.y,load.z]);
  assert.equal(grips.length,2);
  assert.equal(grips[0][2],grips[1][2]);

  const rotationA=render('spin',1.3),rotationB=render('spin',2.1);
  assert.notDeepEqual(part(rotationA,'rotor-mark-1'),part(rotationB,'rotor-mark-1'));
  assert.ok(rotationB.audio.some(source=>source.kind==='apiary-crank'));
  assert.deepEqual(rotationB.packed,render('spin',2.1).packed,'a paused city clock holds the machine pose');
  assert.equal(pieces(rotationB,'honey-stream').length,0);

  const early=render('pour',.65),late=render('pour',1.9);
  part(late,'honey-stream');
  assert.ok(late.audio.some(source=>source.kind==='apiary-pour'));
  assert.ok(part(late,'honey-fill')[4]>part(early,'honey-fill')[4]);
  const sealed=render('report',1);
  assert.equal(pieces(sealed,'honey-stream').length,0);
  part(sealed,'jar-label');
  assert.ok(part(sealed,'honey-fill')[4]>=part(late,'honey-fill')[4]);
});
