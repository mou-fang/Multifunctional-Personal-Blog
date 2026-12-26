"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const Lot=require("../js/city-shuttle-quay-game-lot"),Game=require("../js/city-shuttle-quay-game");
const Live=require("../js/city-shuttle-quay-live"),G=require("../js/city-shuttle-geometry");
const {X,Z,DESK,TARGETS}=Lot;
const tap=(g,key,p=DESK)=>g.action({at:Lot.ID,serial:g.view()?.serial,key},p);
function step(g,flags=0,dt=.025){
  g.update({p:DESK,minutes:720,dt,flags});
  const w=g.world();
  assert.ok(Math.abs(w.x-X)<=4.40001&&Math.abs(w.z-Z)<=3.20001);
  assert.ok(w.y>=.42999&&w.y<=2.18001);
  if(w.y<2.17999){
    const sites=[...TARGETS,{x:X,z:Z}];
    assert.ok(sites.some(p=>Math.hypot(w.x-p.x,w.z-p.z)<1e-5),"low claw moved horizontally");
  }
  return w;
}
function wait(g,phase){
  for(let i=0;i<240;i++){
    const w=step(g);
    if(w.phase===phase)return w;
  }
  assert.fail("did not reach "+phase);
}
function steer(g,p){
  for(let i=0,w=g.world();i<800;i++){
    const dx=p.x-w.x,dz=p.z-w.z;
    if(Math.hypot(dx,dz)<.3&&w.speed<.8)return w;
    w=step(g,(dx<-.16?4:dx>.16?8:0)|(dz<-.16?1:dz>.16?2:0));
  }
  assert.fail("could not reach "+p.name);
}
test("only the open, reachable booth accepts fresh input and releases it on either exit",()=>{
  const g=Game.create({reach:(p,q)=>p.x>=X-1&&q.z<DESK.z});
  for(const [minutes,p] of [[369,DESK],[1125,DESK],[720,{...DESK,x:X-1.2}],
    [720,{...DESK,y:DESK.y+3}],[720,{...DESK,z:Z+5}]]){
    g.update({minutes,p});assert.equal(tap(g,"E",p),false);
  }
  for(const side of [-1,1]){
    g.update({p:DESK,minutes:370});
    const serial=g.view().serial;
    assert.equal(tap(g,"F"),false);
    assert.equal(tap(g,"E"),true);
    assert.equal(g.action({at:Lot.ID,key:"F",serial},DESK),false);
    assert.ok(g.locked());
    g.update({minutes:720,p:{...DESK,x:X+side*3}});
    assert.equal(g.locked(),false);assert.equal(tap(g,"F"),false);
  }
  step(g);tap(g,"E");g.update({minutes:1125,p:DESK});
  assert.equal(g.locked(),false);assert.equal(g.view().e,undefined);
});
test("the three visible marks accept slow releases, retain earlier cargo on a miss and leave the booth",()=>{
  const g=Game.create();step(g);tap(g,"E");
  const fast=step(g,4,.15);
  assert.ok(fast.speed>3);
  assert.equal(step(g,8).phase,"return");
  assert.ok(wait(g,"calibrate").slow);
  const fine=step(g,4,.15);
  assert.ok(fine.speed>0&&fine.speed<1);
  for(let i=0;i<3;i++){
    assert.equal(steer(g,TARGETS[i]).ready,true);
    assert.ok(tap(g,"E"));
    assert.equal(wait(g,i<2?"calibrate":"carry").calibrated,i+1);
  }
  for(let i=0;i<3;i++){
    const over=steer(g,TARGETS[i]);
    assert.ok(over.held&&over.aligned&&!over.ready);
    assert.ok(tap(g,"E"));
    const reset=wait(g,"carry");
    assert.equal(reset.landed,i);assert.equal(reset.calibrated,3);
    assert.ok(reset.slow&&reset.held);assert.equal(reset.x,X);assert.equal(reset.z,Z);
    if(i===1){
      steer(g,TARGETS[2]);tap(g,"E");
      assert.equal(wait(g,"carry").landed,1);
    }
    assert.ok(steer(g,TARGETS[i]).ready);
    assert.ok(tap(g,"E"));
    const dropping=step(g,2,.25);
    assert.ok(dropping.held);assert.equal(dropping.phase,"drop");
    assert.equal(tap(g,"E"),false);
    assert.equal(wait(g,i<2?"carry":"done").landed,i+1);
  }
  const b=new G.Builder("test");
  Live.draw(b,[],g.world(),Game.camera(.52),true);
  assert.ok(b.objects.every(o=>o.values[17]===0));
  for(const [i,p] of TARGETS.entries()){
    const box=b.objects.find(o=>o.id.endsWith("/foam-"+i+"-case"));
    assert.equal(box.values[0],p.x);assert.equal(box.values[2],p.z);
    assert.ok(Math.abs(box.values[1]-box.values[4]-.43)<1e-6);
  }
  assert.ok(tap(g,"F"));assert.equal(g.locked(),false);
  assert.equal(tap(g,"F"),false);
  step(g);assert.equal(g.view().e,"再来一轮");
});
test("the production sight sweep clears the console lip on foot at both sides and in the centre",()=>{
  const fs=require("node:fs"),path=require("node:path");
  const {upload}=require("../scripts/city-shuttle-audit-physics.cjs");
  const asset=fs.readFileSync(require.resolve("../js/city-shuttle-engine-url"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const engine=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.resolve(__dirname,"..",asset)))).exports;
  const lot=new G.Builder(Lot.PREFIX);
  Lot.author(lot);upload(engine,lot.finish());
  const g=Game.create({reach:(a,b)=>engine.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98});
  for(const dx of [-.95,0,.95]){
    const p={x:X+dx,y:DESK.y,z:DESK.z+.105};
    g.update({p,minutes:440});
    assert.ok(tap(g,"E",p));assert.ok(g.locked());
    assert.ok(tap(g,"F",p));assert.ok(!g.locked());
  }
  for(const aspect of [.5,1,1.9]){
    const [x,y,z]=Game.camera(aspect);
    for(const pad of TARGETS)assert.ok(engine.static_camera_distance(x,y,z,pad.x,.95,pad.z)>.98);
  }
});
