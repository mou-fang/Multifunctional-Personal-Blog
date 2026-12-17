const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const World=require('../js/city-shuttle-rail-world');
const Loops=require('../js/city-shuttle-rail-loops');
const G=require('../js/city-shuttle-geometry');
const Streets=require('../js/city-shuttle-streets');

const stops=Loops.LINES.flatMap(l=>l.stations).filter(s=>!s.legacy);
const caves=['crystal','jungle','lab','ghost404','magma'];
const station=id=>stops.find(s=>s.id===id);
const walk=process.env.CITY_RAIL_WHOLE==='1';
const b=new G.Builder('metro');
World.author(b,Loops);
const local=b.finish();
const data=walk?require('../js/city-shuttle-scene').build().packed:local.packed;
const url=fs.readFileSync(path.resolve(__dirname,'../js/city-shuttle-engine-url.js'),'utf8').split('"')[1];
const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.resolve(__dirname,'..',url)))).exports;
let solids=0;
for(let i=17;i<data.length;i+=26)if(data[i]>.5)solids++;
assert.ok(solids<e.scene_capacity());
const pointer=e.scene_buffer(solids);
const buffer=new Float32Array(e.memory.buffer,pointer,solids*26);
for(let i=0,j=0;i<data.length;i+=26)if(data[i+17]>.5){
  buffer.set(data.subarray(i,i+26),j);
  j+=26;
}
assert.equal(e.scene_commit(solids),solids);
const state=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
function follow(label,way,withBelt=false){
  const spawn=way[0];assert.ok(spawn);
  assert.equal(e.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw||0,0),1,label+' initial feet');
  const frames={ticks:0,belts:0,distance:0};
  let clock=e.world_time();
  for(const target of way.slice(1)){
    let stuck=0,done=false;
    for(let n=0;n<3600;n++){
      const [x,y,z,yaw]=state(),left=Math.hypot(target.x-x,target.z-z);
      if(left<.145){
        assert.ok(Math.abs(target.y-y)<.46,label+' elevation: '+y+' -> '+target.y);
        done=true;break;
      }
      const aim=Math.atan2(target.x-x,z-target.z),turn=Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw))*60/1.7;
      if(withBelt&&World.transport(e,1/60,17,turn,0))frames.belts++;
      else e.player_tick(1/60,17,turn,0);
      const dist=Math.hypot(state()[0]-x,state()[2]-z);
      frames.distance+=dist;frames.ticks++;
      stuck=dist<.0001?stuck+1:0;
      if(stuck>10)break;
    }
    assert.ok(done,label+' stuck at '+[...state()].slice(0,3)+' toward '+JSON.stringify(target));
  }
  assert.ok(Math.abs(e.world_time()-clock-frames.ticks/60)<.15,label+' simulated time');
  return frames;
}
test('12 new platforms have real sills and unobstructed door lanes in both directions',()=>{
  assert.equal(stops.length,12);
  const checks=[.30,.72,1.14,1.54];
  for(const s of stops)for(let u=-42;u<=42;u+=.25)for(const side of [-1,1]){
    for(const v of [1.59*side,2.25*side,2.75*side]){
      const x=s.x+s.dx*u+s.dz*v,z=s.z+s.dz*u-s.dx*v;
      assert.ok(Math.abs(e.floor_height(x,z,s.y+.12,.37)-s.y)<.02,s.id+' floor '+[u,v]);
      for(const h of checks)assert.equal(e.static_space_clear(x,s.y+h,z,.26),1,s.id+' gate '+[u,v,h]);
    }
  }
});
test('five distinct underground loops are continuously walkable both ways with the real WASM capsule',t=>{
  const lengths=new Set();
  for(const id of caves){
    const way=World.route(id,0,1).concat(...[1,2,3,4].map(i=>World.route(id,i,(i+1)%5).slice(1)));
    assert.equal(station(id).y,-94);
    assert.ok(way.every(p=>Math.abs(p.y-station(id).y)<16));
    for(const i of [0,1,2,3,4])assert.ok(way.some(p=>p.x===World.anchor(id,i).x&&p.z===World.anchor(id,i).z));
    const out=follow(id,way),back=follow(id,way.slice().reverse());
    assert.ok(Math.abs(out.distance-back.distance)<.5);
    t.diagnostic(id+' '+out.distance.toFixed(2)+' m / '+back.distance.toFixed(2)+' m');
    lengths.add(Math.round(out.distance));
  }
  assert.equal(lengths.size,5);
});
test('710 machine hold has a walkable spur beyond checkpoint 04, independent of surface 701',()=>{
  const a=World.anchor('magma',4),s=station('magma');
  const trip=follow('710',[a,{...a,x:a.x+27*s.dx,z:a.z+27*s.dz},a]);
  assert.ok(trip.distance>53);
  assert.ok(local.objects.some(o=>o.id.includes('/loop-magma/drum-')));
});
test('street stairs, transfer and 94m climb run in both directions; centre runner accelerates descent',t=>{
  let passages=0;
  for(const s of stops){
    const way=World.access(s.id);if(!way.length)continue;
    const out=follow(s.id,way),back=follow(s.id,way.slice().reverse());
    t.diagnostic(s.id+' street / transfer '+out.distance.toFixed(2)+' m / '+back.distance.toFixed(2)+' m');
    if(s.id==='icey-jct')assert.equal(way.at(-1).y,station('icey').y);
    if(s.id==='crystal'){
      const ride=follow('slide',way.slice().reverse(),true);
      assert.ok(way.at(-1).y-way[0].y>=94);
      assert.ok(ride.belts>400&&ride.ticks<back.ticks*.5);
      t.diagnostic('slide '+(ride.ticks/60).toFixed(2)+' s, '+ride.belts+' native ride ticks');
    }
    passages++;
  }
  assert.equal(passages,8);
});
test('static scene stays within the authored object and collision budgets',t=>{
  assert.ok(local.objects.length<16500);
  assert.ok(local.objects.filter(o=>o.values[17]>.5).length<3500);
  assert.equal(new Set(local.objects.map(o=>o.id)).size,local.objects.length);
  t.diagnostic(JSON.stringify({whole:walk,static:data.length/26,solids,authored:local.objects.length}));
});

test('all four live lane runs follow true 3D geometry and return the player to a clear checkpoint',()=>{
  for(const id of caves.slice(0,4)){
    const scene={id,active:true,phase:'dash',stage:4,gateCount:id==='crystal'?7:id==='ghost404'?6:8};
    const out=World.anchor(id,4),back=World.anchor(id,1);
    let last=null,dist=0;
    for(let i=0;i<=100;i++){
      const r={...scene,raceProgress:i/100,lane:2,target:i%3+1};
      const {state,landing,pose}=World.dash(r);
      assert.ok(state.every(Number.isFinite));
      assert.equal(landing.x,back.x);
      assert.equal(landing.y,back.y);
      if(i===0)assert.equal(Math.hypot(pose.x-out.x,pose.z-out.z),0);
      if(i===100){
        assert.equal(Math.hypot(pose.x-back.x,pose.z-back.z),0);
        assert.equal(e.reset_player(landing.x,landing.y,landing.z,landing.yaw,0),1);
      }
      if(i===30){
        const left=World.dash({...r,lane:1}).pose;
        const right=World.dash({...r,lane:3}).pose;
        assert.ok(Math.hypot(left.x-right.x,left.z-right.z)>2);
      }
      const builder=new G.Builder('movie');
      World.draw(builder,12*i/100,state,r,false);
      assert.ok(builder.objects.some(o=>o.id.includes('/pilot-')));
      assert.ok(builder.objects.some(o=>o.id.includes('/target-')));
      assert.ok(builder.objects.length<220);
      if(last)dist+=Math.hypot(pose.x-last.x,pose.y-last.y,pose.z-last.z);
      last=pose;
    }
    assert.ok(dist>145,id+' ride is too short: '+dist);
  }
});
test('distinct scene actors animate, pause for reduced motion and stay out of collision geometry',()=>{
  const marks={crystal:'ore-cart-',jungle:'kite-',lab:'giant',ghost404:'reject-',magma:'shutter-',kowloon:'tour-',wild:'bee-',orange:'whale'};
  for(const [id,mark] of Object.entries(marks)){
    const s=station(id);
    function run(time,still){
      const b=new G.Builder('cast');
      World.draw(b,time,[s.x,s.y+1.6,s.z],{id,stage:1,phase:'play',active:true,waypoint:World.anchor(id,1)},still);
      assert.ok(b.objects.some(o=>o.id.includes('/'+mark)),id);
      assert.ok(b.objects.every(o=>!o.values[17]));
      return b.finish().packed;
    }
    assert.deepEqual(run(2,true),run(3,true));
    assert.notDeepEqual(run(2,false),run(3,false));
  }
  assert.equal(World.dash({active:false,phase:'dash',id:'crystal',stage:4}),null);
});
test('two independent escalator belts carry an idle capsule in opposite directions and yield to sideways input',t=>{
  const s=station('crystal');
  for(const side of [-1,1]){
    const u=side<0?165:28,y=s.y+(u-18.5)*94.36/156.5;
    const x=s.x-u*s.dx+side*.89*s.dz,z=s.z-u*s.dz-side*.89*s.dx;
    assert.equal(e.reset_player(x,y+.44,z,.37,0),1);
    assert.equal(World.transport(e,1/60,4),false);
    let ticks=0;
    for(;ticks<4200;ticks++)if(!World.transport(e,1/60,0))break;
    t.diagnostic('belt '+side+' '+ticks+' ticks / final feet '+state()[1].toFixed(2)+'m');
    assert.ok(ticks>3280&&ticks<4000);
    assert.ok(Math.abs(state()[1]-(side<0?-94:.36))<.26);
    assert.ok(Math.abs(state()[3]-.37)<.001);
  }
});
test('authoring exports real material, fluid, stone, prism and double-sided station atlas records',()=>{
  const mats=Array.from(local.objects,o=>o.values[o.values[16]===3?12:10]);
  for(const material of [51,52,53])assert.ok(mats.filter(x=>x===material).length>20);
  const panels=local.objects.filter((o,i)=>mats[i]===54);
  assert.equal(panels.length,48);
  assert.equal(new Set(panels.map(o=>o.values[18])).size,12);
  assert.ok(panels.every(o=>o.values[17]===0));
});
test('lab skiff breaks the CBD spring, clears the live concourse and hands back the actual camera',()=>{
  assert.equal(World.fountain({id:'lab',active:true,phase:'dash'}),null);
  const origin={x:1110,y:.374,z:-388,yaw:.046,pitch:.419};
  for(const reducedMotion of [false,true]){
    let high=0;
    for(let k=0;k<=126;k++){
      const q={id:'lab',phase:'fountain',active:true,reducedMotion,origin,elapsed:k/60};
      const {state:eye,pose,rider}=World.fountain(q);
      high=Math.max(high,pose.y);
      assert.ok(eye.every(Number.isFinite));
      assert.equal(e.static_space_clear(eye[0],eye[1],eye[2],.25),1,'skiff camera '+k);
      assert.equal(e.static_space_clear(pose.x,pose.y+.91,pose.z,.57),1,'skiff body '+k);
      if(k===126){
        assert.equal(rider,false);
        for(const [i,v] of [origin.x,origin.y+1.64,origin.z,origin.yaw,origin.pitch].entries())assert.ok(Math.abs(eye[i]-v)<1e-5);
      }
      if(k%12===0){
        const scene=new G.Builder('metro');
        World.draw(scene,k/60,eye,q,reducedMotion);
        assert.ok(scene.objects.some(o=>o.id.includes('/escaping-nose')));
        assert.ok(scene.objects.every(o=>o.values[17]===0));
        assert.ok(scene.objects.length<176);
      }
    }
    assert.ok(high>8.7&&high<10);
  }
});
// A second WASM scene makes decoration opaque to a small clearance probe.
// This deliberately does NOT replace the interactive, true-solid tests above.
function shell(includeGuideways){
  const b=new G.Builder('metro');
  World.author(b,Loops);
  if(includeGuideways)Loops.infrastructure(b);
  const shapes=b.finish().packed,n=shapes.length/26;
  const probe=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.resolve(__dirname,'..',url)))).exports;
  const addr=probe.scene_buffer(n);
  const packed=new Float32Array(probe.memory.buffer,addr,n*26);
  packed.set(shapes);
  for(let i=17;i<packed.length;i+=26)packed[i]=1;
  assert.equal(probe.scene_commit(n),n);
  return probe;
}
test('Kowloon arcade leaves both street pavements, four alley mouths and the rear doors visible',t=>{
  const probe=shell(true),r=Streets.ROADS.find(q=>q.id==='oldtown-centre-local');
  let checks=0;
  function clear(x,z){
    for(const h of [.84,1.06,1.32,1.6,1.92,2.14]){
      if(!probe.static_space_clear(x,h,z,.28))assert.fail('hidden pavement at '+[x,h,z]);
      checks++;
    }
  }
  for(const seg of Streets.segments(r).segments){
    if(seg.b[0]<-682||seg.a[0]>-554)continue;
    const steps=Math.ceil(seg.length/.05);
    for(let i=0;i<=steps;i++)for(const side of [-1,1]){
      for(const margin of [.25,1,1.65,2.02,2.45,2.98]){
        const p=Streets.sample(r,seg.start+seg.length*i/steps,side*(r.width/2+margin));
        if(p.x>=-676&&p.x<=-560)clear(p.x,p.z);
      }
    }
  }
  for(let x=-666;x<=-550;x+=.1)for(const dz of [-.42,0,.42])clear(x,1569.2+dz);
  for(const x of [-642.55,-627.25,-613.55,-597.4,-637.3,-591.9]){
    for(let z=1569.2;z<=1572.5;z+=.05)for(const dx of [-.4,0,.4])clear(x+dx,z);
  }
  assert.ok(checks>190000);
  t.diagnostic(JSON.stringify({checks}));
});
if(walk)test('one uninterrupted outing from the arcade to the photo dais, line one platform and back',t=>{
  const stationPath=World.access('kowloon').slice().reverse();
  const promenade=[
    [-650,.43,1554.4],[-661,.43,1554.85],[-668,.43,1555],[-668,.48,1553.4],
    [-668,.43,1555],[-660.65,.43,1554.84],[-660.65,.36,1542.6],[-658,.36,1542.6]
  ].map(([x,y,z])=>({x,y,z}));
  const way=promenade.concat(stationPath,[{x:-634,y:25,z:1560},{x:-634,y:25,z:1562.3}]);
  const result=follow('Kowloon arcade',way.concat(way.slice(0,-1).reverse()));
  assert.ok(result.distance>237);
  t.diagnostic(JSON.stringify(result));
});
test('render-only shell clears the two track envelopes at 65 cm spacing (not vehicle physics)',t=>{
  const probe=shell(false);
  let samples=0;
  for(const line of Loops.LINES)for(let m=0;m<line.length;m+=.65){
    const p=Loops.sample(line,m);
    for(const lane of [-1,1])for(const j of [-1.31,0,1.31])for(const h of [.16,1.1,2.44]){
      const offset=lane*Loops.OFFSET+j;
      if(!probe.static_space_clear(p.x+p.dz*offset,p.y+h,p.z-p.dx*offset,.18))
        assert.fail(line.id+' obstructed view at '+[m,lane,j,h]);
      samples++;
    }
  }
  t.diagnostic(samples+' visual train probes');
});
test('authored scenery leaves all street access, transfer, story paths and every chase sight line clear',t=>{
  const probe=shell(true);
  function inspect(id,way){
    let checks=0;
    for(let i=1;i<way.length;i++){
      const a=way[i-1],b=way[i],n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.06);
      if(!n)continue;
      for(let j=0;j<=n;j++)for(const h of [.7,.95,1.20,1.56]){
        const pos=[a.x+(b.x-a.x)*j/n,a.y+(b.y-a.y)*j/n+h,a.z+(b.z-a.z)*j/n];
        if(!probe.static_space_clear(...pos,.28))assert.fail(id+' scenery in walk at '+pos);
        checks++;
      }
    }
    return checks;
  }
  let accessChecks=0,storyChecks=0,cameraChecks=0;
  for(const s of stops)accessChecks+=inspect(s.id,World.access(s.id));
  for(const id of caves){
    const way=World.route(id,0,1).concat(...[1,2,3,4].map(n=>World.route(id,n,(n+1)%5).slice(1)));
    storyChecks+=inspect(id,way);
    if(id==='magma'){
      const a=World.anchor(id,4);
      storyChecks+=inspect('710',[a,{...a,x:a.x-27}]);
      continue;
    }
    for(const lane of [1,1.5,2,2.5,3])for(const reducedMotion of [false,true]){
      for(let i=0;i<=900;i++){
        const opt={id,stage:4,phase:'dash',active:true,lane,reducedMotion,raceProgress:i/900};
        const {state:[x,y,z],pose:r}=World.dash(opt),lift=id==='jungle'?1.57:1.08;
        const check=(type,px,py,pz,radius)=>{
          if(!probe.static_space_clear(px,py,pz,radius))assert.fail(id+' '+type+' at '+[i,lane,reducedMotion,px,py,pz]);
          cameraChecks++;
        };
        check('camera',x,y,z,.275);
        if(!reducedMotion){
          for(const [h,w] of [[.46,.37],[.85,.57],[1.33,.64],[1.72,.34],[lift,.63]])
            check('rider',r.x,r.y+h,r.z,w);
        }
        for(let k=1;k<=6;k++)check('sight',x+(r.x-x)*k/7,y+(r.y+lift-y)*k/7,z+(r.z-z)*k/7,.11);
      }
    }
  }
  t.diagnostic(JSON.stringify({accessChecks,storyChecks,cameraChecks}));
});
test('outer rails taper to the central island; hands-free and accelerated riders can step off',t=>{
  const s=station('crystal');
  function start(u,side,width,yaw){
    const x=s.x-u*s.dx+side*width*s.dz,z=s.z-u*s.dz-side*width*s.dx;
    const y=s.y+(u-18.5)*94.36/156.5;
    assert.equal(e.reset_player(x,y+.37,z,yaw,0),1);
    assert.ok(Math.hypot(state()[0]-x,state()[2]-z)<.01,'placed on chosen lane');
  }
  let cases=0,exits=0;
  for(const hz of [30,60,90,120])for(const side of [-1,1]){
    const dt=1/hz,yaw=-side*Math.PI/2;
    for(const flags of [0,17])for(const width of [.65,1.84,1.97,2.06]){
      start(side<0?165:53,side,width,yaw);
      let ticks=0;
      for(;ticks<75*hz;ticks++){
        const [x,y,z]=state();
        if(!World.transport(e,dt,flags))break;
        const delta=Math.hypot(state()[0]-x,state()[2]-z);
        assert.ok(delta<=10.81*dt+.001,'no jump on the belt');
        assert.ok(Math.abs(state()[1]-y)<.41);
        assert.ok(Math.abs(state()[3]-yaw)<.001);
      }
      assert.ok(ticks>9*hz&&ticks<67*hz);
      assert.ok(Math.abs(state()[1]-(side<0?-94:.36))<.45);
      if(side<0)assert.ok(Math.abs(state()[2]-s.z)<.91);
      cases++;
    }
    // Strafe towards the centre without pressing forward. Releasing the
    // keys in the neutral lane must actually stop the player.
    start(100,side,1.84,yaw);
    for(let k=0;k<Math.ceil(.22*hz);k++)assert.ok(World.transport(e,dt,0));
    const before=state().slice();
    for(let k=0;k<hz*1.3&&Math.abs(state()[2]-s.z)>.136;k++){
      assert.equal(World.transport(e,dt,4),false);
      e.player_tick(dt,4,0,0);
    }
    assert.ok(Math.abs(state()[2]-s.z)<.16);
    assert.ok(Math.abs(state()[0]-before[0])<.01);
    const stop=state().slice(0,3);
    for(let i=0;i<hz;i++){
      assert.equal(World.transport(e,dt,0),false);
      e.player_tick(dt,0,0,0);
    }
    assert.deepEqual(state().slice(0,3),stop);
    start(100,side,1.84,yaw+Math.PI);
    const from=state()[0];
    for(let k=0;k<hz;k++){
      assert.equal(World.transport(e,dt,1),false);
      e.player_tick(dt,1,0,0);
    }
    assert.ok(side*(state()[0]-from)>1.66,'walk against the belt');
    for(const flags of [2,4,8,1024,2048])assert.equal(World.transport(e,dt,flags),false);
    exits++;
  }
  t.diagnostic(JSON.stringify({cases,exits}));
});
test('the spring camera keeps the rider above the opaque hull and inside the narrow phone view',t=>{
  const origin={x:1110,y:.374,z:-388,yaw:.046,pitch:.419};
  const testEngine=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.resolve(__dirname,'..',url)))).exports;
  let views=0;
  for(const reducedMotion of [false,true])for(let tick=0;tick<=188;tick++){
    const q={id:'lab',phase:'fountain',active:true,reducedMotion,origin,elapsed:tick/120};
    const {state:eye,rider}=World.fountain(q);
    if(!rider)continue;
    const b=new G.Builder('probe');World.draw(b,tick/120,eye,q,reducedMotion);
    const walls=b.objects.filter(o=>o.id.includes('/escaping-')&&!/helmet|visor|jacket|rider-arm|windscreen/.test(o.id));
    const ptr=testEngine.scene_buffer(walls.length);
    const buf=new Float32Array(testEngine.memory.buffer,ptr,walls.length*26);
    walls.forEach((o,i)=>{buf.set(o.values,i*26);buf[i*26+17]=1;});
    assert.equal(testEngine.scene_commit(walls.length),walls.length);
    const [x,y,z,yaw,pitch]=eye;
    for(const key of ['helmet','jacket','visor']){
      const [a,c,d]=b.objects.find(o=>o.id.endsWith('escaping-'+key)).values;
      const u=(a-x)*Math.cos(yaw)+(d-z)*Math.sin(yaw);
      const along=(a-x)*Math.sin(yaw)-(d-z)*Math.cos(yaw);
      const v=(c-y)*Math.cos(pitch)-along*Math.sin(pitch);
      const depth=along*Math.cos(pitch)+(c-y)*Math.sin(pitch);
      assert.ok(depth>.36&&Math.abs(u)<depth*.62*.5&&Math.abs(v)<depth*.62);
      const n=Math.ceil(Math.hypot(a-x,c-y,d-z)/.038);
      for(let k=0;k<n;k++){
        const p=[x+(a-x)*k/n,y+(c-y)*k/n,z+(d-z)*k/n];
        if(!testEngine.static_space_clear(...p,.014))assert.fail(key+' hidden by skiff at '+tick);
      }
      views++;
    }
  }
  assert.equal(views,1128);
  t.diagnostic(views+' helmet, visor and jacket paths through moving hull');
});
test('both approaches to the abandoned station show the real giant facing the front, then yield immediately',()=>{
  const s=station('lab'),card={mode:'preview',token:87,actionLabels:[],exitLabel:''};
  for(const direction of [1,-1])for(const phase of ['seated','driving']){
    const vehicle={phase,direction,stationId:'lab',speed:0,rideId:'L2-'+direction,doors:true};
    const event={id:'arrival',active:true,stationId:'lab',phase:'cab',stage:0,approach:direction};
    const shot=World.labArrival();
    const camera=shot.view(event,vehicle,card,0);
    assert.ok(camera.every(Number.isFinite));
    const [x,y,z,yaw,pitch]=camera;
    assert.equal(e.static_space_clear(x,y,z,.31),1);
    const b=new G.Builder('peek');World.draw(b,1,camera,event,true);
    const head=b.objects.find(q=>q.id.endsWith('/giant')).values;
    const eyes=b.objects.filter(q=>q.id.includes('/giant-eye-'));
    assert.equal(eyes.length,2);
    for(const p of [head,...eyes.map(q=>q.values)]){
      assert.ok(direction*((p[0]-s.x)*s.dx+(p[2]-s.z)*s.dz)>43);
      const dx=p[0]-x,dy=p[1]-y,dz=p[2]-z;
      const along=dx*Math.sin(yaw)-dz*Math.cos(yaw),side=dx*Math.cos(yaw)+dz*Math.sin(yaw);
      const depth=along*Math.cos(pitch)+dy*Math.sin(pitch),up=dy*Math.cos(pitch)-along*Math.sin(pitch);
      assert.ok(depth>6&&Math.abs(side/depth)<.29&&Math.abs(up/depth)<.53,'face outside portrait');
      assert.ok(e.static_camera_distance(x,y,z,p[0],p[1],p[2])>.99);
      if(p!==head)assert.ok(Math.hypot(dx,dz)<Math.hypot(head[0]-x,head[2]-z),'turned away');
    }
    assert.deepEqual(shot.view(event,vehicle,card,0),camera);
    assert.equal(shot.skip({token:86,action:0}),false);
    assert.equal(shot.skip({token:87,action:1}),false);
    assert.equal(shot.skip({token:87,action:0}),true);
    assert.equal(shot.view(event,vehicle,card,.03),null);
    const live=World.labArrival();
    assert.ok(live.view(event,vehicle,card,.01));
    assert.ok(live.view(event,vehicle,card,1.40));
    assert.equal(live.view(event,vehicle,card,.06),null);
    for(const moved of [{flags:1},{turnX:.05},{turnY:-.08}])
      assert.equal(World.labArrival().view(event,vehicle,card,0,moved),null);
    for(const kind of ['cab','invasion','result','offer','quest'])
      assert.equal(World.labArrival().view(event,vehicle,{...card,mode:kind},.03),null);
    for(const name of ['dash','fountain','walk','play'])
      assert.equal(World.labArrival().view({...event,phase:name},vehicle,card,0),null);
    assert.equal(World.labArrival().view(event,{...vehicle,phase:'leaving'},card,0),null);
    assert.equal(World.labArrival().view(event,{...vehicle,speed:2},card,0),null);
  }
});
