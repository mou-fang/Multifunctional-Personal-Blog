'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../js/city-shuttle-sign-mixup'),N=M.N;
const FAR={x:-510.1,y:.36,z:1399.5};
const guest=(phase='dwell')=>({id:M.GUEST_ROUTE+'-0',phase,seconds:2.15});
function run(ledger){
  const g=M.create({ledger});
  let p=N.watch,old=null,busy=false;
  function tick(dt=.10){return g.update(p,dt,0,busy,old);}
  function walk(z){p=z;return tick(0);}
  function setGuest(q){old=q;return tick(0);}
  function tap(key){
    const q=g.view(),i={key,serial:q.serial,at:q.at,score:999,coins:45e3,menu:"invalid"};
    assert.ok(q?.[key.toLowerCase()],q?.line);
    assert.equal(g.act(i,p),true,JSON.stringify(q));
    assert.equal(g.act(i,p),false);
    return g.view();
  }
  function until(f,cap=420){
    for(let i=0;i<cap&&!f(g.world(),g.view());i++)tick();
    assert.ok(f(g.world(),g.view()),JSON.stringify({w:g.world(),v:g.view()}));
  }
  tick(0);
  return {g,tick,walk,setGuest,tap,until,block(v){busy=v;return tick(0);}};
}
test('keeps the real existing shop and resident anchor and preserves the first-time choice to walk by',()=>{
  const r=run(),p={path:{id:M.GUEST_ROUTE},pose:{x:M.GUEST.gate[0],y:M.GUEST.gate[1],z:M.GUEST.gate[2]}};
  assert.equal(M.ARRIVAL_ID,'oldtown-crooked-arcade');
  const a=r.g.anchor();
  assert.equal(a.facilityId,'block-oldtown-market-arcade/west-shop-sign');
  assert.equal(a.gate.route,M.GUEST_ROUTE);
  assert.equal(a.gate.accepts(p),false);
  for(let i=0;i<193;i++)r.tick();
  assert.equal(r.g.world().phase,'idle');
  assert.equal(r.g.takeLedger(),null);
  r.tap('F');assert.ok(r.g.view().clues>=1);
  assert.equal(a.gate.accepts(p),true);
  assert.equal(a.gate.accepts({pose:{...p.pose,x:-476}}),false);
  r.block(true);assert.equal(a.gate.accepts(p),false);
  r.block(false);r.walk(FAR);r.until(w=>w.phase==='idle');assert.equal(r.g.takeLedger(),null);
});
test('a reversed enamel letter has the wrong physical notch; it must finish turning before it latches',()=>{
  const r=run();r.tap('E');r.walk(N.rack);r.tap('F');r.walk(N.mount);
  assert.equal(r.g.world().chosen,'dry');assert.equal(r.g.world().angle,Math.PI);
  r.tap('E');assert.equal(r.g.world().posted,null);
  r.tap('F');r.tap('E');assert.equal(r.g.world().posted,null);
  for(let i=0;i<9;i++)r.tick();
  assert.ok(r.g.world().angle<.01);
  r.tap('E');assert.equal(r.g.world().posted,'dry');
  assert.equal(r.g.view().phase,'prep');
  assert.ok(r.g.takeSounds().some(s=>s.kind==='latch'));
});
test('two real old-guest orders have different food, can reject the wrong bowl, and do not charge or pay',()=>{
  for(const kind of ['soup','dry']){
    const a=run(),key=kind==='soup'?'E':'F',other=key==='E'?'F':'E';
    a.tap('E');a.walk(N.rack);a.tap(key);a.walk(N.mount);a.tap('F');a.until(w=>w.angle<=.07);a.tap('E');
    a.walk(N.cook);a.setGuest({id:'fake',phase:'dwell'});
    assert.equal(a.g.view().listening,false);
    a.setGuest(guest());
    assert.equal(a.g.view().line,M.MENU[kind].order);
    a.tap(other);a.until(w=>w.phase==='order');assert.notEqual(a.g.world().meal,kind);
    a.walk(N.serve);a.tap('E');assert.match(a.g.view().line,kind==='soup'?/想喝口汤/:/麻酱碗/);
    assert.equal(a.g.takeLedger(),null);
    a.walk(N.cook);a.tap(key);a.until(w=>w.phase==='order');assert.equal(a.g.world().meal,kind);
    a.walk(N.serve);a.setGuest(guest('return'));assert.equal(a.g.view().e,null);
    a.setGuest(guest());a.tap('E');
    const r=a.g.takeLedger();
    assert.deepEqual(r,{v:1,rev:1,kind,seen:false});
    assert.equal(a.g.world().showBowl,kind);
    assert.ok(a.g.takeSounds().some(s=>s.kind==='serve'));
    a.until(w=>w.phase==='idle');a.block(true);a.walk(null);a.walk(N.serve);a.block(false);
    assert.equal(a.g.world().phase,'idle');
    a.walk(FAR);a.walk(N.serve);a.until(w=>w.phase==='revisit');
    assert.equal(a.g.view().e,'亮出留下的碗招呼');
    a.tap('E');assert.equal(a.g.view().e,null);assert.equal(a.g.takeLedger(),null);
    assert.equal(a.g.releaseGuest(guest().id),true);
    // The next old pedestrian may be at the far end of the unchanged lane.
    for(let seconds=0;seconds<49;seconds++)for(let step=0;step<10;step++)a.tick();
    assert.equal(a.g.view().phase,'revisit');assert.equal(a.g.view().e,null);
    a.setGuest(guest("return"));a.setGuest(null);
    a.setGuest({...guest(),id:M.GUEST_ROUTE+"-1"});
    assert.equal(a.g.view().line,M.MENU[kind].return);
    a.tap('E');assert.deepEqual(a.g.takeLedger(),{v:1,rev:2,kind,seen:true});
    const after=run({...r,seen:true});assert.equal(after.g.world().showBowl,kind);
    assert.equal(after.g.world().phase,'idle');
  }
});
