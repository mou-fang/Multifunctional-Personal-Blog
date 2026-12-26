const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Zine = require("../js/city-shuttle-zine.js");

test("boarding, transfer, door priority, driver handoff and legacy trains stay distinct", () => {
  const train = {kind:"train-ride",lineId:"L1",aboard:true,phase:"seated",canLeave:false,nextStation:"艾希城",transferLineId:"L2"};
  for(const bad of [undefined,{}, {kind:"train"}, {...train,kind:"bus-ride"}, {...train,aboard:false}, {...train,lineId:"L9"}])
    assert.equal(Zine.railControls(bad),null);
  for(const phase of ["boarding","leaving"])
    assert.equal(Zine.railControls({...train,phase}).ready,false);
  assert.deepEqual(Zine.railControls(train), {ready:true,leave:false,label:"见习"});
  assert.deepEqual(Zine.railControls({...train,phase:"driving",kind:"train"}), {ready:true,leave:false,label:"交还"});
  assert.deepEqual(Zine.railControls({...train,phase:"driving",canLeave:true}), {ready:true,leave:true,label:"下车"});
  const line = Zine.railText(train,{title:"乘客通知"});
  assert.match(line, /L1.*下一站 艾希城.*可换乘 L2.*乘客通知/);
  assert.match(Zine.railText({...train,stationName:"码头"}),/本站 码头/);
  assert.doesNotMatch(Zine.railText({...train,transferLineId:null}),/换乘/);
  const ghost={...train,nextStationId:"ghost404",nextStation:"404 废案幽灵神庙站"};
  for(const compact of [true,false]){
    assert.doesNotMatch(Zine.railText(ghost,null,compact),/幽灵神庙/);
    assert.match(Zine.railText({...ghost,stationName:ghost.nextStation},null,compact),/幽灵神庙/);
  }
});
test("only live duels and red invasions replace the train panel with gold", () => {
  const train={vehicle:{kind:"train-ride"}};
  assert.equal(Zine.modeFor({}),"street");
  assert.equal(Zine.modeFor({},true),"icey");
  assert.equal(Zine.modeFor({exhibit:{id:"icey-exhibit-after"}}),"icey");
  assert.equal(Zine.modeFor({...train,railEvent:{theme:"red"}},true),"rail");
  assert.equal(Zine.modeFor({...train,railEvent:{mode:"invasion"}},true),"gold");
  assert.equal(Zine.modeFor({...train,railEvent:{theme:"gold"}}),"gold");
  assert.equal(Zine.modeFor({duel:{}}),"gold");
});
test("no fictional health or armour at rest; only real travel, cover and reported readings change the gauges", () => {
  const stats=Zine.streetVitals();
  const sample=(time,player={},weather={},vehicle=null,run=true)=>stats.read({time,player,weather,vehicle},run);
  assert.deepEqual(sample(0),{health:null,armour:null,stamina:100,weather:false});
  const hail={exposure:1,hail:1};
  assert.equal(sample(.1,{mode:"run"}, {...hail,exposure:0}).health,null);
  const uncovered=sample(.2,{mode:"run"},hail);
  assert.equal(uncovered.health,100);
  assert.equal(uncovered.armour,99);
  assert.ok(uncovered.stamina<100);
  assert.equal(sample(.3,{mode:"run"},hail,null,false).armour,99);
  assert.equal(sample(12,{mode:"run"},hail).armour,99);
  for(let i=1;i<=125;i++)sample(12+.1*i,{mode:"run"},hail);
  const depleted=sample(24.6,{mode:"run"},hail);
  assert.equal(depleted.armour,0);
  assert.ok(depleted.health<100);
  const dry=sample(24.7,{mode:"run"},hail,{kind:"train-ride"});
  assert.ok(dry.armour>0 && dry.health>depleted.health && dry.stamina>depleted.stamina);
  assert.deepEqual(sample(24.8,{health:7,maxHealth:14,armor:0,stamina:140,maxStamina:140},hail),
    {health:50,armour:0,stamina:100,weather:true});
  stats.reset();
  assert.deepEqual(sample(25),{health:null,armour:null,stamina:100,weather:false});
  assert.equal(sample(25.1,{}, {heat:1,heatFeel:"檐下较凉"}).weather,false);
  assert.equal(sample(25.2,{}, {heat:1,heatFeel:"日头正晒"}).weather,true);
});
test("local display, numeric and serif faces are WOFF2 and ship their OFL text", () => {
  const folder=path.join(__dirname,"../libs/city-shuttle-zine-20261216");
  for(const face of ["ZineNumber","ZineDisplay","ZineSerif","ZineDisplayRail","ZineSerifRail"]){
    const data=fs.readFileSync(path.join(folder,face+".woff2"));
    assert.equal(data.subarray(0,4).toString(),"wOF2");
    assert.equal(data.readUInt32BE(8),data.length);
  }
  assert.match(fs.readFileSync(path.join(folder,"OFL.txt"),"utf8"),/SIL OPEN FONT LICENSE/i);
});

test("a nearby conversation uses the open street cue only on the same floor and yields to activities", () => {
  const player={x:-956.2,y:.3775,z:1667.6};
  const item={kind:"street-life",phase:"shop-chat",x:-958.48,y:1.78,z:1664.96,range:5.5,label:"街坊「分两串，小的那串别放辣。」"};
  const other={...item,x:-960.2,label:"店主「好，红签才是辣的。」"};
  const frame={player,events:[other,{...item,phase:"browse",x:player.x,label:"路过"},item]};
  const read=(overrides={},mode="street",task=false)=>Zine.shopCaption({...frame,...overrides},mode,task);
  assert.equal(read(),item.label);
  assert.equal(read({events:[item,other]}),item.label);
  assert.equal(read({events:[other]}),other.label);
  for(const state of [{player:null},{events:[]},{player:{...player,y:4.56}},{player:{...player,z:1671}},
      {interaction:{dialogue:{}}},{sandbox:{active:true}},{sandbox:{wanted:1}},{vehicle:{kind:"cycle"}},
      {interaction:{nearby:{id:"ferry-fish-vendor"}}},{vehicleNearby:{id:"metro-0"}},
      {busStatus:{}},{ferryStatus:{}},{planeStatus:{}},{railStatus:{lineId:"L1"}},{railEvent:{}},{duel:{}}]) assert.equal(read(state),"");
  for(const mode of ["icey","gold","rail"])assert.equal(read({},mode),"");
  assert.equal(read({},"street",true),"");
});

test("touch players see the dial side, tap timing and latch hints without displacing tasks or rides",()=>{
  const player={x:-856.45,y:.3775,z:2244.21};
  for(const [key,label] of [["radio","左台 · 录茶水声"],["tea","绿灯 · 现在关水"],["parcels","敲右格 · 站到右边"]]){
    const nearby={id:"dial-tangxi-"+key,label};
    const f={player,interaction:{nearby}};
    assert.equal(Zine.shopCaption(f,"street",false,true),label);
    assert.equal(Zine.shopCaption(f,"street",false,false),"");
    assert.equal(Zine.shopCaption(f,"street",true,true),"");
    for(const overlay of [{vehicleNearby:{}},{railStatus:{}},{busStatus:{}},{ferryStatus:{}},
      {interaction:{nearby,dialogue:{}}},{interaction:{nearby:{id:"other",label}}}])
      assert.equal(Zine.shopCaption({...f,...overlay},"street",false,true),"");
  }
});
