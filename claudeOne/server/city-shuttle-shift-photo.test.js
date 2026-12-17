"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const P=require("../js/city-shuttle-shift-photo");
const {ID,PLATE,BOOTH,CREW,HOIST}=P,thumb="a5b1b7".repeat(P.TW*P.TH);
const rig=(from,to,roll=0)=>[from.x,from.y+1.7,from.z,
  Math.atan2(to.x-from.x,from.z-to.z),Math.atan2(to.y-from.y-1.7,Math.hypot(to.x-from.x,to.z-from.z)),roll];
const group={x:(CREW[0].x+CREW[1].x)*.5,y:CREW[0].y+.91,z:(CREW[0].z+CREW[1].z)*.5};
const box=(y=27)=>({x:HOIST[0],y,z:HOIST[1]});
const situation=(p=PLATE,more={})=>({p,camera:rig(p,group),aspect:320/568,perspective:"first",subjects:CREW.map(c=>({...c,ready:true})),hoistY:27,
  dt:.08,minutes:790,rain:0,...more});
function input(q,key){return {id:ID,at:q.at,serial:q.serial,key,completion:"fabricated",photo:true};}
function visit(g,state,n=5){let v;for(let i=0;i<n;i++)v=g.update(state);return v;}
test("actual perspective puts the model back in the frame; negative depth and malformed camera do not project",()=>{
  for(const aspect of [320/568,390/844,1,16/9,21/9]){
    const c=rig(PLATE,group,.03);
    assert.ok(P.project(c,group,aspect).depth>10);
    assert.ok(Math.hypot(P.project(c,group,aspect).x,P.project(c,group,aspect).y)<1e-12);
    assert.equal(P.project([c[0],c[1],c[2],c[3]+Math.PI,c[4],0],group,aspect),null);
    assert.equal(P.project([NaN,0,0,0,0,0],group,aspect),null);
    for(const h of [12,14,27,39,42]){
      const s=situation(PLATE,{aspect,hoistY:h,camera:rig(PLATE,box(h))});
      assert.equal(P.measure("hoist",s,()=>1).ready,true);
    }
  }
});
test("crew must actually arrive on both marks; a blocked, fast, cropped or empty camera cannot expose",()=>{
  const s=situation();
  assert.equal(P.measure("crew",s,()=>1).status,"ready");
  assert.equal(P.measure("crew",{...s,perspective:"third"},()=>1).status,"perspective");
  assert.equal(P.measure("crew",s,(_eye,subject)=>subject.y>.75?1:.93).status,"ready");
  assert.equal(P.measure("crew",{...s,subjects:[s.subjects[0],s.subjects[0]]}).status,"wait");
  assert.equal(P.measure("crew",{...s,subjects:s.subjects.slice(0,1)}).status,"wait");
  assert.equal(P.measure("crew",{...s,p:{...PLATE,speed:1.3}}).status,"stabilize");
  assert.equal(P.measure("crew",{...s,camera:rig(PLATE,{...group,x:group.x-15})}).status,"turn");
  assert.equal(P.measure("crew",s,()=>.8).status,"obstruction");
  assert.equal(P.measure("crew",{...s,p:BOOTH}).status,"stand");
  assert.equal(P.measure("hoist",{...s,hoistY:9999}).status,"wait");
});
test("two complete postcards use a fresh frame and return to the booth; remote and stale intents never print",()=>{
  for(const [mode,choose,finish,minutes,rain] of [["crew","E","E",780,0],["hoist","F","F",1260,.81]]){
    const g=P.create({clear:()=>1,interact:()=>true}),booth=situation(BOOTH,{minutes,rain});
    const pose=situation(PLATE,{minutes,rain,camera:rig(PLATE,mode==="crew"?group:box())});
    let q=g.update(booth),e=input(q,choose);
    assert.equal(g.action(e,PLATE),false);assert.ok(g.action(e,BOOTH));assert.equal(g.action(e,BOOTH),false);
    q=visit(g,pose);
    assert.equal(q.mode,mode);assert.equal(q.f,"按快门");
    e=input(q,"F");assert.equal(g.action(e,BOOTH),false);assert.ok(g.action(e,PLATE));
    assert.equal(g.takeCapture(),null);
    g.update({...pose,camera:rig(PLATE,{x:PLATE.x-20,y:PLATE.y+2,z:PLATE.z-3})});
    assert.equal(g.snapshot().phase,"framing");assert.equal(g.takeCapture(),null);
    q=visit(g,pose);assert.ok(g.action(input(q,"F"),PLATE));
    q=g.update(pose);assert.equal(q.phase,"await");
    const before=g.snapshot().clip;
    assert.equal(g.receipt(before.ticket,true),false);
    const request=g.takeCapture();assert.equal(request.kind,"port-shift");
    assert.equal(g.takeCapture(),null);
    assert.equal(g.receipt(request.ticket+1,true),false);
    assert.equal(g.receipt(request.ticket,"fake"),false);assert.equal(g.receipt(request.ticket,true,"blank"),true);
    assert.equal(g.snapshot().phase,"framing");assert.equal(g.takeLedger(),null);
    q=visit(g,pose);assert.ok(g.action(input(q,"F"),PLATE));g.update(pose);
    const next=g.takeCapture();assert.equal(next.ticket,request.ticket+1);assert.ok(g.receipt(next.ticket,true,thumb));
    assert.equal(g.receipt(next.ticket,true),false);assert.equal(g.takeLedger(),null);
    q=g.update(pose);assert.equal(q.phase,"return");assert.equal(q.e,"");assert.deepEqual(q.marker,BOOTH);
    q=g.update(booth);e=input(q,finish);
    assert.equal(g.action(e,PLATE),false);assert.ok(g.action(e,BOOTH));assert.equal(g.action(e,BOOTH),false);
    const ledger=g.takeLedger();
    assert.deepEqual(ledger,{[mode]:{print:finish==="E"?"wall":"pocket",weather:rain?"rain-night":"day",thumb}});
    assert.equal(g.takeLedger(),null);
    ledger[mode].print="broken";assert.notEqual(g.snapshot().printed[mode].print,"broken");
    g.relocate();assert.equal(g.snapshot().phase,"idle");assert.ok(g.snapshot().printed[mode]);
  }
});
test("independent night weather state and incomplete photo never claim a printable receipt",()=>{
  const original={crew:{print:"wall",weather:"night"},hoist:{print:"unused",weather:"night"},render:{url:"untrusted"}};
  const g=P.create({ledger:original});
  assert.deepEqual(g.snapshot().printed,{crew:{print:"wall",weather:"night"}});
  assert.equal(P.weather(290,.71),"rain-night");assert.equal(P.weather(701,.45),"rain-day");
  assert.equal(g.update(situation(BOOTH,{busy:true})),null);
  assert.equal(g.action({id:ID,key:"E",at:"booth",serial:0},BOOTH),false);
  let q=g.update(situation(BOOTH));assert.ok(g.action(input(q,"E"),BOOTH));
  q=visit(g,situation());assert.ok(g.action(input(q,"F"),PLATE));g.update(situation());g.takeCapture();
  visit(g,situation(),102);assert.equal(g.snapshot().phase,"framing");
  assert.equal(g.takeCapture(),null);assert.equal(g.takeLedger(),null);
});
