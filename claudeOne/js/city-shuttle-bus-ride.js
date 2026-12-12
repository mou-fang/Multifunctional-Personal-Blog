/* Passenger boarding and travel on a live city bus. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-flower-bus.js"):root.CityShuttleFlowerBus,
    node?require("./city-shuttle-flower-bus-sites.js"):root.CityShuttleFlowerBusSites,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleBusRide=api;
})(typeof window!=="undefined"?window:globalThis,function(Bus,Sites,Actors){
  "use strict";
  var KIND="bus-ride",LABEL="搭乘 17 路公交",model=Actors.BOARDABLE;
  var REACH=1.68,SIT=.74,RISE=.69;
  function smooth(value){var t=Math.min(1,Math.max(0,value));return t*t*(3-2*t);}
  function xyz(p){return [p.x,p.y,p.z];}
  function groundPoint(p,hooks){
    var y=hooks.ground(p[0],p[2],p[1]+.42,1);
    if(!Number.isFinite(y)||Math.abs(y-p[1])>.15||hooks.floorMaterial?.(p[0],p[2],y+.08,.20)===3)return null;
    if([.50,1.02,1.49].some(function(h){return !hooks.clear(p[0],y+h,p[2],.25);}))return null;
    return [p[0],y,p[2]];
  }
  function walkTo(start,end,hooks){
    var length=Math.hypot(start[0]-end[0],start[2]-end[2]),steps=Math.ceil(length/.22),path=[];
    for(var i=1;i<=steps;i++){
      var f=i/steps,point=groundPoint(start.map(function(value,index){return value+(end[index]-value)*f;}),hooks);
      if(!point)return null;
      path.push(point);
    }
    return path;
  }
  function open(vehicle){
    return !!(vehicle.service&&!vehicle.service.closing&&vehicle.spec.doorOpen>=.999&&vehicle.spec.threshold&&vehicle.speed<.04);
  }
  function nextStop(vehicle){
    var ahead=Infinity,next=null,length=vehicle.route._path.length;
    for(var stop of vehicle.route.busStops){
      if(stop.id===vehicle.servedStop)continue;
      var distance=(stop.distance-vehicle.distance+length)%length;
      if(distance<ahead){ahead=distance;next=stop;}
    }
    return next;
  }
  function pathBetween(stop,pose,hooks){
    var path=Bus.doorPath(stop,pose,model.playerSeat);
    var landing=groundPoint(path[0],hooks);
    if(!landing)return null;
    path[0]=landing;
    path.push(Bus.seatPoint(pose,model.playerSeat,.38));
    return path;
  }
  function riderSnapshot(rider,mode){
    var p=rider.pose,bodyYaw=Math.PI-p.yaw;
    return {x:p.x,y:p.y,z:p.z,yaw:bodyYaw,bodyYaw:bodyYaw,pitch:p.pitch||0,mode:mode,speed:rider.speed,
      travel:rider.travel,seatBlend:p.seatBlend||0};
  }

  function create(service,options){
    var label=options?.label||LABEL,stops=options?.stops||Sites.STOPS;
    var serviceName=options?.serviceName||"17 路北行",inMotion=options?.inMotion||"沿花城西路运行";
    var ride=null;
    function crossing(bus){
      return service.riders?.some(function(rider){return rider.bus===bus&&rider.state!=="ride";});
    }
    function entry(player,hooks){
      if(!player||ride)return null;
      var best=null;
      for(var bus of service.vehicles){
        if(!open(bus)||bus.service.playerCrossing)continue;
        var stop=bus.service.stop,landing=Bus.platformPoint(stop,1.7,stop.frontage);
        var distance=Math.hypot(player.x-landing[0],player.z-landing[2]);
        if(distance>REACH||Math.abs(player.y-landing[1])>.22||!Bus.onPlatform(stop,player)||best&&best.distance<=distance)continue;
        var start=groundPoint(xyz(player),hooks),path=pathBetween(stop,Bus.vehiclePose(bus,hooks.ground),hooks);
        if(!start||!path)continue;
        var approach=walkTo(start,path[0],hooks);
        if(approach)best={bus:bus,distance:distance,start:start,path:approach.concat(path.slice(1)),landing:path[0]};
      }
      return best;
    }
    function exitPath(bus,hooks){
      return open(bus)&&!bus.service.playerCrossing?pathBetween(bus.service.stop,Bus.vehiclePose(bus,hooks.ground),hooks):null;
    }
    function candidate(player,hooks){
      var plan=entry(player,hooks);
      if(!plan)return null;
      var [x,y,z]=plan.landing;
      return {id:plan.bus.id,kind:KIND,label:label,distance:plan.distance,position:{x:x,y:y,z:z}};
    }
    function reserve(phase,path){
      ride.phase=phase;
      ride.path=path;
      ride.hold=ride.bus.service;
      ride.hold.playerCrossing=true;
      ride.rider.plan=null;
      ride.rider.speed=0;
      ride.rider.state="queue";
      ride.rider.elapsed=0;
    }
    function release(){
      if(ride?.hold){delete ride.hold.playerCrossing;ride.hold=null;}
    }
    function board(id,player,hooks){
      var plan=entry(player,hooks);
      if(!plan||plan.bus.id!==id)return false;
      var [x,y,z]=plan.start;
      var rider={bus:plan.bus,seat:model.playerSeat,pose:{x:x,y:y,z:z,yaw:Math.PI-(player.yaw||0)},travel:0,speed:0};
      ride={bus:plan.bus,rider:rider,hooks:hooks,notice:""};
      reserve("boarding",plan.path);
      return true;
    }
    function leave(hooks){
      if(ride?.phase!=="seated")return null;
      var path=exitPath(ride.bus,hooks);
      if(!path){ride.notice="请等公交停稳并打开车门";return null;}
      var pose=Bus.vehiclePose(ride.bus,hooks.ground);
      ride.rider.pose.yaw=pose.yaw;
      Bus.mergeState(ride.rider,1,pose,0);
      ride.notice="";
      reserve("leaving",path.reverse());
      return "pending";
    }
    function settle(rider,bus){
      release();
      ride.phase="seated";
      ride.path=null;
      rider.state="ride";
      rider.speed=0;
      rider.pose.yaw=bus.yaw;
    }
    function update(dt,flags,hooks){
      if(!ride||!(dt>0))return;
      if(ride.phase==="seated"){
        if(open(ride.bus))ride.notice="";
        return;
      }
      var rider=ride.rider,bus=Bus.vehiclePose(ride.bus,hooks.ground);
      if(rider.state==="queue"){
        if(crossing(ride.bus))return;
        if(ride.phase==="boarding")Bus.startMotion(rider,"board",ride.path,1.21);
        else rider.state="rise";
      }
      rider.elapsed+=dt;
      if(rider.plan){
        if(!Bus.advanceRider(rider,dt,hooks.ground))return;
        rider.plan=null;
        rider.speed=0;
        if(ride.phase==="leaving"){
          var p=rider.pose;
          if(hooks.placePlayer({x:p.x,y:p.y,z:p.z,yaw:Math.PI-p.yaw,pitch:-.08})){reset();return;}
          ride.notice="站口暂时没有落脚位置，先回座位";
          ride.phase="boarding";
          ride.path.reverse();
          Bus.startMotion(rider,"board",ride.path,1.21);
          return;
        }
        rider.state="sit";
        rider.elapsed=0;
      }
      if(rider.state==="sit"){
        var seated=smooth(rider.elapsed/SIT);
        Bus.mergeState(rider,seated,bus,dt);
        if(seated===1)settle(rider,bus);
      }else if(rider.state==="rise"){
        var standing=smooth(rider.elapsed/RISE);
        Bus.mergeState(rider,1-standing,bus,dt);
        if(standing===1)Bus.startMotion(rider,"exit",ride.path,1.19);
      }
    }
    function vehicle(){
      if(!ride)return null;
      var bus=ride.bus,pose=Bus.vehiclePose(bus,ride.hooks.ground),rider=ride.rider;
      var stationary=!!bus.service,phase=ride.phase,docked=open(bus),passenger;
      var canLeave=phase==="seated"&&!!exitPath(bus,ride.hooks);
      if(phase==="seated"){
        var [x,y,z]=Bus.seatPoint(pose,model.playerSeat,0),bodyYaw=Math.PI-pose.yaw;
        passenger={x:x,y:y,z:z,yaw:bodyYaw,bodyYaw:bodyYaw,pitch:pose.pitch||0,mode:"sit",speed:0,travel:rider.travel,seatBlend:1};
        phase=stationary?"docked":"riding";
      }else passenger=riderSnapshot(rider,rider.speed>.04?"walk":rider.state==="sit"||rider.state==="rise"?"exit":rider.pose.seatBlend?"sit":"wait");
      var details={boarding:"从前门上车入座",leaving:"从前门下车",riding:inMotion,
        docked:canLeave?"车已停稳，可下车":docked?"请等车门处乘客通过":"停靠站台"};
      var queued=rider.state==="queue"&&crossing(bus),next=nextStop(bus);
      return {id:bus.id,kind:KIND,label:label,pose:pose,speed:bus.speed,direction:1,passenger:passenger,phase:phase,
        canLeave:canLeave,stationName:bus.service?.stop.name,nextStation:next?.name,doors:bus.spec.doorOpen||0,
        detail:queued?"等前面的乘客先通过":details[phase],notice:ride.notice};
    }
    function reset(){release();ride=null;}
    function status(player,hooks){
      if(!player||ride)return null;
      var stop=stops.find(function(stop){
        var [x,y,z]=Bus.platformPoint(stop,0,stop.frontage);
        return Math.abs(player.y-y)<.85&&Math.hypot(player.x-x,player.z-z)<13;
      });
      if(!stop)return null;
      var bus=service.vehicles.find(function(bus){return bus.service?.stop.id===stop.id;});
      var detail=!bus?serviceName+" · 等待到站":bus.service.closing?"车门正在关闭":!open(bus)?"已到站 · 等车门打开":
        candidate(player,hooks)?"车门已打开 · 按 E 上车":"车门已打开 · 到前门上车";
      return {label:stop.name,detail:detail};
    }
    return Object.freeze({candidate:candidate,board:board,update:update,leave:leave,reset:reset,vehicle:vehicle,status:status});
  }
  return Object.freeze({create:create,groundPoint:groundPoint,walkTo:walkTo,open:open,riderSnapshot:riderSnapshot});
});
