const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Scene=require('../js/city-shuttle-scene.js');
const Geometry=require('../js/city-shuttle-geometry.js');
const Fabric=require('../js/city-shuttle-fabric.js');
const Life=require('../js/city-shuttle-life.js');
const Fan=require('../js/city-shuttle-fan-repair.js');

const root=path.resolve(__dirname,'..');
const asset=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];

test('the real narrow alley serves a reachable fan shop and the same fan completes the repair and wind test',async()=>{
  const city=Scene.build();
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)));
  const pointer=e.scene_buffer(city.objects.length);
  assert.ok(pointer);
  new Float32Array(e.memory.buffer,pointer,city.packed.length).set(city.packed);
  assert.equal(e.scene_commit(city.objects.length),city.objects.length);
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const site=Fabric.FAN_REPAIR,room=site.room,spawns=site.spawns;
  const lane=Fabric.LANES.find(l=>l.id==='dieyan-lanes-tiles-side-alley-3-1');
  assert.ok(Math.abs(lane.width-1.79)<.001&&lane.cross===room.lane);
  for(const spawn of spawns)assert.ok(hooks.clear(spawn.x,spawn.y,spawn.z,.8),spawn.name);
  const [door,inside]=site.passage.points;
  const entry=spawns.find(spawn=>spawn.id==='fan-repair-door');
  assert.deepEqual([entry.x,entry.y,entry.z],door);
  e.reset_flight(...door,entry.yaw,entry.pitch);
  let flightX=door[0];
  for(let i=0;i<120&&flightX<inside[0];i++){
    e.flight_tick(1/60,129,0,0);
    const flight=new Float32Array(e.memory.buffer,e.state_ptr(),8);
    assert.equal(flight[7],0,'the slow flight clears the receipts ledge and enters the bay');
    flightX=flight[0];
  }
  assert.ok(flightX>=inside[0]);
  const camera=[spawns[1].x,spawns[1].y,spawns[1].z,spawns[1].yaw,spawns[1].pitch];
  const world=new Life.World(),control=world.fanRepair;
  const receiptView=spawns.find(spawn=>spawn.id==='fan-repair-test');
  assert.ok(Math.hypot(receiptView.x-control.neighbour.x,receiptView.z-control.neighbour.z)>.90,
    'the receipt viewpoint leaves room for the neighbour to raise their hands');
  world.people=world.people.filter(p=>p.id.startsWith('dieyan-lanes-tiles-'));
  world.routes=[];world.vehicles=[];
  world.update(0,hooks,camera);
  const bench=city.objects.find(o=>o.id.endsWith('/dieyan-lanes-tiles-parcel-3-0-2-room-fan-repair-bench-top'));
  assert.ok(bench);
  const phases=new Set();
  let separated=false,installed=false,powered=false,landed=false,stacked=false;
  const part=(state,label)=>state.objects.find(o=>o.id==='living/fan-repair-objects/'+label);
  const inRoom=(p,minDepth,maxDepth)=>p[0]>room.x+minDepth&&p[0]<room.x+maxDepth&&Math.abs(p[2]-room.z)<2.30;
  let time;
  for(let tick=1;tick<=1100;tick++){
    time=tick*.05;
    world.update(time,hooks,camera);
    const {state,pose}=control.runner;
    phases.add(state);
    assert.ok(hooks.clear(pose.x,pose.y+1.34,pose.z,.23),state+' customer head clearance');
    for(const p of world.people){
      if(p.hidden||Math.abs(p.pose.y-pose.y)>.86||state==='done')continue;
      assert.ok(Math.hypot(p.pose.x-pose.x,p.pose.z-pose.z)>.67,state+' body clearance with '+p.id);
    }
    if(tick%5&&state!=='done')continue;
    const b=new Geometry.Builder('living');
    const result=control.draw(b,camera,()=>true,time),frame=b.finish();
    assert.equal(result.events[0].phase,state);
    assert.equal(result.visiblePeople,3);
    const foot=part(frame,'pressed-enamel-foot').values;
    if(['open','repair','close','test','papers'].includes(state)){
      assert.ok(inRoom(foot,2.8,3.4));
      assert.ok(Math.abs(foot[1]-foot[4]-(bench.values[1]+bench.values[4])-.025)<.012);
    }
    if(state==='repair'){
      const guard=part(frame,'faded-centre-emblem').values;
      assert.ok(Math.abs(guard[2]-foot[2])>.85,'the separate guard rests in its side cradle');
      separated=true;
      if(control.changed){
        const fitted=part(frame,'replacement-brass-bushing').values;
        const worn=part(frame,'old-brass-bushing').values;
        assert.ok(Math.abs(fitted[2]-foot[2])<.04,'the replacement has reached the original fan shaft');
        assert.ok(Math.abs(worn[2]-fitted[2])>.35,'the old bushing remains in the parts tray');
        installed=true;
      }
    }
    if(state==='test'&&result.events[0].spinning){
      assert.ok(part(frame,'spinning-blade-sweep')&&result.audio.some(s=>s.id==='fan-repair-motor'));
      powered=true;
    }
    if(state==='papers'){
      const paper=part(frame,'receipt-0').values;
      if(paper[1]<1.08){
        assert.ok(inRoom(paper,1.1,1.7));
        landed=true;
      }
    }
    if(state==='done'){
      assert.ok(Math.hypot(foot[0]-pose.x,foot[2]-pose.z)<.50&&control.runner.travel>10);
      assert.ok(!result.audio.some(s=>s.id==='fan-repair-motor'));
      const z=part(frame,'receipt-0').values[2];
      assert.ok(Math.abs(z-part(frame,'receipt-2').values[2])<.015);
      stacked=true;
      break;
    }
  }
  assert.deepEqual([...phases],['approach','receive','open','repair','close','test','papers','return','done']);
  assert.ok(separated&&installed&&powered&&landed&&stacked);
  const before=world.frame(camera,hooks.ground,1.4,true);
  world.update(time,hooks,camera);
  const paused=world.frame(camera,hooks.ground,1.4,true);
  assert.deepEqual(before.packed,paused.packed);
  assert.equal(paused.events.find(e=>e.id===Fan.ID)?.phase,'done');
});
