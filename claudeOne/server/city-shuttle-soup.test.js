"use strict";
// Targeted controller tests. These use real Fabric coordinates, but intentionally
// simulate foot poses and sight, so they cannot certify a walkable WASM route.
const test=require("node:test"),assert=require("node:assert/strict");
const Phone=require("../js/city-shuttle-phone"),Soup=require("../js/city-shuttle-soup");
const Fabric=require("../js/city-shuttle-fabric"),G=require("../js/city-shuttle-geometry");
const shop=Fabric.VENDORS.find(p=>p.id===Soup.SELLER),deck=Soup.door,front=Soup.shopfront;
const look=(p,q)=>({...p,yaw:Math.atan2(q.x-p.x,p.z-q.z),speed:0});
const counter=look(front,shop),upstairs=look({...deck,z:deck.z-1.37},deck);
function run(rain=0,saved){
  const notes=[],targets=[],actor={id:Soup.CUSTOMER,path:{id:"north-covered-gallery-drying-deck-walk"},
    profile:{height:1.7},pose:{...deck},activity:"hang",waiting:2};
  const keeper={id:Soup.SELLER,mode:"vendor",pose:{...shop},shopCounter:"counter"};
  const waiting={activityTrip:{phase:"return"}};
  const anchors={index:{anchors:new Map([["counter",{shop:{},slots:[{id:"chair"}]}]])},
    active:new Map([["visitor",waiting]]),reserved:new Map([["chair","visitor"]])};
  const env={clear:true,roof:false,following:true,rain},game=Soup.create({people:[keeper,actor],anchors,
    reach:()=>env.clear,roofed:()=>env.roof});
  const phone=Phone.create({saved,starts:[{x:front.x+48,y:front.y,z:front.z,name:"老街口"}],
    notify:n=>notes.push(n),setWaypoint:p=>targets.push(p),following:()=>env.following});
  let t=0,p=counter,q;
  const tick=(point=p,action=null,dt=.05,extra={})=>{
    t+=dt;p={...point};
    q=game.update({p,dt,time:t,eye:{...p,y:p.y+1.64},order:phone.soupOrder(),action,rain:env.rain,...extra});
    phone.frame({time:t,player:p,soup:q});
    return q;
  };
  function go(to,speed=2.1){
    const begin=p,d=Math.hypot(to.x-p.x,to.y-p.y,to.z-p.z),n=Math.max(1,Math.ceil(d/.75));
    for(let i=1;i<=n;i++)tick({x:begin.x+(to.x-begin.x)*i/n,y:begin.y+(to.y-begin.y)*i/n,
      z:begin.z+(to.z-begin.z)*i/n,yaw:to.yaw??0,speed},null,d/(speed*n));
    return tick({...to,speed:0,yaw:to.yaw??0});
  }
  function tap(){return tick(p,q);}
  function draw(third=true){
    const controls={},audio=[],b=new G.Builder("living");
    game.rig(controls,{...p,showBody:third,bodyYaw:p.yaw},[p.x,p.y+1.64,p.z,p.yaw,-.12],t,true);
    controls.soupDraw?.(b,audio);
    const packet=b.finish();
    assert.equal(packet.objects.every(o=>o.values[17]===0),true);
    assert.ok(packet.objects.length<50);
    return {controls,audio,find:id=>packet.objects.find(o=>o.id.endsWith("/"+id))};
  }
  function accept(){
    const order=phone.view().jobs.find(j=>j.kind==="soup");
    assert.ok(phone.accept(order.id).ok);
    assert.equal(tick().phase,"shop");
    return order;
  }
  function check(){
    assert.equal(go(upstairs).at,"ask");
    assert.equal(tap().phase,"check");
    assert.ok(actor.waiting>=12);
    assert.equal(tick().at,null,"centre view cannot accidentally choose either ticket");
    return q.code;
  }
  function aim(code){
    const q=tick(look(upstairs,{x:deck.x+(code==="36"?.76:-.64),z:deck.z+.36}));
    assert.equal(q.at,code);return q;
  }
  tick();
  return {game,phone,env,keeper,actor,waiting,notes,targets,go,tick,tap,draw,accept,check,aim};
}
test("合興粉麵 · original shopkeeper, guest priority, low-speed sight, cancellation and physical return",()=>{
  const h=run(),order=h.accept();
  assert.equal(order.reward,216);
  assert.equal(h.draw().find("ceramic").values[0],-1321.66);
  h.keeper.hidden=true;assert.equal(h.tick().at,null);h.keeper.hidden=false;
  h.waiting.activityTrip.phase="dwell";assert.equal(h.tick().at,null);h.waiting.activityTrip.phase="return";
  h.env.clear=false;assert.equal(h.tick().at,null);h.env.clear=true;
  assert.equal(h.tick({...counter,speed:1.6}).at,null);
  const take=h.tick(counter);
  assert.equal(take.at,"take");assert.equal(take.speaker,Soup.SELLER);
  assert.equal(h.tap().phase,"carry");
  assert.equal(h.tick(counter,take).phase,"carry");
  assert.equal(h.draw().controls.soupHands.length,2);assert.ok(h.draw(false).find("lid"));
  h.go({...front,z:2303});assert.equal(h.go(counter).at,"return");h.tap();
  assert.equal(h.phone.view().job,null);assert.equal(h.phone.cash(),670);
  h.tick();assert.ok(h.draw().find("ceramic"));assert.ok(!h.draw().controls.soupHands);
  h.accept();h.tap();h.phone.cancel();h.tick();assert.ok(h.draw().find("ceramic"));
  h.accept();h.tap();h.tick(counter,null,.1,{occupied:true});assert.equal(h.phone.view().job,null);
  h.accept();h.tap();h.game.relocate();h.tick();assert.equal(h.phone.view().job,null);
  h.accept();h.tap();h.tick(counter,null,501);
  assert.equal(h.phone.view().job,null);assert.equal(h.phone.cash(),670);
});
test("北廊晒台 · wrong level, absent recipient, swapped code and stale input fail. Soup and classic orders pay once",()=>{
  const h=run(),order=h.accept();
  h.tap();assert.match(h.go({...upstairs,y:.38}).hint,/楼下/);
  assert.equal(h.tap().phase,"carry");h.actor.hidden=true;
  assert.equal(h.go(upstairs).at,null);h.actor.hidden=false;
  const code=h.check();
  assert.equal(h.draw().controls.soupGuest.id,Soup.CUSTOMER);
  const wrong=h.aim(code==="36"?"63":"36");
  assert.equal(h.tap().phase,"check");assert.equal(h.phone.cash(),670);
  const old=h.aim(code);
  assert.equal(h.tick(undefined,wrong).phase,"check");
  h.env.clear=false;assert.equal(h.tick(undefined,old).phase,"check");h.env.clear=true;
  h.aim(code);const signed=h.tap();
  assert.equal(signed.phase,"signed");assert.equal(h.phone.cash(),670+order.reward);
  assert.ok(h.draw().find("lid"));assert.equal(h.draw().controls.soupHands,undefined);
  const before=h.phone.cash();
  h.tick();h.tick(undefined,old);assert.equal(h.phone.cash(),before);
  const stamp=h.phone.save();assert.equal(stamp.soupCode,code);
  const repeat=run(0,stamp);
  repeat.tick(); // First phone frame supplied the position for nearby keepsakes.
  assert.ok(repeat.draw().find("thank-you-note"));
  assert.equal(repeat.accept().reward,0);repeat.tap();repeat.aim(repeat.check());repeat.tap();
  assert.equal(repeat.phone.cash(),before);assert.equal(repeat.phone.view().done,1);
  const delivery=h.phone.view().jobs.find(j=>j.kind==="delivery");
  assert.ok(h.phone.accept(delivery.id).ok);
  h.go(delivery.target);h.tick();assert.equal(h.phone.cash(),before+delivery.reward);
  assert.equal(h.phone.view().done,2);assert.equal(h.phone.save().soupStamp,"plain");
});
test("两种雨封 · a paper sleeve keeps the rim dry, a clamp damps running. A real wet handoff requires a seal",()=>{
  const raw=run(.73);raw.accept();raw.tap();
  assert.match(raw.go(upstairs).hint,/封口/);assert.equal(raw.tap().phase,"carry");
  const variants={};
  for(const type of ["paper","ring"]){
    const h=run(.73);h.accept();h.tap();
    const rack=Soup[type],near=look({...rack,x:rack.x+(type==="paper"?-1:1),y:.3775},rack);
    assert.equal(h.go(near).at,type);
    assert.ok(h.draw().find(type+"-rack"));const chosen=h.tap();
    assert.equal(chosen.seal,type);assert.equal(chosen.at,null);
    assert.ok(h.draw().find(type==="paper"?"paper-belt":"clasp-1"));
    assert.ok(h.draw().audio.some(s=>s.id==="soup-"+type));
    const shake=h.go({...near,x:near.x+28},5);
    if(type==="paper"){
      assert.ok(shake.rattle>0);
      assert.ok(h.draw().find("spilt-broth-0"));
    }else assert.equal(shake.rattle,0);
    const end=h.go(upstairs);
    assert.ok(h.draw().find("rain-bead-0"));
    variants[type]={wet:end.wet-chosen.wet,rattle:end.rattle};
    h.aim(h.check());const signed=h.tap();
    assert.equal(signed.phase,"signed");assert.equal(h.phone.save().soupStamp,type);
    assert.equal(h.phone.cash(),670+216-signed.loss);
  }
  assert.ok(variants.paper.wet<variants.ring.wet);
  assert.ok(variants.paper.rattle>variants.ring.rattle);
});
test("走到街口才下雨 · route changes never replace a manual pin, roof and pause protect the bowl",()=>{
  const h=run();h.accept();h.tap();
  h.env.following=false;
  const before=h.targets.length;
  h.env.rain=.88;assert.equal(h.tick(counter).rain,true);
  h.env.roof=true;
  const porch=h.go({...counter,z:2304});
  assert.equal(porch.target.name,"晾衣街二弄");assert.equal(h.targets.length,before);
  assert.ok(h.phone.locate("job").ok);
  assert.equal(h.targets.at(-1).name,porch.target.name);
  const dry=h.go({...porch.target});
  assert.equal(dry.wet,0);
  h.env.roof=false;
  const waiting=h.tick(undefined,null,0,{rain:.9});
  assert.equal(waiting.wet,0);assert.equal(waiting.loss,0);
  assert.ok(h.go(counter).wet>0);
  h.phone.resetTrip();h.tick();
  assert.equal(h.phone.cash(),670);
  assert.equal(h.draw().find("receipt-digit-0").values[11],porch.code.charCodeAt(0));
});
