/* A resident swaps two mending rolls and takes the shortcut through the block. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-streets.js"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttlePassageLife=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Streets){
  "use strict";
  var SPEED=1.09,WAIT=1.15,EXCHANGE=6.6,END_WAIT=4.75;
  var LOWER=1.18,PLACE=2.55,RELEASE=3.12,REACH=3.5,LIFT=4.21,HELD=5.58;
  var HALF_WIDTH=.145,CLOTH={material:13,solid:false};
  var ROLLS=[
    {id:"rust-roll",cloth:[.596,.316,.206],seam:[.656,.516,.350],lining:[.423,.285,.269]},
    {id:"indigo-roll",cloth:[.27,.418,.552],seam:[.509,.578,.52],lining:[.302,.324,.346]}
  ];
  var VISITOR=Object.assign({},Actors.PROFILES[7],{height:1.72,bag:false,worn:true,sleeves:true,
    hat:null,top:[.441,.506,.360],bottom:[.347,.308,.278],shoes:[.256,.211,.184]});
  var KEEPER=Object.assign({},Actors.PROFILES[19],{height:1.63,bag:false,apron:true,hat:null,
    top:[.519,.386,.369],bottom:[.302,.344,.331]});

  function clamp(u){return Math.max(0,Math.min(1,u));}
  function ease(t,a,b){var u=clamp((t-a)/(b-a));return u*u*(3-2*u);}
  function mix(a,b,f){return a.map(function(n,i){return n+(b[i]-n)*f;});}
  function heading(a,b){return Math.atan2(b[0]-a[0],b[2]-a[2]);}
  function turn(a,b,f){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;}
  function track(points){
    var line={points:points};
    line._path=Streets.segments(line);
    line.duration=line._path.length/SPEED+.46;
    line.first=heading(points[0],points[1]);
    line.last=heading(points.at(-2),points.at(-1));
    return line;
  }
  function sample(path,distance){
    if(distance<=0)return path.points[0];
    if(distance>=path._path.length)return path.points.at(-1);
    var a=Streets.sample(path,distance);
    return [a.x,a.y,a.z];
  }
  function pose(p,yaw,ground){
    var y=ground?.(p[0],p[2],p[1]+.38);
    return {x:p[0],y:Number.isFinite(y)&&Math.abs(y-p[1])<.32?y:p[1],z:p[2],yaw:yaw,
      travel:0,speed:0,mode:"wait",footGround:ground};
  }
  function walk(path,t,ground,travel){
    var length=path._path.length,ramp=.23,cruise=length/(path.duration-ramp);
    var rampDown=path.duration-t;
    var distance=t<ramp?cruise*t*t/(2*ramp):rampDown<ramp?length-cruise*rampDown*rampDown/(2*ramp):cruise*(t-ramp*.5);
    var yaw=heading(sample(path,distance-.34),sample(path,distance+.34));
    var p=pose(sample(path,distance),yaw,ground);
    p.speed=cruise*Math.min(1,t/ramp,rampDown/ramp);
    p.travel=travel+distance;
    p.mode=p.speed>.05?"walk":"wait";
    return p;
  }
  function local(p,a){
    var c=Math.cos(p.yaw),s=Math.sin(p.yaw),x=a[0]-p.x,z=a[2]-p.z;
    return [x*c-z*s,a[1]-p.y,x*s+z*c];
  }
  function point(at,yaw,x,y,z){return [at[0]+x*Math.cos(yaw)+z*Math.sin(yaw),at[1]+y,at[2]-x*Math.sin(yaw)+z*Math.cos(yaw)];}
  function object(at,yaw){return {at:at,yaw:yaw};}
  function carry(p,time){
    var bob=.012*Math.sin(Actors.gaitPhase("walk",VISITOR,p.travel,time)*2)*Math.min(1,p.speed);
    return object(point([p.x,p.y,p.z],p.yaw,0,.930+bob,.378),p.yaw);
  }
  function transfer(a,b,f){
    var at=mix(a.at,b.at,f);
    at[1]+=.055*Math.sin(Math.PI*f);
    return object(at,turn(a.yaw,b.yaw,f));
  }
  function grips(p,o,weight){
    p.handTargets=[-1,1].map(function(side){
      var world=point(o.at,o.yaw,side*HALF_WIDTH,.068,-.025);
      return mix([side*.201,.862,.060],local(p,world),weight);
    });
  }

  function Controller(site){
    this.site=site;
    this.stand=site.approach.at(-1);
    this.yaw=heading(this.stand,site.counter);
    this.pads=[-.19,.19].map(function(x){return object(point(site.counter,this.yaw,x,.004,0),this.yaw);},this);
    this.courses=[
      [track(site.approach),track(site.depart)],
      [track(site.depart.slice().reverse()),track(site.approach.slice().reverse())]
    ];
    var course=this.courses[0];
    this.half=WAIT+course[0].duration+EXCHANGE+course[1].duration+END_WAIT;
    this.courseLength=course[0]._path.length+course[1]._path.length;
    this.reach=site.approach.concat(site.depart).reduce(function(radius,p){
      return Math.max(radius,Math.hypot(p[0]-site.counter[0],p[1]-site.counter[1],p[2]-site.counter[2]));
    },0)+2;
    this.elapsed=0;
    this.started=false;
    this.current=this.sample();
  }
  Controller.prototype.sample=function(ground){
    var round=Math.floor(this.elapsed/this.half),incoming=round%2,outgoing=1-incoming;
    var course=this.courses[incoming],from=course[0],to=course[1],t=this.elapsed-round*this.half;
    var approachEnd=WAIT+from.duration,departStart=approachEnd+EXCHANGE,departEnd=departStart+to.duration;
    var completed=round*this.courseLength,atCounter=t-approachEnd,visitor,phase,held;
    if(t<WAIT){
      visitor=pose(from.points[0],from.first,ground);visitor.travel=completed;
      phase="approach";
    }else if(t<approachEnd){
      visitor=walk(from,t-WAIT,ground,completed);
      phase="approach";
    }else if(t<departStart){
      var toward=turn(from.last,this.yaw,ease(atCounter,0,LOWER));
      visitor=pose(this.stand,turn(toward,to.first,ease(atCounter,HELD,EXCHANGE)),ground);
      visitor.travel=completed+from._path.length;
      visitor.inspect=.19*ease(atCounter,LOWER,PLACE)*(1-ease(atCounter,LIFT,HELD));
      phase=atCounter<PLACE?"leave-roll":atCounter<HELD?"take-roll":"depart";
    }else if(t<departEnd){
      visitor=walk(to,t-departStart,ground,completed+from._path.length);
      phase="depart";
    }else{
      var returnYaw=this.courses[outgoing][0].first;
      visitor=pose(to.points.at(-1),turn(to.last,returnYaw,ease(t,departEnd+1,departEnd+2.5)),ground);
      visitor.travel=completed+this.courseLength;
      phase="outside";
    }
    var rolls=this.pads.slice(),carried=carry(visitor,this.elapsed);
    if(atCounter<PLACE){
      rolls[incoming]=transfer(carried,rolls[incoming],ease(atCounter,LOWER,PLACE));
      grips(visitor,rolls[incoming],1);
      held=ROLLS[incoming].id;
    }else if(atCounter<LIFT){
      if(atCounter<RELEASE)grips(visitor,rolls[incoming],1-ease(atCounter,PLACE,RELEASE));
      if(atCounter>=REACH)grips(visitor,rolls[outgoing],ease(atCounter,REACH,LIFT));
    }else{
      rolls[outgoing]=transfer(rolls[outgoing],carried,ease(atCounter,LIFT,HELD));
      grips(visitor,rolls[outgoing],1);
      held=ROLLS[outgoing].id;
    }
    var keeper=this.site.keeper&&pose(this.site.keeper.at,this.site.keeper.yaw,ground);
    if(keeper){
      keeper.lookYaw=.19*Math.sin(this.elapsed*.51);
      if(atCounter>=0&&atCounter<EXCHANGE){
        var attention=ease(atCounter,0,LOWER)*(1-ease(atCounter,HELD,EXCHANGE));
        var glance=turn(keeper.yaw,heading(this.site.keeper.at,[visitor.x,visitor.y,visitor.z]),1)-keeper.yaw;
        keeper.lookYaw=keeper.lookYaw*(1-attention)+Math.max(-.52,Math.min(.52,glance))*attention;
        var gesture=ease(atCounter,.66,1.85)*(1-ease(atCounter,3.60,4.60));
        keeper.handTargets=[null,[.201+.038*gesture,.862+.189*gesture,.060+.146*gesture]];
      }
    }
    return {visitor:visitor,keeper:keeper,rolls:rolls,phase:phase,held:held,round:round,atCounter:atCounter};
  };
  Controller.prototype.update=function(dt,observer,ground){
    if(!(dt>0))return;
    if(!this.started){
      var at=this.site.counter;
      if(!observer||Math.hypot(observer[0]-at[0],observer[2]-at[2])>this.reach+6||Math.abs(observer[1]-at[1])>6)return;
      this.started=true;
    }
    this.elapsed+=dt;
    this.current=this.sample(ground);
  };
  function overlaps(p,q,squared){return q&&Math.abs(p.y-q.y)<1.15&&(p.x-q.x)**2+(p.z-q.z)**2<squared;}
  Controller.prototype.blocks=function(p,radius){
    var state=this.current,squared=(radius+.38)**2;
    return !!(overlaps(p,state.visitor,squared)||overlaps(p,state.keeper,squared));
  };

  function drawRoll(b,roll,index,origin){
    var colors=ROLLS[index],id=colors.id,yaw=roll.yaw;
    var at=[roll.at[0]-origin[0],roll.at[1],roll.at[2]-origin[2]];
    function part(name,x,y,z,w,h,d,color){
      b.part(id+"-"+name,...point(at,yaw,x,y,z),w,h,d,color,{...CLOTH,yaw:yaw});
    }
    b.ball(id+"-cloth",...point(at,yaw,0,.058,0),.169,.057,.092,colors.cloth,{...CLOTH,yaw:yaw});
    part("fold",0,.032,.018,.302,.063,.128,colors.cloth);
    part("seam",0,.041,.085,.269,.015,.023,colors.lining);
    for(var x of [-.087,.087]){
      part("woven-band-"+x,x,.063,0,.027,.091,.179,colors.seam);
    }
    part("stitched-tag",.104,.105,-.015,.065,.013,.050,[.746,.672,.544]);
  }
  Controller.prototype.draw=function(b,camera,visible,worldTime){
    var site=this.site,at=site.counter,state=this.current,t=this.elapsed,out={audio:[],events:[],visiblePeople:0};
    if(!visible({x:at[0],y:at[1],z:at[2]},this.reach,145))return out;
    b.site(site.id+"-mending-rolls","街坊共用针线卷",at[0],at[2],"居民借还裹着针线和布片的工具卷",function(){
      state.rolls.forEach(function(roll,i){drawRoll(b,roll,i,at);});
    });
    var visit=state.visitor;
    if(visible(visit,1.6,120)){
      var range=Math.hypot(visit.x-camera[0],visit.y-camera[1],visit.z-camera[2]);
      Actors.drawPerson(b,site.id+"-mending-visitor",visit,VISITOR,visit.mode,t,visit.speed,range,visit.travel);
      out.visiblePeople++;
      if(visit.speed>.10&&range<16)out.audio.push({id:site.id+"-visitor-steps",kind:"footsteps",x:visit.x,y:visit.y+.1,z:visit.z,
        gain:.24,radius:16,oneShot:true,event:Math.floor(Actors.gaitPhase("walk",VISITOR,visit.travel,t)/Math.PI)});
    }
    var keeper=state.keeper;
    if(keeper&&visible(keeper,1.6,120)){
      var keeperRange=Math.hypot(keeper.x-camera[0],keeper.y-camera[1],keeper.z-camera[2]);
      Actors.drawPerson(b,site.id+"-mending-keeper",keeper,KEEPER,keeper.mode,this.started?t:worldTime,0,keeperRange,0);
      out.visiblePeople++;
    }
    var tap=state.atCounter;
    var sound=tap>=PLACE&&tap<PLACE+.42?1:tap>=LIFT&&tap<LIFT+.42?2:0;
    if(sound)out.audio.push({id:site.id+"-roll-rustle",kind:"paper-rustle",x:at[0],y:at[1],z:at[2],
      gain:.26,radius:11,oneShot:true,event:state.round*2+sound});
    out.events.push({id:site.id+"-mending",kind:"street-life",phase:state.phase,label:"街坊借还针线卷",
      x:at[0],y:at[1],z:at[2],range:12,localTime:t,held:state.held});
    return out;
  };

  return Object.freeze({Controller:Controller,PEOPLE_COUNT:2});
});
