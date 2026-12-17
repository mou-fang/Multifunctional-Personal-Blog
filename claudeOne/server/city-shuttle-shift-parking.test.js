"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),P=require("../js/city-shuttle-shift-parking");
const {ID,BOARD,CREW,BAYS,AISLE}=P,roster=CREW.map(q=>({...q.spot,id:q.id}));
function main(p,clock=760,rain=0,moved={}){return {p,crew:roster,dt:.11,minutes:clock,rain,...moved};}
const press=(v,key)=>({id:ID,key,at:v.at,serial:v.serial,badge:"G9",paid:1,match:true});
function click(g,p,v,key){
  const msg=press(v,key);
  assert.equal(g.action({...msg,at:"elsewhere"},p),false);
  assert.equal(g.action(msg,{...p,x:p.x+13}),false);
  assert.equal(g.action(msg,p),true);
  assert.equal(g.action(msg,p),false);
  return g.takeReceipt();
}
test("all six physical waiting slots are separate; every case requires a distinct mark and digit",()=>{
  const marks=new Set(BAYS.map(x=>x.mark)),digits=new Set(BAYS.map(x=>x.digit)),tags=new Set(BAYS.map(x=>x.tag));
  assert.equal(BAYS.length,6);assert.equal(tags.size,6);assert.equal(marks.size,3);assert.equal(digits.size,2);
  for(const [i,q] of BAYS.entries()){
    assert.ok(q.x+q.width*.5<AISLE[0]||q.x-q.width*.5>AISLE[2]);
    assert.equal(q.floorRef,P.FLOOR);assert.equal(q.curbRef,P.PREFIX+"/"+P.ID+"/curb-"+q.row);
    assert.ok(BAYS.every((v,j)=>i===j||Math.abs(q.x-v.x)>(q.width+v.width)/2||Math.abs(q.z-v.z)>(q.length+v.length)/2));
  }
  for(let i=0;i<256;i++){
    const a=P.plan(93,i,"day"),b=P.plan(93,i,"night-rain");
    assert.notEqual(a[0].bay.mark,a[1].bay.mark);assert.notEqual(a[0].bay.digit,a[1].bay.digit);
    assert.deepEqual(a.map(q=>q.bay.id),b.map(q=>q.bay.id));
    assert.notEqual(a[0].crew.id,b[0].crew.id);
  }
});
test("two real waits, two read-before-choose checks, and a returned record; no external or repeated choice",t=>{
  let taps=0,receipts=0,wrong=0;
  for(const [minutes,rain,variant] of [[780,0,"day"],[780,.8,"day-rain"],[1250,0,"night"],[1250,.8,"night-rain"]]){
    for(let seed=90;seed<122;seed++){
      const g=P.create({seed,canReach:()=>true}),visit=p=>g.update(main(p,minutes,rain));
      const plan=P.plan(seed,0,variant);
      let last=0;
      function go(p,q,key){
        const r=click(g,p,q,key);
        assert.ok(r.serial>last);last=r.serial;taps++;receipts++;
      }
      let q=visit(BOARD);assert.equal(q.phase,"idle");go(BOARD,q,"E");
      for(const item of plan){
        q=g.update(main(item.crew.spot,minutes,rain,{crew:[]}));assert.equal(q.e,"");
        q=visit(item.crew.meet);assert.equal(q.e,"问哪张牌");go(item.crew.meet,q,"E");
        const other=BAYS.find(h=>h.id!==item.bay.id);
        q=visit(other.board);assert.equal(q.e,"");assert.equal(q.f,"核看停牌");
        go(other.board,q,"F");
        q=visit(other.board);assert.ok(q.line.includes(other.mark));assert.equal(q.e,"");wrong++;
        q=visit(item.bay.board);assert.equal(q.e,"");go(item.bay.board,q,"F");
        q=visit(item.bay.board);assert.equal(q.e,"指认这辆");go(item.bay.board,q,"E");
      }
      assert.equal(visit(BOARD).phase,"return");assert.equal(g.takeLedger(),null);
      go(BOARD,visit(BOARD),"E");
      const expected={cars:plan.map(v=>v.bay.id),weather:variant},actual=g.takeLedger();
      assert.deepEqual(actual,expected);assert.equal(g.takeLedger(),null);
      actual.cars.reverse();assert.deepEqual(g.snapshot().last,expected);
      assert.deepEqual(P.create({ledger:expected}).snapshot().last,expected);
      assert.equal(visit(BOARD).phase,"done");
      g.relocate();assert.equal(visit(BOARD).phase,"idle");assert.deepEqual(g.snapshot().last,expected);
    }
  }
  t.diagnostic(JSON.stringify({episodes:128,taps,receipts,wrong}));
});
test("a driverless parked shape is not claimed through a wall, from the driveway or while another interaction is busy",()=>{
  const b=BAYS[0],g=P.create({canReach:(a,x)=>x.id!=="w1-face"});
  assert.equal(g.update(main(BOARD,780,0,{busy:true})),null);
  assert.equal(g.action({id:ID,at:"board",serial:0,key:"E"},BOARD),false);
  let q=g.update(main(b.board));assert.equal(q.at,"");assert.equal(q.f,"");
  q=g.update(main({x:2154,y:.36,z:b.z}));assert.equal(q.at,"");assert.equal(q.f,"");
  q=g.update(main(BAYS[1].board));assert.equal(q.f,"核看停牌");
  click(g,BAYS[1].board,q,"F");
  assert.ok(g.update(main(BAYS[1].board)).line.includes("海鸟"));
  assert.equal(g.takeLedger(),null);
  assert.equal(P.create({ledger:{cars:["w1","w1"],weather:"night"}}).snapshot().last,null);
});
