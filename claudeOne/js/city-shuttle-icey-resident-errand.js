/* A stairwell post system that treats delivery directions like playback. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyResidentErrand=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var INK=[.030,.052,.082], NAVY=[.092,.171,.32], BLUE=[.18,.33,.58];
  var SHADOW=[.24,.33,.47], WHITE=[.86,.925,1], ICE=[.37,.68,.99], PALE=[.71,.817,.96];
  var METAL={material:21,wx:.23,wy:.28};
  var KEEP_LOOK=Object.freeze({...Actors.PROFILES[21],height:1.70,hat:null,top:BLUE,bottom:INK,sleeves:true,
    shoes:INK,shoeTint:PALE,cloth:[2,1],iceyPatch:2,bag:false,apron:false,jewelry:0});
  var SEGMENTS=[
    [0,.083,.103,.018],[.055,.043,.018,.066],[.055,-.043,.018,.066],
    [0,-.083,.103,.018],[-.055,-.043,.018,.066],[-.055,.043,.018,.066],[0,0,.103,.018]
  ];
  var DIGITS=["012345","12","01643","01236","5612","05623","056423","012","0123456","012356"];
  var PANEL_POLE=.475, UPDATE_INTERVAL=.44;

  function glow(emission){return {material:6,emission:emission,solid:false};}
  function mix(a,b,t){return a+(b-a)*t;}
  function arrow(e,id,x,y,z,angle,scale,tint,emission){
    var c=Math.cos(angle),s=Math.sin(angle),material=glow(emission);
    function point(u,v){return [x+(u*c-v*s)*scale,y+(u*s+v*c)*scale,z];}
    e.part(id+"-tail",point(-.059,0),[.150*scale,.043*scale,.018],tint,{...material,roll:angle});
    var head=[point(.136,0),point(.011,.088),point(.011,-.088)].map(function(p){return e.point(p);});
    e.b.triangle(id+"-head",head,tint,material);
  }
  function digit(e,id,value,x,y,z,tint,emission){
    for(var index of DIGITS[value%10]){
      var [dx,dy,w,h]=SEGMENTS[Number(index)];
      e.part(id+"-segment-"+index,[x+dx*.78,y+dy*.78,z],[w*.78,h*.78,.009],tint,glow(emission));
    }
  }
  function direction(light,towards,from){
    if(light.forward)return light.forward;
    var heading=(towards.x-from.x)*Math.cos(light.yaw||0)-(towards.z-from.z)*Math.sin(light.yaw||0);
    return heading>=0?1:-1;
  }
  function renderLamp(b,id,light,index,forward,dial){
    b.site(id+"-address-"+index,"错帧里门牌灯",light.x,light.z,"朝向与逐盏点亮的顺序由寄件箱旁的拨杆控制。",function(){
      var e=new Actors.Emitter(b,{y:light.y,yaw:light.yaw||0},"");
      var frame=dial.bright?WHITE:PALE,soft=dial.bright?ICE:BLUE;
      e.part("wall-mount",[0,0,-.036],[.68,.36,.112],INK,METAL);
      e.part("beveled-case",[0,0,.035],[.63,.327,.086],frame,METAL);
      e.part("recessed-window",[.014,0,.084],[.55,.246,.019],INK,{material:16});
      e.part("number-divider",[-.075,0,.100],[.011,.214,.009],SHADOW,METAL);
      var number=index+1;
      digit(e,"tens",Math.floor(number/10),-.238,0,.103,frame,.19+dial.bright*.39);
      digit(e,"ones",number%10,-.147,0,.103,frame,.19+dial.bright*.39);
      var angle=dial.program==="desync"?-Math.PI*.5:(forward*(dial.program==="reverse"?-1:1)>0?0:Math.PI);
      arrow(e,"routing-arrow",.117,0,.115,angle,.91,dial.bright?WHITE:soft,dial.bright?1.62:.44);
      for(var x of [-.294,.294]){
        e.part("screw-"+x,[x,.141,.087],[.025,.025,.013],SHADOW,{...METAL,shape:2,pitch:Math.PI*.5});
      }
    });
  }
  function renderPanel(b,id,panel,program,elapsed){
    b.site(id+"-switch","寄件箱换向开关",panel.x,panel.z,"蓝色箱体上标着两种播放方向。",function(){
      var e=new Actors.Emitter(b,{y:panel.y,yaw:panel.yaw||0},"");
      e.part("back-bracket",[0,-.06,-.050],[.675,.57,.132],INK,METAL);
      e.part("powder-coated-shell",[0,-.048,.030],[.63,.52,.190],BLUE,METAL);
      e.part("rim",[0,-.024,.133],[.586,.446,.034],PALE,METAL);
      e.part("switch-field",[0,-.115,.154],[.54,.22,.018],NAVY,METAL);
      e.part("letter-slot",[0,.112,.153],[.385,.048,.035],INK,METAL);
      e.part("letter-slot-drip-edge",[0,.144,.160],[.420,.026,.070],WHITE,METAL);
      e.part("wall-conduit",[.238,-PANEL_POLE,-.022],[.049,.55,.047],SHADOW,{...METAL,shape:2});
      var forward=program==="forward",reverse=program==="reverse";
      arrow(e,"forward",.175,-.127,.174,0,.65,forward?WHITE:ICE,forward?1.4:.42);
      arrow(e,"reverse",-.175,-.127,.174,Math.PI,.65,reverse?WHITE:ICE,reverse?1.4:.42);
      e.ball("selector-joint",[0,-.125,.186],[.044,.044,.032],INK,METAL);
      var travel=Math.min(1,elapsed*4.1),offset=mix(0,forward?.064:reverse?-.064:0,travel);
      var grip=[offset,-.051,.24];
      e.beam("selector-stem",[0,-.126,.193],grip,.026,PALE,METAL);
      e.ball("selector-cap",grip,[.046,.049,.043],WHITE,METAL);
      if(program==="desync")e.ball("fault-lamp",[.251,.135,.162],[.018,.018,.010],ICE,glow(.83));
    });
  }
  function range(a,p){return Math.hypot(a[0]-p.x,a[1]-p.y,a[2]-p.z);}
  function create(sites){
    var {HOST,PANEL,LIGHTS}=sites,ID=sites.id||HOST.id+"-mail";
    var CLOSE={id:"close",label:"回到巷子"};
    var PREVIEW=Math.max(3.4,LIGHTS.length*UPDATE_INTERVAL+1.25);
    var forward=LIGHTS.map(function(light,i){
      return direction(light,LIGHTS[i+1]||light,LIGHTS[i+1]?light:LIGHTS[i-1]||light);
    });
    var targetHost={id:HOST.id,kind:"person",actorId:HOST.id,speaker:HOST.name,label:"问"+HOST.name+"门牌灯怎么回事",
      taskId:ID,zone:HOST.zone||{x:HOST.x,y:HOST.y+1.4,z:HOST.z},reach:HOST.reach||1.8,requiresSight:true,
      entry:{offer:ID+"-offer",program:ID+"-remind",preview:ID+"-watch",done:ID+"-reported"}};
    var targetPanel={id:PANEL.id,kind:"object",speaker:"错帧里寄件箱",label:"扳动寄件箱的方向杆",
      taskId:ID,zone:PANEL.zone||{x:PANEL.x,y:PANEL.y,z:PANEL.z},reach:PANEL.reach||1.66,requiresSight:true,
      entry:{program:ID+"-choose",preview:ID+"-watch",done:ID+"-repeat"}};
    var nodes={
      [ID+"-offer"]:{text:"送件员跟着门牌灯走，走到一半发现自己在给墙送信。箱子上有两档。要去楼梯就顺播，要去街口就倒播。麻烦你替我拨一次。",choices:[
        {id:ID+"-accept",label:"看看门牌灯的拨杆",advance:"offer"},CLOSE]},
      [ID+"-remind"]:{text:"看见寄件箱的投信口了吗？下面那根就是方向杆。它只管门牌灯，不会把楼梯也倒着播放。",choices:[CLOSE]},
      [ID+"-choose"]:{text:"拨到顺播，门牌灯从街口亮到楼梯。拨到倒播，就从楼梯亮回街口。",choices:[
        {id:ID+"-forward",label:"顺播 · 去楼梯",advance:"program",selection:"forward"},
        {id:ID+"-reverse",label:"倒播 · 回街口",advance:"program",selection:"reverse"},CLOSE]},
      [ID+"-watch"]:{text:"先听拨杆响一声，再看墙上的门牌灯按什么顺序亮起来。",choices:[CLOSE]},
      [ID+"-reported"]:{text:"可以了。楼梯、街口、楼梯。我们今天总算少了一个叫墙的收件人。",choices:[CLOSE]},
      [ID+"-repeat"]:{text:"这回墙没收到信。想试另一边的话，可以再拨一遍。",choices:[
        {id:ID+"-reset",label:"再换一次方向",restart:"program",next:ID+"-choose"},CLOSE]}
    };
    var MISSION={tasks:[{id:ID,title:"给墙送错的信",restartAt:"program",steps:[
      {id:"offer",status:"available",targetId:HOST.id,instruction:"找到错帧里的街坊"+HOST.name+"，问问门牌灯怎么了。"},
      {id:"program",status:"active",targetId:PANEL.id,instruction:"到寄件箱旁按 E，选门牌灯指向楼梯或街口。"},
      {id:"preview",status:"active",marker:LIGHTS[Math.floor(LIGHTS.length/2)]||PANEL,instruction:"看巷子里的门牌灯沿新方向依次亮起。",
        advanceWhen:function(context){return context.elapsed>=PREVIEW;}},
      {id:"done",status:"complete",instruction:"门牌灯已换向。可以在寄件箱重拨方向。"}
    ]}],targets:[targetHost,targetPanel],nodes:nodes};

    function view(session,time){
      var outcome=session.outcome(ID);
      return {phase:session.step(ID),elapsed:session.seconds(ID,time),program:outcome?.selection,run:outcome?.run||0};
    }
    function draw(b,camera,inView,state,time){
      if(range(camera,HOST)>95&&range(camera,PANEL)>95)return {residents:1,visiblePeople:0,audio:[],event:null};
      var program=state?.program||"desync",preview=state?.phase==="preview";
      var elapsed=preview?state.elapsed:PREVIEW;
      var step=preview?Math.floor(elapsed/UPDATE_INTERVAL):Math.floor((time%(PREVIEW+2))/UPDATE_INTERVAL);
      var current=program==="reverse"?LIGHTS.length-1-step:step;
      var visiblePeople=0;
      if(inView(PANEL,.65,75))renderPanel(b,ID,PANEL,program,elapsed);
      for(var i=0;i<LIGHTS.length;i++){
        var light=LIGHTS[i];
        if(!inView(light,.56,78))continue;
        var bright=program==="desync"?i===0&&Math.sin(time*3.5)>.26:current===i;
        renderLamp(b,ID,light,i,forward[i],{program:program,bright:bright});
      }
      if(inView(HOST,1.95,95)){
        var focus=LIGHTS[current]||PANEL,d=range(camera,HOST);
        var angle=Math.atan2(focus.x-HOST.x,focus.z-HOST.z)-HOST.yaw;
        var glance=Math.max(-.63,Math.min(.63,Math.atan2(Math.sin(angle),Math.cos(angle))));
        var look=preview||program==="desync"&&Math.sin(time*.81)>.36;
        var pose={...HOST,lookYaw:look?glance*(preview?Math.min(1,.25+elapsed*3):.65):Math.sin(time*.72)*.11,inspect:look?.08:0};
        Actors.drawPerson(b,HOST.id,pose,KEEP_LOOK,preview||state?.phase==="program"?"talk":"wait",time,0,d,0);
        visiblePeople=1;
      }
      var audio=[];
      if(preview&&elapsed<.45&&range(camera,PANEL)<28){
        audio.push({id:ID+"-switch-click",event:state.run,oneShot:true,kind:"trail-stamp",x:PANEL.x,y:PANEL.y,z:PANEL.z,
          gain:.25,pitch:1.35,radius:17});
      }
      var event={id:ID,phase:state?.phase||"offer",run:state?.run||0,program:program,x:PANEL.x,y:PANEL.y,z:PANEL.z,
        label:program==="reverse"?"门牌灯朝街口依次亮起":program==="forward"?"门牌灯沿巷子亮到楼梯":"错帧里的门牌灯指着墙"};
      return {residents:1,visiblePeople:visiblePeople,audio:audio,event:event};
    }
    return Object.freeze({ID:ID,MISSION:MISSION,view:view,draw:draw});
  }
  return Object.freeze({create:create});
});
