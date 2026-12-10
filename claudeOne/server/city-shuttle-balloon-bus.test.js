const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Scene = require('../js/city-shuttle-scene');
const Life = require('../js/city-shuttle-life');
const Actors = require('../js/city-shuttle-actors');
const Transit = require('../js/city-shuttle-flower-bus');
const Balloons = require('../js/city-shuttle-balloon-bus');
const Sites = require('../js/city-shuttle-balloon-bus-sites');

const root = path.resolve(__dirname, '..');
const asset = fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
const {BOARDABLE:entry} = Actors;
const metric = (a,b) => Math.hypot(...a.map((value,i)=>value-b[i]));

test('the same foil load clears both coach doors and the runaway balloon reaches the exhibition', async () => {
  const scene=Scene.build();
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const ptr=e.scene_buffer(scene.objects.length);
  assert.notEqual(ptr,0);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const ground=(x,z,above)=>e.floor_height(x,z,above,2);
  const clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
  for(const p of Sites.SPAWNS) {
    assert.ok(clear(p.x,p.y,p.z,.42),p.name);
    assert.ok(Scene.SPAWNS.some(s=>s.id===p.id));
  }
  for(const stop of Sites.STOPS){
    const door=stop.z-entry.door;
    assert.ok(Math.abs(ground(stop.curb-.37,door,.92)-stop.landing)<.007);
    assert.ok(Math.abs(ground(stop.berth-entry.track,stop.z+entry.rearAxle,.84)-.27)<.023);
  }
  const world=new Life.World(), c=world.balloonBus, bus=c.bus, r=c.rider, h=c.host;
  world.update(0,{ground,clear});
  assert.ok(world.flowerBus.vehicles.every(v=>v.id!==bus.id));
  world.vehicles=world.vehicles.filter(v=>v.route.id===Sites.ROUTE);
  world.routes=world.routes.filter(v=>v.id===Sites.ROUTE);
  world.people=world.people.filter(p=>p.id.startsWith(Sites.ID));
  assert.equal(bus.id,Sites.VEHICLE);
  assert.equal(bus.spec.routeNumber,'23');

  const frame=(view,time)=>world.frame([view.x,view.y,view.z,view.yaw,view.pitch,0],ground,1.72,true);
  const object=(f,owner,suffix)=>f.objects.find(o=>o.owner===owner&&o.id.endsWith(suffix));
  const geom='living/'+Sites.ID+'-giraffe',blue='living/'+Sites.ID+'-blue-balloon',tidy='living/'+Sites.ID+'-bundle';
  const passenger='living/person-'+Sites.ID+'-passenger',host='living/person-'+Sites.ID+'-volunteer';
  const initial=frame(Sites.SPAWNS[0],0);
  const bodyId=object(initial,geom,'/torso').id,blueId=object(initial,blue,'/balloon-film').id;
  const states=new Set(),photos=new Map(),doorSamples=new Map();
  let headway=Infinity,trip=0,velocity=0,released=false,held=false,endFrame,timeComplete;
  for(let tick=1;tick<=940;tick++){
    const time=tick/10;
    world.update(time,{ground,clear});
    states.add(r.state);
    for(const person of [r,h]){
      const p=person.pose;
      for(const y of [.70,.95,1.52])assert.ok(clear(p.x,p.y+y,p.z,.255),person.state+' collides at '+time);
      if(!person.bus)assert.ok(Math.abs(ground(p.x,p.z,p.y+.46)-p.y)<.033,person.state+' has no floor at '+time);
    }
    const cars=world.vehicles.slice().sort((a,b)=>a.distance-b.distance);
    for(let i=0;i<cars.length;i++){
      const v=cars[i],next=cars[(i+1)%cars.length],distance=v.route._path.length;
      headway=Math.min(headway,(next.distance-v.distance+distance)%distance-(v.length+next.length)/2);
    }
    if(bus.spec.doorOpen>.001||bus.spec.threshold)assert.equal(bus.speed,0);
    if(r.state==='ride'){
      const p=Transit.vehiclePose(bus,ground), load=Balloons.mainLoad(r,time);
      const seat=Transit.seatPoint(p,0,0);
      assert.ok(metric([r.pose.x,r.pose.y,r.pose.z],seat)<.003);
      assert.ok(load.packed>.998);
      trip=Math.max(trip,Sites.STOPS[0].z-p.z);
      velocity=Math.max(velocity,bus.speed);
    }
    if((r.state==='board'||r.state==='exit')&&r.pose.x>1559.16&&r.pose.x<1560.64&&tick%2===0){
      const p=Transit.vehiclePose(bus,ground),f=frame(Sites.SPAWNS[r.state==='board'?1:3],time);
      assert.equal(object(f,geom,'/torso').id,bodyId);
      assert.equal(object(f,blue,'/balloon-film').id,blueId);
      assert.ok(object(f,'living/vehicle-'+bus.id,'threshold-plate'));
      assert.ok(bus.service&&bus.spec.doorOpen>.995);
      const parts=f.objects.filter(o=>[geom,blue,tidy].includes(o.owner)&&o.values[16]===1&&o.values[3]>.046);
      for(const {id,values:v} of parts){
        const [x,y,z,rx,ry,rz,yaw]=v;
        const offX=p.x-x,along=p.z-z;
        const spanX=Math.hypot(rx*Math.cos(yaw),rz*Math.sin(yaw)),spanZ=Math.hypot(rx*Math.sin(yaw),rz*Math.cos(yaw));
        if(offX+spanX<1.25||offX-spanX>1.37)continue;
        assert.ok(y-p.y+ry<2.62,id+' passes through the header');
        assert.ok(along-spanZ>entry.doorMin-.12&&along+spanZ<entry.doorMax+.12,id+' passes through a jamb at '+time);
        doorSamples.set(r.state,(doorSamples.get(r.state)||0)+1);
      }
    }
    if(c.release){
      const drop=Balloons.looseLoad(c,time);
      if(!c.release.caught)assert.ok(clear(...drop.centre,.172),'the loose balloon passes through the shelter at '+time);
      if(!released&&time-c.release.time>2.15){
        const f=frame(Sites.SPAWNS[4],time);
        assert.equal(object(f,blue,'/balloon-film').id,blueId);
        assert.ok(metric(drop.centre,c.release.start)>.91);
        assert.ok(f.events.some(o=>o.id===Sites.ID+'-glass-shelter'&&o.phase==='loose'));
        released=true;
      }
      if(!held&&h.state==='coil'&&h.elapsed>.25){
        const f=frame(Sites.SPAWNS[4],time);
        const hand=object(f,host,'hand-1'),body=object(f,blue,'/balloon-film');
        assert.ok(hand&&metric(hand.values.slice(0,3),drop.grip)<.006);
        assert.equal(body.id,blueId);
        assert.ok(f.people.some(p=>p.accessories.some(i=>f.objects[i].id.endsWith('cat-tail-tip'))));
        held=true;
      }
    }
    for(const p of world.people){
      if(p.photoTime>0&&!photos.has(p.id))photos.set(p.id,p.routeTravel||0);
    }
    if(c.complete&&!endFrame){
      const f=frame(Sites.SPAWNS[5],time);
      assert.equal(object(f,geom,'/torso').id,bodyId);
      assert.equal(object(f,blue,'/balloon-film').id,blueId);
      assert.ok(metric(object(f,blue,'balloon-ribbon-bow').values.slice(0,3),Balloons.looseLoad(c,time).grip)<.003);
      assert.ok(Math.abs(object(f,tidy,'giraffe-tether-bow').values[1]-Sites.RACK[1])<.04);
      assert.ok(f.events.some(o=>o.id===Sites.ID+'-glass-shelter'&&o.phase==='exhibit'));
      assert.ok(object(initial,passenger,'hand-1'));
      world.update(time,{ground,clear});
      assert.deepEqual(frame(Sites.SPAWNS[5],time).packed,f.packed);
      endFrame=f;timeComplete=time;
    }
  }
  assert.ok(headway>2.65&&trip>125&&velocity>6);
  assert.ok(released&&held&&endFrame&&timeComplete<78);
  assert.ok(doorSamples.get('board')>=3&&doorSamples.get('exit')>=3);
  assert.ok(['workshop','walk-queue','board','ride','exit','tie','done'].every(state=>states.has(state)));
  assert.ok(photos.size>=2&&[...photos].some(([id,travel])=>world.people.find(p=>p.id===id).routeTravel>travel+5));
  assert.equal(object(frame(Sites.SPAWNS[5],94),geom,'/torso').id,bodyId);
  assert.equal(bus.service,null);
});
