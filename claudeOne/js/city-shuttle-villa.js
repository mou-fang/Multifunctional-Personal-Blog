/* The player's hillside house and the civilian weather recovery watch. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-villa-sites"):root.CityShuttleVillaSites,
    node?require("./city-shuttle-villa-house"):root.CityShuttleVillaHouse,
    node?require("./city-shuttle-villa-lower"):root.CityShuttleVillaLower);
  if(node)module.exports=api;
  if(root)root.CityShuttleVilla=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,House,Lower){
  "use strict";
  var SITE=Sites.SITE,PI=Math.PI,TAU=PI*2,WARNING=156,PILOT=46;
  var DEVICE={lights:"villa-wall-light",garage:"villa-garage-release",bedroom:"villa-rest-bed",
    power:"villa-reserve-power",signals:"villa-weather-link",console:"villa-flight-desk"};
  var DIRECT={[DEVICE.lights]:"lights",[DEVICE.garage]:"garage",[DEVICE.power]:"power",[DEVICE.signals]:"signals"};
  var LABEL={warning:"山岬上空 · 失联气象浮囊",pilot:"山岬上空 · 正在接引",
    recovered:"浮囊已接入岸站",drift:"浮囊转向外海",clear:"山岬警报解除"};
  var CLOSE={id:"close",label:"离开"};
  function point(x,y,z){return {x:SITE.x+x,y:SITE.y+y,z:SITE.z+z};}
  function clamp(value,a,b){return Math.max(a,Math.min(b,value));}
  function smooth(t){return t*t*(3-2*t);}
  function darkAt(minutes){return minutes<6*60+43||minutes>18*60+22;}
  function mark(key){
    return point(...(House.MARKS[key]||Lower.MARKS[key]));
  }
  function dockPoint(){
    var path=Sites.ENTRY||[0,3.6,18.43];
    return {...point(...path),name:"云岬宅 · 正门"};
  }
  function target(key,speaker,label,enabled){
    return {id:DEVICE[key],kind:"object",speaker:speaker,label:label,entry:DEVICE[key],
      reach:key==="bedroom"?2.05:1.91,requiresSight:true,
      locate:function(context){return (!enabled||enabled(context.villa))?mark(key):null;}};
  }
  function choice(id,label,allowed,unavailable,next){
    return {id:id,label:label,allowed:allowed,unavailable:unavailable,next:next};
  }
  var MISSION={targets:[
    target("lights","会客厅墙壁开关","切换会客厅灯光"),
    target("garage","私人车库开关","开关车库卷门"),
    target("bedroom","云岬宅卧室","在家休息"),
    target("power","值守室备用电源","接通值守室备用电"),
    target("signals","气象链路接收台","接通气象链路",function(status){return status?.power;}),
    target("console","山岬接引终端","操作地下气象终端")
  ],nodes:{
    [DEVICE.lights]:{text:"会客厅的分区灯路。",choices:[{id:"villa-light-toggle",label:"切换灯光"},CLOSE]},
    [DEVICE.garage]:{text:"控制面向车道的分节卷门。",choices:[{id:"villa-garage-toggle",label:"切换卷门"},CLOSE]},
    [DEVICE.bedroom]:{text:"从这里能看到薄雾掠过山脊。可以休息到想看的时段。",
      choices:[{id:"villa-dawn",label:"休息到 06:10"},{id:"villa-dusk",label:"休息到 18:35"},CLOSE]},
    [DEVICE.power]:{text:"备用电给地下接收台和观察屏供电。",choices:[{id:"villa-power-on",label:"接通备用电"},CLOSE]},
    [DEVICE.signals]:{text:"接通岸站接引链路。",choices:[{id:"villa-signals-on",label:"接通气象链路"},CLOSE]},
    [DEVICE.console]:{text:"岸站接收浮囊腹部的带状识别标志。操控灯塔无人机，把浮囊保持在画面中央，接引线就会接管。",
      choices:[choice("villa-fly","接入灯塔无人机",function(ctx){return ctx.villa?.canPilot;},"先接通备用电和气象链路，再回来。"),
        choice("villa-trial","启动一次接引演练",function(ctx){return ctx.villa?.phase==="idle";},"当前值守尚未结束。"),CLOSE]}
  }};

  var BALLOON=[.483,.665,.673],PAPER=[.844,.855,.747],ORANGE=[.817,.382,.171],
    GRAPHITE=[.203,.291,.308],SEA=[.212,.487,.525],GLASS={material:16,solid:false},
    METAL={material:21,solid:false},SKIN={material:23,wx:.375,wy:.58,solid:false},LIGHT={material:6,solid:false};
  function weatherBalloon(b,p,angle,signal,fade){
    b.site("villa-research-balloon","雨后失联的气象浮囊",p.x,p.z,"织物气囊带着带状识别牌和摆动的气象盒。",function(){
      b.ball("main-envelope",0,p.y+6.40,0,5.7,4.4,5.66,BALLOON,{...SKIN,roll:angle,pitch:angle*.27});
      for(var i=0;i<11;i++){
        var a=i*TAU/11;
        var strap=[];
        for(var j=0;j<=8;j++){
          var f=-1.33+j*.325,c=Math.cos(f),r=5.732*c;
          strap.push([Math.cos(a)*r+.39*Math.sin(f)*angle,p.y+6.40+4.414*Math.sin(f),Math.sin(a)*r]);
        }
        for(var j=1;j<strap.length;j++)b.beam("envelope-stitch-"+i+"-"+j,strap[j-1],strap[j],.055,i%2?PAPER:SEA,SKIN);
      }
      for(var level of [-1,0,1]){
        for(var i=0;i<18;i++){
          var a=i*TAU/18,c=(i+1)*TAU/18,y=p.y+6.24+level*.32,r=5.73-.009*level*level;
          b.beam("identification-band-"+level+"-"+i,[r*Math.cos(a),y,r*Math.sin(a)],
            [r*Math.cos(c),y,r*Math.sin(c)],level===0?.27:.071,level===0?ORANGE:PAPER,SKIN);
        }
      }
      var dx=angle*1.89,dz=Math.sin(angle*2)*.27,y=p.y-.49;
      for(var [i,a] of [0,PI/2,PI,PI*1.5].entries()){
        b.beam("harness-"+i,[2.19*Math.cos(a),p.y+3.14,2.19*Math.sin(a)],
          [dx+.69*Math.cos(a),y+.37,dz+.69*Math.sin(a)],.076,GRAPHITE,METAL);
      }
      b.part("weather-cell",dx,y,dz,1.79,.95,1.53,PAPER,{...METAL,roll:angle});
      b.part("padded-shoulder",dx,y+.45,dz,1.92,.15,1.67,SEA,METAL);
      b.part("glass-module",dx,y+.06,dz+.774,.975,.43,.047,[.379,.604,.656],GLASS);
      b.part("land-strobe",dx,y-.29,dz+.782,.36,.14,.04,signal?[.554,.95,.82]:[.93,.718,.322],
        {...LIGHT,emission:(signal?1.77:.64)*fade,parameter:4.2});
      b.beam("receiver-whip",[dx-.63,y+.34,dz+.29],[dx-.82,y+1.29,dz+.23],.04,GRAPHITE,METAL);
    });
  }
  function surveyLight(b,p,time,turn,connected){
    b.site("villa-light-drone","气象接引用灯塔无人机",p.x,p.z,"从后方观察巡视灯和光学信标。",function(){
      b.part("centre",0,p.y-.89,0,1.47,.57,1.12,PAPER,{...METAL,roll:turn*.09});
      b.ball("upper-cover",0,p.y-.65,.035,.81,.25,.59,SEA,METAL);
      for(var side of [-1,1])for(var fore of [-1,1]){
        var i=(side>0?2:0)+(fore>0?1:0),x=side*1.31,z=fore*.83;
        b.beam("arm-"+i,[side*.49,p.y-.84,fore*.37],[x,p.y-.78,z],.126,GRAPHITE,METAL);
        b.cylinder("ring-"+i,x,p.y-.74,z,.39,.09,.39,GRAPHITE,METAL);
        var phi=time*34+i*1.89;
        b.beam("rotor-"+i,[x-.51*Math.cos(phi),p.y-.685,z-.51*Math.sin(phi)],
          [x+.51*Math.cos(phi),p.y-.685,z+.51*Math.sin(phi)],.046,PAPER,METAL);
      }
      b.ball("lantern-bezel",0,p.y-1.17,-.425,.32,.25,.23,GRAPHITE,METAL);
      b.ball("lantern",0,p.y-1.16,-.568,.21,.18,.075,connected?[.571,.928,.856]:[.936,.824,.619],
        {...LIGHT,parameter:5.2,emission:1.55});
    });
  }
  function create(){
    var phase="idle",age=0,now=0,manualLights=null,garage=0,garageTarget=0,dark=false;
    var power=false,signals=false,armed=Infinity,viewer=false,limit=WARNING,announcedNear=0,cool=0;
    var positionX=0,positionY=0,rateX=0,rateY=0,sync=0,lastAir=null,feedback=null;
    function enter(next){
      phase=next;age=0;feedback=null;
      if(next==="warning"){
        power=false;signals=false;viewer=false;armed=Infinity;announcedNear=0;
      }else if(next==="pilot"){
        positionX=-4.2;positionY=-3.4;rateX=0;rateY=0;sync=0;
      }else if(next==="idle"){viewer=false;cool=now+204;announcedNear=0;}
    }
    function arm(spawn){
      if(phase==="idle"&&spawn?.id===Sites.ALERT_SPAWN)armed=now+6.0;
    }
    function gate(){
      return House.GARAGE||{x0:14.05,x1:24,z:17,bottom:3.6,height:3.1};
    }
    function inDoor(p,margin,yLift){
      if(!p)return false;
      var g=gate();
      return Math.abs(p.y-SITE.y-g.bottom-yLift)<2.3&&p.x>SITE.x+g.x0-margin&&p.x<SITE.x+g.x1+margin&&
        Math.abs(p.z-SITE.z-g.z)<margin;
    }
    function garageAllows(x,y,z,r){
      var g=gate();
      if(garage>.994||!inDoor({x:x,y:y,z:z},r+.12,.94))return true;
      var bottom=SITE.y+g.bottom+g.height*garage;
      return y+r<bottom||y-r>SITE.y+g.bottom+g.height;
    }
    function weatherTrajectory(t){
      return {x:Math.sin(t*.65+.47)*6.2+Math.sin(t*1.29)*1.19,
        y:Math.sin(t*.72+1.04)*3.42+Math.cos(t*1.78)*.47,angle:Math.sin(t*1.16)*.19};
    }
    function direction(flags,yes,no){return (flags&yes?1:0)-(flags&no?1:0);}
    function update(dt,time,player,vehicle,flags,clock){
      now=time;age+=dt;
      dark=darkAt(clock?.minutes??720);
      if(garageTarget===0&&garage>0&&(inDoor(player,.67,0)||inDoor(vehicle?.pose,(vehicle?.length||4.6)*.54,0)))garageTarget=1;
      garage+=clamp(garageTarget-garage,-dt*.74,dt*.74);
      if(phase==="idle"){
        var near=player&&Math.hypot(player.x-SITE.x,player.z-SITE.z)<145;
        announcedNear=near&&now>cool?announcedNear+dt:0;
        if(now>=armed||announcedNear>140){limit=WARNING;enter("warning");}
      }else if(phase==="warning"&&age>limit){lastAir={x:0,y:0,angle:0};enter("drift");}
      else if(phase==="pilot"){
        var p=weatherTrajectory(age);
        var east=viewer?direction(flags,8,4):0,up=viewer?direction(flags,1,2):0;
        var response=1-Math.exp(-dt*5.4);
        rateX+=(east*8.7-rateX)*response;rateY+=(up*6.9-rateY)*response;
        positionX=clamp(positionX+rateX*dt,-12.7,12.7);
        positionY=clamp(positionY+rateY*dt,-8.0,8.0);
        sync=clamp(sync+dt*(viewer&&Math.abs(p.x-positionX)<2.22&&Math.abs(p.y-positionY)<1.56?.313:-.202),0,1);
        if(sync>=1||age>=PILOT){
          lastAir=p;
          enter(sync>=1?"recovered":"drift");
        }
      }else if((phase==="recovered"||phase==="drift")&&age>8.7){
        viewer=false;enter("clear");
      }else if(phase==="clear"&&age>10.5)enter("idle");
    }
    function status(){
      return {phase:phase,garageOpen:garageTarget===1,power:power,signals:signals,
        canPilot:phase==="warning"&&power&&signals||phase==="pilot",lights:manualLights};
    }
    function operate(action,player,vehicle){
      if(action==="lights"){manualLights=!(manualLights??dark);return true;}
      if(action==="garage"){
        if(garageTarget===1&&(inDoor(player,.67,0)||inDoor(vehicle?.pose,(vehicle?.length||4.6)*.54,0)))return false;
        garageTarget=1-garageTarget;return true;
      }
      if(action==="power"){power=true;return true;}
      if(action==="signals"){
        if(!power){feedback={label:"先到旁边接通备用电",until:now+4.5};return false;}
        signals=true;return true;
      }
      if(action==="villa-trial"&&phase==="idle"){limit=74;enter("warning");return true;}
      if(action==="villa-fly"&&status().canPilot){
        if(phase==="warning")enter("pilot");
        viewer=true;return true;
      }
      return false;
    }
    function air(){
      var base=118;
      if(phase==="pilot"){
        var drift=weatherTrajectory(age);
        return {drift:drift,balloon:point(75+drift.x,base+drift.y,-26),drone:point(75+positionX,base+positionY,-.8)};
      }
      if(phase==="recovered"||phase==="drift"){
        var p=lastAir||{x:0,y:0,angle:0},t=smooth(clamp(age/8.71,0,1));
        return {drift:p,balloon:point(75+p.x+44*t,base+p.y-18*t,-26-t*24),
          drone:point(75+positionX,base+positionY,-.8)};
      }
      if(phase==="warning"){
        var drift=weatherTrajectory(age*.35);
        return {drift:drift,balloon:point(99+drift.x,base+drift.y,-53)};
      }
      return null;
    }
    function feed(){
      if(!viewer)return null;
      var p=air();
      if(!p?.drone)return null;
      return {kind:"villa",index:0,total:1,name:"岸站接引 · 灯塔无人机",
        state:[p.drone.x,p.drone.y+1.82,p.drone.z+8.1,0,.131,0,0,0],
        guidance:phase==="pilot"?{x:p.drift.x-positionX,y:p.drift.y-positionY,level:sync,
          seconds:Math.max(0,Math.ceil(PILOT-age))}:{level:phase==="recovered"?1:0,seconds:0,outcome:LABEL[phase]}};
    }
    function closeCamera(){viewer=false;}
    function notice(player){
      if(phase==="idle"||!player||Math.hypot(player.x-SITE.x,player.z-SITE.z)>1050)return null;
      var note=phase==="warning"?signals?"下到家里的值守室，接入无人机。":
        power?"接通岸站气象链路。":"返回云岬宅，走西侧楼梯下到值守室，接通备用电。":
        phase==="pilot"?"在值守室观察屏控制灯塔无人机。":
        phase==="recovered"?"岸站正在接收浮囊。":phase==="drift"?"岸站引导浮囊转向了外海。":"值守设备已恢复待命。";
      if(feedback&&feedback.until>now)note=feedback.label;
      return {phase:phase,label:LABEL[phase],note:note,remaining:phase==="warning"?Math.ceil(limit-age):0,target:dockPoint()};
    }
    function draw(b,camera,time,clock,reducedMotion){
      var audio=[],near=Math.hypot(camera[0]-SITE.x,camera[2]-SITE.z),minutes=clock?.minutes??720;
      if(near<310){
        var dark=darkAt(minutes);
        var v={dark:dark,daylight:!dark,sunlight:dark?.26:.92,livingLights:manualLights??dark,garageOpen:garage,time:time,reducedMotion:reducedMotion,
          power:power,signals:signals,phase:phase};
        House.draw(b,SITE,v);Lower.draw(b,SITE,v);
        if(phase==="warning"&&age<8)audio.push({id:"villa-weather-alert",kind:"siren",...point(1,5,17),gain:.24,radius:195,pitch:.77});
        if(power)audio.push({id:"villa-reserve-hum",kind:"machinery",...mark("power"),gain:.17,radius:25,pitch:.69});
      }
      var p=near<1600?air():null;
      if(p){
        weatherBalloon(b,p.balloon,p.drift.angle,phase==="recovered"||sync>.08,1);
        if(p.drone)surveyLight(b,p.drone,reducedMotion?0:time,rateX,phase==="recovered"||sync>.04);
        if(viewer)audio.push({id:"villa-drone-air",kind:"helicopter",...p.drone,gain:.24,radius:70,pitch:1.48});
      }
      return {audio:audio};
    }
    return Object.freeze({arm:arm,update:update,status:status,operate:operate,draw:draw,notice:notice,feed:feed,
      closeCamera:closeCamera,garageAllows:garageAllows});
  }
  function homeCar(){
    var car=point(...House.MARKS.car);
    return {id:"villa-owned-coupe",type:"car",paint:"silver",label:"云岬宅 · 私家轿车",...car,yaw:0};
  }
  return Object.freeze({MISSION:MISSION,DEVICE:Object.freeze(DEVICE),DIRECT:Object.freeze(DIRECT),create:create,homeCar:homeCar});
});
