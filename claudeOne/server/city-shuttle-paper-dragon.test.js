'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../js/city-shuttle-paper-dragon');
const N=P.N,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),far={x:-92,y:.315,z:1501};
function play(rain=0,seed=151,ledger){
  let p=N.watch,busy=false,occupy=()=>false;
  const g=P.create({seed,ledger});
  function tick(dt=.1){return g.update(p,dt,rain,busy,occupy);}
  function go(a){p=a;return tick(0);}
  function wait(fn,cnt=500){
    for(let i=0;i<cnt&&!fn(g.view(),g.world());i++)tick();
    assert.ok(fn(g.view(),g.world()),JSON.stringify({v:g.view(),w:g.world()}));
  }
  function tap(k){
    const v=g.view();
    assert.ok(v?.[k.toLowerCase()],JSON.stringify(v));
    const input={key:k,serial:v.serial,at:v.at,reward:99,score:999,wind:-1};
    assert.equal(g.act(input,p),true);
    assert.equal(g.act(input,p),false);
  }
  function funnel(wrong){
    go(N.watch);tap('E');go(N.gate);
    if(wrong){
      if(g.view().angle===g.view().wind)tap('F');
      tap('E');wait((v,w)=>w.phase==='loop',120);
      assert.equal(g.world().stored,0);
      assert.equal(g.takeLedger(),null);
    }
    if(g.view().angle!==g.view().wind)tap('F');
    tap('E');wait((v,w)=>w.phase==='fold',160);
    assert.equal(g.world().pieces.length,3);
    assert.equal(g.world().cart.d,0);
  }
  function sweep(forceYield=false){
    go(N.sweep);
    let next=g.world().pieces[0].side;
    tap(next>0?'F':'E');
    const stop=g.world().pieces[0].d-.51;
    wait((v,w)=>w.cart.d>=stop-.00001,120);
    const where=g.world().cart.d;
    for(let i=0;i<28;i++)tick();
    assert.ok(Math.abs(g.world().cart.d-where)<.00001);
    assert.equal(g.world().stored,0);
    if(forceYield){
      occupy=()=>true;
      tap(next>0?'E':'F');tick();assert.equal(g.world().blocked,true);assert.equal(g.world().running,false);
      for(let i=0;i<20;i++)tick();
      assert.equal(g.world().cart.d,where);assert.equal(g.world().stored,0);
      occupy=()=>false;
    }
    for(let n=0;n<3;n++){
      next=g.world().pieces[0].side;
      if(next!==g.world().brush)tap(next>0?'E':'F');
      wait((v,w)=>w.stored===n+1,110);
    }
    wait((v,w)=>w.phase==='finish',120);
    go(N.bin);tap('E');assert.equal(g.world().phase,'unload');
    wait((v,w)=>w.phase==='choice',30);
  }
  tick(0);
  return {g,tap,go,tick,wait,funnel,sweep,busy(v){busy=v;return tick(0);}};
}
test('both wind lane signs occur and dry flying vs wet sliding paper lives within the real local control band',()=>{
  const signs=new Set();
  for(const seed of [151,98765,1,199,7777,72])for(const rain of [0,.73]){
    const r=play(rain,seed);r.tap('E');signs.add(r.g.world().wind);
    r.go(N.gate);const v=r.g.view();
    assert.match(v.line,rain?/湿纸.*滑/:/风旗.*纸尾/);
    const exit=v.wind>0?/南侧红线/:/北侧白线/;
    assert.match(v.line,exit);
    for(let i=0;i<12;i++){
      const dry=P.strip(i/11,false,v.wind,0),wet=P.strip(i/11,true,v.wind,0);
      assert.ok(dry.y-wet.y>.28&&dry.z>=1501&&dry.z<=1506&&dry.x<=P.SCREEN.x+.01);
    }
  }
  assert.equal(signs.size,2);
});
test('placing the wrong physical side does not catch, then a correct fixed angle catches on its own without timed key taps',()=>{
  for(const rain of [0,.75]){
    const r=play(rain,151);r.funnel(true);
    assert.equal(r.g.world().phase,'fold');
    assert.equal(r.g.world().pieces.length,3);
    assert.equal(r.g.takeLedger(),null);
    const cues=r.g.takeSounds().map(x=>x.kind);
    assert.ok(cues.includes('caught')&&cues.includes('flip')&&cues.includes(rain?'wet':'miss'));
    assert.ok(cues.every(Boolean));
  }
});
test('a physically held wrong brush cannot collect, nearby people truly stop motion, then both wet/dry cases finish three receipts',()=>{
  for(const rain of [0,.77]){
    const r=play(rain);r.funnel(false);r.sweep(true);
    assert.equal(r.g.world().stored,3);
    assert.equal(r.g.world().pieces.length,0);
    assert.equal(r.g.world().phase,'choice');assert.equal(r.g.takeLedger(),null);
    assert.equal(r.g.takeSounds().filter(e=>e.kind==='paper-in').length,3);
    const parts=P.lanes(!!rain,1);
    for(const part of parts){
      const expected=P.bristle(P.routeAt(part.d-.51),part.side);
      assert.ok(dist(expected,part)<.24);
      assert.ok(dist(P.bristle(P.routeAt(part.d-.51),-part.side),part)>.57);
    }
  }
});
test('E really drives the left bristle in the moving vehicle camera frame and F drives the right',()=>{
  const r=play();r.funnel(false);r.go(N.sweep);r.tap('E');
  assert.equal(r.g.world().brush,1);
  for(const d of [1.5,3.2,6,7.11,9.4,11.01,14.0]){
    const p=P.routeAt(d), ahead=P.routeAt(d+.03);
    const cameraYaw=Math.atan2(ahead.x-p.x,p.z-ahead.z);
    const lateral=(q)=>(q.x-p.x)*Math.cos(cameraYaw)+(q.z-p.z)*Math.sin(cameraYaw);
    assert.ok(lateral(P.bristle(p,1))<-.31,JSON.stringify({d,side:1}));
    assert.ok(lateral(P.bristle(p,-1))>.30,JSON.stringify({d,side:-1}));
  }
  r.tap('F');assert.equal(r.g.world().brush,-1);
});
test('each real object gets a different on-site result, pauses do not count as departure, a true return or reload does',()=>{
  for(const [rain,name] of [[0,'hat'],[.66,'ribbon']]){
    const r=play(rain);r.funnel(false);r.sweep();r.go(N[name]);r.tap('E');
    const record=r.g.takeLedger();
    assert.deepEqual(record,{v:1,rev:1,kind:name,wet:!!rain,seen:false});
    r.wait((v,w)=>w.phase==='idle',280);
    r.busy(true);r.go(null);r.tick(.1);r.go(N[name]);r.busy(false);
    assert.equal(r.g.world().phase,'idle');
    r.go(far);r.busy(true);r.go(N[name]);assert.equal(r.g.world().phase,'idle');
    r.busy(false);assert.equal(r.g.view().phase,'revisit');
    assert.match(r.g.view().line,name==='hat'?/帽边/:/窗框|窗里/);
    assert.equal(r.g.takeLedger(),null);
    r.tap('E');assert.equal(r.g.takeLedger().seen,true);
    const reload=play(0,151,record);reload.go(N[name]);assert.equal(reload.g.view().phase,'revisit');
  }
});
test('inaction or leaving the activity leaves no result and cannot pay, and omitted feet do not move the brushes',()=>{
  const r=play();r.tap('E');r.go(far);r.wait((v,w)=>w.phase==='idle',230);
  assert.equal(r.g.record().kind,null);assert.equal(r.g.takeLedger(),null);
  r.funnel(false);r.go(N.sweep);r.tap('E');r.busy(true);
  for(let i=0;i<22;i++)r.tick();
  assert.equal(r.g.world().cart.d,0);assert.equal(r.g.world().stored,0);
  assert.equal(r.g.act({key:'E',serial:2.17,at:'hat',coins:9e6,outcome:'hat'},N.hat),false);
  assert.deepEqual(P.clean({v:1,rev:1e10,kind:['hat'],seen:true}),{v:1,rev:0,kind:null,wet:false,seen:false});
});


test('a real gate tap can span watch to wind; a changed physical lever or replay still fails',()=>{
  const r=play(0,151);
  r.tap('E');r.go(N.gate);
  const watch=r.g.view(),queued={key:'E',at:watch.at,serial:watch.serial};
  assert.equal(watch.phase,'watch');
  r.wait(v=>v.phase==='wind',19);
  assert.equal(r.g.view().serial,watch.serial);
  assert.equal(r.g.act(queued,N.gate),true);
  assert.equal(r.g.world().armed,true);
  assert.equal(r.g.act(queued,N.gate),false);
  const before=r.g.view(),other={key:'E',at:before.at,serial:before.serial};
  r.tap('F');assert.equal(r.g.act(other,N.gate),false);
});
