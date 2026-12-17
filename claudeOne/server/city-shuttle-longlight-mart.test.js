'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../js/city-shuttle-longlight-mart');
const {NODES:N,DOOR,SPAWN}=M;
const copy=x=>JSON.parse(JSON.stringify(x));
function setup(opts={}){
  const g=M.create(opts);let p=N.till;
  const show=()=>g.update(p,0,false,22*60);
  function at(q){p=q;return show();}
  function step(n=1){let latest;for(let i=0;i<n;i++)latest=g.update(p,.1,false,22*60);return latest;}
  function actionAtCounter(key){
    for(let i=0;i<60&&!g.view()?.[key.toLowerCase()];i++)step();
    return act(key);
  }
  function act(key){
    const v=g.view();const q={key,serial:v.serial,at:v.at,score:99,paid:999,stamp:'fake',position:p};
    assert.ok(v[key.toLowerCase()],JSON.stringify(v));
    assert.equal(g.act(q,p),true);
    assert.equal(g.act(q,p),false,'stale packet committed twice');
    return show();
  }
  function begin(){at(N.till);act('E');assert.equal(g.view().phase,'brief');}
  function brief(){at(N.till);act('E');assert.equal(g.view().phase,'gather');}
  function scan(){at(N.till);return act('E');}
  function sale(){assert.equal(scan().phase,'review');actionAtCounter('E');}
  function close(){at(N.till);assert.equal(g.view().phase,'close');act('E');assert.equal(g.view().phase,'result');return g.takeLedger();}
  show();
  return {g,p:()=>p,at,step,act,actionAtCounter,begin,brief,scan,sale,close};
}
test('original façade registration shares the door, actual store bay and distinct height-checked positions',()=>{
  assert.equal(M.ID,SPAWN.id);assert.equal(DOOR.z,M.SIZE.facade);
  assert.ok(DOOR.x>M.SIZE.left&&DOOR.x<M.SIZE.right&&M.SIZE.gap>2.5&&M.SIZE.gap<2.9);
  assert.ok(Object.values(N).every(p=>p.x>M.SIZE.left&&p.x<M.SIZE.right&&p.z>M.SIZE.back&&p.z<DOOR.z));
  assert.equal(M.nearby(N.cold),N.cold);assert.equal(M.nearby(N.cold,()=>false),null);
  assert.equal(M.nearby({...N.till,y:4}),null);assert.equal(M.nearby(SPAWN),null);
  assert.deepEqual(M.QUEUE.at(-1),N.guest);
});
test('first shift can be perfect using three distinct puzzles, not a single instant handover',()=>{
  const r=setup();r.begin();
  r.brief();r.at(N.cold);r.act('F');assert.equal(r.g.view().item,'soy');r.sale();
  r.brief();r.at(N.bags);r.act('E');assert.match(r.g.view().line,/041.*14 钞/);
  r.act('F');assert.equal(r.g.view().item,'bag041');r.sale();
  r.brief();r.at(N.heat);r.act('E');assert.equal(r.g.view().pulse,'cold');
  assert.equal(r.step(21).pulse,'ready');r.act('E');
  assert.equal(r.g.takeLedger(),null);
  assert.equal(r.g.world().basket,'warm');r.sale();
  const led=r.close();
  assert.equal(r.g.view().score,6);assert.equal(led.shifts,1);assert.equal(led.rev,1);
  assert.equal(led.best,6);
  assert.deepEqual(led.receipts.map(x=>[x.id,x.item,x.state]),
    [['soda','soy','proper'],['bag','bag041','proper'],['heat','warm','proper']]);
});
test('mismatch compares the real basket and original receipt; physically picking a replacement differs from a refund',()=>{
  const r=setup();r.begin();r.brief();r.at(N.cold);r.act('E');
  const bad=r.scan();assert.equal(bad.phase,'mismatch');assert.match(bad.line,/橙汽水.*无糖豆奶/);
  r.act('E');assert.equal(r.g.view().phase,'gather');assert.equal(r.g.view().item,'');
  r.at(N.cold);r.act('F');r.sale();
  r.brief();r.at(N.bags);r.act('F');
  assert.equal(r.scan().phase,'mismatch');assert.match(r.g.view().line,/014.*041/);
  r.actionAtCounter('F');
  assert.equal(r.g.world().visible.item,'lost');
  r.brief();r.at(N.heat);r.act('E');r.act('E');assert.equal(r.g.view().pulse,'cold');
  assert.equal(r.step(35).pulse,'too-hot');r.act('E');assert.equal(r.g.view().pulse,'cold');
  r.step(20);r.act('E');r.sale();
  const led=r.close();assert.equal(led.best,3);assert.deepEqual(led.receipts.map(x=>x.state),['corrected','refund','corrected']);
});
test('customer IDs, physical movement, object reason and seen marks return from a real order outcome across reload',()=>{
  const r=setup();r.begin();r.brief();r.at(N.cold);r.act('E');assert.equal(r.scan().phase,'mismatch');r.actionAtCounter('F');
  r.brief();r.at(N.bags);r.act('E');r.act('F');r.sale();
  r.brief();r.at(N.heat);r.act('E');r.step(20);r.act('E');r.sale();
  const led=copy(r.close());assert.equal(led.receipts[0].state,'refund');
  const s=setup({ledger:led});
  s.step(44);
  const entry=copy(s.g.world().guest);assert.equal(entry.id,'soda');assert.equal(entry.mode,'walk');
  s.step(77);
  assert.ok(Math.hypot(s.g.world().guest.x-entry.x,s.g.world().guest.z-entry.z)>5);
  assert.equal(s.g.view().f,'听回访');
  s.act('F');assert.match(s.g.view().line,/退款/);
  assert.equal(s.g.world().guest.gift,'refund');
  assert.equal(s.g.takeLedger().receipts[0].seen,true);
  assert.equal(s.g.takeLedger(),null);
});
test('leaving or replaying an inactive area cannot settle, and one timer miss does not soft-lock a shift',()=>{
  let block=false;
  const r=setup({reach:()=>!block});
  r.begin();r.brief();const v=r.at(N.cold);
  assert.equal(r.g.act({serial:v.serial,at:v.at,key:'F'},N.till),false);
  block=true;
  assert.equal(r.g.act({serial:v.serial,at:v.at,key:'F'},N.cold),false);
  block=false;
  r.at(N.cold);r.step(411);assert.equal(r.at(N.till).phase,'brief');
  assert.equal(r.g.world().visible.state,'missed');
  assert.equal(r.g.takeLedger(),null);
  r.g.update(SPAWN,.1,false,12*60);assert.equal(r.g.view(),null);
  assert.equal(r.at(N.till).phase,'open');assert.equal(r.g.takeLedger(),null);
});
test('a later shift changes the exact label and target temperature, settings cannot mint customer data',()=>{
  const raw={v:1,rev:1000001,best:100,shifts:1,receipts:[
    {id:'heat',state:'fiction',item:'warm'}, {id:'soda',state:'proper',item:'soy',seen:true},
    {id:'soda',state:'refund',item:'lost'}, {id:'bag',state:'refund',item:'lost'}
  ]};
  const r=setup({ledger:raw});assert.equal(r.g.record().best,0);assert.equal(r.g.record().rev,0);
  assert.equal(r.g.record().receipts.length,1);
  r.begin();r.brief();r.at(N.cold);r.act('E');r.sale();
  r.brief();r.at(N.bags);r.act('E');assert.match(r.g.view().line,/014.*13 钞/);r.act('E');r.sale();
  r.brief();r.at(N.heat);r.act('F');r.sale();
  assert.deepEqual(r.close().receipts.map(x=>x.item),['citrus','bag014','fresh']);
});
test('taking an order or hearing a comeback never skips the customer path or replaces a walking-out customer',()=>{
  const s=setup();s.begin();
  const start=s.g.world().guest;
  s.brief();
  const whilePicking=s.g.world().guest;
  assert.equal(whilePicking.x,start.x);assert.equal(whilePicking.z,start.z);
  s.at(N.cold);s.act("F");s.scan();
  assert.equal(s.g.view().e,"","could serve before the customer arrived");
  let last=s.g.world().guest;
  for(let i=0;i<90&&!s.g.view().e;i++){
    s.step();const n=s.g.world().guest;
    assert.ok(Math.hypot(n.x-last.x,n.z-last.z)<=M.SPEED.arrive*.1001);last=n;
  }
  assert.equal(s.g.view().e,"打单交给客人");
  assert.ok(Math.hypot(last.x-N.guest.x,last.z-N.guest.z)<.001);
  s.act("E");
  assert.equal(s.g.world().leave[0].id,'soda');
  s.step(45);
  assert.equal(s.g.world().leave[0].id,'soda');
  assert.notEqual(s.g.world().leave[0].z,N.guest.z);
  s.step(65);assert.equal(s.g.world().leave.length,0);
  const back=setup({ledger:{v:1,rev:1,shifts:1,receipts:[{id:'soda',state:'proper',item:'soy'}]}});
  back.step(104);
  assert.equal(back.g.view().f,"");
  while(!back.g.view().f)back.step();
  const b=back.g.world().guest;
  back.act('F');
  const c=back.g.world().guest;
  assert.ok(Math.hypot(c.x-b.x,c.z-b.z)<.001);
});

test('pay only actual in-game paper cash once; invalid, underfunded, stale and replayed sales cannot mint supplies',()=>{
  const Phone=require('../js/city-shuttle-phone');
  const r=setup(),wallet=Phone.create();
  r.at(N.guest);
  assert.equal(r.g.view().e,'买饮品');
  r.act('E');assert.equal(r.g.view().phase,'shop');assert.match(r.g.view().f,/6 钞/);
  r.act('F');assert.equal(r.g.view().phase,'payment');
  const request=r.g.takePurchase();
  assert.deepEqual(request,{id:1,sku:'soy'});
  assert.equal(r.g.takePurchase(),null);
  assert.equal(r.g.checkoutResult({id:1,sku:'citrus',ok:true}),null);
  const yes=wallet.buyMart({...request,price:0,realPayment:"no"});
  assert.deepEqual(yes,{...request,ok:true});
  assert.equal(wallet.cash(),664);assert.equal(wallet.save().cash,664);
  assert.ok(wallet.view().ledger[0].label.includes('无糖豆奶'));
  assert.deepEqual(wallet.buyMart(request),yes);
  assert.equal(wallet.cash(),664);
  assert.deepEqual(r.g.checkoutResult(yes),request);
  assert.equal(r.g.checkoutResult(yes),null);
  assert.match(r.at(N.guest).line,/恢复耐力/);
  r.act('E');r.act('E');
  const second=r.g.takePurchase(),poor=Phone.create({saved:{version:1,cash:5}});
  const no=poor.buyMart(second);
  assert.equal(no.ok,false);assert.equal(no.reason,'funds');assert.equal(poor.cash(),5);
  assert.equal(r.g.checkoutResult(no),null);
  assert.match(r.at(N.guest).line,/没扣钱/);
  assert.equal(wallet.buyMart({id:2,sku:'__proto__'}).ok,false);
  assert.equal(wallet.buyMart({id:2,sku:['soy']}).ok,false);
  assert.equal(wallet.buyMart({id:2,sku:{toString:()=> 'soy'}}).ok,false);
  assert.equal(wallet.buyMart({id:1,sku:'citrus'}).ok,false);
  assert.equal(wallet.cash(),664);
});
test('a drank game drink improves the existing energy and weather reserve, not armour or combat HP',()=>{
  const {streetVitals}=require('../js/city-shuttle-zine');
  const vit=streetVitals();let t=0;
  for(let i=0;i<150;i++){
    t+=.1;
    vit.read({time:t,player:{mode:'run'},weather:{exposure:1,hail:1,heat:.7,heatFeel:'日头正晒'}},true);
  }
  const frame={time:t,player:{mode:'run'},weather:{exposure:1,hail:1}};
  const old=vit.read(frame,true);
  assert.ok(old.health<100&&old.stamina<100);
  assert.equal(vit.supply(M.SHOP.soy.health,M.SHOP.soy.energy),true);
  const next=vit.read(frame,true);
  assert.ok(next.health>old.health&&next.stamina>old.stamina);
  assert.equal(next.armour,old.armour);
  assert.equal(vit.read({...frame,player:{health:37,maxHealth:100,mode:'run'}},true).health,37);
  assert.equal(vit.supply(NaN,20),false);
});

test('real flower-west sidewalk, original storefront opening, actual shelves and both queue lanes all pass native capsule',t=>{
  const fs=require('node:fs'),path=require('node:path'),S=require('../js/city-shuttle-scene'),City=require('../js/city-shuttle-city');
  const dir=path.resolve(__dirname,'..'),url=fs.readFileSync(path.join(dir,'js/city-shuttle-engine-url.js'),'utf8').split('"')[1];
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(dir,url)))).exports;
  const data=S.buildPacket().packed,s=S.STRIDE;
  let solids=0;
  for(let i=17;i<data.length;i+=s)if(data[i]>.5)solids++;
  assert.ok(data.length/s<460000);
  const ptr=e.scene_buffer(solids);
  const out=new Float32Array(e.memory.buffer,ptr,solids*s);
  for(let i=0,j=0;i<data.length;i+=s)if(data[i+17]>.5){out.set(data.subarray(i,i+s),j);j+=s;}
  assert.equal(e.scene_commit(solids),solids);
  assert.equal(City.MAP.landmarks.find(q=>q.id===M.ID),M.MARK);
  assert.equal(City.MAP.martWalk,M.STREET);
  assert.equal(S.PLAYER_SPAWNS.find(q=>q.id===M.ID),M.SPAWN);
  for(let i=0;i<=24;i++){
    const x=M.X-1.02+i*.085;
    for(const dz of [-.4,-.2,0,.2,.4]){
      const z=M.Z+dz,y=e.floor_height(x,z,.6,.6);
      assert.ok(Number.isFinite(y)&&Math.abs(y-.36)<.029);
      for(const h of [.35,.8,1.36,1.63])assert.equal(e.static_space_clear(x,y+h,z,.26),1,"door aperture "+[x,z,h]);
    }
  }
  const state=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  function walk(pts,label){
    const a=pts[0];assert.equal(e.reset_player(a.x,a.y,a.z,a.yaw??0,0),1);
    let metres=0,ticks=0;
    for(const q of pts.slice(1)){
      let stalled=0;
      for(let i=0;i<1800;i++){
        const [x,y,z,a]=state(),d=Math.hypot(q.x-x,q.z-z);
        if(d<.11)break;
        const b=Math.atan2(q.x-x,z-q.z)-a;
        e.player_tick(1/60,17,Math.atan2(Math.sin(b),Math.cos(b))*60/1.7,0);
        const [ax,ay,az]=state(),move=Math.hypot(ax-x,az-z);
        metres+=move;ticks++;
        assert.ok(Math.abs(ay-y)<.16,label+' unwalkable rise');
        stalled=move<.0001?stalled+1:0;
        if(stalled>10)break;
      }
      const [x,y,z]=state();
      assert.ok(Math.hypot(q.x-x,q.z-z)<.12&&Math.abs(q.y-y)<.07,
        label+' actual position '+JSON.stringify({q,x,y,z}));
    }
    return {metres,ticks};
  }
  const pt=(u,v)=>({x:M.X+u,y:M.Y,z:M.Z+v});
  const trace=M.STREET.points.map(([x,y,z])=>({x,y,z})).concat(M.STAFF.slice(2));
  const aisle=[N.till,N.cold,N.till,pt(8.05,-3.08),pt(8.05,-6.20),N.bags,
    pt(5.8,-8.22),N.heat,pt(5.67,-7.62),pt(8.05,-6.20),N.guest];
  const full=[...trace,...aisle.slice(1)];
  const forward=walk(full,'street to aisle'),reverse=walk(full.slice().reverse(),'aisle to street');
  assert.ok(forward.metres>100&&reverse.metres>100);
  const patrons=walk([...M.QUEUE,...M.OUT.slice(1)],'customer both directions');
  assert.ok(patrons.metres>28);
  t.diagnostic(JSON.stringify({forward,reverse,patrons,objects:data.length/s,solids}));
});

test('a bought bottle physically follows the shared drink rig, and leaving removes the visual pose',()=>{
  const G=require('../js/city-shuttle-geometry'),L=require('../js/city-shuttle-longlight-mart-lot');
  const r=setup();
  r.at(N.guest);r.act("E");r.act("F");
  const req=r.g.takePurchase();r.g.checkoutResult({...req,ok:true});
  r.step(6);
  const observer={...N.guest,bodyYaw:0,pitch:0,yaw:Math.PI},camera=[observer.x,1.9,observer.z-2];
  const game=r.g,b=new G.Builder("test");
  const hand=L.grip(game.world(),false);
  assert.ok(hand[1]>1.25);
  assert.equal(L.draw(b,[],game,camera,observer,2,false),1);
  const visible=b.objects.find(x=>x.id.endsWith('/shopping-carry'));
  assert.ok(visible&&visible.values[1]-observer.y>1.20);
  r.at(SPAWN);assert.equal(L.grip(game.world(),false),null);
});

test('starting another shift waits for a returning guest to physically exit, whether heard or deferred',()=>{
  const ledger={v:M.V,shifts:1,best:4,rev:4,receipts:[{id:'bag',item:'bag041',state:'proper',seen:false}]};
  function scenario(key){
    const g=M.create({ledger}),p=N.till;
    let v=g.update(p,0,false,1340);
    const old={key:'E',serial:v.serial,at:v.at};
    for(let i=0;i<73;i++)v=g.update(p,.1,false,1340);
    assert.equal(g.world().guest.id,'bag');
    assert.equal(g.world().guest.visit,true);
    assert.equal(g.world().guest.mode,'walk');
    assert.equal(v.e,'');
    assert.equal(g.act({key:'E',serial:v.serial,at:v.at},p),false);
    assert.equal(g.act(old,p),false);
    for(let i=0;i<100&&!v.f;i++)v=g.update(p,.1,false,1340);
    assert.equal(v.f,'听回访');
    const atCounter=g.world().guest;
    assert.equal(v.e,'请客人先让个位');
    assert.ok(Math.hypot(atCounter.x-N.guest.x,atCounter.z-N.guest.z)<.01);
    assert.equal(g.act({key,serial:v.serial,at:v.at},p),true);
    const justLeft=g.world().guest;
    assert.ok(Math.hypot(justLeft.x-atCounter.x,justLeft.z-atCounter.z)<.01);
    assert.equal(!!g.takeLedger(),key==='F');
    assert.equal(g.record().receipts[0].seen,key==='F');
    let lastGuest=justLeft;
    for(let i=0;i<Math.ceil(M.LANE.out/M.SPEED.leave/.1)+2;i++){
      v=g.update(p,.1,false,1340);
      const next=g.world().guest;
      if(!next)break;
      assert.equal(next.id,'bag');
      assert.ok(Math.hypot(next.x-lastGuest.x,next.z-lastGuest.z)<=.221);
      assert.equal(v.e,'');
      lastGuest=next;
    }
    assert.ok(Math.hypot(lastGuest.x-M.OUT.at(-1).x,lastGuest.z-M.OUT.at(-1).z)<=.221);
    assert.equal(g.world().guest,null,'returning guest completed the physical outbound path');
    assert.equal(v.e,'客串收银');
    assert.equal(g.act({key:'E',serial:v.serial,at:v.at},p),true);
    assert.equal(g.world().guest.visit,false);
    assert.equal(g.world().guest.id,'soda');
  }
  scenario('F');scenario('E');
});
