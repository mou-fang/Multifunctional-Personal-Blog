/* Shared city-clock routine and physical late-meal handoff across the passage. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-shift-sites"):root.CityShuttleShiftSites,
    node?require("./city-shuttle-shift-old"):root.CityShuttleShiftOld,
    node?require("./city-shuttle-shift-front"):root.CityShuttleShiftFront);
  if(node)module.exports=api;
  if(root)root.CityShuttleShift=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Sites,Old,Front){
  "use strict";
  var SITE=Sites.SITE,ID="shift-late-meal",CARRY_ID="shift-supper-box",PI=Math.PI;
  var COOK="shift-cook",ATTENDANT="shift-attendant";
  var COUNTER=[-13.6,5.3],FIXTURES=Front.FRONT,DESK=[FIXTURES.desk[0],FIXTURES.desk[2]];
  var CLOSE={id:"close",label:"结束对话"},BOX=[.439,.249,.304];
  function point(x,z,height,yaw){return {x:SITE.x+x,y:SITE.y+(height||0),z:SITE.z+z,yaw:yaw||0};}
  function cookAt(){return point(...COUNTER,1.46,PI);}
  function deskAt(){return point(...DESK,1.47,0);}
  function serving(minutes){return minutes>=17*60+44&&minutes<23*60+31;}
  var MISSION={tasks:[{id:ID,title:"给值夜留一碗",steps:[
    {id:"offer",status:"available",targetId:COOK,instruction:"傍晚到交班巷的合兴粉面取餐窗口问一问。"},
    {id:"carry",status:"active",targetId:ATTENDANT,instruction:"抱着保温盒往东走，从对面的铜庭会客厅正门进，把粉面送到值班台。"},
    {id:"done",status:"complete",instruction:"铜庭值班员收下了合兴粉面的夜班餐。"}
  ]}],targets:[
    {id:COOK,actorId:COOK,kind:"person",speaker:"合兴粉面 · 方姨",label:"和窗口的方姨交谈",reach:2.28,requiresSight:true,taskId:ID,
      entry:{offer:"shift-meal-offer"},locate:function(context){return serving(context.shiftMinutes)?cookAt():null;}},
    {id:ATTENDANT,actorId:ATTENDANT,kind:"person",speaker:"铜庭值班员 · 贺岚",label:"把热粉面交给贺岚",
      labels:{done:"和贺岚聊两句"},reach:2.25,requiresSight:true,taskId:ID,
      entry:{carry:"shift-meal-deliver",done:"shift-meal-thanks"},locate:function(context,step){
        return step?.id==="carry"||serving(context.shiftMinutes)||context.carry===CARRY_ID||
          context.shiftMealSettled?deskAt():null;
      }}
  ],nodes:{
    "shift-meal-offer":{text:"对面铜庭还剩一个人值夜。她说午饭吃了两块开会饼干，现在想吃口热的。帮我把这盒送到她桌上？汤和粉分开放了。",
      choices:[{id:"shift-take-meal",label:"抱起保温盒",advance:"offer",allowed:function(context){return !context.carry;},
        unavailable:"双手要空出来才能抱保温盒。"},CLOSE]},
    "shift-meal-deliver":{text:"是方姨留的？太好了。先放这里，离键盘远一点。我得先把‘节食打卡’的提醒关了。",
      choices:[{id:"shift-drop-meal",label:"把保温盒放到值班台",advance:"carry",next:"shift-meal-thanks"},CLOSE]},
    "shift-meal-thanks":{text:"闻着就是她家的汤。我上白班的时候穿这身去排过队，她还以为我是来收租的。",choices:[CLOSE]}
  }};
  function carrying(step){return step==="carry";}

  // Each frontage follows its own opening hours, with time for lights and shutters to change.
  function ramp(value,a,z){
    var t=Math.min(1,Math.max(0,(value-a)/(z-a)));
    return t*t*(3-2*t);
  }
  function schedule(minutes,time,step){
    var dawn=minutes>=355&&minutes<479,day=minutes>=479&&minutes<1060;
    var dusk=minutes>=1060&&minutes<1190,night=minutes>=1190&&minutes<1425;
    var evening=ramp(minutes,1025,1080)*(1-ramp(minutes,1410,1435));
    var morning=ramp(minutes,363,396)*(1-ramp(minutes,625,667));
    var opening=Math.max(morning,evening);
    var frontLight=.16+.84*ramp(minutes,382,493)*(1-ramp(minutes,1185,1295));
    if(carrying(step))frontLight=Math.max(frontLight,.47);
    return {phase:dawn?"dawn":day?"day":dusk?"dusk":night?"night":"late",opening:opening,frontLight:frontLight,
      seconds:minutes*5/6,time:time,step:step,serving:serving(minutes)};
  }
  function route(coords){
    var travel=0,line=coords.map(function(p,i){
      if(i>0)travel+=Math.hypot(p[0]-coords[i-1][0],p[1]-coords[i-1][1]);
      return {x:p[0],z:p[1],travel:travel};
    });
    return {line:line,length:travel};
  }
  function onRoute(path,seconds,pace,delay){
    var walked=seconds*pace+delay,lap=((walked%(2*path.length))+2*path.length)%(2*path.length);
    var direction=lap<=path.length?1:-1;
    var run=direction===1?lap:2*path.length-lap;
    var i=path.line.findIndex(function(p){return p.travel>run;});
    if(i<1)i=path.line.length-1;
    var a=path.line[i-1],z=path.line[i],t=(run-a.travel)/(z.travel-a.travel);
    return {...point(a.x+(z.x-a.x)*t,a.z+(z.z-a.z)*t,0,Math.atan2((z.x-a.x)*direction,(z.z-a.z)*direction)),walked:walked};
  }
  var THROUGH=route([[-36,-.19],[-19,-.26],[-6,.14],[9,0],[29,-.25],[34,-.25]]);
  var SERVICE=route([[-25,1.10],[-20,1.30],[-17,1.36],[-15,2.5]]);
  var CROSSING=route([[14.45,-4.03],[14.45,-.82],[8.5,-.30],[-2,.54],[-10.9,.77],[-11.8,2.6]]);
  var PATROL=route([[14.5,-4.01],[14.5,-.92],[23.5,-.65],[28,-.58]]);
  var PROFILES=Actors.PROFILES;
  var APRON={...PROFILES[21],top:[.42,.29,.23],bottom:[.22,.23,.23],longHair:false};
  var UNIFORM={...PROFILES[16],top:[.190,.241,.268],bottom:[.117,.151,.205],cloth:[7,2],bag:false};
  var NIGHT_STAFF={...PROFILES[6],top:[.471,.416,.276],bottom:[.165,.181,.182],hat:[.59,.56,.42]};
  var CUSTOMER={...PROFILES[23],top:[.695,.588,.386],jewelry:2,bag:false};

  function drawBox(b,id,p,lamps,carrier){
    b.site(id,"合兴粉面的保温盒",p.x,p.z,"有汤盒、卡扣、保温层和提手。",function(){
      var e=new Actors.Emitter(b,{...p,x:0,z:0},"");
      var metal={material:21},polymer={material:23,wx:.29,wy:.16};
      e.part("body",[0,0,0],BOX,[.369,.254,.173],polymer);
      e.part("lid",[0,.132,0],[.473,.060,.333],[.590,.444,.287],polymer);
      e.part("seal",[0,.102,0],[.447,.014,.321],[.16,.15,.128],metal);
      e.part("base",[0,-.115,0],[.401,.037,.281],[.203,.195,.166],polymer);
      for(var side of [-1,1]){
        e.part("clasp-"+side,[side*.118,.067,.164],[.061,.076,.023],[.687,.649,.506],metal);
        e.part("handle-end-"+side,[side*.107,.175,0],[.029,.049,.047],[.253,.244,.206],metal);
      }
      e.part("handle",[0,.194,0],[.225,.029,.049],[.20,.167,.119],polymer);
      e.part("receipt",[-.114,.167,-.07],[.10,.003,.128],[.837,.775,.649],{material:24,yaw:.12});
      if(lamps)e.part("counter-reflection",[0,.051,.164],[.075,.022,.003],[.866,.680,.459],{material:23});
      if(carrier)for(var side of [-1,1]){
        var elbow=[side*.398,-.242,-.32],sleeve=[side*.316,-.15,-.16],knuckles=[side*.238,-.008,-.063];
        e.beam("sleeve-"+side,elbow,sleeve,.116,carrier.top,{material:13});
        e.beam("forearm-"+side,sleeve,knuckles,.08,carrier.skin,{material:28});
        e.ball("grip-"+side,knuckles,[.045,.043,.063],carrier.skin,{material:28});
        e.ball("thumb-"+side,[side*.213,.023,-.012],[.026,.024,.048],carrier.skin,{material:28});
      }
    });
  }
  function carryHeight(player){return .97-.27*(player.crouch||0);}
  function carryHands(player){var h=carryHeight(player);return [[-.238,h,.44],[.238,h,.44]];}
  function drawCarry(b,player,camera,profile){
    var yaw=Math.PI-(player.bodyYaw??player.yaw),s=Math.sin(yaw),c=Math.cos(yaw);
    var pos={x:player.x+s*.45,y:player.y+carryHeight(player),z:player.z+c*.45,yaw:yaw};
    if(!player.showBody){
      var firstYaw=Math.PI-camera[3],pitch=camera[4];
      pos={x:camera[0]+Math.sin(firstYaw)*.74,y:camera[1]-.31+Math.sin(pitch)*.68,
        z:camera[2]+Math.cos(firstYaw)*.74,yaw:firstYaw,roll:-.035};
    }
    drawBox(b,"shift-carried-meal",pos,false,player.showBody?null:profile);
  }
  function trolley(b,p){
    b.site("shift-delivery-trolley","合兴粉面补货小车",p.x,p.z,"滚轮下有修补过的脚踏和缓冲角。",function(){
      var e=new Actors.Emitter(b,{...p,x:0,z:0},"");
      var metal={material:21},polymer={material:23};
      e.part("tray",[0,.212,.62],[.68,.064,.77],[.294,.353,.301],metal);
      e.part("crate",[0,.379,.62],[.55,.27,.60],[.510,.376,.230],polymer);
      e.part("cover",[0,.518,.62],[.55,.024,.61],[.599,.486,.345],{material:13});
      for(var side of [-1,1]){
        e.ball("roller-"+side,[side*.289,.083,.82],[.055,.083,.083],[.15,.169,.159],metal);
        e.ball("swivel-"+side,[side*.289,.083,.45],[.052,.079,.079],[.15,.169,.159],metal);
        e.beam("bar-"+side,[side*.25,.25,.45],[side*.25,.89,.36],.042,[.37,.449,.356],metal);
      }
      e.beam("handle",[-.25,.89,.36],[.25,.89,.36],.052,[.267,.302,.264],metal);
    });
  }
  function draw(b,camera,clock,time,step,settled,player,profile){
    var area=Math.hypot(camera[0]-SITE.x,camera[2]-SITE.z);
    if(player?.carry===CARRY_ID)drawCarry(b,player,camera,profile);
    var people=0,visiblePeople=0,audio=[];
    if(area>225)return {people:people,visiblePeople:visiblePeople,audio:audio};
    var view=schedule(clock.minutes,time,step),motion=clock.seconds;
    var dark=view.phase==="late",activeFront=view.phase==="day"||view.phase==="dusk";
    Old.draw(b,SITE,view);
    Front.draw(b,SITE,view);
    function person(id,pose,profile,mode,speed){
      people++;
      var distance=Math.hypot(pose.x-camera[0],pose.y-camera[1],pose.z-camera[2]);
      if(distance>145)return;
      Actors.drawPerson(b,id,pose,profile,mode,time,speed,distance,pose.walked||0);
      visiblePeople++;
    }
    var bodyAtDesk=carrying(step)||settled||view.serving||activeFront;
    if(bodyAtDesk)person(ATTENDANT,point(...DESK,0,0),UNIFORM,dark?"wait":"collect",0);
    else if(view.phase==="night"||dark){
      var round=onRoute(PATROL,motion,.83,12);
      person(ATTENDANT,round,UNIFORM,"walk",.83);
    }
    if(view.opening>.57){
      var pose=point(...COUNTER,0,PI);
      person(COOK,pose,APRON,view.serving?"vendor":"collect",0);
      if(view.serving&&step==="offer")drawBox(b,"shift-ready-meal",point(-13.93,4.54,1.24,PI),true);
      audio.push({id:"shift-simmer",kind:"opening-sizzle",x:pose.x,y:pose.y+1.11,z:pose.z,radius:21,gain:.25,pitch:.84});
    }
    var receipt=FIXTURES.receipt;
    if(step==="done")drawBox(b,"shift-delivered-meal",point(receipt[0],receipt[2],receipt[1]+BOX[1]/2,0),true);
    if(view.phase==="day"){
      var [work,tea]=FIXTURES.seats;
      person("shift-laptop-guest",point(work[0],work[2],0,work[3]),PROFILES[13],"work",0);
      person("shift-lounge-guest",point(tea[0],tea[2],0,tea[3]),CUSTOMER,"eat",0);
    }
    if(view.phase==="dawn"){
      var stock=onRoute(SERVICE,motion,.94,6.8);
      stock.handTargets=[[-.21,.89,.36],[.21,.89,.36]];
      person("shift-early-stock",stock,NIGHT_STAFF,"walk",.94);
      trolley(b,stock);
    }
    if(view.phase==="dusk"||view.serving){
      var ahead=onRoute(CROSSING,motion,1.09,4.9);
      person("shift-dinner-regular",ahead,PROFILES[16],"walk",1.09);
      var waiting=point(-15.08,3.22,0,2.55);
      person("shift-evening-queue",waiting,NIGHT_STAFF,"phone",0);
      if(view.phase==="dusk")person("shift-after-office",point(-12.35,3.42,0,-2.59),PROFILES[4],"talk",0);
      audio.push({id:"shift-evening-talk",kind:"crowd",x:SITE.x-14,y:SITE.y+1.2,z:SITE.z+3.2,
        radius:29,gain:.24,pitch:.92});
    }
    var flow=dark?1:view.phase==="dusk"?5:view.phase==="dawn"?2:3;
    for(var i=0;i<flow;i++){
      var pace=1.03+i*.062,p=onRoute(THROUGH,motion,pace,8.4+i*23.2);
      p.z+=(i%3-1)*.46;
      person("shift-walker-"+i,p,PROFILES[[20,4,13,14,0][i]],"walk",pace);
    }
    return {people:people,visiblePeople:visiblePeople,audio:audio};
  }
  return Object.freeze({ID:ID,CARRY_ID:CARRY_ID,MISSION:MISSION,carrying:carrying,carryHands:carryHands,draw:draw,schedule:schedule});
});
