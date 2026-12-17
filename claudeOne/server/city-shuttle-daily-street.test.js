"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const S=require("../js/city-shuttle-scene"),G=require("../js/city-shuttle-geometry");
const D=require("../js/city-shuttle-daily-street"),R=require("../js/city-shuttle-streets");
const Life=require("../js/city-shuttle-life"),I=require("../js/city-shuttle-interactions");
const C=require("../scripts/city-shuttle-clearance.cjs"),{loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const scene=S.build(),id=D.PREFIX+"/"+D.BEND.id,site=scene.sites.find(q=>q.id===id);
const objects=scene.objects.slice(site.start,site.start+site.count);
const floor=(e,x,z,above=.79)=>e.floor_height(x,z,above,1.62);
const mat=(e,x,z,above=.79)=>e.floor_material(x,z,above,1.62);
const room=(e,x,y,z,r=.26)=>[.31,.71,1.16,1.48,1.68].every(k=>e.static_space_clear(x,y+k,z,r)===1);
const map=new Map(objects.map((q,i)=>[q.id,{...q,index:site.start+i}]));
const refRows=new Set(site.streetObjects.flatMap(o=>o.instanceRefs));
const physics=loadPhysics(scene);
function except(predicate){
  const packed=scene.packed.slice();
  for(const [i,q] of scene.objects.entries())if(predicate(q))packed[i*26+17]=0;
  return loadPhysics({packed});
}
function pathMetres(a,b,side){
  const n=Math.ceil((b-a)/.044);
  let p=D.along(D.BEND,a,side*7.06),m=0;
  for(let i=1;i<=n;i++){
    const q=D.along(D.BEND,a+(b-a)*i/n,side*7.06);
    m+=Math.hypot(p.x-q.x,p.z-q.z);p=q;
  }
  return m;
}

test("old Banyan fixtures are unique mesh groups and 15–25 real metres apart on both sidewalks",t=>{
  const b=new G.Builder(D.PREFIX);D.author(b);
  assert.equal(site.streetObjects.length,59);
  assert.equal(objects.length,b.sites[0].count);
  assert.deepEqual(objects,b.objects.slice(0,b.sites[0].count));
  assert.deepEqual(site.streetObjects,b.sites[0].streetObjects);
  assert.equal(scene.objects.length,scene.packed.length/S.STRIDE);
  assert.ok(scene.objects.length<460000&&objects.length<790);
  const floors=except(q=>refRows.has(q.id));
  const distances=[],ids=new Set();
  let native=0,low=0,high=0;
  for(const r of site.streetObjects){
    assert.equal(r.kind,"street-prop");
    assert.equal(r.render,"native-webgl2-instanced");
    const values=r.instanceRefs.map(id=>{
      assert.ok(map.has(id)&&!ids.has(id),id);
      ids.add(id);
      const v=scene.packed.subarray(map.get(id).index*S.STRIDE,(map.get(id).index+1)*S.STRIDE);
      const at=k=>v[16]===3?(v[k]+v[k+3]+v[k+6])/3:v[k];
      const x=at(0),y=at(1),z=at(2),support=floor(floors,x,z,r.groundY+.12);
      assert.ok(Math.abs(support-r.groundY)<.092&&[2,7,23,24].includes(mat(floors,x,z,r.groundY+.12)),id+" native support "+support);
      native++;if(y>=support&&y<=support+4)low++;else high++;
      return support;
    });
    assert.ok(values.length>2);
    assert.ok(r.y-r.groundY<=4);
  }
  for(const side of [-1,1]){
    const centres=D.BEND.stations.map(({d:s})=>{
      const set=site.streetObjects.filter(q=>q.station===s&&q.side===side);
      assert.equal(set.length,2);
      assert.equal(new Set(set.map(q=>q.fixture)).size,2);
      return set.reduce((sum,q)=>sum+q.distance,0)/set.length;
    });
    for(let i=1;i<centres.length;i++){
      const m=pathMetres(centres[i-1],centres[i],side);
      assert.ok(m>=15&&m<=25,[side,centres[i-1],centres[i],m].join(","));
      distances.push(m);
    }
  }
  t.diagnostic(JSON.stringify({streetProps:site.streetObjects.length,addedRows:objects.length,native,low,high,
    minimum:Math.min(...distances),maximum:Math.max(...distances),headroom:460000-scene.objects.length}));
});

test("both sidewalks and the original wheel corridor are unaffected by the real static builds",t=>{
  const before=except(q=>q.owner===id),road=R.ROADS.find(q=>q.id===D.BEND.roadId);
  assert.equal(road.width,10);
  for(const o of objects){
    const bounds=C.envelope(o.values);
    assert.ok(bounds.every(Number.isFinite));
  }
  let walked=0,roadSamples=0;
  for(let i=0;i<=1250;i++){
    const d=60+i*(247-60)/1250;
    for(const side of [-1,1])for(const offset of [6.60,6.81,7.02,7.25,7.46]){
      const {x,z}=D.along(D.BEND,d,offset*side),y=floor(physics,x,z);
      assert.ok(Math.abs(y-.43)<.012&&Math.abs(y-floor(before,x,z))<.012&&mat(physics,x,z)===24&&room(physics,x,y,z),[d,side,offset]);
      walked++;
    }
    for(const off of [-4.45,-2.47,0,2.47,4.45]){
      const {x,z}=D.along(D.BEND,d,off),y=floor(physics,x,z);
      assert.ok(Math.abs(y-floor(before,x,z))<.002&&mat(physics,x,z)===11&&room(physics,x,y,z,.29),[d,off]);
      roadSamples++;
    }
  }
  // The source vacancy was 16.6 m square. Concrete fascia or a distant
  // decorative AABB does not count; a new native tree support blocks it.
  const windows=[
    ["修伞红棚",[-1114.3,1269.7,-1097.7,1286.3]],
    ["洗伞后的晾院",[-1098.3,1338.7,-1081.7,1355.3]],
    ["还伞架旁雨园",[-1108.3,1389.7,-1091.7,1406.3]]
  ];
  const occupancy=[];
  for(const [label,vacancy] of windows){
    const actual=[];
    for(let x=vacancy[0]+.1;x<vacancy[2];x+=.35)for(let z=vacancy[1]+.1;z<vacancy[3];z+=.35){
      const y=floor(before,x,z);
      assert.ok(Math.abs(y+.10)<.015&&mat(before,x,z)===7&&room(before,x,y,z,.23),label);
      if(physics.static_space_clear(x,.82,z,.05)===0)actual.push([x,z]);
    }
    assert.ok(actual.length>10,label);
    const cert=C.classify(vacancy,actual.map(([x,z])=>[x,z,x,z]),actual);
    assert.equal(cert.proof,"occupied-any-orientation",label);
    occupancy.push({label,nativePoints:actual.length,proof:cert.proof});
  }
  t.diagnostic(JSON.stringify({walked,roadSamples,occupancy}));
});

test("each real court has a broad supported mouth, accessible counter and geometry-backed sight",t=>{
  let clear=0;
  for(const s of D.COURTS){
    assert.equal(physics.reset_player(s.front.x,s.front.y,s.front.z,0,0),1);
    for(let i=0;i<=72;i++)for(const v of [-1.0,-.69,0,.69,1.0]){
      const u=-7.07-i*.1533,[x,,z]=s.at(u,0,v),y=floor(physics,x,z);
      assert.ok(y>=.357&&y<=.434&&room(physics,x,y,z),[s.id,u,v,y]);
      clear++;
    }
    assert.equal(physics.reset_player(s.tread.x,s.tread.y,s.tread.z,0,0),1);
    assert.equal(physics.static_camera_distance(s.tread.x,s.tread.y+1.63,s.tread.z,s.desk.x,s.desk.y,s.desk.z),1);
  }
  t.diagnostic(JSON.stringify({clear,counters:D.COURTS.length}));
});

test("walk the two occupied back courts and return from the rain garden to the original sidewalk",t=>{
  let meters=0,steps=0;
  const pose=()=>new Float32Array(physics.memory.buffer,physics.state_ptr(),8);
  function go([x,z]){
    for(let i=0;i<620;i++){
      const [a,,b,yaw]=pose(),distance=Math.hypot(x-a,z-b);
      if(distance<.068)return;
      const turn=Math.atan2(x-a,b-z)-yaw;
      physics.player_tick(1/60,1,Math.atan2(Math.sin(turn),Math.cos(turn))*60/1.7,0);
      const q=pose(),step=Math.hypot(q[0]-a,q[2]-b);steps++;
      assert.ok(step<.16);
      meters+=step;
    }
    assert.fail("back courtyard blocked at "+Array.from(pose().slice(0,3))+" en route to "+[x,z]);
  }
  for(const s of D.BACKS){
    const court=D.COURTS[s.court];
    assert.equal(physics.reset_player(court.front.x,court.front.y,court.front.z,0,0),1);
    const p=[court.mouth,...[[-15.2,.004,4.62],[-15.8,.004,5.67],[-22.25,.004,5.71]].map(v=>{
      const [x,y,z]=court.at(...v);return {x,y,z};
    }),...s.link.map(([x,y,z])=>({x,y,z}))];
    for(const q of p)go([q.x,q.z]);
    assert.ok(Math.abs(pose()[1]-s.y)<.024,s.id);
    for(const q of p.slice().reverse())go([q.x,q.z]);
    go([court.front.x,court.front.z]);
    assert.ok(Math.abs(pose()[1]-.43)<.011);
  }
  assert.ok(meters>80);
  t.diagnostic(JSON.stringify({steps,metres:+meters.toFixed(3)}));
});

test("the rinse has a recoverable wrong choice; the game rejects remote and duplicate selections",()=>{
  const s=I.createSession([D.MISSION]),canReach=(a,b)=>physics.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98;
  const eye=i=>({...D.COURTS[i].tread,y:.36+1.63});
  let time=0;
  const visit=i=>s.interact(eye(i),undefined,{time:time++,canReach});
  const key=(id,i)=>s.respond(id,eye(i),{time:time++,canReach});
  assert.equal(s.nearby(D.SPAWN,{canReach}),null);
  assert.ok(visit(0));assert.ok(key("umbrella-take",0));assert.equal(s.step(D.ID),"rinse");
  assert.equal(key("umbrella-take",0),null);
  assert.ok(visit(1));assert.ok(key("umbrella-far",1));assert.equal(s.step(D.ID),"rinse");
  assert.equal(key("umbrella-again",2),null);assert.equal(s.snapshot(eye(2),{canReach}).dialogue,null);
  assert.ok(visit(1));assert.ok(key("umbrella-mid",1));
  assert.ok(visit(2));assert.ok(key("umbrella-work",2));
  assert.equal(s.outcome(D.ID).selection,"shift");
  const piece=resultFor(2);
  assert.equal(piece.audio[0].event,1);
  assert.ok(visit(2));assert.ok(key("umbrella-change",2));assert.ok(key("umbrella-school",2));
  assert.equal(s.outcome(D.ID).selection,"school");
  const next=resultFor(2);
  assert.equal(next.audio[0].event,2);
  assert.equal(key("umbrella-school",2),null);
  assert.notDeepEqual(piece.b.objects,next.b.objects);
  function resultFor(i){
    const p=eye(i),b=new G.Builder("live-shutter"),audio=[];
    D.localDraw(s,[p.x,p.y,p.z],time-1,{rain:0},true)(b,audio);
    assert.ok(b.objects.some(o=>o.id.endsWith("green-light")&&o.values[17]===0));
    return {b,audio};
  }
});

test("existing resident controller physically approaches, dwells on, and leaves the three umbrella activities",t=>{
  const w=new Life.World(),watch=D.along(D.BEND,147,-7.07);
  const hooks={ground:(x,z,y)=>physics.floor_height(x,z,y,1.5),clear:(...a)=>physics.static_space_clear(...a)===1};
  const local=w.people.filter(p=>p.path?.id===D.WALKS[0].id||D.PEOPLE.some(q=>q.id===p.id)),totals=new Map(),returns=new Set(),begun=new Set();
  assert.equal(local.length,6);
  assert.equal(w.dailyStaff.filter(p=>p.id.startsWith(D.ID)).length,3);
  assert.equal(w.riverStaff.length,7);
  let last=new Map(),peak=0;
  for(let f=0;f<=2390;f++){
    w.update(f*.1,hooks,[watch.x,watch.y+1.6,watch.z],{weather:{rain:0},clock:{minutes:745}});
    let staying=0;
    for(const p of local){
      const m=w.activityAnchors.match(p);
      if(m){
        staying++;
        totals.set(m.anchor.id,(totals.get(m.anchor.id)||0)+(m.mobile?.1:0));
      }
      const trip=p.activityTrip;
      if(trip)begun.add(trip.anchor.id);
      const old=last.get(p.id);
      if(old&&!trip&&old.trip?.phase==="return")returns.add(old.trip.anchor.id);
      if(old){
        assert.ok(Math.hypot(p.pose.x-old.x,p.pose.z-old.z)<.27,"resident jump "+p.id+" "+f);
        assert.ok(!p.hidden);
      }
      last.set(p.id,{...p.pose,trip});
    }
    peak=Math.max(peak,staying);
  }
  assert.equal(begun.size,3);
  assert.equal(returns.size,3);
  assert.ok(D.ANCHORS.every(a=>totals.get(a.id)>=a.slots[0].seconds-.14));
  assert.ok(peak>=4);
  t.diagnostic(JSON.stringify({residentIds:local.map(p=>p.id),simSeconds:239,peak,returns:[...returns],dwell:Object.fromEntries(totals)}));
});
