"use strict";
/* Headless, same WASM movement as the Worker. This suite loads only the new
   railway scenery; full-city seam checks belong to the integration run. */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const W=require("../js/city-shuttle-rail-world"),G=require("../js/city-shuttle-geometry"),E=require("../js/city-shuttle-rail-events");
const asset=fs.readFileSync(path.resolve(__dirname,"../js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const wasm=new WebAssembly.Module(fs.readFileSync(path.resolve(__dirname,"..",asset)));
const b=new G.Builder("underground-test");
W.author(b);
const packed=b.finish().packed;
function engine(){
  const e=new WebAssembly.Instance(wasm).exports;
  let count=0;
  for(let i=17;i<packed.length;i+=G.STRIDE)if(packed[i]>.5)count++;
  const ptr=e.scene_buffer(count),out=new Float32Array(e.memory.buffer,ptr,count*G.STRIDE);
  let j=0;
  for(let i=0;i<packed.length;i+=G.STRIDE)if(packed[i+17]>.5){
    out.set(packed.subarray(i,i+G.STRIDE),j);j+=G.STRIDE;
  }
  assert.ok(e.scene_commit(count)>0);return e;
}
const choices=[
  ["晶光包月","CBD 顶楼","工帮"],["斑点蛋","三趾泥印","猴王"],
  ["鹅主管","绿液","鹅嘴里"],["蓝条右袜","字是镜像","半截墙里"],["017"]
].flat();
function run(id,{seed=20180404,ledger,allowPortal=true}={}){
  const e=engine(),spawn=W.anchor(id,0),dt=1/60,frames=[];
  const place=p=>!!e.reset_player(p.x,p.y,p.z,p.yaw||0,p.pitch||0);
  assert.ok(place(spawn));
  let gates=[],view=null,time=0,walk=0,inputs=0,portal=0,landings=0;
  const game=E.create({seed,world:W,ledger,landing:p=>{
    assert.ok(Math.hypot(p.x-W.anchor(id,1).x,p.y-W.anchor(id,1).y,p.z-W.anchor(id,1).z)<.002);
    landings++;return place(p);
  },portal:key=>{assert.equal(key,"finance-promenade");portal++;return allowPortal;}});
  function feet(){
    const [x,y,z,yaw]=new Float32Array(e.memory.buffer,e.state_ptr(),8);
    return {x,y,z,yaw};
  }
  function tick(key=0,turn=0){
    const before=feet();
    e.player_tick(dt,key,turn,0);
    const player=feet();
    walk+=Math.hypot(player.x-before.x,player.z-before.z);
    view=game.tick(dt,{player});time+=dt;
    const scene=game.encounter();
    if(scene?.phase==="dash"){
      const dash=W.dash(scene);
      assert.ok(dash?.state?.length===8&&dash.state.every(Number.isFinite));
      assert.ok(scene.raceProgress>=0&&scene.raceProgress<=1);
      frames.push(dash.pose);gates.push(scene.gateCount);
    }
    return view;
  }
  function press(n){
    assert.ok(game.submit({action:n,token:view.token}),"refused "+n+": "+JSON.stringify(view));inputs++;return tick();
  }
  function walkTo(){
    // Follow only the in-game waypoint, never teleport to a quest position.
    for(let i=0;i<3000&&view?.phase==="walk";i++){
      const p=feet(),q=view.waypoint;
      const yaw=Math.atan2(q.x-p.x,p.z-q.z)-p.yaw;
      tick(17,Math.atan2(Math.sin(yaw),Math.cos(yaw))*60/1.7);
    }
    assert.notEqual(view?.phase,"walk","stuck "+JSON.stringify({id,at:feet(),view}));
  }
  function play(){
    const stage=view.stage;
    let pattern=[];
    for(let i=0;i<1700&&view?.stage===stage&&view.phase==="play";i++){
      const a=view.art,k=view.actionLabels;
      if(!a){press(k.findIndex(x=>choices.includes(x))+1);continue;}
      if(a.kind==="tune"){press(a.value===a.target?3:a.value>a.target?1:2);continue;}
      if(a.kind==="lights"){press(a.bits.indexOf(false)+1);continue;}
      if(a.kind==="beat"){if(a.ready)press(k.indexOf(a.label)+1);else tick();continue;}
      if(a.kind==="stills"){press(k.indexOf(a.labels[a.cursor])+1);continue;}
      if(a.kind==="pattern"){
        if(a.harmony){press(k.findIndex(x=>!a.labels.includes(x))+1);continue;}
        if(a.reveal){
          pattern=a.labels.slice();
          if(view.prompt.includes("倒序"))pattern.reverse();
          tick();
        }else{
          const n=k.indexOf(pattern.shift())+1;
          press(view.prompt.includes("左右互换")?4-n:n);
        }
        continue;
      }
      if(a.kind==="run"){
        if(k.length===1)press(1);
        else if(a.lane!==a.target)press(a.target);
        else tick();
        continue;
      }
      assert.fail("unhandled art "+a.kind);
    }
    assert.equal(view?.stage,stage+1,"failed "+JSON.stringify({id,stage,view}));
  }
  function until(step){
    tick();
    if(view?.mode==="offer")press(1);
    for(let i=0;i<5;i++){
      walkTo();
      if(view.stage===step)return;
      assert.equal(view.phase,"play");play();
    }
    assert.fail("missed step "+step);
  }
  function stats(){
    let ride=0;
    for(let i=1;i<frames.length;i++){
      const a=frames[i-1],p=frames[i];ride+=Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z);
    }
    return {id,walk:+walk.toFixed(1),inputs,ride:+ride.toFixed(1),landings,frames:frames.length,
      gates:[...new Set(gates)],time:+time.toFixed(1),portal};
  }
  return {tick,press,until,walkTo,play,game,feet,stats,get view(){return view;}};
}

function openDesk(id,seed){
  const s=run(id,{seed});s.until(2);s.play();
  assert.equal(s.view.phase,"walk");
  assert.equal(s.view.actionLabels.length,1);
  s.press(1);
  assert.equal(s.view.phase,"inspect");assert.equal(s.view.exitLabel,"放回");
  return s;
}
function wave(s){
  const done=a=>a.base.every((v,i)=>v+a.overlay[i]===4);
  assert.equal(s.view.art.kind,"wave");
  assert.equal(done(s.view.art),false);
  s.press(3);assert.match(s.view.detail,/杂音/);
  for(let i=0;i<10&&!done(s.view.art);i++)s.press(i===4?2:1);
  assert.ok(done(s.view.art));s.press(3);
  assert.deepEqual(s.view.actionLabels,["公开证词","匿名保留"]);
}
test("tape reconstruction: published testimony alternates with a real answering choir",()=>{
  const s=openDesk("lab",184);wave(s);s.press(1);
  assert.equal(s.view.phase,"walk");assert.match(s.view.detail,/接唱/);
  const ledger=s.game.takeLedger();
  assert.equal(ledger.decisions.lab,1);assert.equal(ledger.stubs,4);
  s.walkTo();
  let cohorts=0,own=0,active=false;
  for(let j=0;j<1000&&s.view.stage===3;j++){
    const a=s.view.art;
    if(a.kind==="chorus"){
      assert.deepEqual(s.view.actionLabels,[]);
      if(!active)cohorts++;active=true;
      s.tick();
    }else if(a.ready){active=false;s.press(s.view.actionLabels.indexOf(a.label)+1);own++;}
    else s.tick();
  }
  assert.equal(cohorts,3);assert.equal(own,4);
  assert.equal(s.view.stage,4);
  s.walkTo();assert.equal(s.view.art.shield,0);
  s.play();s.walkTo();s.press(2);
  assert.match(s.view.detail,/巨影的真名/);
  assert.equal(s.game.state().stubs,9);
  assert.equal(s.game.takeLedger().decisions,undefined,"next replay begins with a clean fork");
});
test("anonymous testimony survives a reload and catches a real missed gate, without extending 90 seconds",()=>{
  const s=openDesk("lab",400);wave(s);s.press(2);
  const ledger=s.game.takeLedger();
  assert.equal(ledger.decisions.lab,2);
  const again=run("lab",{ledger,seed:21});
  again.until(4);
  assert.equal(again.view.game,"float");assert.equal(again.view.art.shield,2);
  again.press(1);assert.equal(again.view.seconds,90);
  const a=again.view.art;
  again.press(a.target%3+1);
  for(let i=0;i<110&&again.view.art.shield===2;i++)again.tick();
  assert.equal(again.view.art.shield,1);
  assert.ok(again.view.seconds<89&&again.view.seconds>88);
  assert.equal(again.view.count,"1/8");
  assert.match(again.view.feedback,/鹅主管/);
  assert.equal(again.game.state().stubs,4);
});
test("optional evidence is local: 0 closes the tape, a stale answer at the next floor is refused",()=>{
  const s=openDesk("lab",981);
  s.press(0);assert.equal(s.view.phase,"walk");
  s.press(1);wave(s);
  const game=s.game,player=W.anchor("lab",3);
  assert.ok(game.submit({action:2,token:s.view.token}));
  const view=game.tick(.05,{player});
  assert.equal(view.game,"umbrella");
  assert.equal(game.takeLedger().decisions,undefined);
  assert.equal(game.state().stubs,4);
});
function splice(s){
  let moves=0;
  while(s.view.art?.kind==="splice"&&moves<7){
    const a=s.view.art.frames;
    const i=a.findIndex((n,i)=>n>a[i+1]);
    assert.ok(i>=0);s.press(i+1);moves++;
  }
  assert.ok(moves>=3&&moves<=6);
  assert.deepEqual(s.view.actionLabels,["保留画面","保留配乐"]);
}
test("404: four real film cuts, two materially different puzzles and four conclusions",()=>{
  const endings=new Set();
  for(const decision of [1,2])for(const n of [1,2]){
    const s=openDesk("ghost404",decision*100+n);splice(s);
    s.press(decision);s.walkTo();
    assert.equal(s.view.stage,3);
    assert.equal(s.view.art.kind,decision===1?"stills":"pattern");
    assert.equal(s.view.actionLabels.length,decision===1?3:0);
    if(decision===1){
      const wrong=s.view.actionLabels.findIndex(x=>x!==s.view.art.labels[0])+1;
      s.press(wrong);
      assert.equal(s.view.art.cursor,0);
      assert.ok(s.view.art.labels.every(x=>x!=="？"),"restored film stays visible");
    }
    s.play();s.walkTo();
    assert.equal(s.view.game,decision===1?"ghostBell":"ghostRide");
    if(decision===2)assert.deepEqual(s.view.actionLabels,["幽灵返航"]);
    s.play();s.walkTo();
    assert.equal(s.view.phase,"end");
    assert.ok(s.stats().ride>120);
    assert.deepEqual(s.stats().gates,[6]);
    s.press(n);
    assert.equal(s.view.mode,"result");
    endings.add(s.view.detail);
    assert.equal(s.game.state().stubs,9);
    assert.deepEqual(s.game.takeLedger().endings,["ghost404-"+n]);
  }
  assert.equal(endings.size,4);
});
function balance(s){
  assert.equal(s.view.art.kind,"power");
  for(let i=0;i<14&&s.view.art;i++){
    const u=s.view.art.units;
    assert.equal(u.reduce((x,y)=>x+y),12);
    const from=u.findIndex((x,i)=>x>4&&u[(i+1)%3]<=4);
    assert.ok(from>=0);s.press(from+1);
  }
  assert.deepEqual(s.view.actionLabels,["装在镜台","装在矿车"]);
}
test("crystal energy never appears from an empty meter; the restored mirror turns alone",()=>{
  const s=openDesk("crystal",501);
  const n=s.view.art.units.indexOf(1)+1;
  s.press(n);const before=s.view.art.units;
  s.press(n);assert.deepEqual(s.view.art.units,before);
  balance(s);s.press(1);s.walkTo();
  assert.deepEqual(s.view.actionLabels,["左镜","中镜","右镜"]);
  // Flip a member of the old coupled pair and observe the other two.
  let bits=s.view.art.bits.slice();
  const at=bits[0]||bits.filter(x=>!x).length>1?0:1;
  bits[at]=!bits[at];s.press(at+1);assert.deepEqual(s.view.art.bits,bits);
  s.play();s.walkTo();s.play();s.walkTo();s.press(2);
  assert.match(s.view.detail,/夜班灯/);assert.equal(s.game.state().stubs,9);
});
test("mounting the lamp on the cart queues one real turn; cancelling and replacing cannot move this ring",()=>{
  const s=openDesk("crystal",913);balance(s);s.press(2);s.walkTo();
  assert.equal(s.view.actionLabels[0],"左+中");
  s.play();s.walkTo();s.press(1);
  const a=s.view.art;
  assert.notEqual(a.target,a.next);
  if(a.lane!==a.target)s.press(a.target);
  s.press(a.next);
  assert.equal(s.view.art.lane,a.target);
  assert.equal(s.view.art.queued,a.next);
  s.press(a.target);assert.equal(s.view.art.queued,0);
  s.press(a.next);
  for(let i=0;i<140&&s.view.count==="0/7";i++)s.tick();
  assert.equal(s.view.count,"1/7");
  assert.equal(s.view.art.lane,a.next);
  assert.equal(s.view.art.queued,0);
  s.play();s.walkTo();s.press(1);
  assert.match(s.view.detail,/末班车/);assert.equal(s.game.state().stubs,9);
});
function fruit(s,lose=false){
  assert.equal(s.view.art.kind,"fruit");
  if(lose){
    const total=s.view.art.total;
    for(let i=0;i<4;i++){s.press(total%4===1?2:1);if(s.view.art.left===total)break;}
    assert.match(s.view.detail,/猴王赢了/);
  }
  for(let i=0;i<4&&s.view.art;i++){
    const n=s.view.art.left%4;
    assert.ok(n>=1&&n<=s.view.actionLabels.length);
    s.press(n);
  }
  assert.deepEqual(s.view.actionLabels,["分给合唱团","喂给小蓝"]);
}
test("jungle: take-away challenge can be lost, retried and won for a live call-and-response",()=>{
  const s=openDesk("jungle",130);
  fruit(s,true);s.press(1);s.walkTo();
  const missing=()=>s.view.actionLabels.findIndex(k=>!s.view.art.labels.includes(k))+1;
  assert.ok(s.view.art.harmony);
  s.press(missing());s.press(missing()%3+1);
  assert.equal(s.view.count,"1/5","the chorus misses a note without restarting the song");
  s.play();s.walkTo();s.play();s.walkTo();s.press(2);
  assert.match(s.view.detail,/和声/);assert.equal(s.game.state().stubs,9);
});
test("raptor: two real detours earn a replacement jump; the same ring cannot give two berries",()=>{
  const s=openDesk("jungle",890);fruit(s);s.press(2);s.walkTo();
  assert.equal(s.view.art.reveal,true);
  s.play();s.walkTo();s.press(1);
  const pick=()=>{
    const a=s.view.art;
    assert.notEqual(a.fruit,a.target);
    s.press(a.fruit);assert.equal(s.view.art.fruit,0);
    s.press(a.fruit);assert.equal(s.view.art.fruit,0);
  };
  const waitNext=()=>{
    const n=s.view.count;for(let i=0;i<120&&s.view.count===n;i++)s.tick();
  };
  pick();
  assert.equal(s.view.art.shield,0);assert.equal(s.view.art.collected,1);
  s.press(s.view.art.target);waitNext();
  assert.equal(s.view.count,"1/8");
  pick();assert.equal(s.view.art.shield,1);assert.equal(s.view.art.collected,0);
  waitNext();
  assert.equal(s.view.count,"2/8");assert.equal(s.view.art.shield,0);
  assert.match(s.view.feedback,/补了一跳/);
  s.play();s.walkTo();s.press(1);
  assert.match(s.view.detail,/种子/);assert.equal(s.game.state().stubs,9);
});
test("going back to investigate after starting the third stop updates that same unfinished encounter",()=>{
  for(const [id,solve] of [["crystal",balance],["jungle",fruit],["ghost404",splice],["lab",wave]]){
    const s=run(id,{seed:241});s.until(3);
    const game=s.game;
    // Backtracking is a state-level replay of the authored waypoints.
    const walk=(from,to)=>{
      for(const player of W.route(id,from,to))game.tick(.05,{player});
      return game.snapshot();
    };
    if(id==="ghost404"){
      const first=s.view.art.labels[0];
      game.tick(4,{player:s.feet()});
      s.press(3-game.snapshot().actionLabels.indexOf(first));
      assert.equal(s.view.count,"1/5");
    }
    const desk={
      get view(){return game.snapshot();},
      press(n){
        assert.ok(game.submit({action:n,token:this.view.token}));
        game.tick(.05,{player:W.anchor(id,2)});
      }
    };
    assert.equal(walk(3,2).actionLabels.length,1);
    desk.press(1);solve(desk);desk.press(1);
    const retry=walk(2,3);
    assert.equal(retry.phase,"play");
    if(id==="crystal")assert.equal(retry.actionLabels[0],"左镜");
    if(id==="jungle")assert.equal(retry.art.harmony,true);
    if(id==="ghost404"){
      assert.equal(retry.art.kind,"stills");
      assert.equal(retry.art.cursor,1,"solved notes are preserved");
    }
    if(id==="lab")assert.match(retry.prompt,/轮到你/);
  }
});
for(const id of E.quests)test("station → four interactive locations → real return to "+id,t=>{
  const s=run(id);s.until(5);
  assert.equal(s.view.phase,"end");
  assert.ok(s.stats().walk>80);
  if(id!=="magma"){
    assert.equal(s.stats().landings,1);
    assert.ok(s.stats().ride>120);
    assert.equal(s.stats().frames>400,true);
    assert.deepEqual(s.stats().gates,[{crystal:7,jungle:8,lab:8,ghost404:6}[id]]);
  }else assert.equal(s.game.encounter().gateOpen,true);
  s.press(2);
  assert.equal(s.view.mode,"result");
  assert.equal(s.game.state().stubs,9);
  assert.ok(s.game.state().gear.includes(id));
  const ledger=s.game.takeLedger();assert.equal(s.game.takeLedger(),null);
  assert.deepEqual(ledger.endings,[id+"-2"]);
  const next=run(id,{ledger,seed:93});next.until(5);next.press(2);
  assert.equal(next.game.state().stubs,9,"no farming repeated endings");
  t.diagnostic(JSON.stringify(s.stats()));
});
test("the 90 second evacuation expires at the checkpoint; a failed portal is never paid",()=>{
  const s=run("lab",{allowPortal:false});
  s.until(4);s.press(1);
  assert.equal(s.view.seconds,90);
  for(let i=0;i<5399;i++)s.tick();
  assert.ok(s.view.seconds>0&&s.view.seconds<.02);
  s.tick();
  assert.equal(s.view.seconds,null);assert.equal(s.view.game,"float");assert.equal(s.view.actionLabels.length,1);
  s.play();s.walkTo();assert.equal(s.view.phase,"end");
  s.press(1);assert.match(s.view.detail,/被挡/);assert.equal(s.stats().portal,1);
  assert.equal(s.game.state().stubs,4);assert.equal(s.game.state().endings.length,0);
  s.press(2);assert.equal(s.game.state().stubs,9);
});
test("leaving an encounter persists a checkpoint; next visit re-traces all stairs to that site",()=>{
  const s=run("ghost404");s.until(3);s.press(0);
  const ledger=s.game.takeLedger();
  assert.equal(ledger.checkpoints.ghost404,3);
  const next=run("ghost404",{ledger});next.until(3);
  assert.equal(next.view.game,"glitch");
  assert.ok(next.stats().walk>82);
});
test("invalid ticket books and inaccessible floors cannot create rewards or consume an answer",()=>{
  const a=E.create({world:W,ledger:{v:1,revision:1,stubs:-50,gear:["save"],endings:["lab-2"]}});
  assert.equal(a.state().stubs,4);assert.deepEqual(a.state().gear,[]);
  const p=W.anchor("lab",0),v=a.tick(.1,{player:p});
  assert.ok(a.submit({action:1,token:v.token}));
  a.tick(.1,{player:{...p,y:p.y+8}});
  assert.equal(a.state().quest,null);
  assert.equal(a.takeLedger(),null);
});

test("fountain uses the accepted landing pose, 2.1 seconds of water audio and one skippable camera arc",()=>{
  const origin={x:1110,y:.374,z:-388,yaw:-1.2,pitch:-.043};
  for(const reducedMotion of [false,true]){
    const s=run("lab",{allowPortal:origin});
    s.until(5);s.press(1);
    const game=s.game,pose=game.encounter();
    assert.equal(pose.phase,"fountain");
    assert.deepEqual(pose.origin,origin);
    assert.equal(pose.progress,0);
    const result=game.snapshot();
    assert.equal(result.exitLabel,"跳过");
    const camera=()=>W.fountain(game.encounter());
    const first=camera();
    assert.ok(first?.rider);
    for(let i=1;i<21;i++){
      game.tick(.1,{player:origin,reducedMotion});
      const frame=camera();
      assert.ok(frame.state.every(Number.isFinite));assert.equal(game.encounter().reducedMotion,reducedMotion);
      assert.equal(game.bed(frame.state)?.kind,"water");
      if(i===8){assert.ok(frame.pose.y-origin.y>8);assert.equal(frame.rider,true);}
      if(i===19)assert.equal(frame.rider,false);
    }
    if(reducedMotion){
      assert.ok(game.submit({token:result.token,action:0}));
      game.tick(.01,{player:origin,reducedMotion});
      assert.equal(game.snapshot().exitLabel,"收起");
      assert.equal(game.submit({token:result.token,action:0}),false);
      assert.ok(game.submit({token:game.snapshot().token,action:0}));
      game.tick(.01,{player:origin,reducedMotion});
      assert.equal(game.snapshot(),null);
    }else{
      game.tick(.11,{player:origin});
      assert.equal(game.snapshot().exitLabel,"收起");
    }
    assert.equal(game.encounter(),null);assert.equal(game.bed([0,0,0]),null);
    assert.equal(game.state().stubs,9);assert.deepEqual(game.state().endings,["lab-1"]);
  }
});
test("invalid fountain origin is not accepted as a completed trip",()=>{
  const s=run("lab",{allowPortal:{x:9,y:0,z:1,pitch:Infinity,yaw:0}});
  s.until(5);s.press(1);
  assert.match(s.view.detail,/被挡/);assert.equal(s.game.state().stubs,4);
  assert.equal(s.game.encounter().phase,"end");
  s.press(2);assert.equal(s.game.encounter(),null);
});
