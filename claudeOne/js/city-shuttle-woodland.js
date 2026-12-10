/* A ranger, a public bus and two woodland groups share a continuous street. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-animal-models.js"):root.CityShuttleAnimalModels,
    node?require("./city-shuttle-woodland-sites.js"):root.CityShuttleWoodlandSites);
  if(node)module.exports=api;
  if(root)root.CityShuttleWoodland=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets,Actors,Animals,Sites){
  "use strict";
  var ID=Sites.ID,STUD=Sites.BUTTON;
  var RANGER=Object.assign({},Actors.PROFILES[20],{id:"lakeside-ranger",height:1.74,bag:false,hat:[.392,.489,.350],
    top:[.394,.497,.344],bottom:[.195,.270,.223],reflective:true,patrol:true});
  var HERD=[
    {name:"斑石",scale:1.04,base:[.333,.286,.242],side:-.16,begin:7.10,gap:0,end:.79},
    {name:"松果",scale:.45,base:[.594,.421,.252],side:.41,begin:5.06,gap:1.79,end:2.83},
    {name:"槐花",scale:.39,base:[.625,.443,.296],side:-.33,begin:3.65,gap:1.22,end:4.29},
    {name:"栗壳",scale:.47,base:[.525,.358,.219],side:.32,begin:2.17,gap:1.36,end:5.97},
    {name:"榛坡",scale:.87,base:[.365,.312,.258],side:-.23,begin:.31,gap:1.86,end:8.26,tusk:true}
  ];
  var TROOP=[
    {name:"雀斑",scale:1.04,base:[.424,.383,.308],side:-.083,begin:2.87,delay:4.1,speed:1.17,end:.62},
    {name:"板栗",scale:.86,base:[.469,.429,.338],side:.126,begin:1.27,delay:6.25,speed:1.26,end:2.36},
    {name:"苔点",scale:.59,base:[.449,.386,.317],side:-.025,begin:.08,delay:8.3,speed:1.37,end:3.88}
  ];
  var LABELS={idle:"湖畔林路 · 绿廊公交站",approach:"兽径有动静 · 野猪一家来到路边",waiting:"值班员按铃 · 公交等待让行",
    crossing:"野猪排队过街 · 最后两只跟着闻路",orchard:"公交恢复通行 · 野猪走向低墙果园",settled:"低墙果园 · 野猪在落叶里拱食"};
  function clamp(v,lo,hi){return Math.min(hi,Math.max(lo,v));}
  function ease(v){v=clamp(v,0,1);return v*v*(3-2*v);}
  function lerp(a,b,t){return a+(b-a)*t;}
  function angle(a,b){return Math.atan2(b.x-a.x,b.z-a.z);}
  function gap(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
  function path(points){var r={points:points};r._path=Streets.segments(r);return r;}
  function mark(r,point){return r._path.segments[r.points.indexOf(point)].start;}
  var TRACK=path(Sites.GROUND),ROPE=path(Sites.CANOPY),SHIFT=path(Sites.RANGER_PATH);
  var HOLD=mark(TRACK,Sites.HOLD),CLEAR=mark(TRACK,Sites.CLEAR),LOOKOUT=ROPE._path.segments[6].start+.63;
  var SPAN_IN=ROPE._path.segments[7].start,SPAN_OUT=ROPE._path.segments[13].start;
  function surface(ground,x,z,height){
    var at=ground?.(x,z,height+.37);
    return Number.isFinite(at)&&Math.abs(at-height)<.30?at:height;
  }
  function at(r,d,side,ground){
    var end=r._path.length-.00001,p=Streets.sample(r,clamp(d,0,end),side);
    var before=Streets.sample(r,clamp(d-.45,0,end),side),after=Streets.sample(r,clamp(d+.45,0,end),side);
    p.yaw=angle(before,after);
    p.pitch=Math.atan2(surface(ground,Sites.X+before.x,Sites.Z+before.z,before.y)-surface(ground,Sites.X+after.x,Sites.Z+after.z,after.y),
      Math.hypot(after.x-before.x,after.z-before.z));
    p.x+=Sites.X;p.z+=Sites.Z;p.y=surface(ground,p.x,p.z,p.y);
    return p;
  }
  function member(spec,i,species,route){
    var pose=Object.assign(at(route,spec.begin,spec.side),{id:ID+"-"+species+"-"+i,name:spec.name,species:species,
      scale:spec.scale,tint:spec.base,tusk:spec.tusk,juvenile:species==="boar"&&spec.scale<.6,phase:i*1.47,speed:0,travel:0,
      sniff:0,groom:0,headTurn:0});
    return {d:spec.begin,spec:spec,pose:pose,rest:0,looked:false};
  }
  function move(a,r,limit,speed,dt,ground){
    var left=Math.max(0,limit-a.d),travel=Math.min(left,dt*Math.min(speed,.23+left*2.65));
    if(travel>0){
      a.d+=travel;
      var next=at(r,a.d,a.spec.side,ground);
      next.walkPitch=clamp(next.pitch,-.52,.52);
      next.yaw=a.pose.yaw+gap(next.yaw,a.pose.yaw)*Math.min(1,dt*7.5);
      Object.assign(a.pose,next,{travel:a.pose.travel+travel});
    }else if(a.pose.travel===0)a.pose.y=surface(ground,a.pose.x,a.pose.z,a.pose.y);
    a.pose.speed=travel/dt;
  }
  function Controller(){
    this.herd=HERD.map(function(a,i){return member(a,i,"boar",TRACK);});
    this.troop=TROOP.map(function(a,i){return member(a,i,"macaque",ROPE);});
    this.gate=new Streets.YieldCrossing(Sites.CROSS);
    this.elapsed=0;this.near=0;this.phase="idle";this.released=false;this.mayCross=false;
    this.rangerDistance=0;this.rangerWalked=0;this.rangerSpeed=0;this.reach=0;this.pressedAt=null;this.releasedAt=null;
  }
  Controller.prototype.trafficCap=function(vehicle,target){return this.gate.cap(vehicle,target);};
  Controller.prototype.stepRanger=function(dt,vehicles){
    var old=this.rangerDistance,length=SHIFT._path.length;
    if(this.releasedAt!==null){
      this.reach=Math.max(0,this.reach-dt*1.4);
      if(this.elapsed>this.releasedAt+3.8)this.rangerDistance=Math.max(0,old-dt*1.24);
    }else if(this.elapsed>8.1&&old<length){this.rangerDistance=Math.min(length,old+dt*1.36);}
    else if(old===length&&this.pressedAt===null){
      this.reach=Math.min(1,this.reach+dt*1.09);
      if(this.reach>=1){this.pressedAt=this.elapsed;this.gate.request(vehicles);}
    }else if(this.pressedAt!==null&&this.elapsed>this.pressedAt+.31){this.reach=Math.max(0,this.reach-dt*1.12);}
    this.rangerSpeed=Math.abs(this.rangerDistance-old)/dt;
    this.rangerWalked+=Math.abs(this.rangerDistance-old);
  };
  Controller.prototype.stepBoars=function(dt,ground){
    for(var i=0;i<this.herd.length;i++){
      var boar=this.herd[i],spec=boar.spec,tail=TRACK._path.length-spec.end;
      var fence=this.mayCross?tail:HOLD,front=this.herd[i-1];
      if(i>0&&!front.finished)fence=Math.min(fence,front.d-spec.gap);
      var leaving=this.elapsed>=3.5+i*.41;
      move(boar,TRACK,leaving?fence:boar.d,this.mayCross?1.43-i*.013:1.33,dt,ground);
      boar.finished=tail-boar.d<.020;
      var walking=boar.pose.speed>.03,sniff=walking?(boar.pose.juvenile?.26:.13):this.mayCross?.92:.70;
      boar.pose.sniff=lerp(boar.pose.sniff,sniff,Math.min(1,dt*3));
      boar.pose.headTurn=Math.sin(this.elapsed*(walking?1.83:2.37)+boar.pose.phase)*(walking?.075:.24);
    }
  };
  Controller.prototype.stepMacaques=function(dt,ground){
    for(var i=0;i<this.troop.length;i++){
      var monkey=this.troop[i],spec=monkey.spec,older=this.troop[i-1];
      var end=ROPE._path.length-spec.end,perch=LOOKOUT-i*.91;
      if(!monkey.looked&&monkey.d>=perch-.006){
        monkey.looked=true;
        monkey.rest=3.4-i*.67;
      }
      monkey.rest=Math.max(0,monkey.rest-dt);
      var fence=monkey.looked?end:perch;
      // Leave room for the next animal to stop short of the one grooming.
      if(older&&older.d<ROPE._path.length-older.spec.end-.025)fence=Math.min(fence,older.d-1.10);
      var free=monkey.rest===0&&this.elapsed>=spec.delay;
      move(monkey,ROPE,free?fence:monkey.d,spec.speed,dt,ground);
      var sit=monkey.rest>.25||end-monkey.d<.018?1:0;
      monkey.pose.groom=lerp(monkey.pose.groom,sit,Math.min(1,dt*3.9));
      monkey.pose.headTurn=Math.sin(this.elapsed*1.4+monkey.pose.phase)*(sit?.71:.13);
    }
  };
  Controller.prototype.update=function(dt,observer,ground,vehicles){
    if(!(dt>0))return;
    if(this.elapsed===0){
      var seen=observer&&observer[1]<18&&Math.hypot(observer[0]-Sites.X,observer[2]-Sites.Z)<62;
      this.near=seen?this.near+dt:0;
      if(this.near<2.6)return;
    }
    this.elapsed+=dt;
    if(this.elapsed>3.5&&this.phase==="idle")this.phase="approach";
    this.stepRanger(dt,vehicles);
    if(this.gate.waiting){
      this.gate.age+=dt;
      var free=this.gate.cleared(vehicles);
      if(!this.mayCross){
        this.phase="waiting";
        if(free&&HOLD-this.herd[0].d<.09){this.mayCross=true;this.phase="crossing";}
      }
    }
    this.stepBoars(dt,ground);
    this.stepMacaques(dt,ground);
    if(this.mayCross&&!this.released&&this.herd.every(function(boar){return boar.d>=CLEAR;})){
      this.gate.release();this.released=true;this.releasedAt=this.elapsed;this.phase="orchard";
    }
    if(this.released&&this.herd.every(function(boar){return boar.finished;}))this.phase="settled";
  };
  Controller.prototype.photo=function(person){
    var p=person.pose;
    if(this.phase!=="crossing"||!person.id.startsWith(ID)||Math.abs(p.x-Sites.X)>17.5||Math.abs(p.z-Sites.Z)>19.7)return null;
    var nearest=this.herd.reduce(function(a,c){
      return Math.hypot(c.pose.x-p.x,c.pose.z-p.z)<Math.hypot(a.pose.x-p.x,a.pose.z-p.z)?c:a;
    }).pose;
    if(Math.hypot(nearest.x-p.x,nearest.z-p.z)>15.4)return null;
    return {stamp:ID+"-boars",yaw:angle(p,nearest)};
  };
  function light(b,stopped,pressed){
    b.site(ID+"-signals","林路让行灯与值班按钮",Sites.X,Sites.Z,
      "值班员操作路边按钮，车道放行与动物离开斑马线联动。",function(){
      for(var [i,[x,z]] of Sites.SIGNALS.entries()){
        var direction=Math.sign(z);
        for(var row of [0,1]){
          var on=stopped===(row===0),tint=on?(row===0?[.965,.259,.151]:[.302,.812,.475]):[.208,.250,.208];
          b.part("signal-lens-"+i+"-"+row,x+direction*.125,3.22-row*.24,z,.061,.172,.158,tint,
            {material:on?33:21,glyph:on?"o":".",emission:on?.68:0,solid:false});
        }
      }
      b.part("switch-cap",STUD[0]+.018-pressed*.032,STUD[1],STUD[2],.059,.095,.108,pressed>.5?[.888,.377,.216]:[.596,.436,.256],
        {material:21,glyph:"+",solid:false});
    });
  }
  function sound(id,kind,pose,gain,radius,event){
    return {id:id,kind:kind,x:pose.x,y:pose.y,z:pose.z,gain:gain,radius:radius,oneShot:true,event:event};
  }
  function nearTime(t,start,duration){return t>=start&&t<start+duration;}
  Controller.prototype.draw=function(b,camera,inView,ground,time){
    var center={x:Sites.X,y:2.0,z:Sites.Z};
    if(!inView(center,55,290))return {events:[],audio:[],visiblePeople:0,visibleAnimals:0};
    var visiblePeople=0,visibleAnimals=0,audio=[],t=this.elapsed;
    var ranger=at(SHIFT,this.rangerDistance,0,ground),walking=this.rangerSpeed>.04;
    ranger.pitch=0;ranger.footGround=ground;
    if(this.released&&walking)ranger.yaw+=Math.PI;
    var [buttonX,buttonY,buttonZ]=Sites.world(STUD),pressed=clamp((this.reach-.74)/.26,0,1);
    var target={x:buttonX+.018-pressed*.032,y:buttonY,z:buttonZ};
    if(this.rangerDistance>=SHIFT._path.length-.09){
      ranger.yaw=angle(ranger,target);
      ranger.inspect=this.reach*.24;
      var s=Math.sin(ranger.yaw),c=Math.cos(ranger.yaw),dx=target.x-ranger.x,dz=target.z-ranger.z;
      ranger.handTargets=[null,[lerp(.23,dx*c-dz*s,this.reach),lerp(.91,target.y-ranger.y,this.reach),
        lerp(.17,dx*s+dz*c,this.reach)]];
    }
    var lead=this.herd[0].pose;
    ranger.lookYaw=clamp(gap(angle(ranger,lead),ranger.yaw),-.82,.82)*(1-this.reach);
    if(inView(ranger,1.8,130)){
      var mode=walking?"walk":"wait",distance=Math.hypot(camera[0]-ranger.x,camera[1]-ranger.y,camera[2]-ranger.z);
      Actors.drawPerson(b,ID+"-ranger",ranger,RANGER,mode,time,this.rangerSpeed,distance,this.rangerWalked);visiblePeople++;
      if(walking&&distance<19)audio.push(sound(ID+"-ranger","footsteps",ranger,.27,20,
        Math.floor(Actors.gaitPhase(mode,RANGER,this.rangerWalked,time)/Math.PI)));
    }
    if(this.pressedAt!==null&&nearTime(t,this.pressedAt,.51))audio.push(sound(ID+"-button","trail-stamp",target,.38,36,0));
    light(b,this.gate.waiting,pressed);
    for(var a of this.herd.concat(this.troop)){
      var animal=a.pose;
      if(!inView(animal,2.0,240))continue;
      var range=Math.hypot(camera[0]-animal.x,camera[1]-animal.y,camera[2]-animal.z);
      Animals.draw(b,animal,time,range,function(x,z){return surface(ground,x,z,animal.y);});visibleAnimals++;
      if(range<35&&t>4.0){
        var eventTime=t+animal.phase*.54,primate=animal.species==="macaque",period=primate?11.2:8.6;
        if(eventTime%period<.38&&animal.scale>.8)audio.push(sound(animal.id,primate?"macaque-contact":"boar-grunt",animal,
          primate?.37:.42,37,Math.floor(eventTime/period)));
      }
    }
    var onSpan=this.troop.filter(function(a){return a.d>=SPAN_IN&&a.d<SPAN_OUT;}).length;
    var above=this.troop.some(function(a){return a.pose.groom>.6&&a.d<SPAN_IN;});
    var canopy=this.troop.every(function(a){return a.d>=SPAN_OUT;})?"woodland-off-bridge":onSpan?"woodland-on-bridge":above?"woodland-groom":"woodland-climb";
    var canopyLabel=canopy==="woodland-off-bridge"?"树间木索桥 · 猕猴进入对岸树丛":onSpan?"树间木索桥 · 三只猕猴先后爬过车道":
      above?"猕猴桥头 · 有一只坐下来理毛":"猕猴沿斜枝上桥";
    return {visiblePeople:visiblePeople,visibleAnimals:visibleAnimals,audio:audio,events:[
      {id:ID,kind:"street-life",phase:this.phase,label:LABELS[this.phase],x:Sites.X+1.8,z:Sites.Z,range:42,
        localTime:t,closed:this.gate.waiting,stopped:this.gate.stopped,passed:this.herd.filter(function(a){return a.d>=CLEAR;}).length},
      {id:ID+"-canopy",kind:"street-life",phase:canopy,label:canopyLabel,x:Sites.X-12.8,z:Sites.Z-3.6,range:26,
        localTime:t,onSpan:onSpan}
    ]};
  };
  return Object.freeze({Controller:Controller,ANIMALS:HERD.length+TROOP.length});
});
