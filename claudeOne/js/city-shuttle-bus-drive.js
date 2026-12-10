/* Operating the same route 17 bus that the scheduled passengers use. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-flower-bus"):root.CityShuttleFlowerBus,
    node?require("./city-shuttle-flower-bus-sites"):root.CityShuttleFlowerBusSites,
    node?require("./city-shuttle-bus-ride"):root.CityShuttleBusRide,
    node?require("./city-shuttle-road-drive"):root.CityShuttleRoadDrive,
    node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleBusDrive=api;
})(typeof self!=="undefined"?self:globalThis,function(Bus,Sites,Ride,Road,Actors){
  "use strict";

  var KIND="bus-drive",LABEL="17 路公交",model=Actors.BOARDABLE;
  var REACH=1.29,STOP=.045,DOCK_SPEED=4.4,APPROACH_SPEED=4.8;
  var CAMERA={eye:[-.61,1.96,4.25],followPoint:[0,1.47,.82],distance:12.15,height:4.55,followSide:.84,look:-.24};
  var CAB_STAND=[-.54,.766,4.43],CAB_SEATED=[-.61,.758,4.05];
  var CAB_PATH=[[.08,.39,4.43],[-.21,.766,4.42],CAB_STAND];

  function point(p){return {x:p[0],y:p[1],z:p[2]};}
  function xyz(p){return [p.x,p.y,p.z];}
  function smooth(value){var t=Math.min(1,Math.max(0,value));return t*t*(3-2*t);}
  function angle(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
  function mix(a,b,t){return a+(b-a)*t;}
  function open(bus){return Ride.open(bus);}
  function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function aligned(pose,target){return distance(pose,target)<.085&&Math.abs(angle(pose.yaw,target.yaw))<.022;}

  function padForParked(pose,hooks){
    var sample=Bus.worldPoint(pose,[model.edge+.83,0,model.door]);
    var y=hooks.ground(sample[0],sample[2],pose.y+.34,.68);
    if(!Number.isFinite(y)||Math.abs(y-pose.y)>.32)return null;
    return Ride.groundPoint([sample[0],y,sample[2]],hooks);
  }
  function cabPath(bus,start,pad,hooks){
    var stop=bus.service?.stop,pose=Bus.vehiclePose(bus,hooks.ground),threshold;
    if(stop){
      if(!open(bus))return null;
      threshold=Bus.doorPath(stop,pose,model.playerSeat).slice(0,6);
    }else{
      threshold=[pad,...[[model.edge+.02,model.step,model.door],[1.02,model.step,model.door],
        [.49,model.floor,model.door],[.15,model.floor,model.door]].map(function(p){return Bus.worldPoint(pose,p);})];
    }
    var landing=Ride.groundPoint(threshold[0],hooks),steps=landing&&Ride.walkTo(start,landing,hooks);
    if(!steps)return null;
    return [...steps, ...threshold.slice(1), ...CAB_PATH.map(function(p){return Bus.worldPoint(pose,p);})];
  }
  function seatedPose(rider,pose,blend){
    Object.assign(rider.pose,point(Bus.worldPoint(pose,CAB_STAND.map(function(n,i){return mix(n,CAB_SEATED[i],blend);}))),
      {yaw:pose.yaw,pitch:pose.pitch||0,seatBlend:blend});
  }

  // A continuous approach curve uses the bus heading at both ends. Every step
  // still uses the normal road and traffic clearance checks.
  function guidance(points,target){
    var length=0;
    var samples=points.map(function(p,i){
      if(i)length+=distance(p,points[i-1]);
      return {...p,arc:length};
    });
    return {samples:samples,length:length,travel:0,target:target};
  }
  function along(pose,distance){
    return {...pose,x:pose.x+Math.sin(pose.yaw)*distance,z:pose.z+Math.cos(pose.yaw)*distance};
  }
  function curveBetween(pose,target){
    var reach=distance(pose,target)*.38,a=[pose.x,pose.z],d=[target.x,target.z];
    var b=[a[0]+Math.sin(pose.yaw)*reach,a[1]+Math.cos(pose.yaw)*reach];
    var c=[d[0]-Math.sin(target.yaw)*reach,d[1]-Math.cos(target.yaw)*reach],points=[pose];
    for(var i=1;i<=32;i++){
      var t=i/32,s=1-t,w=[s*s*s,3*s*s*t,3*s*t*t,t*t*t];
      var x=a[0]*w[0]+b[0]*w[1]+c[0]*w[2]+d[0]*w[3];
      var z=a[1]*w[0]+b[1]*w[1]+c[1]*w[2]+d[1]*w[3];
      points.push({x:x,z:z});
    }
    return points;
  }
  function roadPath(points,target,move,hooks){
    var path=guidance(points,target),p=move.pose;
    var staticRoad={ground:hooks.ground,clear:hooks.clear,floorMaterial:hooks.floorMaterial};
    var count=Math.ceil(path.length/.28);
    for(var i=1;i<=count;i++){
      var next=guidedPose(path,path.length*i/count,p);
      if(!Road.validateMove({record:move.record,pose:p},next,staticRoad))return null;
      p=next;
    }
    return path;
  }
  function approachPath(move,target,hooks){
    var p=move.pose,dx=target.x-p.x,dz=target.z-p.z,sin=Math.sin(target.yaw),cos=Math.cos(target.yaw);
    var ahead=dx*sin+dz*cos,across=Math.abs(dx*cos-dz*sin);
    if(ahead<Math.max(.11,across*2.6)||ahead>40||across>8||Math.abs(angle(p.yaw,target.yaw))>.44)return null;
    for(var straight of [4,3,5,2,0,6,7]){
      if(ahead-straight<Math.max(.10,across*1.52))continue;
      var points=curveBetween(p,along(target,-straight));
      if(straight)points.push(target);
      var path=roadPath(points,target,move,hooks);
      if(path)return path;
    }
    return null;
  }
  function guidedPose(path,at,current){
    if(at>=path.length-.001)return {...path.target};
    var next=path.samples.findIndex(function(p){return p.arc>=at;});
    var a=path.samples[Math.max(0,next-1)],b=path.samples[next],t=(at-a.arc)/Math.max(.001,b.arc-a.arc);
    return {x:mix(a.x,b.x,t),y:current.y,z:mix(a.z,b.z,t),yaw:Math.atan2(b.x-a.x,b.z-a.z),pitch:current.pitch};
  }

  function create(line){
    var job=null;
    function approachWalk(player,hooks){
      if(!player||job)return null;
      var best=null;
      for(var bus of line.vehicles){
        var parked=bus.manual?.parked;
        if(bus.manual&&!parked||!parked&&(!open(bus)||bus.service.playerCrossing))continue;
        var pose=Bus.vehiclePose(bus,hooks.ground);
        if(distance(pose,player)>11)continue;
        var pad=parked?padForParked(pose,hooks):Ride.groundPoint(Sites.crewPoint(bus.service.stop),hooks);
        if(!pad)continue;
        var reach=distance(point(pad),player);
        if(reach>REACH||Math.abs(pad[1]-player.y)>.24||best&&best.distance<=reach)continue;
        var start=Ride.groundPoint(xyz(player),hooks),path=start&&cabPath(bus,start,pad,hooks);
        if(path)best={bus:bus,pose:pose,parked:parked,distance:reach,pad:pad,start:start,path:path};
      }
      return best;
    }
    function candidate(player,hooks){
      var entry=approachWalk(player,hooks);
      return entry?{id:entry.bus.id,kind:KIND,label:entry.parked?"接回 17 路驾驶":"接班驾驶 17 路",
        distance:entry.distance,position:point(entry.pad)}:null;
    }
    function holdDoor(){
      var service=job.bus.service;
      if(service){service.playerCrossing=true;job.hold=service;}
    }
    function releaseDoor(){
      if(job.hold){delete job.hold.playerCrossing;job.hold=null;}
    }
    function board(id,player,hooks){
      var entry=approachWalk(player,hooks);
      if(!entry||entry.bus.id!==id)return false;
      var bus=entry.bus,motion=bus.manual||Road.motion({id:id,type:"bus",boardable:true},entry.pose);
      if(!entry.parked)motion.wheelTravel=bus.spec.wheelTravel||0;
      motion.parked=false;
      motion.playerSeated=false;
      motion.notice="";
      bus.manual=motion;
      job={bus:bus,move:motion,hooks:hooks,path:entry.path,phase:"boarding",buttons:0,close:false,looseOpen:entry.parked,
        rider:{bus:bus,pose:{...point(entry.start),yaw:Math.PI-player.yaw},travel:0,speed:0,elapsed:0,state:"queue"}};
      holdDoor();
      return true;
    }
    function pedestriansOnDoor(){
      return line.riders.some(function(rider){return rider.bus===job.bus&&rider.state!=="ride";});
    }
    function finishService(){
      releaseDoor();
      var bus=job.bus;
      if(bus.service&&!bus.service.closing)bus.service.elapsed=Math.min(bus.service.elapsed,2.8);
      bus.spec.steering=0;
      delete bus.manual;
      job=null;
    }
    function reserveExit(hooks){
      var bus=job.bus;
      if(!open(bus))return null;
      var pad=Ride.groundPoint(Sites.crewPoint(bus.service.stop),hooks);
      var path=pad&&cabPath(bus,pad,pad,hooks);
      return path?[pad,...path]:null;
    }
    function leave(hooks){
      if(job?.phase!=="driving")return null;
      var bus=job.bus,move=job.move;
      if(Math.abs(move.speed)>STOP||job.guide||!open(bus)){move.notice="在站台停稳并打开车门后交班";return null;}
      var path=reserveExit(hooks);
      if(!path){move.notice="站台没有可落脚的位置";return null;}
      seatedPose(job.rider,Bus.vehiclePose(bus,hooks.ground),1);
      job.phase="leaving";job.path=path.reverse();job.close=false;
      job.rider.state="queue";job.rider.elapsed=0;job.rider.speed=0;
      move.playerSeated=false;move.notice="";
      holdDoor();
      return "pending";
    }
    function transition(dt,hooks){
      var bus=job.bus,rider=job.rider,pose=Bus.vehiclePose(bus,hooks.ground);
      if(rider.state==="queue"){
        if(pedestriansOnDoor()||bus.spec.doorOpen<.999)return;
        if(job.phase==="boarding")Bus.startMotion(rider,"board",job.path,1.29);
        else rider.state="rise";
      }
      rider.elapsed+=dt;
      if(rider.plan){
        if(!Bus.advanceRider(rider,dt,hooks.ground))return;
        rider.plan=null;rider.speed=0;
        if(job.phase==="leaving"){
          var p=rider.pose;
          if(hooks.placePlayer({x:p.x,y:p.y,z:p.z,yaw:Math.PI-p.yaw,pitch:-.10})){finishService();return;}
          job.move.notice="站台暂时没有落脚位置，先回驾驶席";
          job.phase="boarding";
          job.path.reverse();
          Bus.startMotion(rider,"board",job.path,1.29);
          return;
        }
        rider.state="sit";rider.elapsed=0;
      }
      if(rider.state==="sit"){
        var blend=smooth(rider.elapsed/.58);
        seatedPose(rider,pose,blend);
        if(blend===1){
          job.phase="driving";job.move.playerSeated=true;
          releaseDoor();
        }
      }else if(rider.state==="rise"){
        var progress=smooth(rider.elapsed/.52);
        seatedPose(rider,pose,1-progress);
        if(progress===1)Bus.startMotion(rider,"exit",job.path,1.22);
      }
    }
    function requestEntrance(hooks){
      var bus=job.bus,move=job.move,p=move.pose;
      if(bus.service){
        if(bus.service.closing)return;
        job.close=!job.close;
        if(!job.close)job.departure=null;
        move.notice=job.close?"等乘客通行后关门":"已取消关门";
        return;
      }
      if(job.looseOpen){job.looseOpen=false;return;}
      if(job.guide){job.guide=null;move.notice="已取消进站辅助";return;}
      if(Math.abs(move.speed)>APPROACH_SPEED||move.speed<-.08){move.notice="先减速至 17 公里每小时以下再按 Q";return;}
      for(var stop of bus.route.busStops){
        var target=Bus.fittedPose(bus,stop.distance,hooks.ground);
        if(distance(p,target)>42)continue;
        var path=approachPath(move,target,hooks);
        if(!path&&!aligned(p,target))continue;
        if(line.vehicles.some(function(other){return other!==bus&&other.service?.stop.id===stop.id;})){
          move.notice="前方巴士还在使用站台";return;
        }
        move.notice="";move.blocked=false;
        if(!path){
          move.speed=0;bus.speed=0;
          Bus.beginService(bus,stop);
        }else job.guide={...path,stop:stop};
        return;
      }
      move.notice="从站台后方驶入黄色泊位附近，再按 Q";
    }
    function requestDeparture(hooks){
      var bus=job.bus,move=job.move;
      if(job.guide||Math.abs(move.speed)>STOP)return;
      var stop=bus.service?.stop||bus.route.busStops.find(function(stop){
        return aligned(move.pose,Bus.fittedPose(bus,stop.distance,hooks.ground));
      });
      if(!stop){move.notice="出站辅助需从站台泊位开始";return;}
      job.departure=stop;
      if(bus.service&&!bus.service.closing){
        job.close=true;
        move.notice="等乘客通行后出站";
      }
    }
    function depart(stop,hooks){
      var bus=job.bus,move=job.move,points=[move.pose],length=stop.merge+2;
      for(var i=1;i<=32;i++)points.push(Bus.fittedPose(bus,stop.distance+length*i/32));
      var target=Bus.fittedPose(bus,stop.distance+length,hooks.ground);
      var path=roadPath(points,target,move,hooks);
      for(var straight of [10,14,17,20]){
        if(path||length-straight<8)break;
        var straightAhead=along(move.pose,straight);
        var alternative=curveBetween(straightAhead,target);
        path=roadPath([move.pose,...alternative],target,move,hooks);
      }
      job.guide=path;
      if(!path)move.notice="请手动沿泊位驶出";
      job.departure=null;
    }
    function advanceGuide(dt,hooks){
      var guide=job.guide,move=job.move,remaining=guide.length-guide.travel;
      var from=Math.max(0,move.speed);
      var speed=Math.min(DOCK_SPEED,from+dt*1.65,Math.sqrt(4.45*remaining));
      var travelled=Math.min(remaining,(from+speed)*dt*.5);
      var next=guidedPose(guide,guide.travel+travelled,move.pose);
      if(!Road.validateMove(move,next,hooks)){
        move.speed=0;move.blocked=true;move.braking=true;move.notice="泊位前方受阻 · 已停下";
        return;
      }
      move.steering=Math.max(-.5,Math.min(.5,angle(next.yaw,move.pose.yaw)*9));
      move.braking=speed<move.speed;
      move.pose=next;move.speed=speed;move.blocked=false;move.notice="";
      move.wheelTravel+=travelled;move.travel+=travelled;guide.travel+=travelled;
      if(guide.length-guide.travel<.001){
        move.speed=0;move.steering=0;move.braking=true;job.guide=null;
        if(guide.stop)Bus.beginService(job.bus,guide.stop);
      }
    }
    function update(dt,flags,hooks){
      if(!job||dt<=0)return;
      var bus=job.bus,move=job.move,pressed=flags&~job.buttons;
      job.buttons=flags;
      if(!bus.service&&((bus.spec.doorOpen||0)>0||job.looseOpen)){
        var openTo=job.looseOpen?1:0,door=bus.spec.doorOpen||0;
        bus.spec.doorOpen=openTo>door?Math.min(1,door+dt*1.23):Math.max(0,door-dt*1.23);
      }
      if(job.phase!=="driving"){transition(dt,hooks);return;}
      if(pressed&64)requestEntrance(hooks);
      if(pressed&256)requestDeparture(hooks);
      if(flags&32)job.departure=null;
      if(job.close&&bus.service&&!bus.service.closing&&open(bus)&&!line.doorsInUse(bus)){
        bus.service.closing=.001;
        job.close=false;move.notice="";
      }
      if(bus.service||bus.spec.doorOpen>.001){
        move.speed=0;move.braking=true;
      }else{
        if(job.departure)depart(job.departure,hooks);
        if(job.guide&&(flags&32)){job.guide=null;move.notice="已制动 · 自动对位结束";}
        var street={...hooks,traffic:function(x,z,y,r,id){
          return hooks.traffic?.(x,z,y,r,id)||hooks.people?.(x,z,y-.74,r*.83);
        }};
        if(job.guide)advanceGuide(dt,street);
        else{
          Road.advanceMotion(move,dt,flags,street);
          if(move.speed!==0)move.notice="";
        }
      }
      bus.speed=move.speed;
      bus.spec.wheelTravel=move.wheelTravel;
      bus.spec.steering=move.steering;
      bus.spec.braking=move.braking;
    }
    function vehicle(){
      if(!job)return null;
      var bus=job.bus,move=job.move,pose=Bus.vehiclePose(bus,job.hooks.ground),phase=job.phase;
      var next=bus.route.busStops.find(function(stop){return stop.id!==bus.servedStop;});
      var passenger=phase==="driving"?null:Ride.riderSnapshot(job.rider,
        job.rider.speed>.04?"walk":job.rider.state==="sit"||job.rider.state==="rise"?"exit":"wait");
      var detail=phase==="boarding"?"从前门走到驾驶席":phase==="leaving"?"从前门下车交班":
        bus.service?.closing?"关门与踏板收回中":bus.service?open(bus)?"已停稳开门 · Q 请求关门 · E 交班":"正在开门和伸出踏板":
        job.guide?(job.guide.stop?"低速进站辅助":"低速出站辅助")+" · 空格可取消":bus.spec.doorOpen>.001?"Q 关闭车门后发车":"";
      return {id:bus.id,kind:KIND,label:LABEL,pose:pose,passenger:passenger,camera:CAMERA,speed:move.speed,phase:phase,
        canLeave:phase==="driving"&&open(bus),stationName:bus.service?.stop.name,nextStation:job.guide?.stop?.name||next?.name,
        distanceToNext:next?Math.hypot(pose.x-next.berth,pose.z-next.z):null,doors:bus.spec.doorOpen||0,
        blocked:move.blocked,travel:move.travel,detail:detail,notice:move.notice};
    }
    function status(player){
      if(!player||job)return null;
      var station=Sites.STOPS.find(function(stop){
        var p=point(Sites.crewPoint(stop));
        return Math.abs(p.y-player.y)<.48&&distance(p,player)<REACH+.25;
      });
      if(!station)return null;
      var bus=line.vehicles.find(function(v){return v.service?.stop.id===station.id&&!v.manual;});
      var detail=bus?open(bus)?"站稳后按 E 接班":"等待前门和踏板全部打开":"在黄色标线内等 17 路靠站";
      return {label:station.name+" · 驾驶交班位",detail:detail};
    }
    function reset(hooks){
      if(!job)return;
      var bus=job.bus,move=job.move;
      if(bus.service){finishService();return;}
      var stop=bus.route.busStops.find(function(stop){return aligned(move.pose,Bus.fittedPose(bus,stop.distance,hooks.ground));});
      if(stop){Bus.beginService(bus,stop);finishService();return;}
      releaseDoor();
      move.speed=0;move.parked=true;move.playerSeated=false;
      bus.speed=0;bus.spec.braking=true;bus.spec.doorOpen=0;bus.spec.threshold=null;
      job=null;
    }
    return Object.freeze({candidate:candidate,board:board,leave:leave,update:update,vehicle:vehicle,status:status,reset:reset});
  }
  return Object.freeze({create:create});
});
