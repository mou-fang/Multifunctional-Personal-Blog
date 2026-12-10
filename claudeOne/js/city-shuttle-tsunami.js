/* The cape warning, inundation and monitor views share the city simulation. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-tsunami-sites"):root.CityShuttleTsunamiSites,
    node?require("./city-shuttle-tsunami-wave"):root.CityShuttleTsunamiWave,
    node?require("./city-shuttle-tsunami-residents"):root.CityShuttleTsunamiResidents);
  if(node)module.exports=api;
  if(root)root.CityShuttleTsunami=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Wave,Residents){
  "use strict";
  var DURATION={warning:33,drawdown:8,impact:13,recede:17,clear:9};
  var NEXT={warning:"drawdown",drawdown:"impact",impact:"recede",recede:"clear",clear:"idle"};
  var LABEL={warning:"望潮岬 · 海啸预警",drawdown:"潮水正在迅速退去",impact:"海啸涌浪正在推进",
    recede:"涌浪回流 · 继续留在避难点",clear:"海啸警报解除"};
  var CONSOLE="tsunami-cctv";
  var MISSION={targets:[{id:CONSOLE,kind:"object",speaker:"望潮岬海岸监控",label:"查看实时海岸监控",
    entry:"tsunami-monitor",reach:2.18,requiresSight:true,locate:function(context){return context.tsunamiConsole;}}],nodes:{
    "tsunami-monitor":{text:"这里能切换海堤、防护室外和高处平台的实时画面。监控开启后，城市时钟仍会继续走。",
      choices:[{id:"tsunami-feed",label:"打开监控",next:"tsunami-monitor-open"},{id:"close",label:"离开控制台"}]},
    "tsunami-monitor-open":{text:"监控已接通。",choices:[{id:"close",label:"离开控制台"}]}
  }};

  function clamp(x){return Math.max(0,Math.min(1,x));}
  function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function create(){
    var site=Sites.SITE,people=Residents.create(site),phase="idle",age=0,cycle=0,now=0;
    var armedAt=Infinity,cooldown=0,nearTime=0,safe=null,arrived=null,wetFor=0,camera=-1;
    var evacuation=null;
    function arm(spawn){
      if(phase==="idle"&&Sites.SPAWNS.some(function(start){return start.id===spawn.id;}))armedAt=now+5;
    }
    function state(){
      var remaining=phase==="warning"?DURATION.warning-age+DURATION.drawdown:phase==="drawdown"?DURATION.drawdown-age:0;
      return {phase:phase,age:age,cycle:cycle,progress:clamp(age/(DURATION[phase]||1)),remaining:remaining};
    }
    function enter(next){
      phase=next;age=0;
      if(next==="warning"){arrived=null;wetFor=0;evacuation=null;cycle++;armedAt=Infinity;nearTime=0;}
      if(next==="idle"){cooldown=now+185;evacuation=null;arrived=null;}
    }
    function update(dt,time,player,observer,ground){
      now=time;age+=dt;safe=Sites.safeZone(player);
      if(phase==="idle"&&dt>0){
        var shore=player&&player.y<17&&distance(player,site)<130&&now>cooldown;
        nearTime=shore?nearTime+dt:0;
        if(now>=armedAt||nearTime>24)enter("warning");
      }else if(age>=DURATION[phase])enter(NEXT[phase]);
      if(safe&&phase!=="idle"&&phase!=="clear")arrived=safe.id;
      if(!safe&&camera>=0)camera=-1;
      var view=state();
      if(player&&!safe&&!evacuation&&(phase==="impact"||phase==="recede")){
        var level=Wave.waterAt(view,player.x,player.z);
        if(Number.isFinite(level)&&level>player.y+.99)wetFor+=dt;
        else wetFor=0;
        if(wetFor>.24){evacuation={time:0,moved:false};camera=-1;}
      }
      if(evacuation)evacuation.time+=dt;
      people.update(dt,time,view,ground,observer);
    }
    function consoleTarget(){
      return safe?.id===site.underground.id?{...site.console,y:site.console.y+1.34}:null;
    }
    function openCamera(){
      if(!consoleTarget())return false;
      camera=0;return true;
    }
    function selectCamera(step){
      if(camera<0||!consoleTarget())return false;
      camera=(camera+step+Sites.CAMERAS.length)%Sites.CAMERAS.length;return true;
    }
    function closeCamera(){camera=-1;}
    function feed(){
      var cam=Sites.CAMERAS[camera];
      if(!cam)return null;
      return {index:camera,total:Sites.CAMERAS.length,name:cam.name,
        state:[cam.x,cam.y,cam.z,cam.yaw,cam.pitch,0,0,0]};
    }
    function rescue(){
      if(!evacuation||evacuation.moved||evacuation.time<.42)return null;
      evacuation.moved=true;
      return Sites.SPAWNS.find(function(point){return point.id==="tsunami-high-refuge";})||null;
    }
    function notice(player){
      if(phase==="idle"||!player||distance(player,site)>610)return null;
      var progress=state(),opacity=evacuation?Math.max(0,Math.min(1,evacuation.time/.28,(1.62-evacuation.time)/.42)):0;
      var [stairX,stairY,stairZ]=site.residents.high[2];
      var [doorX,doorY,doorZ]=site.residents.shelter[1];
      var stairs={x:stairX,y:stairY,z:stairZ},door={x:doorX,y:doorY,z:doorZ};
      var routes=[{id:site.underground.id,name:site.underground.name,target:{...door,name:site.underground.name}},
        {id:site.high.id,name:site.high.name,target:{...stairs,name:site.high.name}}];
      return {...progress,label:LABEL[phase],safe:safe?.id||null,safeName:safe?.name||null,arrived:arrived,
        opacity:opacity,recovered:Boolean(evacuation?.moved),routes:routes};
    }
    function draw(b,eye,inView,time){
      var progress=state(),wave=Wave.draw(b,progress,eye,time),residents=people.draw(b,progress,eye,inView,time);
      var local=distance({x:eye[0],z:eye[2]},site)<620;
      var sources=wave.audio.concat(residents.audio);
      if(local&&(phase==="warning"||phase==="drawdown")&&age%4.2<2.4)
        sources.push({id:"tide-cape-warning",kind:"siren",x:site.fork.x,y:site.fork.y+4,z:site.fork.z,
          gain:safe?.id===site.underground.id?.13:.49,pitch:.67,radius:710});
      return {audio:sources,visiblePeople:residents.visiblePeople,people:residents.people,events:residents.events};
    }
    return Object.freeze({arm:arm,update:update,consoleTarget:consoleTarget,openCamera:openCamera,selectCamera:selectCamera,
      closeCamera:closeCamera,feed:feed,rescue:rescue,notice:notice,draw:draw});
  }
  return Object.freeze({CONSOLE:CONSOLE,MISSION:MISSION,create:create});
});
