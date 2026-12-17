"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),R=require("../js/city-shuttle-river-duty"),A=require("../js/city-shuttle-actors"),
  S=require("../js/city-shuttle-streets"),V=require("../js/city-shuttle-street-visits"),Life=require("../js/city-shuttle-life"),
  {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder("metro");
S.author(b);
const old=b.finish(),bayBuilder=new G.Builder(R.PREFIX);
R.author(bayBuilder);
const added=bayBuilder.finish().packed,packed=new Float32Array(old.packed.length+added.length);
packed.set(old.packed);packed.set(added,old.packed.length);
const e=loadPhysics({packed}),streetOld=V.riverVisits(S.RIVER_COVES),
  windowSites=R.anchors().filter(a=>a.id.startsWith("river-window-")),
  cover=(x,y,z)=>e.static_camera_distance(x,y,z,x,y+24,z)<.985,
  bend=(y)=>Math.atan2(Math.sin(y),Math.cos(y));
const floor=(x,z)=>e.floor_height(x,z,1.25,2);
const room=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
const roles=new Life.World({streetShift:true}).people.filter(p=>/^oldtown-river-(shops|east)-\d+$/.test(p.id));
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const pose=p=>({x:p[0],y:p[1],z:p[2],yaw:Math.PI});
function fakeMember(a,id,who=1.77){
  return {id,path:{id:a.gate.route},pose:pose(a.gate.pose),yaw:Math.PI,mode:"walk",
    speed:1.23,profile:{height:who},travel:0,distance:0};
}
test("two extra errands reuse the same six-cove capacity, original cabinet instances and dry opening policy",()=>{
  const original=streetOld.sites.concat(R.anchors().filter(a=>a.id.startsWith("river-duty-")));
  const fresh=original.concat(windowSites);
  const groups=a=>[...new V.ActivityAnchors(a).index.groups].map(([id,g])=>[id,g.capacity]).sort();
  assert.deepEqual(groups(original),groups(fresh));
  assert.deepEqual(R.WINDOWS.map(t=>t.facilityId),windowSites.map(a=>a.facilityId));
  const unchanged=new G.Builder(R.PREFIX);R.author(unchanged);
  assert.equal(unchanged.objects.length,130);
  assert.equal(unchanged.sites.length,2);
  assert.ok(unchanged.objects.every(o=>!o.id.includes("river-window-")));
  for(const [i,a] of windowSites.entries()){
    const t=R.WINDOWS[i],lot=old.objects.find(o=>o.id===a.facilityId);
    assert.ok(lot);
    assert.equal(lot.values[0],t.x);
    assert.ok(Math.abs(lot.values[2]-t.z)<1e-7);
    const v=streetOld.sites.find(s=>s.id===a.group);
    assert.ok(v);
    const game=new V.ActivityAnchors(fresh),one=fakeMember(v,"original-window"),two=fakeMember(a,"alternate-window");
    assert.equal(game.begin(one,{minute:780,enabled:true})?.anchor.id,v.id);
    assert.equal(game.begin(two,{minute:780,enabled:true}),null);
    game.drop(one,one.activityTrip);
    assert.equal(game.begin(two,{minute:780,enabled:true})?.anchor.id,a.id);
    game.drop(two,two.activityTrip);
    assert.equal(game.begin(two,{minute:780,enabled:false,riverRain:true,heavyRain:true,covered:cover}),null);
    assert.ok(a.slots.every(s=>s.covered===false&&!cover(s.pose[0],s.pose[1]+1.53,s.pose[2])));
  }
  assert.equal(roles.length,67);
});
test("all original walkers point at their correct old cabinet strip with rendered hands, without floating shoes",t=>{
  let checked=0,walk=0,maxReach=0,routes=0;
  for(const [i,a] of windowSites.entries()){
    const t=R.WINDOWS[i];
    const occupant=roles.filter(p=>p.path.id===a.gate.route);
    for(const p of occupant){
      const slot=a.slots.find(s=>s.accepts(p)),s=p.profile.height/1.77;
      assert.ok(slot);
      const f=floor(slot.pose[0],slot.pose[2]);assert.ok(Math.abs(f-slot.pose[1])<.031);
      assert.ok([[.63,.41],[1.04,.41],[1.54,.24]].every(([h,r])=>room(slot.pose[0],f+h*s,slot.pose[2],r*s)));
      const tier=R.rackForHeight(p.profile.height),shelf=old.objects.find(o=>o.id===t.facilityId+"-rack-"+tier);
      assert.ok(shelf);
      const [cx,cy,cz,hx,hy,hz]=shelf.values;
      const timer=i===0?2.84:3.30,trip={anchor:a,phase:"dwell",slot,seconds:timer};
      const stand=pose(slot.pose),actor=new G.Builder("old-window");
      assert.ok(R.decorate(trip,stand,p.profile));
      actor.skinPoses=[];actor.skinEye=[stand.x,stand.y+1.65,stand.z+3];
      A.drawPerson(actor,p.id,stand,{...p.profile,headModel:undefined,headStyle:undefined},slot.mode,timer,0,5,0);
      const r=actor.skinPoses[0];assert.ok(r?.grounded);
      const joint=n=>r.joints.slice(n*3,n*3+3),hand=joint(11),tip=joint(12),shoulder=joint(9);
      assert.ok(Math.abs(tip[0]-cx)<hx&&Math.abs(tip[1]-cy)<hy+.075&&tip[2]>cz+hz+.013&&tip[2]<cz+hz+.171,JSON.stringify({tip,hand,id:p.id,shelf:shelf.values.slice(0,6)}));
      const reach=Math.hypot(...hand.map((v,i)=>v-shoulder[i]))/s;
      assert.ok(reach<.815,JSON.stringify({id:p.id,reach,hand,shoulder}));maxReach=Math.max(maxReach,reach);
      for(const piece of actor.objects.filter(o=>/sole--?1$/.test(o.id))){
        const [x,y,z,w,h]=piece.values;assert.ok(Math.abs(y-h-floor(x,z))<.02);
      }
      checked++;
    }
    for(const slot of a.slots)for(const side of [-1,1]){
      const entry=[a.gate.pose[0]+side*.39,R.Y,a.gate.pose[2]],
        route=[...slot.inbound,slot.pose,...slot.outbound,entry];routes++;
      assert.equal(e.reset_player(...entry,Math.PI,0),1);
      const at=()=>Array.from(new Float32Array(e.memory.buffer,e.state_ptr(),8));
      for(const end of route){
        let done=false;
        for(let i=0;i<6500;i++){
          const p=at(),d=gap(p,end);if(d<.057){done=true;break;}
          const dt=.012,yaw=Math.atan2(end[0]-p[0],p[2]-end[2]);
          e.player_tick(dt,1,bend(yaw-p[3])/(1.7*dt),0);const a=at();walk+=gap(a,p);
          assert.ok(Math.abs(a[1]-p[1])<.065);
        }
        assert.ok(done,JSON.stringify({entry,end,at:at()}));
      }
    }
  }
  assert.equal(checked,67);
  t.diagnostic(JSON.stringify({checked,walk,routes,maxReach}));
});
test("hail or heavy rain releases either exposed window with no replay; hand phases stay distinct",()=>{
  for(const [n,site] of windowSites.entries()){
    const src=R.WINDOWS[n],game=new V.ActivityAnchors(R.anchors()),m=fakeMember(site,site.id,1.77),dt=.06;
    const context={minute:790,enabled:true,interrupt:false,heavyRain:false,riverRain:false,covered:cover,
      placement:(_p,pose)=>({...pose,y:floor(pose.x,pose.z)}),
      free:(_p,pose)=>room(pose.x,pose.y+.63,pose.z,.39)&&room(pose.x,pose.y+1.04,pose.z,.39),
      occupy:(m,pose)=>{m.pose=pose;}};
    let stood=false,distance=0;
    for(let i=0;i<1500;i++){
      const old=m.pose;game.step(m,dt,context);
      distance+=Math.hypot(old.x-m.pose.x,old.z-m.pose.z);
      if(game.match(m)){stood=true;break;}
    }
    assert.ok(stood&&distance>8);
    const q=m.activityTrip,hands=[];
    for(const seconds of [.6,2.84,3.3,6.07,7.6]){
      const actor={...m.pose,yaw:Math.PI};
      R.decorate({...q,seconds},actor,m.profile);hands.push(actor.handTargets);
    }
    if(src.kind==="order")assert.ok(Math.abs(hands[1][1][2]-hands[3][1][2])<.006);
    else assert.ok(hands[2][1][1]>hands[4][1][1]+.30);
    context.enabled=false;context.interrupt=true;context.heavyRain=n===0;context.riverRain=n===0;
    game.step(m,dt,context);assert.equal(m.activityTrip.phase,"return");assert.equal(game.match(m),null);
    for(let i=0;i<1500&&m.activityTrip;i++)game.step(m,dt,context);
    assert.equal(m.activityTrip,null);assert.equal(game.reserved.size,0);
    assert.equal(m.pose.x,site.gate.pose[0]);assert.equal(m.pose.z,site.gate.pose[2]);
    assert.equal(m.distance,0);
  }
});

test("original river shoppers actually visit the west cabinet in daylight and the east return window after closing; rain admits neither",t=>{
  const report={};
  for(const climate of ["day","rain","closing"]){
    const w=new Life.World({streetShift:true}),seen=new Map(),closed=[];
    const host=w.riverStaff;
    w.people=w.people.filter(p=>roles.some(q=>p.id===q.id)||host.includes(p));
    w.vehicles=[];w.routes=[];w.dailyStaff=[];w.marketVendors=[];
    const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:room,roofed:cover};
    for(let i=0;i<=1260;i++){
      const time=i/10,minute=climate==="closing"&&time>=70?1390:750;
      w.update(time,hooks,null,{clock:{minutes:minute},weather:{rain:climate==="rain"?.82:0}});
      for(const p of w.people){
        const a=p.activityTrip,b=seen.get(p.id);
        if(a?.anchor.id.startsWith("river-window-")){
          assert.ok(roles.some(v=>v.id===p.id)&&!p.eventOwned);
          const found=b||{actor:p.id,from:time,site:a.anchor.id,phase:[],held:0,entry:[...a.entry],route:p.distance,walk:p.travel,last:p.pose};
          assert.ok(Math.hypot(p.pose.x-found.last.x,p.pose.z-found.last.z)<.17);
          found.last=p.pose;
          if(found.phase.at(-1)!==a.phase)found.phase.push(a.phase);
          if(a.phase==="dwell")found.held++;
          seen.set(p.id,found);
        }else if(b){
          assert.equal(b.route,p.distance);
          assert.ok(Math.hypot(b.entry[0]-p.pose.x,b.entry[2]-p.pose.z)<.012);
          assert.deepEqual(b.phase,["approach","dwell","return"]);
          assert.ok(p.travel-b.walk>14);
          assert.ok(b.held>=80);
          closed.push({actor:b.actor,site:b.site,from:b.from,held:b.held/10,travel:+(p.travel-b.walk).toFixed(3)});
          seen.delete(p.id);
        }
      }
    }
    if(climate==="rain")assert.equal(closed.length+seen.size,0);
    if(climate==="day")assert.ok(closed.filter(p=>p.site==="river-window-bun-order").length>=2);
    if(climate==="closing")assert.ok(closed.some(p=>p.site==="river-window-cup-return"&&p.from>=70));
    report[climate]=closed;
  }
  t.diagnostic(JSON.stringify(report));
});

test("both rendered hands and forearms stay outside the real rack envelope through the whole gesture",t=>{
  const {envelope}=require("../scripts/city-shuttle-clearance.cjs");
  let iterations=0,minBone=Infinity,minMesh=Infinity;
  for(const [i,a] of windowSites.entries()){
    const q=R.WINDOWS[i],front=old.objects.find(o=>o.id===q.facilityId+"-rack-1").values[2]+.032;
    for(const p of roles.filter(p=>p.path.id===a.gate.route)){
      const slot=a.slots.find(k=>k.accepts(p));
      for(let j=0;j<=24;j++){
        const seconds=slot.seconds*j/24,at=pose(slot.pose),actor=new G.Builder("at-window");
        R.decorate({anchor:a,slot,phase:"dwell",seconds},at,p.profile);
        actor.skinPoses=[];actor.skinEye=[at.x,at.y+1.6,at.z+4];
        A.drawPerson(actor,p.id,at,{...p.profile,headStyle:undefined,headModel:undefined},slot.mode,seconds,0,5,0);
        const rendered=actor.skinPoses[0];
        assert.ok(rendered?.grounded);
        const joint=n=>rendered.joints.slice(n*3,n*3+3);
        for(const k of [7,8,11,12]){
          const z=joint(k)[2]-front;
          assert.ok(z>.017,JSON.stringify({id:p.id,role:q.kind,seconds,k,z}));
          minBone=Math.min(minBone,z);
        }
        for(const hand of actor.objects.filter(o=>/(?:hand|thumb|forearm)--?1$/.test(o.id))){
          const z=envelope(hand.values)[1]-front;
          assert.ok(z>.017,JSON.stringify({id:p.id,role:q.kind,seconds,part:hand.id,z}));
          minMesh=Math.min(minMesh,z);
        }
        iterations++;
      }
    }
  }
  assert.equal(iterations,1675);
  t.diagnostic(JSON.stringify({iterations,minBone,minMesh}));
});

test("sharing an aisle does not make a finished coffee shift restart for a self-service return",()=>{
  const w=new Life.World({streetShift:true}),registrations=w.activityAnchors;
  const coffee=registrations.index.anchors.get("river-cove-coffee"),returning=registrations.index.anchors.get("river-window-cup-return");
  const host=w.riverStaff.find(p=>p.activityAnchor===coffee.id);
  // This native fixture contains the full original streets, not Canton
  // Square's remote plaza geometry or its actors.
  w.people=w.riverStaff.slice();w.dailyStaff=[];
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:room};
  const tick=minute=>w.update(0,hooks,null,{clock:{minutes:minute}});
  assert.equal(coffee.retainHost,undefined);
  assert.equal(returning.retainHost,false);
  const actual=fakeMember(coffee,"still-serving"),selfService=fakeMember(returning,"self-service-return");
  tick(750);assert.equal(host.hidden,false);
  tick(1390);assert.equal(host.hidden,true);
  assert.equal(registrations.begin(selfService,{minute:1390,enabled:true})?.anchor,returning);
  assert.equal(registrations.begin(actual,{minute:750,enabled:true}),null);
  for(const phase of ["approach","dwell","return"]){
    selfService.activityTrip.phase=phase;
    tick(1390);assert.equal(host.hidden,true,"no host is called to a self-service cabinet");
  }
  registrations.drop(selfService,selfService.activityTrip);

  assert.equal(registrations.begin(actual,{minute:750,enabled:true})?.anchor,coffee);
  for(const phase of ["approach","dwell","return"]){
    actual.activityTrip.phase=phase;
    tick(1390);assert.equal(host.hidden,false,"the original customer can finish being served");
  }
  assert.equal(registrations.begin(selfService,{minute:1390,enabled:true}),null);
  registrations.sweep(w.people);
  assert.equal(actual.activityTrip,null);
  tick(1390);assert.equal(host.hidden,true);
});
