const test=require('node:test');
const assert=require('node:assert/strict');
const Atlas=require('../js/city-shuttle-atlas.js');
const Maps=require('../js/city-shuttle-map.js');
const Districts=require('../js/city-shuttle-districts.js');
const Survey=require('../js/city-shuttle-survey.js');
const City=require('../js/city-shuttle-city.js');
const Scene=require('../js/city-shuttle-scene.js');
const Boat=require('../js/city-shuttle-boat-drive.js');
const Heli=require('../js/city-shuttle-helicopter-drive.js');
const Vehicles=require('../js/city-shuttle-vehicle-control.js');
const Rotor=require('../js/city-shuttle-rotorcraft.js');
const Actors=require('../js/city-shuttle-actors.js');
const pad=require('../js/city-shuttle-helipads.js').EAST;

const road=(type,name,points,width=6)=>({type,name,points,width});
const marker=(id,kind,x,z)=>({id,name:id,kind,x,z});
const starts=Scene.PLAYER_SPAWNS;

test('source-local replacement, in-place movement, expiry and duplicate IDs invalidate the displayed set exactly once',()=>{
  const reg=new Atlas.WorldMetadataRegistry(),a=marker('same','danger',1,2);
  reg.setMarkers('sandbox',[a,a]);reg.setMarkers('phone',[{...a,kind:'job',expiresAt:8}]);
  assert.equal(reg.points.length,2);
  const first=reg.revision;
  reg.setMarkers('sandbox',[a]);assert.equal(reg.revision,first);
  a.x=4;reg.setMarkers('sandbox',[a]);assert.equal(reg.revision,first+1);
  assert.equal(reg.points[0].x,4);
  reg.tick(7.99);assert.equal(reg.points.length,2);
  reg.tick(8);assert.deepEqual(reg.points.map(x=>x.source),['sandbox']);
  reg.setMarkers('sandbox',[{...a,x:NaN},{...a,kind:'constructor'}]);
  assert.equal(reg.points.length,0);
});

test('existing district IDs, walking spawns, named landmarks and reviews come from City and Scene',()=>{
  assert.equal(Districts.all.length,8);
  for(const area of City.DISTRICTS)assert.ok(Districts.byId(area.id),area.id);
  assert.equal(Districts.at(starts[0].x,starts[0].z).prosperityScore,.1);
  assert.equal(Districts.byId('pudong').prosperityScore,.95);
  const comments=City.MAP.landmarks.map(m=>Atlas.review({...m,kind:'sight'}));
  assert.equal(new Set(comments).size,comments.length);
  assert.ok(comments.every(Boolean));
  const a=Atlas.create({starts});
  assert.equal(a.registry.points.length,starts.length);
  assert.equal(Atlas.closestStart(starts,starts[4]).id,starts[4].id);
  a.destroy();
});

test('building survey keeps world yaw and extents but leaves out paint, bridges, vegetation and signs',()=>{
  const stride=Scene.STRIDE,packed=new Float32Array(5*stride);
  for(let i=0;i<5;i++){
    packed.set([15,8,-31,10,8,12,.5],i*stride);
    packed[i*stride+17]=1;
  }
  packed[stride+4]=.1;packed[stride*2+1]=50;packed[stride*3+16]=1;packed[stride*4+17]=0;
  assert.deepEqual(Array.from(Survey.footprints(packed,stride)),[15,-31,10,12,.5]);
});

test('real task snapshots and moving incidents remain distinct; cleared incidents and picked items disappear',()=>{
  let target=null;
  const a=Atlas.create({starts:[],getWaypoint:()=>target,setWaypoint:p=>{target=p;}});
  const task={id:'q',title:'归还钥匙',status:'available',target:{x:1,z:4}};
  const incident=marker('f','danger',32,-41);
  const frame={time:3,interaction:{tasks:[task,{...task,status:'active',target:{x:2,z:3}},{...task,id:'finished',status:'complete'}]},
    sandbox:{markers:[incident]},tornado:{center:{x:30,z:42},label:'风眼',target:{x:82,z:20},radius:16}};
  a.setMarkers('play',[marker('lost','collectible',8,9)]);a.update(frame);
  assert.equal(a.registry.sources.get('quest').size,1);
  assert.equal(a.registry.sources.get('quest').get('q').x,2);
  assert.equal(a.registry.sources.get('frame').get('tornado').radius,16);
  target=a.registry.sources.get('sandbox').get('f');incident.x=37;
  a.update({...frame,time:4,tornado:{phase:'clear'}});
  assert.equal(target.x,37);assert.ok(!a.registry.sources.has('frame'));
  a.update({time:5});a.setMarkers('play',[]);assert.equal(target,null);assert.equal(a.registry.points.length,0);a.destroy();
});

test('route planner splits crossings, avoids grade jumps, filters ramps and footpaths, and recomputes live detours',()=>{
  const roads=[road('street','前街',[[0,0,0],[600,0,0]]),road('walk','石桥',[[320,.25,-250],[320,.25,350]])];
  const a={x:18,z:0,y:0},b={x:320,z:260,y:0};
  const reg=new Atlas.WorldMetadataRegistry();reg.setRoads('city',roads);
  const walk=reg.graph('foot').route(a,b);
  assert.deepEqual(walk.points,[{x:18,z:0},{x:320,z:0},{x:320,z:260}]);
  assert.equal(walk.lengthTotal,562);assert.equal(walk.turn.side,'右转');
  assert.equal(reg.graph('drive').route(a,b),null);
  reg.setRoads('new',[road('ramp','高架',[[320,21,-250],[320,21,300]])]);
  assert.equal(reg.graph('drive').route(a,{...b,y:21}),null);
  reg.setRoads('new',[road('street','新路',[[330,.08,-250],[330,.08,350]])]);
  assert.equal(reg.graph('drive').route(a,b).turn.next,'新路');
  reg.setRoads('new',[]);assert.equal(reg.graph('drive').route(a,b),null);
  assert.equal(Atlas.modeFor({transport:'boat'}),'direction');
  assert.ok(Atlas.radarRange({speed:32},300)>Atlas.radarRange({speed:4},300));
});

test('both map canvases attach one live road/marker registry; the original start and ICEY have a connected guide',t=>{
  const old=global.Path2D;
  global.Path2D=class{lineTo(){}moveTo(){}closePath(){}rect(){}ellipse(){}addPath(){}};
  t.after(()=>{if(old)global.Path2D=old;else delete global.Path2D;});
  const a=Atlas.create({starts});
  const labels=[];
  const noop=()=>{},dummy=()=>({addColorStop:noop});
  const doc={defaultView:{devicePixelRatio:1},body:{dataset:{}},createElement(){return {getContext(){return {fillRect:noop};}};}};
  function surface(w,h){
    const canvas={clientWidth:w,clientHeight:h,ownerDocument:doc};
    const methods={canvas,createPattern:dummy,createLinearGradient:dummy,measureText:t=>({width:String(t).length*11}),
      fillText:t=>labels.push(t)};
    const ctx=new Proxy(methods,{get:(target,key)=>key in target?target[key]:noop});
    canvas.getContext=()=>ctx;return canvas;
  }
  const big=Maps.create(surface(750,500),{mode:'overview',atlas:a}),mini=Maps.create(surface(165,165),{atlas:a});
  assert.equal(a.registry.roadRevision,1);
  const data=a.registry.paths.get('world');
  assert.ok(data.length>City.ROADS.length);
  assert.ok(City.ROADS.every(road=>data.some(r=>r.points===road.points)));
  const goal=a.registry.points.find(p=>p.id==='icey-stone-pot-fish'&&p.kind==='sight');
  const route=a.registry.graph('foot').route(starts[0],goal);
  assert.ok(route?.points.length>3);
  assert.ok(route.lengthTotal>Math.hypot(goal.x-starts[0].x,goal.z-starts[0].z));
  // Render all districts, including the non-rectangular ones which only define .regions.
  assert.ok(City.DISTRICTS.some(d=>!d.bounds&&d.regions?.length));
  assert.ok(big.draw(starts[0],goal));
  assert.ok(mini.draw(starts[0],goal));
  assert.equal(labels.filter(text=>text==='北').length,2);
  assert.ok(labels.length>4);
  const previous=labels.length;
  big.draw(starts[0],goal);mini.draw(starts[0],goal);
  assert.equal(labels.length,previous);
  a.setMarkers('live',[{...marker('thunder','danger',starts[0].x+10,starts[0].z),radius:32}]);
  big.draw(starts[0],goal);mini.draw(starts[0],goal);
  assert.equal(labels.filter(text=>text==='北').length,4);
  big.dispose();mini.dispose();a.destroy();
});

test('piloting beyond the city reaches a one-shot river-clerk return before the outer boat and helicopter stops',()=>{
  // Isolate controller movement from scenery; real WASM/landing collisions remain covered by the vehicle suites.
  const hooks={clear:()=>true,cameraClear:()=>1,ground:()=>pad.y};
  const pose={...pad,y:pad.y-Rotor.SKID_Y,pitch:0,roll:0},entry=new Actors.Emitter(null,pose).point(Rotor.ENTRY);
  const helicopter=Vehicles.create({helicopter:Heli.create()},hooks);
  assert.ok(helicopter.board(Heli.ID,{x:pad.x+entry[0],z:pad.z+entry[2],y:pad.y}));
  for(let i=0;i<2500&&!helicopter.current().boundary;i++)helicopter.update(.09,i<200?256:1);
  const boat=Vehicles.create({boat:Boat.create()},{...hooks,ground:()=>.16});
  assert.ok(boat.board(Boat.ID,{...Boat.SPAWN,y:.16}));
  for(let i=0;i<5100&&!boat.current().boundary;i++){
    const {yaw,z}=boat.current().pose;
    const a=Math.atan2(Math.sin(-Math.PI/2-yaw),Math.cos(-Math.PI/2-yaw));
    boat.update(.08,1|(z>955?0:a>.12?4:a<-.12?8:0));
  }
  const arrivals=[],clerk=Atlas.riverClerk({starts,returnToCity:s=>arrivals.push(s)});
  for(const controller of [boat,helicopter]){
    const fs=controller.frame(false,.08,0,0);
    assert.ok(fs.vehicle.boundary);assert.ok(!fs.vehicle.blocked);
    clerk.update(fs);clerk.update(fs);
    controller.reset();clerk.update({time:10,vehicle:null,player:arrivals.at(-1)});
    assert.equal(controller.current(),null);
  }
  assert.deepEqual(arrivals.map(p=>p.id),['finance-promenade','finance-promenade']);
  clerk.destroy();
});

test('sub-metre motion follows the true pin, but does not re-run A* until cumulative motion or route context changes',()=>{
  const a=Atlas.create(),v={x:0,z:0,width:168,height:168,scale:1};
  const ctx={save(){},restore(){},setLineDash(){},beginPath(){},lineTo(){},stroke(){},moveTo(){},fillRect(){},
    fillText(){},measureText:()=>({width:30})};
  let searches=0;
  a.registry.graph=()=>({route(){searches++;return null;}});
  const p={x:0,z:0},target={id:'moving',x:25,z:10};
  const draw=()=>a.draw(ctx,v,{},'minimap',p,target);
  draw();
  for(let i=0;i<7;i++){target.x+=.5;draw();}
  assert.equal(searches,1);
  target.x+=.5;draw();assert.equal(searches,2);
  target.id='different';draw();assert.equal(searches,3);
  p.z=5;draw();assert.equal(searches,4);
  a.setRoads("test",[]);draw();assert.equal(searches,5);a.destroy();
});
