/* Cordon, field equipment and physical ore recovery on the city clock. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(
    node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-meteor-sites"):root.CityShuttleMeteorSites,
    node?require("./city-shuttle-meteor-vfx"):root.CityShuttleMeteorVfx,
    node?require("./city-shuttle-meteor-mining"):root.CityShuttleMeteorMining,
    node?require("./city-shuttle-meteor-tools"):root.CityShuttleMeteorTools,
    node?require("./city-shuttle-meteor-station"):root.CityShuttleMeteorStation,
    node?require("./city-shuttle-meteor-fire"):root.CityShuttleMeteorFire);
  if(node)module.exports=api;
  if(root)root.CityShuttleMeteor=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Sites,Vfx,Mining,Tools,Station,Fire){
  "use strict";
  var GUARD="meteor-perimeter-guard",WORK="meteor-workstation",HANDOFF="meteor-handoff";
  var POLICE={...Actors.PROFILES[14],top:[.164,.238,.315],bottom:[.116,.161,.222],
    cloth:[3,2],bag:false,hat:[.107,.153,.207],longHair:false};
  var MISSION={targets:[
    {id:GUARD,actorId:GUARD,kind:"person",speaker:"巡警程宁",label:"向巡警程宁询问清理",entry:"meteor-guard",
      reach:2.02,requiresSight:true,locate:function(context){return context.meteorGuard;}},
    {id:WORK,kind:"object",speaker:"陨石清理台",label:"使用陨石清理台",entry:"meteor-work",
      reach:2.05,requiresSight:true,locate:function(context){return context.carry?null:context.meteorWork;}},
    {id:HANDOFF,actorId:GUARD,kind:"person",speaker:"巡警程宁",label:"和程宁交接现场",entry:"meteor-handoff",
      reach:2.15,requiresSight:true,locate:function(context){return context.meteorHandoff;}}
  ],nodes:{
    "meteor-guard":{text:"封控线里面有块天外来的石头。成色好，掉一小块就够换设备。你愿意清理，就从黄黑锥桶的缺口进，先去找采样台旁的镐子。",
      choices:[{id:"meteor-permit",label:"我来帮忙清理",next:"meteor-guard-approved"},{id:"close",label:"我先在外面看看"}]},
    "meteor-guard-approved":{text:"我在缺口这边看着。采到九成就过关。有人想把石头挖出一个包浆来，我也拦不住。",
      choices:[{id:"close",label:"去采样台"}]},
    "meteor-work":{text:"挖出来的矿料会自动过秤，够数就能在这张台上换工具。拿好装备，走到石头边再动手。",
      choices:[{id:"close",label:"回到现场"}]},
    "meteor-handoff":{text:"已经清过九成了。要是还想听喇叭吸石头，你可以接着挖。收工的话，我带人把路面恢复原样。",
      choices:[{id:"meteor-finish",label:"交接现场",next:"meteor-handoff-complete"},{id:"close",label:"我再挖一会儿"}]},
    "meteor-handoff-complete":{text:"辛苦，后面交给我们。",choices:[{id:"close",label:"返回"}]}
  }};
  var LABELS={fall:"陨石正在坠落",impact:"陨石落地 · 等候现场封控",secured:"现场封控 · 可协助清理",
    mining:"陨石回收进行中",repair:"现场清运与抢修",restored:"清运完毕 · 通行已恢复"};
  function clamp(value){return Math.min(1,Math.max(0,value));}
  function range(point,camera){return Math.hypot(point.x-camera[0],point.y-camera[1],point.z-camera[2]);}
  function approach(a,b,t){
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,yaw:Math.atan2(b.x-a.x,b.z-a.z)};
  }
  function zone(p,height){return {x:p.x,y:p.y+height,z:p.z};}

  function cone(b,id,x,y,z){
    b.part(id+"-foot",x,y+.038,z,.39,.076,.39,[.159,.191,.204],{material:21});
    b.cylinder(id+"-orange",x,y+.31,z,.152,.51,.152,[.794,.339,.133],
      {material:23,parameter:.16,solid:false});
    b.cylinder(id+"-reflector",x,y+.355,z,.087,.10,.087,[.854,.767,.544],
      {material:6,parameter:.72,emission:.26,solid:false});
  }
  function barricade(b,point,index){
    b.site("meteor-barricade-"+index,"现场隔离栏",point.x,point.z,"封控线留有通向清理台的入口。",function(){
      var yaw=point.yaw||0,w=point.width||2.4;
      var e=new Actors.Emitter(b,{x:0,y:point.y,z:0,yaw:yaw},"");
      for(var side of [-1,1]){
        var at=side*w*.42;
        e.part("foot-"+side,[at,.036,0],[.18,.072,.58],[.206,.235,.247],{material:21,solid:true});
        e.part("leg-"+side,[at,.43,0],[.058,.84,.07],[.237,.294,.320],{material:21,solid:true});
        var p=e.point([side*(w*.5+.22),0,0]);
        cone(b,"cone-"+side,p[0],p[1],p[2]);
      }
      e.part("crossbar",[0,.69,0],[w,.167,.072],[.771,.641,.273],{material:21,solid:true});
      for(var i=0;i<Math.floor(w/.25);i++){
        var offset=i*.245-w*.5+.125;
        for(var facing of [-1,1])
          e.part("stripe-"+i+"-"+facing,[offset,.69,facing*.039],[.083,.15,.006],[.264,.287,.273],
            {material:21,roll:.36});
      }
    });
  }
  function drawOfficer(b,pose,time,camera,running){
    Actors.drawPerson(b,GUARD,{...pose,name:"程宁"},POLICE,running?"run":"wait",time,
      running?2.75:0,range(pose,camera),running?time*2.75:0);
    b.site("meteor-officer-kit","程宁的巡警制服",pose.x,pose.z,"制服上有反光背牌和肩部电台。",function(){
      var e=new Actors.Emitter(b,{...pose,x:0,z:0},"");
      var patch=[.738,.777,.793],radio=[.099,.129,.151];
      e.part("shoulder-radio",[-.224,1.251,.112],[.076,.125,.048],radio,{material:21});
      e.beam("antenna",[-.248,1.31,.129],[-.263,1.48,.127],.012,radio,{material:21,solid:false});
      e.part("badge",[.112,1.286,.158],[.049,.041,.012],patch,{material:27});
      e.part("back-panel",[0,1.274,-.114],[.23,.081,.012],patch,{material:23});
      e.part("panel-stripe",[0,1.27,-.124],[.174,.018,.009],radio,{material:23});
    });
  }

  function create(random=Math.random){
    var site=null,phase="idle",age=0,cycle=0,next=67+random()*32,forced=null,now=0;
    var mining=Mining.create(),permitted=false,equipped=false,stroke=null,strikes=[],strikeNumber=0;
    var officerTime=0,impactAt=0,handedBack=false,result=null,previous=null;
    var aim=null,local=false,feedback=null,feedbackAt=0;
    var fire=Fire.create(),burned=false,heightPeople=0,size=0,severity=0,still=false;
    function enter(nextPhase){phase=nextPhase;age=0;}
    function arm(spawnId){
      if(phase!=="idle")return;
      var match=Sites.SITES.find(function(point){return point.spawn.id===spawnId;});
      if(match){forced=match;next=now+7;}
    }
    function launch(){
      var options=Sites.SITES.filter(function(point){return point!==previous;});
      site=forced||options[Math.floor(random()*options.length)]||Sites.SITES[0];
      forced=null;previous=site;cycle++;permitted=false;equipped=false;officerTime=0;
      var height=3+Math.floor(random()*(heightPeople?7:8));
      heightPeople=heightPeople>0&&height>=heightPeople?height+1:height;
      size=heightPeople*1.77;severity=(heightPeople-3)/7;
      burned=random()<.28+severity*.64;fire.reset();
      stroke=null;strikes=[];aim=null;feedback=null;handedBack=false;result=null;
      mining.reset(8800+Math.round(16400*severity));enter("fall");
    }
    function guardRunDuration(){
      return Math.max(.3,Math.hypot(site.guard.x-site.handoff.x,site.guard.z-site.handoff.z)/2.4);
    }
    function guardPose(){
      var gate=site.guard,path=gate.path;
      if(age<3.5&&phase==="secured"&&path?.length>1){
        var step=age/3.5*(path.length-1),index=Math.floor(step);
        function p(at){return {x:at[0],y:at[1],z:at[2]};}
        return approach(p(path[index]),p(path[index+1]),step-index);
      }
      if(officerTime<=0)return gate;
      var t=clamp(officerTime/guardRunDuration());
      return t>=1?site.handoff:approach(gate,site.handoff,t);
    }
    function canUse(){return permitted&&(phase==="secured"||phase==="mining");}
    function workSafe(){return !burned||fire.status().secured;}
    function setFeedback(text){feedback=text;feedbackAt=now;}
    function update(dt,time,player,view,hooks,mineHeld){
      now=time;age+=dt;
      still=hooks.reducedMotion===true;
      if(phase==="idle"&&now>=next)launch();
      else if(phase==="fall"&&age>=Vfx.FALL_SECONDS){
        impactAt=now;enter("impact");
        if(burned)fire.start(site,size,cycle);
      }
      else if(phase==="impact"&&age>=Vfx.BURST_SECONDS)enter("secured");
      else if(phase==="secured"&&age>295)enter("repair");
      else if(phase==="mining"&&age>340)enter("repair");
      else if(phase==="repair"&&age>=1.94){fire.reset();enter("restored");}
      else if(phase==="restored"&&age>=6){next=now+125+random()*95;site=null;enter("idle");}
      if(burned)fire.update(dt,time,hooks);
      if(strikes.length)strikes=strikes.filter(function(event){return now-event.time<(Vfx.STRIKE_LIFE||1.25);});
      local=Boolean(site&&player&&Math.hypot(site.x-player.x,site.z-player.z)<33&&Math.abs(site.y-player.y)<5);
      aim=null;
      if(!local||!canUse()||!equipped){stroke=null;return;}
      var info=mining.snapshot();
      if(info.canFinish)officerTime=Math.min(guardRunDuration(),officerTime+dt);
      var point=Vfx.contact(site,info.progress,player,size);
      var eye=[player.x,player.y+(hooks.eyeHeight||1.62),player.z];
      var dx=point[0]-player.x,dz=point[2]-player.z,span=Math.hypot(dx,dz),yaw=player.yaw;
      var heading=span>.06?(dx*Math.sin(yaw)-dz*Math.cos(yaw))/span:1;
      var pitchError=Math.abs(Math.atan2(point[1]-eye[1],span)-view[4]);
      var tool=Mining.TOOLS[info.tier],reachable=span<=tool.reach&&heading>.55&&pitchError<1.42&&
        Math.abs(point[1]-eye[1])<2.05&&player.speed<3&&hooks.clear(eye,point);
      aim={point:point,reachable:reachable,needLook:span<=tool.reach&&heading>.55&&pitchError>.95};
      if(info.progress>=1){stroke=null;return;}
      if(stroke){
        var fraction=clamp((now-stroke.start)/stroke.duration);
        if(!stroke.connected&&fraction>=Tools.CONTACT_PHASE){
          stroke.connected=true;
          if(reachable&&Math.hypot(point[0]-stroke.point[0],point[2]-stroke.point[2])<1.12){
            var hit=mining.strike(now);
            if(hit){
              var at={tier:stroke.tier,point:stroke.point,phase:Tools.CONTACT_PHASE,active:true};
              var origin=Tools.tip(player,at,hooks.firstPerson,view,hooks.profile)||eye;
              strikes.push({id:++strikeNumber,time:now,tier:stroke.tier,point:stroke.point,origin:origin,
                power:clamp(hit.amount/900),big:hit.surge});
              age=0;setFeedback("+"+hit.amount+" 千克 · +"+hit.credits+" 券"+(hit.surge?" · 碎裂加成":""));
            }
          }
        }
        if(fraction>=1)stroke=null;
      }
      if(!stroke&&mineHeld&&dt>0&&reachable)stroke={start:now,duration:tool.duration,tier:info.tier,point:point,connected:false};
    }
    function permit(){if(phase==="secured"&&age>=3.5&&workSafe())permitted=true;}
    function useStation(){
      if(!canUse())return false;
      var info=mining.snapshot();
      if(!equipped){
        equipped=true;enter("mining");
        setFeedback("已拿起短柄镐 · 走到矿石正面");
      }else if(mining.upgrade()){
        stroke=null;age=0;setFeedback("已换装 "+mining.snapshot().equipment);
      }else if(info.upgrade&&info.progress<1){
        setFeedback("换装需要 "+info.upgrade.price+" 券");
      }else setFeedback("当前装备 "+info.equipment);
      return true;
    }
    function finish(){
      if(!canUse()||officerTime<guardRunDuration()||!mining.finish())return false;
      result=mining.snapshot();handedBack=true;stroke=null;aim=null;enter("repair");
      return true;
    }
    function clearStroke(){stroke=null;}
    function toolPose(){
      if(!equipped||!local||!canUse()||!aim)return null;
      var info=mining.snapshot();
      return {tier:stroke?.tier??info.tier,point:stroke?.point||aim.point,active:Boolean(stroke),
        phase:stroke?clamp((now-stroke.start)/stroke.duration):0};
    }
    function targets(){
      if(!site)return {};
      var atGate=phase==="secured"&&age>=3.5&&workSafe(),ready=canUse();
      return {meteorGuard:atGate?zone(guardPose(),1.4):null,
        meteorWork:ready&&(!equipped||mining.snapshot().upgrade)?zone(site.work,1.08):null,
        meteorHandoff:ready&&officerTime>=guardRunDuration()?zone(guardPose(),1.4):null};
    }
    function status(){
      if(!site||!local||!canUse())return null;
      return {...mining.snapshot(),equipped:equipped,canStrike:Boolean(aim?.reachable),
        handoff:officerTime>=guardRunDuration(),needLook:Boolean(aim?.needLook),feedback:now-feedbackAt<1.38?feedback:null};
    }
    function damaged(){
      return Boolean(site)&&(phase==="impact"||phase==="secured"||phase==="mining"||phase==="repair"&&age<.54);
    }
    function hazards(){return damaged()?(site.hazards||[]).concat(fire.hazards()):[];}
    function roadImpact(){
      if(!damaged()||site.kind!=="road")return null;
      return {x:site.x,y:site.y,z:site.z,radius:site.radius*(.86+.66*severity),landing:phase==="impact"&&age<.48};
    }
    function pedestrianHazard(){
      if(!damaged()&&!(phase==="fall"&&age>3.55-severity*1.35))return null;
      var urgent=phase==="fall"||phase==="impact";
      return {x:site.x,y:site.y,z:site.z,radius:11+(urgent?24:17)*severity,hurry:urgent};
    }
    function notice(){
      if(!site)return null;
      var target=targets().meteorHandoff|| (canUse()?site.work:site.guard);
      var opacity=phase==="repair"&&handedBack?Math.max(0,Math.min(1,age/.26,(1.9-age)/.38)):0;
      var activity=fire.status(),label=LABELS[phase];
      if(phase==="secured"&&!workSafe()){
        var emergency={arrival:"火点蔓延 · 消防车赶来",deploy:"消防车就位 · 正在展开水带",suppress:"消防员正在压制火点"};
        label=emergency[activity.phase]||"现场有火 · 等候消防确认";
      }
      return {id:site.id,name:site.name,kind:site.kind,phase:phase,cycle:cycle,label:label,opacity:opacity,
        heightPeople:heightPeople,height:size,fire:burned?activity:null,
        target:{x:target.x,y:target.y,z:target.z,name:site.name},cleared:result?.progress??0};
    }
    function shake(eye){
      if(!damaged())return;
      var distance=range(site,eye),elapsed=now-impactAt,ground=elapsed-distance/740,air=elapsed-distance/343;
      if(ground<0||air>2.7||distance>680)return;
      var tremor=ground<.61?Math.sin(ground*39)*Math.exp(-ground*7)*clamp(ground/.046):0;
      var shove=air>0?Math.exp(-air*2.55)*clamp(air/.066):0;
      var attenuation=Math.exp(-distance/(122+severity*138));
      eye[3]+=(tremor*.009+Math.sin(air*19.5)*shove*(.017+.037*severity))*attenuation;
      eye[4]+=(tremor*(.016+.009*severity)+Math.sin(air*15.3+.62)*shove*(.022+.066*severity))*attenuation;
    }
    function dustAt(eye){
      return damaged()?Vfx.dustAt(site,now-impactAt,size,eye):0;
    }
    function draw(b,camera,time){
      var audio=[],visiblePeople=0,visibleVehicles=0,people=0,vehicles=0,damage=damaged();
      for(var point of Sites.SITES){
        if(point===site&&damage||range(point,camera)>730)continue;
        Sites.drawIntact?.(b,point);
      }
      if(!site)return {audio:audio,visiblePeople:0};
      var info=mining.snapshot(),near=range(site,camera);
      if(phase==="fall"||damage){
        var visual=Vfx.draw(b,{site:site,phase:phase,age:age,size:size,reducedMotion:still,
          progress:info.progress,serial:cycle,impactAge:now-impactAt,
          strikes:strikes.map(function(event){return {...event,age:now-event.time};})},camera,time);
        audio.push(...visual.audio);
      }
      if(damage&&near<260)Sites.drawDamage(b,site,now-impactAt,{sizeMeters:size,severity:severity,fire:burned});
      if(damage&&burned){
        var response=fire.draw(b,camera,time);
        audio.push(...response.audio);people+=response.people;vehicles+=response.vehicles;
        visiblePeople+=response.visiblePeople;visibleVehicles+=response.visibleVehicles;
      }
      if(damage&&phase!=="impact"&&near<175){
        site.cordon.forEach(function(point,i){barricade(b,point,i);});
        if(workSafe())Station.draw(b,site,{...info,permitted:permitted,equipped:equipped},time);
        var running=phase==="secured"&&age<3.5&&site.guard.path?.length>1||officerTime>0&&officerTime<guardRunDuration();
        drawOfficer(b,guardPose(),time,camera,running);visiblePeople++;
      }
      return {audio:audio,visiblePeople:visiblePeople,visibleVehicles:visibleVehicles,people:people,vehicles:vehicles};
    }
    return Object.freeze({arm:arm,update:update,permit:permit,useStation:useStation,finish:finish,clearStroke:clearStroke,
      targets:targets,status:status,toolPose:toolPose,hazards:hazards,roadImpact:roadImpact,
      pedestrianHazard:pedestrianHazard,notice:notice,shake:shake,dustAt:dustAt,draw:draw});
  }
  return Object.freeze({MISSION:MISSION,GUARD:GUARD,WORK:WORK,HANDOFF:HANDOFF,create:create});
});
