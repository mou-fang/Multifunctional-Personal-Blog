const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Interactions = require('../js/city-shuttle-interactions');
const Delivery = require('../js/city-shuttle-delivery');
const WaterRoom = require('../js/city-shuttle-water-room');

const vendor = [-853.148, 2.018, 532.8];
const scale = {x:-830.06, y:2.018, z:532.8};

test('the market errand follows a proximity-validated dialogue and task order', () => {
  const session = Interactions.createSession();
  assert.equal(session.snapshot(vendor).task.step, 'accept');
  assert.equal(session.nearby({x:vendor[0],y:18,z:vendor[2]}), null);
  assert.equal(session.nearby({x:vendor[0],y:NaN,z:vendor[2]}), null);
  assert.equal(session.nearby([-842,2.018,532.8]), null);
  assert.equal(session.interact(vendor, 'ferry-fish-scale-tray'), null);
  assert.equal(session.respond('accept', vendor), null);

  const earlyInspection = session.interact(scale);
  assert.equal(earlyInspection.nearby.kind, 'object');
  assert.ok(earlyInspection.dialogue.choices.every(choice => choice.id !== 'inspect'));
  assert.equal(session.respond('inspect', scale), null);
  assert.equal(session.respond('close', scale).dialogue, null);

  const greeting = session.interact(vendor);
  assert.equal(greeting.nearby.kind, 'person');
  assert.deepEqual(greeting.dialogue.choices.map(choice => choice.id), ['ask-where', 'accept', 'close']);
  assert.equal(session.snapshot(scale).dialogue, null);
  assert.equal(session.respond('accept', scale), null);
  assert.match(session.respond('ask-where', vendor).dialogue.text, /往东/);
  const accepted = session.respond('accept', vendor);
  assert.equal(accepted.task.status, 'active');
  assert.equal(accepted.task.step, 'inspect');
  assert.deepEqual(accepted.task.target, scale);
  assert.equal(session.respond('accept', vendor), null);
  assert.equal(session.dismiss(vendor).dialogue, null);

  const reminder = session.interact(vendor);
  assert.ok(reminder.dialogue.choices.every(choice => choice.id !== 'report'));
  assert.equal(session.respond('report', vendor), null);
  session.dismiss(vendor);
  const inspection = session.interact(scale);
  assert.equal(inspection.dialogue.choices[0].id, 'inspect');
  const inspected = session.respond('inspect', scale);
  assert.equal(inspected.task.step, 'report');
  assert.equal(inspected.task.target.x, vendor[0]);
  session.dismiss(scale);
  assert.equal(session.interact(vendor).dialogue.choices[0].id, 'report');
  const completed = session.respond('report', vendor);
  assert.equal(completed.task.status, 'complete');
  assert.equal(completed.task.step, 'done');
  assert.equal(completed.task.target, null);
  assert.deepEqual(JSON.parse(JSON.stringify(completed)), completed);
  assert.equal(session.respond('report', vendor), null);
  assert.equal(Interactions.createSession().snapshot(vendor).task.status, 'available');
});

test('the clock delivery uses the same parked taxi and counts only driving since the box was loaded', () => {
  const session = Interactions.createSession([Delivery.MISSION]);
  const clockmaker = [25.6,1.99,112], crate = [25.6,1.99,114.6], gallery = [25.5,1.99,44];
  const taxi = {id:Delivery.CAR,speed:0,pose:{x:7,y:.22,z:113,yaw:Math.PI}};
  let meters=271;
  const road = id => id===taxi.id ? taxi : null;
  const onFoot = {road,driven:() => meters};
  const driving = {...onFoot,vehicle:taxi};
  const next = () => session.step(Delivery.ID);
  assert.equal(session.snapshot(clockmaker,onFoot).tasks.length,2);
  assert.equal(session.track(Delivery.ID,clockmaker,onFoot).trackedTaskId,Delivery.ID);
  assert.equal(session.interact(clockmaker,undefined,onFoot).dialogue.choices[0].id,'accept-parcel');
  assert.equal(session.respond('accept-parcel',clockmaker,onFoot).task.step,'collect');
  assert.equal(session.interact(crate,undefined,onFoot).dialogue.choices[0].id,'take-parcel');
  assert.equal(session.respond('take-parcel',crate,onFoot).task.step,'load');
  const trunk = [7,1.87,115.98];
  session.interact(trunk,undefined,onFoot);
  assert.equal(session.respond('load-parcel',crate,onFoot),null);
  assert.equal(session.respond('load-parcel',trunk,onFoot).task.step,'drive');

  taxi.pose.z=44;
  session.tick(driving);
  assert.equal(next(),'drive','prior driving must not count');
  meters+=70;
  session.tick(onFoot);
  session.tick({...driving,vehicle:{...taxi,id:'other-taxi'}});
  assert.equal(next(),'drive');
  taxi.speed=4;
  session.tick(driving);
  assert.equal(next(),'drive');
  taxi.speed=0;
  session.tick(driving);
  assert.equal(next(),'unload');
  taxi.pose.z=62;
  const movedTrunk = [7,1.87,64.98];
  const unavailable = session.interact(movedTrunk,undefined,onFoot).dialogue.choices[0];
  assert.equal(unavailable.disabled,true);
  assert.equal(session.respond('unload-parcel',movedTrunk,onFoot),null);
  taxi.pose.z=44;
  const parkedTrunk = [7,1.87,46.98];
  assert.equal(session.interact(parkedTrunk,undefined,onFoot).dialogue.choices[0].disabled,undefined);
  assert.equal(session.respond('unload-parcel',parkedTrunk,onFoot).task.step,'hand');
  session.interact(gallery,undefined,onFoot);
  assert.equal(session.respond('give-parcel',gallery,onFoot).task.status,'complete');
  assert.equal(session.track(Delivery.ID,gallery,onFoot),null);
  assert.equal(session.snapshot(vendor,onFoot).tasks.find(task=>task.id!==Delivery.ID).status,'available');
});

test('the water room checks access, times real water flow, and reopens the residents’ tap', () => {
  const Life = require('../js/city-shuttle-life');
  const session = Interactions.createSession([WaterRoom.MISSION]);
  const world = new Life.World();
  const resident = world.people.find(person => person.path?.id === WaterRoom.VISIT.id);
  assert.ok(resident, 'the mission controls the existing resident visit');
  const [x,y,z] = WaterRoom.VISIT.points.at(-1);
  resident.pose = {x,y,z,yaw:Math.PI/2};
  resident.activity = 'wash';
  const camera = [x-.7,y+1.64,z,Math.PI/2,0];
  const ground = () => .421;
  const context = {time:15,canReach:() => true};
  const [keeper,sink,parts] = WaterRoom.MISSION.targets;
  const step = () => session.step(WaterRoom.ID);
  const frame = () => {
    const service = WaterRoom.view(step(),session.seconds(WaterRoom.ID,context.time));
    return world.frame(camera,ground,1.5,true,null,{waterRoom:service});
  };
  const tap = (result,id) => result.audio.some(item=>item.id===id&&item.kind==='water');
  const residentTap = resident.id+'-tap';
  const play = (target,choice) => {
    assert.equal(session.interact(target.zone,target.id,context).dialogue.targetId,target.id);
    return session.respond(choice,target.zone,context);
  };

  assert.equal(session.interact(keeper.zone,keeper.id,{...context,canReach:()=>false}),null);
  session.interact(keeper.zone,keeper.id,context);
  assert.equal(session.respond('help-water-room',keeper.zone,{...context,canReach:()=>false}),null);
  assert.equal(session.respond('help-water-room',keeper.zone,context).task.step,'inspect');
  const dry = frame();
  assert.equal(tap(dry,residentTap),false);
  assert.equal(dry.objects.some(object=>object.id.endsWith('/test-stream')),false);
  assert.equal(play(sink,'read-water-tag').task.step,'collect');
  assert.equal(play(parts,'take-brass-handle').task.step,'fit');
  assert.equal(play(sink,'fit-and-test-water').task.step,'test');
  const flow = frame();
  assert.ok(flow.objects.some(object=>object.id.endsWith('/new-handle')));
  assert.ok(flow.objects.some(object=>object.id.endsWith('/test-stream')));
  assert.equal(tap(flow,'wellback-water-test'),true);
  assert.equal(tap(flow,residentTap),false);
  for(let i=0;i<100;i++)session.tick(context);
  assert.equal(step(),'test','paused frames cannot finish a water test');
  context.time+=WaterRoom.TEST_SECONDS+.01;
  session.tick(context);
  assert.equal(step(),'report');
  assert.equal(tap(frame(),'wellback-water-test'),false);
  assert.equal(play(keeper,'reopen-water-room').task.status,'complete');
  const open = frame();
  assert.equal(tap(open,residentTap),true);
  assert.ok(open.events.some(event=>event.id===WaterRoom.ID&&event.phase==='open'));
});

test('the interaction zones are on the real ferry market lane beside the vendor and empty scale', async () => {
  const Scene = require('../js/city-shuttle-scene');
  const Life = require('../js/city-shuttle-life');
  const scene = Scene.build();
  const session = Interactions.createSession();
  const npc = Life.SOCIAL.find(person => person.id === session.nearby(vendor).actorId);
  const tray = scene.objects.find(object => object.id === session.nearby(scale).objectId);
  assert.ok(npc && npc.mode === 'vendor');
  assert.ok(tray && tray.owner === 'metro/ferry-village');
  assert.ok(Math.abs(npc.x - vendor[0]) < .001 && npc.z < vendor[2]);
  assert.ok(Math.abs(tray.values[0] - scale.x) < .001 && tray.values[2] > scale.z);

  const root = path.resolve(__dirname, '..');
  const url = fs.readFileSync(path.join(root, 'js/city-shuttle-engine-url.js'), 'utf8');
  const wasm = fs.readFileSync(path.join(root, url.match(/"([^"]+\.wasm)"/)[1]));
  const {instance:{exports:engine}} = await WebAssembly.instantiate(wasm);
  const ptr = engine.scene_buffer(scene.objects.length);
  new Float32Array(engine.memory.buffer, ptr, scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(scene.objects.length), scene.objects.length);

  const spawn = Scene.SPAWNS.find(item => item.id === 'ferry-village');
  const distance = scale.x - spawn.x;
  const samples = Math.ceil(distance / .20);
  for (let i = 0; i <= samples; i++) {
    const x = spawn.x + distance * i / samples;
    const floor = engine.floor_height(x, scale.z, scale.y-.52, 2);
    assert.ok(Math.abs(floor-.3775) < .03, `supported lane at ${x}`);
    assert.equal(engine.static_space_clear(x, floor+1.64, scale.z, .78), 1);
    assert.equal(engine.static_space_clear(x, floor+.94, scale.z, .42), 1);
  }
});

test('registered district content reaches the real journal and nearby dialogue from one pack',()=>{
  const reg=new Interactions.QuestRegistry();
  const zone={x:105,y:2,z:-100};
  const target={id:'archive-ticket-pickup',taskId:'archive-return-ticket',kind:'object',
    label:'查看失物票',speaker:'失物柜',zone,reach:1.4,entry:{take:'archive-ticket-read',done:'archive-ticket-end'}};
  reg.set('story-ticket',{
    tasks:[{id:'archive-return-ticket',title:'失物认领',steps:[
      {id:'take',status:'available',targetId:target.id,instruction:'查看失物柜。'},
      {id:'done',status:'complete',instruction:'失物票已登记。'}
    ]}],
    targets:[target],
    nodes:{'archive-ticket-read':{text:'登记这张票？',choices:[{id:'ok',label:'登记',advance:'take',next:'archive-ticket-end'}]},
      'archive-ticket-end':{text:'已经登记。',choices:[{id:'close',label:'合上'}]}}
  });
  const s=Interactions.createSession(reg);
  assert.deepEqual(s.snapshot(zone).tasks.find(t=>t.id==='archive-return-ticket').target,zone);
  assert.equal(s.nearby(zone).id,target.id);
  assert.equal(s.interact(zone,target.id).dialogue.text,'登记这张票？');
  assert.equal(s.respond('ok',zone).tasks.find(t=>t.id==='archive-return-ticket').status,'complete');
  assert.equal(reg.delete('story-ticket'),true);
  assert.equal(Interactions.createSession(reg).nearby(zone),null);
  assert.equal(Interactions.createSession(reg).snapshot(zone).tasks.some(t=>t.id==='archive-return-ticket'),false);
});
test('registered packs reject silent replacement of a target or dialogue node',()=>{
  const reg=new Interactions.QuestRegistry();
  reg.set('duplicate-target',{targets:[{id:'ferry-fish-vendor'}]});
  assert.throws(()=>Interactions.createSession(reg),/地点 ID 重复/);
  reg.delete('duplicate-target');
  reg.set('duplicate-node',{nodes:{greeting:{}}});
  assert.throws(()=>Interactions.createSession(reg),/对话 ID 重复/);
});
