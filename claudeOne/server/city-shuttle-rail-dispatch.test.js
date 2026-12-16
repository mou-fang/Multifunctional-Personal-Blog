const test=require("node:test");
const assert=require("node:assert/strict");
const {SCHEDULES,BOARD_END,DOOR,MIN_GAP}=require("../js/city-shuttle-rail-fleet");
const Fleet=require("../js/city-shuttle-rail-fleet");
const {wrap}=require("../js/city-shuttle-rail-loops");
const Driver=require("../js/city-shuttle-rail-drive");
const Ride=require("../js/city-shuttle-train-ride");
const Control=require("../js/city-shuttle-vehicle-control");
const doors=[-35.25,-26.25,-14.75,-5.75,5.75,14.75,26.25,35.25];
const round=n=>Math.round(n*1000)/1000;

// These probes exercise timetable, physical door selection and reservation.
// Clear flat test surfaces isolate scheduling. World/worker suites verify the
// corresponding real landings; no test below measures a display's frame rate.
function rig(){
  const rail=Driver.create({},Fleet),rides=Ride.create(rail);
  let clock=0;
  const c=Control.create({rail,trainRide:rides},{
    time:()=>clock,ground:(x,z,y)=>y-.34,clear:()=>true,cameraClear:()=>1,placePlayer:()=>true
  });
  function post(dt,player=null,flags=0){
    rail.dispatch(dt,flags,player);clock+=dt;c.update(Math.min(dt,.1),flags);
  }
  function pass(t,flags=0){
    while(t>1e-7){const dt=Math.min(t,5);post(dt,null,flags);t-=dt;}
  }
  function setDue(i,s,due){
    let first=rail.arrival(i,s.id);
    for(let n=0;first===0&&n<40;n++){post(.1);first=rail.arrival(i,s.id);}
    const h=SCHEDULES[i].headway;
    pass(wrap(first-due,h));
    assert.ok(Math.abs(rail.arrival(i,s.id)-due)<1e-6,"initial phase was not reproduced");
  }
  return {c,rail,post,pass,setDue};
}
function anchor(i,s,u=5.75){
  const side=Math.abs(u)>20?2.16:2.25,d=SCHEDULES[i].direction;
  return {x:s.x+d*(u*s.dx+side*s.dz),y:s.y,z:s.z+d*(u*s.dz-side*s.dx),yaw:0,pitch:0};
}
function wait(r,i,p,steps){
  let elapsed=0,n=0;
  while(!r.c.nearby(p)&&elapsed<8-1e-7){
    const dt=Math.min(8-elapsed,steps[n++%steps.length]);
    r.post(dt,p);elapsed+=dt;
  }
  return r.c.nearby(p)?.id==="metro-"+i?round(elapsed):Infinity;
}
function phases(h){return [.005,.2,1,2,3,4,5,5.35,h-(BOARD_END-DOOR)-.01];}
function separation(rail,index){
  const {line,direction,size}=SCHEDULES[index];
  const cars=Array.from({length:size},(_,i)=>rail.pose(index,i));
  const gaps=cars.map((v,i)=>wrap((cars[(i+1)%size].meters-v.meters)*direction,line.length));
  assert.ok(Math.abs(gaps.reduce((a,b)=>a+b,0)-line.length)<.001,"stream changed order");
  return Math.min(...gaps);
}

test("delayed posts never skip the first available boarding window, including an exact opening edge",t=>{
  let total=0,failed=0;
  for(const step of [.8,1.8,2,2.6,3,3.5,4,4.1,5,6,7,7.9,8]){
    let misses=0,worst=0;
    for(const [i,schedule] of SCHEDULES.entries()){
      const s=schedule.legs[0].station;
      for(const due of phases(schedule.headway)){
        const r=rig();r.setDue(i,s,due);
        const elapsed=wait(r,i,anchor(i,s),[step]);
        if(elapsed>8)misses++;else worst=Math.max(worst,elapsed);
        total++;
      }
    }
    failed+=misses;
    t.diagnostic(JSON.stringify({step,misses,observations:36,worstWhenBoardable:worst}));
  }
  assert.equal(total,468);
  assert.equal(failed,0);
});

test("jittery active seconds at all 34 direction stops count actual boardable prompts, not estimated ETAs",t=>{
  let n=0,worst=0;
  const waits=[];
  for(const [i,schedule] of SCHEDULES.entries())for(const {station:s} of schedule.legs){
    for(const due of phases(schedule.headway))for(const steps of [[.016,.05,.22,.25,.31,.09],[.1,1.8,.9,.2,.16]]){
      const r=rig();r.setDue(i,s,due);
      const elapsed=wait(r,i,anchor(i,s),steps);
      assert.ok(elapsed<=8,i+" "+s.id+" due "+due);
      waits.push(elapsed);worst=Math.max(worst,elapsed);n++;
    }
  }
  assert.equal(n,612);
  waits.sort((a,b)=>a-b);
  t.diagnostic(JSON.stringify({samples:n,p95:waits[Math.ceil(waits.length*.95)-1],worst}));
});

test("recovery frame exposes the same live doors on every side and berth, without reserving a train indefinitely",t=>{
  let entries=0,shortest=Infinity,lateFrames=0;
  for(const [i,schedule] of SCHEDULES.entries())for(const {station:s} of schedule.legs){
    for(const door of doors){
      const r=rig(),p=anchor(i,s,door);
      r.setDue(i,s,1);
      // No callback for these eight seconds. We can promise the restored
      // frame is actionable, not that a frozen tab displayed anything sooner.
      r.post(8,p);
      assert.equal(r.c.nearby(p)?.id,"metro-"+i);
      assert.equal(r.rail.arrival(i,s.id),0);
      shortest=Math.min(shortest,separation(r.rail,i));
      assert.ok(r.c.board("metro-"+i,p));
      const v=r.c.current();
      assert.equal(v.stationId,s.id);assert.equal(v.doors,true);
      assert.equal(v.kind,Math.abs(door)>20?"train":"train-ride");
      entries++;
    }
    const r=rig(),p=anchor(i,s);
    r.setDue(i,s,1);r.post(12,p);
    const first=r.c.nearby(p);assert.equal(first?.id,"metro-"+i);
    const held=Array.from({length:schedule.size},(_,j)=>r.rail.pose(i,j)).find(v=>v.station===s.id);
    assert.ok(held&&held.open===1);
    r.post(5,p);
    assert.notEqual(r.rail.pose(i,Number(held.unit.split("-").at(-1))).station,s.id);
    shortest=Math.min(shortest,separation(r.rail,i));lateFrames++;
  }
  assert.equal(entries,272);assert.equal(lateFrames,34);
  assert.ok(shortest>105&&MIN_GAP===8);
  t.diagnostic(JSON.stringify({entries,lateFrames,shortestCentreGapM:round(shortest)}));
});

test("a trainee's long stop followed by release cannot leave an empty loop or make the following fleet overlap",t=>{
  let cases=0,worst=0,raw=0,shortest=Infinity;
  for(const [i,schedule] of SCHEDULES.entries()){
    const {station,next}=schedule.legs[0],crew=anchor(i,station,26.25),p=anchor(i,next);
    for(const standstill of [15,80,420]){
      let local=0,slowest=0;
      for(const lead of [1,2,4,7,8,11,15,20,27,34]){
        const r=rig();assert.ok(wait(r,i,crew,[.1])<=8);
        assert.ok(r.c.board("metro-"+i,crew));
        r.pass(Math.max(0,r.c.current().pose.untilNext-lead));
        r.pass(standstill,32);
        assert.equal(r.c.current().speed,0);
        shortest=Math.min(shortest,separation(r.rail,i));
        r.c.reset(); // release an abandoned training lease, no moveAll / F
        const eta=r.rail.arrival(i,next.id);
        local=Math.max(local,eta);
        const waited=wait(r,i,p,[.2]);
        assert.ok(waited<=8,i+" "+next.id+" "+standstill+"s/"+lead+"s");
        slowest=Math.max(slowest,waited);
        shortest=Math.min(shortest,separation(r.rail,i));cases++;
      }
      worst=Math.max(worst,slowest);raw=Math.max(raw,local);
      t.diagnostic(JSON.stringify({i,standstill,uncorrectedPhase:round(local),worstPrompt:slowest}));
    }
  }
  assert.equal(cases,120);assert.ok(raw>30&&shortest>105);
  t.diagnostic(JSON.stringify({cases,maxPhase:round(raw),worst,shortestCentreGapM:round(shortest)}));
});

test("explicit pause, invalid dt and extreme wall-time cannot create hidden catch-up or an unbounded substep loop",()=>{
  const f=Fleet.frameClock;
  for(const dt of [0,NaN,Infinity,-Infinity,undefined,null,"0.01",-1]){
    assert.deepEqual(f(dt,8),{physics:0,seconds:0});
  }
  for(const bad of [0,NaN,Infinity,-Infinity,null,"8",-1]){
    assert.deepEqual(f(.05,bad),{physics:.05,seconds:0});
  }
  assert.deepEqual(f(.7),{physics:.1,seconds:.1});
  assert.deepEqual(f(.05,2.1),{physics:.05,seconds:2.1});
  assert.deepEqual(f(.05,Number.MAX_VALUE),{physics:.05,seconds:30});
  const r=rig(),s=SCHEDULES[0].legs[0].station,p=anchor(0,s);
  r.setDue(0,s,1);
  const before=r.rail.pose(0,0);
  for(const dt of [0,NaN,Infinity,-Infinity,undefined,null,-.05])r.rail.dispatch(dt,0,p);
  assert.deepEqual(r.rail.pose(0,0),before);
  r.rail.dispatch(Number.MAX_VALUE,0,p);
  assert.equal(r.c.nearby(p)?.id,"metro-0");
});

test("a hitch starting with visible doors preserves the next service, not the already visible train",t=>{
  let hits=0,shortest=Infinity;
  for(const [i,schedule] of SCHEDULES.entries()){
    const s=schedule.legs[0].station;
    for(const delay of [8,9,10,12,15,20,30])for(const open of [.01,.2,.5,1,1.75,2,2.65,2.9,3.09]){
      const r=rig(),p=anchor(i,s);
      r.setDue(i,s,1);r.pass(1+open);
      assert.equal(r.c.nearby(p)?.id,"metro-"+i);
      const before=Array.from({length:schedule.size},(_,j)=>r.rail.pose(i,j)).find(v=>v.station===s.id);
      r.post(delay,p);
      assert.equal(r.c.nearby(p)?.id,"metro-"+i);
      assert.notEqual(r.rail.pose(i,Number(before.unit.split("-").at(-1))).station,s.id);
      shortest=Math.min(shortest,separation(r.rail,i));hits++;
    }
  }
  assert.equal(hits,252);assert.ok(shortest>105);
  t.diagnostic(JSON.stringify({nextService:hits,shortestCentreGapM:round(shortest)}));
});
