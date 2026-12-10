/* One continuous batch through the forest yard, from feeding trough to sealed sample. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-701-sites"):root.CityShuttle701Sites,
    node?require("./city-shuttle-701-pen"):root.CityShuttle701Pen,
    node?require("./city-shuttle-701-machine"):root.CityShuttle701Machine,
    node?require("./city-shuttle-swarm-creatures"):root.CityShuttleSwarmCreatures);
  if(node)module.exports=api;
  if(root)root.CityShuttle701=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Sites,Pen,Machine,Mesh){
  "use strict";
  var SITE=Sites.SITE,ID="forest-701-batch",KEEPER="forest-701-keeper",CARRY="forest-701-vial";
  var MANAGER=Object.freeze([-33.5,0,13.5]),DESK=Object.freeze([-33.62,0,12.25]);
  var steps=["offer","feed","press","fill","sample","report","done"];
  var hints=[
    "到林缘 701 场的西侧观察通道，找饲养员吴茵。",
    "到西侧喂养窗前，在投料杆旁按 E。巨虫吃完会沿槽走向中段。",
    "隔着观察窗跟到厂棚中段，等盾虫进槽，再在压环台按 E。",
    "沿软管往东走，等分离罐的计量槽稳定，在东侧灌装台按 E。",
    "等取样罐装满，从灌装台右边的取样架拿走带封签的一瓶。",
    "抱着同一瓶样品沿观察道往西走，交给吴茵登记留样。",
    "本批 701 已装罐。留样瓶在吴茵面前的工单桌上。"
  ];
  var DIRECT={"forest-701-feed":"plant-start-feed","forest-701-press":"plant-start-press",
    "forest-701-fill":"plant-start-fill","forest-701-sample":"plant-take-vial","forest-701-receipt":"plant-file-vial"};
  var CLOSE={id:"close",label:"结束对话"},PI=Math.PI;
  var WORKER={...Actors.PROFILES[16],id:"forest-yard-overalls",top:[.34,.393,.284],bottom:[.23,.267,.239],
    longHair:false,reflective:true,hat:[.707,.649,.420],bag:false};
  var RUNNER={...Actors.PROFILES[18],top:[.441,.359,.253],bottom:[.222,.254,.232],hat:[.622,.653,.507]};
  function clamp(t){return Math.max(0,Math.min(1,t));}
  function smooth(t){t=clamp(t);return t*t*(3-2*t);}
  function windowAt(t,from,to){return smooth((t-from)/(to-from));}
  function approach(a,b,t){return a+(b-a)*t;}
  function world(x,y,z){return {x:SITE.x+x,y:SITE.y+y,z:SITE.z+z};}
  function closeTo(p,r){return p&&Math.hypot(p.x-SITE.x,p.z-SITE.z)<r;}
  function fixture(point){return world(...point);}
  function station(step,label,physical,reached){
    var id=step==="report"?"forest-701-receipt":"forest-701-"+step;
    return {target:{id:id,kind:"object",speaker:label,label:label,reach:1.92,requiresSight:true,taskId:ID,
      entry:{[step]:id},locate:function(context){return reached(context.plant)?fixture(physical()):null;}},
      node:{text:label,choices:[{id:DIRECT[id],label:label,advance:step,
        allowed:function(context){return context.plant?.ready===step&&(step!=="sample"||!context.carry);},
        unavailable:"等上一道工序完成。"},CLOSE]}};
  }
  var feedStation=station("feed","推下喂养轨的投料杆",function(){return Pen.FIXTURES.console;},function(s){return s?.joined;});
  var pressStation=station("press","合上脱膜槽的压环",function(){return Machine.MARKS.press;},function(s){return s?.ready==="press";});
  var fillStation=station("fill","放行 701 灌装阀",function(){return Machine.MARKS.fill;},function(s){return s?.ready==="fill";});
  var sampleStation=station("sample","拿走带封签的 701 样瓶",function(){return Machine.MARKS.sample;},function(s){return s?.ready==="sample";});
  var receiptStation=station("report","把留样瓶放上吴茵的登记桌",function(){return [DESK[0],1.07,DESK[2]+.22];},function(s){return s?.ready==="report";});
  var taskTargets=[KEEPER,feedStation.target.id,pressStation.target.id,fillStation.target.id,sampleStation.target.id,receiptStation.target.id,null];
  var MISSION={tasks:[{id:ID,title:"跟完这一罐 701",restartAt:"offer",steps:steps.map(function(step,i){
    return {id:step,status:i===0?"available":i===steps.length-1?"complete":"active",targetId:taskTargets[i],instruction:hints[i]};
  })}],targets:[
    {id:KEEPER,kind:"person",actorId:KEEPER,speaker:"饲养员吴茵",label:"和林缘饲养员吴茵谈谈",
      reach:2.17,requiresSight:true,taskId:ID,entry:{offer:"plant-ask",done:"plant-repeat"},
      locate:function(){return world(MANAGER[0],1.48,MANAGER[2]);}},
    feedStation.target,pressStation.target,fillStation.target,sampleStation.target,receiptStation.target
  ],nodes:{
    "plant-ask":{text:"这批盾虫刚换完壳，壳纹里全是会拖丝的膜。投料后沿外廊跟着看，等它自己钻进压环，再让脱下来的东西走后面的罐。你也可以在窗外看自动批，不用进槽。",
      choices:[{id:"plant-join",label:"接手这一批",advance:"offer",allowed:function(context){return context.plant?.available&&!context.carry;},
        unavailable:"这一批正在运行，等装罐结束。"},
      {id:"plant-origin",label:"这里和体育场有什么关系？",next:"plant-origin-branch"},CLOSE]},
    "plant-origin-branch":{text:"体育场的回巢台用的就是这个场做的介质。标签印了两行字，一行是‘回家’，一行是‘听错就别过来’。那次雨洪台是怎么响的，你得去问沈芮。",
      choices:[{id:"plant-back",label:"回到批次操作",next:"plant-ask"},CLOSE]},
    "plant-repeat":{text:"留样在桌上。下批还能再做。前面是大虫吃饭的地方，后面才是我们收东西的地方。",
      choices:[{id:"plant-reset",label:"重新接一批",restart:"offer",allowed:function(context){return context.plant?.available&&!context.carry;}},
        {id:"plant-origin",label:"回巢台用的是什么？",next:"plant-origin-branch"},CLOSE]},
    [feedStation.target.id]:feedStation.node,[pressStation.target.id]:pressStation.node,[fillStation.target.id]:fillStation.node,
    [sampleStation.target.id]:sampleStation.node,[receiptStation.target.id]:receiptStation.node
  }};

  var duration={feed:8.1,transfer:13.8,press:10.1,separate:7.2,fill:8.3};
  function create(){
    var phase="idle",age=0,time=0,near=0,autoAfter=12.5,manual=false,automatic=false;
    var serial=0,collected=false,filed=false,unclampedAt=0,reducedMotion=false,operation=null;
    function setPhase(next){phase=next;age=0;}
    function arm(spawn){
      if(phase==="idle"&&Sites.SPAWNS.some(function(p){return p.id===spawn?.id;}))near=0;
    }
    function begin(auto){
      serial++;collected=false;automatic=auto;setPhase("feed");
    }
    function available(){
      return !manual&&(phase==="idle"||phase==="complete");
    }
    function status(){
      var ready=null;
      if(manual){
        if(phase==="idle")ready="feed";
        if(phase==="transfer"&&age>=duration.transfer)ready="press";
        if(phase==="separate"&&age>=duration.separate)ready="fill";
        if(phase==="complete")ready=collected?"report":"sample";
      }
      return {phase:phase,ready:ready,available:available(),joined:manual,serial:serial,collected:collected,filed:filed};
    }
    function update(dt,now,player,still){
      time=now;age+=dt;reducedMotion=still===true;
      if(phase==="idle"&&!manual){
        near=closeTo(player,89)?near+dt:0;
        if(near>=autoAfter)begin(true);
      }else if(phase==="feed"&&age>=duration.feed)setPhase("transfer");
      else if(phase==="transfer"&&automatic&&age>=duration.transfer)setPhase("press");
      else if(phase==="press"&&age>=duration.press){unclampedAt=time;setPhase("separate");}
      else if(phase==="separate"&&automatic&&age>=duration.separate)setPhase("fill");
      else if(phase==="fill"&&age>=duration.fill)setPhase("complete");
      else if(phase==="complete"&&!manual&&age>15.5){
        automatic=false;setPhase("idle");near=0;autoAfter=7.6;
      }
    }
    function perform(action){
      if(action==="plant-join"&&available()){
        manual=true;automatic=false;collected=false;setPhase("idle");return true;
      }
      if(action==="plant-reset")return available();
      var ready=status().ready;
      if(!ready||action!==DIRECT[ready==="report"?"forest-701-receipt":"forest-701-"+ready])return false;
      operation={at:time,key:ready};
      if(ready==="feed")begin(false);
      else if(ready==="press")setPhase("press");
      else if(ready==="fill")setPhase("fill");
      else if(ready==="sample")collected=true;
      else if(ready==="report"){filed=true;manual=false;age=0;}
      return true;
    }
    function view(){
      var pressed=phase==="press"?windowAt(age,.70,3.25)*(1-windowAt(age,6.1,9.8)):0;
      var stream=phase==="press"?windowAt(age,2.78,5.2)*.7:
        phase==="separate"?.64*(1-windowAt(age,3.0,7.18))+.12:phase==="fill"?.43:0;
      return {phase:phase,progress:clamp(age/(duration[phase]||1)),time:time,pressed:pressed,stream:stream,
        filled:phase==="fill"?windowAt(age,.65,7.69):phase==="complete"?1:0,reducedMotion:reducedMotion,
        manual:manual,serial:serial,collected:collected};
    }
    function animal(v){
      var x=-28,z=-4,speed=0,activity="feed",tr=0;
      if(phase==="feed"){
        tr=9*windowAt(age,1.6,6.6);x+=tr;
        speed=age>1.6&&age<6.6?1.65:0;activity=speed?"walk":"feed";
      }else if(phase==="transfer"){
        tr=20*windowAt(age,.78,duration.transfer-.30);x=-19+tr;
        speed=age>.78&&age<duration.transfer-.30?1.57:0;activity=speed?"walk":"feed";
      }else if(phase==="press"){x=1;activity="feed";}
      else if(phase==="separate"||phase==="fill"||phase==="complete"){
        var returnTime=time-unclampedAt;
        tr=29*windowAt(returnTime,.65,13.8);x=1-tr;
        speed=tr>0&&tr<29?2.04:0;activity=speed?"walk":"feed";
        tr=-tr; // Back the wide shell out along the same guides before the gate closes.
      }
      return {pose:{...world(x,.052,z),yaw:PI/2},state:{time:time,speed:speed,activity:activity,travel:tr,squeeze:v.pressed}};
    }
    function draw(b,camera,player,profile){
      var audio=[],people=0,visiblePeople=0;
      if(player?.carry===CARRY)drawCarriedVial(b,player,camera,profile);
      var range=Math.hypot(SITE.x-camera[0],SITE.z-camera[2]);
      if(range>330)return {audio:audio,people:people,visiblePeople:visiblePeople};
      var v=view();
      Pen.draw(b,SITE,v);Machine.draw(b,SITE,v);
      var shield=animal(v);
      Mesh.draw(b,"plant-main-shield","shield",shield.pose,{...shield.state,quality:range<100});
      Mesh.draw(b,"plant-rear-stalker","stalker",{...world(-22.5,.055,-11.9),yaw:1.12+Math.sin(time*.17)*.14},
        {time:time+1.9,speed:0,activity:"feed",scale:.83,quality:range<88});
      if(range<145){
        drawReception(b,filed);
        var keeper={...fixture(MANAGER),yaw:.69};
        Actors.drawPerson(b,KEEPER,keeper,WORKER,manual?"talk":"wait",time,0,Math.hypot(keeper.x-camera[0],keeper.z-camera[2]),0);
        var round=(time+2)%24,forward=round<13;
        var travel=8.6*(windowAt(round,2,12)-windowAt(round,14,24));
        var moving=round>2&&round<12||round>14;
        var assistant={...world(8.45+travel,0,13.8),yaw:forward?PI/2:-PI/2};
        Actors.drawPerson(b,"plant-pipe-observer",assistant,RUNNER,moving?"walk":"wait",time,
          moving?1.10:0,Math.hypot(assistant.x-camera[0],assistant.z-camera[2]),travel);
        people=2;visiblePeople=2;
      }
      if(manual&&phase==="complete"&&!collected)
        drawVial(b,"forest-ready-vial",{...fixture(Machine.SAMPLE),yaw:.16},null);
      if(phase==="feed")audio.push(sound("feed-rattle","cart-rattle",[-17,1,-5],.46,59,.80));
      if(phase==="transfer")audio.push(sound("shell-step","machinery",[shield.pose.x-SITE.x,.7,-4],.31,63,.71));
      if(phase==="press")audio.push(sound("press-bearing","machinery",[1,2,-4],.28+v.pressed*.43,106,.72-v.pressed*.1));
      if(v.stream>.08)audio.push(sound("viscous-runoff","water",[10.6,1,-5],v.stream*.55,50,.72));
      if(phase==="fill")audio.push(sound("glass-line","machinery",[25,1,1],.33,56,1.18));
      if(operation&&time-operation.at<.34)audio.push(sound("control-click","browse-bell",[1,1,8],.43,75,.89,
        {oneShot:true,event:operation.at}));
      return {audio:audio,people:people,visiblePeople:visiblePeople};
    }
    return Object.freeze({arm:arm,update:update,status:status,perform:perform,draw:draw,view:view,carryId:CARRY,carryHands:carryHands});
  }
  function sound(id,kind,p,gain,radius,pitch,extra){
    return {id:"plant-"+id,kind:kind,...fixture(p),gain:gain,radius:radius,pitch:pitch,...extra};
  }
  function carryHeight(p){return 1.06-.26*(p.crouch||0);}
  function carryHands(p){return [null,[.18,carryHeight(p),.40]];}
  function drawCarriedVial(b,p,eye,profile){
    var yaw=Math.PI-(p.bodyYaw??p.yaw),sin=Math.sin(yaw),cos=Math.cos(yaw);
    var pose={x:p.x+sin*.40+cos*.18,y:p.y+carryHeight(p)+.08,z:p.z+cos*.40-sin*.18,yaw:yaw};
    var palm=null;
    if(!p.showBody){
      yaw=Math.PI-eye[3];sin=Math.sin(yaw);cos=Math.cos(yaw);
      pose={x:eye[0]+sin*.65+cos*.22,y:eye[1]-.29+Math.sin(eye[4])*.58,z:eye[2]+cos*.65-sin*.22,yaw:yaw,roll:-.069};
      palm=profile;
    }
    drawVial(b,"forest-held-vial",pose,palm);
  }
  function drawVial(b,id,p,palm){
    b.site(id,"带封签的 701 留样瓶",p.x,p.z,"半透明外层里可见浓稠的琥珀色内容物。",function(){
      var e=new Actors.Emitter(b,{...p,x:0,z:0},"");
      var sealed={material:21,solid:false},amber=[.586,.332,.107];
      e.ball("thick-fill",[0,-.035,0],[.067,.116,.067],amber,{material:37});
      e.ball("inner-film",[.014,.043,.008],[.062,.049,.061],[.761,.474,.124],{material:37});
      e.part("glass-shell",[0,-.010,0],[.151,.265,.151],[.655,.644,.448],{shape:2,material:16});
      e.part("glass-foot",[0,-.148,0],[.150,.018,.150],[.372,.374,.313],{shape:2,material:16});
      e.part("closure",[0,.132,0],[.146,.054,.146],[.256,.307,.270],{...sealed,shape:2});
      e.part("ring",[0,.099,0],[.145,.015,.145],[.634,.487,.290],{...sealed,shape:2});
      e.part("label",[0,-.031,.074],[.080,.104,.006],[.691,.646,.436],{material:23});
      for(var i=0;i<3;i++)e.part("label-ink-"+i,[.001,-.010-i*.016,.078],[.045-i*.007,.004,.001],
        [.210,.251,.216],sealed);
      if(palm){
        e.beam("arm",[.09,-.11,-.38],[.061,-.041,-.037],.082,palm.skin,{material:28});
        e.ball("fingers",[.052,-.041,-.01],[.043,.056,.050],palm.skin,{material:28});
      }
    });
  }
  function drawReception(b,filed){
    b.site("forest-vial-register","林缘场留样桌",SITE.x,SITE.z,"照着工单，保留同一批次的档案瓶。",function(){
      var [x,y,z]=DESK;
      y+=SITE.y;
      var wood={material:26},iron={material:21};
      b.part("desk-board",x,y+.832,z,1.22,.093,.66,[.489,.427,.297],wood);
      for(var i of [-1,1])for(var j of [-1,1])
        b.part("desk-leg-"+i+"-"+j,x+i*.525,y+.414,z+j*.266,.081,.829,.08,[.253,.310,.253],iron);
      b.part("paper-tray",x-.31,y+.914,z-.07,.37,.069,.282,[.313,.356,.305],iron);
      b.part("ledger",x-.31,y+.956,z-.08,.329,.021,.240,[.727,.675,.510],{material:23,solid:false});
      b.text("ledger-number","701",x-.31,y+.922,z+.093,[.792,.723,.541],.047);
    });
    if(filed)drawVial(b,"forest-filed-vial",{...world(DESK[0]+.29,.993,DESK[2]-.035),yaw:.39},null);
  }
  return Object.freeze({ID:ID,CARRY_ID:CARRY,carryHands:carryHands,carrying:function(step){return step==="report";},
    DIRECT:Object.freeze(DIRECT),MISSION:MISSION,create:create});
});
