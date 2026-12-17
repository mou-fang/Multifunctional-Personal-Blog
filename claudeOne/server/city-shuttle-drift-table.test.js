"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),Scene=require("../js/city-shuttle-scene");
const L=require("../js/city-shuttle-drift-table-lot"),M=require("../js/city-shuttle-drift-table");
const Sail=require("../js/city-shuttle-sail-light-lot"),C=require("../scripts/city-shuttle-clearance.cjs");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder(L.PREFIX),authored=L.author(b);
const {packed}=Scene.buildPacket();
const scene=Scene.build(),site=scene.sites.find(q=>q.id===authored.id),s=Scene.STRIDE;
const exact=new Map();
for(let k=site.start;k<site.start+site.count;k++){
  const o=scene.objects[k],v=packed.subarray(k*s,k*s+s);
  assert.equal(o.owner,site.id);
  assert.deepEqual([...v],o.values.map(Math.fround));exact.set(o.id,v);
}
const e=loadPhysics({packed}),pos=(x,z)=>({x,y:L.Y,z});
const floor=(x,z)=>e.floor_height(x,z,L.Y+.57,.93);
const clear=(x,z,y=floor(x,z),r=.28)=>Math.abs(y-L.Y)<.041&&[.31,.73,1.15,1.52].every(h=>e.static_space_clear(x,y+h,z,r));
const point=a=>a.map(([x,z])=>pos(x,z));
const rectOverlap=(a,b)=>!(a[2]<b[0]-.001||b[2]<a[0]-.001||a[3]<b[1]-.001||b[3]<a[1]-.001);
function lap(seq){
  const points=seq.concat(seq.slice(0,-1).reverse()),p=points[0],state=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  assert.equal(e.reset_player(p.x,p.y,p.z,0,0),1);
  let travel=0,steps=0,maxRise=0;
  for(const q of points.slice(1))for(let i=0;;i++){
    const a=[...state],d=Math.hypot(q.x-a[0],q.z-a[2]);
    if(d<.063)break;
    assert.ok(i<4700,["standing block",q.x,q.z,a.slice(0,4),d].join(","));
    const u=Math.atan2(q.x-a[0],a[2]-q.z)-a[3];
    e.player_tick(1/60,1,Math.atan2(Math.sin(u),Math.cos(u))*60/1.7,0);
    const step=Math.hypot(state[0]-a[0],state[2]-a[2]);
    maxRise=Math.max(maxRise,Math.abs(a[1]-state[1]));
    assert.ok(step<.12);
    travel+=step;steps++;
  }
  return {steps,travel,maxRise};
}

test("the two narrow shoreside working edges have real low fixings, honest old floor and zero projection in the public strip",t=>{
  assert.equal(exact.size,b.objects.length);
  assert.equal(Scene.PLAYER_SPAWNS.at(-1),Sail.SPAWN);
  assert.ok(packed.length/26<460000);
  let lowest=Infinity,highest=0,bodyN=0;
  for(const o of b.objects){
    const q=exact.get(o.id),a=C.envelope(q);
    assert.ok(q&&C.inside(C.expand(L.BOUNDS,.007),a)&&a[5]<L.MAX_Y,[o.id,...a]);
    if(rectOverlap(a,L.PASSAGE)){
      assert.ok(a[5]<L.Y+.041&&q[17]!==1&&o.id.includes("lane-mark"),[o.id,...a]);
    }
    if(q[17]===1&&a[4]<L.Y+1.81){
      bodyN++;
      const d=a[2]<L.PASSAGE[0]?L.PASSAGE[0]-a[2]:a[0]-L.PASSAGE[2];
      assert.ok(d>.278,[o.id,d]);
      lowest=Math.min(lowest,d);
    }
    highest=Math.max(highest,a[5]);
  }
  const bare=packed.slice(),checked=new Set();
  for(let i=site.start;i<site.start+site.count;i++)bare[i*s+17]=0;
  const o=loadPhysics({packed:bare});
  for(const g of authored.streetObjects)for(const id of g.instanceRefs){
    const v=exact.get(id),height=o.floor_height(v[0],v[2],.75,1.03);
    assert.ok(v&&!checked.has(id)&&Math.abs(height-L.Y)<.003&&o.floor_material(v[0],v[2],.75,1.03)===2,[id,height]);
    checked.add(id);
  }
  t.diagnostic(JSON.stringify({rows:site.count,registered:authored.streetObjects.length,slots:checked.size,highest,solidShoulderCount:bodyN,minClearToPublicLane:lowest}));
});

test("original north entrance, sea-side lane, chair and actual table surface remain usable in both directions",t=>{
  let n=0,table=0;
  for(let z=L.BOUNDS[1]+.08;z<L.BOUNDS[3]-.06;z+=.29)for(let x=L.PASSAGE[0];x<=L.PASSAGE[2]+.001;x+=.25){
    assert.ok(clear(x,z),[x,z,floor(x,z)]);n++;
  }
  const q=L.TABLE;
  for(const u of [-.598,-.38,0,.38,.598])for(let v=.18;v<q.length-.04;v+=.07){
    const pt=L.at(u,v),f=e.floor_height(pt.x,pt.z,pt.y+.20,.94);
    assert.ok(Math.abs(f-q.top)<.013,[u,v,f]);
    table++;
  }
  for(const spot of [L.DESK,L.TEA,L.SPECTATE,...L.QUEUE])assert.ok(clear(spot.x,spot.z),[spot.id,spot.x,spot.z]);
  const old=[Sail.SPAWN,...point(L.WALK)],sea=[L.DESK,pos(2802.9,L.DESK.z),
    pos(2802.9,-1442.8),pos(2789,-1442.8),pos(2789,-1358)];
  const routes=[old,sea].map(lap);
  assert.ok(routes.every(q=>q.maxRise<.015));
  t.diagnostic(JSON.stringify({lanePoints:n,tablePoints:table,routes}));
});

const TABLE_END=()=>L.TABLE.length+.145*.5;
test("actual puck separation, movement, drop well and the entire trailing edge of a signed marker determine score",t=>{
  const a=M.stamp("you",0,0,1,0,4.20),b=M.stamp("rival",1,0,2.9,0,0),rows=[a,b];
  let impacts=0,most=0;
  for(let i=0;i<1200;i++){impacts+=M.integrate(rows,.799,1/150);most=Math.max(most,b.v);}
  assert.ok(impacts>=1&&most>6.0&&a.hit>0&&b.hit>0);
  const side=M.stamp("you",0,.12,1,1.7,2.0);
  let banks=0;
  for(let i=0;i<1100;i++){banks+=M.integrate([side],.799,1/150);assert.ok(Math.abs(side.u)<=M.EDGE+.001);}
  assert.ok(banks>=1);
  const fast=M.stamp("you",0,0,.45,0,5.17);
  for(let i=0;i<1000;i++)M.integrate([fast],.655,1/150);
  assert.ok(fast.lost&&fast.drop>0&&Math.abs(fast.v-L.TABLE.length-L.TABLE.sink)<.001);
  assert.equal(M.tally([fast]).you,0);
  assert.ok(fast.v-M.R>TABLE_END(),"the whole round edge must clear the original support trough");
  const cup=L.at(fast.u,fast.v),tray=e.floor_height(cup.x,cup.z,cup.y+.19,.92);
  assert.ok(Math.abs(tray-L.TABLE.trayTop)<.008,[tray,L.TABLE.trayTop]);
  const edge=M.stamp("you",0,0,L.BANDS[1]+M.R-.001,0,0);
  assert.equal(M.tally([edge]).you,1);
  edge.v+=.002;assert.equal(M.tally([edge]).you,2);
  t.diagnostic(JSON.stringify({impacts,most,banks,drop:fast.drop}));
});

test("three shots each across both climate/clock shifts, actual opponent drive and late/replayed tokens",t=>{
  const input=(g,v,key,p)=>g.action({id:L.ID,at:v.at,serial:v.serial,key,forge:30,score:"1000000"},p);
  let clicks=0,stale=0,min=9,max=0,orangeWin=0,blueWin=0,drawn=0;
  for(let seed=0;seed<18;seed++)for(const night of [false,true])for(const rain of [0,.92]){
    const clock={minutes:night?1265:732,rain},p=L.DESK;
    const g=M.create({seed,reach:(a,q)=>e.static_camera_distance(a.x,a.y,a.z,q.x,q.y,q.z)>.98});
    let now=g.update({...clock,p});
    assert.equal(now.phase,"idle");
    function press(key){
      assert.ok(!input(g,now,key,{...p,z:p.z+3}));
      assert.ok(!input(g,{...now,serial:now.serial-1},key,p));
      assert.ok(input(g,now,key,p));
      assert.ok(!input(g,now,key,p));clicks++;stale+=3;
      now=g.view();
    }
    press("E");assert.equal(now.phase,"lineup");
    for(let i=0;i<3;i++){
      const dt=seed%2?.0167:.100;
      for(let a=0;a<(seed+i)%5;a++)press("E");
      const delay=(seed%5)*.039+i*.013+.095;
      for(let a=0;a<Math.ceil(delay/dt);a++)now=g.update({...clock,p,dt});
      press("F");assert.equal(now.phase,"you");
      for(let j=0;j<1150&&now.phase!==(i===2?"done":"lineup");j++){
        const before=g.snapshot();
        now=g.update({...clock,p,dt});
        assert.equal(now.at,"desk");
        for(const last of before.board)if(last.lost&&last.drop<.54&&["other","lineup","done"].includes(before.phase)){
          assert.ok(g.snapshot().board[last.id].drop>last.drop,"a sunk slip cannot freeze at a turn change");
        }
      }
      assert.equal(now.phase,i===2?"done":"lineup",JSON.stringify(g.snapshot()));
    }
    const board=g.snapshot().board,actual=M.tally(board),score=g.snapshot().score;
    assert.equal(board.filter(q=>q.side==="you").length,3);
    assert.equal(board.filter(q=>q.side==="rival").length,3);
    assert.deepEqual(actual,score);
    assert.ok(board.every(p=>p.lost||Math.abs(p.u)<=M.EDGE+.001&&p.v<=L.TABLE.length));
    min=Math.min(min,score.you);max=Math.max(max,score.you);
    if(score.you>score.rival)orangeWin++;else if(score.you<score.rival)blueWin++;else drawn++;
  }
  assert.ok(min<max&&orangeWin>0&&blueWin>0&&drawn>0,[min,max,orangeWin,blueWin,drawn]);
  t.diagnostic(JSON.stringify({clicks,stale,min,max,orangeWin,blueWin,drawn}));
});

const Live=require("../js/city-shuttle-drift-table-live");
test("every piece connects to the apron or table, including the low roof legs and fixed scoreboard",()=>{
  const rs=Array.from(exact.values()).map(C.envelope),ids=Array.from(exact.keys());
  let loose=rs.map((_,i)=>i).filter(i=>rs[i][4]>.362);
  const set=new Set(rs.map((_,i)=>i).filter(i=>rs[i][4]<=.362));
  for(const i of set)loose=loose.filter(j=>{
    const d=Math.hypot(...[[0,2],[1,3],[4,5]].map(([a,b])=>Math.max(0,rs[i][a]-rs[j][b],rs[j][a]-rs[i][b])));
    if(d>.0045)return true;
    set.add(j);return false;
  });
  assert.deepEqual(loose.map(i=>ids[i]),[]);
});
test("the real night/day cast reaches the table and tea locations without crossing a fixture, and real lit pucks are on deck",t=>{
  const local=Live.create(),observer=L.DESK,known=new Map(),dwell={},moves={};
  let seen=0,peak=0,peopleSeconds=0,workSeconds=0;
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,.99),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  for(let i=1;i<=2520;i++){
    const t=i*.08,sh=M.surface(i>=850?1260:750,i>=1730?.90:0);
    local.update(.08,t,sh,i<=250?observer:null,hooks);
    const people=local.poses(),ids=new Set();peak=Math.max(peak,people.length);
    for(const q of people){
      ids.add(q.id);peopleSeconds+=.08;
      assert.ok(clear(q.x,q.z,q.y,.246),[q.id,q.x,q.y,q.z]);
      if(q.working){dwell[q.id]=(dwell[q.id]||0)+.08;workSeconds+=.08;}
      const last=known.get(q.id);
      if(last&&last.mode==="walk"&&q.mode==="walk"){
        const dx=q.x-last.x,dz=q.z-last.z,speed=Math.hypot(dx,dz);
        assert.ok(speed<.088);
        if(speed>.002){
          const d=(dx*Math.sin(q.yaw)+dz*Math.cos(q.yaw))/speed;
          assert.ok(d>.46,[q.id,d]);
          moves[q.id]=(moves[q.id]||0)+.08;
        }
      }
      known.set(q.id,q);seen++;
    }
    for(const id of known.keys())if(!ids.has(id))known.delete(id);
  }
  assert.deepEqual(Live.CAST.filter(q=>!(dwell[q.id]>4&&moves[q.id]>2)).map(q=>q.id),[],JSON.stringify({dwell,moves}));
  assert.equal(peak,7);
  const real=M.create(),q={p:L.DESK,minutes:1260,rain:.83};
  const tick=()=>real.update({...q,dt:.1});
  const press=key=>{const f=real.view();assert.ok(real.action({id:f.id,key,at:f.at,serial:f.serial},q.p));};
  real.update(q);press("E");for(let i=0;i<5;i++)tick();press("F");
  const builder=new G.Builder(Live.LIVE),audio=[];
  Live.draw(builder,audio,real,local,[2802.7,2,-1418],false);
  assert.ok(audio.some(q=>q.id==="shift-table-send")&&audio.some(q=>q.id==="shift-table-eaves"));
  const puck=builder.objects.find(o=>o.id.endsWith("/puck-0"));
  assert.ok(puck&&Math.abs(C.envelope(puck.values)[4]-L.TABLE.top)<.0001);
  // Animated strips, lamps and people stay in the measured working height;
  // the unanchored transparent drops themselves aren't catalogued as props.
  const fixed=builder.objects.filter(o=>o.id.includes("table-pieces"));
  assert.ok(fixed.every(o=>C.envelope(o.values)[5]<L.MAX_Y));
  t.diagnostic(JSON.stringify({seen,peak,peopleSeconds,workSeconds,dwell,moves}));
});

test("a drop continues into the real tray even while the opponent prepares the next shot",t=>{
  const p=L.DESK,w={p,minutes:1360,rain:1},g=M.create({seed:3});
  let f=g.update(w),checks=0;
  const press=k=>{
    assert.ok(g.action({id:f.id,at:f.at,serial:f.serial,key:k},p));f=g.view();
  };
  const step=dt=>{
    const prior=g.snapshot();
    f=g.update({...w,dt});
    if(!["you","rival"].includes(prior.phase))for(const q of prior.board){
      if(!q.lost||q.drop>=.54)continue;
      const current=g.snapshot().board[q.id];
      assert.ok(current.drop>q.drop&&current.v>=q.v,JSON.stringify({prior,current}));
      checks++;
    }
  };
  press("E");
  for(let turn=0;turn<3;turn++){
    for(let j=0;j<(3+2*turn)%5;j++)press("E");
    for(let j=0;j<3+(3*turn+3)%11;j++)step(.044);
    press("F");
    for(let i=0;i<294&&f.phase!==(turn===2?"done":"lineup");i++)step(.08);
    assert.equal(f.phase,turn===2?"done":"lineup");
  }
  for(let i=0;i<10;i++)step(.08);
  assert.ok(checks>4,checks);
  t.diagnostic(JSON.stringify({interTurnFallFrames:checks,result:f.score}));
});
