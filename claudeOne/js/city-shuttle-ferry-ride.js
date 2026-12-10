/* The playable passenger uses the public ferry's own gangway, saloon and clock. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-ferry-sites.js"):root.CityShuttleFerrySites);
  if(node)module.exports=api;
  if(root)root.CityShuttleFerryRide=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites){
  "use strict";
  var ID=Sites.ID+"-passenger",LABEL="榕桥过江小轮";
  var SEAT_X=1.80,SEAT_Z=-1.73,SEAT_YAW=-Math.PI/2,SEAT_APPROACH=1.16,AISLE_X=.67;
  var STEP_SPEED=2.45,ACCEL=0.10,TURN=.38,SIT=.70,BUFFER=.38;
  var PIER_REACH=1.24;

  function clamp01(value){return Math.min(1,Math.max(0,value));}
  function smooth(value){var t=clamp01(value);return t*t*(3-2*t);}
  function lerp(a,b,f){return a+(b-a)*f;}
  function turn(a,b,f){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;}
  function point(x,y,z){return [x,y,z];}
  function fromActor(p){return point(p.x,p.y,p.z);}
  function heading(a,b){return Math.atan2(b[0]-a[0],a[2]-b[2]);}
  function pose(a,yaw,mode,speed,blend,travel){
    return {x:a[0],y:a[1],z:a[2],bodyYaw:yaw,mode:mode,speed:speed,seatBlend:blend,travel:travel};
  }
  function onSeat(boat,blend,travel,yaw){
    return pose(point(boat.x+lerp(SEAT_APPROACH,SEAT_X,blend),boat.y,boat.z+SEAT_Z),yaw,"exit",0,blend,travel);
  }
  function seated(boat,travel){
    return pose(point(boat.x+SEAT_X,boat.y,boat.z+SEAT_Z),SEAT_YAW,"sit",0,1,travel);
  }
  function supported(p,hooks){
    var y=hooks.ground(p[0],p[2],p[1]+.24,.56);
    if(!Number.isFinite(y)||Math.abs(y-Sites.DECK)>.13||hooks.floorMaterial?.(p[0],p[2],y+.08,.18)===3)return null;
    for(var h of [.32,.81,1.49])if(!hooks.clear(p[0],y+h,p[2],.24))return null;
    return point(p[0],y,p[2]);
  }
  function sideFrom(port){return Math.sign(port.bank.edge-port.bank.berth);}
  function nearPort(player,range){
    if(!player||Math.abs(player.y-Sites.DECK)>.30||Math.abs(player.x-Sites.X)>Math.min(range,9.2))return null;
    return Sites.PASSENGER_PORTS.find(function(port){
      return (player.z-port.bank.edge)*sideFrom(port)>.22&&Math.abs(player.z-port.boarding[2])<=range;
    })||null;
  }
  function berth(service,port){
    if(!service.open||service.atBank!==port.bank||service.boat.speed>.025)return null;
    var side=sideFrom(port),ramp=side>0?service.boat.south:service.boat.north;
    if(ramp.down<.999||Math.abs(ramp.tipY-Sites.DECK)>.055||(ramp.tip-port.bank.edge)*side<.15)return null;
    return ramp;
  }

  function walkLine(points){
    var segments=[],length=0;
    for(var i=1;i<points.length;i++){
      var a=points[i-1],b=points[i],delta=b.map(function(v,k){return v-a[k];});
      var span=Math.hypot(...delta);
      if(span>1e-5){segments.push({a:a,delta:delta,length:span,start:length});length+=span;}
    }
    return {segments:segments,length:length,seconds:length/(STEP_SPEED*(1-ACCEL))};
  }
  function sample(line,distance){
    var d=Math.min(line.length,Math.max(0,distance));
    var piece=line.segments.find(function(s){return d<=s.start+s.length;})||line.segments.at(-1);
    return piece.a.map(function(v,i){return v+piece.delta[i]*(d-piece.start)/piece.length;});
  }
  function walkPose(line,elapsed,initialYaw,travel){
    var u=clamp01(elapsed/line.seconds),remaining=1-u;
    var fraction=u<ACCEL?u*u/(2*ACCEL):remaining<ACCEL?1-ACCEL-remaining*remaining/(2*ACCEL):u-ACCEL*.5;
    var d=fraction*line.length/(1-ACCEL),speed=STEP_SPEED*Math.min(1,u/ACCEL,remaining/ACCEL);
    var yaw=heading(sample(line,d-.26),sample(line,d+.26));
    return pose(sample(line,d),turn(initialYaw,yaw,smooth(elapsed/.40)),speed>.025?"walk":"wait",speed,0,travel+d);
  }
  function lineAt(boat,ramp,land){
    var x=boat.x+AISLE_X,points=[land,point(x,land[1],land[2])];
    if((land[2]-ramp.tip)*ramp.side>0)points.push(point(x,ramp.tipY,ramp.tip));
    points.push(point(x,boat.y,ramp.hinge),point(x,boat.y,boat.z+SEAT_Z),point(boat.x+SEAT_APPROACH,boat.y,boat.z+SEAT_Z));
    return points;
  }
  function enough(service,now,duration){
    return Number.isFinite(service.openUntil)&&service.openUntil-now>=duration+BUFFER;
  }
  function transferPose(plan,entering,elapsed,boat,yaw,travel){
    if(entering){
      if(elapsed<plan.line.seconds)return walkPose(plan.line,elapsed,yaw,travel);
      var atSeat=elapsed-plan.line.seconds;
      return onSeat(boat,smooth((atSeat-TURN)/SIT),travel+plan.line.length,turn(Math.PI/2,SEAT_YAW,smooth(atSeat/TURN)));
    }
    if(elapsed<SIT)return onSeat(boat,1-smooth(elapsed/SIT),travel,SEAT_YAW);
    return walkPose(plan.line,elapsed-SIT,SEAT_YAW,travel);
  }
  function crossingClear(ferry,plan,entering,boat){
    // The initial cargo delivery uses this gangway too. Avoid starting a walk that would cut across those people.
    var sampleCount=Math.ceil(plan.duration/.075);
    for(var i=0;i<=sampleCount;i++){
      var elapsed=plan.duration*i/sampleCount,people=ferry.peopleAt(plan.now+elapsed,boat);
      if(!people.length)return true;
      var p=transferPose(plan,entering,elapsed,boat,0,0);
      if(people.some(function(actor){return Math.abs(p.y-actor[1])<1&&Math.hypot(p.x-actor[0],p.z-actor[2])<.625;}))return false;
    }
    return true;
  }

  function create(ferry){
    var ride=null,entryCheck=null;
    function entry(player,hooks){
      var port=nearPort(player,PIER_REACH);
      if(!port)return null;
      var distance=Math.hypot(player.x-port.boarding[0],player.z-port.boarding[2]);
      if(distance>PIER_REACH||Math.abs(player.x-port.boarding[0])>.76)return null;
      var now=hooks.time(),service=ferry.serviceAt(now),ramp=!service.manual&&berth(service,port);
      if(!ramp)return null;
      var land=supported(fromActor(player),hooks);
      var align=land&&supported([service.boat.x+AISLE_X,land[1],land[2]],hooks);
      if(!align||Math.abs(land[1]-player.y)>.15)return null;
      var line=walkLine(lineAt(service.boat,ramp,land)),duration=line.seconds+TURN+SIT;
      if(!enough(service,now,duration))return null;
      var plan={line:line,now:now,service:service,duration:duration,distance:distance,land:land};
      if(entryCheck&&entryCheck.now===now&&entryCheck.land.every(function(v,i){return v===land[i];}))plan.peopleClear=entryCheck.clear;
      else{
        plan.peopleClear=crossingClear(ferry,plan,true,service.boat);
        entryCheck={now:now,land:land,clear:plan.peopleClear};
      }
      return plan;
    }
    function exit(service,now,hooks){
      var port=Sites.PASSENGER_PORTS.find(function(p){return p.bank===service.atBank;});
      var ramp=port&&berth(service,port);
      var land=ramp&&supported([service.boat.x+AISLE_X,port.boarding[1],port.boarding[2]],hooks);
      if(!land)return null;
      var line=walkLine(lineAt(service.boat,ramp,land).reverse()),duration=SIT+line.seconds;
      if(!enough(service,now,duration))return null;
      var target={x:land[0],y:land[1],z:land[2],yaw:sideFrom(port)>0?Math.PI:0,pitch:-.09};
      var plan={line:line,now:now,duration:duration,target:target};
      plan.peopleClear=crossingClear(ferry,plan,false,service.boat);
      return plan;
    }
    function candidate(player,hooks){
      var plan=!ride&&entry(player,hooks);
      return plan?.peopleClear?{id:ID,kind:"ferry",label:LABEL,distance:plan.distance,
        position:{x:plan.land[0],y:plan.land[1],z:plan.land[2]}}:null;
    }
    function board(id,player,hooks){
      var plan=id===ID&&!ride&&entry(player,hooks);
      if(!plan?.peopleClear)return false;
      var yaw=Number.isFinite(player.yaw)?player.yaw:heading(plan.land,sample(plan.line,1));
      ride={phase:"boarding",plan:plan,service:plan.service,time:plan.now,yaw:yaw,travel:0,notice:"",out:null,
        passenger:pose(plan.land,yaw,"wait",0,0,0)};
      return true;
    }
    function leave(hooks){
      if(!ride||ride.phase!=="seated")return null;
      var now=hooks.time(),service=ferry.serviceAt(now),plan=exit(service,now,hooks);
      if(!plan?.peopleClear){
        ride.notice=plan?"等前面的乘客先通过":service.open?"这一班即将开船，下一站可下船":"靠岸放下跳板后才能下船";
        return null;
      }
      ride.phase="leaving";ride.plan=plan;ride.service=service;ride.time=now;ride.out=null;ride.notice="";
      return "pending";
    }
    function update(dt,flags,hooks){
      if(!ride||!(dt>0))return;
      var now=hooks.time(),service=ride.service=ferry.serviceAt(now),boat=service.boat;
      ride.time=now;
      var plan=ride.plan,elapsed=plan?Math.max(0,now-plan.now):0;
      if(ride.phase==="boarding"){
        ride.passenger=transferPose(plan,true,elapsed,boat,ride.yaw,ride.travel);
        if(elapsed>=plan.duration){ride.travel=plan.line.length;ride.phase="seated";ride.plan=null;}
      }else if(ride.phase==="leaving"){
        ride.passenger=transferPose(plan,false,elapsed,boat,SEAT_YAW,ride.travel);
        if(elapsed>=plan.duration){
          if(hooks.placePlayer(plan.target))ride=null;
          else ride.notice="码头暂时无法落脚";
        }
        return;
      }
      if(ride.phase==="seated"){
        ride.passenger=seated(boat,ride.travel);
        ride.out=exit(service,now,hooks);
        if(ride.out?.peopleClear)ride.notice="";
      }
    }
    function vehicle(){
      if(!ride)return null;
      var service=ride.service,boat=service.boat,port=service.atBank;
      var phase=ride.phase==="seated"?service.phase:ride.phase;
      var canLeave=!!ride.out?.peopleClear;
      var details={boarding:"沿跳板登船入座",leaving:"沿跳板下船",crossing:"过江航行中",
        casting:"收起跳板，准备开船",docking:"已靠岸，正在放下跳板",
        docked:canLeave?"跳板已放下，可下船":ride.out?"等前面的乘客先通过":"停靠码头"};
      return {id:ID,kind:"ferry",label:LABEL,pose:{x:boat.x,y:boat.y,z:boat.z,yaw:service.direction<0?Math.PI:0},
        direction:service.direction,speed:boat.speed,passenger:ride.passenger,phase:phase,canLeave:canLeave,
        stationName:port?.name,nextStation:service.destination.name,
        secondsToDeparture:port&&Number.isFinite(service.departure)?Math.max(0,service.departure-ride.time):undefined,
        detail:details[phase]||"搭乘小轮",notice:ride.notice};
    }
    function reset(){ride=null;entryCheck=null;}
    function status(player,hooks){
      var port=!ride&&nearPort(player,16);
      if(!port)return null;
      var now=hooks.time(),service=ferry.serviceAt(now),detail;
      if(service.manual)detail=service.atBank===port.bank?"驾驶交班中 · 请等自动航班":"小轮正驶向"+service.destination.name;
      else if(service.atBank!==port.bank)detail=service.atBank?"小轮在"+service.atBank.name:"小轮正驶向"+service.destination.name;
      else if(service.open){
        var ramp=berth(service,port);
        var line=ramp&&walkLine(lineAt(service.boat,ramp,port.boarding));
        var plan=entry(player,hooks);
        if(plan&&!plan.peopleClear)detail="等前面的乘客先通过";
        else detail=line&&enough(service,now,line.seconds+TURN+SIT)?"跳板已放下 · 走到登船线按 E":"即将开船 · 请等下一班";
      }else detail=service.phase==="docking"?"已靠岸 · 等候跳板放下":"跳板已收起 · 请等下一班";
      return {label:LABEL,detail:detail};
    }
    return Object.freeze({candidate:candidate,board:board,leave:leave,update:update,vehicle:vehicle,reset:reset,status:status});
  }
  return Object.freeze({ID:ID,create:create,berth:berth,supported:supported,walkLine:walkLine,walkPose:walkPose});
});
