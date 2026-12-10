/* A rolling wind corridor with shared world poses for whatever it catches. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-tornado-sites"):root.CityShuttleTornadoSites,
    node?require("./city-shuttle-tornado-cloud"):root.CityShuttleTornadoCloud,
    node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleTornado=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Cloud,Actors){
  "use strict";
  var TASK="tornado-delivery",WATCHER="tornado-watcher",LOST="tornado-return-prop";
  var SECONDS={warning:23,touchdown:9,crossing:42,lifting:9,clear:10};
  var NEXT={warning:"touchdown",touchdown:"crossing",crossing:"lifting",lifting:"clear",clear:"idle"};
  var LABEL={warning:"东港 · 龙卷风预警",touchdown:"东港 · 涡旋接地",crossing:"龙卷风沿修造街移动",
    lifting:"漏斗正在离地",clear:"东港 · 风警解除"};
  var CLOSE={id:"close",label:"离开"};
  var MISSION={targets:[
    {id:WATCHER,actorId:WATCHER,kind:"person",speaker:"值守员林值",label:"和值守员林值交谈",reach:2.18,requiresSight:true,
      taskId:TASK,locate:function(c){return c.tornado?.watcher;},
      entry:{accept:"tornado-opening",look:"tornado-reminder",report:"tornado-report",done:"tornado-closed"}},
    {id:LOST,kind:"object",speaker:"风中失物",label:"核对风中失物的编号",reach:2.05,requiresSight:true,
      taskId:TASK,locate:function(c){return c.tornado?.recovered;},
      entry:{look:"tornado-read",report:"tornado-read-done",done:"tornado-read-done"}}
  ],tasks:[{id:TASK,title:"顺风件要签收",steps:[
    {id:"accept",status:"available",targetId:WATCHER,instruction:"到东港听风值守室找林值。"},
    {id:"look",status:"active",targetId:LOST,instruction:"等风警解除，去核对街边失物的编号。"},
    {id:"report",status:"active",targetId:WATCHER,instruction:"将失物编号报给值守员。"},
    {id:"done",status:"complete",instruction:"风把件送错了，林值也给它开了一张签收单。"}
  ]}],nodes:{
    "tornado-opening":{text:"路口的样品今天又没系好。等警报解除了，去看它落在哪。风要是负责派件，也得有人签收。",
      choices:[{id:"tornado-start",label:"好，我帮你找回签收号",advance:"accept",next:"tornado-reminder"},CLOSE]},
    "tornado-reminder":{text:"先在值守室等。解除警报后看路边的标签，记编号就行，别跟风抢件。",choices:[CLOSE]},
    "tornado-read":{text:"标签上写着‘东港修造街 04，向上配送’。边上还有一行手写的‘原地也能签收’。",
      choices:[{id:"tornado-note",label:"抄下 04 号标签",advance:"look",next:"tornado-read-done"},CLOSE]},
    "tornado-read-done":{text:"已抄下 04 号标签。可以回值守室交单。",choices:[CLOSE]},
    "tornado-report":{text:"04 号，收货就在隔壁，派送却走了三百米。行，我给风填一句‘绕路但准时’。",
      choices:[{id:"tornado-file",label:"交回签收单",advance:"report",next:"tornado-closed"},CLOSE]},
    "tornado-closed":{text:"归档了。明天先换绳，再联系它来取件。",choices:[CLOSE]}
  }};
  var WATCH_PROFILE={...Actors.PROFILES[21],top:[.63,.48,.31],bottom:[.22,.26,.29],cloth:[2,2]};
  var RIDER_PROFILE={...Actors.PROFILES[17],top:[.611,.364,.232],bottom:[.26,.24,.28],cloth:[1,2]};
  function clamp(x){return Math.max(0,Math.min(1,x));}
  function smooth(x){var t=clamp(x);return t*t*(3-2*t);}
  function range(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function eyePoint(p){return {x:p[0],y:p[1],z:p[2]};}
  function angle(a,b){return Math.atan2(a.x-b.x,a.z-b.z);}
  function makeTrack(points){
    var distance=0,parts=[];
    for(var i=1;i<points.length;i++){
      var a=points[i-1],b=points[i],length=range(a,b);
      if(length===0)continue;
      parts.push({a:a,b:b,start:distance,end:distance+length,yaw:angle(b,a)});
      distance+=length;
    }
    return {length:distance,parts:parts};
  }
  function sample(track,progress){
    var at=clamp(progress)*track.length;
    var part=track.parts.find(function(s){return at<=s.end;})||track.parts.at(-1);
    var t=(at-part.start)/(part.end-part.start),a=part.a,b=part.b;
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,trackYaw:part.yaw};
  }
  function shelter(p){
    if(!p)return false;
    return Sites.insideShelter?Sites.insideShelter(p):range(p,Sites.SITE.shelter)<4&&Math.abs(p.y-Sites.SITE.shelter.y)<2.6;
  }
  function shelteredEye(p){return shelter({...p,y:p.y-1.56});}
  function drawPerson(b,id,pose,profile,time,distance){
    if(pose.flying)pose={...pose,handTargets:[[-.44,1.57,.20],[.43,1.68,.21]]};
    Actors.drawPerson(b,id,pose,profile,pose.flying?"wait":"talk",time,0,distance,0);
  }
  function create(random=Math.random){
    var site=Sites.SITE,track=makeTrack(site.path),caught=new Map();
    var phase="idle",age=0,phaseAge=0,time=0,cycle=0,armedAt=Infinity,next=475+random()*370,quiet=false;
    var impactCount={cars:0,people:0,props:0},rescue=null,pressure=0,passed=false,clearClang=null;
    var peakRadius=0,view=null,playerSafe=false;
    var findProp=site.props.find(function(p){return p.recover;})||site.props.find(function(p){return p.kind!=="person";});
    function arm(spawn){
      if(phase==="idle"&&Sites.SPAWNS.some(function(start){return start.id===spawn.id;}))armedAt=time+4;
    }
    function enter(nextPhase){
      phase=nextPhase;phaseAge=0;clearClang=null;
      if(phase==="warning"){
        age=0;armedAt=Infinity;cycle++;pressure=0;passed=false;rescue=null;peakRadius=17+random()*8;
        caught.clear();impactCount={cars:0,people:0,props:0};
      }else if(phase==="clear"){
        passed=true;clearClang={...site.observation||site.shelter,age:age};
      }else if(phase==="idle"){
        caught.clear();next=time+530+random()*380;
      }
    }
    function buildState(){
      if(phase==="idle")return null;
      var f=clamp(phaseAge/SECONDS[phase]);
      var waypoint=phase==="warning"?0:phase==="touchdown"?.042*smooth(f):phase==="crossing"?.042+.911*f:phase==="lifting"?.953+.047*smooth(f):1;
      var center=sample(track,waypoint);
      var strength=phase==="warning"?.24+.27*f:phase==="touchdown"?.51+.47*smooth(f):phase==="crossing"?.93+.07*Math.sin(f*11)**2:
        phase==="lifting"?.94*(1-smooth(f)):.13*(1-f);
      var radius=peakRadius*(phase==="lifting"?1-.62*smooth(f):phase==="touchdown"?.53+.44*smooth(f):1);
      return {...center,phase:phase,phaseProgress:f,age:age,phaseAge:phaseAge,rotation:age*2.1,
        intensity:strength,radius:radius,height:175+peakRadius*1.85,reducedMotion:quiet,
        wind:{x:Math.sin(center.trackYaw)*.64,z:Math.cos(center.trackYaw)*.64}};
    }
    function canLift(){
      return Boolean(view&&(phase==="crossing"||phase==="touchdown"&&view.phaseProgress>.57));
    }
    function affects(p,radius){
      return p&&!shelter(p)&&Math.abs(p.y-view.y)<5.8&&range(p,view)<radius;
    }
    function add(id,kind,pose){
      var theta=angle(pose,view),seed=Array.from(id).reduce(function(sum,s){return (sum*31+s.charCodeAt(0))>>>0;},0)%47/47;
      var cars=kind==="car",people=kind==="person";
      var length=1.8+seed*.42;
      caught.set(id,{kind:kind,origin:{...pose},start:age,source:{x:view.x,y:view.y,z:view.z},
        theta:theta,seed:seed,flight:length+(cars?3.1:2.5),settle:1.9+(quiet?.4:0),height:cars?24+8*seed:people?10+5*seed:32+seed*17});
      impactCount[cars?"cars":people?"people":"props"]++;
    }
    function attempt(id,kind,pose){
      if(caught.has(id)||!canLift()||!affects(pose,view.radius*(kind==="car"?1.05:1.22)))return false;
      if(kind==="car"&&impactCount.cars>=7||kind==="person"&&impactCount.people>=6)return false;
      add(id,kind,pose);
      return true;
    }
    function motion(id){
      var record=caught.get(id);
      if(!record)return null;
      var now=age-record.start;
      if(now>=record.flight+record.settle)return null;
      var source=record.origin,up=smooth(now/1.05),f=clamp(now/record.flight);
      var down=smooth((now-record.flight)/(record.settle||1)),spin=record.theta+(quiet?.66:1.7)*now;
      var reach=(9+record.seed*10)*up*(1-down),follow=up*(1-down)*(.24+.10*record.seed);
      var x=source.x+(view.x-record.source.x)*follow+Math.sin(spin)*reach;
      var z=source.z+(view.z-record.source.z)*follow+Math.cos(spin)*reach;
      var ascent=up*(.6+.4*f)*(1-down);
      var y=source.y+record.height*ascent;
      return {x:x,y:y,z:z,flying:true,
        yaw:(source.yaw||0)+now*(quiet?.82:1.65)*(1-down),
        pitch:(quiet?.19:.52)*Math.sin(spin*1.7)*ascent,
        roll:(quiet?.32:.86)*Math.sin(spin*1.29)*ascent};
    }
    function update(dt,now,player,reducedMotion){
      time=now;quiet=reducedMotion===true;playerSafe=shelter(player);
      if(dt<=0)return;
      if(phase==="idle"){
        if(time>=armedAt||time>=next&&player&&range(player,site.shelter)<1900)enter("warning");
        else return;
      }else{
        age+=dt;phaseAge+=dt;
        if(phaseAge>=SECONDS[phase])enter(NEXT[phase]);
      }
      view=buildState();
      if(!view)return;
      if(canLift()){
        for(var prop of site.props)attempt(prop.id,prop.kind==="person"?"person":"prop",prop);
        var vulnerable=affects(player,view.radius*.89);
        pressure=vulnerable?pressure+dt:Math.max(0,pressure-dt*2.5);
        if(pressure>.60&&!rescue)rescue={age:age,moved:false};
      }
    }
    function rescuePlayer(){
      if(!rescue||rescue.moved||age-rescue.age<.42)return null;
      rescue.moved=true;
      return Sites.SPAWNS.find(function(p){return shelter(p);})||null;
    }
    function notice(player){
      if(!view||!player||range(player,site.shelter)>1700)return null;
      var opacity=rescue?clamp(Math.min((age-rescue.age)/.28,(1.59-age+rescue.age)/.43)):0;
      var text=playerSafe?"已进入听风值守室":phase==="warning"?"离开主路，可进入听风值守室":
        phase==="clear"?"可以返回街边核对失物":phase==="lifting"?"街尘尚未散去":"主路有强风和飞散物，请避开涡旋";
      return {phase:phase,label:LABEL[phase],remaining:phase==="warning"?Math.max(0,SECONDS.warning-phaseAge):0,
        note:opacity>.01?"正在转移到值守室":text,safe:playerSafe,opacity:opacity,
        target:{...(site.entrance||site.shelter),id:"tornado-guide",name:"东港听风值守室入口"},
        center:{x:view.x,y:view.y,z:view.z},counts:{...impactCount}};
    }
    function weatherAt(eye){
      if(!view)return null;
      var location=eyePoint(eye),d=range(location,view);
      var cloud=view.intensity*(1-smooth((d-450)/1620));
      var dust=phase==="warning"?0:cloud*(1-smooth((d-22)/450))*(shelteredEye(location)?.51:1);
      return {cloud:cloud,dust:dust,direction:view.wind};
    }
    function roadHazard(){
      return canLift()?{x:view.x,y:view.y,z:view.z,radius:view.radius*2.2}:null;
    }
    function poseAt(prop){
      var flown=motion(prop.id);
      if(flown)return {...prop,...flown};
      return passed&&prop.recover&&prop.recovery?{...prop,...prop.recovery}:prop;
    }
    function targets(){
      var person=site.watcher,found=passed&&findProp?poseAt(findProp):null;
      return {watcher:{...person,y:person.y+1.36},
        recovered:found?{...found,y:found.y+1.29,z:found.z+(findProp.interactionOffset??.53)}:null};
    }
    function draw(b,eye,inView){
      var camera=eyePoint(eye),audio=[],visible=0;
      if(view){
        Cloud.draw(b,view,eye);
        var d=range(camera,view),muffled=shelteredEye(camera);
        if(d<2200&&view.intensity>.10)audio.push({id:"city-tornado-wind",kind:"tornado-wind",x:view.x,y:view.y+8,z:view.z,
          gain:view.intensity*(muffled?.48:.90),muffle:muffled?.72:0,pitch:.81+.19*view.intensity,radius:2200});
        if(phase==="warning"&&range(camera,site.shelter)<530&&phaseAge%6.7<2.7)
          audio.push({id:"city-tornado-alarm",kind:"siren",x:site.shelter.x,y:site.shelter.y+3,z:site.shelter.z,
            gain:muffled?.23:.55,radius:560,pitch:.64});
        if(clearClang&&age-clearClang.age<.25)audio.push({id:"tornado-clearing-metal",kind:"tornado-metal",
          x:clearClang.x,y:clearClang.y+1,z:clearClang.z,radius:210,gain:.44,pitch:.87,event:cycle,oneShot:true});
      }
      var watcher=site.watcher;
      if(inView(watcher,3,165)){
        drawPerson(b,WATCHER,watcher,WATCH_PROFILE,time,range(camera,watcher));visible++;
      }
      for(var prop of site.props){
        var pose=poseAt(prop),dist=range(camera,pose);
        if(!inView(pose,7,560))continue;
        if(prop.kind==="person"){
          drawPerson(b,prop.id,pose,RIDER_PROFILE,time,dist);visible++;
        }else Sites.drawProp(b,prop,pose,time,dist);
      }
      return {audio:audio,visiblePeople:visible,people:1+site.props.filter(function(p){return p.kind==="person";}).length};
    }
    function sway(state){
      if(quiet||!view||playerSafe||!["touchdown","crossing","lifting"].includes(phase))return;
      var force=view.intensity*(1-smooth((range(eyePoint(state),view)-16)/118));
      state[5]=(state[5]||0)+Math.sin(age*9.2)*force*.014;
      state[4]+=Math.sin(age*5.3)*force*.005;
    }
    return Object.freeze({arm:arm,update:update,notice:notice,motion:motion,attempt:attempt,draw:draw,targets:targets,
      weatherAt:weatherAt,roadHazard:roadHazard,sway:sway,rescue:rescuePlayer,deliver:function(){passed=false;}});
  }
  return Object.freeze({create:create,MISSION:MISSION});
});
