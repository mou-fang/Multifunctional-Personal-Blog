"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),
  G=require("../js/city-shuttle-geometry"),S=require("../js/city-shuttle-streets"),
  F=require("../js/city-shuttle-ferry-sites"),Ferry=require("../js/city-shuttle-ferry"),
  Life=require("../js/city-shuttle-life"),A=require("../js/city-shuttle-actors"),M=require("../js/city-shuttle-river-bench"),
  {envelope}=require("../scripts/city-shuttle-clearance.cjs"),{loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder("metro");S.author(b);F.author(b);const packet=b.finish(),E=loadPhysics(packet);
const feet=new Float32Array(E.memory.buffer,E.state_ptr(),8);
const cohort=new Life.World({streetShift:true}).people.filter(p=>p.path?.id==="oldtown-river-shops");
const ferry=new Ferry.Controller(),service=ferry.serviceAt(1);
const floor=(x,z,y=.73)=>E.floor_height(x,z,y,1.4);
const clear=(x,y,z,r)=>E.static_space_clear(x,y,z,r)===1;
const small=x=>Math.atan2(Math.sin(x),Math.cos(x));
function ray(a,b,r=.049){
  for(let j=2;j<239;j++){const t=j/240,pos=a.map((v,i)=>v+(b[i]-v)*t);if(!clear(...pos,r))return false;}
  return true;
}
test("both seats are the original solid slats with a grounded independently walkable approach and the real southern ferry in view",t=>{
  assert.equal(cohort.length,35);
  assert.ok(M.visibleService(service));
  assert.equal(M.visibleService({boat:{x:service.boat.x,y:service.boat.y,z:F.NORTH.berth}}),false);
  let walked=0,steps=0,top=0;
  for(const q of M.BENCHES){
    const plank=packet.objects.find(o=>o.id===q.part);
    assert.ok(plank&&plank.values[17]===1);
    const bound=envelope(plank.values.map(Math.fround));
    assert.ok(Math.abs(bound[5]-M.SEAT_Y)<1e-6&&Math.abs(floor(q.stand[0],q.stand[2])-M.Y)<1e-6);
    assert.ok(Math.min(q.seat[0]-bound[0],bound[2]-q.seat[0])>.023&&bound[3]-q.seat[2]>.5);
    assert.ok(ray([q.seat[0],1.87,q.seat[2]],[service.boat.x,service.boat.y+2.29,service.boat.z]));
    assert.equal(E.reset_player(...q.entry,q.yaw,0),1);
    for(const to of [q.corner,q.stand,q.corner,q.entry])for(let j=0;j<4000;j++){
      const d=Math.hypot(to[0]-feet[0],to[2]-feet[2]);if(d<.071)break;
      assert.ok(j<3999,JSON.stringify({q:q.key,to,at:Array.from(feet)}));
      const before=[feet[0],feet[1],feet[2]],dt=Math.min(.024,d/2.16),
        yaw=small(Math.atan2(to[0]-feet[0],feet[2]-to[2])-feet[3]);
      E.player_tick(dt,1,yaw/(1.7*dt),0);
      walked+=Math.hypot(feet[0]-before[0],feet[2]-before[2]);
      top=Math.max(top,Math.abs(feet[1]-before[1]));steps++;
    }
  }
  assert.ok(walked>38&&top<.012);
  t.diagnostic(JSON.stringify({walked,steps,top}));
});
test("real adult rigs sit and rise slowly above the solid plank with all feet on paving, no shins in the furniture",t=>{
  let frames=0,legSamples=0,pelvisError=0,soleError=0,max=0,contacts=0;
  const eligible=cohort.filter(p=>M.fits(p.profile));
  assert.equal(eligible.length,14);
  assert.ok(cohort.some(p=>p.profile.height===1.1&&!M.fits(p.profile)));
  for(const p of eligible)for(const q of M.BENCHES)for(const reverse of [false,true]){
    const profile={...p.profile,headStyle:undefined,headModel:undefined},s=profile.height/1.77,
      stand={x:q.stand[0],y:M.Y-.014*s,z:q.stand[2],yaw:q.yaw};
    let previous=null;
    for(let j=0;j<=64;j++){
      const a=(reverse?64-j:j)/64,pose=M.pose(q,profile,a,stand,service,3.6);
      const temp=new G.Builder("supported-perch");temp.skinPoses=[];temp.skinEye=[pose.x,pose.y+1.5,pose.z-4];
      A.drawPerson(temp,p.id,pose,profile,a===1?"sit-phone":"wait",3.6,0,5,0);
      const visible=temp.skinPoses[0],bones=k=>visible.joints.slice(k*3,k*3+3);
      assert.ok(visible?.grounded,JSON.stringify({id:p.id,a,q:q.key}));
      if(previous)max=Math.max(max,Math.hypot(pose.x-previous.x,pose.z-previous.z));
      assert.ok(pose.y<=M.Y&&pose.y>=M.Y-.02);previous=pose;
      for(const [n,m,r] of [[13,14,.0825],[14,15,.0595],[17,18,.0825],[18,19,.0595]]){
        const from=bones(n),to=bones(m);
        for(let k=0;k<=21;k++){
          const f=k/21,point=from.map((v,i)=>v+(to[i]-v)*f);
          assert.ok(clear(...point,r*s),JSON.stringify({p:p.id,bay:q.key,a,n,point}));
          legSamples++;
        }
      }
      assert.ok(pose.benchStep.filter(step=>step.lift>.001).length<=1);
      for(const sole of temp.objects.filter(o=>/sole--?1$/.test(o.id))){
        const d=envelope(sole.values.map(Math.fround)),lift=pose.benchStep[sole.id.endsWith("sole--1")?0:1].lift,
          err=Math.abs(floor(sole.values[0],sole.values[2])+lift-d[4]);
        assert.ok(err<.004,JSON.stringify({p:p.id,bay:q.key,a,err}));soleError=Math.max(soleError,err);
      }
      if(a===1){
        const hip=temp.objects.find(o=>o.id.endsWith("pelvis")),err=Math.abs(envelope(hip.values.map(Math.fround))[4]-M.SEAT_Y);
        assert.ok(err<.004);pelvisError=Math.max(pelvisError,err);
        // The contact sits inside the same Float32 board, rather than a
        // merely similar mesh at the right height elsewhere.
        assert.ok(!clear(pose.x,M.SEAT_Y-.002,pose.z,.0005));contacts++;
      }
      frames++;
    }
  }
  assert.ok(max<.018&&contacts===56);
  t.diagnostic(JSON.stringify({frames,legSamples,pelvisError,soleError,max,contacts,eligible:eligible.length,source:cohort.length}));
});

const Visits=require("../js/city-shuttle-street-visits");
function routeHarness(){
  const anchors=M.anchors(),map=new Visits.ActivityAnchors(anchors),clock={minute:770,enabled:true,rain:0,ferryService:service,time:1},
    walking=cohort.filter(p=>M.fits(p.profile)).slice(0,2),other=[];
  const actors=walking.map((saved,index)=>{
    const q=M.BENCHES[index],p={...saved,profile:{...saved.profile},pose:{x:q.entry[0],y:M.Y-.014*saved.profile.height/1.77,z:q.entry[2],yaw:0},
      yaw:0,mode:"walk",blocked:false,distance:482+index*23,travel:0};
    other.push(p);return p;
  });
  const context={...clock,
    placement(p,pose){
      const s=p.profile.height/1.77,y=floor(pose.x,pose.z,pose.y+.80);
      if(!Number.isFinite(y)||Math.abs(pose.y-y)>.65||![.63,1.04,1.54].every((v,i)=>clear(pose.x,y+v*s,pose.z,(i===2?.24:.41)*s)))return null;
      return {...pose,y:y-.014*s};
    },free(p,position){return !other.some(staticOther=>staticOther!==p&&Math.hypot(staticOther.pose.x-position.x,staticOther.pose.z-position.z)<.875);},
    occupy(p,pose){p.pose=pose;},seatGround:floor,seatClear:clear};
  return {actors,map,context,anchors,other};
}
function movementProof(choose){
  const {actors,map,context,anchors}=routeHarness();
  const original=actors.map(p=>({...p.pose,s:p.distance})),round=actors.map(()=>[]),reversed=actors.map(()=>[]),counts=actors.map(()=>0),
    max=[0,0];
  for(const [i,p] of actors.entries()){
    assert.equal(map.begin(p,context)?.anchor,anchors[i]);
    assert.equal(p.activityTrip.seatService.index,service.index);
  }
  for(let t=0;t<550&&map.active.size;t++){
    context.time+=.076;
    choose?.(actors,context,t);
    for(const [i,p] of actors.entries()){
      const last=p.pose,trip=p.activityTrip;
      if(!trip)continue;
      map.step(p,.076,context);
      const d=Math.hypot(last.x-p.pose.x,last.z-p.pose.z);
      assert.ok(d<.117,JSON.stringify({i,t,d,phase:trip.phase}));
      max[i]=Math.max(max[i],d);
      assert.equal(p.distance,original[i].s,"no path reassignment");
      if(p.activityTrip?.phase!==round[i].at(-1))round[i].push(p.activityTrip?.phase);
      if(trip.phase==="sit-out")reversed[i].push(trip.seatProgress);
      if(map.match(p))counts[i]+=.076;
    }
    assert.ok(Math.hypot(actors[0].pose.x-actors[1].pose.x,actors[0].pose.z-actors[1].pose.z)>20);
  }
  assert.equal(map.active.size,0);
  for(const [i,p] of actors.entries()){
    assert.ok(Math.hypot(p.pose.x-original[i].x,p.pose.z-original[i].z)<.011);
    assert.ok(!p.activityTrip&&!p.activity&&!Number.isFinite(p.pose.benchAnkle));
    assert.ok(reversed[i].every((v,j)=>!j||v<=reversed[i][j-1]));
  }
  assert.ok(anchors.every(a=>map.index.groups.get(a.group).holders.size===0));
  assert.equal(map.reserved.size,0);return {round,counts,max};
}
test("two original people lease two separate old seats, finish genuine waits and walk back to exactly their initial route distances",t=>{
  const out=movementProof();
  assert.deepEqual(out.round,[["approach","sit-in","dwell","sit-out","return",undefined],["approach","sit-in","dwell","sit-out","return",undefined]]);
  assert.ok(out.counts.every(x=>x>=10.7&&x<11.0));
  t.diagnostic(JSON.stringify(out));
});
test("an invalidated boat leg and a sudden rain release both real routes without a teleport or an artificial dwell",t=>{
  let cut=false;const early=movementProof((actors,ctx)=>{
    if(!cut&&actors.some(p=>p.activityTrip?.phase==="sit-in"&&p.activityTrip.seatProgress>.23)){
      ctx.ferryService={...service,index:service.index+1};cut=true;
    }
  });
  assert.ok(cut);assert.ok(early.counts.every(x=>x===0));
  assert.ok(early.round.some(x=>x.includes("sit-out"))&&early.round.every(x=>!x.includes("dwell")));
  let wet=false;const late=movementProof((actors,ctx)=>{
    if(!wet&&actors.every(p=>p.activityTrip?.phase==="dwell"&&p.activityTrip.seconds>3.2)){
      ctx.rain=.82;ctx.interrupt=true;ctx.heavyRain=true;wet=true;
    }
  });
  assert.ok(wet&&late.counts.every(x=>x>3.1&&x<7.3));
  t.diagnostic(JSON.stringify({early,late}));
});
test("a player can sit on availability, withdraw and block a dismount safely without artificially inflating the seat count",()=>{
  const {actors,map,context,anchors}=routeHarness(),[p]=actors,q=M.BENCHES[0],a=anchors[0];
  context.seatPlayer={x:q.stand[0],y:M.Y,z:q.stand[2]};
  assert.equal(map.begin(p,context),null);
  context.seatPlayer=null;
  assert.equal(map.begin(p,context)?.anchor,a);
  for(let i=0;i<280&&p.activityTrip.phase!=="dwell";i++){map.step(p,.08,context);context.time+=.08;}
  assert.equal(p.activityTrip.phase,"dwell");
  context.seatPlayer={x:q.stand[0],y:M.Y,z:q.stand[2]};
  for(let t=0;t<20;t++)map.step(p,.08,context);
  assert.equal(p.activityTrip.phase,"sit-out");assert.ok(p.blocked);
  assert.equal(map.match(p),null);
  assert.ok(Math.hypot(p.pose.x-context.seatPlayer.x,p.pose.z-context.seatPlayer.z)>.49);
  context.seatPlayer=null;
  for(let i=0;i<300&&p.activityTrip;i++)map.step(p,.08,context);
  assert.equal(p.activityTrip,null);assert.equal(map.index.groups.get(a.group).holders.size,0);
  context.rain=.25;
  const other=actors[1];assert.equal(map.begin(other,context),null);
  context.rain=0;context.ferryService={...service,boat:{...service.boat,z:F.NORTH.berth}};
  assert.equal(map.begin(other,context),null);
});

function originalQuay(which){
  const w=new Life.World({streetShift:true});
  w.people=w.people.filter(p=>/^oldtown-river-(shops|east)-/.test(p.id)||w.riverStaff.includes(p));
  w.dailyStaff=[];w.vehicles=[];w.routes=[];w.marketVendors=[];
  const active=new Map(),complete=[],hooks={ground:floor,clear,roofed:(x,y,z)=>E.static_camera_distance(x,y,z,x,y+24,z)<.985};
  let wet=false,largest=0;
  // This is the original quay and original 67 walking residents, plus
  // their seven existing hosts. No placements or rewritten path distances.
  for(let i=0;i<=3500;i++){
    const t=i/10;
    if(which==="interrupted"&&w.people.some(p=>p.activityTrip?.anchor.id.startsWith(M.ID)&&p.activityTrip.phase==="sit-in"&&p.activityTrip.seatProgress>.36))
      wet=true;
    w.update(t,hooks,[-1130,2,1366],{clock:{minutes:750},weather:{rain:wet?.82:0}});
    for(const p of w.people){
      const lease=p.activityTrip,track=active.get(p.id);
      if(lease?.anchor.id.startsWith(M.ID)){
        assert.ok(/^oldtown-river-shops-/.test(p.id)&&M.fits(p.profile)&&!p.eventOwned);
        if(!track)active.set(p.id,{id:p.id,site:lease.anchor.id,original:p.distance,
          start:lease.entry.slice(),previous:p.pose,metres:0,phases:[],legs:[],standing:0});
        const q=active.get(p.id),move=Math.hypot(q.previous.x-p.pose.x,q.previous.z-p.pose.z);
        assert.ok(move<.17);largest=Math.max(largest,move);q.previous=p.pose;q.metres+=move;
        if(q.phases.at(-1)!==lease.phase)q.phases.push(lease.phase);
        if(q.legs.at(-1)!==lease.seatService.index)q.legs.push(lease.seatService.index);
        if(w.activityAnchors.match(p)){
          assert.equal(lease.phase,"dwell");assert.equal(lease.seatProgress,1);
          q.standing++;
        }
      }else if(track){
        assert.equal(p.distance,track.original);
        assert.ok(Math.hypot(track.start[0]-p.pose.x,track.start[2]-p.pose.z)<.012);
        active.delete(p.id);
        complete.push({id:p.id,site:track.site,phases:track.phases,seconds:track.standing/10,range:+track.metres.toFixed(3),legs:track.legs});
      }
    }
  }
  assert.equal(w.people.length,74);
  assert.equal(active.size,0);assert.ok(largest>0);
  return {wet,largest,complete};
}
test("original uninterrupted World visitors follow the real approaching ferry through its ordinary dock index change; sudden rain makes them reverse and leave",t=>{
  const sunny=originalQuay("sunny");
  assert.equal(sunny.wet,false);
  assert.equal(sunny.complete.length,2);
  assert.ok(sunny.complete.every(q=>q.seconds>=7&&q.range>20));
  assert.ok(sunny.complete.some(q=>q.legs.length>1));
  assert.equal(new Set(sunny.complete.map(p=>p.site)).size,2);
  const rain=originalQuay("interrupted");
  assert.ok(rain.wet&&rain.complete.some(q=>q.phases.includes("sit-out")&&!q.phases.includes("dwell")));
  assert.ok(rain.complete.every(q=>q.seconds===0));
  t.diagnostic(JSON.stringify({sunny,rain}));
});

test("only a flat native pelvis patch with planted feet counts; remove, tilt or obstruct the original-height seat and it fails",()=>{
  const {supportedPerch}=require("../scripts/city-shuttle-river-perch-support.cjs");
  const q=M.BENCHES[0],profile={height:1.77},anchor=M.anchors()[0],slot=anchor.slots[0],pose=M.pose(q,profile,1,null,service,2),
    p={profile,pose,activityTrip:{phase:"dwell",seatProgress:1,anchor,slot}};
  assert.ok(supportedPerch(E,p));
  assert.equal(supportedPerch(E,{...p,activityTrip:{...p.activityTrip,phase:"sit-in"}}),false);
  function build(caseId){
    const g=new G.Builder(caseId);
    g.site("fixture","native witness",0,0,"",()=>{
    g.part("stone-ground",pose.x,.215,pose.z,5,.43,5,"stone",{material:24});
    const tilt=caseId==="tilted"?.69:0;
    if(caseId!=="no-board"){
      g.part("real-shaped-plank",pose.x,.91-.06/Math.cos(tilt),pose.z,2.1,.12,.58,"brick",{pitch:tilt,material:26});
    }
    if(caseId==="obstructed"){
      g.part("in-the-seat",pose.x,1.62,pose.z,.35,.48,.42,"stone",{material:21});
    }
    });
    return loadPhysics(g.finish());
  }
  assert.ok(supportedPerch(build("level"),p));
  assert.equal(supportedPerch(build("no-board"),p),false);
  const tipped=build("tilted");
  assert.ok(Math.abs(tipped.floor_height(pose.x,pose.z,1.12,1.4)-.91)<.009,"centre alone is not enough");
  assert.equal(supportedPerch(tipped,p),false);
  assert.equal(supportedPerch(build("obstructed"),p),false);
  assert.equal(supportedPerch(E,{...p,pose:{...pose,benchLift:.047}}),false);
});

test("the browser Worker activates both benches only when their module is loaded before Life, through the versioned entry chain",t=>{
  const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
  const root=path.resolve(__dirname,".."),dir=path.join(root,"js"),read=f=>fs.readFileSync(path.join(root,f),"utf8"),
    page=read("index.html"),registry=read("js/page-registry.js"),client=read("js/city-shuttle.js"),
    pageUrl=page.match(/src="\/js\/(page-registry\.js\?v=[\w.-]+)"/)?.[1],
    clientUrl=registry.match(/"(js\/city-shuttle\.js\?v=[\w.-]+)"/)?.[1],
    workerUrl=client.match(/new URL\("(city-shuttle-worker\.js\?v=[\w.-]+)"/)?.[1];
  assert.ok(pageUrl&&clientUrl&&workerUrl);
  function wire(late){
    const seen=[],deferred=[],own={WebAssembly,performance,URL,fetch(){assert.fail("no geometry boot in this load-only check");}};
    own.self=own;const scope=vm.createContext(own);
    assert.equal(vm.runInContext("typeof require",scope),"undefined");
    function load(url){
      const name=url.split("?")[0];seen.push(url);
      vm.runInContext(fs.readFileSync(path.join(dir,name),"utf8"),scope,{filename:url});
    }
    own.importScripts=(...urls)=>urls.forEach(url=>{
      if(late&&url.startsWith("city-shuttle-river-bench.js?"))deferred.push(url);
      else load(url);
    });
    load(workerUrl);
    deferred.forEach(load);
    return {seen,own};
  }
  const at=(list,file)=>list.findIndex(v=>v.startsWith(file+".js?v="));
  const {own,seen}=wire(false),benchIndex=at(seen,"city-shuttle-river-bench"),lifeIndex=at(seen,"city-shuttle-life");
  assert.ok(benchIndex>0&&benchIndex<lifeIndex);
  const w=new own.CityShuttleLife.World({streetShift:true});
  assert.equal([...w.activityAnchors.index.anchors.keys()].filter(id=>id.startsWith(M.ID)).length,2);
  assert.equal(w.people.length,new Life.World({streetShift:true}).people.length);
  // Earlier snapshots imported the otherwise valid module too late, after
  // Life had already captured an undefined global. Reproduce that order
  // with precisely these shipped assets and without any CommonJS fallback.
  const wrong=wire(true);
  assert.ok(at(wrong.seen,"city-shuttle-river-bench")>at(wrong.seen,"city-shuttle-life"));
  assert.ok(wrong.own.CityShuttleRiverBench);
  assert.throws(()=>new wrong.own.CityShuttleLife.World({streetShift:true}),/undefined.*anchors/);
  t.diagnostic(JSON.stringify({pageUrl,clientUrl,workerUrl,bench:seen[benchIndex],life:seen[lifeIndex],people:w.people.length}));
});
