"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),crypto=require("node:crypto");
const Life=require("../js/city-shuttle-life"),Scene=require("../js/city-shuttle-scene");
const {ActivitySample,loadRegulars,saveRegulars}=require("../js/city-shuttle-street-visits");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");

// Seven disjoint ground-level street sections, including the opposing frontage,
// all passers-by, existing keepers and intersecting lanes. Freeze the areas and
// times independently of which shops get a visitor. Never a city-wide sample.
const streets=[
  ["rongqiao-market",[-1426,2297,-1075,2311]],
  ["tangxi-workshops",[-1046,2289,-554,2303]],
  ["loom-market-west",[-1436,2129,-1345,2144]],
  ["loom-market-east",[-1223,2129,-1074,2144]],
  ["nancang-market-through",[-1055,1660,-777,1678]],
  ["nancang-tailor-row",[-1048,1809,-943,1823]],
  ["nancang-south-row",[-1048,2035,-943,2050]]
];
const routes=new Set(streets.map(([id])=>id)),layer=[.12,.82];
const branch="shidong-south-market-4";
const trades={tea:1,noodle:2,key:3,sew:4,fishball:5,fan:6,ice:8,store:0,barber:14,shoe:18};
const marketTrades={...trades,soap:0,ginger:0,egg:0,blueBowl:2,redBowl:2};
const external=process.env.CITY_SHUTTLE_VILLAGE_EVIDENCE,full=process.env.CITY_SHUTTLE_VILLAGE_FULL==="1";
const periods=external?[460,720,1040]:[720];
const sampleId=(id,minute)=>"village-shops/"+id+"/"+minute;
const ids=periods.flatMap(m=>streets.map(([id])=>sampleId(id,m)));
const shops=w=>[...w.activityAnchors.index.anchors.values()].filter(a=>a.shop);
let scene,engine;
function ground(x,z,y){return engine.floor_height(x,z,y,2);}
function clear(x,y,z,r){return engine.static_space_clear(x,y,z,r)===1;}
function roofed(x,y,z){return engine.static_camera_distance(x,y,z,x,y+24,z)<.985;}
const h={ground,clear,roofed};
test.before(()=>{
  scene=Scene.build({render:true});
  engine=loadPhysics(scene);
});
function inRange(p,[x0,z0,x1,z1]){
  const d=20;
  if(!p.path)return p.pose.x>=x0-d&&p.pose.x<=x1+d&&p.pose.z>=z0-d&&p.pose.z<=z1+d;
  return p.path._path.segments.some(({a,b})=>Math.min(a[0],b[0])<=x1+d&&Math.max(a[0],b[0])>=x0-d&&
    Math.min(a[2],b[2])<=z1+d&&Math.max(a[2],b[2])>=z0-d);
}
function supported(x,y,z,s){
  const floor=ground(x,z,y+.8);
  return Math.abs(floor-y)<.07&&clear(x,floor+.63*s,z,.41*s)&&clear(x,floor+1.04*s,z,.41*s)&&clear(x,floor+1.54*s,z,.24*s);
}
function separated(p,others){
  const {x,y,z}=p.pose;
  return !others.some(q=>q!==p&&!q.hidden&&Math.abs(y-q.pose.y)<1.1&&
    (x-q.pose.x)**2+(z-q.pose.z)**2<(.43*(p.profile.height+q.profile.height)/1.77+.12-1e-6)**2);
}
test("63 existing keepers and their signs, swept approaches, shelter and line of sight match the native street",t=>{
  const w=new Life.World(),sites=shops(w);
  const residents=new Map(w.people.map(p=>[p.id,p]));
  assert.equal(sites.length,63);
  assert.equal(new Set(sites.map(a=>a.shop.keeper)).size,63);
  assert.equal(w.people.filter(p=>routes.has(p.path?.id)).length,121);
  assert.equal(w.people.filter(p=>p.path?.id===branch).length,13);
  assert.deepEqual(new Set(sites.map(a=>a.gate.route)),new Set([...routes,branch]));
  for(const id of ["loom-court-parcel-7-1-1-vendor","north-covered-gallery-drying-deck-walk-0"]){
    const p=residents.get(id);
    assert.ok(p&&!p.shopCounter&&!sites.some(a=>a.gate.route===p.path?.id),id);
  }
  const items=new Map(scene.objects.filter(o=>/-(steel-countertop|fascia)$/.test(o.id)).map(o=>[o.id,o.values]));
  let probes=0;
  for(const a of sites){
    const {keeper,trade}=a.shop,k=residents.get(keeper);
    assert.ok(k.shopCounter===a.id&&k.mode==="vendor"&&!w.activityAnchors.match(k));
    assert.equal(items.get(a.facilityId)?.[17],1,a.id);
    assert.equal(items.get(a.facilityId.replace("-steel-countertop","-fascia"))?.[18],marketTrades[trade],a.id);
    const [x,y,z]=a.slots[0].pose,host=k.pose;
    assert.ok(roofed(x,y+1.53,z)&&roofed(host.x,host.y+k.profile.height,host.z));
    assert.ok(engine.static_camera_distance(x,y+1.32,z,host.x,host.y+1.42,host.z)>.98);
    for(let j=0;j<=30;j++){
      assert.ok(supported(x,y,z+(a.gate.pose[2]-z)*j/30,1.03),a.id);
      probes++;
    }
  }
  t.diagnostic(JSON.stringify({shops:sites.length,probes}));
});

function frame(w,p,env,offset=2.3,aspect=16/9){
  const {x,z}=p.pose,a=p.activityTrip.anchor,actors=new Map();
  const q=w.frame([x+offset,1.9,z,-Math.PI/2,-.04],ground,aspect,true,null,env,
    (id,pose,profile,mode)=>{if(id===p.id||id===a.shop.keeper)actors.set(id,{pose,mode});});
  return {actors,event:q.events.find(ev=>ev.id===a.id),props:q.objects.filter(o=>o.owner==="living/"+a.id),
    voices:q.audio.filter(v=>actors.has(v.id)&&v.kind==="voice")};
}
function checkExchange(w,p,env,turn){
  const trip=p.activityTrip,a=trip.anchor,host=a.shop.keeper;
  const {actors,event,props,voices}=frame(w,p,env,2.3,turn===1?360/780:16/9);
  assert.equal(actors.get(host)?.mode,"vendor");
  assert.equal(actors.get(p.id)?.mode,trip.slot.mode);
  for(const {pose} of actors.values())assert.ok(pose.handTargets?.[1].every(Number.isFinite));
  assert.equal(event?.turn,turn);
  assert.equal(event.speaker,turn===1?p.id:host);
  assert.ok(event.label.includes(trip.lines[turn]));
  assert.deepEqual(voices.map(v=>v.id),[event.speaker]);
  assert.ok(props.length>=2&&props.length<=4&&props.every(o=>o.values[17]===0));
  return {trade:a.shop.trade,turn,speaker:event.speaker,label:event.label,props:props.map(o=>o.id.split("/").at(-1))};
}

function simulate(minute,control=false){
  const w=new Life.World({streetShift:true}),worldRoster=w.people.length;
  if(!full)w.people=w.people.filter(p=>streets.some(([,bounds])=>inRange(p,bounds)));
  const a=w.activityAnchors,locals=w.people.filter(p=>routes.has(p.path?.id));
  // Retain the original seven census windows, including when the whole
  // population is loaded. The new street is sampled separately.
  const scoped=shops(w).filter(s=>routes.has(s.gate.route));
  const hosts=new Set(scoped.map(s=>s.shop.keeper));
  const keepers=new Map(w.people.filter(p=>hosts.has(p.id)&&p.shopCounter).map(p=>[p.id,p]));
  assert.equal(keepers.size,55);
  assert.equal(locals.length,121);
  if(control)for(const id of routes){
    assert.ok(a.index.gateByRoute.get(id).every(v=>v.anchor.shop));
    a.index.gateByRoute.delete(id);
  }
  const samples=streets.map(([id,bounds])=>{
    const people=w.people.filter(p=>inRange(p,bounds));
    const audit=new ActivitySample(a,{bounds,layer,clear(p,m){
      const k=keepers.get(m.anchor.shop?.keeper),q=p.pose;
      return k&&!k.hidden&&!k.eventOwned&&supported(q.x,q.y,q.z,p.profile.height/1.77)&&separated(p,people)&&
        engine.static_camera_distance(q.x,q.y+1.32,q.z,k.pose.x,k.pose.y+1.42,k.pose.z)>.98;
    }});
    return {id:sampleId(id,minute),bounds,people,audit};
  });
  const observed=new Set(),participants=new Set(),exchanges=new Map(),inFlight=new Map(),resumed=new Map();
  const shot=[-1406,2,2303,0,.05],env={clock:{minutes:minute,quiet:0},weather:{rain:0},roofed};
  let started=0,finished=0,aborted=0,detours=0,maxBlocked=0,steps=0,maxHeld=0;
  for(let tick=0;tick<=1750;tick++){
    // Close the gates only AFTER the measurement. Everyone already in a
    // conversation can finish it and walk back; no reset or teleport.
    if(tick===1501)env.clock.minutes=1380;
    const time=tick/10;
    w.update(time,h,shot,env);
    if(tick>=40&&tick<=1500)for(const {people,audit} of samples)audit.observe(people,time);
    for(const p of locals){
      const trip=p.activityTrip,old=inFlight.get(p.id);
      if(!trip&&!old){
        if(resumed.has(p.id)&&Math.abs(p.distance-resumed.get(p.id))>.3)resumed.delete(p.id);
        continue;
      }
      const last=old?.pose??trip.entry,{x,y,z}=p.pose;
      assert.ok(Math.hypot(x-last[0],z-last[2])<.144,p.id+" jumped");
      assert.ok(supported(x,y,z,p.profile.height/1.77),p.id);
      steps++;
      if(!trip){
        assert.equal(old.trip.phase,"return");
        if(old.trip.rejoin){
          detours++;assert.equal(p.distance,old.trip.rejoin.distance);
        }else{
          assert.equal(p.distance,old.distance);
          assert.ok(Math.hypot(x-old.trip.entry[0],z-old.trip.entry[2])<.001);
        }
        if(old.trip.seconds===0)aborted++;
        else assert.ok(old.trip.seconds+1e-6>=old.trip.slot.seconds);
        resumed.set(p.id,p.distance);inFlight.delete(p.id);finished++;
        continue;
      }
      if(!old){started++;assert.ok(tick<=1500);}
      assert.equal(a.reserved.get(trip.slot.id),p.id);
      assert.equal(a.index.groups.get(trip.anchor.group).holders.size,1);
      assert.equal(a.active.get(p.id),p);
      assert.equal(p.distance,old?.distance??p.distance);
      maxBlocked=Math.max(maxBlocked,trip.blocked);
      inFlight.set(p.id,{trip,pose:[x,y,z],distance:p.distance});
      if(trip.phase!=="dwell")continue;
      observed.add(trip.anchor.id);participants.add(p.id);
      assert.equal(a.match(p)?.anchor,trip.anchor);
      const trade=trip.anchor.shop.trade,progress=trip.seconds/trip.slot.seconds;
      if(minute===720&&!exchanges.has(trade))exchanges.set(trade,{p,lines:[]});
      const conversation=exchanges.get(trade);
      if(conversation?.p===p&&progress>=[.12,.48,.80][conversation.lines.length])
        conversation.lines.push(checkExchange(w,p,env,conversation.lines.length));
    }
    maxHeld=Math.max(maxHeld,inFlight.size);
  }
  assert.equal(inFlight.size,0);assert.equal(started,finished);
  assert.equal(resumed.size,0,"returned to their original walks");
  for(const site of scoped)assert.equal(a.reserved.has(site.slots[0].id),false);
  const areas=samples.map(({id,bounds,audit})=>{
    const r=audit.report();
    assert.equal(r.coverage,"partial");assert.equal(r.fixedSeconds,0);assert.equal(r.skippedSeconds,0);
    assert.ok(r.personSeconds>0&&r.elapsed===146);
    assert.ok(control?r.mobileSeconds===0:r.mobileSeconds>0,id);
    return {id,bounds,...r};
  });
  if(control)assert.equal(started,0);
  else if(minute===720){
    assert.deepEqual(new Set(exchanges.keys()),new Set(Object.keys(trades)));
    for(const {lines} of exchanges.values())assert.equal(lines.length,3);
    assert.ok(participants.size>60&&observed.size>=50);
  }
  const personSeconds=areas.reduce((s,r)=>s+r.personSeconds,0);
  const purposefulSeconds=areas.reduce((s,r)=>s+r.purposefulSeconds,0);
  return {minute,control,coverage:"partial",worldRoster,simulatedRoster:w.people.length,started,finished,aborted,detours,
    maxBlocked,maxHeld,steps,guests:participants.size,visited:observed.size,unvisited:scoped.filter(s=>!observed.has(s.id)).map(s=>s.id),
    personSeconds,purposefulSeconds,scopedShare:purposefulSeconds/personSeconds,areas,
    exchanges:[...exchanges.values()].map(v=>v.lines)};
}
test("existing visitors leave and resume their walks; local person-seconds use the unchanged ActivitySample with a no-visit control",t=>{
  const runs=periods.map(m=>simulate(m)),control=simulate(720,true);
  for(const {areas,exchanges,unvisited,...summary} of [...runs,control])t.diagnostic(JSON.stringify(summary));
  if(!external)return;
  const key=crypto.createHash("sha256").update(scene.packed).digest("hex");
  const records=runs.flatMap(r=>r.areas.map(({id,personSeconds,purposefulSeconds})=>({
    id,sampleRef:id+"/4-150",personSeconds,purposefulSeconds
  })));
  assert.deepEqual(records.map(r=>r.id),ids);
  fs.writeFileSync(external,JSON.stringify({coverage:"partial",scene:key,layer,start:4,end:150,hz:10,full,runs,control,
    manifest:{source:"resident-time-sample-index",scene:key,ids},
    evidence:{source:"verified-purposeful-resident-time",scene:key,coverage:"partial",records}},null,2)+"\n");
});

// Focused fault injection uses two original residents on their own paths.
// These trials contribute nothing to the seven-area person-second sample.
function pair(visitor="rongqiao-market-16",keeper="rongqiao-parcel-5-1-1-vendor",shopRegulars){
  const w=new Life.World({streetShift:true,shopRegulars}),a=w.activityAnchors;
  const p=w.people.find(q=>q.id===visitor),k=w.people.find(q=>q.id===keeper),site=a.index.anchors.get(k.shopCounter);
  w.people=[p,k];
  w.preparePeople(h);
  const env={weather:{rain:0},clock:{minutes:720},seatPlayer:null,reducedMotion:true,roofed};
  env.visibleWeather=env.weather;
  function advance(){
    const before=p.pose,trip=p.activityTrip||p.shopDeparture?.trip;
    w.time+=.1;
    w.walk(.1,h,[before.x,2,before.z],null,env.weather,env.clock,env.seatPlayer);
    if(!trip&&!p.activityTrip)return;
    const {x,y,z}=p.pose;
    assert.ok(Math.hypot(x-before.x,z-before.z)<.143,JSON.stringify({
      id:p.id,previous:[before.x,before.z],next:[x,z],event:p.eventOwned,staff:!k.hidden,rain:env.weather.rain
    }));
    assert.ok(supported(x,y,z,p.profile.height/1.77));
    if(env.seatPlayer)assert.ok(Math.hypot(x-env.seatPlayer.x,z-env.seatPlayer.z)>=.92);
    assert.equal(a.reserved.size,p.activityTrip?1:0);
  }
  function until(test,limit=240){
    for(let i=0;i<limit;i++){advance();if(test())return;}
    assert.fail("timed out "+JSON.stringify([p.id,w.time,p.pose,p.activityTrip?.phase]));
  }
  return {w,a,p,k,site,advance,until,env};
}
test("a player at the counter prevents a turn; obstruction mid-approach makes the guest back out",()=>{
  for(const before of [true,false]){
    const {a,p,site,env,advance,until}=pair(),[x,y,z]=site.slots[0].pose;
    if(before){
      env.seatPlayer={x,y,z};
      for(let i=0;i<40;i++){advance();assert.equal(a.active.size,0);}
    }else{
      until(()=>p.activityTrip?.phase==="approach");
      const trip=p.activityTrip;
      env.seatPlayer={x,y,z};
      until(()=>trip.blocked>3);
      until(()=>!p.activityTrip);
      assert.equal(trip.seconds,0);
      assert.ok(Math.hypot(trip.entry[0]-p.pose.x,trip.entry[2]-p.pose.z)<.001);
    }
    assert.ok(!site.shop.regulars.has(p));
    assert.equal(a.reserved.size,0);
  }
});
test("a player staying on the return point gets a clear path while the shopper walks around them",t=>{
  const {p,a,env,until}=pair();
  until(()=>p.activityTrip?.phase==="dwell");
  const trip=p.activityTrip,original=p.distance,[x,y,z]=trip.entry;
  env.seatPlayer={x,y,z};
  until(()=>p.blocked);
  assert.equal(a.match(p),null);
  until(()=>!p.activityTrip);
  assert.ok(trip.rejoin);
  const shifted=p.distance-original;
  assert.ok(Math.abs(Math.abs(shifted)-2.1)<.001&&Math.abs(p.pose.z-z)<.01);
  assert.equal(a.active.size,0);
  until(()=>Math.abs(p.distance-original)>3,20);
  t.diagnostic(JSON.stringify({guest:p.id,entry:trip.entry,shifted}));
});
test("light rain changes the tea service; a downpour, loss of staff or a local interruption releases the real reservation",()=>{
  const {w,p,env,until}=pair("nancang-tailor-row-3","nancang-parcel-6-0-2-vendor");
  env.weather.rain=.34;
  until(()=>p.activityTrip?.seconds>.4);
  assert.ok(p.activityTrip.rainWrap);
  assert.ok(checkExchange(w,p,env,0).props.includes("lid"));
  assert.equal(frame(w,p,env,24).props.length,0);
  assert.equal(frame(w,p,env,14).event,undefined);
  env.weather.rain=0;
  until(()=>p.activityTrip.seconds>3.7);
  assert.ok(checkExchange(w,p,env,1).props.includes("lid"));
  until(()=>!p.activityTrip);
  for(const reason of ["rain","staff","event"]){
    const {p,k,a,w,site,env,until,advance}=pair();
    const audit=new ActivitySample(a,{bounds:streets[0][1],layer,clear:p=>supported(p.pose.x,p.pose.y,p.pose.z,p.profile.height/1.77)});
    audit.observe(w.people,0);
    for(let i=0;i<40;i++){advance();audit.observe(w.people,w.time);}
    const trip=p.activityTrip;
    assert.ok(trip.seconds>1&&trip.seconds<2);
    if(reason==="rain")env.weather.rain=.95;
    if(reason==="staff")k.hidden=true;
    if(reason==="event")p.eventOwned=true;
    advance();audit.observe(w.people,w.time);
    assert.equal(a.match(p),null);
    assert.equal(audit.report().purposefulSeconds,0);
    assert.equal(trip.phase,"return");
    if(reason==="event"){
      assert.equal(a.reserved.size,0);
      assert.equal(a.active.size,0);
      assert.equal(p.shopDeparture.trip,trip);
      until(()=>!p.shopDeparture);
      assert.ok(Math.hypot(p.pose.x-trip.entry[0],p.pose.z-trip.entry[2])<.001);
    }else until(()=>!p.activityTrip);
    assert.ok(!site.shop.regulars.has(p));
    assert.equal(a.active.size,0);assert.equal(a.reserved.size,0);
    assert.equal(a.index.groups.get(site.group).holders.size,0);
  }
});
test("a second physical visit remembers a completed fitting without counting the keeper as a customer",t=>{
  const {p,w,env,site,until}=pair("loom-market-east-2","loom-court-parcel-8-1-1-vendor");
  until(()=>p.activityTrip?.seconds>.3);
  const first=checkExchange(w,p,env,0);
  until(()=>!p.activityTrip);
  assert.ok(site.shop.regulars.has(p));
  const firstTime=w.time;
  until(()=>p.activityTrip?.seconds>.3,3400);
  const next=checkExchange(w,p,env,0);
  assert.notEqual(first.label,next.label);
  assert.ok(p.travel>275&&w.time-firstTime>200);
  assert.equal(p.activityTrip.anchor,site);
  t.diagnostic(JSON.stringify({first:first.label,next:next.label,elapsed:w.time-firstTime,metres:p.travel}));
});
test("at the last loom counter a shopper clears a waiting player even on the turn back",t=>{
  for(const hz of [10,30,60]){
    const world=new Life.World({streetShift:true});
    const row=world.people.filter(q=>q.path?.id==="loom-market-west");
    const p=row.find(q=>q.id==="loom-market-west-0");
    assert.equal(row.length,9);
    world.people=row.concat(world.people.filter(q=>q.shopCounter&&q.id.startsWith("loom-court-parcel-")));
    world.routes=[];world.vehicles=[];world.preparePeople(h);
    const camera=[p.pose.x,2,p.pose.z],clock={minutes:460},weather={rain:0};
    let obstacle,trip,exit,minimum=Infinity;
    for(let i=1;i<=hz*32;i++){
      const before=p.pose;
      world.time=i/hz;
      world.walk(1/hz,h,camera,null,weather,clock,obstacle);
      assert.ok(Math.hypot(p.pose.x-before.x,p.pose.z-before.z)<1.42/hz+.001);
      if(!obstacle&&p.activityTrip?.seconds>1){
        trip=p.activityTrip;
        assert.equal(trip.anchor.shop.keeper,"loom-court-parcel-8-0-0-vendor");
        assert.ok(p.distance<2.1);
        const [x,,z]=trip.entry;
        obstacle={x,y:.3775,z};
      }
      if(!obstacle)continue;
      minimum=Math.min(minimum,Math.hypot(p.pose.x-obstacle.x,p.pose.z-obstacle.z));
      if(!p.activityTrip&&!exit){
        exit=world.time;
        assert.ok(trip.rejoin&&!world.activityAnchors.reserved.has(trip.slot.id));
      }
      if(world.time-exit>=7)break;
    }
    assert.ok(exit<25&&minimum>=.92);
    assert.ok(p.direction===1&&p.pose.x>obstacle.x+3);
    t.diagnostic(JSON.stringify({hz,exit,minimum,clear:p.pose.x-obstacle.x}));
  }
});
test("a briefly hidden guest releases the till before walking back to the same street",()=>{
  const {p,a,advance,until}=pair();
  until(()=>p.activityTrip?.seconds>1);
  const trip=p.activityTrip,pose=p.pose;
  p.hidden=true;
  for(let i=0;i<4;i++)advance();
  assert.equal(a.active.size,0);assert.equal(a.reserved.size,0);
  assert.equal(a.match(p),null);assert.equal(p.pose,pose);
  p.hidden=false;
  until(()=>!p.shopDeparture);
  assert.ok(Math.hypot(p.pose.x-trip.entry[0],p.pose.z-trip.entry[2])<.001);
  assert.equal(trip.anchor.shop.regulars.has(p),false);
});

test("all 63 shopfronts leave room to sidestep a player standing near the guest, including the two east loom jambs",t=>{
  const {sample}=require("../js/city-shuttle-streets");
  const w=new Life.World({streetShift:true}),roster=w.people,a=w.activityAnchors;
  w.routes=[];w.vehicles=[];
  const weather={rain:0};
  let cleared=0,nearest=Infinity;
  for(const site of shops(w))for(const [offset,dx,dz] of [
    [0,0,.925],[.38,.05,.95],[-.38,-.05,.95],[.52,.30,.90],[-.36,.48,.8]
  ]){
    const k=roster.find(q=>q.id===site.shop.keeper),side=Math.sign(Math.cos(k.pose.yaw));
    const [x,y,z]=site.slots[0].pose;
    // At the centre use a passer-by already travelling that way. Also
    // exercise both edges of the gate with the tallest local on that walk.
    const candidates=roster.filter(q=>q.path?.id===site.gate.route&&(offset!==0||q.direction===side));
    if(offset)candidates.sort((u,v)=>v.profile.height-u.profile.height);
    const p={...candidates[0]};
    p.distance=x+offset-p.path.points[0][0];p.side=side*.53;p.direction=side;
    p.pose=sample(p.path,p.distance,p.side);
    p.yaw=p.pose.yaw+(side<0?Math.PI:0);p.pose.yaw=p.yaw;
    const minutes=[720,840,960,1050,640].find(minute=>minute>=site.hours[0]&&minute<site.hours[1]&&
      site.gate.accepts(p,{minute,onStreet:()=>true}));
    assert.ok(minutes,site.id);
    const clock={minutes};
    w.people=[p,k];w.peoplePrepared=false;w.preparePeople(h);
    let player,trip;
    for(let i=0;i<320;i++){
      const before=p.pose;
      w.time+=.1;
      w.walk(.1,h,[x,y+1.6,z],null,weather,clock,player);
      assert.ok(Math.hypot(p.pose.x-before.x,p.pose.z-before.z)<.143,site.id);
      if(player)nearest=Math.min(nearest,Math.hypot(p.pose.x-player.x,p.pose.z-player.z));
      if(!player&&p.activityTrip?.seconds>.6){
        trip=p.activityTrip;
        assert.equal(trip.anchor.id,site.id);
        player={x:x+dx,y,z:z+side*dz};
        assert.equal(engine.reset_player(player.x,y,player.z,0,0),1,site.id);
      }
      if(trip&&!p.activityTrip)break;
    }
    assert.ok(trip?.rejoin&&!p.activityTrip&&!a.reserved.size,site.id);
    const onWalk=sample(p.path,p.distance,p.side);
    assert.ok(Math.hypot(p.pose.x-onWalk.x,p.pose.z-onWalk.z)<.001,site.id);
    cleared++;
  }
  assert.ok(nearest>=.92);assert.equal(cleared,315);
  t.diagnostic(JSON.stringify({cleared,nearest}));
});

test("the original fitting survives a browser save and a fresh city without restoring a queue or another resident",()=>{
  const visitor="loom-market-east-2",keeper="loom-court-parcel-8-1-1-vendor";
  const before=pair(visitor,keeper);
  before.until(()=>before.p.activityTrip?.seconds>.3);
  const first=checkExchange(before.w,before.p,before.env,0);
  assert.equal(before.a.takeRegulars(),null);
  before.until(()=>!before.p.activityTrip);
  const records=before.a.takeRegulars();
  assert.deepEqual(records,[[before.site.id,visitor]]);
  assert.equal(before.a.takeRegulars(),null);
  const data=new Map(),storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)};
  saveRegulars(records,storage);
  const saved=loadRegulars(storage);
  assert.deepEqual(saved,records);
  const after=pair(visitor,keeper,[...saved,...saved,null,["unknown",visitor],[before.site.id,"nancang-market-through-7"]]);
  assert.equal(after.a.active.size,0);assert.equal(after.a.reserved.size,0);
  assert.equal(after.site.shop.regulars.size,1);
  assert.notEqual(before.p,after.p);assert.ok(after.site.shop.regulars.has(after.p));
  after.until(()=>after.p.activityTrip?.seconds>.3);
  const next=checkExchange(after.w,after.p,after.env,0);
  assert.notEqual(next.label,first.label);
  assert.ok(next.label.includes(after.site.shop.returnLines[0]));
  after.until(()=>!after.p.activityTrip);
  assert.equal(after.a.takeRegulars(),null);
  const denied={getItem(){throw Error("denied");},setItem(){throw Error("full");}};
  assert.equal(loadRegulars(denied),null);
  assert.doesNotThrow(()=>saveRegulars(records,denied));
  assert.equal(loadRegulars({getItem:()=>"{bad"}),null);
  assert.equal(loadRegulars({getItem:()=>"{}"}),null);
});

test("the two Shidong noodle windows serve neighbours in different bowls and recognise them after a reload",t=>{
  const w=new Life.World({streetShift:true}),sites=shops(w).filter(a=>a.gate.route===branch);
  const hosts=new Set(sites.map(a=>a.shop.keeper));
  w.people=w.people.filter(p=>p.path?.id===branch||hosts.has(p.id));
  w.vehicles=[];w.routes=[];w.preparePeople(h);
  assert.equal(w.people.length,21);
  const env={weather:{rain:0},clock:{minutes:720,quiet:0},reducedMotion:true,roofed};
  env.visibleWeather=env.weather;
  const bowls={redBowl:[.62,.22,.17],blueBowl:[.21,.45,.61]},visits=new Map();
  // No position injection. Only watch the original walkers from the street.
  for(let i=0;i<1270;i++){
    if(i===1010)env.clock.minutes=1380;
    w.time+=.1;
    w.walk(.1,h,[-612,2,2059.6],null,env.weather,env.clock);
    for(const p of w.people){
      const trip=p.activityTrip;
      if(trip?.phase!=="dwell")continue;
      const site=trip.anchor,trade=site.shop.trade;
      assert.ok(supported(p.pose.x,p.pose.y,p.pose.z,p.profile.height/1.77));
      if(!visits.has(trade))visits.set(trade,{site,guest:p.id,lines:[]});
      const v=visits.get(trade),turn=v.lines.length;
      if(v.guest!==p.id||turn===3||trip.seconds/trip.slot.seconds<[.12,.48,.8][turn])continue;
      v.lines.push(checkExchange(w,p,env,turn));
      if(turn===0&&bowls[trade]){
        const rim=frame(w,p,env).props.find(o=>o.id.endsWith("/rim"));
        assert.deepEqual(rim.values.slice(7,10),bowls[trade]);
        assert.ok(v.lines[0].props.includes("broth"));
      }
    }
  }
  assert.equal(visits.size,8);
  for(const v of visits.values())assert.equal(v.lines.length,3,v.site.id);
  assert.equal(w.activityAnchors.reserved.size,0);
  const records=w.activityAnchors.takeRegulars();
  for(const trade of Object.keys(bowls)){
    const {site,guest}=visits.get(trade);
    assert.ok(records.some(([id,p])=>id===site.id&&p===guest));
    for(const rain of [0,.34]){
      const f=pair(guest,site.shop.keeper,records);
      f.env.weather.rain=rain;
      f.until(()=>f.p.activityTrip?.seconds>.4);
      assert.equal(f.p.activityTrip.anchor,f.site);
      const first=checkExchange(f.w,f.p,f.env,0);
      if(rain)assert.ok(first.props.includes("lid")&&first.label.includes("碗"));
      else assert.ok(first.label.includes(site.shop.returnLines[0]));
    }
  }
  t.diagnostic(JSON.stringify({stalls:visits.size,turns:[...visits.values()].flatMap(v=>v.lines).length,
    diners:Object.keys(bowls).map(key=>visits.get(key).guest)}));
});
