const assert=require("node:assert/strict"),test=require("node:test");
const {upload}=require('../scripts/city-shuttle-audit-physics.cjs');
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const Scene=require("../js/city-shuttle-scene"),Life=require("../js/city-shuttle-life");
const F=require("../js/city-shuttle-fabric");
const {ActivityAnchors,ActivitySample}=require("../js/city-shuttle-street-visits");
const area=[1467,-862,1497,-817],layer=[.12,.62],halo=[1440,-889,1530,-787];
const times=[["rush-am",460],["noon",720],["rush-pm",1040]],results=[];
const root=path.resolve(__dirname,"..");
const wasm=fs.readFileSync(path.join(root,fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1]));
let pack;
function scene(){
  return pack??=Scene.build({render:true});
}
function contained(q,b){
  return q.x>=b[0]&&q.x<=b[2]&&q.z>=b[1]&&q.z<=b[3];
}
function relevant(p,bounds){
  if(!p.path)return contained(p.pose,bounds);
  return p.path.points.some((v,i,a)=>i>0&&Math.min(v[0],a[i-1][0])<=bounds[2]&&Math.max(v[0],a[i-1][0])>=bounds[0]&&
    Math.min(v[2],a[i-1][2])<=bounds[3]&&Math.max(v[2],a[i-1][2])>=bounds[1]);
}
function sha(){
  const data=scene().packed;
  return crypto.createHash("sha256").update(Buffer.from(data.buffer,data.byteOffset,data.byteLength)).digest("hex");
}
async function native(){
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm);
  upload(e,scene());
  return {
    ground:(x,z,above)=>e.floor_height(x,z,above,2),
    clear:(x,y,z,r)=>e.is_space_clear(x,y,z,r)===1
  };
}
function checkPhysical(h,p,record,others){
  const {x,y,z}=p.pose,scale=p.profile.height/1.77,floor=h.ground(x,z,y+.056);
  if(!Number.isFinite(floor)||Math.abs(floor-y)>.065)return false;
  const seated=["sit","sit-phone","eat"].includes(record.slot.mode);
  const probes=seated?[[1.17,.18],[1.40,.19]]:[[.38,.17],[.76,.23],[1.18,.23],[1.52,.21]];
  if(!probes.every(a=>h.clear(x,y+a[0]*scale,z,a[1]*scale)))return false;
  if(seated){
    // Chair contact is required, not misclassified as lower-body clipping.
    // A ray through the middle of a slatted bench may fall in a drainage
    // gap. Probe the actual seated footprint on either side of the centre.
    const support=[-.15,-.10,0,.10,.15].filter(dx=>{
      const seat=h.ground(x+dx,z,y+.65);
      return seat-y>=.38&&seat-y<=.59;
    });
    if(support.length<3)return false;
  }
  return !others.some(q=>q!==p&&Math.abs(y-q.pose.y)<.62&&
    Math.hypot(x-q.pose.x,z-q.pose.z)<(.40*(p.profile.height+q.profile.height)/1.77+.06));
}
function rounded(v){
  if(typeof v==="number")return +v.toFixed(4);
  if(Array.isArray(v))return v.map(rounded);
  if(v&&typeof v==="object")return Object.fromEntries(Object.entries(v).map(([k,w])=>[k,rounded(w)]));
  return v;
}
test("the tea yard, Tangxi desks, well, herb, oil and tile stalls and dock benches bind unique roles to real facilities",()=>{
  const s=scene(),facilities=new Set(s.sites.flatMap(x=>x.streetObjects||[]).map(x=>x.id));
  const collection=new ActivityAnchors(F.ACTIVITY_ANCHORS);
  assert.equal(collection.index.anchors.size,21);
  assert.equal([...collection.index.anchors.keys()].filter(id=>id.startsWith("dock-yard-")).length,3);
  assert.equal(collection.index.fixed.size,4);
  assert.equal(collection.index.groups.get("dock-yard-gate").capacity,1);
  assert.equal(collection.index.gateByRoute.get("dock-village-perimeter-0").length,2);
  for(const a of F.ACTIVITY_ANCHORS){
    if(a.counter){
      const desk=s.objects.find(o=>o.id===a.facilityId);
      assert.ok(desk?.values[17]&&desk.owner===(a.herbJob||a.oilJob||a.tileJob||a.wellJob?"metro/shijing-wai":a.dockJob?"metro/dock-village":"metro/tangxi"));
    }else assert.ok(facilities.has(a.facilityId));
    assert.equal(a.capacity,a.slots.length);
  }
  const duplicate=[F.ACTIVITY_ANCHORS[0],F.ACTIVITY_ANCHORS[0]];
  assert.throws(()=>new ActivityAnchors(duplicate),/Invalid activity anchor/);
});
test("Tangxi cross-street walkers use all three recessed desks and return to their route",t=>
  visitCounters(t,"tangxi",["radio","tea","parcels"],[2,5,7],[-858,1.78,2296],450,720));
test("dock workers leave the cross street, work the real controls and walk back",t=>
  visitCounters(t,"dock-village",["reel","rim","lamp"],[1,2,5],[1591.5,1.78,-773.8],638,900));
test("Shijing neighbours peel, turn the rind and take tea before returning to the three cross streets",t=>
  visitCounters(t,"shijing-wai-herbs",["orange","rind","tea"],[1,2,4],[449,1.78,1533],715,1020));
test("the three sesame workers use the sieve, press and bottle then return to the cross streets",t=>
  visitCounters(t,"shijing-wai-mill",["sieve","press","bottle"],[1,4,5],[444,1.78,1740],490,720));
test("tile makers roll clay, glaze and tap a roof tile then walk back to the same street",t=>
  visitCounters(t,"shijing-wai-tiles",["form","glaze","chime"],[4,5,6],[444,1.78,2028],665,968));
test("well workers splice cord, seat a hoop and draw a pail before resuming their cross streets",t=>
  visitCounters(t,"shijing-wai-well",["cord","hoop","windlass"],[1,5,6],[456,1.78,1348],665,810));
async function visitCounters(t,district,desks,streets,eye,close,end){
  const h=await native(),world=new Life.World({streetShift:true}),a=world.activityAnchors;
  // Include the side-alley residents who share each entrance. The market
  // street keeps its original shoppers and has no competing reservations.
  const sites=desks.map(name=>a.index.anchors.get(district+"-"+name));
  assert.deepEqual(sites.map(s=>s.gate.route),streets.map(n=>district+"-cross-street-"+n));
  const bounds=sites.map(({gate:{pose:[x,,z]}})=>[x-14,z-16,x+14,z+16]);
  world.people=world.people.filter(p=>bounds.some(box=>relevant(p,box)));
  world.preparePeople(h);
  const visits=new Map(),finished=new Set();
  for(let i=1;i<=end;i++){
    world.time=i/10;
    world.walk(.1,h,eye,null,{rain:0},{minutes:i<close?720:1380});
    for(const p of world.people){
      const trip=p.activityTrip,prior=visits.get(p.id);
      if(!prior&&!sites.includes(trip?.anchor))continue;
      if(prior?.returned){
        if(Math.abs(p.distance-prior.distance)>.3)finished.add(prior.site.id);
        continue;
      }
      const v=prior||{site:trip.anchor,entry:trip.entry,distance:p.distance,last:trip.entry,phases:[]};
      visits.set(p.id,v);
      const {x,y,z}=p.pose,phase=trip?.phase||"resumed";
      assert.ok(Math.hypot(x-v.last[0],z-v.last[2])<.144,p.id+" jumped");
      assert.equal(p.path.id,v.site.gate.route);
      assert.equal(p.distance,v.distance);
      assert.ok(Math.abs(h.ground(x,z,y+.1)-y)<.065&&h.clear(x,y+1.1,z,.32),p.id);
      if(phase!==v.phases.at(-1))v.phases.push(phase);
      v.last=[x,y,z];
      if(phase==="dwell"){
        const record=a.match(p);
        assert.equal(record?.anchor,v.site);
        assert.ok(checkPhysical(h,p,record,world.people));
        v.dwell=(v.dwell||0)+.1;
        // Inspect a real working stroke, including the matching sound.
        const check=v.site.wellJob||v.site.tileJob?checkYard:v.site.oilJob?checkOil:v.site.herbJob?checkHerb:v.site.dockJob?checkBench:null;
        const stroke={form:.88,glaze:1.68,chime:.78,cord:1.16,hoop:1.59,windlass:1.47}[v.site.tileJob||v.site.wellJob]??1.5;
        if(check&&trip.seconds>=stroke&&!v.grip){
          assert.ok(!p.profile.child&&!p.profile.wardrobeGear?.carry);
          v.grip=check(world,h,p,trip);
        }
      }else if(!trip){
        assert.deepEqual(v.phases,["approach","dwell","return","resumed"]);
        assert.ok(Math.abs(v.dwell-v.site.slots[0].seconds)<.11);
        if(v.site.dockJob||v.site.herbJob||v.site.oilJob||v.site.tileJob||v.site.wellJob)assert.ok(v.grip);
        assert.ok(Math.hypot(x-v.entry[0],z-v.entry[2])<.035);
        assert.ok(!a.reserved.has(v.site.slots[0].id));
        v.returned=true;
      }
    }
  }
  assert.deepEqual(finished,new Set(sites.map(s=>s.id)));
  t.diagnostic(JSON.stringify([...visits].map(([id,v])=>[id,v.site.id,rounded(v.dwell)])));
}
function checkYard(world,h,visitor,{anchor,slot}){
  const [x,y,z]=slot.pose,eye=[x-2.45,y+1.7,z,slot.yaw,0];
  let actor;
  const frame=world.frame(eye,h.ground,1.7,true,null,{clock:{minutes:720}},(id,pose)=>{
    if(id===visitor.id)actor=pose;
  });
  const key="living/"+anchor.id+"/",job=anchor.tileJob||anchor.wellJob;
  // The supporting hand can rest on the permanent pail or fixed rail.
  // The hand swinging the mallet or turning the crank follows a moving prop.
  const grip={
    form:["grip-1","grip--1"],glaze:["blank-edge-1","blank-edge--1"],chime:["bell-edge-1","handle"],
    cord:["knot-0","knot-1"],hoop:["-hoop-1","shaft"],windlass:["-grip","handle"]
  }[job];
  const fixture=part=>scene().objects.find(o=>o.id===anchor.facilityId+part).values;
  const moving=part=>frame.objects.find(o=>o.id===key+part).values;
  // Invert pitch and yaw. Both wrists must be inside the held geometry.
  const sin=Math.sin(actor.yaw),cos=Math.cos(actor.yaw);
  for(const [i,part] of grip.entries()){
    const v=part.startsWith("-")?fixture(part):moving(part);
    const [a,b,c]=actor.handTargets[i],dx=actor.x+a*cos+c*sin-v[0],dy=actor.y+b-v[1],dz=actor.z-a*sin+c*cos-v[2];
    const u=dx*Math.cos(v[6])-dz*Math.sin(v[6]),t=dx*Math.sin(v[6])+dz*Math.cos(v[6]);
    const h=dy*Math.cos(v[24])+t*Math.sin(v[24]),w=t*Math.cos(v[24])-dy*Math.sin(v[24]);
    assert.ok(Math.abs(h)<=v[4]&&Math.abs(u)<=v[3]&&Math.abs(w)<=v[5],part);
    if(v[16]===2)assert.ok(Math.hypot(u/v[3],w/v[5])<=1,part);
    if(v[16]===1)assert.ok(Math.hypot(u/v[3],h/v[4],w/v[5])<=1,part);
  }
  if(job==="hoop"){
    const band=fixture("-hoop-1"),hit=moving("mallet");
    assert.ok(Math.hypot(hit[0]-band[0],hit[2]-band[2])<band[3]);
    assert.ok(Math.abs(hit[1]-hit[4]-band[1]-band[4])<.001);
  }else if(job==="windlass"){
    const line=moving("line"),pail=moving("pail"),water=fixture("-water"),drum=fixture("-drum");
    assert.ok(pail[1]-pail[4]>water[1]+water[4]);
    assert.ok(Math.abs(line[1]+line[4]-drum[1])<.001&&Math.abs(line[2]-drum[2]-drum[3])<.001);
    for(const side of [-1,1]){
      const bail=moving("bail-"+side);
      assert.ok(Math.abs(line[1]-line[4]-bail[1]-Math.abs(bail[4]*Math.cos(bail[24])))<.001);
    }
  }
  assert.ok(frame.events.some(e=>e.id===anchor.id&&e.phase==="shop-chat"&&e.speaker===visitor.id&&e.label));
  const noise={form:"trail-stamp",glaze:"apiary-pour",chime:"neon-cup",cord:"paper-rustle",hoop:"trail-stamp",windlass:"apiary-crank"}[job];
  assert.ok(frame.audio.some(s=>s.id===anchor.id+"-"+visitor.id&&s.kind===noise),job);
  assert.ok(frame.packed.every(Number.isFinite)&&frame.packed.length/Scene.STRIDE<24000);
  return true;
}
function checkOil(world,h,visitor,{anchor,slot}){
  const [x,y,z]=slot.pose,eye=[x-2.45,y+1.7,z,slot.yaw,0];
  let wrists;
  const frame=world.frame(eye,h.ground,1.7,true,null,{clock:{minutes:720}},(id,pose)=>{
    if(id===visitor.id)wrists=pose.handTargets;
  });
  const prefix="living/"+anchor.id+"/",job=anchor.oilJob;
  for(const [i,end] of [-1,1].entries()){
    const tip=frame.objects.find(o=>o.id===prefix+(job==="press"?"grip-"+end:job==="sieve"?"rim":"flask")).values;
    const wrist=wrists[i],edge=job==="press"?0:tip[5]*end;
    assert.ok(Math.hypot(x+wrist[2]-tip[0],visitor.pose.y+wrist[1]-tip[1],z-wrist[0]-tip[2]+edge)<.015);
  }
  const noise={sieve:"feed-rattle",press:"apiary-crank",bottle:"apiary-pour"}[job];
  assert.ok(frame.events.some(e=>e.id===anchor.id&&e.speaker===visitor.id&&e.label));
  assert.ok(frame.audio.some(s=>s.id===anchor.id+"-"+visitor.id&&s.kind===noise));
  assert.ok(frame.packed.every(Number.isFinite)&&frame.packed.length/Scene.STRIDE<24000);
  return true;
}
function checkHerb(world,h,visitor,{anchor,slot}){
  const [x,y,z]=slot.pose,tea=anchor.herbJob==="tea",eye=[x-2.45,y+1.7,z,slot.yaw,0];
  let wrist;
  const frame=world.frame(eye,h.ground,1.7,true,null,{clock:{minutes:720}},(id,pose)=>{
    if(id===visitor.id)wrist=pose.handTargets?.[1];
  });
  const item=frame.objects.find(o=>o.id==="living/"+anchor.id+"/"+(tea?"cup":"peel")).values;
  assert.ok(Math.hypot(x+wrist[2]-item[0],visitor.pose.y+wrist[1]-item[1],z-wrist[0]-item[2]+item[5])<.015);
  assert.ok(frame.events.some(e=>e.id===anchor.id&&e.phase==="shop-chat"&&e.speaker===visitor.id&&e.label));
  assert.ok(frame.audio.some(s=>s.id===anchor.id+"-"+visitor.id&&s.kind===(tea?"neon-cup":"paper-rustle")));
  assert.ok(frame.packed.every(Number.isFinite)&&frame.packed.length/Scene.STRIDE<24000);
  return true;
}
function checkBench(world,h,visitor,{anchor,slot}){
  const [x,y,z]=slot.pose,sign=Math.sign(slot.yaw),lamp=anchor.dockJob==="lamp";
  const eye=[x-sign*2.45,y+1.7,z,slot.yaw,0];
  let wrist;
  const frame=world.frame(eye,h.ground,1.7,true,null,{clock:{minutes:720}},(id,pose)=>{
    if(id===visitor.id)wrist=pose.handTargets?.[1];
  });
  const key="living/"+anchor.id+"/";
  const control=frame.objects.find(o=>o.id===key+(lamp?"knob":"handle")).values;
  assert.ok(Math.hypot(x+sign*wrist[2]-control[0],visitor.pose.y+wrist[1]-control[1],
    z-sign*wrist[0]-control[2])<.05,"hand misses control at "+anchor.id);
  assert.ok(frame.events.some(e=>e.id===anchor.id&&e.phase==="dock-work"&&e.label));
  assert.ok(frame.audio.some(s=>s.id===anchor.id+"-"+visitor.id&&s.kind===(lamp?"trail-stamp":"machinery")));
  assert.ok(frame.packed.every(Number.isFinite)&&frame.packed.length/Scene.STRIDE<24000);
  return true;
}
test("sampling rejects duplicates, skipped time, unlinked labels and sub-three-second waits",()=>{
  const a=new ActivityAnchors(F.ACTIVITY_ANCHORS),[id,route]=a.index.fixed.entries().next().value;
  const [x,y,z]=route.slot.pose,audit=new ActivitySample(a,{bounds:area,layer,clear:()=>true});
  const p={id,mode:route.slot.mode,pose:{x,y,z},activityAnchor:route.anchor.id};
  const fake={...p,id:"fake-static-label"};
  const moving={...p,id:"different-real-resident",pose:{x,y,z}};
  const people=[p,fake,moving];
  audit.observe(people,0);
  for(let i=1;i<30;i++){
    audit.observe(people,i/10);audit.observe(people,i/10);
  }
  assert.equal(audit.report().purposefulSeconds,0);
  audit.observe(people,3);
  assert.equal(audit.report().purposefulSeconds,3);
  assert.ok(Math.abs(audit.report().personSeconds-9)<1e-7);
  audit.observe(people,4);
  assert.equal(audit.report().skippedSeconds,1);
  assert.equal(audit.report().purposefulSeconds,3);
  p.blocked=true;
  audit.observe(people,4.1);
  assert.equal(audit.report().purposefulSeconds,3);
  assert.throws(()=>audit.observe([p,p],4.2),/Duplicate/);
});
async function simulate(minute,full,disabled=false){
  const h=await native(),world=new Life.World({streetShift:true});
  const globalRoster=world.people.length;
  if(!full)world.people=world.people.filter(p=>relevant(p,halo));
  // Compare the original traffic and fixed staff in the same loaded scene
  // without offering any side trip; no scripted positions or clocks are used.
  if(disabled)world.activityAnchors.index.gateByRoute.clear();
  const live=world.people,held=world.activityAnchors.index.groups.get("dock-yard-gate"),routes=live.filter(p=>p.path?.id==="dock-village-perimeter-0");
  assert.equal(routes.length,56);
  const audit=new ActivitySample(world.activityAnchors,{bounds:area,layer,clear:(p,r,q)=>checkPhysical(h,p,r,q)});
  const visitors=new Map(),last=new Map(),samples=new Map(),gateCrossings=new Set();
  let globalSeconds=0,elapsed=0;
  const environment={clock:{minutes:minute,quiet:0}},observer=[1484.5,1.78,-843.32];
  for(let i=1;i<=1500;i++){
    const time=i/10;
    world.update(time,h,observer,environment);
    if(i>=40)audit.observe(live,time);
    if(i>40&&full)globalSeconds+=live.filter(p=>!p.hidden&&!p.eventOwned&&p.pose).length*.1;
    // There can be other markets across town. Every group still has
    // a hard capacity and every reserved slot must have its own holder.
    let occupied=0;
    for(const group of world.activityAnchors.index.groups.values()){
      assert.ok(group.holders.size<=group.capacity,"no shared throat congestion");
      occupied+=group.holders.size;
    }
    assert.ok(held.holders.size<=1);
    assert.equal(world.activityAnchors.reserved.size,occupied);
    for(const [slot,id] of world.activityAnchors.reserved){
      const trip=world.activityAnchors.active.get(id)?.activityTrip;
      assert.equal(trip?.slot.id,slot);
      assert.ok(world.activityAnchors.index.groups.get(trip.anchor.group).holders.has(id));
    }
    for(const p of routes){
      const old=last.get(p.id),trip=p.activityTrip;
      const position=[p.pose.x,p.pose.y,p.pose.z],next={position,trip,phase:trip?.phase,distance:p.distance,travel:p.travel};
      last.set(p.id,next);
      if(old&&!trip&&!old.trip&&p.pose.z<-833.44&&p.pose.z>-835&&
        (p.pose.x-1484.50)*(old.position[0]-1484.50)<=0)gateCrossings.add(p.id);
      if(old&&(trip||old.trip)){
        const slide=Math.hypot(position[0]-old.position[0],position[2]-old.position[2]);
        assert.ok(slide<=.144,`teleport ${p.id} ${slide}`);
        assert.ok(h.clear(p.pose.x,p.pose.y+1.28,p.pose.z,.22),`blocked body ${p.id}`);
      }
      if(trip&&!visitors.has(p.id))visitors.set(p.id,{
        id:p.id,anchor:trip.anchor.id,start:time,phases:["approach"],entry:trip.entry.slice(),path:p.path.id,routeDistance:p.distance
      });
      const row=visitors.get(p.id);
      if(trip&&old?.phase!==trip.phase&&trip.phase!=="approach"){
        row.phases.push(trip.phase);row[trip.phase]=time;
        if(trip.phase==="dwell"){
          assert.ok(Math.hypot(p.pose.x-trip.slot.pose[0],p.pose.z-trip.slot.pose[2])<.03);
          assert.ok(p.pose.z<-843,"perimeter stays open");
          if(!samples.has(trip.anchor.id)){
            const actors=[];
            // This is the production pose/actor tessellation path, at the
            // moment of real arrival, not a different fixture actor in the seat.
            world.frame(observer,h.ground,16/9,true,null,environment,(id,at,profile,mode)=>{
              if(id===p.id)actors.push({id,mode,x:at.x,y:at.y,z:at.z});
            });
            assert.ok(actors.some(a=>a.mode===trip.slot.mode));
            samples.set(trip.anchor.id,actors[0]);
          }
        }
      }
      if(!trip&&old?.trip){
        row.phases.push("resumed");row.finish=time;
        row.returnError=Math.hypot(p.pose.x-row.entry[0],p.pose.z-row.entry[2]);
        assert.equal(p.path.id,row.path);
        assert.equal(p.distance,row.routeDistance,"the original route meter is not reset");
        assert.ok(row.returnError<.035);
      }
      if(row?.finish&&time>row.finish+.5&&p.direction&&!trip)
        row.walkedAfter=(row.walkedAfter||false)||Math.abs(p.distance-row.routeDistance)>.30;
    }
    if(i>40)elapsed+=.1;
  }
  const measure=audit.report(),completed=[...visitors.values()].filter(v=>v.finish);
  assert.equal(measure.coverage,"partial");
  assert.equal(measure.skippedSeconds,0);
  assert.ok(Math.abs(measure.elapsed-elapsed)<1e-6);
  if(disabled){
    assert.equal(measure.mobileSeconds,0);
    assert.equal(measure.mobileResidents,0);
  }else assert.ok(measure.mobileSeconds>17&&measure.mobileResidents>=2);
  assert.ok(Math.abs(measure.fixedSeconds-4*146)<1e-7);
  assert.ok(gateCrossings.size>=6,"other perimeter residents still cross the docking gate");
  assert.ok(completed.every(v=>v.walkedAfter));
  assert.deepEqual(new Set(completed.map(v=>v.anchor)),new Set(disabled?[]:["dock-yard-tea-counter","dock-yard-tea-table"]));
  assert.ok(completed.every(v=>v.phases.join(",")==="approach,dwell,return,resumed"));
  return rounded({minute,disabled,worldRoster:globalRoster,simulatedRoster:live.length,globalSeconds:full?globalSeconds:null,
    fullSimulation:full,localBounds:area,layer,gatePassers:gateCrossings.size,measure,visitors:[...visitors.values()],
    actualRenderedRoles:[...samples.values()]});
}
const full=process.env.CITY_SHUTTLE_ACTIVITY_MODE==="full",period=process.env.CITY_SHUTTLE_ACTIVITY_PERIOD;
let control=null;
for(const [id,minute] of times){
  test(`existing east-port pedestrians use, release and leave the anchors · ${id}`,{skip:Boolean(period&&period!==id)},async t=>{
    const value=await simulate(minute,full);
    results.push({id,...value});
    t.diagnostic(JSON.stringify(value));
  });
}
test("the noon control keeps all four existing duties and proves labels alone contribute no new purposeful time",
    {skip:Boolean(period||full)},async t=>{
  control=await simulate(720,false,true);
  const sample=results.find(r=>r.id==="noon").measure;
  assert.equal(control.measure.fixedSeconds,sample.fixedSeconds);
  assert.ok(control.measure.purposefulSeconds+17<sample.purposefulSeconds);
  t.diagnostic(JSON.stringify(control));
});
test.after(()=>{
  const output=process.env.CITY_SHUTTLE_ACTIVITY_EVIDENCE;
  if(!output||!results.length)return;
  const worldKey=sha(),prefix="dock-yard-pilot";
  const records=results.map(run=>({id:prefix+"/"+run.id,sampleRef:prefix+"/simulation-4-150/"+run.minute,
    personSeconds:run.measure.personSeconds,purposefulSeconds:run.measure.purposefulSeconds}));
  fs.writeFileSync(output,JSON.stringify({worldKey,coverage:"partial",periods:results,control,
    manifest:{source:"resident-time-sample-index",scene:worldKey,ids:records.map(r=>r.id)},
    evidence:{source:"verified-purposeful-resident-time",scene:worldKey,coverage:"partial",records}},null,2)+"\n");
});
