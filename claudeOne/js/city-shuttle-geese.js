/* The flock uses a real curb cut, shares traffic and can be led home on foot. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-goose-sites"):root.CityShuttleGooseSites,
    node?require("./city-shuttle-streets"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-goose-models"):root.CityShuttleGooseModels);
  if(node)module.exports=api;
  if(root)root.CityShuttleGeese=api;
})(typeof window!=="undefined"?window:globalThis,function(S,Streets,Actors,Models){
  "use strict";
  var ID=S.ID,CARRY_ID=ID+"-bucket",C=S.CROSS,HOST=S.HOST,EAST=S.EAST;
  var CLOSE={id:"close",label:"回到街上"};
  var finished=function(context){return context.geese?.phase==="settled";};
  var MISSION={
    tasks:[{id:ID,title:"鹅群接管斑马线",restartAt:"offer",steps:[
      {id:"offer",status:"available",targetId:HOST.id,instruction:"到花城西路的旧院找许婶。"},
      {id:"collect",status:"active",targetId:S.BUCKET.id,instruction:"从旧院木架上提起空饲料桶。"},
      {id:"gather",status:"active",targetId:S.RALLY.id,instruction:"等鹅到东边，沿斑马线过去，在鹅脚印旁摇桶。",
        advanceWhen:function(c){return finished(c)||c.geese?.guide==="keeper";}},
      {id:"escort",status:"active",marker:{x:C.x-21.7,y:.95,z:C.z+2.12},
        instruction:"提桶走在鹅群前面，沿白线回西边旧院。灯闪时等车停稳。",advanceWhen:finished},
      {id:"return",status:"active",targetId:HOST.id,instruction:"去旧院把空桶还给许婶。"},
      {id:"done",status:"complete",instruction:"鹅已回院，花城西路恢复通行。"}
    ]}],
    targets:[
      {id:HOST.id,kind:"person",actorId:HOST.id,speaker:HOST.name,label:"和许婶说话",taskId:ID,reach:1.75,requiresSight:true,
        zone:{x:HOST.x,y:HOST.y+1.37,z:HOST.z},entry:{offer:"geese-offer",return:"geese-return",done:"geese-done"}},
      {id:S.BUCKET.id,kind:"object",objectId:CARRY_ID,speaker:"旧院木架",label:"拿取空饲料桶",taskId:ID,reach:1.66,requiresSight:true,
        zone:{...S.BUCKET,y:1.41},entry:{collect:"geese-collect"}},
      {id:S.RALLY.id,kind:"object",speaker:"东侧等候区",label:"在鹅脚印旁摇桶",taskId:ID,reach:1.72,requiresSight:true,
        zone:S.RALLY,entry:{gather:"geese-gather"}}
    ],
    nodes:{
      "geese-offer":{text:"它们天天去对面喝水，过街走得比我还规矩。架子上有个空饲料桶。摇桶往回走，白脖子那只听见就跟。",choices:[
        {id:ID+"-help",label:"我去把鹅叫回来",advance:"offer",selection:"bring-home"},CLOSE]},
      "geese-collect":{text:"蓝漆已经磨白，提梁一晃就响。先过斑马线，到东边有脚印的砖旁等它们。",choices:[
        {id:ID+"-take",label:"提起空饲料桶",advance:"collect",allowed:function(c){return !c.carry;},unavailable:"先放下手上搬的东西。"},CLOSE]},
      "geese-gather":{text:"五只到齐再摇。白脖子那只抬头了，就走到它前面去，亮灯时先看两边。",choices:[
        {id:ID+"-rattle",label:"摇桶，把鹅叫过来",advance:"gather",allowed:function(c){return c.geese?.phase==="east";},
          unavailable:"等最后一只鹅走进东边的等候区。"},CLOSE]},
      "geese-return":{text:"一、二、三、四、五。今天连尾巴都按编号回来了。空桶给我，它们听到第五下还以为要加饭。",choices:[
        {id:ID+"-put",label:"把空桶还给许婶",advance:"return"},CLOSE]},
      "geese-done":{text:"这条路的早高峰，归五只鹅管。它们歇够了还能再走一趟。",choices:[
        {id:ID+"-repeat",label:"再帮一趟",restart:"offer",next:"geese-offer"},CLOSE]}
    }
  };
  var FLOCK=[
    {name:"白脖子",scale:1.10,tint:[.89,.87,.78],side:.02},
    {name:"灰背",scale:.98,tint:[.54,.509,.423],side:.38},
    {name:"豆芽",scale:.69,tint:[.72,.654,.48],juvenile:true,side:-.30},
    {name:"花卷",scale:.87,tint:[.77,.743,.66],side:.25},
    {name:"鼻音",scale:1.03,tint:[.84,.82,.723],side:-.04}
  ];
  var TRACK={points:S.ROUTE};
  TRACK._path=Streets.segments(TRACK);
  var PATH=TRACK._path,END=PATH.length,GAP=1.03,LENGTH=(FLOCK.length-1)*GAP;
  var WEST=PATH.segments[3].start,EAST_CURB=PATH.segments[6].start;
  var HOST_LOOK={...Actors.PROFILES[21],height:1.68,top:[.225,.344,.295],bottom:[.22,.233,.204],apron:true};
  var EAST_LOOK={...Actors.PROFILES[7],height:1.72,bag:false,top:[.44,.491,.426]};
  var TITLES={home:"许婶的鹅院",yard:"白脖子领队到路边",waiting:"鹅群等车停稳",crossing:"鹅群过街",
    east:"五只鹅在东侧等候",gathering:"鹅群循着空桶往回走",returning:"鹅群回西院",settled:"鹅回了家 · 车流恢复"};

  function carry(step){return ["gather","escort","return"].includes(step);}
  function view(session,time){
    return {step:session.step(ID),run:session.outcome(ID)?.run||0,elapsed:session.seconds(ID,time)};
  }
  function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
  function rattle(age){return .27*Math.max(0,1-age/.72)*Math.sin(age*36);}
  function roadSide(p,r){
    return Math.abs(p.x-C.x)<C.roadWidth*.5+r&&Math.abs(p.z-C.z)<C.span*.5+r;
  }
  function sample(distance,side,ground){
    var p=Streets.sample(TRACK,clamp(distance,0,END-.00001),side);
    var floor=ground?.(p.x,p.z,p.y+.29,.75);
    if(Number.isFinite(floor)&&Math.abs(floor-p.y)<.32)p.y=floor;
    return p;
  }
  function Controller(){
    this.phase="home";this.age=0;this.time=0;this.round=0;this.run=0;this.guide=null;
    this.direction=1;this.lead=LENGTH;this.travel=0;this.speed=0;this.autoArmed=true;
    this.seen=0;this.stalled=0;this.retry=0;
    this.gate=new Streets.YieldCrossing(C);
    this.members=FLOCK.map(function(spec,i){return sample(LENGTH-i*GAP,spec.side);});
    this.calls=[];
  }
  Controller.prototype.setPhase=function(phase){this.phase=phase;this.age=0;this.stalled=0;};
  Controller.prototype.state=function(){return {phase:this.phase,guide:this.guide};};
  Controller.prototype.mark=function(kind,p){
    this.calls.push({id:ID+"-"+kind,kind:kind,x:p.x,y:p.y+.68,z:p.z,gain:kind==="goose-honk"?.7:.54,
      radius:kind==="goose-honk"?42:22,oneShot:true,event:this.round*100+this.calls.length,at:this.time});
  };
  Controller.prototype.start=function(){
    this.round++;this.autoArmed=false;this.direction=1;this.lead=LENGTH;this.guide=null;this.calls=[];
    this.setPhase("yard");this.mark("goose-honk",this.members[0]);
  };
  Controller.prototype.back=function(guide,p){
    this.guide=guide;this.direction=-1;this.lead=END-LENGTH;
    this.setPhase("gathering");this.mark("feed-rattle",p||EAST);
  };
  Controller.prototype.step=function(goal,speed,dt,ground){
    var distance=Math.abs(goal-this.lead),advance=Math.min(distance,dt*speed);
    this.lead+=this.direction*advance;this.speed=advance/dt;this.travel+=advance;
    for(var i=0;i<FLOCK.length;i++){
      var offset=this.direction>0?-i*GAP:(FLOCK.length-1-i)*GAP;
      // Preserve each bird's side of the path as the file turns around.
      var p=sample(this.lead+offset,FLOCK[i].side,ground),old=this.members[i];
      var yaw=p.yaw+(this.direction<0?Math.PI:0);
      p.yaw=old.yaw+Math.atan2(Math.sin(yaw-old.yaw),Math.cos(yaw-old.yaw))*Math.min(1,dt*5.6);
      this.members[i]=p;
    }
    return distance<advance+.006;
  };
  Controller.prototype.follow=function(player,dt){
    if(this.guide!=="player")return 1.48;
    var bird=this.members[this.members.length-1],gap=bird.x-(player?.x??Infinity);
    var near=player?.carry===CARRY_ID&&Math.abs(player.z-bird.z)<5.1&&gap> -3.5&&gap<28;
    if(near&&this.phase==="gathering"&&player.x<C.x+13.3&&Math.abs(player.z-C.z)<2.7){
      this.stalled=0;return 1.15;
    }
    if(near&&bird.x<C.x-11.15&&player.x<C.x-11.15){
      this.stalled=0;return 1.58;
    }
    if(near&&gap>.18){this.stalled=0;return clamp((gap-.16)*1.28,.46,1.72);}
    this.stalled+=dt;
    if(this.stalled<(this.gate.waiting?9:17))return 0;
    this.guide="keeper";this.mark("goose-honk",bird);
    return 1.48;
  };
  Controller.prototype.update=function(dt,time,observer,ground,vehicles,manual,mission){
    this.time=time;
    this.age+=dt;
    var player=mission?.player,dist=observer?Math.hypot(observer[0]-C.x,observer[2]-C.z):Infinity;
    this.pedestrian=player&&Math.abs(player.y-.27)<.65&&roadSide(player,-.10);
    var requested=mission?.run&&mission.run!==this.run;
    if(requested)this.run=mission.run;
    if(this.phase==="home"||this.phase==="settled"){
      if(dist>109){this.autoArmed=true;this.seen=0;}
      if(this.autoArmed&&dist<48&&observer[1]<18)this.seen+=dt;
      if(requested||this.seen>3.8){this.seen=0;this.start();}
      else {if(dist<135)this.step(this.lead,0,dt,ground);return;}
    }
    var phase=this.phase,returning=this.direction<0;
    if(phase==="yard"||phase==="gathering"){
      var speed=returning?this.follow(player,dt):1.34;
      if(this.step(returning?EAST_CURB:WEST,speed,dt,ground)){
        this.setPhase("waiting");this.retry=0;
      }
      return;
    }
    if(phase==="waiting"){
      var blocked=manual.some(function(v){return Math.abs(v.pose.y-.27)<2&&roadSide(v.pose,Math.min(7,v.halfLength+.9));});
      if(this.retry>0){this.retry-=dt;return;}
      if(!this.gate.waiting)this.gate.request(vehicles);
      this.gate.age+=dt;
      if(this.gate.cleared(vehicles)&&!blocked){
        this.setPhase(returning?"returning":"crossing");
        this.mark("goose-honk",this.members[returning?FLOCK.length-1:0]);
      }else if(this.gate.age>18){
        this.gate.release();this.retry=2.5;
      }
      return;
    }
    if(phase==="crossing"||phase==="returning"){
      var speed=returning?this.follow(player,dt):1.76;
      var arrived=this.step(returning?0:END,speed,dt,ground);
      if(this.gate.waiting){
        this.gate.age+=dt;
        this.gate.cleared(vehicles);
        var clear=this.members.every(function(p){return returning?p.x<C.x-11.0:p.x>C.x+11.0;});
        if(clear)this.gate.release();
      }
      if(arrived){this.gate.release();this.setPhase(returning?"settled":"east");}
      return;
    }
    if(phase==="east"){
      this.speed=0;
      if(mission?.step==="escort")this.back("player",player);
      else if(this.age>(["collect","gather"].includes(mission?.step)?52:17))this.back("keeper");
    }
  };
  Controller.prototype.trafficCap=function(vehicle,target){
    var cap=this.gate.cap(vehicle,target);
    return this.pedestrian&&!this.gate.pass.has(vehicle)?this.gate.pedestrianCap(vehicle,cap):cap;
  };
  Controller.prototype.blocks=function(p,r){
    if(Math.abs(p.x-C.x)>27+r||Math.abs(p.z-C.z)>6+r)return false;
    return this.members.some(function(q){return Math.abs(p.y-q.y)<1.0&&Math.hypot(p.x-q.x,p.z-q.z)<r+.48;});
  };
  Controller.prototype.blocksDrive=function(p,r){
    return this.blocks(p,r)||this.gate.waiting&&["crossing","returning"].includes(this.phase)&&
      Math.abs(p.y-.27)<2&&roadSide(p,r);
  };
  Controller.prototype.photo=function(person){
    if(this.phase!=="crossing"&&this.phase!=="returning")return null;
    if(person.path?.id!==S.WALKS[0].id&&person.path?.id!==S.WALKS[1].id)return null;
    var p=person.pose;
    if(Math.abs(p.z-C.z)>8.2||Math.abs(p.z-C.z)<3||!person.id.endsWith("-2")&&!person.id.endsWith("-4"))return null;
    var bird=this.members[2];
    return {stamp:ID+"-"+this.round+"-"+this.direction,yaw:Math.atan2(bird.x-p.x,bird.z-p.z)};
  };
  Controller.prototype.draw=function(b,camera,inView,player,mission,playerProfile){
    var result={residents:0,animals:0,audio:[],event:null};
    var range=Math.hypot(camera[0]-C.x,camera[2]-C.z);
    if(range>200)return result;
    var phase=this.phase,waiting=phase==="waiting"&&this.gate.waiting;
    var recent=this.calls.filter(function(call){return this.time-call.at<.84;},this);
    for(var call of recent)if(range<call.radius+24)result.audio.push(call);
    var honk=recent.find(function(call){return call.kind==="goose-honk";});
    var voiceAge=honk?this.time-honk.at:1;
    var gape=Math.max(0,1-Math.abs(voiceAge-.115)/.14,.84-Math.abs(voiceAge-.419)/.146);
    for(var i=0;i<FLOCK.length;i++){
      var p=this.members[i],spec=FLOCK[i],detail=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
      if(!inView(p,1.35,180))continue;
      Models.goose(b,ID+"-bird-"+i,p,{...spec,travel:this.travel+i*.37,speed:this.speed,time:this.time,
        honk:i===(this.direction>0?0:FLOCK.length-1)?gape:0,near:detail<31});
      result.animals++;
    }
    if(inView(HOST,1.4,120)){Actors.drawPerson(b,HOST.id,HOST,HOST_LOOK,"vendor",this.time,0,range,0);result.residents++;}
    if(inView(EAST,1.4,120)){
      var assisting=this.guide==="keeper"&&["gathering","waiting","returning"].includes(phase);
      var keeper={...EAST,showBody:true,bodyYaw:Math.PI-EAST.yaw};
      if(assisting)keeper.handTargets=Models.carryHands(keeper);
      Actors.drawPerson(b,EAST.id,keeper,EAST_LOOK,"wait",this.time,0,range,0);
      var pail=assisting?Models.carried(keeper):{x:C.x+20.8,y:.946,z:C.z-3.54};
      Models.bucket(b,{...pail,id:ID+"-assistant-pail"},assisting&&phase==="gathering"?rattle(this.age):0);
      result.residents++;
    }
    var carrying=player?.carry===CARRY_ID,shake=mission?.step==="escort"?rattle(mission.elapsed):0;
    if(carrying){
      Models.bucket(b,Models.carried(player),shake);
      if(!player.showBody)Models.sleeves(b,player,playerProfile);
    }
    else if(!carry(mission?.step)&&range<105)Models.bucket(b,S.BUCKET,0);
    if(range<130){
      var hot=this.gate.waiting&&(this.time*2.9%1)<.60;
      b.site(ID+"-signals","鹅群路口提示灯",C.x,C.z,TITLES[phase],function(){
        var tint=hot?[1,.65,.20]:[.24,.16,.075];
        b.ball("west", -S.SIGNAL_OFFSET+.15,1.731,-4.25,.074,.085,.085,tint,{solid:false,material:6,emission:hot?1.24:.04});
        b.ball("east", S.SIGNAL_OFFSET-.15,1.731,4.25,.074,.085,.085,tint,{solid:false,material:6,emission:hot?1.24:.04});
      });
    }
    result.event={id:ID,label:waiting?TITLES.waiting:TITLES[phase],phase:phase,x:C.x,y:.30,z:C.z,
      guide:this.guide,signal:this.gate.waiting,stopped:this.gate.stopped,round:this.round};
    return result;
  };
  return Object.freeze({ID:ID,CARRY_ID:CARRY_ID,MISSION:MISSION,Controller:Controller,view:view,carrying:carry,
    carryHands:Models.carryHands,WALKS:S.WALKS,ANIMALS:FLOCK.length,RESIDENTS:2});
});
