"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const Story=require("../js/city-shuttle-night-story");
const Lighting=require("../js/city-shuttle-lighting");

function play(seed=7,ledger){
  const s=Story.create({seed,ledger});
  let minutes=1200,at="",last;
  function go(site=at,dt=.016,m=minutes,opts={}){
    at=site;minutes=m;
    const out=s.update({near:true,clock:Lighting.clock(Lighting.secondsAtMinute(m)),at,dt,...opts});
    return out;
  }
  function press(key){
    const p=s.view();
    assert.ok(p[key.toLowerCase()],JSON.stringify(p));
    assert.equal(s.act(key,at),true,JSON.stringify(p));
    return s.view();
  }
  function save(){
    const next=s.takeLedger();
    if(next)last=JSON.parse(JSON.stringify(next));
    assert.equal(s.takeLedger(),null);
    return last;
  }
  return {go,press,save,s};
}
function event(which){
  for(let seed=1;seed<60;seed++){
    const p=play(seed),id=p.go().world.event;
    if(id===which){p.go(which);return p;}
  }
  assert.fail("offer not in draw: "+which);
}

test("the same file loads in a plain Worker without DOM, clock or timers",()=>{
  const context=vm.createContext({});
  vm.runInContext(fs.readFileSync(require.resolve("../js/city-shuttle-night-story"),"utf8"),context);
  const story=context.CityShuttleNightStory.create({seed:7});
  assert.equal(story.act("E"),false);
  assert.deepEqual(Object.keys(context.CityShuttleNightStory.SITES),Object.keys(Story.SITES));
  assert.equal(story.takeLedger(),null);
});

test("local night, footfall and venue locks gate invitations; stale keys cannot vote",()=>{
  const {go,s}=play();
  for(const minute of [180,370,1050,1079.99])assert.equal(go("dance",1,minute).world.event,"");
  for(const extra of [{busy:true},{near:false},{crowd:2}])assert.equal(go("dance",1,1080,extra).world.event,"");
  const id=go("",.1,1080).world.event;
  assert.ok(id);
  go(id);
  assert.equal(s.act("E","balcony"),false);
  assert.equal(s.act("M"),false);
  go(id,.1,1080,{busy:true});
  assert.equal(s.act("E"),false);
  assert.equal(go("",.1,1200).world.event,"");
  assert.ok(go("",22,179).world.event);
  assert.equal(go("",.1,180).world.event,"");
});

test("a three-act bag resists repeats, ignores and save/reload; midnight is not a new night",()=>{
  for(let seed=1;seed<=120;seed++){
    const {go,save}=play(seed),first=go("",1,1380).world.event;
    const saved=save();
    assert.equal(saved.night,1);
    const resume=play(seed,saved);
    assert.equal(resume.go("",0,360).world.event,"");
    assert.equal(resume.go("",.1,40).world.event,"");
    assert.notEqual(resume.go("",25,40).world.event,first);
    assert.equal(resume.save().night,1);
    const bag=[first];
    for(let i=0;i<5;i++){
      assert.equal(go("",49,40).world.event,"");
      assert.equal(go("",10,40).world.event,"");
      const next=go("",12,40).world.event;
      assert.ok(next);
      assert.notEqual(next,bag.at(-1));bag.push(next);
    }
    assert.equal(new Set(bag.slice(0,3)).size,3);
    assert.equal(new Set(bag.slice(3)).size,3);
    go("",1,400);
    const day=save();
    assert.equal(day.dark,false);
    assert.notEqual(go("",.2,1120).world.event,first);
    assert.equal(save().night,2);
  }
});

test("dance has three timed calls, a real miss, an audience vote and a persistent next leader",()=>{
  const {go,press,save}=event("dance");
  press("E");
  for(let n=1;n<=3;n++){
    const v=go("dance",.8);
    assert.equal(v.world.pulse,true);
    assert.match(v.title,new RegExp(n+"/3"));
    press(v.world.cue==="high"?"E":"F");
  }
  const ledger=save();
  assert.match(ledger.dancer,/^(red|blue)$/);
  assert.equal(play(8,ledger).go("dance").world.dancer,ledger.dancer);
  const p=event("dance");
  p.press("E");
  assert.match(p.go("dance",5.5).line,/0\/3/);
  for(const key of ["E","F"]){
    const q=event("dance");q.press("F");
    assert.equal(q.press(key).world.dancer,key==="E"?"red":"blue");
  }
});

test("a juggler can get either prop back; a miss or stepping aside clears the landing",()=>{
  for(const key of ["E","F"]){
    const {go,press}=event("ring");
    press("E");press(key);
    assert.equal(go("ring",1).world.pulse,true);
    assert.match(press(key).title,/落手/);
  }
  const p=event("ring");
  p.press("E");p.press("F");p.go("ring",1);
  assert.match(p.press("E").line,/地板/);
  assert.equal(p.go("ring",4).world.spread,true);
  assert.equal(p.go("ring",3).world.spread,false);
  assert.equal(event("ring").press("F").world.spread,true);
});

test("three leads go to two distinct crowds; callback survives a scene reload",()=>{
  const lines=new Set();
  for(const [i,lead] of ["voice","drum","crowd"].entries()){
    const {s,press,save}=event("mic");
    press("E");for(let j=0;j<i;j++)press("F");
    press("E");
    const answers=new Set();
    for(let j=0;j<2;j++){
      const point=s.view().world.response;
      answers.add(point);
      const key=point==="tea"?"E":"F";
      assert.equal(press(key==="E"?"F":"E").world.response,point);
      press(key);
    }
    assert.equal(answers.size,2);
    const {line,world}=s.view();lines.add(line);
    assert.equal(world.lead,lead);
    const back=play(22,save());
    assert.equal(back.go("mic").line,line);
  }
  assert.equal(lines.size,3);
});

test("all offers can be abandoned on foot without a forced choice or outcome",()=>{
  for(const site of ["dance","ring","mic"]){
    const {go,press,s}=event(site);
    assert.equal(press("E").world.focus,site);
    assert.equal(go("").world.focus,"");
    assert.equal(s.act("E"),false);
    const v=go(site,3);
    assert.equal(v.world.event,"");
    assert.equal(v.world.dancer+v.world.lead,"");
    const next=go("",24).world.event;
    assert.ok(next);
    assert.notEqual(next,site);
  }
});

function pickCup(p){
  if(p.go("tea",1,1250).e==="知道了")p.press("E");
  const seen=p.press("E");
  assert.match(seen.title,/杯底录音/);
  const keys=[seen,p.go("tea",1.1),p.go("tea",1.1)].map(({world:{note}})=>{
    assert.ok(["high","low"].includes(note));return note==="high"?"E":"F";
  });
  assert.equal(p.press("F").world.note,seen.world.note);
  assert.equal(p.press("E").target,"balcony");
  return keys;
}
function learn(p,keys){
  p.go("balcony");
  p.press("F");p.press("E");p.press("E");
  assert.match(p.press(keys[0]==="E"?"F":"E").line,/回声/);
  for(const k of keys)p.press(k);
}
function duet(p,keys,mix,singer){
  const v=p.go("mic",1,1120);
  assert.equal(v.e,"对唱");
  assert.notEqual(v.world.event,"mic");
  p.press("E");
  assert.match(p.press(keys[0]).line,/撞调/);
  for(const k of keys)p.press(k==="E"?"F":"E");
  assert.match(p.s.view().title,/混在一起/);
  p.press(mix);p.press(singer);
}
test("the paper cup takes two service nights, not one midnight or a reload",()=>{
  const p=play(5),keys=pickCup(p);
  learn(p,keys);
  assert.match(p.go("tea",5,5).line,/下一夜/);
  assert.notEqual(p.go("mic",5,170).e,"对唱");
  const q=play(9,p.save());
  q.go("",0,360);q.go("mic",.1,1190);
  assert.notEqual(q.s.view().e,"对唱");
  q.go("",2,450,{near:false});
  assert.equal(q.go("mic",0,1079).e,"");
  duet(q,keys,"F","E");
  const saved=q.save();
  assert.equal(saved.night,2);assert.equal(saved.cup,5);
  const v=play(4,saved).go("tea");
  assert.equal(v.world.singer,"guest");assert.equal(v.world.mix,"rain");
  assert.match(v.line,/压轴/);
});

test("all six audible patterns work; either mix and booking survives leaving midway",()=>{
  const seen=new Set();
  for(let seed=1;seed<=40;seed++){
    const p=play(seed),keys=pickCup(p);
    seen.add(keys.join(""));
    p.go("balcony");p.press("E");p.press(keys[0]);p.go("");
    p.go("",8,600);p.go("balcony",2,1210);
    learn(p,keys);
    const mix=seed%2?"E":"F",singer=seed%4>=2?"E":"F";
    duet(p,keys,mix,singer);
    const q=play(1,p.save());
    const a=q.go("tea").world;
    assert.equal(a.singer,singer==="E"?"guest":"corner");
    assert.equal(a.mix,mix==="E"?"cup":"rain");
    assert.equal(a.show,"");
    assert.equal(q.s.act("E"),false);
  }
  assert.equal(seen.size,6);
});

test("bad ledgers do not book characters or inject strings into prompts",()=>{
  for(const ledger of [null,[],{}, {v:3,cup:5,firstNight:1,night:1,singer:"guest"},
    {v:1,rng:{},firstNight:5,night:4,tune:"EEF",cup:5,singer:"guest",mix:"rain"},
    {v:1,night:1,firstNight:1,cup:5,tune:"not a tune",singer:"corner",lead:"<x>"}]){
    const {go}=play(4,ledger),v=go("tea");
    assert.equal(v.world.singer+v.world.mix+v.world.lead,"");
    assert.equal(v.e,"贴耳听");
  }
});

test("reserving the duet never cancels the second night's whole street programme",()=>{
  let trapped=0;
  for(let seed=1;seed<=96;seed++){
    const p=play(seed),keys=pickCup(p);
    learn(p,keys);
    p.go("",50,1300);
    p.go("",22,1330);
    const {last,opening}=p.save();
    p.go("",1,500);
    const v=p.go("",1,1160);
    assert.ok(["ring","dance"].includes(v.world.event));
    assert.notEqual(v.world.event,last);
    if(opening!==last&&opening!=="mic"&&last!=="mic"){
      trapped++;
      assert.equal(v.world.event,opening);
    }
    assert.equal(p.go("mic").e,"对唱");
  }
  assert.ok(trapped>10,trapped);
});

function atRole(p,site,minute,extra={}){
  let v=p.go(site,.01,minute,extra);
  if(v.e==="排演出")v=p.press("E");
  return v;
}
function response(p,{miss=false}={}){
  if(miss){
    assert.equal(p.go(undefined,5.5).f,"手势接力");
    const v=p.press("F");
    assert.equal(v.world.pulse,true);
    assert.equal(p.go(undefined,15).world.pulse,true);
    assert.match(p.press(v.world.cue==="high"?"F":"E").title,/1\/3/);
  }
  let reply;
  for(let i=0;i<3;i++){
    const v=p.go(undefined,.9);
    assert.ok(v.world.pulse);
    assert.ok(["high","low"].includes(v.world.cue));
    reply=p.press(v.world.cue==="high"?"E":"F");
  }
  return reply;
}
function trials(p,order,minute,miss=false){
  assert.match(p.go("screen",.2,minute).title,/凌晨两点/);
  assert.equal(p.press("E").world.stage,1);
  for(const site of order){
    atRole(p,site);
    p.press("E");
    if(site==="dance")response(p,{miss});
    if(site==="ring"){
      assert.equal(p.s.view().world.lamps,2);
      assert.equal(p.press("E").world.lamps,4);
      assert.equal(p.press("E").world.lamps,2);
      p.press("F");p.press("E");
    }
    if(site==="mic"){
      assert.equal(p.s.view().world.audition,0);
      assert.equal(p.press("F").world.backing,2);
      assert.equal(p.press("E").world.audition,1);
      p.press("E");
    }
  }
  assert.equal(p.s.view().world.stage,2);
  assert.equal(p.s.view().world.marks,7);
}
function perform(p,route,order,miss,rain,first=true){
  const square=route==="square";
  if(first){
    const v=atRole(p,"screen",1300);
    assert.equal(v.e,"换巨幕");
    p.press(square?"E":"F");
  }
  const venue=square?"tea":"balcony";
  assert.equal(p.s.view().target,venue);
  atRole(p,venue);
  const receipt=p.press(["caption","torch"].includes(order)?"E":"F");
  assert.equal(receipt.world.order,order);
  const stops={caption:["screen","dance"],jingle:["dance","screen"],torch:["ring","mic"],guitar:["mic","ring"]};
  for(const id of stops[order]){
    assert.equal(p.s.view().target,id);
    const v=atRole(p,id);
    assert.notEqual(v.world.event,id);
    const active=p.press("E"),light=["screen","ring"].includes(id);
    assert.equal(!!active.world.light,light);
    if(!light&&active.world.singer==="guest")
      assert.equal(active.world.cue,p.save().tune[0]==="E"?"high":"low");
    response(p,{miss});
  }
  const routeSpot=square?"balcony":"dance";
  assert.equal(p.s.view().target,routeSpot);
  atRole(p,routeSpot,1360,{rain});
  p.press("E");
  for(let i=0;i<2;i++){
    const {world}=p.s.view();
    const tea=(square===(i===0))===(rain>=.33);
    assert.equal(world.response,tea?"tea":"balcony");
    assert.match(p.press(tea?"F":"E").line,/整桌/);
    p.press(tea?"E":"F");
  }
  const end=square?"screen":"tea";
  assert.equal(p.s.view().target,end);
  atRole(p,end);
  const line1=p.press("E").line;
  const line2=p.press("E").line;
  const line3=p.press("E").line;
  const result=p.press("E");
  assert.equal(result.world.stage,8);
  assert.equal(result.world.show,route);
  return [line1,line2,line3];
}
test("six rehearsal permutations, four live orders, wet/dry crowds and full recovery",()=>{
  const orders=["dance ring mic","ring mic dance","mic dance ring","mic ring dance","ring dance mic","dance mic ring"];
  for(const [i,order] of orders.entries()){
    const p=play(i+100);
    trials(p,order.split(" "),i%2?1220:600,i%3===0);
    if(i%2===0)assert.equal(p.go("screen").e,"");
    const checkpoint=p.save();
    for(const [route,a,b] of [["square","caption","jingle"],["lanes","torch","guitar"]]){
      for(const deal of [a,b])for(const wet of [0,.7]){
        const q=play(8,checkpoint);
        const lines=perform(q,route,deal,i%2===0,wet);
        assert.match(lines[0],/吃饭/);
        assert.match(lines[1],route==="square"?/手机/:/门口/);
        const saved=q.save();
        assert.equal(saved.stage,8);
        const reload=play(9,saved);
        assert.equal(reload.go("screen").world.show,route);
        assert.equal(reload.s.view().world.singer,"");
      }
    }
  }
});
test("the optional singer changes either show's calls and can join after the curtain",()=>{
  for(const route of ["square","lanes"])for(const singer of ["guest","corner"])for(const after of [true,false]){
    const p=play(435),k=singer==="guest"?"E":"F";
    function cup(){
      const keys=pickCup(p);learn(p,keys);
      p.go("",1,500);
      duet(p,keys,"F",k);
    }
    if(!after)cup();
    trials(p,["ring","dance","mic"],430);
    const lines=perform(p,route,route==="square"?"caption":"torch",false,.2);
    if(after)cup();
    else assert.match(lines[2],singer==="guest"?/举起/:/街角/);
    const reload=play(1,p.save());
    const v=reload.go("screen");
    assert.equal(v.world.singer,singer);
    assert.equal(v.world.show,route);
    assert.match(v.line,singer==="guest"?/举起/:/街角/);
    assert.equal(reload.press("F").world.show,route);
    perform(reload,route==="square"?"lanes":"square",route==="square"?"guitar":"jingle",true,.7,false);
    assert.equal(reload.s.view().world.singer,singer);
  }
});

test("last call closes the physical stages until the 06:00 rehearsal",()=>{
  const {go,press,s}=play();
  go("screen",.1,150);
  press("E");atRole({go,press},"dance",151);
  press("E");
  const v=go("dance",.1,180);
  assert.equal(v.world.focus,"");
  assert.match(v.line,/06:00/);
  for(const id of Object.keys(Story.SITES)){
    assert.equal(go(id,1,350).e,"");assert.equal(s.act("E"),false);
  }
  assert.equal(go("dance",1,360).e,"跟上");
  press("E");
  assert.equal(go("dance",.9).world.pulse,true);
});

test("one-shot note IDs separate repeated pitches but not paused frames, rerenders or plain reads",()=>{
  let repeats=0;
  for(let seed=1;seed<=36;seed++){
    const {go,press,s}=play(seed);
    go("tea",1,1340);
    let prev=press("E").world;
    for(let index=0;index<3;index++){
      assert.equal(s.view().world.noteSeq,prev.noteSeq);
      assert.equal(go("tea",0).world.noteSeq,prev.noteSeq);
      assert.equal(go("tea",.35).world.noteSeq,prev.noteSeq);
      assert.equal(go("tea",.55).world.note,"");
      if(index===2)break;
      const now=go("tea",.21).world;
      assert.ok(now.noteSeq>prev.noteSeq);
      assert.ok(now.note);
      if(now.note===prev.note)repeats++;
      prev=now;
    }
    assert.ok(press("F").world.noteSeq>prev.noteSeq);
  }
  assert.ok(repeats>10);
});

test("a shared microphone serves both jobs, in either order, without a random takeover",()=>{
  for(const cupFirst of [true,false]){
    const p=play(91),keys=pickCup(p);
    learn(p,keys);p.go("screen",2,560);p.press("E");
    const v=p.go("mic",.1,1240);
    assert.equal(v.e,"排演出");assert.equal(v.f,"听纸杯");
    assert.notEqual(v.world.event,"mic");
    p.press(cupFirst?"F":"E");
    for(const cup of [cupFirst,!cupFirst]){
      if(cup)duet(p,keys,"E","F");
      else{
        assert.equal(p.s.view().e,"调台");
        for(const key of ["E","F","E","E"])p.press(key);
      }
      assert.equal(p.s.view().e,"知道了");p.press("E");
    }
    const saved=p.save();assert.equal(saved.cup,5);assert.equal(saved.marks,4);
    assert.equal(saved.singer,"corner");
    const resume=play(12,saved);
    assert.equal(resume.go("",.5,1290).target,"dance");
  }
});

test("a wet night favours the covered mic; turnout and proximity weight the other acts",()=>{
  function draw(at,rain,crowd){
    const counts={ring:0,dance:0,mic:0};
    for(let seed=1;seed<=512;seed++){
      const p=play(seed),name=p.go(at,1,1120,{rain,crowd}).world.event;
      counts[name]++;
    }
    assert.ok(Object.values(counts).every(n=>n>0));
    return counts;
  }
  const dry=draw("",0,8);
  assert.ok(draw("",.7,8).mic>dry.mic);
  assert.ok(draw("",0,18).dance>dry.dance);
  assert.ok(draw("ring",0,8).ring>dry.ring);
});
