/* Observatory work and an eruption that advances on the same clock as the city. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-volcano-sites"):root.CityShuttleVolcanoSites,
    node?require("./city-shuttle-volcano-plume"):root.CityShuttleVolcanoPlume,
    node?require("./city-shuttle-volcano-flow"):root.CityShuttleVolcanoFlow,
    node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleVolcano=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Plume,Flow,Actors){
  "use strict";
  var ID="volcano-field-log",RANGER="volcano-ranger",CONSOLE="volcano-seismograph",SAMPLER="volcano-sampler";
  var DURATION={warning:40,eruption:19,ashfall:43,cool:46};
  var NEXT={warning:"eruption",eruption:"ashfall",ashfall:"cool",cool:"idle"};
  var LABEL={warning:"乌砾山 · 喷发预警",eruption:"乌砾山 · 火山正在喷发",ashfall:"火山灰向市区飘移",cool:"乌砾山 · 熔岩冷却"};
  var WIND=Object.freeze({x:.51,z:.8601744});
  var CLOSE={id:"close",label:"离开"};
  var MISSION={
    targets:[
      {id:RANGER,actorId:RANGER,kind:"person",speaker:"值守员罗岑",label:"和值守员罗岑交谈",reach:2.2,
        entry:{accept:"volcano-greeting",baseline:"volcano-directions",sample:"volcano-directions",report:"volcano-report",done:"volcano-done"},
        taskId:ID,requiresSight:true,locate:function(c){return c.volcano?.ranger;}},
      {id:CONSOLE,kind:"object",speaker:"乌砾山地震记录仪",label:"查看地震记录仪",reach:2.05,
        entry:{baseline:"volcano-read",sample:"volcano-reading-done",report:"volcano-reading-done",done:"volcano-reading-done"},
        taskId:ID,requiresSight:true,locate:function(c){return c.volcano?.console;}},
      {id:SAMPLER,kind:"object",speaker:"乌砾山火山灰采样盘",label:"查看火山灰采样盘",reach:2.05,
        entry:{sample:"volcano-collect",report:"volcano-sample-done",done:"volcano-sample-done"},
        taskId:ID,requiresSight:true,locate:function(c){return c.volcano?.sampler;}}
    ],
    tasks:[{id:ID,title:"乌砾山观测记录",steps:[
      {id:"accept",status:"available",targetId:RANGER,instruction:"登上乌砾山观测台，和值守员罗岑交谈。"},
      {id:"baseline",status:"active",targetId:CONSOLE,instruction:"在台上东侧读取地震记录仪。"},
      {id:"sample",status:"active",targetId:SAMPLER,instruction:"等火山灰落到观测台，在西侧采样盘收集灰样。"},
      {id:"report",status:"active",targetId:RANGER,instruction:"把震动记录和灰样交给值守员罗岑。"},
      {id:"done",status:"complete",instruction:"罗岑已把这份记录放入乌砾山监测档案。"}
    ]}],
    nodes:{
      "volcano-greeting":{text:"最近山脊冒了几回新蒸汽，地震仪也响过。帮我记下台上的震动和灰样吧。观测时留在护栏这边。",
        choices:[{id:"volcano-accept",label:"我来记录",advance:"accept",next:"volcano-directions"},CLOSE]},
      "volcano-directions":{text:"东边的仪器记震动，西边的浅盘收集落灰。灰落得密时，退到台南的棚下。",
        choices:[CLOSE]},
      "volcano-read":{text:"记录纸从细线变成了几束密集的短波。对时后可以把这一段收进观测记录。",
        choices:[{id:"volcano-baseline",label:"抄录这段波形",advance:"baseline",next:"volcano-reading-done"},CLOSE]},
      "volcano-reading-done":{text:"波形已经归档。采样盘在护栏另一头。",choices:[CLOSE]},
      "volcano-collect":{text:"用盘底的方格卡量积灰，再封一份样本。",
        choices:[{id:"volcano-sample",label:"封存灰样",advance:"sample",next:"volcano-sample-done",
          allowed:function(c){return c.volcano?.sampleReady;},unavailable:"采样盘还没有积下足够的灰。"},CLOSE]},
      "volcano-sample-done":{text:"灰样装袋了。过滤网里还有几粒亮得像碎玻璃的碎屑。",choices:[CLOSE]},
      "volcano-report":{text:"灰样、波形、时间都齐了。等回城，我把这袋灰寄给总拿手指测试火山灰细不细的同事。",
        choices:[{id:"volcano-file",label:"把观测记录交给罗岑",advance:"report",next:"volcano-done"},CLOSE]},
      "volcano-done":{text:"记录已登记。清洁班会先清台面，再清风口，免得下一班的记录全是咳嗽声。",choices:[CLOSE]}
    }
  };
  var PEOPLE=[{...Actors.PROFILES[21],top:[.675,.360,.149],bottom:[.226,.254,.250],cloth:[3,1]},
    {...Actors.PROFILES[19],top:[.326,.474,.471],bottom:[.160,.219,.244],cloth:[1,1]},
    {...Actors.PROFILES[7],top:[.615,.556,.453],bottom:[.275,.260,.242],cloth:[1,3]},
    {...Actors.PROFILES[16],top:[.592,.310,.244],bottom:[.268,.280,.308],cloth:[2,1]}];

  function clamp(x){return Math.min(1,Math.max(0,x));}
  function smooth(x){var s=clamp(x);return s*s*(3-2*s);}
  function range(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function zone(point,front=0,height=1.28){return {...point,y:point.y+height,z:point.z+front};}
  function ashAt(ash,x,z){
    var dx=x-ash.source[0],dz=z-ash.source[1];
    var along=dx*ash.wind.x+dz*ash.wind.z;
    var lateral=Math.abs(dx*ash.wind.z-dz*ash.wind.x);
    var width=720+Math.max(0,along)*.49;
    return smooth((along+310)/580)*smooth((ash.reach-along)/780)*(1-smooth(lateral/width));
  }

  function instruments(b,site,view,deposit,now){
    var console=site.console,tray=site.sampler;
    b.site("volcano-live-instruments","乌砾山监测读数",0,0,"震动和采样随喷发进度变化。",function(){
      var waves=[0,.02,-.15,.07,.31,-.31,.73,-.49,.38,-.23,.44,-.16,.16,-.10,.13,0];
      var scale=view.phase==="eruption"?.16:view.phase==="warning"?.035+.073*smooth(view.phaseAge/40):
        view.phase==="ashfall"?.11-.082*smooth(view.phaseAge/43):.022;
      var phase=view.reducedMotion?0:Math.floor(now*4)%waves.length;
      var signal={material:6,emission:.55,solid:false};
      function point(i){
        var lift=waves[(i+phase)%waves.length]*scale;
        return [console.x-.372+.0496*i,console.y+1.202+lift,console.z+.048-lift*.22];
      }
      for(var i=1;i<waves.length;i++)b.beam("trace-"+i,point(i-1),point(i),.010,[.41,.79,.68],signal);
      if(view.phase==="warning"||view.phase==="eruption")
        b.ball("alarm-pilot",console.x+.46,console.y+1.345,console.z+.074,.019,.019,.015,
          [.9,.36,.12],{...signal,emission:view.reducedMotion?.70:.57+.34*Math.sin(now*3.1)**2});
      if(deposit>.005){
        var dust=[.40,.381,.345],grain={material:7,solid:false,wx:.085,wy:.07};
        b.part("tray-dust",tray.x-.215,tray.y+1.064+deposit*.006,tray.z,.46,.003+deposit*.016,
          .36,dust,grain);
        for(var i=0;i<14;i++){
          var x=Math.sin(91*i+7)*.17,z=Math.cos(71*i+9)*.148;
          var size=.007+.013*deposit*(.6+.4*Math.sin(i*51)**2);
          b.ball("ash-grain-"+i,tray.x-.215+x,tray.y+1.068+deposit*.014,tray.z+z,
            size,size*.39,size*.67,i%4===0?[.29,.25,.21]:dust,grain);
        }
      }
    });
  }

  function create(){
    var site=Sites.SITE,phase="idle",phaseAge=0,age=0,cycle=0,now=0,quiet=false;
    var armedAt=Infinity,nextAt=560+Math.random()*330,eligibleAt=0,nearTime=0,sampleReady=false,rescue=null,lastMoved=-Infinity;
    var visitors=site.spectators.map(function(spec){return {spec:spec,step:1,travel:0};});
    function arm(spawn){
      if(phase==="idle"&&Sites.SPAWNS.some(function(start){return start.id===spawn.id;}))armedAt=now+4;
    }
    function enter(next){
      phase=next;phaseAge=0;
      if(next==="warning"){age=0;nearTime=0;cycle++;armedAt=Infinity;}
      if(next==="idle"){
        eligibleAt=now+160;
        nextAt=now+540+Math.random()*370;
        sampleReady=false;
      }
    }
    function state(){
      var eruptionAge=Math.max(0,age-DURATION.warning);
      var flowProgress=smooth(eruptionAge/52);
      var intensity=phase==="warning"?.2+.32*smooth(phaseAge/40):phase==="eruption"?1:
        phase==="ashfall"?1-.43*smooth(phaseAge/43):phase==="cool"?.57*(1-smooth(phaseAge/46)):0;
      return {phase:phase,phaseAge:phaseAge,age:age,eruptionAge:eruptionAge,flowProgress:flowProgress,
        cycle:cycle,intensity:intensity,wind:WIND,reducedMotion:quiet};
    }
    function ash(view){
      if(view.eruptionAge<2||phase==="idle")return null;
      var t=view.eruptionAge-2,rise=smooth(t/14);
      var air=phase==="cool"?1-smooth((phaseAge+6)/36):1;
      var deposit=phase==="cool"?1-smooth((phaseAge-15)/31):1;
      return {source:[site.vent.x,site.vent.z],wind:WIND,reach:400+Math.min(6600,t*165),
        fall:rise*air*.92,deposit:smooth((t-3)/38)*deposit*.91};
    }
    function update(dt,time,player,reducedMotion){
      now=time;quiet=reducedMotion;
      if(dt<=0)return;
      phaseAge+=dt;age+=dt;
      if(phase==="idle"){
        var nearby=player&&range(player,site.lookout)<195;
        nearTime=nearby&&now>=eligibleAt?nearTime+dt:0;
        if(now>=armedAt||now>=nextAt||nearTime>28)enter("warning");
      }else if(phaseAge>=DURATION[phase])enter(NEXT[phase]);
      var view=state();
      if(view.eruptionAge>15&&phase!=="idle")sampleReady=true;
      if(!rescue&&player&&now-lastMoved>5&&Flow.hazardAt(site,view,player.x,player.z,player.y))rescue={at:now,moved:false};
      if(rescue&&now-rescue.at>1.7)rescue=null;
      for(var visitor of visitors){
        var target=phase==="warning"||phase==="eruption"||phase==="ashfall"&&phaseAge<2?0:1;
        var distance=range(visitor.spec.rail,visitor.spec.shelter);
        var stride=dt*(phase==="ashfall"?2.9:1.34)/Math.max(1,distance);
        var step=target>visitor.step?Math.min(target,visitor.step+stride):Math.max(target,visitor.step-stride);
        visitor.travel+=Math.abs(step-visitor.step)*distance;
        visitor.moving=Math.abs(step-visitor.step)>1e-5;
        visitor.step=step;visitor.inward=target===1;
      }
    }
    function rescuePoint(){
      if(!rescue||rescue.moved||now-rescue.at<.36)return null;
      rescue.moved=true;lastMoved=now;
      return Sites.SPAWNS.find(function(point){return point.id==="volcano-north-lookout";});
    }
    function targets(){
      return {ranger:zone(site.ranger),console:zone(site.console,.55,1.48),
        sampler:zone(site.sampler,.55,1.48),sampleReady:sampleReady};
    }
    function weatherAt(eye){
      var layer=ash(state());
      if(!layer)return null;
      return {...layer,local:ashAt(layer,eye[0],eye[2])*layer.fall};
    }
    function notice(player){
      if(phase==="idle"||!player)return null;
      var distance=range(player,site.lookout),layer=weatherAt([player.x,player.y,player.z]);
      var onDeck=distance<18&&Math.abs(player.y-site.lookout.y)<1.5;
      var shelter=range(player,site.shelter)<5.3;
      var notes={warning:onDeck?"已到观测台 · 请留在护栏内":distance<310?"沿岬口步道前往观测台":"北湾已发出预警，可标记观测台",
        eruption:"火山口正在抛出碎屑，熔岩沿南坡冲沟下行",
        ashfall:shelter?"已在观测棚附近":"落灰时可进入建筑或观测棚",cool:"浮灰逐渐散去，熔岩表面正在凝固"};
      var opacity=rescue?clamp(Math.min((now-rescue.at)/.27,(1.64-now+rescue.at)/.52)):0;
      return {phase:phase,label:LABEL[phase],remaining:phase==="warning"?DURATION.warning-phaseAge:0,
        note:rescue?"已转移至观测台":notes[phase],target:{...site.lookout,id:"volcano-guide",name:"乌砾山观测台"},opacity:opacity,ash:layer?.local||0};
    }
    function draw(b,eye,inView,time){
      var view=state(),audio=[],visible=0;
      if(phase!=="idle"){
        Plume.draw(b,site,view,eye);
        Flow.draw(b,site,view,eye);
      }
      var stand=site.lookout,near=Math.hypot(eye[0]-stand.x,eye[2]-stand.z);
      var vent=site.vent,d=Math.hypot(eye[0]-vent.x,eye[1]-vent.y,eye[2]-vent.z);
      if(phase==="warning"&&near<690&&phaseAge%7<2.3)audio.push({id:"volcano-watch-siren",kind:"siren",
        x:stand.x,y:stand.y+4.4,z:stand.z,radius:690,gain:.45,pitch:.53});
      var audible=view.eruptionAge-d/343;
      if(audible>=0&&audible<35&&d<5900){
        var pulse=Math.floor(audible/8.2),after=audible-pulse*8.2;
        if(after<.36)audio.push({id:"volcano-mountain-rumble",kind:"volcano-rumble",x:vent.x,y:vent.y,z:vent.z,
          radius:5900,gain:(pulse===0?.96:.42)*Math.max(.28,1-d/7000),pitch:1-pulse*.06,
          event:cycle*8+pulse,oneShot:true});
      }
      if(near<165){
        if(near<34){
          var localAsh=ash(view);
          instruments(b,site,view,localAsh?localAsh.deposit*ashAt(localAsh,site.sampler.x,site.sampler.z):0,time);
        }
        if(inView(site.ranger,3,170)){
          var ranger={...site.ranger,name:"罗岑"};
          Actors.drawPerson(b,RANGER,ranger,PEOPLE[0],phase==="warning"?"talk":"wait",time,0,near,0);
          visible++;
        }
        for(var [index,visitor] of visitors.entries()){
          var {rail,shelter}=visitor.spec,step=visitor.step;
          var dx=shelter.x-rail.x,dz=shelter.z-rail.z;
          var pose={x:rail.x+dx*step,y:rail.y+(shelter.y-rail.y)*step,z:rail.z+dz*step,
            yaw:visitor.moving?Math.atan2(dx,dz)+(visitor.inward?0:Math.PI):step>.5?shelter.yaw:Math.atan2(vent.x-rail.x,vent.z-rail.z)};
          if(!inView(pose,3,170))continue;
          var mode=visitor.moving?(phase==="ashfall"?"run":"walk"):step<.1&&index===0?"photo":"wait";
          Actors.drawPerson(b,"volcano-visitor-"+index,pose,PEOPLE[index+1],mode,time,
            visitor.moving?(phase==="ashfall"?2.9:1.34):0,near,visitor.travel);
          visible++;
        }
      }
      return {audio:audio,visiblePeople:visible,people:visitors.length+1};
    }
    return Object.freeze({arm:arm,update:update,rescue:rescuePoint,targets:targets,notice:notice,weatherAt:weatherAt,draw:draw});
  }
  return Object.freeze({MISSION:MISSION,create:create});
});
