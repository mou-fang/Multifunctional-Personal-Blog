"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"..");
const N=require("../js/city-shuttle-night-lot"),Story=require("../js/city-shuttle-night-story");
const Cast=require("../js/city-shuttle-night-cast"),Track=require("../js/city-shuttle-night-procession");
const G=require("../js/city-shuttle-geometry");
const builder=new G.Builder("neon");
N.author(builder);
// The old business court is an existing .36 m slab; only local lot geometry
// is uploaded here. The separate native Worker replay checks the entire city.
builder.site("old-court-test","铺面",N.X,N.Z,"",()=>builder.part("paving",6,.16,2,105,.4,83,"stone",{material:2}));
const wasm=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const engine=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root,wasm)))).exports;
const solids=builder.objects.filter(o=>o.values[17]>.5);
const ptr=engine.scene_buffer(solids.length),buf=new Float32Array(engine.memory.buffer,ptr,solids.length*G.STRIDE);
solids.forEach((o,i)=>buf.set(o.values,i*G.STRIDE));engine.scene_commit(solids.length);
const clear=(x,y,z,r)=>engine.static_space_clear(x,y,z,r)===1;
const ground=(x,z,above,depth)=>engine.floor_height(x,z,above,depth);
const len=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function program(world,minute,rain,time,dt,observer=N.PT(20,14)){
  const c={time,dt,eye:[observer.x,observer.y+1.64,observer.z,0],observer,clear,ground,program:Cast.schedule(minute),rain,world};
  return {...c,cast:Cast.ensemble(c)};
}
function ride(track,world,minute,rain,observer,seconds=90,dt=.1,expireFlow=false){
  const result={count:0,arrived:0,outside:0,steps:0,moved:new Set(),at:new Map(),seen:new Map(),
    last:null,away:new Set(),returned:new Set(),countByPlace:{},deep:[],filledAt:0,nearest:Infinity};
  for(let n=0;n*dt<=seconds;n++){
    if(expireFlow&&n*dt>90)delete world.flow;
    const frame=program(world,minute,rain,n*dt,dt,observer);
    const view=track.update(frame);result.last=view;
    result.count=Math.max(result.count,view.cast);
    if(view.arrived>result.arrived){result.arrived=view.arrived;result.filledAt=n*dt;}
    result.outside=Math.max(result.outside,view.outside);
    assert.equal(view.people.length,view.replaceIds.size);
    const combined=[...frame.cast.people.filter(p=>!view.replaceIds.has(p.id)),...view.people];
    assert.equal(new Set(combined.map(p=>p.id)).size,combined.length);
    for(const p of view.people){
      const old=result.at.get(p.id);
      if(old){
        const d=len(old,p.pose);
        assert.ok(d<=Math.max(.048,dt*1.32+.01),p.id+" moved "+d);
        if(d>.005)result.moved.add(p.id);
      }else{
        const original=frame.cast.people.find(q=>q.id===p.id);
        assert.ok(original&&len(original.pose,p.pose)<.001,p.id+" appeared away from its reservation");
        result.countByPlace[p.place]=(result.countByPlace[p.place]||0)+1;
      }
      const y=ground(p.pose.x,p.pose.z,1.06,1.06);
      assert.ok(Math.abs(y-p.pose.y)<.024,p.id+" at "+JSON.stringify(p.pose));
      assert.ok(Track.allowed(p.pose,clear),p.id+" entered solid geometry");
      for(const q of Object.values(N.NODES)){
        assert.ok(len(p.pose,q)>.788||Math.abs(p.pose.y-q.y)>.32,p.id+" blocked an action position");
      }
      if(p.role==="passing")for(const passive of frame.cast.people){
        if(view.replaceIds.has(passive.id)||Math.abs(passive.pose.y-p.pose.y)>.68)continue;
        const d=len(passive.pose,p.pose);
        result.nearest=Math.min(d,result.nearest);
        // Natural shoulder-to-shoulder passing is fine. Centerlines near
        // enough to walk through the other person's torso are not.
        if(d<.277&&result.deep.length<5)result.deep.push([p.id,passive.id,n,d]);
      }
      if(p.pose.x>N.BOUNDS[2]+.2)result.away.add(p.id);
      if(p.pose.x<N.BOUNDS[2]-1.25&&result.away.has(p.id))result.returned.add(p.id);
      result.at.set(p.id,p.pose);result.seen.set(p.id,p.travel);
      result.steps++;
    }
  }
  return result;
}

test("the command story still advances independently of the physical travel; leaving early cancels only the pending route",()=>{
  const make=()=>Story.create({ledger:{v:1,stage:6,marks:7,route:"square",order:"caption"}});
  const clock={minutes:1260},dt=.1,conditions={dt,clock,near:true,at:"balcony",rain:.1,crowd:100};
  const g=make();g.update(conditions);assert.equal(g.view().e,"领路");
  g.act("E");assert.deepEqual(g.view().world.flow.groups,[{count:4,to:""},{count:8,to:""}]);
  g.act("E");assert.equal(g.view().world.flow.groups[0].to,""); // wrong dry capacity
  g.act("F");assert.equal(g.view().world.flow.groups[0].to,"canopy");
  g.act("E");assert.equal(g.view().world.flow.state,"sent");assert.equal(g.view().world.stage,7);
  assert.equal(g.takeLedger().flow,undefined);
  const h=make();h.update(conditions);h.act("E");h.act("F");
  h.update({...conditions,at:""});
  assert.equal(h.view().world.flow.state,"cancelled");assert.equal(h.view().world.stage,6);
});

test("all authored route segments, sides of the canopy ramp and public marks use the lot's original material and actual floor",t=>{
  let samples=0;
  const links=[...Track.graph,...Track.LOOPS.flatMap(q=>q.slice(1).map((p,i)=>[q[i],p]))];
  for(const [a,b] of links){
    const n=Math.ceil(len(a,b)/.127);
    for(let i=0;i<=n;i++){
      const f=i/n,p={x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f},h=ground(p.x,p.z,1.06,1.06);
      assert.ok(Track.allowed(p,clear)&&Math.abs(p.y-h)<.025,JSON.stringify([a,b,p,h]));
      assert.ok([2,23,24].includes(engine.floor_material(p.x,p.z,1.06,1.06)));
      samples++;
    }
  }
  for(const p of [...Track.TEA,...Track.CANOPY,...Track.SQUARE])assert.ok(Track.allowed(p,clear));
  t.diagnostic(JSON.stringify({edges:links.length,originalWasmSamples:samples}));
});

test("opening and peak, dry and wet reserve the same original 12 IDs into two real-wayfaring groups, not pooled copies",t=>{
  for(const [minute,rain,route] of [[1081,0,"square"],[1081,.68,"lanes"],[1260,0,"square"],[1260,.86,"lanes"]]){
    const tea=rain>.33?4:8,canopy=12-tea,groups=[{count:tea,to:"tea"},{count:canopy,to:"canopy"}];
    const world={stage:6,route,flow:{id:1,route,state:"sent",groups}};
    const p=route==="square"?N.NODES.balcony:N.NODES.dance;
    const r=ride(Track.create(),world,minute,rain,p);
    assert.equal(r.count,12);assert.equal(r.arrived,12);assert.equal(r.outside,0);
    assert.equal(r.moved.size,12);assert.deepEqual(r.countByPlace,{tea,canopy});
    assert.deepEqual(r.deep,[],JSON.stringify(r.deep));
    if(minute===1260)assert.ok(r.filledAt<(rain>.33?39:31),JSON.stringify({route,rain,t:r.filledAt}));
    t.diagnostic(JSON.stringify({minute,rain,route,steps:r.steps,arrived:r.arrived,
      fillSeconds:r.filledAt,nearestShoulder:+r.nearest.toFixed(3)}));
  }
});

test("a settled square attracts a real viewing audience; a roaming night walks the older pedestrian exit and returns",t=>{
  for(const [route,minute,rain] of [["square",1260,0],["square",91,.88],["lanes",1260,.84],["lanes",91,0]]){
    const world={stage:8,show:route,nightOrdinal:2,singer:"guest",mix:"rain"};
    const r=ride(Track.create(),world,minute,rain,N.PT(18.8,13.6),105);
    assert.equal(r.count,route==="square"?8:6);
    assert.equal(r.arrived,r.count);
    assert.deepEqual(r.deep,[],JSON.stringify(r.deep));
    if(route==="lanes"){
      assert.equal(r.away.size,6);
      assert.equal(r.returned.size,6);
    }else assert.equal(r.away.size,0);
    t.diagnostic(JSON.stringify({route,minute,rain,steps:r.steps,count:r.count,left:r.away.size,returned:r.returned.size}));
  }
});

test("two finales light different in-world marquee patterns and a separately booked guest is the only extra spatial stem",()=>{
  function render(show,singer,focus=""){
    const track=Track.create(),world={stage:8,show,nightOrdinal:2,singer,mix:"rain",focus};
    const obs=show==="square"?N.PT(-2.1,-9.8):N.PT(28.7,12.4),audio=[];
    let v;
    for(let k=0;k<=44;k++)v=track.update(program(world,1260,0,k/10,.1,obs));
    const b=new G.Builder("night-replay");v.draw(b,audio);
    assert.ok(b.objects.every(o=>!o.values[17]));
    return {led:b.objects.filter(o=>o.id.includes("matrix")).map(o=>o.values.slice(0,10)),audio};
  }
  const square=render("square","corner"),lane=render("lanes","guest"),busy=render("square","guest","mic");
  assert.notDeepEqual(square.led,lane.led);
  assert.ok(square.led.length>60&&lane.led.length>50);
  assert.ok(square.audio.some(a=>a.kind==="neon-outro"));
  assert.equal(square.audio.some(a=>a.id==="neon-procession-guest"),false);
  assert.ok(lane.audio.some(a=>a.kind==="neon-chorus"));
  assert.ok(lane.audio.some(a=>a.id==="neon-procession-guest"&&a.kind==="neon-eaves"));
  assert.equal(busy.led.length,0);
  assert.equal(busy.audio.some(a=>a.id==="neon-procession-guest"),false);
});

test("a partially called group can walk home when the player leaves without dropping or replacing the cast",()=>{
  const route="square",world={stage:6,route,flow:{id:2,route,state:"live",groups:[{count:4,to:"tea"},{count:8,to:""}]}};
  const track=Track.create(),seen=new Map(),walked=new Set();
  let turned=0,last=null;
  for(let k=0;k<=520;k++){
    if(k===44)world.flow.state="cancelled";
    last=track.update(program(world,1260,0,k/10,.1,N.NODES.balcony));
    if(k===44)turned=last.people.length;
    for(const p of last.people){
      const previous=seen.get(p.id);
      if(previous){
        const distance=len(previous,p.pose);
        assert.ok(distance<=.142,p.id+" reset on walk-away");
        if(distance>.005)walked.add(p.id);
      }
      seen.set(p.id,p.pose);
    }
  }
  assert.equal(turned,4);
  assert.equal(walked.size,4);
  assert.equal(seen.size,4);
  assert.equal(last.people.length,0);
});

test("every branch retires its original actors on the real ramp and around the old standing audience at a different frame cadence",t=>{
  const observer=N.PT(19.79,5.85),clock=1280,dt=.08125;
  const flow=(tea,canopy,order)=>({stage:7,route:"lanes",flow:{id:4,route:"lanes",state:"sent",groups:order
    .map(to=>({to,count:to==="tea"?tea:canopy}))}});
  for(const [id,rain,count,w] of [
    ["wet 4/8, tea first",.82,12,flow(4,8,["tea","canopy"])],
    ["wet 4/8, canopy first",.82,12,flow(4,8,["canopy","tea"])],
    ["wet 5/7, artificial queue-pressure case",.8,12,flow(5,7,["tea","canopy"])],
    ["dry 8/4",0,12,flow(8,4,["canopy","tea"])],
    ["settled square",0,8,{stage:8,show:"square",nightOrdinal:2}],
    ["roaming show",.8,6,{stage:8,show:"lanes",nightOrdinal:2}]
  ]){
    const r=ride(Track.create(),w,clock,rain,observer,180.3,dt,true);
    assert.equal(r.arrived,count,id+" did not reach the program locations");
    assert.equal(r.last.cast,0,id+" left a borrowed actor behind");
    assert.deepEqual(r.deep,[],id+" walked through an existing audience member");
    if(id==="roaming show"){
      assert.equal(r.away.size,count);
      assert.equal(r.returned.size,count);
    }
    t.diagnostic(JSON.stringify({id,complete:r.arrived,released:r.last.cast===0,positions:r.steps,time:r.filledAt}));
  }
});
