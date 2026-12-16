"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const E=require("../js/city-shuttle-rail-events"),A=require("../js/city-shuttle-actors"),G=require("../js/city-shuttle-geometry");
const seated={vehicle:{rideId:"trip-1",aboard:true,phase:"seated"}};
const isCab=v=>["cab","invasion"].includes(v?.mode);
function action(a,n,ctx,dt=.03){
  const token=a.snapshot().token;
  assert.equal(a.submit({token,action:n}),true,"action "+n+" in "+JSON.stringify(a.snapshot()));
  assert.equal(a.submit({token,action:n}),false,"cannot pay twice in the same tick");
  const v=a.tick(dt,ctx);
  assert.equal(a.submit({token,action:n}),false,"a stale UI cannot replay a prior tick");
  return v;
}
function until(a,ctx,pred,seconds=30,dt=.1){
  let v=a.snapshot();
  for(let i=0;i<seconds/dt&&!pred(v);i++)v=a.tick(dt,ctx);
  assert.ok(pred(v),"timeout "+JSON.stringify(v));return v;
}
function runAllCabins(seed=359,choose=1){
  const a=E.create({seed}),seen=[];
  for(let i=0;i<6;i++){
    let v=until(a,seated,isCab,16),id=v.id;seen.push(id);
    if(id==="bear"){
      const clue=v.prompt;
      assert.equal(v.actionLabels.length,0);
      v=until(a,seated,s=>s?.actionLabels.length===3,4,.05);
      action(a,v.actionLabels.findIndex(s=>clue.includes(s))+1,seated);
    }else if(id==="cart"){
      const before=v.stubs;
      action(a,choose,seated);
      assert.equal(a.state().stubs,before-[2,1][choose-1]);
    }else if(id==="volume"){
      for(let k=0;k<(choose===1?3:4);k++)v=action(a,1,seated);
      if(choose===1)while(!v.prompt.includes(v.art.label.split(" ")[0]))v=action(a,2,seated);
      action(a,3,seated);
    }else{
      if(id!=="knight")v=action(a,choose,seated);
      while(isCab(v)){
        v=until(a,seated,s=>s?.art?.ready,2);
        v=action(a,v.actionLabels.indexOf(v.art.label)+1,seated);
      }
    }
    assert.equal(a.snapshot().mode,"result");
    assert.match(a.snapshot().detail,id==="cart"?/买到/:/\+[123] 票根/);
  }
  assert.deepEqual(seen.sort(),E.cabins.slice().sort());
}
test("first selectable encounter in 8–15 active seconds, even after a three-second blackout",()=>{
  const menu=new Set();
  for(const dt of [1/60,.1,.33,.5,1])for(let seed=23;seed<=140;seed++){
    const a=E.create({seed:seed*0x6eed0e9d});
    let t=0,visible=0;
    while(t<15){
      const v=a.tick(dt,seated);t+=dt;
      if(isCab(v)&&!visible){visible=t;menu.add(v.id);}
      if(v?.actionLabels.length)break;
    }
    assert.ok(visible>=8&&visible<=15);
    assert.ok(t<=15.00001&&a.snapshot().actionLabels.length>0);
  }
  assert.equal(menu.size,6);
});
test("all six cabin encounters are playable, including alternate dance / relay / headphone choices",()=>{
  for(const choice of [1,2])runAllCabins(0x19d32,choice);
});
test("pause, disembarkation, repeated ride and expired visible tokens",()=>{
  const a=E.create({seed:90001});
  for(let i=0;i<60;i++)a.tick(.1,seated);
  const before=a.state().trip.age;
  for(let i=0;i<12;i++)a.tick(1,{...seated,blocked:true});
  assert.equal(a.state().trip.age,before);
  const v=until(a,seated,isCab);
  assert.equal(a.submit({token:v.token,action:0}),true);
  a.tick(.1,{});
  assert.equal(a.snapshot(),null);assert.equal(a.state().trip,null);
  assert.equal(a.submit({token:v.token,action:0}),false);
  assert.equal(a.tick(.05,seated),null);
  assert.ok(a.state().trip.age<.1);
});
test("two complete bags never repeat an event at the boundary; zero input never modifies tickets",()=>{
  const a=E.create({seed:881}),bank=a.state().stubs,order=[];
  for(let i=0;i<12;i++){
    const v=until(a,seated,isCab,18,.25);order.push(v.id);
    until(a,seated,x=>x?.mode==="result",30,.25);
  }
  assert.notEqual(order[5],order[6]);
  assert.equal(new Set(order.slice(0,6)).size,6);
  assert.equal(new Set(order.slice(6)).size,6);
  assert.equal(a.state().stubs,bank);
});
test("all six sets plus scenic arrivals use real articulated, non-solid carriage geometry",()=>{
  for(const id of E.cabins.concat("arrival")){
    const frames=[];
    for(const t of [0,1.5,4,9]){
      const b=new G.Builder("test");b.skinPoses=[];b.skinEye=[0,1.8,0];
      b.site(id,id,0,0,"",()=>{
        const e=new A.Emitter(b,{pitch:.056,yaw:1.17});
        assert.ok(E.drawCabin(e,{id,phase:"cab",stage:2,active:true,elapsed:t,stationId:"lab",
          variant:t>5?"cone":"bear"},t,1,false));
      });
      assert.ok(b.skinPoses.length>0&&b.objects.length>65);
      assert.ok(b.objects.every(o=>o.values[17]===0&&o.values.every(Number.isFinite)));
      assert.ok(b.skinPoses.every(p=>p.joints.every(Number.isFinite)));
      frames.push(b.objects.map(o=>o.id).join("|"));
    }
    if(id==="bear"){
      assert.match(frames[2],/paper-journal/);
      assert.match(frames[3],/hat-cap3/);
    }
  }
});
test("three-second blackout: each spoken clue is a matching handheld prop in both passenger bays",()=>{
  const seen=new Set();
  for(let i=1;i<512&&seen.size<6;i++){
    const a=E.create({seed:Math.imul(i,0x9e3779b9)});
    const v=a.tick(11,seated);
    if(v?.id!=="bear")continue;
    const prop=["日报","棋谱","食谱"].findIndex(x=>v.prompt.includes(x));
    const meta=a.encounter();
    assert.equal(meta.reading,prop+1);seen.add(meta.variant+prop);
    for(const seat of [-2.6,2.6]){
      const b=new G.Builder("props");b.skinPoses=[];b.skinEye=[.9,2.1,seat];
      b.site("clue","clue",0,0,"",()=>E.drawCabin(new A.Emitter(b,{}),
        {...meta,seat,elapsed:2.98},2.98,0,false));
      const book=b.objects.find(o=>o.id.endsWith("worker-clue-cover"));
      assert.ok(book&&Math.abs(book.values[2]-seat)<.01);
      assert.equal(b.objects.some(o=>o.id.endsWith("worker-cast-phone")),false);
      assert.ok(b.objects.some(o=>o.id.endsWith("worker-clue-"+["headline","stone1","tomato"][prop])));
      assert.ok(b.objects.every(o=>o.values[17]===0&&o.values.every(Number.isFinite)));
    }
    const after=a.tick(3,seated);
    assert.ok(v.prompt.includes(after.actionLabels[prop]));
    action(a,prop+1,seated);
    assert.equal(a.state().stubs,5);
  }
  assert.equal(seen.size,6);
});
test("a lab arrival cannot erase the currently playable cabin game or move its score to a world prop",()=>{
  const a=E.create({seed:512}),v=until(a,seated,isCab),token=v.token;
  const ctx={...seated,seat:-2.6,vehicle:{...seated.vehicle,stationId:"lab"}};
  const current=a.tick(.05,ctx);
  assert.equal(current.token,token);assert.equal(current.id,v.id);
  assert.equal(a.encounter().phase,"cab");assert.equal(a.encounter().stationId,"lab");
  assert.equal(a.encounter().stage,0);assert.equal(a.encounter().seat,-2.6);
  assert.equal(a.sound([1,2,3]).kind,"lightning-breaker");
  assert.equal(a.bed([1,2,3]).kind,"siren");
  assert.match(current.arrival,/红灯/);
  assert.equal(a.tick(.05,seated).arrival,undefined);
});
test("the eye-level lead actor is on the rider's side of the car in both passenger bays",()=>{
  for(const seat of [-2.6,2.6])for(const id of E.cabins){
    const b=new G.Builder("sides");
    b.site(id,id,0,0,"",()=>E.drawCabin(new A.Emitter(b,{}),
      {id,seat,phase:"cab",stage:1,active:true,elapsed:4,variant:"bear"},1,2,true));
    const lead={dance:"dancer3-cast-torso",relay:"runner-cast-torso",bear:"bear-head",
      cart:"trolley-body",volume:"dj-cast-torso",knight:"clerk-cast-torso"}[id];
    const track=b.objects.find(x=>x.id.endsWith(lead));
    assert.ok(track,lead);
    assert.ok(Math.abs(track.values[2]-seat)<.14,"actor facing wrong window "+lead);
  }
});
test("a ticket book is issued only on a real purchase, restores perks and never debits an empty book",()=>{
  let seed=1;
  while(seed<500){
    const a=E.create({seed});
    if(a.tick(11,seated).id==="cart")break;
    seed++;
  }
  assert.ok(seed<500);
  const a=E.create({seed});a.tick(11,seated);assert.equal(a.takeLedger(),null);
  action(a,3,seated);const save=a.takeLedger();
  assert.equal(save.stubs,1);assert.deepEqual(save.gear,["save"]);
  const b=E.create({seed,ledger:save});b.tick(11,seated);action(b,1,seated);
  assert.equal(b.state().stubs,1);assert.equal(b.takeLedger(),null);
  action(b,2,seated);assert.equal(b.state().stubs,0);assert.equal(b.takeLedger().revision,2);
});
test("unpause at zero dt holds one key; leaving or blocking the view still cancels it",()=>{
  for(const exit of ["continue","leave","block"]){
    const a=E.create({seed:67}),v=until(a,seated,isCab);
    const command={token:v.token,action:0};
    assert.equal(a.submit(command),true);
    assert.equal(a.tick(0,seated).token,v.token);
    assert.equal(a.submit(command),false);
    if(exit==="continue")assert.equal(a.tick(.01,seated).mode,"result");
    else{
      assert.equal(a.tick(0,exit==="leave"?{}:{blocked:true,...seated}),null);
      assert.notEqual(a.tick(.01,seated)?.mode,"result");
    }
  }
});
