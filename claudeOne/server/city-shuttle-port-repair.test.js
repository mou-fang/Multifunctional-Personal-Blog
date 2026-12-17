"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),S=require("../js/city-shuttle-scene");
const L=require("../js/city-shuttle-port-repair-lot"),F=require("../js/city-shuttle-toxic-fishing");
const C=require("../scripts/city-shuttle-clearance.cjs");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder(L.PREFIX),site=L.author(b);
// The independent ID-bearing scene includes later modules after this lot.
// Confirm its owner span against the full 26-field records in the actual
// Worker packet before using any of these indices for a ground probe.
function ownRepair(){
  const {objects,sites,packed:identified,stride}=S.build();
  const {packed}=S.buildPacket();
  assert.equal(stride,S.STRIDE);assert.equal(stride,26);assert.equal(identified.length,packed.length);
  const owners=sites.filter(s=>s.id===site.id);
  assert.equal(owners.length,1,"the repair scene must own one registered span");
  const {start,count}=owners[0],end=start+count;
  assert.equal(count,b.objects.length);assert.ok(start>0&&end<=objects.length);
  assert.equal(objects.filter(o=>o.owner===site.id).length,count,"no repair record may sit beyond its registered span");
  const expected=new Map(b.objects.map(o=>[o.id,o.values.map(Math.fround)])),geom=new Map(),indices=[];
  for(let i=start;i<end;i++){
    const row=objects[i];
    assert.equal(row.owner,site.id);
    assert.ok(expected.has(row.id)&&!geom.has(row.id),row.id);
    const v=packed.subarray(i*stride,(i+1)*stride);
    assert.deepEqual([...v],[...identified.subarray(i*stride,(i+1)*stride)],row.id+" packed and diagnostic geometry differ");
    assert.deepEqual([...v],expected.get(row.id),row.id+" is not the authored repair primitive");
    geom.set(row.id,v);indices.push(i);
  }
  assert.equal(geom.size,expected.size);
  return {packed,geom,indices,stride};
}
const {packed,geom,indices,stride}=ownRepair();
const n=packed.length/stride,e=loadPhysics({packed});
const floor=(x,z)=>e.floor_height(x,z,.73,1.5);
const material=(x,z)=>e.floor_material(x,z,.73,1.5);
const body=(x,z,y=L.Y,r=.258)=>[.31,.74,1.12,1.50].every(h=>e.static_space_clear(x,y+h,z,r));
const block=(a,b)=>Math.max(a[0],b[0])<Math.min(a[2],b[2])-.002&&Math.max(a[1],b[1])<Math.min(a[3],b[3])-.002;
const assertFlat=(x,z)=>assert.ok(Math.abs(floor(x,z)-L.Y)<.067&&[2,24].includes(material(x,z))&&body(x,z),
  ["blocked original apron",x,z,floor(x,z),material(x,z)].join(","));
const point=(x,z)=>({x,z});
const coordinates=o=>[o.x,o.z];
const ACCESS=[...F.ACCESS.points.slice(0,-1).map(p=>point(p[0],p[2]))];
const MAIN=[point(2754,-1199.2),L.SPAWN];
const roundtrip=a=>a.concat(a.slice(0,-1).reverse());
function march(route){
  const p=route[0],old=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  assert.equal(e.reset_player(p.x,p.y??.36,p.z,0,0),1);
  let travel=0,steps=0,maxFall=0;
  for(const q of route.slice(1)){
    for(let i=0;;i++){
      const d=Math.hypot(q.x-old[0],q.z-old[2]);
      if(d<.066)break;
      assert.ok(i<3900,["blocked real route",old[0],old[1],old[2],q.x,q.z,d].join(","));
      const dx=old[0],y=old[1],dz=old[2],turn=Math.atan2(q.x-dx,dz-q.z)-old[3];
      e.player_tick(1/60,1,Math.atan2(Math.sin(turn),Math.cos(turn))*60/1.7,0);
      const step=Math.hypot(old[0]-dx,old[2]-dz);
      assert.ok(step<.13&&Math.abs(old[1]-y)<.18);
      maxFall=Math.max(maxFall,Math.abs(old[1]-y));travel+=step;steps++;
    }
  }
  return {travel,steps,maxFall};
}

test("authored repair shop records have native foundations and fit aside from unrelated traffic, fishery and both shared entries",t=>{
  assert.ok(n<460000);
  const refs=new Set();
  let eye=0,checked=0;
  const at=(v,i)=>v[16]===3?(v[i]+v[i+3]+v[i+6])/3:v[i];
  for(const x of b.objects){
    const v=geom.get(x.id);
    assert.deepEqual([...v],x.values.map(Math.fround),x.id);
    const h=C.envelope(v);
    assert.ok(C.inside(C.expand(L.BOUNDS,.019),h),JSON.stringify([x.id,h]));
    if(v[17]===1||h[5]>L.Y+.055){
      const conflicts=L.protectedRows.filter(j=>block(h,j));
      if(conflicts.length)assert.ok(x.id.includes("gate-")&&h[4]>=L.Y+2.8,JSON.stringify([x.id,h,conflicts]));
    }
  }
  const groundOnly=packed.slice();
  for(const i of indices)groundOnly[i*stride+17]=0;
  const original=loadPhysics({packed:groundOnly});
  for(const q of site.streetObjects){
    assert.equal(q.render,"native-webgl2-instanced");assert.ok(q.instanceRefs.length>=3&&q.y-q.groundY<=4);
    for(const id of q.instanceRefs){
      assert.ok(!refs.has(id)&&geom.has(id));
      refs.add(id);
      const v=geom.get(id),x=at(v,0),z=at(v,2),y=at(v,1);
      const f=original.floor_height(x,z,L.Y+.105,.28);
      assert.ok(Math.abs(f-L.Y)<.04&&original.floor_material(x,z,L.Y+.105,.28)===2,[id,x,z,f]);
      checked++;
      if(y-L.Y>=0&&y-L.Y<=4)eye++;
    }
  }
  const entrance=S.PLAYER_SPAWNS.findIndex(p=>p.id===L.SPAWN.id);
  assert.ok(entrance>0&&S.PLAYER_SPAWNS.filter(p=>p.id===L.SPAWN.id).length===1);
  assert.equal(S.PLAYER_SPAWNS[entrance],L.SPAWN);
  assert.equal(S.PLAYER_SPAWNS[entrance-1].id,"market-a-balanced-scale");
  t.diagnostic(JSON.stringify({n,authored:b.objects.length,streetThings:site.streetObjects.length,uploaded:checked,eye}));
});

test("original side strips, waist-high cargo shoulder and both pedestrian mouths remain open",t=>{
  let n=0;
  for(const r of L.protectedRows)for(let x=r[0]+.31;x<r[2]-.27;x+=.51)for(let z=r[1]+.31;z<r[3]-.27;z+=.54){
    assertFlat(x,z);n++;
  }
  const baselineFeet=[F.SPAWN,F.TABLE,...F.PEGS];
  for(const q of baselineFeet)assertFlat(q.x,q.z);
  const fromFish=[F.SPAWN,point(2812,-1199.2),...MAIN,point(2754,-1254.5),point(2754,-1261.8),point(2741.9,-1261.8),L.CONSOLE];
  const fromEast=[point(2817,-1198),point(2817,-1226),point(2786,-1226),point(2786,-1238),point(2777,-1238),point(2754,-1238)];
  const fromLand=[{...ACCESS[0],y:-.1},...ACCESS.slice(1,4),...MAIN];
  const walks=[fromFish,fromEast,fromLand,[L.SPAWN,L.CONSOLE]].map(a=>march(roundtrip(a)));
  t.diagnostic(JSON.stringify({testedSpots:n,walks}));
});

test("the track is not a blocking bump, intersects no cabin or person-sized slot, and shops accept foot traffic",t=>{
  let trolleySpots=0;
  for(const rail of L.PATHS)for(let i=1;i<rail.length;i++){
    const [ax,az]=rail[i-1],[bx,bz]=rail[i],d=Math.hypot(bx-ax,bz-az),segments=Math.ceil(d/.115);
    const dx=(bx-ax)/d,dz=(bz-az)/d;
    for(let j=0;j<=segments;j++)for(const w of [-.51,0,.51])for(const h of [-.68,.68]){
      const p=j/segments,x=ax+p*(bx-ax)-w*dz+h*dx,z=az+p*(bz-az)+w*dx+h*dz;
      assert.ok(Math.abs(floor(x,z)-L.Y)<.033&&body(x,z,L.Y,.15),["runner",x,z,floor(x,z),i,j,w,h]);
      trolleySpots++;
    }
  }
  const shopWalks=[];
  for(const [i,q] of L.PUBLIC.entries()){
    const fromMain=i===0?[L.SPAWN,point(2754,-1238.3),point(2765.2,-1238.3),q]:
      [L.SPAWN,point(2754,q.z+(i===1?.83:0)),point(q.x,q.z+(i===1?.83:0)),q];
    shopWalks.push(march(roundtrip(fromMain)));
  }
  const route=[L.CONSOLE,...L.SWITCHES];
  const switches=march(roundtrip(route));
  t.diagnostic(JSON.stringify({trolleySpots,shopWalks,switches}));
});

const M=require("../js/city-shuttle-port-repair"),Live=require("../js/city-shuttle-port-repair-live");
const shift=(night,wet)=>({minutes:night?1260:770,rain:wet?.92:0});
test("all awnings project 1.5–2m from the true storefront and receiving postures face reachable docks",t=>{
  const widths=L.STALLS.map(s=>{
    const face=s.z+s.d*.5,flour=Array.from(geom).filter(([k])=>k.startsWith(site.id+"/shop-"+s.id+"-strip-"));
    const reach=Math.max(...flour.map(([,v])=>C.envelope(v)[3]-face));
    assert.ok(flour.length===11&&reach>=1.5&&reach<=2,[s.id,reach]);return reach;
  });
  const dockWalks=L.SHOPS.map((q,i)=>{
    const z=q.z+(i===0?1.14:0);
    return march(roundtrip([L.SWITCHES[1],point(2741.9,-1293.62),point(2744.2,-1293.62),point(2744.2,z),point(q.x,z),q]));
  });
  t.diagnostic(JSON.stringify({widths,dockWalks}));
});

test("receipt guard, physical ordering, wrong full delivery and return, all three verified routes across 48 runs",t=>{
  let deliveries=0,remote=0,dupes=0,wrong=0,dwell=0,weatherDiffs=0;
  for(let seed=0;seed<12;seed++)for(const night of [false,true])for(const wet of [false,true]){
    let g=M.create({seed,reach:(p,q)=>e.static_camera_distance(p.x,p.y,p.z,q.x,q.y,q.z)>.98});
    const weather=shift(night,wet),desk=L.CONSOLE,delta=seed%2?.1:.016;
    let at=desk,frame=g.update({...weather,p:at});
    const key=(k,target=at)=>{
      const q=frame,m={key:k,at:q.at,serial:q.serial,to:99,score:99999},far=point(2754,-1200);
      assert.equal(g.action(m,{...far,y:.36}),false);remote++;
      assert.ok(g.action(m,target),[q.phase,q.at,q.e,q.f,q.serial,k]);
      assert.equal(g.action(m,target),false);dupes++;
      frame=g.view();
    };
    const move=q=>{at=q;frame=g.update({...weather,p:at});return frame;};
    function wait(phase,limit=4000){
      let last=g.world(),steps=0,progress=last.position.distance,didStop=0;
      for(;frame.phase!==phase&&steps<limit;steps++){
        frame=g.update({...weather,p:at,dt:delta});const v=g.world();
        if(v.stage===last.stage&&["out","back"].includes(v.stage)){
          const d=Math.hypot(v.position.x-last.position.x,v.position.z-last.position.z);
          assert.ok(d<.657,[v.stage,last.stage,d]);
          assert.ok(v.stage==="out"?v.position.distance>=progress:v.position.distance<=progress);
        }
        if(v.stage==="dwell"&&v.speed===0)didStop++;
        progress=v.position.distance;last=v;
      }
      assert.equal(frame.phase,phase);assert.ok(steps<limit);
      if(didStop)dwell++;
      return steps*delta;
    }
    assert.ok(!g.update({...weather,p:{...desk,y:9}}));
    move(desk);key("E");
    assert.equal(frame.phase,"route");assert.equal(g.world().score,0);
    const p=g.world().job.to,bad=(p+1)%3;
    const plan=i=>{
      const f=[i===0,i===1];
      for(const [j,q] of L.SWITCHES.entries())if(g.world().flags[j]!==f[j]){move(q);key("E");}
      move(desk);
    };
    plan(bad);key("F");
    wait("dwell");
    assert.equal(g.world().route,bad);
    assert.equal(g.world().loaded,true);assert.equal(g.world().stamp,0);
    assert.equal(g.world().position.x,L.SHOPS[bad].pos[0]);assert.equal(g.world().position.z,L.SHOPS[bad].pos[1]);
    const freeze=g.world().position.distance;
    g.update({...weather,p:at,busy:true,dt:.12});assert.equal(g.world().position.distance,freeze);
    move(desk);wait("route");assert.equal(g.world().score,0);wrong++;
    const seen=[];
    for(let j=0;j<3;j++){
      const order=g.world().job.to;
      plan(order);key("F");
      const runtime=wait("dwell");
      assert.ok(runtime>4.4&&runtime<14);
      weatherDiffs+=wet?runtime:-runtime;
      assert.equal(g.world().score,j+1);
      assert.equal(g.world().route,order);assert.equal(g.world().loaded,false);
      assert.equal(g.world().position.x,L.SHOPS[order].pos[0]);
      assert.equal(g.world().position.z,L.SHOPS[order].pos[1]);
      seen.push(order);deliveries++;
      wait(j===2?"done":"route");
    }
    assert.equal(g.world().stamp,7);assert.equal(g.world().miss,1);assert.equal(new Set(seen).size,3);
    g.relocate();assert.equal(g.view(),null);assert.equal(g.world().stamp,0);
  }
  assert.ok(weatherDiffs>35);
  t.diagnostic(JSON.stringify({deliveries,wrong,dupes,remote,dwell,weatherDiffs}));
});

test("night shifts physically depart and arrive, and the tug actually stops to let the player cross",t=>{
  const c=Live.create(),day=M.shift(770,0),night=M.shift(1260,.88);
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,.99),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const status={},previous=new Map(),unique=new Set(),p={x:2754,y:.36,z:-1256.75};
  let humanSeconds=0,busySeconds=0,travel=0,heldSteps=0,bothEnds=0,lastPose=null;
  for(let i=1;i<=2900;i++){
    const now=i*.10,sh=i>1300?night:day;
    const obs=i>=180&&i<=850?p:null;
    c.update(.1,now,sh,obs,hooks);
    const ppl=c.people(sh),tug=c.fleet();
    const live=new Set();
    for(const q of ppl){
      unique.add(q.id);live.add(q.id);
      assert.ok(q.y===.36&&Math.abs(floor(q.x,q.z)-.36)<.153,q.id);
      humanSeconds+=.1;
      if(q.intent){busySeconds+=.1;status[q.id]=(status[q.id]||0)+.1;}
      const old=previous.get(q.id);
      if(old)assert.ok(Math.hypot(q.x-old.x,q.z-old.z)<.118,[q.id,q.x,q.z,old.x,old.z,q.stance]);
      previous.set(q.id,q);
    }
    for(const k of previous.keys())if(!live.has(k))previous.delete(k);
    assert.ok(body(tug.x,tug.z,.36,.30));
    if(tug.metres<.03||Math.hypot(tug.x-Live.FREIGHT.at(-1)[0],tug.z-Live.FREIGHT.at(-1)[1])<.03)bothEnds++;
    if(tug.speed===0&&obs&&Math.abs(tug.x-p.x)>3&&Math.abs(tug.x-p.x)<7.5&&Math.abs(tug.z-p.z)<.2)heldSteps++;
    if(lastPose)travel+=Math.hypot(tug.x-lastPose.x,tug.z-lastPose.z);
    lastPose=tug;
  }
  assert.deepEqual(Live.VISITS.filter(x=>!(status[x.id]>4)).map(x=>x.id),[],JSON.stringify(status));
  for(const x of Live.HOSTS)assert.ok(status[x.id]>35,[x.id,status[x.id]]);
  assert.ok(heldSteps>250&&bothEnds>75&&travel>390,[heldSteps,bothEnds,travel]);
  const b=new G.Builder("port-repair-live"),audio=[],game=M.create();
  game.update({p:L.CONSOLE,minutes:1270,rain:.82});
  const drawing=Live.draw(b,audio,game,c,[2775.5,2,-1255,0,0],false);
  assert.ok(b.objects.some(o=>o.id==="port-repair-live/piece-runner/body-deck"));
  assert.ok(b.objects.some(o=>o.id.includes("/drip-"))&&b.objects.some(o=>o.id.includes("/lamp")));
  assert.ok(drawing.visible>3&&audio.some(a=>a.id.startsWith("port-repair-eaves-")));
  t.diagnostic(JSON.stringify({unique:unique.size,status,humanSeconds,busySeconds,travel,heldSteps,bothEnds,points:b.objects.length}));
});

test("inspection runner yields on both loaded and empty runs; wheel centers, soles and returned pieces are registered to real fixtures",t=>{
  const get=()=>M.create(),a=L.CONSOLE,tag={p:a,minutes:710,rain:0};
  const g=get();
  let f=g.update(tag);
  function action(k){assert.ok(g.action({at:f.at,serial:f.serial,key:k},a));f=g.view();}
  action("E");action("F");
  assert.equal(g.world().route,2);
  const sleeper=point(2738.15,-1271),npc={...sleeper,y:.36};
  let waits=0,closest=Infinity,blocks=0;
  for(const back of [false,true]){
    const phase=back?"back":"out";
    for(let i=0;i<400&&g.world().stage!==phase;i++)f=g.update({...tag,dt:.10});
    assert.equal(g.world().stage,phase);
    for(let i=0;i<260&&g.world().stage===phase;i++){
      f=g.update({...tag,p:npc,dt:.10});
      const p=g.world();closest=Math.min(closest,Math.hypot(npc.x-p.position.x,npc.z-p.position.z));
      if(p.yielding&&p.speed===0){
        assert.match(f.line,/让路/);waits++;
        if(waits%30===0){blocks++;break;}
      }
    }
    assert.equal(g.world().stage,phase);assert.ok(g.world().yielding&&g.world().speed===0);
    for(let i=0;i<450&&g.world().stage===phase;i++)f=g.update({...tag,dt:.10});
  }
  assert.ok(closest>1.39&&blocks===2&&g.world().score===1,[closest,blocks,g.world()]);
  const snapshot=g.world(),world={...snapshot,stamp:7},
    render={world:()=>world,takeSound:()=>null},live=Live.create(),b=new G.Builder("port-repair-live");
  Live.draw(b,[],render,live,[2741,2,-1264,0,0],true);
  const actual=(stem)=>b.objects.find(o=>o.id.endsWith(stem))?.values;
  for(const row of b.objects.filter(o=>o.id.includes("/body-wheel-"))){
    const v=row.values,rail=L.RAIL.stem[0];
    assert.ok(Math.abs(Math.abs(v[0]-rail[0])-.31)<.002);
    assert.ok(Math.abs(C.envelope(v)[4]-(L.Y+.0265))<.002);
  }
  for(const [i,s] of L.RECEIVERS.entries()){
    const box=C.envelope(actual("/received-"+i)),bench=C.envelope(geom.get(site.id+"/receiver-"+L.SHOPS[i].id+"-bench-edge"));
    assert.ok(C.inside(bench,box)&&Math.abs(box[4]-bench[5])<.002,[i,box,bench]);
  }
  t.diagnostic(JSON.stringify({closest,waited:waits*.1,blocks}));
});

test("a sprint across the inspection track triggers a predictive slow-down; the non-solid cart does not propel a crossing avatar",t=>{
  const a=L.CONSOLE,w={minutes:710,rain:0};
  const g=M.create();
  let v=g.update({...w,p:a});
  assert.ok(g.action({at:v.at,serial:v.serial,key:"E"},a));
  v=g.view();assert.ok(v.f);
  assert.ok(g.action({at:v.at,serial:v.serial,key:"F"},a));
  for(let i=0;i<4;i++)g.update({...w,p:a,dt:.1});
  const oldSpeed=g.world().speed,dt=1/60,target=point(2735,-1268),angle=Math.atan2(target.x-a.x,a.z-target.z);
  assert.ok(oldSpeed>1.8);
  assert.equal(e.reset_player(a.x,a.y,a.z,angle,0),1);
  const s=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let discomfort=0,near=0,nearStop=0,maxStep=0,predicted=0,closestMotion=Infinity;
  for(let i=0;i<100;i++){
    const p={x:s[0],y:s[1],z:s[2]};
    if(Math.hypot(p.x-target.x,p.z-target.z)>.26)e.player_tick(dt,17,0,0);
    const now={x:s[0],y:s[1],z:s[2]};
    g.update({...w,p:now,dt});
    const z=g.world(),d=Math.hypot(z.position.x-now.x,z.position.z-now.z);
    if(z.yielding&&d>1.59)predicted++;
    if(z.speed>.001)closestMotion=Math.min(closestMotion,d);
    if(d<1.25){
      near++;
      if(z.speed>.001)discomfort++;
      else nearStop++;
    }
    maxStep=Math.max(maxStep,Math.hypot(now.x-p.x,now.z-p.z));
  }
  assert.ok(s[0]<2738&&predicted>5&&nearStop===near&&discomfort===0&&closestMotion>=1.25&&maxStep<.132,
    [s[0],predicted,near,nearStop,maxStep,closestMotion]);
  t.diagnostic(JSON.stringify({predicted,near,nearStop,maxStep,closestMotion}));
});
