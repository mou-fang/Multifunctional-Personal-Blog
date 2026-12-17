"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const N=require("../js/city-shuttle-night-lot"),Street=require("../js/city-shuttle-night-street");
const source=fs.readFileSync(path.join(__dirname,"../js/city-shuttle-night-card.js"),"utf8");

test("the night names ship as a local OFL face restricted to the missing characters",()=>{
  const folder=path.join(__dirname,"../libs/city-shuttle-zine-20261216");
  const font=fs.readFileSync(path.join(folder,"ZineDisplayNight.woff2"));
  assert.equal(font.subarray(0,4).toString(),"wOF2");
  assert.equal(font.readUInt32BE(8),font.length);
  assert.match(fs.readFileSync(path.join(folder,"OFL.txt"),"utf8"),/ZineDisplayNight: Noto Sans CJK SC Bold/);
  const css=fs.readFileSync(path.join(__dirname,"../css/city-shuttle-zine.css"),"utf8");
  const ranges=css.match(/ZineDisplayNight\.woff2[^}]*unicode-range:([^;}]+)/)?.[1];
  assert.ok(ranges);
  assert.equal(ranges.split(",").map(r=>String.fromCodePoint(parseInt(r.slice(2),16))).join(""),"俱凌吉咯嘛娃嬢律晨梅檀笃筷莫跺鸯鸳");
});

function setup(storage){
  const window={CityShuttleNightLot:N,localStorage:storage},actions=[];
  vm.runInNewContext(source,{window});
  const doc={createElement(tag){
    return {tag,ownerDocument:doc,children:[],dataset:{},attributes:{},textContent:"",
      appendChild(el){this.children.push(el);el.parent=this;},
      remove(){this.parent.children=this.parent.children.filter(other=>other!==this);},
      setAttribute(name,value){this.attributes[name]=value;}};
  }};
  const stage=doc.createElement("section"),api=window.CityShuttleNightCard;
  const hud=api.mount({stage,listen(el,key,cb){el[key]=cb;},act(key){actions.push(key);}});
  const card=stage.children[0],[header,line,bar]=card.children;
  const [e,f,wait]=bar.children;
  return {api,stage,hud,card,header,line,bar,e,f,wait,actions};
}
function view(){
  const street=Street.create({seed:128});
  return (player=N.SPAWN,minutes=720)=>{
    const clock={minutes,text:"12:00"};
    street.update({dt:0,time:1,eye:[player.x,player.y+1.66,player.z,player.yaw||0,0],
      clock,aspect:1.45,rain:0,player,busy:false});
    return {clock,player:{yaw:N.SPAWN.yaw,...player},nightStreet:street.view()};
  };
}
test("the in-game strip keeps the right target after leaving the clock, and yields on pause or leaving the block",()=>{
  const {stage,hud,card,header,line,wait,actions}=setup(),frame=view();
  assert.equal(card.hidden,true);
  assert.ok(hud.update(frame(),true,true));
  assert.equal(card.parent,stage);
  assert.equal(wait.textContent,"候场到21时");
  assert.equal(wait.attributes["aria-keyshortcuts"],"L");
  wait.click();assert.deepEqual(actions,["wait"]);
  const walking=frame(N.PT(13,2));
  assert.equal(walking.nightStreet.wait,null);
  assert.ok(hud.update(walking,true,true));
  assert.match(header.children[1].textContent,/巨幕/);
  assert.ok(wait.hidden&&line.hidden);
  assert.equal(hud.update(walking,false,true),false);
  assert.ok(card.hidden);
  assert.equal(hud.update(frame(N.PT(92,30)),true,true),false);
  assert.ok(card.hidden);
  hud.dispose();assert.equal(stage.children.length,0);
});

test("keys, second choices and pulse cues share one strip, with no stale event pointing elsewhere",()=>{
  const {hud,card,header,e,f,wait,actions}=setup(),frame=view();
  const approach=frame(),s=approach.nightStreet;
  s.world.event="dance";
  hud.update(approach,true,false);
  assert.equal(header.children[0].textContent,"霓虹不夜街");
  assert.match(header.children[1].textContent,/巨幕/);
  assert.match(wait.textContent,/^L /);
  const at=frame(N.NODES.screen),v=at.nightStreet;
  assert.ok(v.e);
  hud.update(at,true,false);
  assert.equal(e.textContent,"E "+v.e);
  assert.ok(f.hidden);
  Object.assign(v,{e:"高",f:"低",wait:null});
  Object.assign(v.world,{pulse:true,cue:"low"});
  hud.update(at,true,true);
  assert.equal(card.dataset.neonPulse,"on");assert.equal(card.dataset.neonCue,"low");
  assert.ok(!f.hidden&&wait.hidden);
  assert.equal(e.textContent,"高");assert.equal(f.textContent,"低");
  f.click();e.click();assert.deepEqual(actions,["F","E"]);
  hud.update(approach,true,true);
  assert.ok(e.hidden&&f.hidden&&!wait.hidden);
});

test("a rejected browser save or corrupt local data does not stop playing",()=>{
  const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  const {api}=setup(storage);
  api.save({v:2});assert.equal(map.size,0);
  api.save({v:1,stage:2});assert.equal(api.load().stage,2);
  storage.getItem=()=>"{";
  assert.equal(api.load(),null);
  const denied=setup({getItem(){throw Error("disabled");},setItem(){throw Error("quota");}});
  assert.doesNotThrow(()=>denied.api.save({v:1,stage:1}));
  assert.equal(denied.api.load(),null);
});
