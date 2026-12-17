/* MOD-02: a local, continuously walkable convenience counter in the
 * original Twin Wings podium. World pins, receipts and NPC visits share
 * validated game state; never accepts a score, clock or a pose in a UI packet. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleLonglightMart=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="longlight-mart",Y=.36,X=735.5,Z=1441,V=1;
  const point=(id,name,u,v)=>Object.freeze({id,name,x:X+u,y:Y,z:Z+v,u,v});
  const DOOR=point("mart-door","长明便利 · 正门",0,0);
  const SPAWN=Object.freeze({...point(ID,"花城西路 · 长明便利店",.16,9.55),yaw:0,pitch:-.022,siteId:"metro/block-flower-west-gateway"});
  const MARK=Object.freeze({...DOOR,id:ID,name:"花城西路 · 24h 长明便利"});
  const NODES=Object.freeze({
    till:point("till","收银台里侧",5.32,-3.08),
    cold:point("cold","冷柜 · 绿色豆奶和橙色汽水", -6.14,-5.63),
    bags:point("bags","留货台 · 014 和 041",8.39,-7.84),
    heat:point("heat","热食台 · 饭团和风挡",6.04,-11.34),
    guest:point("guest","收银台外侧",5.29,-6.13)
  });
  const SIZE=Object.freeze({left:724.80,right:746.70,back:1420.10,facade:1441,
    podium:{left:670.50,right:789.50,back:1414,front:1440,bottom:.36,top:7.36},gap:2.62,ceiling:4.03});
  Object.freeze(SIZE.podium);
  const QUEUE=Object.freeze([
    point("q-side","街沿候客",-.70,3.38),point("q-door","玻璃门",.16,.05),
    point("q-bend","绕开收银台",.86,-6.13),NODES.guest
  ]);
  const STAFF=Object.freeze([SPAWN,DOOR,point("rota-turn","绕过排队引导",1.9,-3.08),NODES.till]);
  const OUT=Object.freeze([NODES.guest,point("exit-bend","让过进店客",-.71,-6.13),
    point("exit-door","原玻璃门",-.66,.05),point("exit-side","归街沿",-.68,5.22)]);
  const FOOD=Object.freeze({
    citrus:Object.freeze({label:"橙汽水",price:7,color:[.97,.46,.13]}),
    soy:Object.freeze({label:"无糖豆奶",price:6,color:[.47,.80,.51]}),
    bag014:Object.freeze({label:"014 号纸袋",price:13,color:[.67,.54,.34]}),
    bag041:Object.freeze({label:"041 号纸袋",price:14,color:[.77,.65,.46]}),
    warm:Object.freeze({label:"热饭团",price:9,color:[.92,.48,.28]}),
    fresh:Object.freeze({label:"常温饭团",price:9,color:[.56,.74,.69]}),
    lost:Object.freeze({label:"作废小票",price:0,color:[.70,.70,.71]})
  });
  const SHOP=Object.freeze({
    citrus:Object.freeze({...FOOD.citrus,energy:30,health:10}),
    soy:Object.freeze({...FOOD.soy,energy:20,health:18})
  });
  // Continuous route found on the original courtyard and flower-west
  // footway. No road face, curb or public building moves for this store.
  const STREET=Object.freeze({id:"longlight-forecourt",name:"花城西路 · 长明便利前巷",type:"walk",width:1.3,
    points:Object.freeze([[812,.41,1442.5],[780.5,.3775,1442.5],[SPAWN.x,Y,SPAWN.z],[DOOR.x,Y,DOOR.z]].map(Object.freeze))});
  const ORDERS=Object.freeze([
    Object.freeze({id:"soda",name:"通勤阿茜",at:"cold",profile:11,accept:["citrus","soy"],
      body:["我说橙汽水，不是橙色的汽水。等等，就是那瓶橙色的。","无糖豆奶，瓶盖绿色。要不今晚跳的操都得重来。"],
      exact:["橙汽水","无糖豆奶"],gift:"瓶盖",proper:"阿茜把空瓶和瓶盖分开带回来，瓶盖内侧写了个「谢」。",
      corrected:"阿茜带着换对的那只瓶盖回来：这回我认颜色，也认字。",refund:"阿茜退完单，回来把退款夹在绿色环保票里：瓶子没喝，也照样能回收。"}),
    Object.freeze({id:"bag",name:"修表段叔",at:"bags",profile:8,accept:["bag041","bag014"],
      body:["我来领家里忘了拿走的饼干。玻璃门外吹乱了号码，请帮我核原单。","我拿我自己那包。两张牌字一模一样，可不许只比颜色。"],
      exact:["041 · 黄油饼，14 钞","014 · 盐苏打，13 钞"],gift:"14/41纸袋",proper:"段叔拿来另一只旧纸袋，给你演示倒过来读还是不一样。",
      corrected:"段叔把付错的那张夹在改过的后面，说：连我也经常把两个号码看反。",refund:"段叔把两只错袋送回留货格，重新自己挑，不让别的住户继续拿错。"}),
    Object.freeze({id:"heat",name:"末班车小林",at:"heat",profile:12,accept:["warm","fresh"],
      body:["末班只等半首歌，麻烦把饭团热一下，别把海苔热成信封。","我等会儿才上车，给我常温的。口袋又不是保温箱。"],
      exact:["热饭团","常温饭团"],gift:"暖手饭团",proper:"小林从末班站折回来，拿了个还温着的饭团，放在柜台另一边说算你的。",
      corrected:"小林写了张新贴纸：热是热，烫是烫。然后拎来一杯常温水。",refund:"小林回来拿自己落下的饭团券：今天实在赶不上，明晚再见。"})
  ]);
  const STATES=new Set(["proper","corrected","refund","missed"]);
  const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
  const int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const length=path=>path.slice(1).reduce((n,p,i)=>n+dist(p,path[i]),0);
  const SPEED=Object.freeze({arrive:2.65,leave:2.20,return:1.90});
  const LANE=Object.freeze({in:length(QUEUE),out:length(OUT)});
  const serviceTime=LANE.in/SPEED.arrive,visitTime=LANE.in/SPEED.return,outTime=LANE.out/SPEED.leave;
  const isNearby=p=>finite(p)&&Math.abs(p.y-Y)<.49&&p.x>SIZE.left-1.7&&p.x<SIZE.right+1.5&&p.z>SIZE.back-1&&p.z<Z+8;
  function nearby(p,reach){
    if(!isNearby(p))return null;
    let d=1.22,q=null;
    for(const a of Object.values(NODES)){
      const m=dist(a,p);
      if(m<d&&Math.abs(a.y-p.y)<.24&&(!reach||reach(p,a))){q=a;d=m;}
    }
    return q;
  }
  function sanitize(raw){
    raw=raw?.v===V?raw:{};
    const rows=[],used=new Set();
    for(const a of Array.isArray(raw.receipts)?raw.receipts.slice(0,3):[]){
      if(!a||!ORDERS.some(o=>o.id===a.id)||used.has(a.id)||!STATES.has(a.state)||!Object.hasOwn(FOOD,a.item))continue;
      rows.push({id:a.id,state:a.state,item:a.item,seen:a.seen===true});used.add(a.id);
    }
    return {v:V,rev:int(raw.rev,1000000),shifts:int(raw.shifts,1000000),best:int(raw.best,6),receipts:rows};
  }
  function sample(points,travel){
    let a=points[0];
    for(const b of points.slice(1)){
      const span=dist(a,b);
      if(travel<=span){
        const f=limit(travel/Math.max(.001,span),0,1);
        return {x:a.x+(b.x-a.x)*f,y:Y,z:a.z+(b.z-a.z)*f,yaw:Math.atan2(b.x-a.x,b.z-a.z),
          mode:f<.998?"walk":"wait"};
      }
      travel-=span;a=b;
    }
    return {x:a.x,y:Y,z:a.z,yaw:0,mode:"wait"};
  }
  function create({ledger,seed=49,reach}={}){
    let data=sanitize(ledger),active=null,shown=null,departures=[],serial=0,ticket=null,latest=null,notice="",hold=0,dirty=null,
      returning=null,returnDelay=0,chosen=null,sound=null,sounds=0,time=0,night=false,
      retail=false,pending=null,outbox=null,transaction=0,sip=null;
    const order=()=>active&&ORDERS[active.index];
    const spent=()=>active&&active.cases.length;
    const current=()=>({v:data.v,rev:data.rev,shifts:data.shifts,best:data.best,receipts:data.receipts.map(q=>({...q}))});
    function commit(){
      data.rev=Math.min(1000000,data.rev+1);dirty=current();
    }
    function say(text){notice=text;hold=6.8;}
    function beep(kind,q){sound={kind,q,event:++sounds};}
    function chooseVariant(o){
      // A store order is stable across panels and visits, not rerolled by a
      // mistaken scan. Later shifts alternate both similar-looking labels.
      const i=ORDERS.indexOf(o);
      return ((seed+(data.shifts*811)+(i*733)+(i===2?1:0))>>>0)%2;
    }
    function begin(){
      active={index:0,phase:"brief",age:0,guestAge:0,remaining:0,basket:"",attempts:0,cases:[],variant:chooseVariant(ORDERS[0]),read:false,oven:0};
      shown=null;returnDelay=0;chosen=null;retail=false;
      say("");beep("door",NODES.guest);
    }
    function advance(phase){
      active.phase=phase;active.age=0;
    }
    function complete(state,item){
      const o=order(),row={id:o.id,state,item:item||"lost",seen:false};
      active.cases.push(row);
      shown={order:o,item:row.item,state,until:time+6.8};
      departures.push({def:o,start:time});
      departures=departures.slice(-3);
      const line={proper:"这单对了，收据滑进纸夹。",corrected:"旧单作废，新单对上了。客人把两张一起留在夹里。",
        refund:"退的不是人，是这张错单。等客人回来会记得。",missed:"客人先去赶车。小林会回来看落下的东西。"};
      say(o.name+"："+line[state]);beep("paper",NODES.till);
      if(++active.index===ORDERS.length){
        advance("close");
      }else{
        active.variant=chooseVariant(order());active.basket="";active.read=false;active.attempts=0;active.oven=0;
        advance("brief");
      }
      active.remaining=0;active.guestAge=0;
    }
    function settle(){
      if(!active||active.phase!=="close"||active.cases.length!==3)return false;
      const score=active.cases.reduce((n,r)=>n+(r.state==="proper"?2:r.state==="missed"?0:1),0);
      data.shifts=Math.min(1000000,data.shifts+1);data.best=Math.max(data.best,score);
      data.receipts=active.cases.map(q=>({...q}));
      chosen={score};active=null;shown=null;returning=null;returnDelay=0;
      commit();beep("paper",NODES.till);
      say("范姐：三张单都落了账。留盏灯，看看谁会回来。");
      return true;
    }
    function tickReturn(dt,inside){
      if(active)return;
      if(returning){
        returning.age+=dt;
        if(returning.depart&&returning.age>=outTime){returning=null;returnDelay=0;}
        return;
      }
      if(!inside)return;
      const index=data.receipts.findIndex(r=>!r.seen);
      if(index<0)return;
      returnDelay+=dt;
      if(returnDelay>=4.2)returning={index,age:0,depart:false};
    }
    function reset(){
      active=null;shown=null;departures=[];returning=null;returnDelay=0;chosen=null;retail=false;
      latest=null;ticket=null;serial++;hold=0;notice="";sound=null;sip=null;
    }
    function ctx(p,dt,busy,minutes){
      const t=finite(p)&&Number.isFinite(dt)?limit(dt,0,.12):0;
      time+=t;if(sip&&time-sip.start>1.7)sip=null;night=Number.isFinite(minutes)&&(minutes>=1080||minutes<390);
      if(busy||!isNearby(p)){
        if(active||returning||chosen||latest)reset();
        return null;
      }
      const here=nearby(p,reach);
      if(retail&&here?.id!=="guest"&&!pending)retail=false;
      departures=departures.filter(a=>time-a.start<outTime);
      hold=Math.max(0,hold-t);
      if(shown?.until<=time)shown=null;
      if(active){
        active.age+=t;active.guestAge+=t;
        if(["gather","chosen","mismatch","warm","review"].includes(active.phase)){
          active.remaining-=t;
          if(active.remaining<=0)complete("missed","lost");
        }
        if(active.phase==="warm"){
          const was=active.oven;
          active.oven+=t;
          if(was<1.9&&active.oven>=1.9)beep("ready",NODES.heat);
          if(was<3.25&&active.oven>=3.25)beep("miss",NODES.heat);
        }
      }
      tickReturn(t,p.z<=Z+.75);
      const v=view(here);
      const stamp=[v.at,v.phase,v.e,v.f,v.pulse,v.item,v.customer,v.read,shown?.order.id,returning?.depart].join("/");
      if(stamp!==ticket){ticket=stamp;serial++;}
      latest={...v,serial};
      return latest;
    }
    function returnRow(){
      if(!returning||returning.depart)return null;
      return data.receipts[returning.index]||null;
    }
    function view(here){
      const o=order(),phase=active?.phase||"open",i=active?.variant||0,at=here?.id||"";
      const v={name:"长明便利 · 最后三张小票",at,phase,active:!!active,e:"",f:"",line:"",marker:NODES.till,read:false,
        score:chosen?.score??null,best:data.best,done:spent()??0,customer:o?.name||"",item:active?.basket||"",pulse:"",remaining:null};
      if(!active){
        const row=returnRow(),back=oFor(row?.id);
        v.line=hold>0?notice:night?"范姐：末班车一来，收银台就没有安静的时候。":"范姐：门永远开着，不想买东西也可以避个风。";
        if(at==="guest"&&retail){
          v.marker=NODES.guest;v.phase=pending?"payment":"shop";
          if(pending)v.line="正在使用游戏钱包结账。";
          else{
            v.line="饮品买来即喝。扣的是游戏纸钞。";
            v.e=SHOP.citrus.label+" · "+SHOP.citrus.price+" 钞";
            v.f=SHOP.soy.label+" · "+SHOP.soy.price+" 钞";
          }
          return v;
        }
        if(row&&returning.age>=visitTime){
          v.phase="returning";v.customer=back.name;
          v.line=back.name+"又从玻璃门进来了，停在柜台外。";
          if(at==="till"||at==="guest")v.f="听回访";
          if(at==="till")v.e="请客人先让个位";
        }else if(at==="till"){
          if(returning){
            if(!returning.depart)v.line=back.name+"正沿货架走过来。等到柜台，可听他说完或请他让位。";
            else v.line=(hold>0?notice+" ":"")+"等客人走出玻璃门，再接班。";
          }else{
            v.e="客串收银";if(chosen)v.phase="result";
          }
        }else if(at==="guest"){
          v.e="买饮品";v.marker=NODES.guest;
        }
        return v;
      }
      v.remaining=active.remaining>0?Math.ceil(active.remaining):null;
      if(phase==="close"){
        v.line=(hold>0?notice+" ":"")+"回收银台：把三张小票压在夹里。";
        if(at==="till")v.e="结班并登记";
        return v;
      }
      const planned=NODES[o.at];
      v.marker=phase==="brief"||phase==="chosen"||phase==="mismatch"||phase==="review"?NODES.till:planned;
      v.read=active.read;
      if(phase==="brief"){
        v.line=hold>0?notice+" 下一位："+o.name+"。":o.name+"在排队口。";
        if(at==="till"){v.e="接这一单";v.f="听顾客再说一次";}
      }else if(phase==="gather"){
        v.line=o.body[i];
        if(o.id==="soda")v.line+=" 去冷柜。";
        if(o.id==="bag")v.line=active.read?"原单："+o.exact[i]+"。把同号袋带到扫描台。":"去留货台核号码。";
        if(o.id==="heat")v.line+=" 去热食台。";
        if(at===o.at){
          if(o.id==="bag"){
            v.e=active.read?"拿 014 号袋":"核对两张小票";
            v.f=active.read?"拿 041 号袋":"先领 014 号袋";
          }else if(o.id==="soda"){v.e="拿橙汽水";v.f="拿无糖豆奶";}
          else{v.e="启动加热";v.f="拿常温饭团";}
        }
      }else if(phase==="warm"){
        const age=active.oven;
        v.pulse=age<1.9?"cold":age<3.25?"ready":"too-hot";
        v.line=age<1.9?"热食窗口是蓝灯。等绿灯长亮再取。":age<3.25?"绿灯长亮：现在取热饭团。":"黄灯亮，蒸汽把袋盖顶歪了。重做或选常温。";
        v.item="warm";
        if(at==="heat"){v.e=age>=3.25?"重做": "取出饭团";v.f="改拿常温";}
      }else if(phase==="chosen"){
        v.line=(hold>0?notice+" ":"")+FOOD[active.basket].label+" 拿在手里。回收银台核单。";
        if(at==="till")v.e="扫这件";
        if(at===o.at)v.f="放回再选";
      }else if(phase==="mismatch"){
        v.line="红灯：扫到「"+FOOD[active.basket].label+"」，原单是「"+o.exact[i]+"」。换对再扫，或者退掉错单。";
        v.pulse="wrong";
        if(at==="till"){v.e="撤单换货";if(active.guestAge>=serviceTime)v.f="退款";}
      }else if(phase==="review"){
        v.line="绿灯：小票与「"+FOOD[active.basket].label+"」对上了，"+FOOD[active.basket].price+" 钞。";
        v.pulse="right";
        if(at==="till"){
          v.f="撤单再核";
          if(active.guestAge>=serviceTime)v.e="打单交给客人";
          else v.line+=" 顾客正绕货架走到收银台。";
        }
      }
      return v;
    }
    function pick(item,sayText=""){
      active.basket=item;advance("chosen");beep("bag",NODES[order().at]);
      say(sayText);
    }
    function oFor(id){return ORDERS.find(o=>o.id===id);}
    function act(m,p){
      const k=m?.key;
      if(!latest||!["E","F"].includes(k)||m.serial!==serial||m.at!==latest.at||!(k==="E"?latest.e:latest.f))return false;
      const q=nearby(p,reach);
      if(!q||q.id!==latest.at)return false;
      const o=order(),phase=active?.phase;
      if(!active){
        if(pending)return false;
        if(q.id==="guest"&&retail){
          const sku=k==="E"?"citrus":"soy";
          pending={id:++transaction,sku};outbox={...pending};
        }else if(k==="E"&&q.id==="guest")retail=true;
        else if(k==="E"&&q.id==="till"&&!returning)begin();
        else{
          const row=returnRow(),def=oFor(row?.id);
          if(!row||returning.age<visitTime)return false;
          const heard=k==="F";
          returning.age=0;returning.depart=true;returning.heard=heard;
          if(heard){
            row.seen=true;
            say(row.state==="missed"?def.name+"是回来找失物的。他没抄近路，照原来的门进来的。":def[row.state]);
            commit();beep("return",NODES.guest);
          }else say(def.name+"点点头，沿原路折回门口。小票还没读，下回可再聊。");
          returning.row={...row};
        }
      }else if(phase==="brief"){
        if(k==="F")say(o.body[active.variant]);
        else{active.remaining=39;active.basket="";say("");advance("gather");}
      }else if(phase==="gather"){
        if(o.id==="soda")pick(k==="E"?"citrus":"soy");
        else if(o.id==="bag"){
          if(k==="E"&&!active.read){active.read=true;beep("paper",q);}
          else pick(k==="E"||!active.read?"bag014":"bag041");
        }else if(k==="E"){
          active.oven=0;advance("warm");beep("heat",q);
        }else pick("fresh");
      }else if(phase==="warm"){
        if(k==="F")pick("fresh");
        else if(active.oven<1.9){
          active.attempts++;say("拿早了，翻过来再热一次。");active.oven=0;beep("miss",q);
        }else if(active.oven<3.25)pick("warm");
        else{active.attempts++;active.oven=0;beep("heat",q);}
      }else if(phase==="chosen"){
        if(k==="F"){active.basket="";advance("gather");}
        else if(active.basket!==o.accept[active.variant]){
          active.attempts++;advance("mismatch");beep("miss",q);
        }else{advance("review");beep("scan",q);}
      }else if(phase==="mismatch"){
        if(k==="E"){active.basket="";advance("gather");beep("paper",q);}
        else complete("refund","lost");
      }else if(phase==="review"){
        if(k==="E")complete(active.attempts?"corrected":"proper",active.basket);
        else{active.attempts++;active.basket="";advance("gather");}
      }else if(phase==="close"){
        if(!settle())return false;
      }else return false;
      ticket=null;latest=null;serial++;return true;
    }
    function checkoutResult(result){
      if(!pending||result?.id!==pending.id||result.sku!==pending.sku||typeof result.ok!=="boolean")return null;
      const receipt=pending,sku=SHOP[receipt.sku];
      pending=null;retail=false;serial++;latest=null;ticket=null;
      if(!result.ok){
        say(result.reason==="funds"?"手里的游戏纸钞不够，范姐没扣钱。":"游戏钱包没扣款。可稍后再试。");
        return null;
      }
      sip={sku:receipt.sku,start:time};
      say("喝完"+sku.label+"。恢复耐力，也缓解天气消耗。");beep("scan",NODES.guest);
      return receipt;
    }
    function world(){
      let guest=null;
      if(returning){
        const row=returning.row||data.receipts[returning.index];
        const def=oFor(row?.id);
        if(def){
          const p=sample(returning.depart?OUT:QUEUE,returning.age*(returning.depart?SPEED.leave:SPEED.return));
          guest={...p,id:def.id,profile:def.profile,visit:true,gift:returning.heard?row.state:"",travel:returning.age*(returning.depart?SPEED.leave:SPEED.return)};
        }
      }else if(order()){
        const o=order(),dist=active.guestAge*SPEED.arrive;
        guest={...sample(QUEUE,dist),id:o.id,profile:o.profile,visit:false,travel:dist};
      }
      const leave=departures.map(a=>{
        const travel=(time-a.start)*SPEED.leave;
        return {...sample(OUT,travel),id:a.def.id,profile:a.def.profile,travel};
      });
      return {guest,leave,oven:active?.phase==="warm"?active.oven:null,state:latest?.pulse||"",visible:shown&&{...shown},basket:active?.basket||"",
        close:!!chosen,phase:active?.phase||"",onDuty:!!active,night,receipts:data.receipts.length,best:data.best,
        sip:sip?{sku:sip.sku,age:time-sip.start}:null};
    }
    return Object.freeze({update:ctx,act,reset,checkoutResult,
      takePurchase:()=>{const held=outbox;outbox=null;return held;},view:()=>latest,world,record:current,
      takeLedger:()=>{const r=dirty;dirty=null;return r;},takeSound:()=>{const r=sound;sound=null;return r;}});
  }
  return Object.freeze({ID,X,Y,Z,V,DOOR,SPAWN,MARK,NODES,SIZE,QUEUE,STAFF,OUT,FOOD,SHOP,STREET,ORDERS,SPEED,LANE,sample,nearby,create,sanitize});
});
