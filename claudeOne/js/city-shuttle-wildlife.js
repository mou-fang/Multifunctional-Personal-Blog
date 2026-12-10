/* Animals and the zoo incident follow the same clock as traffic and people. */
(function(root,factory) {
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-westland.js"):root.CityShuttleWestland,
    node?require("./city-shuttle-zoo.js"):root.CityShuttleZoo,
    node?require("./city-shuttle-animal-models.js"):root.CityShuttleAnimalModels,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if (node) module.exports=api;
  if (root) root.CityShuttleWildlife=api;
})(typeof window!=="undefined"?window:globalThis,function(W,Zoo,Models,A) {
  "use strict";
  var GATE=Zoo.ELEPHANT_GATE;
  var EVENT_ID="qing-cape-rolling-enrichment";
  var LABELS=Object.freeze({latch:"象谷 · 后勤门开启",notice:"象谷 · 橙球滚出围栏",outbound:"象谷 · 大象走进后勤院",
    inspect:"象谷 · 饲养员赶往后勤院",turn:"象谷 · 大象准备回园",return:"象谷 · 大象沿来路回园",
    closing:"象谷 · 后勤门关闭",recover:"象谷 · 饲养员巡检",complete:"象谷 · 恢复日常"});
  function mix(a,b,t) { return a+(b-a)*t; }
  function clamp(value,a,b) { return Math.max(a,Math.min(b,value)); }
  function eased(value) { var t=clamp(value,0,1); return t*t*(3-2*t); }
  function track(points) {
    var length=0;
    var segments=points.slice(1).map(function(end,i) {
      var start=points[i], size=Math.hypot(end[0]-start[0],end[1]-start[1]);
      var result={from:start,to:end,size:size,start:length};
      length+=size;
      return result;
    });
    return {segments:segments,length:length};
  }
  function location(route,metres) {
    var d=clamp(metres,0,route.length);
    var part=route.segments.find(function(s) { return d<=s.start+s.size; })||route.segments[route.segments.length-1];
    var t=clamp((d-part.start)/part.size,0,1);
    return [mix(part.from[0],part.to[0],t),mix(part.from[1],part.to[1],t)];
  }
  function along(route,direction,metres,speed) {
    var p=location(route,metres), a=location(route,metres-.8), c=location(route,metres+.8);
    return {x:p[0],z:p[1],yaw:Math.atan2((c[0]-a[0])*direction,(c[1]-a[1])*direction),
      speed:speed,travel:direction>0?metres:route.length*2-metres};
  }
  function lap(route,time,speed,offset,rest,behavior) {
    var duration=route.length/speed, clock=(time+offset)%(duration+rest);
    var metres=Math.min(clock*speed,route.length);
    var p=along(route,1,metres,clock<duration?speed:0);
    var a=location(route,(metres-.8+route.length)%route.length), c=location(route,(metres+.8)%route.length);
    p.yaw=Math.atan2(c[0]-a[0],c[1]-a[1]);
    p.travel=(time+offset-clock)/(duration+rest)*route.length+metres;
    p.behavior=clock<duration?"walk":behavior;
    return p;
  }
  function bend(route,t,duration,speed) {
    // Smooth starts and stops without changing the end points of the physical route.
    var u=clamp(t/duration,0,1), ramp=.08;
    var progress=u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)*(1-u)/(2*ramp):u-ramp*.5;
    return {metres:route.length*progress/(1-ramp),speed:speed*Math.min(1,u/ramp,(1-u)/ramp)/(1-ramp)};
  }

  var HOME=[-2882,-1023];
  var OUT=track([HOME,[-2869,-1023],[-2860,-1023],[-2850,-1023]]);
  var FORAGE=track([HOME,[-2880,-1036],[-2891,-1057],[-2906,-1054],[-2919,-1035],[-2917,-1023],[-2904,-1016],HOME]);
  var SOUTH=track([[-2912,-1003],[-2926,-990],[-2950,-994],[-2960,-1002],[-2948,-1009],[-2929,-1011],[-2912,-1003]]);
  var CALF=track([[-2934,-1040],[-2944,-1056],[-2945,-1071],[-2939,-1077],[-2927,-1074],[-2924,-1076],
    [-2930,-1081],[-2940,-1078],[-2947,-1068],[-2946,-1050],[-2934,-1040]]);
  var BASK=track([[-2735,-1110],[-2725,-1115],[-2724,-1127],[-2733,-1134],[-2741,-1128],[-2741,-1115],[-2735,-1110]]);
  var SWIM=track([[-2760,-1131],[-2772,-1134],[-2774,-1144],[-2760,-1149],[-2751,-1144],[-2754,-1134],[-2760,-1131]]);
  var HERD=track([[-3076,-1327],[-3056,-1325],[-3025,-1323],[-3018,-1358],[-3059,-1372],[-3076,-1327]]);
  var KEEPER=track([[-2847.8,-986],[-2847.4,-995],[-2846.8,-1005],[-2846.2,-1015]]);
  var DEPART=21, ARRIVE=DEPART+OUT.length/.91, KEEPER_LEAVES=ARRIVE-8;
  var KEEPER_ARRIVES=KEEPER_LEAVES+KEEPER.length/1.33, TURN=KEEPER_ARRIVES+5, RETURN=TURN+3.9;
  var HOME_AGAIN=RETURN+OUT.length/1.06, SHUT=HOME_AGAIN+4.6;
  var COMPLETE=SHUT+KEEPER.length/1.37;

  function stage(time) {
    if (time<12) return "idle";
    if (time<16) return "latch";
    if (time<DEPART) return "notice";
    if (time<ARRIVE) return "outbound";
    if (time<TURN) return "inspect";
    if (time<RETURN) return "turn";
    if (time<HOME_AGAIN) return "return";
    if (time<SHUT) return "closing";
    if (time<COMPLETE) return "recover";
    return "complete";
  }
  function lead(time) {
    if (time<DEPART) return {x:HOME[0],z:HOME[1],yaw:Math.PI/2,speed:0,travel:0,behavior:time>=16?"call":"watch"};
    if (time<ARRIVE) {
      var walk=bend(OUT,time-DEPART,ARRIVE-DEPART,.91);
      return along(OUT,1,walk.metres,walk.speed);
    }
    if (time<RETURN) {
      var stop=along(OUT,1,OUT.length,0);
      stop.yaw+=Math.PI*eased((time-TURN)/(RETURN-TURN));
      stop.behavior=time<TURN?"inspect":"turn";
      return stop;
    }
    if (time<HOME_AGAIN) {
      var walk=bend(OUT,time-RETURN,HOME_AGAIN-RETURN,1.06);
      return along(OUT,-1,OUT.length-walk.metres,walk.speed);
    }
    if (time<COMPLETE) return along(OUT,-1,0,0);
    var p=lap(FORAGE,time-COMPLETE,.74,0,11,"watch");
    var turn=eased((time-COMPLETE)/5);
    var heading=p.yaw+Math.PI/2;
    p.yaw=-Math.PI/2+Math.atan2(Math.sin(heading),Math.cos(heading))*turn;
    p.travel+=OUT.length*2;
    return p;
  }
  function keeper(time,ground) {
    var p;
    if (time<KEEPER_ARRIVES) {
      var step=bend(KEEPER,time-KEEPER_LEAVES,KEEPER_ARRIVES-KEEPER_LEAVES,1.33);
      p=along(KEEPER,1,step.metres,step.speed);
    } else if (time<SHUT) {
      p=along(KEEPER,1,KEEPER.length,0);
      p.yaw=-Math.PI*.88;
    } else {
      var step=bend(KEEPER,time-SHUT,COMPLETE-SHUT,1.37);
      p=along(KEEPER,-1,KEEPER.length-step.metres,step.speed);
    }
    p.y=ground(p.x,p.z);
    return p;
  }
  var TYPES={
    elephant:[.49,.47,.42], calf:[.52,.49,.43], crocodile:[.31,.38,.22], deer:[.48,.32,.19]
  };
  function floorAt(ground,x,z) {
    var natural=W.heightAt(x,z);
    if (!ground) return natural;
    var surface=ground(x,z,natural+.74);
    return Number.isFinite(surface)?surface:natural;
  }
  function place(p,id,name,species,scale,extra,ground) {
    p=Object.assign(p,{id:id,name:name,species:species,scale:scale,phase:id.length*.33,tint:TYPES[species]},extra);
    p.y=ground(p.x,p.z);
    if (species==="crocodile") {
      var water=W.POOLS.crocodile;
      if (W.poolDistance(water,p.x,p.z)<1.27&&water.level-p.y>.45) {
        p.y=water.level-.45;
        p.behavior="swim";
      }
    }
    if (species==="elephant"&&id!=="qing-elephant-lead") {
      var bath=W.POOLS.elephant;
      if (W.poolDistance(bath,p.x,p.z)<1.07) p.behavior="drink";
    }
    return p;
  }
  function animals(time,ground) {
    var initialBask=lap(BASK,time,.62,BASK.length/.62,13,"bask");
    var leader=place(lead(time),"qing-elephant-lead","大象 · 青禾","elephant",1.11,{tusks:true},ground);
    if (leader.behavior==="inspect") {
      leader.target=ballPosition(time,ground);
      leader.reaching=eased((time-ARRIVE)/1.7);
    }
    var actors=[
      leader,
      place(lap(SOUTH,time,.64,2,6,"watch"),"qing-elephant-adult","大象 · 山葵","elephant",.96,{},ground),
      place(lap(CALF,time,.84,14,6,"drink"),"qing-elephant-calf","象崽 · 豆包","elephant",.58,{tint:TYPES.calf},ground),
      place(initialBask,"qing-croc-bask","鳄鱼 · 晒背","crocodile",1.00,{},ground),
      place(lap(SWIM,time,.63,8,3,"swim"),"qing-croc-swim","鳄鱼 · 浅水巡游","crocodile",.85,{},ground)
    ];
    for (var i=0; i<4; i++) {
      var p=lap(HERD,time,1.04,i*11+8,10,"graze");
      actors.push(place(p,"qing-deer-"+i,"林缘鹿群","deer",[1.06,.92,.91,.70][i],{antlers:i===0},ground));
    }
    return actors;
  }
  function opening(time) { return eased((time-12)/4)*(1-eased((time-HOME_AGAIN)/(SHUT-HOME_AGAIN))); }
  function ballPosition(time,ground) {
    var rolled=clamp((time-16)/7.6,0,1), touched=eased((time-ARRIVE-1.7)/2.1);
    var x=mix(-2869,-2846.9,1-(1-rolled)**1.36)+touched*.73, z=-1023+touched*.55;
    return {x:x,y:ground(x,z)+.34,z:z,roll:(x+2869)/.34};
  }
  function gateDraw(b,fraction,ground) {
    var y=ground(GATE.x,GATE.z), leaf=GATE.width*.5, paint=[.26,.37,.31];
    b.site("qing-elephant-service-gate","象谷分体滑门",GATE.x,GATE.z,"两扇门沿围栏平移，开放后才允许大象经过",function(b) {
      for (var side of [-1,1]) {
        var z=side*(leaf*.5+fraction*(leaf+.24)), suffix=side<0?"north":"south";
        b.part(suffix+"-lower",0,y+1.20,z,.19,2.42,leaf,paint,{material:21,wx:.30,wy:.48,glyph:"|"});
        b.part(suffix+"-rubrail",.106,y+1.19,z,.041,.19,leaf,[.49,.52,.41],{material:21,glyph:"-"});
        for (var i=0; i<9; i++) b.cylinder(suffix+"-bar-"+i,0,y+2.81,z+(i-4)*leaf/9,.033,.93,.033,paint,{material:21,glyph:"|"});
        b.beam(suffix+"-top",[0,y+3.25,z-leaf*.5],[0,y+3.25,z+leaf*.5],.095,paint,{material:21});
      }
    });
  }
  function toyDraw(b,toy) {
    b.site("qing-enrichment-ball","橙色觅食球",toy.x,toy.z,"在地面滚动并被象鼻推开的园区觅食道具",function(b) {
      b.ball("shell",0,toy.y,0,.34,.34,.34,[.84,.36,.11],{material:21,glyph:"O",roll:toy.roll,solid:false});
      var angle=toy.roll;
      for (var i=0; i<4; i++) {
        var a=angle+i*Math.PI*.5;
        b.ball("recess-"+i,Math.sin(a)*.323,toy.y+Math.cos(a)*.323,0,.059,.059,.066,[.19,.23,.16],{glyph:"o",solid:false});
      }
    });
  }
  function wake(b,p,time) {
    var y=W.POOLS.crocodile.level+.025;
    b.site(p.id+"-wake","鳄鱼水面尾波",p.x,p.z,"游动时才出现在真实池面上的短纹",function(b) {
      var s=Math.sin(p.yaw), c=Math.cos(p.yaw);
      for (var j=0; j<4; j++) {
        var d=-.25-j*.67, w=.35+j*.18, a=[d*s-w*c,y,d*c+w*s], end=[(d-.44)*s+w*c,y,(d-.44)*c-w*s];
        b.beam("ripple-"+j,a,end,.031+Math.sin(time*5+j)**2*.017,[.49,.62,.49],{material:34,glyph:"~",solid:false});
      }
    });
  }

  function Controller() { this.time=0; this.phase="idle"; }
  Controller.prototype.update=function(time,people) {
    this.time=time;
    this.phase=stage(time);
    if (!["outbound","inspect","turn"].includes(this.phase)) return;
    for (var person of people) {
      if (!person.id.startsWith("zoo-promenade-")||person.wildlifeWitness) continue;
      if (Math.abs(person.pose.z-GATE.z)>18||Math.abs(person.pose.x+2828)>7) continue;
      person.wildlifeWitness=true;
      person.waiting=Math.max(person.waiting,4.6);
      person.activity="wait";
      person.yaw=-Math.PI/2;
    }
  };
  Controller.prototype.draw=function(b,camera,ground,visible) {
    var time=this.time, floor=function(x,z) { return floorAt(ground,x,z); };
    var actors=animals(time,floor), guide=keeper(time,floor), opened=opening(time), toy=ballPosition(time,floor);
    var audio=[], count=0;
    for (var actor of actors) {
      var distance=Math.hypot(actor.x-camera[0],actor.y-camera[1],actor.z-camera[2]);
      if (!visible(actor,9,860)) continue;
      Models.draw(b,actor,time,distance,floor);
      count++;
      if (actor.behavior==="swim"&&actor.speed>.1&&distance<110) wake(b,actor,time);
      if (actor.id==="qing-elephant-lead"&&actor.behavior==="call"&&distance<155) {
        audio.push({id:actor.id,kind:"elephant",x:actor.x,y:actor.y+2,z:actor.z,gain:.82,radius:155,oneShot:true,event:1});
      }
    }
    var nearGate=Math.hypot(GATE.x-camera[0],GATE.z-camera[2]);
    if (nearGate<660) {
      gateDraw(b,opened,floor);
      toyDraw(b,toy);
    }
    var guideDistance=Math.hypot(guide.x-camera[0],guide.y-camera[1],guide.z-camera[2]);
    if (visible(guide,3,500)) A.drawPerson(b,"qing-zoo-keeper",guide,KEEPER_PROFILE,
      guide.speed>.05?"walk":this.phase==="inspect"||this.phase==="turn"?"talk":"wait",time,guide.speed,guideDistance,guide.travel);
    if (nearGate<67&&["latch","closing"].includes(this.phase)) audio.push({id:EVENT_ID+"-motor",kind:"machinery",
      x:GATE.x,y:floor(GATE.x,GATE.z)+2.6,z:GATE.z,gain:.26,radius:67,pitch:1.2});
    var leader=actors[0];
    return {audio:audio,metrics:{animals:actors.length,visibleAnimals:count},event:{id:EVENT_ID,phase:this.phase,gate:opened,
      x:leader.x,y:leader.y,z:leader.z,keeperX:guide.x,keeperZ:guide.z,toyX:toy.x}};
  };
  var KEEPER_PROFILE=Object.assign({},A.PROFILES[20],{hat:"ivory",bag:false,top:[.49,.51,.30],bottom:[.30,.34,.25]});

  return Object.freeze({Controller:Controller,EVENT_ID:EVENT_ID,LABELS:LABELS,animals:animals,stage:stage,
    opening:opening,finishTime:COMPLETE});
});
