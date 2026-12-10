/* A moving electrical storm, with one repairable street circuit and spatial thunder. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-lightning-sites"):root.CityShuttleLightningSites,
    node?require("./city-shuttle-lightning-bolts"):root.CityShuttleLightningBolts,
    node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleLightning=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Bolts,Actors){
  "use strict";
  var ID="lightning-station-log",CREW="lightning-station-crew",PANEL="lightning-station-panel";
  var LABEL={warning:"骑楼北街 · 连雷暴预警",live:"骑楼北街 · 连续落雷",
    outage:"骑楼北街 · 灯线跳闸",repair:"抢修班正在试送电",clear:"骑楼北街 · 灯线已恢复"};
  var CLOSE={id:"close",label:"离开"};
  var MISSION={targets:[
    {id:CREW,actorId:Sites.SITE.technician.id,kind:"person",speaker:"抢修员刘回路",label:"和刘回路交谈",reach:2.16,requiresSight:true,
      locate:function(c){return c.lightning?.technician;},taskId:ID,
      entry:{accept:"lightning-request",log:"lightning-directions",report:"lightning-report",done:"lightning-done"}},
    {id:PANEL,kind:"object",speaker:"灯站记录盘",label:"查看灯站记录盘",reach:2.13,requiresSight:true,
      locate:function(c){return c.lightning?.terminal;},taskId:ID,
      entry:{log:"lightning-read",report:"lightning-backed-up",done:"lightning-backed-up"}}
  ],tasks:[{id:ID,title:"谁把雷声接进了喇叭",steps:[
    {id:"accept",status:"available",targetId:CREW,instruction:"到骑楼北街的雷雨灯站找刘回路。"},
    {id:"log",status:"active",targetId:PANEL,instruction:"等路灯跳闸后，在灯站记录盘调出停电记录。"},
    {id:"report",status:"active",targetId:CREW,instruction:"等路灯恢复，再向刘回路报出故障编号。"},
    {id:"done",status:"complete",instruction:"07 路已归档。路灯恢复，广播屏还在提示鸭子过街。"}
  ]}],nodes:{
    "lightning-request":{text:"打雷前这喇叭还在报路况。上回跳闸，它复电第一件事就是通知鸭子过街。能帮我看一下记录盘吗？",
      choices:[{id:"lightning-take",label:"我去看记录盘",advance:"accept",next:"lightning-directions"},CLOSE]},
    "lightning-directions":{text:"记录盘在站里，灯跳了才有记录。外面有人巡线。你先在棚下等，那群鸭子不用你指挥。",
      choices:[CLOSE]},
    "lightning-read":{text:"最近一条写着‘北街 07 路 · 灯线断开’。记录盘旁边有个室内试播键。",
      choices:[{id:"lightning-backup",label:"抄下 07，启用室内备用播报",advance:"log",next:"lightning-backed-up",
        allowed:function(c){return c.lightning?.faultLogged;},unavailable:"记录盘里还没有本场停电记录。"},CLOSE]},
    "lightning-backed-up":{text:"备用灯亮了，报读器已经记下 07。现在可以等外面逐盏试灯。",choices:[CLOSE]},
    "lightning-report":{text:"灯亮回来就能查清它把预警串到哪了。你记的是哪一路？",
      choices:[{id:"lightning-file",label:"报告 07 路的停电记录",advance:"report",next:"lightning-done",
        allowed:function(c){return c.lightning?.powerBack;},unavailable:"抢修班还在试灯。"},CLOSE]},
    "lightning-done":{text:"07 路收到。灯是真的修好了。鸭子那条我先留着，万一它们也看得懂屏呢？",choices:[CLOSE]}
  }};

  function clamp(v){return Math.max(0,Math.min(1,v));}
  function smooth(v){var t=clamp(v);return t*t*(3-2*t);}
  function span(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function eyePoint(eye){return {x:eye[0],y:eye[1],z:eye[2]};}
  function withinCabin(p){
    return Boolean(p&&(Sites.insideCabin?.(p)??(span(p,Sites.SITE.cabin)<4.7&&Math.abs(p.y-Sites.SITE.cabin.y)<1.8)));
  }
  function create(random=Math.random){
    var site=Sites.SITE,phase="idle",age=0,time=0,phaseAge=0,cycle=0,sequence=0;
    var quiet=false,armedAt=Infinity,cooldown=0,nextStrike=Infinity,runStrike=0;
    var outdoor=new Map(),bolts=[],soundQueue=[],played=[],strikeCount=0,shockCount=0;
    var fault=null,faultLogged=false,backup=false,backupAt=-Infinity,powerBack=true,screening=false;
    var circuit=site.strikes.find(function(p){return p.kind==="circuit";});
    var points=site.strikes.filter(function(p){return p!==circuit;});
    var bystander=site.bystander?{id:site.bystander.id,pose:site.bystander,path:true,mode:"wait"}:null;
    function arm(spawn){
      if(phase==="idle"&&Sites.SPAWNS.some(function(p){return p.id===spawn.id;}))armedAt=time+4;
    }
    function enter(stage){
      phase=stage;phaseAge=0;
      if(stage==="warning"){
        cycle++;age=0;armedAt=Infinity;runStrike=0;strikeCount=shockCount=0;
        fault=null;faultLogged=backup=false;backupAt=-Infinity;powerBack=true;nextStrike=time+8.6;
      }else if(stage==="idle"){
        cooldown=time+115;screening=false;
      }
    }
    function addBolt(target,kind,power){
      var id=++sequence,turn=random()*Math.PI*2;
      var drift=11+random()*37,height=kind==="cloud"?123+random()*83:142+random()*104;
      var event={...target,id:id,at:time,power:power,kind:kind,seed:id+cycle*117,
        cloudX:target.x+Math.sin(turn)*drift,cloudY:target.y+height,cloudZ:target.z+Math.cos(turn)*drift};
      bolts.push(event);strikeCount++;
      soundQueue.push({event:event,kind:"thunder-roll",at:time,maxDelay:14});
      if(kind==="circuit"){
        fault=event;faultLogged=true;powerBack=false;
        soundQueue.push({event:event,kind:"lightning-breaker",at:time+.045,maxDelay:.8});
        enter("outage");
      }
      return event;
    }
    function mark(p,kind,at,duration){
      if(!p)return;
      var previous=outdoor.get(p.id);
      if(previous?.kind==="shock"&&previous.until>time)return;
      outdoor.set(p.id,{kind:kind,at:at,until:at+duration});
    }
    function candidates(actors,roof,at,range){
      return actors.filter(function(p){
        return p.path&&!p.hidden&&!p.eventOwned&&!p.shelter&&p.mode!=="cycle"&&p.pose.y<8&&span(p.pose,at)<range&&
          !roof(p.pose.x,p.pose.y+1.52,p.pose.z);
      });
    }
    function schedule(actors,roof){
      var index=runStrike++;
      if(index===3&&circuit){
        addBolt(circuit,"circuit",.93);
      }else{
        var point=index===0?points[0]:points[(index+cycle)%points.length];
        var cast=point,kind=point.kind||"road",local=bystander?actors.concat(bystander):actors;
        var people=candidates(local,roof,point,index===2?59:25);
        if(index===2&&people.length){
          var resident=people[Math.floor(random()*people.length)];
          var {x,y,z}=resident.pose;
          cast={x:x,y:y+.97,z:z};kind="person";
          mark(resident,"shock",time,2.7);shockCount++;
        }
        var event=addBolt(cast,kind,.65+random()*.33);
        for(var actor of candidates(local,roof,event,kind==="person"?14:18))mark(actor,"startle",time,1.1+random()*.76);
      }
      nextStrike=time+3.8+random()*2.25+(index>=4?2.6:0);
    }
    function update(dt,now,player,weather,actors,roof,reduced){
      time=now;quiet=reduced===true;screening=withinCabin(player);
      if(dt<=0)return;
      for(var [id,r] of outdoor)if(r.until<=time)outdoor.delete(id);
      bolts=bolts.filter(function(event){return time-event.at<4;});
      soundQueue=soundQueue.filter(function(sound){return time-sound.at<sound.maxDelay;});
      played=played.filter(function(sound){return time-sound.heardAt<.25;});
      if(phase==="idle"){
        if(time>=armedAt||time>=cooldown&&(weather?.thunder||0)>.43&&player&&span(player,site)<1280)enter("warning");
        return;
      }
      age+=dt;phaseAge+=dt;
      if(phase==="warning"&&phaseAge>=8)enter("live");
      if((phase==="live"||phase==="outage"||phase==="repair")&&time>=nextStrike&&runStrike<(phase==="repair"?6:7))
        schedule(actors,roof);
      if(phase==="outage"&&phaseAge>11.7)enter("repair");
      if(phase==="repair"&&phaseAge>(backup?9.5:14)){
        powerBack=true;enter("clear");
      }
      if(phase==="clear"&&phaseAge>8.5)enter("idle");
    }
    function switchBackup(){
      if(!faultLogged||backup)return false;
      backup=true;backupAt=time;return true;
    }
    function exposure(eye){
      var at=eyePoint(eye);
      var near=1-smooth((span(at,site)-300)/1400);
      var cloud=phase==="idle"?0:(phase==="warning"?.65*smooth(phaseAge/8):phase==="clear"?.85*(1-smooth(phaseAge/8.5)):.91)*near;
      var latest=bolts.at(-1);
      var lag=latest?time-latest.at:Infinity;
      var weight=latest?(1-smooth((span(at,latest)-60)/1400)):0;
      var fade=lag>=0?(quiet?smooth(lag/.36)*(1-smooth((lag-.36)/.85)):1-smooth(lag/.32)):0;
      var flash=fade*weight*(latest?.power||0)*(quiet?.12:.84);
      return {cloud:cloud,flash:flash,point:latest?[latest.x,latest.y+23,latest.z]:[0,0,0],
        rain:cloud*.49,wet:cloud*.67};
    }
    function reaction(p){
      var r=outdoor.get(p.id);
      if(!r)return null;
      var progress=clamp((time-r.at)/(r.until-r.at));
      return {progress:progress,kind:r.kind,holding:progress<.74,quiet:quiet};
    }
    function targets(){
      return {technician:{...site.technician,y:site.technician.y+1.38},terminal:site.terminal,
        faultLogged:faultLogged,powerBack:powerBack};
    }
    function notice(player){
      if(phase==="idle"||!player||span(player,site)>780)return null;
      var notes={warning:"雷雨将到，可进灯站避雨",live:"避开露天地面，附近可进入灯站",
        outage:"灯站已记下断电，可在室内调出记录",repair:backup?"备用播报已开启 · 正在试灯":"抢修员正在试灯",
        clear:"街灯恢复 · 可回灯站交接"};
      return {phase:phase,label:LABEL[phase],note:notes[phase],remaining:phase==="warning"?Math.max(0,8-phaseAge):0,
        inside:screening,fault:faultLogged,power:powerBack,total:strikeCount,shocks:shockCount,
        target:{...(site.entrance||site.cabin),name:"骑楼北街雷雨灯站",id:"lightning-guide"}};
    }
    function listen(eye){
      var world=eyePoint(eye),inside=withinCabin({...world,y:world.y-1.55});
      var due=[];
      soundQueue=soundQueue.filter(function(sound){
        var p=sound.event;
        var distance=Math.hypot(p.x-world.x,p.y-world.y,p.z-world.z);
        var heard=time>=sound.at+distance/343;
        if(!heard)return true;
        var thunder=sound.kind==="thunder-roll",radius=thunder?5800:180;
        if(distance>=radius)return false;
        due.push({id:sound.kind+"-"+p.id%6,kind:sound.kind,x:p.x,y:p.y+(thunder?9:.31),z:p.z,
          gain:thunder?.76+.24*p.power:.64,pitch:.89+(p.seed%7)*.034,radius:radius,
          muffle:inside?.61:0,event:p.id,oneShot:true,heardAt:time});
        return false;
      });
      if(due.length)played.push(...due);
      return played;
    }
    function draw(b,eye,inView){
      var ext=exposure(eye);
      var art=Bolts.draw(b,bolts,eye,time,quiet);
      var work=Sites.draw(b,{phase:phase,faultAge:fault?time-fault.at:0,repairProgress:phase==="repair"?
        clamp(phaseAge/(backup?9.5:14)):powerBack?1:0,flash:ext.flash,backup:backup,reducedMotion:quiet},eye,time,inView);
      var visible=0;
      if(bystander&&inView(bystander.pose,2,110)){
        var pose={...bystander.pose},r=reaction(bystander);
        pose.crouch=r?.holding ? .30*(1-r.progress):0;
        if(r?.kind==="shock"&&r.holding)pose.handTargets=[[-.35,1.52,.18],[.37,1.57,.25]];
        Actors.drawPerson(b,bystander.id,pose,Actors.PROFILES[pose.profile??17],
          r?.holding?"wait":"phone",time,0,span(eyePoint(eye),pose),0);
        visible=1;
      }
      var audio=[...listen(eye),...(work?.audio||[])];
      if(time-backupAt<.24)audio.push({id:"lightning-stand-backup",kind:"browse-bell",x:site.terminal.x,
        y:site.terminal.y,z:site.terminal.z,radius:22,gain:.30,pitch:.82,event:cycle,oneShot:true});
      return {audio:audio,people:(work?.people||0)+(bystander?1:0),
        visiblePeople:(work?.visiblePeople||0)+visible,art:art};
    }
    return Object.freeze({arm:arm,update:update,targets:targets,reaction:reaction,notice:notice,
      switchBackup:switchBackup,exposure:exposure,draw:draw});
  }
  return Object.freeze({MISSION:MISSION,create:create});
});
