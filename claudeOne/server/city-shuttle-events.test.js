const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Scene=require('../js/city-shuttle-scene'),Life=require('../js/city-shuttle-life'),Events=require('../js/city-shuttle-events');
const Road=require('../js/city-shuttle-streets'),Actors=require('../js/city-shuttle-actors'),Geometry=require('../js/city-shuttle-geometry');
const root=path.resolve(__dirname,'..'),url=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^\"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(root,url));
let context;
async function city(){
 if(!context)context=(async()=>{const e=(await WebAssembly.instantiate(wasm,{})).instance.exports,s=Scene.build();
  const p=e.scene_buffer(s.objects.length);new Float32Array(e.memory.buffer,p,s.packed.length).set(s.packed);e.scene_commit(s.objects.length);
  return {e,s,hooks:{ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1}};
 })();return context;
}
function responseWorld(traffic){
 const w=new Life.World();
 w.people=w.people.filter(p=>p.eventOwned||Math.hypot(p.pose.x-1969,p.pose.z+954)<160);
 w.vehicles=traffic?w.vehicles.filter(v=>/^port|^civic/.test(v.route.id)):[];
 w.routes=w.routes.filter(r=>w.vehicles.some(v=>v.route===r));return w;
}
function run(w,hooks,until,limit=600){for(let i=0;i<=limit*10;i++){w.update(i*.1,hooks);if(until(w))return;}assert.fail('the incident did not reach the requested stage: '+w.events.phase);}
function commit(e,f){const n=f.packed.length/Scene.STRIDE,p=e.dynamic_buffer(n);assert.ok(p);new Float32Array(e.memory.buffer,p,f.packed.length).set(f.packed);e.dynamic_commit(n);}
function overlap(a,b,halfLength,halfWidth){
 const front=p=>[Math.sin(p.yaw),Math.cos(p.yaw)],fa=front(a),fb=front(b),ra=[fa[1],-fa[0]],rb=[fb[1],-fb[0]],d=[b.x-a.x,b.z-a.z];
 const dot=(u,v)=>u[0]*v[0]+u[1]*v[1];
 return [fa,ra,fb,rb].every(axis=>Math.abs(dot(d,axis))<4.3*Math.abs(dot(fa,axis))+1.25*Math.abs(dot(ra,axis))+
   halfLength*Math.abs(dot(fb,axis))+halfWidth*Math.abs(dot(rb,axis)));
}

test('fire station, service approaches and full-sized response routes have actual floor and body clearance',async()=>{
 const {e}=await city();
 for(const route of [Events.OUT,Events.HOME])for(let distance=0;distance<route._path.length;distance+=.6){
  const p=Road.sample(route,distance,0),floor=e.floor_height(p.x,p.z,1.25,2);
  assert.ok(floor>.20&&floor<.46,'the fire engine falls off its driveway at '+distance);
  for(const x of [-1.18,0,1.18])for(const z of [-3.85,0,3.85]){
   const px=p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),pz=p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw);
   assert.equal(e.static_space_clear(px,floor+1.7,pz,.20),1,'the response body intersects a building at '+distance);
  }
 }
 assert.equal(e.static_space_clear(Events.BAY.x,2.0,Events.BAY.gateZ,.35),1,'the garage bay is still a painted solid wall');
});

test('a real world-clock fire evacuates residents, dispatches through traffic, suppresses and restores the scene',async()=>{
 const {e,hooks}=await city(),w=responseWorld(true),stages=[],seen={water:false,pullOver:false,closedGate:false,openGate:false};
 let previous={...w.events.truck},lastHeat=0;
 for(let step=0;step<=6000;step++){
  w.update(step*.1,hooks);const incident=w.events,s=incident.snapshot();
  if(stages.at(-1)!==s.phase)stages.push(s.phase);
  assert.ok(Math.hypot(s.truck.x-previous.x,s.truck.z-previous.z)<=1.81,'the response truck teleports');previous={...s.truck};
  if(s.phase==='suppress'&&s.heat<lastHeat)assert.ok(s.water,'fire decays without water reaching the stove');lastHeat=s.heat;
  seen.pullOver ||=w.vehicles.some(v=>v.pullOver>1);
  if(['dispatch','return'].includes(s.phase))for(const v of w.vehicles){
   const p=Road.sample(v.route,v.distance,v.route.lane+(v.pullOver||0));
   if(Math.hypot(p.x-s.truck.x,p.z-s.truck.z)<14)assert.equal(overlap(s.truck,p,v.length/2,v.spec.type==='bus'?1.30:1.25),false,v.id+' overlaps the emergency vehicle');
  }
  for(const p of w.events.people){if(p.hidden)continue;
   assert.ok(Number.isFinite(p.pose.yaw),p.id+' loses its facing direction');
   assert.equal(e.static_space_clear(p.pose.x,p.pose.y+1.1,p.pose.z,.30),1,p.id+' enters a solid wall');
  }
  if(!seen.closedGate&&s.phase==='idle'){
   commit(e,w.frame([1584,3,-1756,0,0],hooks.ground,1.7,true));
   assert.equal(e.is_space_clear(1584,1.6,Events.BAY.gateZ,.2),0,'the closed shutter has no collision');seen.closedGate=true;
  }
  if(!seen.openGate&&s.phase==='dispatch'&&s.gate>.99&&s.distance<2){
   commit(e,w.frame([1584,3,-1756,0,0],hooks.ground,1.7,true));
   assert.equal(e.is_space_clear(1584,1.6,Events.BAY.gateZ,.2),1,'the raised shutter blocks the departing vehicle');seen.openGate=true;
  }
  if(s.water&&!seen.water){
   const camera=[1956.2,3.25,-953.4,Math.PI/2,-.09],f=w.frame(camera,hooks.ground,1.7,true),alternate=w.frame(camera,hooks.ground,1.7,false);
   assert.deepEqual(f.events,alternate.events,'switching renderers changes the incident');
   assert.ok(f.packed.every(Number.isFinite));assert.ok(f.objects.length<24000);assert.equal(new Set(f.objects.map(o=>o.id)).size,f.objects.length);
   assert.ok(f.audio.some(a=>a.id===incident.id+'-hose')&&f.audio.some(a=>a.id===incident.id+'-fire'),'the actual nozzle and fire have no local sound');
   const before=JSON.stringify(incident.snapshot());w.update(w.time,hooks);
   assert.equal(JSON.stringify(incident.snapshot()),before,'pausing advances the incident');
   assert.deepEqual(w.frame(camera,hooks.ground,1.7,true).packed,f.packed,'a paused effect still moves');seen.water=true;
  }
  if(s.phase==='complete')break;
 }
 assert.deepEqual(stages,['idle','smoulder','alarm','dispatch','deploy','suppress','cool','pack','return','recover','complete']);
 assert.ok(Object.values(seen).every(Boolean),JSON.stringify(seen));
 assert.equal(w.events.heat,0);assert.equal(w.events.water,false);
 assert.ok(Math.hypot(w.events.truck.x-Events.BAY.x,w.events.truck.z-Events.BAY.z)<.02,'the engine does not return to its bay');
 assert.ok(w.events.staff.every(p=>!p.path&&!p.activity&&['vendor','buy'].includes(p.mode)),'residents never resume ordinary work');
});

test('a blocked nozzle cannot extinguish the fire and emitted tool endpoints match the shared hand pose',async()=>{
 const {hooks}=await city(),w=responseWorld(false);run(w,hooks,w=>w.events.water);
 const lead=w.events.crew[0],b=new Geometry.Builder('hose');b.skinPoses=[];b.skinEye=[lead.pose.x-1,2,lead.pose.z];
 Actors.drawPerson(b,'lead',lead.pose,lead.profile,'hose',w.time,0,2,0);
 const inlet=Actors.hoseInlet(lead.pose,lead.profile),outlet=Actors.hoseOutlet(lead.pose,lead.profile);
 const barrel=b.objects.find(o=>o.id.endsWith('ppe-nozzle-barrel')).values;
 for(let i=0;i<3;i++)assert.ok(Math.abs(barrel[i]-(inlet[i]+outlet[i])/2)<1e-7,'nozzle and water originate from different poses');
 assert.ok(b.skinPoses[0].accessories.some(i=>b.objects[i].id.endsWith('ppe-nozzle-barrel')),'the original mesh hides the nozzle');
 assert.ok(b.skinPoses[0].accessories.some(i=>b.objects[i].id.endsWith('ppe-helmet-shell')),'the original mesh hides protective equipment');
 const heat=w.events.heat,blocked={...hooks,clear:()=>false};
 for(let i=0;i<30;i++)w.events.update(.1,w.time+(i+1)*.1,w,blocked);
 assert.equal(w.events.heat,heat);assert.equal(w.events.water,false);
});

test('ordinary walkers reverse away from the incident using the same physical pedestrian movement',async()=>{
 const {hooks}=await city(),w=responseWorld(false),route={points:[[1956.2,.36,-1013],[1956.2,.36,-935]],closed:false,corridor:.55,stops:[]};route._path=Road.segments(route);
 const p={id:'nearby-walker',profile:Actors.PROFILES[4],path:route,distance:30,side:0,baseSide:0,direction:1,speed:1.2,mode:'walk',waiting:0,yaw:0,
  pose:Road.sample(route,30,0),movingSpeed:0,travel:0};w.people.push(p);
 let reacted=false,backedOut=false;
 for(let i=0;i<600;i++){w.update(i*.1,hooks);if(p.beforeIncident)reacted=true;if(reacted&&p.pose.z<-982)backedOut=true;}
 assert.ok(reacted&&backedOut,'the nearby resident does not leave the fire area');
 assert.ok(p.travel>35,'the reaction moves an actual resident rather than replacing their sprite');
});

test('smoke preserves geometry behind it while fire and water produce printable character effects',async()=>{
 const e=(await WebAssembly.instantiate(wasm,{})).instance.exports;
 function render(smoke){
  const b=new Geometry.Builder('effects');b.site('scene','scene',0,0,'effect sampling fixture',()=>{
   b.part('wall',0,2,-12,20,12,.3,[.32,.64,.26],{glyph:'X'});
   if(smoke)b.ball('smoke',0,2,-6,2,2,1.2,[.27,.29,.28],{material:32,detail:.48,solid:false});
  });const s=b.finish(),p=e.scene_buffer(s.objects.length);new Float32Array(e.memory.buffer,p,s.packed.length).set(s.packed);e.scene_commit(s.objects.length);
  e.reset_flight(0,2,0,0,0);const at=e.render_ascii(128,64,2),pixels=new Uint8Array(e.memory.buffer,at,128*64*4),middle=(32*128+64)*4;
  return [...pixels.slice(middle,middle+4)];
 }
 const clear=render(false),smoke=render(true);assert.equal(clear[0],88);assert.equal(smoke[0],88,'smoke becomes an opaque replacement for the building');assert.notDeepEqual(clear.slice(1),smoke.slice(1));
 for(const [material,glyph] of [[33,42],[34,58]]){
  const b=new Geometry.Builder('effect');b.site('sample','sample',0,0,'effect sampling fixture',()=>b.part('sample',0,2,-6,4,4,.3,[.82,.47,.21],{material:material,glyph:'*',emission:.6,solid:false}));
  const s=b.finish(),p=e.scene_buffer(1);new Float32Array(e.memory.buffer,p,s.packed.length).set(s.packed);e.scene_commit(1);e.reset_flight(0,2,0,0,0);
  const at=e.render_ascii(128,64,2),pixels=new Uint8Array(e.memory.buffer,at,128*64*4),middle=(32*128+64)*4;
  assert.equal(pixels[middle],glyph);assert.ok(pixels[middle+1]+pixels[middle+2]+pixels[middle+3]>60);
 }
});
