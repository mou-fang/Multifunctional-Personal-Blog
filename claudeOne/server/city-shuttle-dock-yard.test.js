const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),vm=require("node:vm");
const Scene=require("../js/city-shuttle-scene");
const City=require("../js/city-shuttle-city");
const Life=require("../js/city-shuttle-life");
const Frontages=require("../js/city-shuttle-frontages");
const Rail=require("../js/city-shuttle-rail-loops");
const RailWorld=require("../js/city-shuttle-rail-world");
let verified=0;
const root=path.resolve(__dirname,"..");
const wasm=fs.readFileSync(path.join(root,fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1]));
const scene=Scene.build(),partById=new Map(scene.objects.map(o=>[o.id,o]));
const yardSites=scene.sites.filter(s=>/^metro\/(?:dock-yard-|vehicle-dock-yard-)/.test(s.id));
const records=yardSites.flatMap(s=>s.streetObjects);
const yardParts=yardSites.flatMap(s=>scene.objects.slice(s.start,s.start+s.count));
const yardIds=new Set(yardParts.map(o=>o.id));
// Reconstruct the pre-tea grass only: the later shift-row ramp is bolted
// 33 mm into the tea island. Removing the island but not its two joining
// triangles leaves a floating lip at z=-861. Keep the rest of both phases.
const rampIds=["east-port/shift-row/tea-ramp-w","east-port/shift-row/tea-ramp-e"];
const afterGrass=new Set([...yardIds,...rampIds]);
const baselinePacked=new Float32Array((scene.objects.length-afterGrass.size)*Scene.STRIDE);
scene.objects.filter(o=>!afterGrass.has(o.id)).forEach((o,i)=>baselinePacked.set(o.values,i*Scene.STRIDE));
const signature=buffer=>crypto.createHash("sha256").update(Buffer.from(buffer.buffer,buffer.byteOffset,buffer.byteLength)).digest("hex");
const route=Frontages.YARD_ROUTE;
const samples=[.30,.72,1.14,1.54]; // Native standing capsule probes.
async function loadWorld(data){
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm);
  const count=data.length/Scene.STRIDE,ptr=e.scene_buffer(count);
  new Float32Array(e.memory.buffer,ptr,data.length).set(data);
  assert.equal(e.scene_commit(count),count);
  return e;
}
function rectFor(o){
  const v=o.values;
  if(v[16]===3){
    return [Math.min(v[0],v[3],v[6]),Math.min(v[1],v[4],v[7]),Math.min(v[2],v[5],v[8]),
      Math.max(v[0],v[3],v[6]),Math.max(v[1],v[4],v[7]),Math.max(v[2],v[5],v[8])];
  }
  const [x,y,z,w,h,d,yaw]=v,[pitch,roll]=v.slice(24);
  const [sy,cy,sp,cp,sr,cr]=[Math.sin(yaw),Math.cos(yaw),Math.sin(pitch),Math.cos(pitch),Math.sin(roll),Math.cos(roll)];
  // Shader YXZ rotation: rotate roll, then pitch, then yaw. Bounding boxes
  // deliberately enclose curved pieces rather than treating them as invisible.
  const basis=[
    [cy*cr+sy*sp*sr,-cy*sr+sy*sp*cr,sy*cp],
    [cp*sr,cp*cr,-sp],[-sy*cr+cy*sp*sr,sy*sr+cy*sp*cr,cy*cp]
  ];
  const [rx,ry,rz]=basis.map(m=>Math.abs(m[0])*w+Math.abs(m[1])*h+Math.abs(m[2])*d);
  return [x-rx,y-ry,z-rz,x+rx,y+ry,z+rz];
}
function lines(xs){
  return xs.slice(1).map((p,i)=>[xs[i],p]);
}
function distance(x,z,a,b){
  const dx=b[0]-a[0],dz=b[2]-a[2],len=dx*dx+dz*dz;
  const u=len?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/len)):0;
  return Math.hypot(x-a[0]-u*dx,z-a[2]-u*dz);
}
function capsule(e,x,y,z){
  return samples.every(row=>e.static_space_clear(x,y+row,z,.24)===1);
}
function sampleWalk(e,points){
  let count=0,low=Infinity,high=-Infinity,maxStep=0;
  for(const [a,b] of lines(points)){
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),n=Math.ceil(l/.10);
    for(const offset of [-.65,-.325,0,.325,.65]){
      let previous=null;
      for(let i=0;i<=n;i++){
        const x=a[0]+i/n*dx+offset*dz/l,z=a[1]+i/n*dz-offset*dx/l;
        const y=e.floor_height(x,z,.65,1.2);
        assert.ok(Number.isFinite(y)&&capsule(e,x,y,z),`blocked x=${x} y=${y} z=${z}`);
        if(previous!=null)maxStep=Math.max(maxStep,Math.abs(y-previous));
        previous=y;low=Math.min(y,low);high=Math.max(y,high);count++;
      }
    }
  }
  return {count,low,high,maxStep:Number(maxStep.toFixed(3))};
}
function walk(e,points){
  const [x,z]=points[0],y=e.floor_height(x,z,.64,1.2);
  const state=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  assert.equal(e.reset_player(x,y,z,0,0),1);
  assert.ok(Math.hypot(state()[0]-x,state()[2]-z)<.002,"no nudge at spawn");
  let ticks=0,metres=0;
  for(const [tx,tz] of points.slice(1)){
    let step=0;
    while(Math.hypot(state()[0]-tx,state()[2]-tz)>.069&&step++<2400){
      const s=state(),x0=s[0],z0=s[2],want=Math.atan2(tx-x0,z0-tz)-s[3];
      e.player_tick(1/60,1,Math.atan2(Math.sin(want),Math.cos(want))*60/1.7,0);
      const live=state();metres+=Math.hypot(live[0]-x0,live[2]-z0);ticks++;
      assert.equal(live[7],0,`unexpected collision at ${live[0]},${live[2]}`);
      assert.equal(e.player_crouched(),0);
    }
    assert.ok(step<2400&&Math.hypot(state()[0]-tx,state()[2]-tz)<.07,`missed ${tx},${tz}`);
  }
  return {ticks,metres:Number(metres.toFixed(3))};
}
test("stable semantic IDs point to real road-car, painted awning and solid sign instances in the live city package", t=>{
  const partIds=new Set(),features=new Set();
  for(const r of records){
    assert.ok(!features.has(r.id));features.add(r.id);
    assert.equal(r.render,"native-webgl2-instanced");
    assert.ok(r.instanceRefs.length>=4);
    for(const id of r.instanceRefs){
      assert.ok(!partIds.has(id)&&yardIds.has(id)&&partById.has(id),id);partIds.add(id);
    }
  }
  const vehicles=records.filter(r=>r.kind==="vehicle"&&r.placement==="curb"&&r.stationary);
  assert.equal(vehicles.length,3);
  for(const r of vehicles){
    const objects=r.instanceRefs.map(id=>partById.get(id));
    assert.ok(objects.some(o=>o.id.endsWith("chassis")&&o.values[17]===1));
    assert.ok(objects.filter(o=>o.id.endsWith("rubber")&&o.values[17]===1).length>=4);
    assert.ok(objects.filter(o=>o.id.includes("headlight-")).every(o=>o.values[12]===0));
    assert.ok(objects.every(o=>!o.id.replace(/driver-wiper$/,"").includes("driver")));
  }
  const signs=records.filter(r=>r.kind==="sign"&&r.mount==="projecting");
  assert.equal(signs.length,2);
  for(const sign of signs){
    const group=sign.instanceRefs.map(id=>partById.get(id));
    const body=group.find(o=>o.id.endsWith("-body"));
    assert.ok(body&&body.values[17]===1);
    assert.ok(body.values[1]-body.values[4]>4.50);
    assert.ok(group.some(o=>o.id.includes("-border-")&&o.values[12]>1));
  }
  const eye=records.filter(r=>r.kind==="street-prop"&&r.y>=r.groundY&&r.y-r.groundY<=4);
  assert.ok(eye.length>=10);
  const high=records.filter(r=>r.kind==="street-prop"&&r.y-r.groundY>4&&r.y-r.groundY<=15);
  assert.equal(high.length,2);
  verified++;
  t.diagnostic(JSON.stringify({scene:signature(scene.packed),baseline:signature(baselinePacked),addedParts:yardParts.length,
    solidParts:yardParts.filter(o=>o.values[17]===1).length,uniquePropInstances:partIds.size,
    semantic:{vehicles:vehicles.length,signs:signs.length,eye:eye.length,overhead:high.length}}));
});
test("east-port candidate was a real clear 20 × 21 m patch, not a road, authored lot or rail station", async t=>{
  const [x0,z0,x1,z1]=Frontages.YARD_BOUNDS;
  for(const id of rampIds){
    const ramp=partById.get(id);
    assert.ok(ramp&&ramp.values[16]===3&&ramp.values[17]===1,id);
    const [xmin,,zmin,xmax,,zmax]=rectFor(ramp);
    assert.ok(xmin>=1483&&xmax<=1486&&zmin<z0&&zmax>z0&&zmax-z0<.034,id);
  }
  const e=await loadWorld(baselinePacked);
  let samples=0,min=Infinity,max=-Infinity;
  for(let x=x0;x<=x1;x+=.5)for(let z=z0;z<=z1;z+=.5){
    const y=e.floor_height(x,z,.56,1.2);
    assert.ok(Number.isFinite(y));assert.ok(capsule(e,x,y,z));
    assert.equal(e.floor_material(x,z,.56,1.2),7,"grass was not already paved");
    min=Math.min(y,min);max=Math.max(y,max);samples++;
  }
  assert.ok(max-min<.001);
  const before=scene.objects.filter(o=>{
    if(afterGrass.has(o.id))return false;
    const [xmin,ymin,zmin,xmax,ymax,zmax]=rectFor(o);
    return xmin<x1&&xmax>x0&&zmin<z1&&zmax>z0&&ymax>max+.035&&ymin<max+15;
  });
  assert.deepEqual(before.map(o=>o.id),[]);
  let road=Infinity,station=Infinity,egress=Infinity,track=Infinity;
  const portals=Rail.LINES.flatMap(l=>l.stations.flatMap(s=>RailWorld.access(s.id)));
  const tracks=Rail.LINES.flatMap(l=>Array.from({length:Math.ceil(l.length/8)},(_,i)=>[Rail.track(l,i*8,1),Rail.track(l,i*8,-1)]).flat());
  for(const o of yardParts){
    const [xmin,,zmin,xmax,,zmax]=rectFor(o),x=(xmin+xmax)/2,z=(zmin+zmax)/2,radius=Math.hypot(xmax-xmin,zmax-zmin)/2;
    for(const r of City.ROADS)for(const [a,b] of lines(r.points))
      road=Math.min(road,distance(x,z,a,b)-r.width/2-radius);
    for(const l of Rail.LINES)for(const s of l.stations)station=Math.min(station,Math.hypot(s.x-x,s.z-z)-radius);
    for(const p of portals)egress=Math.min(egress,Math.hypot(p.x-x,p.z-z)-radius);
    for(const p of tracks)track=Math.min(track,Math.hypot(p.x-x,p.z-z)-radius-4);
  }
  assert.ok(road>8,"checked parts, not only the site midpoint");
  assert.ok(station>500);
  assert.ok(egress>450);
  assert.ok(track>50);
  verified++;
  t.diagnostic(JSON.stringify({bounds:Frontages.YARD_BOUNDS,detachedRamp:rampIds,baselineFloor:[min,max],samples,absenceOfMeshes:true,
    nearestRoadEdgeLowerBound:road,nearestStationLowerBound:station,railAccessLowerBound:egress,trackLowerBound:track}));
});
test("real WASM avatar walks both directions, along the tea access leg, and doesn't pass through the parked vehicle shell",async t=>{
  const e=await loadWorld(scene.packed);
  const trayRoute=[[1484.5,-847.65],[1489.14,-847.65]];
  const strip=sampleWalk(e,route),branch=sampleWalk(e,trayRoute);
  assert.ok(strip.maxStep<.10,"forbidden curb step on the through walk");
  const journeys=[walk(e,route),walk(e,route.slice().reverse()),walk(e,trayRoute)];
  assert.ok(journeys[0].metres>=53&&journeys[1].metres>=53&&journeys[2].metres>=4.5);
  const island=e.floor_height(1482.1,-854.1,.51,1.2),road=e.floor_height(1477.9,-854.10,.51,1.2);
  assert.ok(Math.abs(island-road-.17)<.003,"real walkable step, not a decorative texture");
  const van=records.find(r=>r.id.includes("vehicle-dock-yard-van"));
  assert.equal(e.static_space_clear(van.x,.92,van.z+2,.24),0,"body must block");
  assert.equal(e.static_space_clear(van.x-1.60,.92,van.z+2,.24),1,"drive side is accessible");
  for(const a of Frontages.YARD_ANCHORS){
    const y=e.floor_height(a.x,a.z,a.y+.086,.21);
    assert.ok(Math.abs(y-a.y)<.002);
    assert.ok(e.static_space_clear(a.x,y+1.42,a.z,.23),a.id);
  }
  // Slide a stricter 15 m mask over this one proof boundary at 0.25 m.
  // Use actual solid volumes above the grade, never a painted line alone.
  const [x0,z0,x1,z1]=Frontages.YARD_BOUNDS;
  const w=(x1-x0)*4+1,h=(z1-z0)*4+1,table=Array.from({length:h+1},()=>new Uint16Array(w+1));
  for(let row=0;row<h;row++)for(let col=0;col<w;col++){
    const x=x0+col*.25,z=z0+row*.25;
    const hit=[.63,1.03,1.39].some(y=>!e.static_space_clear(x,y,z,.034));
    table[row+1][col+1]=table[row][col+1]+table[row+1][col]-table[row][col]+Number(hit);
  }
  let scanWindows=0,leastPhysicalHits=Infinity;
  for(let row=0;row+61<=h;row++)for(let col=0;col+61<=w;col++){
    const hits=table[row+61][col+61]-table[row+61][col]-table[row][col+61]+table[row][col];
    leastPhysicalHits=Math.min(leastPhysicalHits,hits);scanWindows++;
  }
  assert.ok(leastPhysicalHits>25,"the local proof has no sampled 15m × 15m blank window");
  verified++;
  t.diagnostic(JSON.stringify({strip,branch,localMask:{scanWindows,leastPhysicalHits,step:.25},probeSpheres:4*(strip.count+branch.count),walkBoth:journeys,
    curbRise:island-road,activityPosts:Frontages.YARD_ANCHORS.length}));
});
test("the live City Shuttle worker uses all yard meshes and the resident registry includes the four real local activities",async t=>{
  const city=new Life.World();
  const locals=city.people.filter(o=>o.id.startsWith("dock-yard-"));
  assert.equal(locals.length,4);
  assert.deepEqual(locals.map(o=>o.mode),["eat","sit","talk","sit-phone"]);
  assert.ok(locals.every(o=>o.speed===0&&records.some(r=>r.activity===o.activityAnchor)));
  const out=[];
  const env={WebAssembly,Float32Array,Uint8Array,performance,postMessage:m=>out.push(m),
    fetch:async()=>({ok:true,arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)})};
  env.self=env;const context=vm.createContext(env);
  env.importScripts=(...files)=>{for(const name of files.map(f=>f.split("?")[0]))
    vm.runInContext(fs.readFileSync(path.join(root,"js",name),"utf8"),context,{filename:name});};
  env.importScripts("city-shuttle-worker.js");
  await env.onmessage({data:{type:"init",control:"walk",wasmUrl:"local",stride:Scene.STRIDE,
    spawn:{id:"dock-yard-sample",x:1484.50,y:.35,z:-842.1,yaw:.09,pitch:0}}});
  assert.equal(out[0]?.type,"ready",JSON.stringify(out[0]));
  assert.ok(out[0].objects>=scene.objects.length);
  await env.onmessage({data:{type:"frame",serial:1,view:"original",dt:0,flags:0,turnX:0,turnY:0,aspect:16/9,perspective:"first"}});
  const f=out.find(o=>o.type==="frame");
  assert.ok(f?.player&&f.people.length>=4);
  assert.ok(f.audio.some(source=>source.id==="dock-yard-conversation"&&source.kind==="crowd"&&source.gain>0));
  assert.ok(f.geometry.length>0&&f.scene.length>=scene.packed.length);
  for(const r of records){
    const o=partById.get(r.instanceRefs[0]),j=scene.objects.indexOf(o)*scene.stride;
    assert.deepEqual(Array.from(f.scene.slice(j,j+scene.stride)),Array.from(scene.packed.slice(j,j+scene.stride)));
  }
  verified++;
  t.diagnostic(JSON.stringify({workerInstances:out[0].objects,collisionObjects:out[0].collisionObjects,
    player:[f.player.x,f.player.y,f.player.z],posedNearby:f.people.length}));
});
test.after(()=>{
  if(!process.env.CITY_SHUTTLE_DOCK_EVIDENCE||verified!==4)return;
  const doc={scene:signature(scene.packed),baseline:signature(baselinePacked),detachedRamp:rampIds,route,lot:{bounds:Frontages.YARD_BOUNDS},
    scope:"dock-yard-microlot-only",coverage:"partial",manifest:{source:"authored-street-object-index",
      scene:signature(scene.packed),ids:records.map(r=>r.id)},props:{source:"verified-rendered-street-objects",
      scene:signature(scene.packed),coverage:"partial",records}};
  fs.writeFileSync(process.env.CITY_SHUTTLE_DOCK_EVIDENCE,JSON.stringify(doc,null,2)+"\n");
});
