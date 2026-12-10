/* One folding stool leaves the loan cabinet, is fitted at the bench, and comes back. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-flower-bus.js"):root.CityShuttleFlowerBus,
    node?require("./city-shuttle-stool-lane-sites.js"):root.CityShuttleStoolLaneSites);
  if(node)module.exports=api;
  if(root)root.CityShuttleStoolLane=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Motion,Sites){
  "use strict";
  var ID=Sites.ID,FLOOR=Sites.FLOOR,ALLEY=Sites.ALLEY,EAST=Math.PI/2,WEST=-Math.PI/2;
  var PLATE=[.539,.312,.223],BRASS=[.731,.554,.248],STEEL=[.361,.426,.411],RUBBER=[.197,.226,.207];
  var WOOD={material:26,wx:.121,wy:.312,solid:false},METAL={material:21,wx:.073,wy:.149,solid:false};
  var STOPPER={material:13,solid:false};
  var RUNNER=Object.assign({},Actors.PROFILES[4],{worn:true,bag:false,top:[.625,.495,.324],bottom:[.262,.350,.350],cloth:[2,1]});
  var FITTER=Object.assign({},Actors.PROFILES[21],{cat:true,apron:true,top:[.373,.520,.457],bottom:[.279,.324,.306],worn:true});
  var KEEPER=Object.assign({},Actors.PROFILES[11],{elder:true,top:[.52,.418,.382],bottom:[.281,.330,.350],cloth:[1,2]});
  var LEG=.484,SPREAD=.64,FOOT=.029,TOP=.038+LEG*Math.cos(SPREAD)+FOOT;
  var WALK_END={out:"yield",across:"bench","to-test":"unfold","back-mouth":"yield-back","back-home":"return"};
  var TAPS=[2.79,3.66,4.78];
  function clamp(t){return Math.min(1,Math.max(0,t));}
  function ease(t){t=clamp(t);return t*t*(3-2*t);}
  function lerp(a,b,t){return a+(b-a)*t;}
  function yawDiff(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
  function pose(point,yaw,pitch){
    return {x:point[0],y:point[1],z:point[2],yaw:yaw,pitch:pitch||0,roll:0,fold:1};
  }
  function xyz(p){return [p.x,p.y,p.z];}
  function blend(a,b,t){
    return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),yaw:a.yaw+yawDiff(a.yaw,b.yaw)*t,
      pitch:lerp(a.pitch,b.pitch,t),roll:lerp(a.roll,b.roll,t),fold:lerp(a.fold,b.fold,t)};
  }
  function turn(p,yaw,dt){p.yaw+=yawDiff(p.yaw,yaw)*Math.min(1,dt*9);}
  function local(p,q){
    var s=Math.sin(p.yaw),c=Math.cos(p.yaw),x=q[0]-p.x,z=q[2]-p.z;
    return [x*c-z*s,q[1]-p.y,x*s+z*c];
  }
  function on(stool,p){
    var c=Math.cos(stool.roll),s=Math.sin(stool.roll);
    return Motion.worldPoint(stool,[p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]);
  }
  function foot(stool,side,end,short){
    var angle=lerp(SPREAD,1.42,stool.fold),length=short?LEG-.033:LEG;
    return [side*(.165-length*Math.sin(angle)),-.038-length*Math.cos(angle),end*.153];
  }
  function capAt(stool){
    var p=foot(stool,1,1,true);
    return on(stool,[p[0]-.018,p[1]-.0295,p[2]]);
  }
  function drawStool(b,stool,cap,fixed){
    var rotation={yaw:stool.yaw,pitch:stool.pitch,roll:stool.roll};
    b.site(ID+"-stool","榨坊借用的折凳",0,0,"凳面的木条和铰接脚架随同一把折凳移动",function(){
      for(var i of [-1,0,1]){
        b.part("seat-batten-"+i,...on(stool,[0,.005,i*.108]),.476,.044,.102,
          i===0?PLATE:[.469,.314,.240],Object.assign({},WOOD,rotation));
        for(var side of [-1,1]){
          b.part("seat-rivet-"+i+"-"+side,...on(stool,[side*.193,.029,i*.108]),.022,.010,.026,STEEL,
            Object.assign({},METAL,rotation));
        }
      }
      for(var side of [-1,1]){
        var feet=[];
        for(var end of [-1,1]){
          var short=side===1&&end===1,top=[side*.165,-.037,end*.153],bottom=foot(stool,side,end,short);
          b.beam("folding-leg-"+side+"-"+end,on(stool,top),on(stool,bottom),.034,STEEL,METAL);
          b.ball("pin-"+side+"-"+end,...on(stool,top),.023,.022,.024,BRASS,METAL);
          if(!short)b.ball("rubber-foot-"+side+"-"+end,...on(stool,[bottom[0],bottom[1]-.008,bottom[2]]),.029,.021,.031,RUBBER,STOPPER);
          feet.push(on(stool,[lerp(top[0],bottom[0],.77),lerp(top[1],bottom[1],.77),bottom[2]]));
        }
        b.beam("foot-frame-"+side,feet[0],feet[1],.035,STEEL,METAL);
      }
      b.part("seat-painted-number",...on(stool,[.104,.030,.109]),.088,.008,.063,[.768,.669,.436],
        Object.assign({},METAL,rotation));
      b.part("brass-cap",...cap,.059,.052,.064,BRASS,Object.assign({},METAL,fixed?rotation:null));
    });
  }

  function Controller(site){
    var loan=site.loan,repair=site.repair;
    this.site=site;
    this.loanHome=Sites.at(loan,2.14,FLOOR,.031);
    this.work=Sites.at(repair,2.22,FLOOR,-.40);
    this.waitAtBench=Sites.at(repair,1.03,FLOOR,.05);
    this.testStand=Sites.at(repair,1.42,FLOOR+.028,-1.66);
    this.shelf=pose(Sites.at(loan,2.891,1.279,.014),WEST,-1.54);
    this.jig=pose(Sites.at(repair,2.917,1.462,-.168),EAST,.018);
    this.test=pose(Sites.at(repair,1.42,FLOOR+.028+TOP,-1.046),0);
    this.test.fold=0;
    this.tray=Sites.at(repair,3.10,1.431,.94);
    this.fitter=pose(Sites.at(repair,2.33,FLOOR,.407),1.98);
    this.keeper=pose(Sites.at(loan,1.84,FLOOR,-1.63),EAST);
    this.runner={pose:pose(this.loanHome,WEST),state:"pickup",elapsed:0,travel:0,speed:0,plan:null};
    this.fixed=false;this.stool=this.shelf;this.held=false;this.waited=0;this.tapIndex=0;
    this.taps=[];
  }
  function carry(r){
    var p=Motion.worldPoint(r.pose,[.022,1.065,.436]);
    return pose(p,r.pose.yaw+.085,-1.39);
  }
  function stage(r,name){
    r.state=name;r.elapsed=0;r.plan=null;
  }
  function benchStep(r,work,away,mix,dt){
    var x=lerp(work[0],away[0],mix),z=lerp(work[2],away[2],mix);
    var moved=Math.hypot(x-r.pose.x,z-r.pose.z);
    if(moved>.001)turn(r.pose,Math.atan2(x-r.pose.x,z-r.pose.z),dt);
    else turn(r.pose,EAST,dt);
    r.pose.x=x;r.pose.z=z;r.speed=moved/dt;r.travel+=moved;
  }
  Controller.prototype.alleyOccupied=function(people){
    var a=this.site.loan;
    return people.some(function(p){
      return !p.hidden&&Math.abs(p.pose.x-a.lane)<1.13&&p.pose.y<1.10&&
        Math.abs(p.pose.z-a.z-.36)<1.62;
    });
  };
  Controller.prototype.move=function(dt,ground,people){
    var r=this.runner,loan=this.site.loan,repair=this.site.repair,age=r.elapsed;
    if(r.plan){
      if(Motion.advanceRider(r,dt,ground))stage(r,WALK_END[r.state]);
      return;
    }
    if(r.state==="pickup"){
      if(age>=2.64)Motion.startMotion(r,"out",[Sites.at(loan,1.14,FLOOR,.014),Sites.at(loan,.48,FLOOR,.031)],.98);
    }else if(r.state==="yield"){
      turn(r.pose,EAST,dt);
      if(this.alleyOccupied(people)){this.waited+=dt;return;}
      if(age>=.27)Motion.startMotion(r,"across",[
        [loan.lane,ALLEY,loan.z+.39],Sites.at(repair,.42,FLOOR,-.588),this.work
      ],1.01);
    }else if(r.state==="bench"){
      benchStep(r,this.work,this.waitAtBench,ease((age-1.50)/1.43),dt);
      if(age>=7.02)stage(r,"lift");
    }else if(r.state==="lift"){
      benchStep(r,this.work,this.waitAtBench,1-ease(age/1.36),dt);
      if(age>=2.76)Motion.startMotion(r,"to-test",[Sites.at(repair,1.49,FLOOR,-.57),this.testStand],.91);
    }else if(r.state==="unfold"){
      turn(r.pose,0,dt);
      if(age>=2.38)stage(r,"sit");
    }else if(r.state==="sit"||r.state==="rise"){
      var seated=r.state==="sit"?ease((age-.17)/1.11):1-ease(age/1.06);
      var angle=r.state==="sit"?ease(age/.48):1-ease(age/1.19);
      r.pose.z=lerp(this.testStand[2],this.test.z,seated);
      r.pose.y=this.testStand[1];r.pose.yaw=Math.PI*angle;r.pose.seatBlend=seated;
      if(r.state==="sit"&&age>=4.13)stage(r,"rise");
      else if(r.state==="rise"&&age>=1.43){delete r.pose.seatBlend;stage(r,"fold");}
    }else if(r.state==="fold"){
      if(age>=2.05)Motion.startMotion(r,"back-mouth",[Sites.at(repair,.49,FLOOR,-.66)],.92);
    }else if(r.state==="yield-back"){
      turn(r.pose,WEST,dt);
      if(this.alleyOccupied(people)){this.waited+=dt;return;}
      if(age>=.26)Motion.startMotion(r,"back-home",[
        [loan.lane,ALLEY,loan.z+.36],Sites.at(loan,.51,FLOOR,.038),this.loanHome
      ],.98);
    }else if(r.state==="return"){
      turn(r.pose,WEST,dt);
      if(age>=2.48)stage(r,"done");
    }
  };
  Controller.prototype.update=function(dt,time,ground,people){
    var r=this.runner;
    r.elapsed+=dt;r.speed=0;
    this.move(dt,ground,people);
    var age=r.elapsed,p=carry(r);
    this.held=true;
    if(r.state==="pickup"){
      p=blend(this.shelf,p,ease((age-.43)/1.77));
      this.held=age>.30;
    }else if(r.state==="bench"){
      p=blend(p,this.jig,ease(age/1.36));
      this.held=age<1.47;
      while(this.tapIndex<TAPS.length&&age>=TAPS[this.tapIndex]){
        this.taps.push({time:time,index:this.tapIndex++});
      }
      if(age>=4.78)this.fixed=true;
    }else if(r.state==="lift"){
      p=blend(this.jig,p,ease((age-1.38)/1.21));
      this.held=age>=1.34;
    }else if(r.state==="unfold"){
      p=blend(p,this.test,ease(age/2.21));
      p.fold=1-ease((age-.20)/1.16);
      this.held=age<2.26;
    }else if(r.state==="sit"||r.state==="rise"){
      p=this.test;this.held=false;
    }else if(r.state==="fold"){
      p=blend(this.test,p,ease(age/1.83));
      p.fold=ease((age-.25)/1.09);
    }else if(r.state==="return"||r.state==="done"){
      p=r.state==="done"?this.shelf:blend(p,this.shelf,ease(age/1.96));
      this.held=r.state==="return"&&age<2.04;
    }
    this.stool=p;
  };
  Controller.prototype.blocks=function(p,radius){
    var loan=this.site.loan;
    if(Math.abs(p.x-loan.lane)>5.7||Math.abs(p.z-loan.z)>4.3)return false;
    return [this.runner.pose,this.fitter,this.keeper].some(function(q){
      return Math.abs(p.y-q.y)<.91&&Math.hypot(p.x-q.x,p.z-q.z)<radius+.364;
    });
  };
  function grip(stool,sign){return on(stool,[sign*.166,.044,.138]);}
  function renderPerson(b,id,base,profile,mode,time,speed,travel,camera,hands,inspect){
    var p=Object.assign({},base,{inspect:inspect||0});
    if(hands)p.handTargets=hands.map(function(hand){return hand?local(p,hand):null;});
    var distance=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
    Actors.drawPerson(b,ID+"-"+id,p,profile,mode,time,speed,distance,travel);
  }
  var LABELS={
    pickup:"从柜上取走短了一脚的折凳",out:"折起凳脚走到巷口",yield:"街坊先走，凳子等在门内",
    across:"抱着同一把折凳过窄巷",bench:"把带铜色的脚套装到短脚上",lift:"从桌上拿起修过的折凳",
    "to-test":"把凳子拿到地砖上试试",unfold:"打开两组铰接凳脚",sit:"金脚套第一次试坐",rise:"起身检查新脚套",
    fold:"收好凳脚回借凳柜","back-mouth":"沿修凳间门口原路回去","yield-back":"再把窄巷让给街坊",
    "back-home":"抱回借凳柜",return:"把补好的折凳归到同一个格",done:"带铜脚套的折凳可以再借"
  };
  Controller.prototype.draw=function(b,camera,inView,time){
    var centre={x:this.site.loan.lane,y:1,z:this.site.loan.z+.53};
    var result={visiblePeople:0,audio:[],events:[]};
    if(!inView(centre,8,112))return result;
    var r=this.runner,stool=this.stool,repairing=r.state==="bench",age=r.elapsed;
    var hands=this.held?[grip(stool,-1),grip(stool,1)]:null;
    var lean=r.state==="unfold"||r.state==="fold"?.52*Math.sin(Math.PI*clamp((age+.22)/2.98)):
      r.state==="pickup"||r.state==="return"?.19:0;
    renderPerson(b,"borrower",r.pose,RUNNER,r.speed>.03?"walk":r.pose.seatBlend>.02?"sit":"wait",
      time,r.speed,r.travel,camera,hands,lean);
    var cap=this.fixed?capAt(stool):this.tray,fitterHands=null;
    if(repairing&&age>1.60){
      if(!this.fixed){
        var dock=capAt(stool),t=ease((age-2.03)/2.74);
        cap=cap.map(function(v,i){return lerp(v,dock[i],t)+(i===1?Math.sin(t*Math.PI)*.071:0);});
      }
      var touch=age<5.07;
      if(touch){
        var strike=.024*Math.sin(age*9.7)*(ease((age-2.5)/.43)-ease((age-4.4)/.46));
        fitterHands=[grip(stool,-1),[cap[0]-.045,cap[1]+.042+strike,cap[2]-.032]];
      }
    }
    drawStool(b,stool,cap,this.fixed);
    renderPerson(b,"fitter",this.fitter,FITTER,repairing?"talk":"wait",time,0,0,camera,fitterHands,repairing?.19:0);
    renderPerson(b,"keeper",this.keeper,KEEPER,"sit",time,0,0,camera,null);
    result.visiblePeople=3;
    for(var tap of this.taps)if(time-tap.time<.54){
      result.audio.push({id:ID+"-tap-"+tap.index,kind:"trail-stamp",x:this.jig.x,y:this.jig.y,z:this.jig.z,
        radius:10,gain:.36+tap.index*.047,pitch:1.18+tap.index*.06,oneShot:true});
    }
    if(r.speed>.06)result.audio.push({id:ID+"-steps",kind:"footsteps",x:r.pose.x,y:r.pose.y,z:r.pose.z,radius:9,gain:.18,pitch:r.speed});
    result.events.push({id:ID,kind:"street-life",phase:r.state,label:"榨坊折凳 · "+LABELS[r.state],
      x:centre.x,y:1,z:centre.z,range:12,fitted:this.fixed});
    return result;
  };
  return Object.freeze({Controller:Controller,TOP:TOP,PEOPLE_COUNT:3});
});
