'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../js/city-shuttle-moon-caddie'),C=require('../js/city-shuttle-course');
const G=require('../js/city-shuttle-golf-play');
const S=M.N,far={x:1511,y:2.76,z:2480};
const flat=(x,z)=>C.heightAt(x,z);
function run(rain=0,ledger){
  const g=M.create({ledger,ground:flat});let p=S.tee;
  function step(dt=.1,busy=false){return g.update(p,dt,rain,busy);}
  function go(q){p=q;return step(0);}
  function until(fn,cap=350){
    for(let i=0;i<cap&&!fn(g.view(),g.world());i++)step(.041);
    assert.ok(fn(g.view(),g.world()),JSON.stringify({view:g.view(),world:g.world()}));return g.view();
  }
  function key(k){
    const q=g.view();assert.ok(q?.[k.toLowerCase()],JSON.stringify(q));
    const msg={key:k,serial:q.serial,at:q.at,score:-200,record:true,kind:'exhibit',pay:9e5};
    assert.equal(g.act(msg,p),true);assert.equal(g.act(msg,p),false);
    return g.view();
  }
  function shoot(high=false,retry=false){
    go(S.tee);key('E');if(high)key('F');
    if(retry){
      key('E');until((q,w)=>w.phase==='miss');
      assert.equal(g.takeLedger(),null);assert.ok(g.world().ball);
    }
    until(q=>q?.meter?.green);key('E');
    until((q,w)=>w.phase==='caught');
    assert.equal(g.world().ball.x,M.LIGHT.x);
    until((q,w)=>w.phase==='cart');
  }
  function receive(early){
    if(early){go(S.signal);key('E');}
    until((q,w)=>w.phase==='park');
    const w=g.world();assert.equal(w.early,early);
    assert.ok(Math.abs(w.cart.distance-(early?M.stopLength:M.routeLength))<.00005);
    go(early?S.pickup:S.end);key('E');assert.equal(g.world().held,true);
  }
  return {g,key,go,step,until,shoot,receive};
}
test('two different physical launch profiles both cross the real aperture, while weak, hard and early release visibly miss',()=>{
  for(const wet of [false,true]){
    let heights=[];
    for(let mode=0;mode<2;mode++){
      const k=M.PROFILE[mode],q=M.launch(mode,k.target,wet),p=M.sample(q,q.plane);
      assert.equal(M.hit(q),true);
      assert.ok(Math.abs(p.x-M.LIGHT.x)<.00001);
      assert.ok(Math.hypot(M.LIGHT.y-p.y,M.LIGHT.z-p.z)<.08);
      assert.equal(M.hit(M.launch(mode,.10,wet)),false);
      assert.equal(M.hit(M.launch(mode,.94,wet)),false);
      heights.push(M.sample(q,q.plane*.48).y);
      const valid=Array.from({length:401},(_,i)=>M.hit(M.launch(mode,i/400,wet))).filter(Boolean).length;
      assert.ok(valid>=11&&valid<=100,JSON.stringify({k,valid,wet}));
    }
    assert.ok(Math.abs(heights[0]-heights[1])>.55,heights);
  }
});
test('both actual launch windows remain catchable at 10 native samples per second, without moving the physical hoop',()=>{
  for(const mode of [0,1])for(const wet of [false,true]){
    const {target}=M.PROFILE[mode];
    for(let offset=0;offset<100;offset++){
      let hits=0;
      for(let i=0;i<16;i++)hits+=Number(M.hit(M.launch(mode,M.aimPower(i*.10+offset/1000,target),wet)));
      assert.ok(hits>=2,JSON.stringify({mode,wet,offset,hits}));
    }
    assert.equal(M.aimPower(0,target),.10);
    assert.ok(Math.abs(M.aimPower(1.6,target)-.94)<1e-9);
  }
});
test('actual 1, 6 and 15 fps update calls never skip a real window and accept its visible strike',()=>{
  for(const fps of [1,6,15])for(const high of [false,true])for(const wet of [false,true])for(let offset=0;offset<5;offset++){
    const actor=run(wet?.8:0);
    actor.go(S.tee);actor.key('E');if(high)actor.key('F');
    actor.step(offset*.021);
    let saw=0;
    for(let i=0;i<50;i++){
      const v=actor.step(1/fps);
      if(v?.meter?.green){saw++;if(saw===2)break;}
    }
    assert.equal(saw,2,JSON.stringify({fps,high,wet,offset}));
    const paused=actor.g.view().meter.power;
    actor.step(0);actor.step(0);
    assert.equal(actor.g.view().meter.power,paused);
    actor.key('E');
    assert.equal(actor.g.world().phase,'swing');
    actor.until((q,w)=>w.phase==='caught');
  }
});
test('a deliberate weak shot lands and physically travels back on the actual course profile before the next attempt',()=>{
  const r=run();
  r.go(S.tee);r.key('E');r.key('F');
  r.until(q=>q?.meter?.power>=.33&&!q.meter.green);r.key('E');
  r.until((q,w)=>w.phase==='miss');
  let left=r.g.world().ball,traveled=0;
  for(let i=0;i<120&&r.g.world().phase==='miss';i++){
    r.step(.048);const w=r.g.world(),p=w.ball;
    const d=Math.hypot(p.x-left.x,p.z-left.z);
    assert.ok(d<.215);traveled+=d;left=p;
    assert.ok(Math.abs(p.y-flat(p.x,p.z)-.043)<.011||w.phase==='aim');
  }
  assert.ok(traveled>1.32);assert.equal(r.g.world().phase,'aim');
  assert.equal(r.g.record().kind,null);assert.equal(r.g.takeLedger(),null);
  assert.ok(r.g.takeSounds().some(a=>a.kind==='grass'));
});
test('early signal and missed cart diverge at two real, well-separated loading places and lock out remote or repeated inputs',()=>{
  for(const early of [true,false]){
    const r=run(early?0:.8);r.shoot(!early,true);
    if(early){
      r.go(S.signal);const v=r.g.view();
      assert.equal(r.g.act({key:'E',at:v.at,serial:v.serial},far),false);
    }
    r.receive(early);
    r.go(early?S.repair:S.exhibit);r.key('E');
    const ledger=r.g.takeLedger();assert.equal(ledger.kind,early?'repair':'exhibit');
    assert.equal(ledger.seen,false);
    assert.equal(r.g.world().held,false);
    assert.ok(r.g.world().cart);
    let old=r.g.world().cart.distance,steps=0;
    while(r.g.world().cart&&steps++<330){
      r.step(.06);
      const cart=r.g.world().cart;
      if(!cart)break;
      assert.ok(cart.distance<=old+.00001);
      assert.ok(old-cart.distance<=.147);
      old=cart.distance;
    }
    assert.equal(r.g.world().cart,null);
    r.until((q,w)=>w.phase==='idle');
    r.step(.1,true);r.step(.1,false);assert.equal(r.g.world().phase,'idle');
    assert.equal(r.g.takeLedger(),null);
    r.go(far);r.go(early?S.repair:S.exhibit);
    assert.equal(r.g.world().phase,'revisit');
    assert.match(r.g.view().line,early?/月灯又亮/:/透明罩/);
    r.key('E');assert.deepEqual(r.g.takeLedger(),{...ledger,seen:true,rev:ledger.rev+1});
  }
});
test('the previous result survives reopening but is not replayed by a menu at the same location',()=>{
  const r=run(0,{v:1,rev:2,kind:'exhibit',seen:false});
  r.go(S.exhibit);assert.equal(r.g.view().phase,'revisit');
  assert.match(r.g.view().line,/透明罩/);
  r.key('E');const saved=r.g.takeLedger();
  const opened=run(0,saved);opened.go(S.exhibit);assert.equal(opened.g.view(),null);
  opened.go(S.tee);assert.match(opened.g.view().e,/借一颗软球/);
  assert.deepEqual(M.clean({v:1,reward:900,kind:['repair'],rev:9e11,seen:true}),{v:1,rev:0,kind:null,seen:false});
});
test('original two-hole/putter routes and round API do not share this case or its inputs',()=>{
  assert.ok(C.HOLES.length===2&&C.PRACTICE.id==='practice');
  assert.equal(Math.hypot(C.PRACTICE.start[0]-M.N.tee.x,C.PRACTICE.start[1]-M.N.tee.z)>8.5,true);
  assert.ok(Object.values(G).every(x=>x!==M.ID));
  const r=run();r.go(far);assert.equal(r.g.view(),null);
  assert.equal(r.g.act({key:'E',at:'tee',serial:1},far),false);
  r.go(S.tee);r.step(.1,true);assert.equal(r.g.view(),null);
});
