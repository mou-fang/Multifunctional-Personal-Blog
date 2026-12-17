"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const P=require("../js/city-shuttle-shift-parking"),L=require("../js/city-shuttle-shift-parking-lot"),
  Live=require("../js/city-shuttle-shift-parking-live"),G=require("../js/city-shuttle-geometry");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder(P.PREFIX);
b.site("old","existing market paving and north footway",0,0,"",()=>{
  b.part("asphalt",2154,.18,-894,107,.36,53,"asphalt",{material:2});
  b.part("oldwalk",2154,.385,-873.5,110,.05,3.90,"asphalt",{material:24});
});
L.author(b);
const e=loadPhysics(b.finish()),hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
test("the six bays' visitors complete actual supported approaches, waits, claims and exits without stacking",t=>{
  let contexts=0,checked=0,moves=0,claimed=0,departures=0,min=Infinity,spent=0;
  const dt=.07;
  for(const weather of ["day","day-rain","night","night-rain"]){
    const late=weather.startsWith("night");
    for(const first of P.BAYS)for(const second of P.BAYS.filter(q=>q.id!==first.id)){
      const cast=Live.create(),game={weather,crew:"porter",assignments:[]},seen=new Map(),before=new Map(),holding=new Map();
      contexts++;
      for(let i=0;i<2600;i++){
        if(i===650){game.crew="";game.assignments=[{crew:"porter",bay:first.id},{crew:"sorter",bay:second.id}];}
        cast.update(dt,i*dt,game,P.BOARD,hooks);
        const persons=cast.actors();
        for(const q of persons){
          const a=before.get(q.id);
          assert.ok(Math.abs(q.y-hooks.ground(q.x,q.z,P.Y+.73))<.00005,[q.id,q.y]);
          assert.ok([.34,.68,1.08,1.51].every(h=>hooks.clear(q.x,q.y+h,q.z,.256)),q.id);checked++;
          if(a&&a.i===i-1){
            const d=gap(q,a);
            assert.ok(d<.09,[q.id,i,d]);
            if(d>.005&&q.mode==="walk"){
              const hx=(q.x-a.x)/d,hz=(q.z-a.z)/d;
              assert.ok(hx*Math.sin(q.yaw)+hz*Math.cos(q.yaw)>.965,[q.id,i,q.x,q.z]);
              moves++;
            }
          }
          for(const other of persons)if(other.id!==q.id){
            const d=gap(q,other);min=Math.min(min,d);
            assert.ok(d>=.649,[q.id,other.id,q.x,q.z,other.x,other.z,d]);
          }
          if(q.state==="waiting"||q.state==="claimed"){
            const prev=holding.get(q.id);
            if(!prev||prev.state!==q.state||prev.i!==i-1)holding.set(q.id,{state:q.state,i,x:q.x,z:q.z,y:q.y});
            else{
              assert.ok(gap(prev,q)<.016&&Math.abs(prev.y-q.y)<.001);
              prev.i=i;
            }
            if(q.held>=3)spent+=dt;
          }
          const kinds=seen.get(q.id)||new Map();
          kinds.set(q.state,(kinds.get(q.state)||0)+1);seen.set(q.id,kinds);
          before.set(q.id,{...q,i});
        }
      }
      for(const id of ["porter","sorter","quiet-watcher",...(late?["late-queue"]:[])]){
        const states=seen.get(id),row=cast.journeys().find(q=>q.id===id);
        assert.ok(states?.get("waiting")>=3/dt&&row.departures>=1,JSON.stringify([weather,first.id,second.id,id,row,[...states||[]],cast.actors()]));
        if(["porter","sorter"].includes(id))assert.ok(states.get("claimed")>=3/dt&&row.claims===1,[weather,first.id,second.id,id,row]);
        departures+=row.departures;claimed+=row.claims;
      }
    }
  }
  t.diagnostic(JSON.stringify({contexts,checked,moves,departures,claimed,min,creditedLocalActorSeconds:spent}));
});
test("a checked physical bay puts a discrete marker on only that bay and sends one audio event",()=>{
  const cast=Live.create(),group=new G.Builder("test"),state={weather:"night",assignments:[{crew:"porter",bay:"w2"}]};
  let waiting=true;
  const game={snapshot:()=>state,takeReceipt:()=>waiting?(waiting=false,{serial:12,phase:"search",mark:"w2"}):null};
  const sounds=[],eye=[P.BOARD.x,P.ISLAND+1.62,P.BOARD.z];
  Live.draw(group,sounds,game,cast,eye,false);
  const s=group.finish(),marks=s.objects.filter(q=>q.id.includes("signed-mark"));
  assert.deepEqual(marks.map(m=>m.id.split("/").at(-1)),["signed-mark-w2"]);
  assert.equal(sounds.length,1);assert.equal(sounds[0].event,12);
  Live.draw(new G.Builder("test"),sounds,game,cast,eye,true);assert.equal(sounds.length,1);
});

test("marked meeting feet and a player occupying the old target never stop a worker from reaching a speaking spot",t=>{
  const squares=[[2146.69,-886.03],[2161.34,-904.90]];
  let cases=0,furthest=0,latest=0;
  for(const weather of ["day","day-rain","night","night-rain"]){
    const late=weather.startsWith("night"),minutes=late?1274:810,rain=weather.endsWith("rain")?.82:0;
    for(const occupant of ["marker","old-pointer","actual-feet"]){
      const g=P.create({canReach:(a,b)=>e.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98}),
        cast=Live.create(),dt=.073,
        click=(q,key,p)=>g.action({id:q.id,at:q.at,serial:q.serial,key},p);
      let q=g.update({p:P.BOARD,dt,minutes,rain,crew:[]});
      assert.ok(click(q,"E",P.BOARD));
      for(let party=0;party<2;party++){
        const w=g.snapshot(),who=P.CREW.find(c=>c.id===w.crew),index=P.CREW.indexOf(who);
        const p=occupant==="marker"?who.meet:occupant==="actual-feet"?who.spot:{x:squares[index][0],y:P.ISLAND,z:squares[index][1]};
        assert.equal(Math.fround(p.y),hooks.ground(p.x,p.z,1.18));
        assert.ok([.34,.68,1.08,1.51].every(h=>hooks.clear(p.x,p.y+h,p.z,.256)));
        let offered=0;
        for(let i=0;i<670;i++){
          cast.update(dt,(party*670+i)*dt,g.snapshot(),p,hooks);
          q=g.update({p,dt,minutes,rain,crew:cast.crew()});
          if(q?.e==="问哪张牌"){
            const actor=cast.crew().find(a=>a.id===who.id);
            assert.ok(gap(actor,p)>.84&&gap(actor,p)<1.631,JSON.stringify({weather,occupant,party,gap:gap(actor,p),actor,p}));
            assert.ok(gap(actor,who.spot)<1.54);
            furthest=Math.max(furthest,gap(actor,who.spot));
            offered=(i+1)*dt;break;
          }
        }
        assert.ok(offered>0,JSON.stringify({weather,occupant,party,actor:cast.actors(),q}));
        latest=Math.max(offered,latest);
        assert.ok(click(q,"E",p));
        const bay=P.plan(1828,0,weather)[party].bay,read=P.find(bay.id).board;
        q=g.update({p:read,dt,minutes,rain,crew:cast.crew()});assert.ok(click(q,"F",read));
        q=g.update({p:read,dt,minutes,rain,crew:cast.crew()});assert.ok(click(q,"E",read)); cases++;
        for(let i=0;i<600;i++)cast.update(dt,(party*670+i)*dt,g.snapshot(),P.BOARD,hooks);
      }
      q=g.update({p:P.BOARD,dt,minutes,rain,crew:cast.crew()});assert.ok(click(q,"E",P.BOARD));assert.ok(g.takeLedger());
      for(const who of P.CREW)assert.ok(cast.journeys().find(a=>a.id===who.id).claims===1,JSON.stringify({who,weather,occupant,journeys:cast.journeys()}));
    }
  }
  t.diagnostic(JSON.stringify({cases,furthest,latest}));
});
