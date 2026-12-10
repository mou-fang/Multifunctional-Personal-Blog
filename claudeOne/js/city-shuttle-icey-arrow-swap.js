/* At the secondhand market a salvaged wayfinding sign still gives orders. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyArrowSwap=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var INK=[.030,.056,.094],NAVY=[.075,.147,.275],BLUE=[.155,.341,.600];
  var ICE=[.367,.658,.931],WHITE=[.884,.947,1],SILVER=[.572,.685,.812];
  var SHOE_DYE=[.18,.39,1];
  var METAL={material:21,wx:.52,wy:.35},STRUCTURE={...METAL,solid:true},TRIM={...METAL,solid:false};
  var BRAKE_AT=1.43,IDLE_ANGLE=Math.PI/7;
  var BODY=[[-1.19,-.212],[.28,-.212],[.28,-.421],[1.33,0],[.28,.421],[.28,.212],[-1.19,.212]];
  var VISITOR_LOOKS=Object.freeze([
    {...Actors.PROFILES[19],height:1.65,hair:INK,top:WHITE,bottom:NAVY,shoes:INK,shoeTint:SHOE_DYE,
      cloth:[1,2],iceyPatch:1,sleeves:true,bag:false,jewelry:0},
    {...Actors.PROFILES[12],height:1.77,hair:INK,top:NAVY,bottom:BLUE,shoes:INK,shoeTint:SHOE_DYE,
      cloth:[2,1],iceyPatch:2,sleeves:true,bag:false,jewelry:0}
  ]);
  var HOST_LOOK=Object.freeze({...Actors.PROFILES[21],height:1.72,hair:INK,top:BLUE,bottom:INK,shoes:INK,
    shoeTint:SHOE_DYE,cloth:[2,1],iceyPatch:2,sleeves:true,apron:false,bag:false,hat:null,jewelry:0});

  function clamp(t){return Math.min(1,Math.max(0,t));}
  function ease(t){t=clamp(t);return t*t*(3-2*t);}
  function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
  function turn(a,b,t){return a+angleDelta(a,b)*ease(t);}
  function heading(from,to){return Math.atan2(to.x-from.x,to.z-from.z);}
  function range(camera,p){return Math.hypot(camera[0]-p.x,camera[1]-p.y,camera[2]-p.z);}
  function face(e,id,vertices,tint,finish){e.b.triangle(id,vertices.map(function(v){return e.point(v);}),tint,finish);}
  function lamp(emission){return {material:6,emission:emission,solid:false};}

  function drawBlade(b,id,sign,angle,time){
    b.site(id+"-blade","会转向的二手箭头",sign.x,sign.z,"回收箭头的钢板绕竖轴翻到另一面。",function(){
      var e=new Actors.Emitter(b,{y:sign.y,yaw:(sign.yaw||0)+angle},"");
      for(var i=0;i<BODY.length;i++){
        var a=BODY[i],c=BODY[(i+1)%BODY.length];
        face(e,"edge-"+i+"-a",[[...a,-.084],[...c,-.084],[...a,.084]],INK,TRIM);
        face(e,"edge-"+i+"-b",[[...a,.084],[...c,-.084],[...c,.084]],NAVY,TRIM);
      }
      e.part("rolled-steel-tail",[-.455,0,0],[1.47,.424,.168],NAVY,TRIM);
      for(var side of [-1,1]){
        var z=side*.089;
        face(e,"steel-head-"+side,[[.28,-.421,z],[1.33,0,z],[.28,.421,z]],BLUE,TRIM);
        e.part("enamel-tail-"+side,[-.39,0,z],[1.37,.273,.019],BLUE,TRIM);
        e.part("lightguide-tail-"+side,[-.346,.031,side*.101],[1.03,.057,.016],ICE,lamp(.52));
        e.part("low-reflector-"+side,[-.306,-.097,side*.101],[1.13,.019,.021],WHITE,lamp(.18));
        face(e,"enamel-head-"+side,[[.348,-.300,side*.106],[1.098,0,side*.106],[.348,.30,side*.106]],WHITE,lamp(.52));
        face(e,"tip-shadow-"+side,[[.375,-.257,side*.112],[.797,-.08,side*.112],[.375,-.08,side*.112]],ICE,lamp(.24));
        for(var x of [-1.053,.17]){
          for(var y of [-.147,.147])e.part("rivet-"+side+"-"+x+"-"+y,[x,y,side*.091],[.039,.039,.025],SILVER,{...TRIM,shape:2,pitch:Math.PI/2});
        }
        for(var stripe=0;stripe<3;stripe++){
          e.part("salvage-sticker-"+side+"-"+stripe,[-.965+stripe*.048,-.048,side*.106],[.023,.092,.008],WHITE,{...TRIM,roll:-.24});
        }
        var scan=-.84+(time*.69%1)*1.03;
        e.part("scan-band-"+side,[scan,.031,side*.112],[.077,.057,.012],WHITE,lamp(.9));
      }
    });
  }

  function authorStation(b,id,sign,stand){
    var floor=sign.ground??sign.y-2,post=sign.y-floor;
    b.site(id+"-sign-mount","旧路牌转轴",sign.x,sign.z,"二手箭头装在铆接的转轴上。",function(){
      var e=new Actors.Emitter(b,{y:floor,yaw:sign.yaw},"");
      e.part("anchor-pad",[0,.066,-.11],[.675,.132,.58],NAVY,STRUCTURE);
      e.part("anchor-plate",[0,.151,-.11],[.485,.056,.401],SILVER,STRUCTURE);
      e.part("steel-post",[0,post*.49,-.11],[.145,post*.91,.149],INK,STRUCTURE);
      e.part("cable-cover",[.075,post*.49,-.134],[.048,post*.84,.109],BLUE,TRIM);
      e.part("pivot-bearing",[0,post-.155,-.035],[.244,.275,.246],SILVER,{...STRUCTURE,shape:2});
      e.part("motor-top",[0,post-.253,-.035],[.287,.078,.271],NAVY,{...TRIM,shape:2});
      for(var x of [-.176,.176]){
        for(var z of [-.241,.021])e.part("anchor-bolt-"+x+"-"+z,[x,.19,z],[.065,.037,.065],INK,{...TRIM,shape:2});
      }
    });
    var grade=stand.ground??stand.y-1.1;
    b.site(id+"-lever-housing","二手箭头试向柜",stand.x,stand.z,"转向拨杆装在窄钢柜的正面。",function(){
      var e=new Actors.Emitter(b,{y:stand.y,yaw:stand.yaw},"");
      e.part("foot",[0,grade-stand.y+.05,0],[.478,.10,.371],INK,STRUCTURE);
      e.part("stem",[0,(grade-stand.y)*.51-.095,0],[.172,stand.y-grade-.35,.159],SILVER,STRUCTURE);
      e.part("steel-cabinet",[0,-.038,0],[.594,.483,.307],BLUE,STRUCTURE);
      e.part("side-cap",[0,.193,0],[.637,.055,.368],SILVER,TRIM);
      e.part("bezel",[0,.007,.165],[.525,.326,.036],INK,TRIM);
      e.part("pivot-face",[0,-.029,.186],[.283,.059,.023],SILVER,TRIM);
      e.part("lever-slot",[0,-.029,.201],[.213,.024,.018],NAVY,TRIM);
      e.part("instruction-film",[0,.125,.187],[.295,.063,.018],WHITE,TRIM);
      for(var side of [-1,1]){
        e.part("shell-side-"+side,[side*.295,-.045,0],[.029,.346,.297],NAVY,TRIM);
        face(e,"direction-note-"+side,[[side*.206,-.092,.198],[side*.272,-.092,.198],[side*.239,-.047,.198]],ICE,TRIM);
      }
    });
  }

  function drawLever(b,id,stand,direction,locked){
    b.site(id+"-lever","试向柜拨杆",stand.x,stand.z,"拨杆拉动箭头的转轴。",function(){
      var e=new Actors.Emitter(b,{y:stand.y,yaw:stand.yaw},"");
      var knob=[direction*.116,.077,.254];
      e.beam("steel-link",[0,-.028,.218],knob,.037,SILVER,METAL);
      e.ball("grip",knob,[.049,.04,.04],WHITE,METAL);
      for(var side of [-1,1]){
        var lit=locked&&Math.sign(direction)===side;
        e.part("direction-lamp-"+side,[side*.198,.122,.195],[.041,.038,.021],lit?WHITE:ICE,lamp(lit?1.15:.17));
      }
    });
  }

  function segment(from,to,begins,distance,speed){
    var length=Math.hypot(to.x-from.x,to.z-from.z);
    var ramp=Math.min(.28,length/speed);
    return {from:from,to:to,begins:begins,distance:distance,length:length,ramp:ramp,seconds:length/speed+ramp,yaw:heading(from,to)};
  }
  function route(points,speed,wrong){
    var sections=[],seconds=0,distance=0,sequence=points.concat(points.slice(0,-1).reverse());
    for(var i=1;i<sequence.length;i++){
      var from=sequence[i-1],to=sequence[i];
      if(i===points.length)seconds+=wrong?1.18:.73;
      if(Math.hypot(to.x-from.x,to.z-from.z)<.01)continue;
      var part=segment(from,to,seconds,distance,speed);
      seconds+=part.seconds;distance+=part.length;sections.push(part);
    }
    return {sections:sections,seconds:seconds,speed:speed,wrong:wrong};
  }
  function walk(guest,time,wrong,sign){
    var track=wrong?guest.wrong:guest.right;
    var point=guest.point,startYaw=point.yaw??heading(point,sign),previous=null;
    for(var part of track.sections){
      if(time<part.begins){
        if(!previous)break;
        var pause=time-previous.begins-previous.seconds;
        var yaw=turn(previous.yaw,heading(part.from,sign),pause/.44);
        return {...part.from,yaw:yaw,lookYaw:Math.sin(pause*(wrong?5.2:2.8))*(wrong?.52:.22),
          inspect:wrong?.17*Math.sin(Math.PI*clamp(pause/.98)):0,mode:wrong?"talk":"wait",speed:0,travel:previous.distance+previous.length};
      }
      var elapsed=time-part.begins,left=part.seconds-elapsed;
      if(left>0){
        var ramp=part.ramp,speed=track.speed*Math.min(1,elapsed/ramp,left/ramp),travel=track.speed*(elapsed-ramp*.5);
        if(elapsed<ramp)travel=track.speed*elapsed*elapsed/(2*ramp);
        if(left<ramp)travel=part.length-track.speed*left*left/(2*ramp);
        var fraction=clamp(travel/part.length);
        var incoming=previous&&part.begins-previous.begins-previous.seconds>.1?heading(part.from,sign):previous?.yaw??startYaw;
        return {x:part.from.x+(part.to.x-part.from.x)*fraction,
          y:part.from.y+(part.to.y-part.from.y)*fraction,z:part.from.z+(part.to.z-part.from.z)*fraction,
          yaw:turn(incoming,part.yaw,elapsed/.42),mode:"walk",speed:speed,travel:part.distance+travel};
      }
      previous=part;
    }
    var yaw=previous?turn(previous.yaw,startYaw,(time-track.seconds)/.36):startYaw;
    return {...point,yaw:yaw,mode:"wait",speed:0,travel:0};
  }

  function create(sites){
    var {ID,HOST,STAND,SIGN}=sites;
    var standZone=STAND.zone||{x:STAND.x,y:STAND.y+.34,z:STAND.z};
    var hostZone=HOST.zone||{x:HOST.x,y:HOST.y+1.39,z:HOST.z};
    var guests=(sites.VISITORS||[]).map(function(guest,index){
      var speed=guest.speed??1.36-index*.09;
      return {...guest,delay:BRAKE_AT+index*.47,point:guest.path[0],profile:VISITOR_LOOKS[index%VISITOR_LOOKS.length],
        right:route(guest.path,speed,false),wrong:route(guest.wrongPath,speed,true)};
    });
    function duration(selection){
      var wrong=selection==="wrong";
      return Math.max(3.1,...guests.map(function(guest){return guest.delay+(wrong?guest.wrong:guest.right).seconds+.41;}));
    }
    var maxDuration=Math.max(duration("right"),duration("wrong"));
    var CLOSE={id:"close",label:"回到旧货巷"};
    var mission={tasks:[{id:ID,title:"给二手箭头验方向",restartAt:"choose",steps:[
      {id:"offer",status:"available",targetId:HOST.id,instruction:"到二手箭头集市找"+HOST.name+"，问问路牌为什么下架。"},
      {id:"choose",status:"active",targetId:STAND.id,instruction:"走到试向柜，选按路牌装箭头或按旁白装反。"},
      {id:"watch",status:"active",marker:{x:SIGN.x,y:SIGN.y,z:SIGN.z},instruction:"看箭头转向，观察两个顾客跟过去会走到哪。",
        advanceWhen:function(context){
          var choice=context.arrowSwap?.selection;
          return context.elapsed>=(choice?duration(choice):maxDuration);
        }},
      {id:"done",status:"complete",instruction:"顾客已经走完一趟。可以回试向柜再换一边。"}
    ]}],targets:[
      {id:HOST.id,kind:"person",actorId:HOST.id,speaker:HOST.name,label:"问"+HOST.name+"旧箭头的来历",taskId:ID,
        zone:hostZone,reach:HOST.reach??1.75,requiresSight:true,entry:{offer:ID+"-offer",choose:ID+"-remind",done:ID+"-report"}},
      {id:STAND.id,kind:"object",objectId:STAND.id,speaker:"二手箭头试向柜",label:"操作试向柜",taskId:ID,
        zone:standZone,reach:STAND.reach??1.44,requiresSight:true,
        entry:{choose:ID+"-choose",watch:ID+"-watch",done:ID+"-again"}}
    ],nodes:{
      [ID+"-offer"]:{text:"这支箭头是从展街拆回来的。买家说它得有一条可走的路，旁白说它指哪儿哪儿就是路。那两位顾客愿意帮忙走一趟，你去试向柜拨一下。",
        choices:[{id:ID+"-accept",label:"去试向柜看看",advance:"offer"},CLOSE]},
      [ID+"-remind"]:{text:"蓝钢柜上只有一根杆。拨完退一步，别把那两位顾客的路也给挡了。",choices:[CLOSE]},
      [ID+"-choose"]:{text:"照路牌装，箭头指向通街口的路。照旁白装，它就朝那块只写着‘还在这儿’的牌子。顾客会按你装的方向走。",
        choices:[{id:ID+"-correct",label:"按路牌装 · 指向街口",advance:"choose",selection:"right"},
          {id:ID+"-wrong",label:"按旁白装 · 指向「还在这儿」",advance:"choose",selection:"wrong"},CLOSE]},
      [ID+"-watch"]:{text:"听到转轴扣住后，看看等着试路的那两位。",choices:[CLOSE]},
      [ID+"-report"]:{text:"这次试走的工钱是一张地图。希望地图没有入职旁白部。",choices:[CLOSE]},
      [ID+"-again"]:{text:"转轴还没拆。想让他们再试一下，拨完把路让出来就行。",
        choices:[{id:ID+"-retake",label:"再试一趟",restart:"choose",next:ID+"-choose"},CLOSE]}
    }};

    function view(session,time){
      var outcome=session.outcome(ID);
      return {step:session.step(ID),selection:outcome?.selection,run:outcome?.run||0,elapsed:session.seconds(ID,time)};
    }
    function draw(b,camera,inView,state,time){
      var step=state?.step||"offer",watch=step==="watch",done=step==="done",wrong=state?.selection==="wrong";
      var finalAngle=wrong===(SIGN.forward!==-1)?Math.PI:0;
      var elapsed=watch?state.elapsed:done?duration(state.selection):0;
      var moving=ease((elapsed-.10)/1.15),wobble=watch?Math.sin((elapsed-1.23)*17)*Math.max(0,1-Math.abs(elapsed-1.33)*7)*.045:0;
      var angle=turn(IDLE_ANGLE,finalAngle,moving)+wobble;
      var lever=(wrong?-1:1)*moving;
      if(step==="choose"&&state?.run){
        var reset=ease(state.elapsed/.49);
        angle=turn(finalAngle,IDLE_ANGLE,reset);
        lever=(wrong?-1:1)*(1-reset);
      }
      if(inView(SIGN,1.42,114))drawBlade(b,ID,SIGN,angle,time);
      if(inView(STAND,.41,57))drawLever(b,ID,STAND,lever,elapsed>=BRAKE_AT);
      var residents=1+guests.length,visiblePeople=0,audio=[],event=null;
      if(inView(HOST,1.8,82)){
        var glance=Math.max(-.69,Math.min(.69,angleDelta(HOST.yaw||0,heading(HOST,SIGN))));
        Actors.drawPerson(b,HOST.id,{...HOST,lookYaw:watch?glance:Math.sin(time*.72)*.16},HOST_LOOK,
          step==="choose"||watch&&elapsed<2.2?"talk":"wait",time,0,range(camera,HOST),0);
        visiblePeople++;
      }
      for(var guest of guests){
        var pose=walk(guest,elapsed-guest.delay,wrong,SIGN);
        if(!inView(pose,1.76,83))continue;
        Actors.drawPerson(b,guest.id,pose,guest.profile,pose.mode,time,pose.speed,range(camera,pose),pose.travel);
        visiblePeople++;
      }
      if(range(camera,SIGN)<49){
        if(watch&&elapsed>=.10&&elapsed<.71)audio.push({id:ID+"-motor",kind:"vote-tap",event:state.run,oneShot:true,
          x:SIGN.x,y:SIGN.y,z:SIGN.z,gain:.26,pitch:.61,radius:18});
        if(watch&&elapsed>=BRAKE_AT-.17&&elapsed<BRAKE_AT+.45)audio.push({id:ID+"-latch",kind:"trail-stamp",event:state.run,oneShot:true,
          x:SIGN.x,y:SIGN.y,z:SIGN.z,gain:.38,pitch:1.19,radius:23});
        var label="二手箭头集市";
        if(watch)label=elapsed<BRAKE_AT?"旧箭头正在转向":wrong?"顾客走向「还在这儿」的路牌":"顾客跟着箭头走向街口";
        if(done)label=wrong?"顾客看完「还在这儿」，掉头回来了":"顾客试走了通向街口的路";
        event={id:ID,phase:step,run:state?.run||0,selection:state?.selection,x:SIGN.x,y:SIGN.y,z:SIGN.z,label:label};
      }
      return {residents:residents,visiblePeople:visiblePeople,audio:audio,event:event};
    }
    return Object.freeze({ID:ID,MISSION:mission,view:view,draw:draw,author:function(b){authorStation(b,ID,SIGN,STAND);}});
  }
  return Object.freeze({create:create});
});
