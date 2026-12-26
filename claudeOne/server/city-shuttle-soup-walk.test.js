"use strict";
// Only the two original neighbourhoods and the street between them. Exercise
// the production walking capsule, phone markers and the original laundry walk
// without building unrelated parts of the city or replaying the entire Worker.
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const G=require("../js/city-shuttle-geometry"),Scene=require("../js/city-shuttle-scene"),
  Streets=require("../js/city-shuttle-streets"),Fabric=require("../js/city-shuttle-fabric"),
  Life=require("../js/city-shuttle-life"),Phone=require("../js/city-shuttle-phone"),Soup=require("../js/city-shuttle-soup");
const {upload}=require("../scripts/city-shuttle-audit-physics.cjs");
const start=Scene.PLAYER_SPAWNS.find(p=>p.id==="loom-court-market");
const district=new Set(["loom-court","road-oldtown-south","rongqiao"]);
function localWorld(){
  const b=new G.Builder(),site=b.site;
  b.site=function(id,...args){return district.has(id)?site.call(this,id,...args):{};};
  Fabric.author(b);Streets.author(b);
  const d=path.join(__dirname,".."),wasm=fs.readFileSync(path.join(d,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(d,wasm)))).exports;
  const solids=upload(e,b.finish());
  const hooks={ground:(x,z,y,d=2)=>e.floor_height(x,z,y,d),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1,
    roofed:(x,y,z)=>e.static_camera_distance(x,y,z,x,y+24,z)<.985};
  const reach=(a,b)=>e.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98;
  return {e,hooks,solids,reach};
}
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function walk(world,rain,seal){
  const {e,hooks,reach}=world,life=new Life.World();
  life.people=life.people.filter(p=>[Soup.SELLER,Soup.CUSTOMER,"rongqiao-terrace-0"].includes(p.id));
  const seller=life.people.find(p=>p.id===Soup.SELLER),guest=life.people.find(p=>p.id===Soup.CUSTOMER);
  assert.ok(seller&&guest);
  const soup=Soup.create({people:life.people,anchors:life.activityAnchors,reach,roofed:hooks.roofed});
  let next,last,time=0,steps=0,metres=0,at,rise=0;
  const phone=Phone.create({starts:Scene.PLAYER_SPAWNS,setWaypoint:point=>{next=point;}});
  assert.equal(e.reset_player(start.x,start.y,start.z,start.yaw,start.pitch),1);
  const pose=()=>{
    const [x,y,z,yaw,,,speed]=new Float32Array(e.memory.buffer,e.state_ptr(),7);
    return {x,y,z,yaw,speed};
  };
  const dt=1/20;
  function tick(target=null,moving=false,action=null){
    const old=pose(),delta=target?Math.atan2(target.x-old.x,old.z-target.z)-old.yaw:0;
    e.player_tick(dt,moving?1:0,Math.atan2(Math.sin(delta),Math.cos(delta))/(1.7*dt),0);
    at=pose();time+=dt;steps++;
    assert.ok(distance(at,old)<.15&&at.y>.14&&at.speed<3.35);
    metres+=distance(old,at);
    rise=Math.max(rise,at.y);
    // Keep the local NPCs on their unmodified schedule as the player approaches the gallery.
    if(distance(at,Soup.door)<26){
      life.time=time;
      life.walk(dt,hooks,[at.x,at.y+1.6,at.z],null,{rain});
    }
    last=soup.update({order:phone.soupOrder(),action,p:at,eye:{...at,y:at.y+e.player_eye_height()},dt,time,rain});
    phone.frame({time,player:at,soup:last});
    return last;
  }
  function follow(until){
    let travelled=0;
    while(!until()){
      assert.ok(last&&next&&++travelled<4000,"lost route "+JSON.stringify({at,next,last}));
      assert.ok(!last.reason,last.reason);
      const target=next,limit=Math.ceil(distance(at,target)*14)+20;
      for(let i=0;next===target&&!until();i++){
        if(i>=limit)assert.fail("obstruction "+JSON.stringify({at,next,last}));
        tick(target,true);
      }
    }
  }
  const aim=(q,kind)=>{
    tick(q);assert.equal(last.at,kind,JSON.stringify({at,q,last}));
    return tick(q,false,last);
  };
  tick();
  assert.ok(phone.accept(phone.view().jobs.find(j=>j.kind==="soup").id).ok);
  tick();follow(()=>distance(at,Soup.shopfront)<.13);
  assert.equal(aim(seller.pose,"take").phase,"carry");
  if(rain){
    follow(()=>distance(at,Soup.paper)<1.3);
    tick(Soup.paper);
    assert.equal(last.at,"paper");
    if(seal==="ring"){
      // Pass the first shelf without activating it.
      const [, , , , [x,,z]]=Fabric.LANES.find(l=>l.id==="rongqiao-side-alley-5-1").points;
      while(at.z<Soup.paper.z+1.3&&time<280)tick({x,z:z+1},true);
      follow(()=>distance(at,Soup.ring)<1.3);
    }
    assert.equal(aim(Soup[seal],seal).seal,seal);
  }
  follow(()=>at.y>4.6&&Math.abs(at.x-Soup.door.x)<.25&&Math.abs(at.z-Soup.door.z+1.4)<.14);
  for(let wait=0;wait<600&&guest.activity!=="hang";wait++)tick(Soup.door);
  assert.equal(guest.activity,"hang");
  assert.equal(aim(guest.pose,"ask").phase,"check");
  const code=last.code;
  const ticket={x:Soup.door.x+(code==="36"?.76:-.64),z:Soup.door.z+.36};
  const result=aim(ticket,code);
  assert.equal(result.phase,"signed");assert.equal(result.rattle,0);
  assert.equal(phone.view().done,1);assert.equal(phone.cash(),670+216-result.loss);
  assert.equal(phone.save().soupStamp,seal||"plain");
  return {seal:seal||"plain",steps,metres,rise,wet:result.wet,loss:result.loss};
}
test("棉织巷 → 榕桥 → 晒台 · walk phone directions with the native capsule and deliver to the original resident",t=>{
  const world=localWorld();
  for(const [rain,seal] of [[0,""],[.73,"paper"],[.73,"ring"]]){
    const receipt=walk(world,rain,seal);
    assert.ok(receipt.metres>380&&receipt.rise>4.7);
    t.diagnostic(JSON.stringify({solids:world.solids,...receipt}));
  }
});
