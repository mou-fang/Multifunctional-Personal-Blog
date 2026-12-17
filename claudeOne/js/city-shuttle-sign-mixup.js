/* An optional trial menu at the real south end of the old noodle shop. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleSignMixup=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const ID="oldtown-sign-mixup",TITLE="招牌误会",ARRIVAL_ID="oldtown-crooked-arcade",Y=.36;
  const pt=(id,title,x,z,r=1.01)=>Object.freeze({id,title,x,y:Y,z,r}),xyz=(x,y,z)=>Object.freeze([x,y,z]);
  const N=Object.freeze({
    watch:pt("watch","骑楼面馆 · 掉字的小牌",-490.35,1387.45,.96),
    rack:pt("rack","骑楼面馆 · 两片搪瓷字",-490.70,1391.80,.96),
    mount:pt("mount","骑楼面馆 · 副牌挂钩",-490.25,1390.74,.86),
    cook:pt("cook","骑楼面馆 · 檐下试菜台",-490.75,1389.35,.77),
    serve:pt("serve","骑楼面馆 · 试吃交接角",-490.53,1392.76,.73)
  });
  const POST=Object.freeze({x:-488.194,y:2.05,z:1390.12,yaw:-Math.PI/2});
  const FIELD=Object.freeze({x:-490.5,y:Y,z:1389.74});
  const ACCESS=Object.freeze([[-515.96,1407.82],[-506.12,1403.72],[-497.93,1391.2],[-491.37,1388.15],[-490.35,1387.45]].map(Object.freeze));
  const GUEST_ROUTE="arcade-kitchen-lane", WALKER_ROUTE="oldtown-market",GUEST_ROUTES=Object.freeze([GUEST_ROUTE,WALKER_ROUTE]);
  const GUEST=Object.freeze({gate:xyz(-489.72,.381,1401.67),spur:xyz(-490.50,.381,1399.75),bend:xyz(-489.94,.36,1394.65),
    chair:xyz(-489.39,.36,1392.32),radius:4.1});
  const MENU=Object.freeze({
    soup:{glyph:"汤",sign:"汤面",order:"哦，是汤面。面细一点，再添一勺清汤。",name:"清汤细面",
      wrong:"先端来的是芝麻拌面，香是香，可我今天想喝口汤。",explain:"找回来的老字是「汤」。不再有人搬个空盆来问卖不卖面汤。",
      return:"今天我还是要那碗清汤细面，汤勺还挂在上回那边。",color:[.59,.25,.17]},
    dry:{glyph:"拌",sign:"拌面",order:"看清那个‘拌’了。芝麻宽面，别端一碗汤给我。",name:"芝麻宽面",
      wrong:"这碗漂着细面，是汤面。别倒掉，先放到热台，麻酱碗在另一边。",explain:"索性把临时写的「拌」留在副牌上，误打误撞的宽面成了今日招牌。",
      return:"还是那盘芝麻宽面。原来以为只剩个‘面’字，倒吃到了新做法。",color:[.18,.46,.48]}
  });
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),valid=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  const keyOk=k=>typeof k==="string"&&Object.hasOwn(MENU,k);
  const limit=(x,a,b)=>Math.min(b,Math.max(a,x));
  function clean(raw){
    const r=raw?.v===1?raw:{},kind=keyOk(r.kind)?r.kind:null;
    return {v:1,rev:Number.isSafeInteger(r.rev)&&r.rev>0&&r.rev<1e9?r.rev:0,kind,seen:!!kind&&r.seen===true};
  }
  function create({ledger,reach}={}){
    const saved=clean(ledger);
    let t=0,phase="idle",began=0,at=null,q=null,stamp="",serial=0,chosen=null,posted=saved.kind,
      angle=Math.PI,from=angle,turned=-20,prepared=null,meal=null,showBowl=saved.kind,dryKnob=0,chosenClue=0,
      awayAt=null,dirty=null,pending=!!saved.kind&&!saved.seen,guest=null,signals=[],seq=0,msg="",msgEnd=0,
      wet=false,busyLast=false,visitorDone=false,servedGuest=null,abortedGuest=null,calledAt=null;
    const sound=(kind,where=N.cook)=>{signals.push({kind,id:ID+"-"+kind,seq:++seq,x:where.x,y:where.y,z:where.z});if(signals.length>16)signals.shift();};
    function controlled(a,p){return valid(p)&&Math.abs(p.y-a.y)<.61&&dist(p,a)<=a.r&&(!reach||reach(p,a));}
    function field(p){return valid(p)&&Math.abs(p.y-Y)<.68&&dist(p,FIELD)<14.5;}
    function change(next){phase=next;began=t;msg="";msgEnd=0;}
    function say(next){msg=next;msgEnd=t+4.6;}
    function angleNow(){
      const f=1-limit((t-turned)/.46,0,1);return angle+(from-angle)*f*f;
    }
    function guestValid(raw){
      if(!raw||typeof raw.id!=="string"||!GUEST_ROUTES.some(route=>raw.id.startsWith(route+"-"))||!["approach","dwell","return"].includes(raw.phase))
        return null;
      return {id:raw.id,phase:raw.phase,liveSeconds:Number.isFinite(raw.seconds)?Math.max(0,raw.seconds):0};
    }
    function anchor(which="center"){
      const west=which===true||which==="west",street=which==="street",g=GUEST;
      const spur=street?[xyz(-515.72,.410,1407.52),xyz(-506.12,.400,1403.72),g.bend]:
        west?[xyz(-506.12,.400,1403.72),g.bend]:[g.spur,g.bend];
      const id=street?ID+"-old-market-entry":west?ID+"-west-entry":ID;
      const slot={id:id+"-trial",pose:g.chair,mode:"buy",yaw:Math.PI*.5,seconds:27,speed:1.34,inbound:spur,outbound:spur.slice().reverse()};
      return {id,facilityId:"block-oldtown-market-arcade/west-shop-sign",group:ID,capacity:1,groupCapacity:1,
        gate:{route:street?WALKER_ROUTE:GUEST_ROUTE,pose:street?xyz(-516.53,.410,1405.12):west?xyz(-506.12,.400,1403.72):g.gate,
          radius:street?5.3:west?5.75:g.radius,accepts:p=>!!p.pose&&!busyLast&&!visitorDone&&
          (phase==="revisit"?calledAt!==null:!street&&["rack","hang","prep","cooking","order"].includes(phase))&&
          (street?p.pose.x>-518.4&&p.pose.x<-515.8&&p.pose.z>1400.8&&p.pose.z<1409.4:
            west?p.pose.x>-512&&p.pose.x<-501&&p.pose.z>1403.2&&p.pose.z<1408.1&&(phase!=="revisit"||Math.abs(p.pose.x+506.12)<1.8):
            p.pose.x>-494.6&&p.pose.x<-487.5&&p.pose.z>1399.7&&p.pose.z<1406.1)},slots:[slot]};
    }
    function resetLocal(){
      if(guest&&guest.phase!=="return")abortedGuest=guest.id;
      chosen=null;posted=saved.kind;angle=from=Math.PI;turned=-20;
      meal=null;prepared=null;showBowl=saved.kind;dryKnob=chosenClue=0;guest=null;
      visitorDone=false;calledAt=null;awayAt=null;change("idle");
    }
    function target(p,busy){
      if(busy)return null;
      const sites=phase==="rack"?[N.rack,N.watch]:phase==="hang"?[N.mount,N.rack]:
        ["prep","cooking","order"].includes(phase)?[N.cook,N.serve]:
        phase==="revisit"?[N.serve,N.watch]:[N.watch];
      return sites.filter(s=>controlled(s,p)).sort((a,b)=>dist(a,p)-dist(b,p))[0]||null;
    }
    function view(p,busy){
      if(busy||!field(p))return null;
      const id=at?.id||"",kind=posted?MENU[posted]:null,received=guest?.phase==="dwell"&&guest.id!==servedGuest;
      const turning=phase==="hang"&&Math.abs(angleNow()-angle)>.30;
      let e,f,marker,line;
      switch(phase){
        case "idle":
          if(id!=="watch")return null;
          e="问问掉了哪个字";f="先看两张旧点菜单";
          line="大招牌没事，檐下的小牌只剩「面」。有人却拿个空盆来借汤。";
          marker=N.watch;break;
        case "rack":
          line="旧票写着清汤细面；临时菜单写芝麻宽面。选一片字装进旧副牌的缺口。";
          if(id==="rack"){e="拿「汤」字片";f="拿「拌」字片";}
          if(id==="watch")f="再对照旧点菜单";
          marker=N.rack;break;
        case "hang":
          line=turning?"搪瓷字片正在翻面，等槽口对上铜卡榫。":angle===0?"字面对巷口，铜卡榫开在上边。可以把字片压进挂槽。":
            "这个面朝墙，巷里只看见背面。翻到有字的一面再压挂钩。";
          if(id==="mount"){e="对着卡榫压入";f="翻过手里的字片";}
          else if(id==="rack"){e="放回搪瓷字，重新选";}
          marker=N.mount;break;
        case "prep":
        case "order":
          line=received?kind.order:wet?"檐里可以先做试菜，等避雨的人沿原路过来。":
            guest?.phase==="approach"?"有人沿骑廊走过来，先在试菜台准备一碗。":"字已经挂好，先把试菜备在檐下等人经过。";
          if(id==="cook"){e="盛清汤细面";f="拌芝麻宽面";}
          if(id==="serve"&&meal&&received)e="端出"+MENU[meal].name;
          marker=meal&&received?N.serve:N.cook;break;
        case "cooking":
          line=prepared==="soup"?"汤沿勺口落入白碗，细面舒展开。":"宽面从芝麻碟翻进蓝白碗，拌匀才出菜。";
          marker=N.cook;break;
        case "result":
          line=MENU[saved.kind].explain;break;
        case "revisit":
          line=received?MENU[saved.kind].return:calledAt===null?"副牌和原来那碗都在。举一下碗，招呼沿两条旧路来的客人。":
            guest?.phase==="approach"?"过路客听见碗沿响了，正沿骑廊走到试吃角。":"留下的碗亮在檐下，等有人沿原路过来。";
          if((id==="serve"||id==="watch")&&!saved.seen){
            if(calledAt===null)e="亮出留下的碗招呼";
            else if(received)e="记下这回的点单";
          }
          marker=N.serve;break;
        default:return null;
      }
      if(t<msgEnd&&msg)line=msg;
      return {title:TITLE,phase,at:id,e:e||null,f:f||null,marker:marker||null,line,angle,turning,chosen,posted,meal,
        listening:received,called:calledAt!==null,patron:received?guest.id:null,clues:chosenClue,kind:saved.kind};
    }
    function refresh(p,busy){
      at=target(p,busy);
      const v=view(p,busy),key=v?[v.phase==="prep"||v.phase==="order"?"order":v.phase,v.at,v.e,v.f,v.angle,v.chosen,v.posted,v.meal].join("|"):"";
      if(key!==stamp){stamp=key;serial++;}
      q=v?{...v,serial}:null;return q;
    }
    function update(p,dt,rain,busy=false,oldResident){
      const delta=limit(Number.isFinite(dt)?dt:0,0,.12);
      t+=delta;busyLast=busy;wet=Number.isFinite(rain)?rain>.60:wet;
      const oldGuest=guest;guest=guestValid(oldResident);
      if(servedGuest&&(!guest||guest.id!==servedGuest||guest.phase==="return"))servedGuest=null;
      if(abortedGuest&&(!guest||guest.id!==abortedGuest||guest.phase==="return"))abortedGuest=null;
      if(!visitorDone&&posted&&phase!=="idle"&&guest?.phase==="dwell"&&oldGuest?.phase!=="dwell")sound("order",N.serve);
      const inside=field(p);
      if(valid(p)&&!inside&&saved.kind&&!saved.seen)pending=true;
      if(pending&&inside&&!busy&&phase==="idle"&&saved.kind&&!saved.seen){
        pending=false;change("revisit");showBowl=saved.kind;sound("return",N.serve);
      }
      if(valid(p)&&!inside&&phase!=="idle"&&phase!=="result"){
        if(awayAt==null)awayAt=t;
        if(t-awayAt>6.5)resetLocal();
      }else if(inside)awayAt=null;
      if(phase==="cooking"&&t-began>=1.16){
        meal=prepared;prepared=null;showBowl=meal;change("order");sound("dish",N.cook);
      }else if(phase==="result"&&t-began>7.1)resetLocal();
      else if(phase==="revisit"&&saved.seen&&t-began>5.1)resetLocal();
      return refresh(p,busy);
    }
    function act(input,p){
      if(!q||!at||!controlled(at,p)||input?.serial!==q.serial||input.at!==at.id||
        !(input.key==="E"?q.e:input.key==="F"?q.f:false))return false;
      serial++;
      if(phase==="idle"){
        visitorDone=false;posted=null;meal=null;showBowl=null;chosen=null;
        if(input.key==="F")chosenClue=1;
        change("rack");sound("read",N.watch);
      }else if(phase==="rack"){
        if(at.id==="watch"){chosenClue=Math.min(2,chosenClue+1);say("一张是老厨子留的汤面票，一张是临时拌面的手写单。两样真的不一样。");sound("read",N.watch);}
        else{
          chosen=input.key==="E"?"soup":"dry";angle=from=Math.PI;turned=-20;
          change("hang");sound("tile",N.rack);
        }
      }else if(phase==="hang"){
        if(at.id==="rack"){chosen=null;change("rack");sound("tile",N.rack);}
        else if(input.key==="F"){from=angleNow();angle=angle===0?Math.PI:0;turned=t;sound("turn",N.mount);}
        else if(angle!==0||Math.abs(angleNow())>.30){
          say("缺口底边顶到了卡榫。等有字的一面翻到位，才压得进去。");sound("wrong",N.mount);
        }else{
          posted=chosen;chosen=null;change("prep");sound("latch",N.mount);
          if(guest?.phase==="dwell")sound("order",N.serve);
        }
      }else if(phase==="prep"||phase==="order"){
        if(at.id==="cook"){
          prepared=input.key==="E"?"soup":"dry";
          dryKnob=prepared==="dry"?t+1.16:0;
          change("cooking");sound(prepared==="soup"?"pour":"mix",N.cook);
        }else if(meal!==posted){
          say(MENU[posted].wrong);sound("wrong",N.serve);
        }else{
          showBowl=posted;visitorDone=true;servedGuest=guest.id;
          saved.rev=Math.min(999999999,saved.rev+1);saved.kind=posted;saved.seen=false;
          pending=false;dirty={...saved};change("result");sound("serve",N.serve);
        }
      }else if(phase==="revisit"){
        if(calledAt===null){calledAt=t;sound("call",N.serve);refresh(p,false);return true;}
        saved.seen=true;saved.rev=Math.min(999999999,saved.rev+1);
        visitorDone=true;servedGuest=guest.id;dirty={...saved};began=t;sound("read",N.serve);
      }else return false;
      refresh(p,false);return true;
    }
    function world(){
      return {phase,t,angle:angleNow(),posted,chosen,meal,prepared,showBowl,steam:posted==="soup"&&!!showBowl,
        cookProgress:phase==="cooking"?limit((t-began)/1.16,0,1):0,mixing:dryKnob>t,
        guest,kind:saved.kind,seen:saved.seen,wet,callLift:calledAt===null?0:Math.sin(Math.PI*limit((t-calledAt)/.72,0,1))*.198};
    }
    return Object.freeze({anchor,entryAnchors:()=>[anchor(),anchor("west"),anchor("street")],update,act,world,view:()=>q,releaseGuest:id=>!!id&&(servedGuest===id||abortedGuest===id),
      reset:()=>{resetLocal();servedGuest=null;pending=!!saved.kind&&!saved.seen;serial++;q=null;stamp="";signals=[];},
      takeLedger:()=>{const d=dirty;dirty=null;return d;},
      takeSounds:()=>{const e=signals;signals=[];return e;}});
  }
  return Object.freeze({ID,TITLE,Y,ARRIVAL_ID,N,POST,FIELD,ACCESS,GUEST_ROUTE,GUEST_ROUTES,GUEST,MENU,create,clean});
});
