"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const T=require("../js/city-shuttle-market-scale"),D=require("../js/city-shuttle-daily-street");
const G=require("../js/city-shuttle-geometry");
const near=D.marketFeet,far={...near,x:near.x-8};
const fixed=(scope={})=>({dt:0,time:0,clock:{minutes:720},weather:{rain:0},player:near,...scope});
function play({minutes=720,rain=0,seed=7}={}){
  let time=0,p=near,clock={minutes},weather={rain},cue,blocked=false;
  const g=T.create({seed});
  function tick(dt=.05){
    time+=dt;
    cue=g.update({dt,time,clock,weather,player:p,busy:blocked});
    return cue;
  }
  function press(key,nonce=cue?.serial,actual=p){
    const accepted=g.action({key,serial:nonce},actual);
    cue=g.view();
    return accepted;
  }
  function delay(n){
    for(let i=0;i<n;i++)tick();
  }
  function setMass(goal){
    for(let i=0;i<7&&g.state().mass!==goal;i++){
      assert.ok(press("E"));
      delay(2);
    }
    assert.equal(g.state().mass,goal);
  }
  function settle(){
    for(let i=0;i<68&&!cue.pulse;i++)tick();
    assert.ok(cue.pulse,[g.state().theta,g.state().omega,g.state().mass,g.state().pack?.load]);
  }
  function image(at=[near.x,2,near.z],reduced=true){
    const b=new G.Builder("test-scale"),a=[],f=g.draw(at,reduced);
    assert.ok(f);f(b,a);
    return {b,a,map:new Map(b.objects.map(o=>[o.id.split("/").at(-1),o.values]))};
  }
  return {g,tick,setMass,settle,delay,press,image,pose(q){p=q;},busy(b){blocked=b;},
    get cue(){return cue;},time:m=>clock={minutes:m},rain:r=>weather={rain:r}};
}

test("scope is the same floor and sightline; stale, remote or repeated input cannot add a weight",()=>{
  const fake=T.create({reach:()=>false});
  assert.equal(fake.update(fixed()),null);
  assert.equal(T.supported({...near,y:1.37}),false);
  const p=play();
  assert.equal(p.tick(0).phase,"idle");
  assert.ok(p.press("E"));
  const nonce=p.cue.serial,before=p.g.state().mass;
  assert.equal(p.press("E",nonce,far),false);
  assert.equal(p.g.state().mass,before);
  assert.ok(p.press("E"));
  assert.equal(p.press("E",nonce),false);
  assert.equal(p.g.state().mass,before+1);
  p.busy(true);assert.equal(p.tick(),null);assert.equal(p.press("F"),false);
  p.busy(false);assert.equal(p.tick().phase,"balance");
  p.pose(far);assert.equal(p.tick(),null);
  p.pose(near);assert.equal(p.tick().phase,"idle");
  assert.equal(p.g.state().mass,0);
});

test("loading takes real weight geometry and a continuous stable window, not a guessed dialogue answer",()=>{
  const p=play();
  p.tick();p.press("E");
  const ordinary=p.g.state().pack.load,old=p.image();
  assert.equal(old.map.get("balance-beam")[25],.22);
  p.setMass(ordinary);
  const moving=p.image();
  assert.equal([...moving.map.keys()].filter(k=>k.startsWith("counterweight-")).length,ordinary);
  assert.notEqual(moving.map.get("balance-beam")[25],old.map.get("balance-beam")[25]);
  assert.ok(!p.cue.pulse);
  assert.ok(p.press("F"));
  assert.equal(p.cue.phase,"rock");
  p.delay(11);p.settle();
  assert.ok(Math.abs(p.g.state().theta)<.012&&Math.abs(p.g.state().omega)<.056);
  assert.ok(p.g.state().stable>=.56);
  const [x,y,z]=moving.map.get("metal-dish-1");
  const steady=p.image();
  assert.ok(Math.hypot(...steady.map.get("metal-dish-1").slice(0,3).map((c,i)=>c-[x,y,z][i]))>.015);
  const nonce=p.cue.serial;
  assert.ok(p.press("F"));
  assert.equal(p.press("F",nonce),false);
  assert.equal(p.image().a.find(q=>q.id===T.ID+"-sound")?.kind,"browse-bell");
  p.delay(12);assert.equal(p.g.state().round,1);
  assert.equal(p.g.state().mass,0);
});

test("a deliberate misread is recoverable; all three orders, bell and return match a complete round",()=>{
  const p=play();
  p.tick();p.press("E");p.delay(36);
  assert.ok(p.press("F"));
  assert.equal(p.cue.phase,"miss");assert.equal(p.g.state().misses,1);
  assert.equal(p.image().a.find(q=>q.id===T.ID+"-sound")?.kind,"door");
  p.delay(16);
  const loads=[];
  for(let i=0;i<3;i++){
    assert.equal(p.g.state().round,i);
    const mass=p.g.state().pack.load;
    loads.push(mass);p.setMass(mass);p.settle();
    assert.ok(p.press("F"));
    assert.equal(p.cue.phase,"accepted");
    p.delay(12);
  }
  assert.equal(new Set(loads).size,3);
  assert.equal(p.cue.phase,"done");
  assert.equal(p.g.state().round,3);
  assert.deepEqual(p.g.state().lastScore,{misses:1,run:1,night:false,wet:false});
  assert.ok(p.image().map.has("supper-onion-0"));
  assert.ok(!p.image().map.has("parcel"));
  assert.ok(!p.image().map.has("counterweight-0"));
  assert.ok(p.press("E"));
  assert.equal(p.cue.run,2);
  assert.equal(p.g.state().round,0);
  assert.equal(p.g.state().misses,0);
});

test("rain shifts give a real extra mass, closed shutters, no stall steam, and distinct audio",()=>{
  const day=play(),night=play({minutes:1280,rain:.75}),first=day.tick(),second=night.tick();
  assert.match(first.line,/齐叔/);assert.match(second.line,/自助秤摊/);
  const a=day.image(undefined,false),b=night.image(undefined,false),motionOff=night.image();
  assert.equal([...a.map.keys()].filter(k=>k.startsWith("closed-grille")).length,0);
  assert.equal([...b.map.keys()].filter(k=>k.startsWith("closed-grille")).length,4);
  assert.ok([...a.map.keys()].some(k=>k.startsWith("steam")));
  assert.ok([...b.map.keys()].some(k=>k.startsWith("drip")));
  assert.ok(![...b.map.keys()].some(k=>k.startsWith("steam")));
  assert.ok(![...motionOff.map.keys()].some(k=>k.startsWith("drip")));
  assert.ok(b.a.some(q=>q.id===T.ID+"-eaves"&&q.gain>.2));
  assert.equal(a.a.filter(q=>q.id===T.ID+"-eaves").length,0);
  assert.ok(night.press("E"));
  const loads=[];
  for(let i=0;i<3;i++){
    const data=night.g.state().pack;
    loads.push(data);
    night.setMass(data.load);
    night.settle();assert.ok(night.press("F"));night.delay(13);
  }
  assert.equal(loads.filter(x=>x.name.includes("湿布")).length,1);
  assert.ok(night.g.state().lastScore.wet&&night.g.state().lastScore.night);
});

test("the eight unshared market glyphs have a local OFL face and isolated CSS ranges",()=>{
  const base=require("node:path").join(__dirname,"..");
  const folder=base+"/libs/city-shuttle-zine-20261216";
  const woff=fs.readFileSync(folder+"/ZineDisplayMarket.woff2");
  assert.equal(woff.subarray(0,4).toString(),"wOF2");
  assert.equal(woff.readUInt32BE(8),woff.length);
  assert.match(fs.readFileSync(folder+"/OFL.txt","utf8"),/ZineDisplayMarket: Noto Sans CJK SC Bold/);
  const css=fs.readFileSync(base+"/css/city-shuttle-zine.css","utf8");
  const range=css.match(/ZineDisplayMarket\.woff2[^}]+unicode-range:([^;}]+)/)?.[1];
  assert.equal(range?.split(",").map(v=>String.fromCodePoint(parseInt(v.slice(2),16))).join(""),"扯椒炭烊爸甩篷胶");
});

test("the narrow-stage UI shares E/F buttons with the native Worker intents",()=>{
  const win={CityShuttleDailyStreet:D};
  vm.runInNewContext(fs.readFileSync(require.resolve("../js/city-shuttle-market-scale"),"utf8"),{window:win});
  const doc={createElement(tag){
    return {tag,ownerDocument:doc,children:[],dataset:{},attrs:{},appendChild(x){this.children.push(x);x.parent=this;},
      remove(){this.parent.children=this.parent.children.filter(e=>e!==this);},setAttribute(k,v){this.attrs[k]=v;}};
  }};
  const stage=doc.createElement("section"),requests=[];
  const api=win.CityShuttleMarketScale.mount({stage,listen:(x,t,fn)=>x[t]=fn,act:k=>requests.push(k)});
  const [card]=stage.children,[head,pad,actions]=card.children,[e,f]=actions.children,p=play();
  p.tick();api.update(p.cue,true,false);assert.equal(e.textContent,"E 接手老秤");assert.ok(f.hidden);
  e.click();p.press("E");api.update(p.cue,true,true);
  assert.equal(e.textContent,"加一枚砣");assert.equal(f.textContent,"锁秤读数");f.click();
  assert.deepEqual(requests,["E","F"]);assert.equal(stage.children.length,1);assert.equal(head.children.length,2);
  p.busy(true);p.tick();assert.equal(api.update(p.cue,true,true),false);assert.ok(card.hidden);
  api.dispose();assert.equal(stage.children.length,0);
});
