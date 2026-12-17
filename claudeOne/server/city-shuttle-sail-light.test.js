"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const L=require("../js/city-shuttle-sail-light-lot"),Old=require("../js/city-shuttle-port-repair-lot");
const G=require("../js/city-shuttle-geometry"),S=require("../js/city-shuttle-scene"),C=require("../scripts/city-shuttle-clearance.cjs");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder(L.PREFIX),site=L.author(b),{packed,paintRuns}=S.buildPacket();
const authored=new Map(b.objects.map(row=>[row.id,row.values.map(Math.fround)]));
const reported=S.build();
function readOwner(scene,packet){
  const {objects,sites,packed:identified,stride}=scene;
  assert.equal(stride,S.STRIDE);assert.equal(stride,26);
  assert.equal(identified.length,packet.length);
  const owners=sites.filter(q=>q.id===site.id);
  assert.equal(owners.length,1,"sail owner must have one registered span");
  const {start,count}=owners[0],end=start+count;
  assert.equal(count,authored.size);
  assert.ok(start>0&&end<=objects.length,"invalid sail owner span");
  let own=0;
  for(const q of objects)if(q.owner===site.id)own++;
  assert.equal(own,count,"sail records outside owner span");
  const result=new Map(),indices=[];
  for(let i=start;i<end;i++){
    const row=objects[i],offset=i*stride;
    assert.equal(row.owner,site.id);
    assert.ok(authored.has(row.id)&&!result.has(row.id),row.id);
    const v=packet.subarray(offset,offset+stride);
    assert.deepEqual([...v],[...identified.subarray(offset,offset+stride)],row.id+" differs from the registered render record");
    assert.deepEqual([...v],authored.get(row.id),row.id+" differs from the authored sail record");
    result.set(row.id,v);indices.push(i);
  }
  assert.equal(result.size,authored.size);
  return {result,indices,stride,end};
}
const {result:geom,indices}=readOwner(reported,packed);
const e=loadPhysics({packed});
const pos=(x,z,y=.36)=>({x,z,y});
const PORT=Object.freeze([Old.SPAWN,pos(2754,-1226),pos(2807,-1226),pos(2807,-1340),
  pos(2798,-1340),pos(2798,-1358),pos(2765,-1358),pos(2765,-1367),L.SPAWN]);
const overlaps=(a,b)=>Math.max(a[0],b[0])<Math.min(a[2],b[2])-.002&&Math.max(a[1],b[1])<Math.min(a[3],b[3])-.002;
function floor(x,z){return e.floor_height(x,z,.76,1.8);}
function clear(x,z,y=floor(x,z),r=.26){return Math.abs(y-.36)<.05&&[.33,.68,1.13,1.57].every(h=>e.static_space_clear(x,y+h,z,r));}
function march(route){
  const s=new Float32Array(e.memory.buffer,e.state_ptr(),8),p=route[0];
  assert.equal(e.reset_player(p.x,p.y,p.z,0,0),1);
  let travel=0,steps=0,delta=0;
  for(const q of route.slice(1))for(let i=0;;i++){
    const d=Math.hypot(q.x-s[0],q.z-s[2]),a=[...s];
    if(d<.067)break;
    assert.ok(i<3900,JSON.stringify({q,p:[...s]}));
    const y=Math.atan2(q.x-s[0],s[2]-q.z)-s[3];
    e.player_tick(1/60,1,Math.atan2(Math.sin(y),Math.cos(y))*60/1.7,0);
    const m=Math.hypot(s[0]-a[0],s[2]-a[2]),rise=Math.abs(s[1]-a[1]);
    assert.ok(m<.15&&rise<.06);
    travel+=m;steps++;delta=Math.max(delta,rise);
  }
  return {travel,steps,delta};
}
const way=q=>q.map(([x,z])=>pos(x,z)),back=q=>q.concat(q.slice(0,-1).reverse());
test("every packed sail shed, hanging edge and pole respects the actual trapezoid, low silhouette and protected work routes",t=>{
  const entry=S.PLAYER_SPAWNS.findIndex(p=>p.id===L.SPAWN.id);
  assert.ok(entry>0&&S.PLAYER_SPAWNS.filter(p=>p.id===L.SPAWN.id).length===1);
  assert.equal(S.PLAYER_SPAWNS[entry-1],Old.SPAWN);assert.equal(S.PLAYER_SPAWNS[entry],L.SPAWN);
  assert.ok(b.objects.length>250&&b.objects.length<1020&&packed.length/26<460000&&paintRuns.length>0);
  const positions=new Set();
  let hi=0;
  for(const o of b.objects){
    const v=geom.get(o.id),w=C.envelope(v);
    assert.deepEqual([...v],o.values.map(Math.fround));
    assert.ok(w[5]<=L.LIMIT,[o.id,w[5]]);
    const ps=v[16]===3?[0,3,6].map(j=>[v[j],v[j+2]]):C.corners(w);
    for(const [x,z] of ps)assert.ok(L.allowed(x,z),[o.id,x,z,w[5]]);
    if(L.KEEP.some(q=>overlaps(w,q)))assert.ok(v[17]!==1&&w[5]<.405&&o.id.includes("-print-"),[o.id,w[5]]);
    hi=Math.max(hi,w[5]);positions.add(o.id);
  }
  const groundOnly=packed.slice();
  for(const i of indices)groundOnly[i*S.STRIDE+17]=0;
  const base=loadPhysics({packed:groundOnly});
  let seen=0,eye=0;
  for(const a of site.streetObjects){
    const floor=base.floor_height(a.x,a.z,.60,1.21);
    assert.ok(Math.abs(floor-L.Y)<.006&&a.y>=floor);
    for(const k of a.instanceRefs){
      assert.ok(positions.delete(k));
      const v=geom.get(k),fy=base.floor_height(v[0],v[2],.60,1.21);
      assert.ok(Math.abs(fy-L.Y)<.006&&base.floor_material(v[0],v[2],.60,1.21)===2,[k,fy]);
      seen++;if(v[1]>=fy&&v[1]-fy<=4)eye++;
    }
  }
  t.diagnostic(JSON.stringify({author:b.objects.length,static:packed.length/26,hi,eye,seen,fixtures:site.streetObjects.length}));
});
test("original quay between the repairs and the north-three bays is walkable in both directions with all reserved lanes remaining open",t=>{
  let lanePoints=0;
  for(const [r,area] of L.KEEP.entries())for(let z=area[1]+.17;z<area[3]-.13;z+=.351)for(let x=area[0]+.18;x<area[2]-.13;x+=.357){
    if(!L.allowed(x,z))continue;
    const y=floor(x,z);
    assert.ok(clear(x,z,y),[r,x,y,z]);lanePoints++;
  }
  assert.equal(S.PLAYER_SPAWNS.find(p=>p.id===L.SPAWN.id)?.name,"东港 · 北岸晒帆灯棚");
  const walks=[PORT,...L.LANES.map(way)].map(q=>march(back(q)));
  for(const q of L.publicSpots)assert.ok(clear(q.x,q.z),[q.id,q.x,q.z]);
  t.diagnostic(JSON.stringify({lanePoints,walks}));
});

test("a later independent site keeps every sail ID and geometry slot; changing the actual sail slot or owner is rejected",()=>{
  const tail=new G.Builder("afterwards-qa");
  const next=tail.site("next-yard","独立后置小场地",0,0,"Unrelated valid later template.",()=>{
    tail.part("fixture",2799,.47,-1433,.8,.22,.7,"silver");
    tail.part("rim",2799,.63,-1433,.83,.08,.74,"gold");
  });
  const extra=tail.finish().packed,joined=new Float32Array(packed.length+extra.length);
  joined.set(packed);joined.set(extra,packed.length);
  const extraScene={...reported,packed:joined,objects:reported.objects.concat(tail.objects),
    sites:reported.sites.concat({...next,start:reported.objects.length+next.start})};
  const {indices:actual,result,end}=readOwner(extraScene,joined);
  assert.deepEqual(actual,indices);assert.ok(end<joined.length/S.STRIDE);
  assert.deepEqual(Array.from(result.keys()),Array.from(geom.keys()));
  const i=indices[Math.floor(indices.length*.61)],k=i*S.STRIDE;
  for(let j=0;j<S.STRIDE;j++){
    const was=joined[k+j];joined[k+j]=was+.125;
    assert.throws(()=>readOwner(extraScene,joined),/authored sail record/);
    joined[k+j]=was;
  }
  const row=extraScene.objects[i];
  extraScene.objects[i]={...row,owner:next.id};
  assert.throws(()=>readOwner(extraScene,joined),/outside owner span/);
  extraScene.objects[i]={...row,id:tail.objects[0].id};
  assert.throws(()=>readOwner(extraScene,joined),/afterwards-qa/);
});

const M=require("../js/city-shuttle-sail-light"),Live=require("../js/city-shuttle-sail-light-live");
test("deep support, not adjacent placement: all low pieces connect to the original apron through solids",t=>{
  const r=Array.from(geom.values()).map(v=>C.envelope(v));
  const free=r.map((_,i)=>i).filter(i=>r[i][4]>.362);
  const connected=new Set(r.map((_,i)=>i).filter(i=>r[i][4]<=.362));
  const gap=(i,j)=>Math.hypot(...[[0,2],[1,3],[4,5]].map(([a,b])=>Math.max(0,r[i][a]-r[j][b],r[j][a]-r[i][b])));
  let floating=free;for(const i of connected)floating=floating.filter(j=>{
    if(gap(i,j)>.0045)return true;
    connected.add(j);return false;
  });
  assert.deepEqual(floating.map(k=>b.objects[k].id),[]);
  t.diagnostic(JSON.stringify({connected:connected.size}));
});
test("nine unique cloth/alignment profiles, authentic wrong retry, replay guard and two physically distinct mounted verdicts",t=>{
  const profiles=new Set();
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)profiles.add(M.read(i,j).join(","));
  assert.equal(profiles.size,9);
  let attempts=0,replayed=0,wrong=0,hung=0,sea=0,tea=0;
  for(let seed=0;seed<18;seed++)for(const minutes of [742,1266])for(const rain of [0,.84]){
    const game=M.create({seed,reach:(p,q)=>e.static_camera_distance(p.x,p.y,p.z,q.x,q.y,q.z)>.98});
    const sh={minutes,rain,oldRepair:seed%2===0};
    let p=L.HANDOFF,q=game.update({...sh,p});
    function move(next){
      p=next;q=game.update({...sh,p});return q;
    }
    function press(key){
      const m={id:q.id,at:q.at,key,serial:q.serial,forged:42,which:"tea"};
      assert.ok(q[key.toLowerCase()],[q.phase,q.e,q.f]);
      assert.ok(!game.action(m,{...p,z:p.z+9}));wrong++;
      assert.ok(!game.action({...m,serial:m.serial-1},p));
      assert.ok(game.action(m,p));attempts++;
      assert.ok(!game.action(m,p));replayed++;q=game.view();
    }
    function wait(s){
      for(let i=0;i<110&&q.phase!==s;i++)q=game.update({...sh,p,dt:seed%2?.025:.10});
      assert.equal(q.phase,s);
    }
    press("E");assert.equal(q.phase,"cloth");
    assert.equal(game.world().job.firstStamp,sh.oldRepair);
    const target=game.world().job.code;
    const choose=((game.world().job.c+1)%3);
    move(L.DRY);for(let i=0;i<choose;i++)press("E");
    press("F");assert.equal(q.phase,"aim");
    move(L.LAMP);press("F");wait("aim");
    assert.equal(game.world().tries,1);assert.equal(game.world().result,"wrong");
    move(L.DRY);
    for(let j=0;j<3&&game.world().selected!==game.world().job.c;j++)press("E");
    press("F");
    move(L.LAMP);
    for(let j=0;j<3&&!game.world().ok;j++)press("E");
    assert.deepEqual(game.world().pattern,target);
    press("F");
    q=game.update({...sh,p,dt:.12,blocked:true});
    assert.equal(q,null);
    assert.equal(game.world().verifyAge,0);
    move(L.LAMP);wait("carry");
    move(L.HANDOFF);
    const walk=seed%2===0;
    press(walk?"F":"E");assert.equal(q.phase,"hang");
    move(walk?L.TEA_HOOK:L.WALK_HOOK);assert.equal(q.e,"");
    move(walk?L.WALK_HOOK:L.TEA_HOOK);press("E");
    assert.equal(q.phase,"done");assert.equal(game.world().which,walk?"walk":"tea");hung++;
    if(walk)sea++;else tea++;
    if(seed<2){
      const d=new G.Builder(Live.LIVE);
      const cast=Live.create(),audio=[],cam=[2764,2,-1380,0,0];
      Live.draw(d,audio,game,cast,cam,false);
      const lamp=d.objects.find(o=>o.id.endsWith("/returned-lamp"));assert.ok(lamp);
      assert.ok(Math.abs(lamp.values[0]-(walk?2760.7:2773.92))<.013);
      for(const k of ["target-shape-","backlit-hole-","cloth-panel-"])
        assert.equal(d.objects.filter(o=>o.id.includes(k)).length,3);
      assert.ok(audio.find(o=>o.id==="sail-light-hang")&&(!rain||audio.find(o=>o.id==="sail-light-eaves")));
      assert.ok(d.objects.every(q=>C.envelope(q.values)[5]<4));
    }
  }
  t.diagnostic(JSON.stringify({profiles:profiles.size,attempts,replayed,wrong,hung,sea,tea}));
});
test("both shift groups traverse the real central handoff space, reach their posts and yield to the active avatar",t=>{
  const cast=Live.create(),standing={},moving={},seen=new Set(),crossings=new Set(),hist=new Map();
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,1.02),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  let peak=0,seconds=0,walkSeconds=0,busySeconds=0;
  for(let i=0;i<4260;i++){
    const dt=.096,k=i*dt,w={stage:"done",which:i>2100?"walk":"tea",mode:M.climate(i>1170?1270:750,i>2700?.82:0)};
    const p=i<500?pos(2754.82,-1383.16):null;
    cast.update(dt,w,p,hooks);
    const arr=cast.poses(w),present=new Set();
    peak=Math.max(peak,arr.length);
    for(const a of arr){
      const prev=hist.get(a.id);
      seen.add(a.id);present.add(a.id);
      assert.ok(Math.abs(a.y-L.Y)<.07);
      seconds+=dt;
      if(a.mode==="walk"&&prev&&prev.mode==="walk"){
        const d=Math.hypot(a.x-prev.x,a.z-prev.z);
        assert.ok(d<.111&&clear(a.x,a.z,a.y,.235),[a.id,a.x,a.z,d]);
        if(d>.002){
          walkSeconds+=dt;moving[a.id]=(moving[a.id]||0)+dt;
          const orient=((a.x-prev.x)*Math.sin(a.yaw)+(a.z-prev.z)*Math.cos(a.yaw))/d;
          assert.ok(orient>.35,[a.id,orient]);
        }
      }
      if(a.realVisit){standing[a.id]=(standing[a.id]||0)+dt;busySeconds+=dt;}
      if(a.mode==="walk"&&a.x>2750&&a.x<2758&&a.z>-1386&&a.z<-1380)crossings.add(a.id);
      hist.set(a.id,a);
    }
    for(const id of hist.keys())if(!present.has(id))hist.delete(id);
  }
  assert.deepEqual(Live.CAST.filter(a=>!(standing[a.id]>4&&moving[a.id]>.75)).map(a=>a.id),[],JSON.stringify({standing,moving}));
  assert.ok(Live.helpers.every(x=>standing[x.id]>95)&&crossings.has("gate-cloth-shift")&&crossings.has("gate-night-light"));
  t.diagnostic(JSON.stringify({seen:[...seen],crossings:[...crossings],peak,seconds,walkSeconds,busySeconds,standing}));
});
