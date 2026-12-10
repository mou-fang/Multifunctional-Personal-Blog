const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const Scene=require("../js/city-shuttle-scene"),Life=require("../js/city-shuttle-life");
const FlowerBus=require("../js/city-shuttle-flower-bus"),Sites=require("../js/city-shuttle-flower-bus-sites");
const {BOARDABLE:model}=require("../js/city-shuttle-actors");
const root=path.resolve(__dirname,"..");
const enginePath=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(root,enginePath));

function local(pose,position){
  const dx=position.x-pose.x,dy=position.y-pose.y,dz=position.z-pose.z;
  const sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw),up=Math.sin(pose.pitch),level=Math.cos(pose.pitch);
  const forward=dx*sin+dz*cos;
  return [dx*cos-dz*sin,dy*level+forward*up,forward*level-dy*up];
}

function cameraAt(pose){
  return [pose.x-2.6,pose.y+1.9,pose.z-2.2,2.27,-.20,0];
}

test("route 17 keeps its wheels on the road through both merges and carries residents on the same coach",async()=>{
  const {instance}=await WebAssembly.instantiate(wasm,{}),e=instance.exports,scene=Scene.build();
  const buffer=e.scene_buffer(scene.objects.length);
  assert.ok(buffer);
  new Float32Array(e.memory.buffer,buffer,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const ground=(x,z,y)=>e.floor_height(x,z,y,2);
  const clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
  for(const spawn of Sites.SPAWNS)assert.equal(clear(spawn.x,spawn.y,spawn.z,.8),true,spawn.name);

  const world=new Life.World(),transit=world.flowerBus;
  world.people=[];
  world.vehicles=world.vehicles.filter(v=>v.route.id===Sites.ROUTE);
  world.routes=world.routes.filter(route=>route.id===Sites.ROUTE);
  const buses=world.vehicles.filter(v=>v.spec.boardable),courier=transit.riders[0];
  const stopVisits=new Map(Sites.STOPS.map(stop=>[stop.id,new Set()]));
  const close=(a,b,tolerance=.012)=>assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);
  function part(frame,suffix){const o=frame.objects.find(piece=>piece.id.endsWith("/"+suffix));assert.ok(o,suffix);return o;}
  function frame(spawn){return world.frame([spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch,0],ground,1.7,true);}
  let firstBus,packageId,minGap=Infinity,speedWhileCarrying=0,visibleApproach=false;
  let tilt=0,boarding=false,alighting=false,stamped=false,cleared=false,rideDistance=0;
  const ridersSeen=new Set(),disembarked=new Set();
  for(let step=0;step<=4850;step++){
    const time=step*.1;
    world.update(time,{ground,clear});
    const traffic=world.vehicles.slice().sort((a,b)=>a.distance-b.distance);
    for(let i=0;i<traffic.length;i++){
      const a=traffic[i],b=traffic[(i+1)%traffic.length],length=a.route._path.length;
      minGap=Math.min(minGap,(b.distance-a.distance+length)%length-(a.length+b.length)/2);
    }
    const busPoses=new Map();
    for(const bus of buses){
      const p=FlowerBus.vehiclePose(bus,ground);
      busPoses.set(bus,p);
      if(bus.service)stopVisits.get(bus.service.stop.id).add(bus.id);
      if(bus.spec.doorOpen>.001||bus.spec.threshold)assert.equal(bus.speed,0,"the entry is open only while stopped");
      if(p.x>=829||p.z<=1640||p.z>=1835)continue;
      tilt=Math.max(tilt,Math.abs(p.pitch));
      for(const [i,axle] of [model.frontAxle,model.rearAxle].entries())for(const [j,side] of [-1,1].entries()){
        const c=Math.cos(p.yaw),s=Math.sin(p.yaw),vertical=Math.cos(p.pitch),slope=Math.sin(p.pitch);
        const wheel=p.wheelY[i*2+j],along=wheel*slope+axle*vertical;
        const contact=p.y+wheel*vertical-axle*slope-model.wheelRadius;
        for(const track of [model.track-.085,model.track+.085]){
          const x=p.x+side*track*c+along*s,z=p.z-side*track*s+along*c;
          const support=ground(x,z,.85);
          close(contact,support,.047);
          if(p.z>1652)assert.ok(support<.306,"the tyres must stay off the platforms");
        }
      }
    }
    for(const rider of transit.riders){
      assert.ok(clear(rider.pose.x,rider.pose.y+1.15,rider.pose.z,.32),rider.id+" overlaps permanent geometry");
      if(!rider.bus)close(rider.pose.y,ground(rider.pose.x,rider.pose.z,rider.pose.y+.46),.09);
      if(rider.state==="ride"){
        ridersSeen.add(rider.id);
        const [x,y,z]=local(busPoses.get(rider.bus),rider.pose),seat=model.seats[rider.seat];
        close(x,seat[0]);close(y,model.floor);close(z,seat[1]);
      }
      if(rider.visits>0)disembarked.add(rider.id);
    }
    for(const bus of buses){
      const seats=transit.riders.filter(r=>r.bus===bus).map(r=>r.seat);
      assert.equal(new Set(seats).size,seats.length);
    }
    if(time===0)packageId=part(world.frame(cameraAt(courier.pose),ground,1.7,true),"canvas-tin").id;
    if(!boarding&&courier.state==="board"&&courier.elapsed>.8){
      firstBus=courier.bus;boarding=true;
      const shown=frame(Sites.SPAWNS[0]);
      assert.equal(part(shown,"canvas-tin").id,packageId);
      const body=shown.objects.filter(o=>o.owner==="living/vehicle-"+firstBus.id);
      const plate=body.find(o=>o.id.endsWith("threshold-plate"));
      assert.ok(plate&&plate.values[3]>.10,"the boarding plate must be drawn from the real entry");
      const leaves=body.filter(o=>o.id.includes("door-leaf-panel-"));
      assert.equal(leaves.length,2);
      assert.ok(leaves.every(leaf=>firstBus.service.stop.z-leaf.values[2]+leaf.values[5]<model.doorMin));
    }
    if(courier.state==="ride"&&courier.bus===firstBus&&courier.bus.speed>.1){
      rideDistance=Math.max(rideDistance,Sites.STOPS[0].z-courier.pose.z);
      speedWhileCarrying=Math.max(speedWhileCarrying,courier.bus.speed);
      if(!visibleApproach&&rideDistance>35){
        const shown=world.frame(cameraAt(courier.pose),ground,1.7,true);
        assert.equal(part(shown,"canvas-tin").id,packageId);
        assert.ok(shown.people.some(person=>person.joints.length===63));
        visibleApproach=true;
      }
    }
    if(!alighting&&courier.state==="exit"&&courier.at===Sites.STOPS[1]){
      assert.equal(courier.bus,firstBus);alighting=true;
      const shown=frame(Sites.SPAWNS[1]);
      assert.equal(part(shown,"canvas-tin").id,packageId);
      assert.ok(shown.events.some(event=>event.id===Sites.ID+"-"+courier.at.id&&event.phase==="alighting"));
    }
    if(!stamped&&courier.state==="visit"&&courier.at===Sites.STOPS[1]&&courier.elapsed>=4.06){
      const shown=frame(Sites.SPAWNS[2]),tin=part(shown,"canvas-tin"),slip=part(shown,"receipt-slip"),base=part(shown,"stamp-base");
      assert.equal(tin.id,packageId);
      close(tin.values[0],Sites.COUNTER.x);close(tin.values[2],Sites.COUNTER.z);
      close(tin.values[1]-tin.values[4],Sites.COUNTER.y);
      close(base.values[1]-base.values[4],slip.values[1]+slip.values[4]);
      const knob=part(shown,"stamp-knob"),hand=shown.objects.find(o=>
        o.owner==="living/person-"+Sites.ID+"-receiving-clerk"&&o.id.endsWith("hand-1"));
      assert.ok(hand);
      assert.ok(Math.hypot(...hand.values.slice(0,3).map((n,i)=>n-knob.values[i]))<.038);
      assert.ok(shown.objects.some(o=>o.id.endsWith("/ink-centre")));
      assert.ok(shown.audio.some(source=>source.id===Sites.ID+"-receipt-stamp"&&source.event===1));
      stamped=true;
    }
    if(stamped&&!cleared&&courier.state==="approach"&&courier.at===Sites.STOPS[1]){
      const shown=frame(Sites.SPAWNS[2]);
      assert.ok(shown.objects.some(o=>o.id.endsWith("/ink-centre")),"the mark stays on the same receipt");
      assert.equal(part(shown,"canvas-tin").id,packageId);
      assert.ok(Math.abs(part(shown,"canvas-tin").values[0]-Sites.COUNTER.x)>.10);
      cleared=true;
    }
  }
  assert.ok(boarding&&alighting&&stamped&&cleared&&visibleApproach);
  assert.ok(rideDistance>84&&speedWhileCarrying>5);
  assert.ok(tilt>.012&&minGap>2.8,"the coach follows the crossing ramp and preserves headway");
  assert.ok([...stopVisits.values()].every(seen=>seen.size>=2));
  assert.equal(ridersSeen.size,3);assert.equal(disembarked.size,3);
});
