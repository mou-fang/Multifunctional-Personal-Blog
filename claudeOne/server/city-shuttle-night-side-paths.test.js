"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-night-lot");
const Street=require("../js/city-shuttle-night-street"),Story=require("../js/city-shuttle-night-story");
const Audio=require("../js/city-shuttle-audio"),Cast=require("../js/city-shuttle-night-cast"),
  Rails=require("../js/city-shuttle-rail-loops");
const root=path.join(__dirname,".."),wasm=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root,wasm)))).exports;
const lot=new G.Builder("neon");
N.author(lot);
// Local acceptance only: use the real authored lot geometry and the old
// court's flat .36m footing, not a second full-city Worker.
lot.site("prior-court","原广场铺面",N.X,N.Z,"",()=>lot.part("paving",6,.16,2,105,.4,83,"stone",{material:2}));
require("../scripts/city-shuttle-audit-physics.cjs").upload(e,lot.finish());
const ground=(x,z,above,depth)=>e.floor_height(x,z,above,depth),clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
const reach=(a,b)=>e.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98;
const P=N.PT,n=N.NODES,hub=P(5,3);
const routes={
  screen:[hub,P(1,-4),P(-2,-7),n.screen],dance:[hub,n.dance],ring:[hub,n.ring],
  tea:[hub,P(-9.15,7.6),P(-9.15,10.4),n.tea],
  balcony:[hub,P(10.8,9),P(10.8,16),n.balcony],
  mic:[hub,P(1.6,8.5),P(1.4,12.8),n.mic]
};
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const extent=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inverse=k=>k==="E"?"F":"E";
function practice(seed,ledger=null,rain=.11){
  const street=Street.create({seed,ledger,clear,reach,ground}),entry=N.SPAWN;
  assert.equal(e.reset_player(entry.x,entry.y,entry.z,entry.yaw,entry.pitch),1);
  let t=0,clock=1260,area="",paint=null,save=ledger,distance=0,steps=0,guards=0;
  const pose=()=>{
    const [x,y,z,yaw]=new Float32Array(e.memory.buffer,e.state_ptr(),4);
    return {x,y,z,yaw};
  };
  const take=s=>{if(s)save=JSON.parse(JSON.stringify(s));};
  function tick(dt=.016,minute=clock){
    clock=minute;t+=dt;
    const p=pose(),eye=[p.x,p.y+1.65,p.z,p.yaw,0];
    paint=street.update({dt,time:t,eye,clock:{minutes:clock},rain,aspect:1.5,reduced:false,player:p,busy:false});
    take(street.drain());
    return street.view();
  }
  function scene(){
    assert.ok(paint);
    const b=new G.Builder("night"),audio=[];
    const p=pose();b.skinPoses=[];b.skinEye=[p.x,p.y+1.65,p.z,p.yaw];
    const metrics=paint(b,audio);
    return {audio,metrics,objects:b.objects};
  }
  function leg(q){
    const start=pose(),limit=Math.ceil(extent(start,q)*38+180);
    for(let i=0;i<limit;i++){
      const p=pose();
      if(extent(p,q)<.078)return;
      const diff=wrap(Math.atan2(q.x-p.x,p.z-q.z)-p.yaw);
      e.player_tick(1/60,Math.abs(diff)>.60?0:extent(p,q)>.60?17:1,diff*60/1.7,0);
      distance+=extent(p,pose());steps++;
      if(i%6===5)tick(.10);
      else if(i===limit-1)tick(1/60);
    }
    assert.fail("path blocked from "+JSON.stringify(start)+" toward "+JSON.stringify(q));
  }
  function at(site){
    if(area!==site){
      if(area)for(const q of routes[area].slice(0,-1).reverse())leg(q);
      if(site)for(const q of area?routes[site].slice(1):routes[site])leg(q);
    }
    area=site;
    const v=tick();
    assert.equal(v.at,site||"",JSON.stringify({site,p:pose(),v}));
    return v;
  }
  function act(key){
    const v=street.view(),p=pose(),msg={key,at:v.at,serial:v.serial};
    assert.ok(key==="wait"?v.wait!=null:v[key.toLowerCase()],JSON.stringify(v));
    assert.equal(street.act({...msg,serial:v.serial+1},p),false);guards++;
    const result=street.act(msg,p);
    assert.ok(result,key+" denied at "+JSON.stringify(v));
    if(key==="wait")clock=result.minute;
    take(result.ledger);
    assert.equal(street.act(msg,p),false);guards++;
    return tick();
  }
  function until(sec){
    let v;
    for(let d=0;d<sec;d+=.25)v=tick(Math.min(.25,sec-d));
    return v;
  }
  return {tick,at,act,scene,until,state:street.view,save:()=>save,stats:()=>({distance,steps,guards})};
}
function startEvent(id){
  // Accept the real weighted scheduler's draw. No offer or case is
  // injected into the adapter under test.
  for(let seed=1;seed<=24;seed++){
    const s=practice(seed);
    if(s.tick().world.event===id)return s;
  }
  assert.fail("real scheduler did not offer "+id);
}
function scored(s,id){
  s.at(id);s.act("E");
  if(id==="dance"){
    for(let n=0;n<3;n++){
      const v=s.until(.78);
      assert.equal(v.world.pulse,true);
      s.act(v.world.cue==="high"?"E":"F");
    }
    assert.match(s.save().dancer,/red|blue/);
    assert.equal(s.scene().metrics.headliner,s.save().dancer);
  }else if(id==="ring"){
    s.act("F");s.until(.78);
    assert.match(s.act("F").title,/落手/);
    assert.equal(s.state().world.spread,true);
    assert.ok(s.scene().audio.some(a=>a.id==="neon-cheer"));
  }else{
    s.act("F");s.act("E");
    const answered=[];
    for(let i=0;i<2;i++){
      const id=s.state().world.response;
      const reply=s.scene().audio.find(a=>a.id==="neon-reply-"+id);
      assert.ok(reply,"missing positioned reply from "+id);
      answered.push([reply.x,reply.z]);
      s.act(id==="tea"?"E":"F");
    }
    assert.notDeepEqual(answered[0],answered[1]);
    assert.equal(s.save().lead,"drum");
    assert.ok(s.scene().audio.some(a=>a.kind==="neon-break"));
  }
  assert.equal(s.state().world.focus,"");
}
test("all three street events support participation, walking on without a score, and leaving during play through actual tickets",t=>{
  const report=[];
  for(const id of ["dance","ring","mic"]){
    const joined=startEvent(id);scored(joined,id);
    const ignored=startEvent(id);ignored.at(id);
    assert.equal(ignored.state().world.focus,"");
    ignored.at("");
    for(let i=0;i<196&&ignored.state().world.event;i++)ignored.tick(.25);
    assert.equal(ignored.state().world.event,"");
    assert.equal(ignored.save().dancer+ignored.save().lead,"");
    const afterIgnore=ignored.until(21.5).world.event;
    assert.ok(["dance","ring","mic"].includes(afterIgnore));
    assert.notEqual(afterIgnore,id);
    const left=startEvent(id);left.at(id);left.act("E");
    if(id==="dance"){
      const w=left.until(.78).world;left.act(w.cue==="high"?"E":"F");
    }else if(id==="ring"){
      left.act("E");left.until(.78);
    }else{
      left.act("E");left.act(left.state().world.response==="tea"?"E":"F");
    }
    assert.equal(left.state().world.focus,id);
    left.at("");
    assert.equal(left.state().world.focus,"");
    assert.equal(left.save().dancer+left.save().lead,"");
    assert.equal(left.state().world.event,"");
    const afterExit=left.until(24).world.event;
    assert.ok(["dance","ring","mic"].includes(afterExit));
    assert.notEqual(afterExit,id);
    report.push({id,joined:joined.stats(),ignored:ignored.stats(),left:left.stats()});
  }
  t.diagnostic(JSON.stringify(report));
});
test("the original scheduler does not repeat an entire three-act order on two consecutive complete nights",t=>{
  let pairs=0,overMidnight=0;
  const bag=p=>{
    const q=[p.update({near:true,at:"",clock:{minutes:1260},dt:.016,crowd:100}).world.event];
    for(let i=0;i<2;i++){
      for(const dt of [49,23]){
        const f=p.update({near:true,at:"",clock:{minutes:i?65:1382},dt,crowd:100});
        if(dt===23)q.push(f.world.event);
      }
    }
    assert.equal(new Set(q).size,3);
    return q;
  };
  for(let seed=1;seed<=200;seed++){
    const p=Story.create({seed}),first=bag(p);
    overMidnight+=p.takeLedger().night===1;
    p.update({near:false,at:"",clock:{minutes:720},dt:.2,crowd:0});
    const second=bag(p);
    assert.notDeepEqual(first,second);
    assert.notEqual(first.at(-1),second[0]);
    pairs++;
  }
  t.diagnostic(JSON.stringify({pairs,stayedSameNightPastMidnight:overMidnight}));
});
test("the cup storyline's two arrangements and two bookings can complete without taking a main-stage card; the cues really reach the audio mixer",t=>{
  const report=[];
  for(const [mix,singer] of [["E","E"],["E","F"],["F","E"],["F","F"]]){
    const p=practice(31),k=[];
    p.tick();p.at("tea");let s=p.act("E");
    for(let i=0;i<3;i++){
      if(i)s=p.until(1.1);
      const cue=s.world.note,a=p.scene().audio.find(x=>x.kind==="neon-cup");
      assert.ok(a?.oneShot&&a.event!==undefined);
      assert.equal(a.pitch,cue==="high"?1.34:.81);
      k.push(cue==="high"?"E":"F");
    }
    p.act("E");
    p.at("balcony");p.act("E");
    for(const key of k)p.act(key);
    const partial=p.save();
    assert.equal(partial.cup,2);assert.equal(partial.night,partial.firstNight);
    assert.equal(partial.stage,0);
    p.tick(.016,40);
    assert.equal(p.save().night,1);
    assert.match(p.state().line,/下一夜|明晚六点/);
    assert.notEqual(p.at("mic").e,"对唱");
    // Save after the correct phrase, reopen at noon and wait on the same
    // registered encounter point. No action on the long quest is required.
    const q=practice(31,p.save());
    q.tick(.016,720);q.until(2.1);q.act("wait");
    q.at("mic");
    assert.equal(q.state().e,"对唱");
    q.act("E");
    for(const key of k){
      const cue=q.scene().audio.find(a=>a.kind==="neon-cup");
      assert.ok(cue?.oneShot);
      assert.equal(cue.pitch,key==="E"?1.34:.81);
      q.act(inverse(key));
    }
    q.act(mix);q.act(singer);
    const saved=q.save();
    assert.equal(saved.cup,5);assert.equal(saved.night,2);assert.equal(saved.stage,0);assert.equal(saved.show,"");
    assert.equal(saved.mix,mix==="E"?"cup":"rain");
    assert.equal(saved.singer,singer==="E"?"guest":"corner");
    const reopened=practice(31,saved);
    reopened.tick(.02,1260);reopened.at("mic");
    const after=reopened.scene().audio.find(a=>a.id==="neon-mix");
    assert.ok(after&&after.gain>0&&after.radius>8&&Number.isFinite(after.x));
    assert.equal(after.kind,mix==="E"?"neon-tea":"neon-eaves");
    const mixed=Audio.synthesize(after.kind,12000,1.8,12);
    assert.ok(mixed.some(x=>Math.abs(x)>.01));
    report.push({singer:saved.singer,mix:saved.mix,cue:k.join(""),sound:after.kind,stage:saved.stage,
      firstNight:p.stats(),secondNight:q.stats(),reopened:reopened.stats()});
  }
  t.diagnostic(JSON.stringify(report));
});

test("both bookings keep their real arrangement; only the corner's ambient speakers shrink in the real positional mixer",t=>{
  const singer=P(-5,12.8,N.F+1.37),s=Cast.schedule(1260);
  const bands=["neon-singer","neon-drum","neon-mix"];
  const near=P(-2.1,12.8,N.F+1.62),mid=P(14.5,12.8,N.F+1.62),far=P(28,12.8,N.F+1.62);
  const occluded=[];
  for(let z=8;z<=23;z+=.5)for(let x=-17;x<5;x+=.5){
    const p=P(x,z,N.F+1.62);
    if(extent(p,singer)>5&&extent(p,singer)<12&&clear(p.x,p.y,p.z,.19)&&!reach(p,singer))occluded.push(p);
  }
  assert.ok(occluded.length,"no actual intervening geometry");
  const hidden=occluded[0];
  function sources(at,booking,mix,opts={}){
    const b=new G.Builder("live-night"),audio=[];
    const eye=[at.x,at.y,at.z,0,0];
    const state={program:s,time:6.13,rain:.16,eye,aspect:1.52,observer:at,clear,
      world:{nightOrdinal:1,singer:booking,mix,...opts}};
    state.cast=Cast.ensemble(state);
    b.skinPoses=[];b.skinEye=eye;Cast.draw(b,audio,state,reach);
    return Object.fromEntries(audio.map(a=>[a.id,a]));
  }
  const audible=(p,a)=>a?a.gain*Audio.attenuation(a.kind,Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z),a.radius):0;
  const report=[];
  for(const mix of ["cup","rain"]){
    const main=sources(near,"guest",mix),quiet=sources(near,"corner",mix);
    for(const k of bands){
      assert.ok(main[k]&&quiet[k],k+" absent at the actual stage");
      const tune=a=>[a.kind,a.x,a.y,a.z,a.offset];
      assert.deepEqual(tune(main[k]),tune(quiet[k]),k+" silently changed its source or phrase");
      assert.ok(audible(near,quiet[k])>.035,"the street-corner arrangement has to remain audible at its stage");
      assert.ok(audible(near,quiet[k])<audible(near,main[k])*.80,k);
    }
    assert.ok(main["neon-mix"].kind===(mix==="cup"?"neon-tea":"neon-eaves"));
    const behind=sources(hidden,"guest",mix),cornerWall=sources(hidden,"corner",mix);
    assert.equal(behind["neon-singer"].muffle,.91);
    assert.equal(cornerWall["neon-singer"].muffle,.91);
    assert.ok(audible(hidden,behind["neon-singer"])>audible(hidden,cornerWall["neon-singer"])&&
      audible(hidden,cornerWall["neon-singer"])>.02);
    const mainMid=sources(mid,"guest",mix),quietMid=sources(mid,"corner",mix);
    assert.ok(mainMid["neon-mix"]&&!quietMid["neon-mix"]);
    assert.ok(audible(mid,mainMid["neon-singer"])>audible(mid,quietMid["neon-singer"]));
    assert.ok(sources(far,"guest",mix)["neon-singer"]);
    assert.ok(bands.every(k=>!sources(far,"corner",mix)[k]));
    const pressed={focus:"mic",note:"low",noteSeq:107,event:"mic",response:"tea",lead:"drum",backing:2,audition:1};
    assert.deepEqual(sources(near,"guest",mix,pressed),sources(near,"corner",mix,pressed));
    const chorus={lead:"crowd",response:"balcony"};
    for(const k of ["neon-reply-tea","neon-reply-balcony"]){
      const a=sources(near,"guest",mix,chorus)[k];
      assert.ok(a);
      assert.deepEqual(a,sources(near,"corner",mix,chorus)[k]);
    }
    report.push({mix,stage:bands.map(k=>[k,audible(near,main[k]),audible(near,quiet[k])]),
      behindWall:[audible(hidden,behind["neon-singer"]),audible(hidden,cornerWall["neon-singer"])],
      farLeak:[audible(far,sources(far,"guest",mix)["neon-singer"]),0]});
  }
  // Inspect the physically closest points of both published track curves
  // rather than inventing a station camera. Railway audio stays independent.
  for(const line of Rails.LINES){
    let nearest=null,dist=Infinity;
    for(let m=0;m<line.length;m++){
      const q=Rails.sample(line,m),p={...q,y:q.y+1.62};
      const d=Math.hypot(p.x-singer.x,p.y-singer.y,p.z-singer.z);
      if(d<dist){nearest=p;dist=d;}
    }
    assert.ok(dist>48);
    for(const booked of ["guest","corner"]){
      const a=sources(nearest,booked,"rain");
      assert.ok(bands.every(k=>!a[k]),line.id+" played a street singer inside the train");
    }
    assert.ok(Audio.attenuation("rail",0,24)>0);
    t.diagnostic(JSON.stringify({line:line.id,nearestStageDistance:dist,musicInRail:false}));
  }
  t.diagnostic(JSON.stringify(report));
});
