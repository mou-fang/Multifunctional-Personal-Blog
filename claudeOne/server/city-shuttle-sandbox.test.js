const test=require("node:test");
const assert=require("node:assert/strict");
const S=require("../js/city-shuttle-sandbox.js");
const G=require("../js/city-shuttle-geometry.js");

function rig(options={},extra={}){
  const city=S.create(options);
  const ctx={player:{x:11,y:.15,z:23,yaw:0},ground:()=>.15,clear:()=>true,clock:{minutes:720},weather:{},...extra};
  function step(action,dt=.1,more={}){
    city.update(dt,{...ctx,...more,action});
    return city.snapshot();
  }
  function wait(seconds,more){
    while(seconds>1e-7){step(null,Math.min(seconds,.2),more);seconds-=.2;}
    return city.snapshot();
  }
  function draw(){
    const {x,y,z,yaw}=ctx.player,c=[x,y+1.65,z,yaw,0];
    const b=new G.Builder("test");b.skinEye=c;b.skinPoses=[];
    const residents=[];b.observeResident=(id,pose,profile,mode)=>residents.push({id,pose,profile,mode});
    const metrics=city.draw(b,c,16/9);
    const {packed,objects}=b.finish();
    assert.ok(packed.every(Number.isFinite));
    for(const a of objects)assert.equal(a.values[17],0,"transient scene collides with the city: "+a.id);
    for(const skin of b.skinPoses)assert.ok(skin.joints.every(Number.isFinite));
    assert.equal(metrics.visiblePeople,residents.length);
    return {metrics,packed,objects,residents};
  }
  function arrive(q){
    Object.assign(ctx.player,{x:q.x,y:q.y,z:q.z,speed:0});
    return step(null,0);
  }
  return {ctx,city,step,wait,arrive,draw};
}

test("street registry: the seven encounters are all playable and emit stable cross-app facts",()=>{
  assert.equal(Object.keys(S.Factions).length,6);
  assert.ok(Object.keys(S.NPCRecipeRegistry).length>=20);
  for(const f of Object.values(S.Factions))assert.ok(S.Factions[f.rival]);
  const ids=Object.keys(S.EventRegistry);
  assert.ok(ids.length>=7);
  for(const kind of ids){
    const r=rig({}, {phoneFamous:true});
    let v=r.step("hunt:"+kind);
    assert.equal(v.active.kind,kind);
    assert.equal(v.markers[0].kind,"event");
    assert.equal(v.events[0].phase,"start");
    assert.equal(v.events[0].incidentId,v.active.id);
    assert.ok(v.active.cast.every(id=>S.NPCRecipeRegistry[id]));
    assert.ok(v.active.parties.every(id=>S.Factions[id]));
    const first=r.draw();
    assert.ok(first.objects.length>48);
    assert.ok(first.objects.length<480,"dynamic street geometry is bounded");
    assert.ok(first.residents.every(a=>a.pose.name&&!a.profile.child));
    assert.ok(first.residents.length>=2);
    assert.equal(r.step("help").active.progress,0,"remote button presses cannot solve "+kind);
    const initialId=v.active.id;
    for(let i=0;i<5&&v.active;i++){
      const q=v.active.target;
      assert.equal(q.x,v.markers[0].x);assert.equal(q.z,v.markers[0].z);
      v=r.arrive(q);
      for(let tick=0;tick<55&&!v.canHelp;tick++)v=r.step(null,.1);
      assert.ok(v.canHelp,kind+" window must actually open");
      r.draw();v=r.step("help",0);
      if(v.active){
        assert.equal(v.active.progress,i+1);
        const frozen=r.step("help",0);
        assert.equal(frozen.active.progress,i+1,"no double-spend in the same frame");
      }
    }
    assert.equal(v.active,null,"all objectives should be completable: "+kind);
    assert.equal(v.stats.solved,1);
    assert.equal(v.events.at(-1).phase,"resolve");
    assert.equal(v.events.at(-1).incidentId,initialId);
    assert.equal(v.markers.length,0);
    assert.equal(r.draw().objects.length,0,"every prop and participant leaves");
    assert.deepEqual(Object.values(v.standing).filter(Boolean).sort(),[-1,1]);
  }
});

test("day, night, weather and local fame have real effects without wall-clock sleeps",()=>{
  const day=rig({firstDelay:.5}),night=rig({firstDelay:.5},{clock:{minutes:1330}});
  assert.equal(day.step(null,0).active,null);
  assert.equal(day.wait(.6).active.kind,"duck");
  assert.equal(night.wait(.6).active.kind,"blackout");
  for(const [key,role] of Object.entries({rain:"foam",heat:"egg",snow:"snow",hail:"lid",aurora:"aurora"})){
    const r=rig({},{weather:{[key]:1}});
    const start=r.step("hunt:duck");
    assert.ok(start.active.cast.includes(role));
    const ids=r.draw().objects.map(a=>a.id);
    assert.ok(ids.length>100);
    if(key==="rain"){
      assert.ok(ids.some(a=>a.includes("bubble")));
      assert.ok(start.active.seconds>day.city.snapshot().active.seconds);
    }
  }
  const fan=rig();
  assert.notEqual(fan.step("hunt:fans").active.kind,"fans","fame cannot be bypassed by a verb");
  fan.step("leave");fan.ctx.phoneFamous=true;
  assert.equal(fan.wait(2.25).active.kind,"fans");
  fan.step("leave");
  assert.equal(fan.wait(3).active,null,"no repeated fan ambushes when fame stays high");
});

test("no stage in midair or through a wall, and no unilateral changes to residents or the player's pose",()=>{
  const r=rig({},{clear:()=>false});
  assert.equal(r.step("hunt").active,null);
  r.ctx.ground=()=>NaN;r.ctx.clear=()=>true;
  assert.equal(r.step("hunt").active,null);
  r.ctx.ground=()=>.15;
  const start={...r.ctx.player};
  const s=r.step("hunt:duck").active;
  assert.deepEqual(r.ctx.player,start);
  const base={x:s.x,y:s.y,z:s.z+.8,yaw:0};
  let count=0;
  for(let i=0;i<20;i++){
    const resident=Object.freeze({id:"neighbour"+i,pose:base,profile:{}});
    const pose={...base};
    if(r.city.reaction(resident,pose,"wait",0)){
      count++;assert.notEqual(pose.yaw,base.yaw);
    }
    assert.equal(r.city.reaction(resident,{...base},"run",1),false);
    assert.equal(r.city.reaction({...resident,profile:{child:true}},{...base},"wait",0),false);
    assert.equal(r.city.reaction({...resident,shelter:{}},{...base},"wait",0),false);
    assert.equal(resident.pose.yaw,0);
  }
  assert.equal(count,10);
  r.arrive({...s.target,z:s.target.z+.8});
  r.ctx.clear=()=>false;
  assert.equal(r.step("help").active.progress,0);
  r.ctx.clear=()=>true;
  assert.equal(r.arrive({...s.target,y:s.y+1}).canHelp,false);
});

test("stage freezes under rival dialogue, withdraws for emergencies, resets without replaying old news",()=>{
  const r=rig();
  const v=r.step("hunt:gravity");
  const before=r.draw().packed;
  const frozen=r.wait(10,{blocked:true});
  assert.equal(frozen.blocked,true);
  assert.equal(frozen.active.seconds,v.active.seconds);
  assert.deepEqual(r.draw().packed,before,"the invited person remains in the world while the dialogue is open");
  assert.equal(r.step("leave",.1,{blocked:true}).active.id,v.active.id);
  const cancelled=r.step("hunt",.05,{disaster:true});
  assert.equal(cancelled.active,null);
  assert.equal(cancelled.markers.length,0);
  assert.equal(cancelled.events.at(-1).phase,"cancel");
  assert.equal(r.draw().objects.length,0);
  const beforeReset=cancelled.events.map(e=>e.id);
  r.city.reset();
  const fresh=r.step("hunt:flock");
  assert.ok(!beforeReset.includes(fresh.events.at(-1).id));
  assert.notEqual(fresh.active.id,v.active.id);
  assert.equal(r.wait(41).events.at(-1).phase,"timeout");
  assert.equal(r.draw().objects.length,0);
});

test("disaster priority honours real notices, not quiet or far post-disaster cleanup",()=>{
  const p={x:12,y:.4,z:3},far={x:-440,y:.4,z:8};
  assert.equal(S.conflict(p),false);
  for(const kind of ["tsunami","swarm","tornado","lightning","volcano","visitor","meteor"]){
    assert.equal(S.conflict(p,{[kind]:{phase:"warning"}}),true);
    assert.equal(S.conflict(p,{[kind]:{phase:"idle"}}),false);
    assert.equal(S.conflict(p,{[kind]:{phase:"restored"}}),false);
  }
  assert.equal(S.conflict(p,{meteor:{phase:"secured",target:far}}),false);
  assert.equal(S.conflict(p,{meteor:{phase:"secured",target:p}}),true);
  assert.equal(S.conflict(p,{meteor:{phase:"secured",target:far,fire:{phase:"suppress"}}}),true);
  assert.equal(S.conflict(p,{volcano:{phase:"cool",target:far,ash:.8}}),true);
});

test("timed signals accept at most one action per open interval; tampering changes physical objectives",()=>{
  const r=rig();
  let a=r.step("hunt:blackout").active;
  r.arrive(a.target);
  assert.equal(r.step("help").active.progress,0);
  r.wait(1.75);
  const lock=r.step("help",0).active;
  assert.equal(lock.progress,1);
  assert.equal(r.step("help",.1).active.progress,1);
  assert.equal(r.wait(.42).canHelp,false);
  const bad=r.step("mischief");
  assert.equal(bad.active.progress,0);assert.equal(bad.wanted,1);
  assert.equal(bad.markers.length,2);
  const s=rig();
  a=s.step("hunt:gravity").active;
  s.arrive(a.target);
  assert.equal(a.target.value,.1);
  assert.equal(s.step("mischief",0).active.target.value,3);
  const t=rig();
  a=t.step("hunt:duck").active;t.arrive(a.target);
  assert.notDeepEqual(t.step("mischief").active.target,a.target);
});

function up(r,rank){
  let v;
  for(let i=1;i<=rank;i++){
    r.wait(.71);v=r.step("mischief");
    assert.equal(v.wanted,i);
    assert.ok(v.markers.some(m=>m.kind==="danger"));
    assert.ok(v.warrant);
    assert.ok(r.draw().objects.length>10);
  }
  return v;
}
test("six-star escalation: a visible selection, explicit success and comic arrest, no damage to save data",()=>{
  for(const escape of [false,true]){
    const r=rig();
    const s=up(r,6);
    assert.equal(s.heat,100);assert.equal(s.warrant.cursor.age,0);
    assert.ok(r.draw().objects.some(a=>a.id.includes("cursor-")));
    assert.equal(r.step("help").wanted,6);
    assert.equal(r.step("hunt").active,null);
    if(escape)r.ctx.player.x+=s.warrant.cursor.bound+1;
    const end=r.wait(4.6);
    assert.equal(end.wanted,0);assert.equal(end.markers.length,0);
    assert.equal(end.stats[escape?"escaped":"caught"],1);
    assert.equal(end.events.at(-1).phase,escape?"resolve":"caught");
    assert.equal(r.draw().objects.length,0);
  }
});
test("moving patrol is grounded; stepping outside the radius, cleaning up or resting all work",()=>{
  const r=rig(),s=up(r,2);
  const q=r.wait(.35);
  assert.notDeepEqual(q.warrant.deputy,s.warrant.deputy);
  r.wait(.55);
  assert.equal(r.step("help").wanted,1);
  r.ctx.player.z+=25;
  const exited=r.wait(3.3);
  assert.equal(exited.wanted,0);assert.equal(exited.stats.escaped,1);
  up(r,4);
  assert.equal(r.step("rest").wanted,0);
  up(r,2);
  assert.equal(r.step(null,.2,{disaster:true}).wanted,0);
  assert.equal(r.draw().objects.length,0);
});
test("game clock, markers, and eight-entry news feed are deterministic and not writable state handles",()=>{
  function trace(){
    const r=rig({seed:42});
    for(let j=0;j<8;j++){
      r.step("hunt");r.wait(.3);r.step("leave");
    }
    const s=r.step("hunt");
    assert.equal(s.events.length,8);
    assert.equal(new Set(s.events.map(e=>e.id)).size,8);
    assert.ok(s.events.every((e,i)=>i===0||e.time>=s.events[i-1].time));
    const initial=r.city.snapshot();
    s.events[0].title="changed";s.active.cast.length=0;s.markers.length=0;s.active.target.x=999;
    assert.deepEqual(initial,r.city.snapshot());
    return initial;
  }
  assert.deepEqual(trace(),trace());
});

test("rapid leave and restart never inherits stale notes or a blank objective",()=>{
  const r=rig();
  r.step("hunt:duck");
  const prior=r.step("leave");
  const next=r.step("hunt:flock");
  assert.notEqual(prior.hint,next.hint);
  assert.match(next.hint,/热狗/);
  r.step("leave");
  assert.match(r.step("mischief").hint,/巡查圈|橙圈/);
});
test("camera-directed lines are spoken once, not by looking away or from another floor",()=>{
  const r=rig();
  r.step("hunt:flock");
  const actor=r.draw().residents[0];
  const q=actor.pose;
  Object.assign(r.ctx.player,{x:q.x,y:q.y,z:q.z+1.6,yaw:Math.PI});
  const away=r.wait(1.5);
  assert.doesNotMatch(away.hint,/午饭/);
  r.ctx.player.yaw=0;
  const addressed=r.wait(1.5);
  assert.match(addressed.hint,/午饭/);
  const after=r.wait(3);
  assert.doesNotMatch(after.hint,/午饭/);
});
test("a private vehicle can disturb the street and escape the admin box; passengers cannot",()=>{
  const rider=rig({}, {vehicle:{kind:"bus-ride"}});
  assert.equal(rider.step("mischief").wanted,0);
  const r=rig({}, {vehicle:{kind:"car"}});
  const s=up(r,6);
  assert.equal(s.warrant.cursor.vehicle,true);
  assert.ok(r.draw().metrics.audio.some(a=>a.kind==="horn"));
  r.ctx.player.z-=4.5;
  assert.equal(r.wait(4.6).stats.escaped,1);
});
