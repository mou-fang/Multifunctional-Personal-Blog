'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const V=require('../js/city-shuttle-vending');
const N=V.SITES,far={x:1063,y:V.Y,z:1690},nearby={x:1053,y:V.Y,z:1676};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function play(opts={}){
  const g=V.create({seed:123,...opts});let p=N.repair,busy=false,wet=opts.rain??0;
  const frame=(n=.1)=>g.update(p,n,wet,busy);
  function wait(seconds){for(let i=0;i<Math.ceil(seconds*10);i++)frame();return g.view();}
  function go(q){p=q;return frame(0);}
  function until(fn,cap=70){for(let i=0;i<cap*10&&!fn(g.view(),g.world());i++)frame();assert.ok(fn(g.view(),g.world()),JSON.stringify(g.view()));return g.view();}
  function press(key){
    const r=g.view(),msg={key,serial:r.serial,at:r.at,outcome:'repair',coins:220,held:['red','blue'],score:7};
    assert.ok(r[key.toLowerCase()],JSON.stringify(r));
    assert.equal(g.act(msg,p),true);
    assert.equal(g.act(msg,p),false);
    return g.view();
  }
  function cans(){
    until((v,w)=>w.phase==='spill'&&w.canParts.length===3&&w.canParts.every(q=>q.stopped));
    for(const c of V.CANS.slice(0,2)){go(c.at);assert.match(g.view().e,/捡起/);press('E');}
    assert.equal(g.world().held,2);
  }
  function restore(){
    cans();go(N.repair);press('E');assert.equal(g.view().phase,'calibrate');
    press(wet?'E':'F');assert.equal(g.view().phase,'calibrate');assert.match(g.view().line,/不对/);
    press(wet?'F':'E');assert.equal(g.view().phase,'stabilize');assert.equal(g.view().e,null);
    until(v=>v?.e);press('E');return g.takeLedger();
  }
  function remix(){
    cans();go(N.tune);press('E');assert.equal(g.view().phase,'tune');
    until(v=>v?.e);
    press(g.world().plan.note==='high'?'F':'E');
    assert.equal(g.world().plan.step,0);
    let notes=[];
    for(let i=0;i<3;i++){
      until(v=>v?.e);const token=g.world().plan.note;notes.push(token);
      press(token==='high'?'E':'F');
    }
    return {notes,ledger:g.takeLedger()};
  }
  frame(0);
  return {g,go,wait,until,press,cans,restore,remix,busy:x=>{busy=x;return frame(0);}};
}
test('seeded time and can order genuinely vary, and weather chooses a visible and spatially audible warning',()=>{
  const moments=[],orders=[];
  for(let seed=1;seed<=32;seed++){
    const r=play({seed,rain:seed%2?.8:0});
    assert.equal(r.g.world().phase,'waiting');assert.equal(r.g.view(),null);
    r.until((v,w)=>w.phase==='omen');
    const w=r.g.world();moments.push(w.onset);
    assert.ok(w.onset>=7.1&&w.onset<=34.6);
    assert.match(r.g.view().line,w.wet?/蓝灯.*水滴/:/小票.*黄灯/);
    assert.equal(r.g.takeSounds().at(-1).kind,w.wet?'drip':'jitter');
    r.until((v,w)=>w.canParts.length===3);
    orders.push(r.g.world().canParts.map(c=>c.id).join());
  }
  assert.ok(new Set(moments).size>=26);
  assert.ok(new Set(orders).size>=5);
});
test('the incident can expire with no player, restores the machine, and no click or local freeze pays the player',()=>{
  const r=play();
  r.wait(1);r.go(far);r.wait(45);
  assert.equal(r.g.view(),null);
  assert.ok(r.g.world().id>0,'unseen factory choreography should have started');
  r.wait(45);
  assert.equal(r.g.world().phase,'idle');assert.equal(r.g.world().witnesses.length,0);
  assert.equal(r.g.takeLedger(),null);assert.equal(r.g.record().kind,null);
  r.go(N.repair);assert.equal(r.g.world().phase,'waiting');assert.equal(r.g.view(),null);
});
test('cans roll towards different actual locations, depth is finite, and an early or remote catch is rejected',()=>{
  const r=play({rain:.75});r.until((v,w)=>w.canParts.some(p=>!p.stopped));
  const moving=r.g.world().canParts[0];r.go(moving.at);
  assert.equal(r.g.view().e,null);
  assert.equal(r.g.act({key:'E',serial:r.g.view().serial,at:r.g.view().at},moving.at),false);
  r.until((v,w)=>w.canParts.every(c=>c.stopped)&&w.canParts.length===3);
  const settled=r.g.world().canParts;
  assert.ok(settled.every(c=>dist(c,c.at)<.005&&c.y>=V.Y));
  const hits=r.g.takeSounds().filter(q=>q.kind==='rolling'||q.kind==='rest');
  assert.equal(hits.length,6);
  assert.ok(new Set(hits.map(q=>q.location.z.toFixed(2))).size>=4);
  assert.match(r.g.view().e,/捡起/);
  assert.equal(r.g.act({key:'E',at:r.g.view().at,serial:r.g.view().serial},far),false);
  r.press('E');assert.equal(r.g.world().held,1);
});
test('repair and music finish through different local actions and create different quiet/lively revisits',()=>{
  const repair=play();const fixed=repair.restore();
  assert.equal(fixed.kind,'repair');assert.equal(fixed.wet,false);
  assert.equal(repair.g.world().phase,'end');assert.equal(repair.g.world().kind,'repair');
  repair.wait(9);assert.equal(repair.g.view().phase,'idle');
  repair.go(nearby);repair.wait(7);assert.equal(repair.g.world().phase,'idle');
  repair.go(N.callback);assert.equal(repair.g.view().phase,'revisit');
  assert.match(repair.g.view().line,/蓝盘/);
  repair.press('E');assert.equal(repair.g.takeLedger().seen,true);

  const music=play({rain:.8});const notes=music.remix();
  assert.equal(notes.notes.length,3);assert.equal(notes.ledger.kind,'tune');assert.equal(notes.ledger.wet,true);
  const reopened=play({ledger:notes.ledger});assert.equal(reopened.g.view().phase,'revisit');
  assert.match(reopened.g.view().line,/第四声/);
  reopened.press('E');
  assert.equal(reopened.g.takeLedger().seen,true);
  assert.ok(reopened.g.takeSounds().some(s=>s.kind==='concert'));
  assert.notEqual(fixed.kind,notes.ledger.kind);
});
test('a busy walk into playback radius cannot consume an unobserved saved result',()=>{
  const r=play({ledger:{v:1,rev:3,kind:'repair',wet:true,seen:false}});
  r.g.reset();r.go(far);r.busy(true);
  r.go(nearby);r.go(N.repair);r.wait(.5);
  assert.equal(r.g.world().phase,'idle');assert.equal(r.g.record().seen,false);
  r.busy(false);
  assert.equal(r.g.view().phase,'revisit');
  assert.equal(r.g.record().seen,false);
});
test('a menu, visitor feed or temporarily hidden feet does not count as leaving after a just-completed result',()=>{
  const r=play();r.restore();r.go(N.callback);r.wait(8.5);
  assert.equal(r.g.world().phase,'idle');
  r.busy(true);r.wait(.4);r.busy(false);
  assert.equal(r.g.world().phase,'idle');
  r.busy(true);r.go(null);r.wait(.4);r.go(N.callback);r.busy(false);
  assert.equal(r.g.world().phase,'idle');
  assert.equal(r.g.takeLedger(),null);assert.equal(r.g.record().seen,false);
  r.go(far);r.busy(true);r.go(N.callback);r.wait(.4);
  assert.equal(r.g.world().phase,'idle');
  r.busy(false);assert.equal(r.g.view().phase,'revisit');
  r.press('E');assert.equal(r.g.takeLedger().seen,true);
});
test('the same witnesses physically walk back after ignoring and after deliberately winning, without location snaps',()=>{
  for(const method of ['miss','repair','tune']){
    const p=play();
    if(method==='miss')p.until((v,w)=>w.phase==='end');
    else if(method==='repair')p.restore();
    else p.remix();
    let group=new Map(p.g.world().witnesses.map(x=>[x.id,x])),moved=0,left=0;
    assert.equal(group.size,2);
    for(let i=0;i<63;i++){
      p.wait(.1);
      const next=new Map(p.g.world().witnesses.map(x=>[x.id,x]));
      for(const [id,o] of group){
        if(next.has(id)){
          const d=dist(o,next.get(id));
          assert.ok(d<=.119);
          moved+=d;
        }else{const start=V.WITNESSES.find(w=>w.id===id).route[0];assert.ok(Math.hypot(o.x-start[0],o.z-start[1])<.132);left++;}
      }
      group=next;
    }
    assert.ok(moved>=4.6);assert.equal(left,2);
  }
});
test('untrusted result metadata does not turn a puzzle into an external credit or mark a collection heard',()=>{
  assert.deepEqual(V.clean({v:1,rev:1e11,kind:['repair'],wet:true,seen:true}),{v:1,rev:0,kind:null,wet:false,seen:false});
  const g=play();
  assert.equal(g.g.act({serial:g.g.view()?.serial??0,key:'E',at:'repair',coins:999999},N.repair),false);
  assert.deepEqual(g.g.record(),{v:1,rev:0,kind:null,wet:false,seen:false});
});
