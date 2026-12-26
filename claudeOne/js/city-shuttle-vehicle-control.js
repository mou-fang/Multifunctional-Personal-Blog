/* Shared boarding and cameras for street, rail, air and river travel. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-airport"):root.CityShuttleAirport);
  if(node)module.exports=api;
  if(root)root.CityShuttleVehicleControl=api;
})(typeof window!=="undefined"?window:globalThis,function(Airport){
  "use strict";
  var OVERVIEW={
    car:{eye:[-.44,1.34,.23],distance:6.8,height:3.05},
    van:{eye:[-.48,1.58,1.22],distance:8.5,height:3.7},
    truck:{eye:[-.62,2.05,3.13],distance:11,height:4.7},
    bus:{eye:[-.61,1.91,4.24],distance:13,height:5.8},
    train:{eye:[-.5,2.02,40],distance:48,height:10},
    plane:{eye:[-.66,3.1,15.9],distance:29,height:9},
    boat:{eye:[-.8,7.45,8.55],distance:25,height:12}
  };
  function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
  function cabPoint(pose,local) {
    var sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw),pitch=pose.pitch||0,x=local[0],y=local[1];
    if(pose.roll){var r=Math.cos(pose.roll),s=Math.sin(pose.roll);x=local[0]*r-local[1]*s;y=local[0]*s+local[1]*r;}
    var lift=y*Math.cos(pitch)-local[2]*Math.sin(pitch);
    var along=y*Math.sin(pitch)+local[2]*Math.cos(pitch);
    return [pose.x+x*cos+along*sin,pose.y+lift,pose.z-x*sin+along*cos];
  }
  function passengerView(vehicle,first,yawOffset,pitchOffset,clear){
    var rider=vehicle.passenger,boat=vehicle.pose,seated=rider.seatBlend||0;
    var eye=[rider.x,rider.y+1.64-.46*seated,rider.z];
    var yaw=rider.bodyYaw+yawOffset,pitch=pitchOffset,showBody=false;
    if(!first){
      var center=[rider.x,rider.y+1.12-.40*seated,rider.z];
      var target=[rider.x-2.8*Math.sin(yaw),rider.y+2.10+.25*pitchOffset,rider.z+2.8*Math.cos(yaw)];
      if(Math.abs(rider.z-boat.z)<6.95){
        // Stand the camera in the centre aisle, inside the window posts and beneath the cabin roof.
        target[0]=clamp(target[0],boat.x-.88,boat.x+.88);
        target[2]=clamp(target[2]+1.28*seated,boat.z-6.78,boat.z+6.78);
      }
      var room=clear(center,target);
      if(room>.25){
        eye=center.map(function(value,i){return value+(target[i]-value)*room;});
        yaw=Math.atan2(center[0]-eye[0],eye[2]-center[2]);
        pitch=Math.atan2(center[1]-eye[1],Math.hypot(center[0]-eye[0],center[2]-eye[2]));
        showBody=true;
      }
    }
    var facing=seated>.05?(vehicle.direction>0?Math.PI:0):rider.bodyYaw;
    return {state:[...eye,yaw,pitch,0,vehicle.speed||0,0],player:{...rider,yaw:facing,transport:"ferry",showBody:showBody}};
  }
  function ferryCrewView(vehicle,first,yawOffset,pitchOffset,clear){
    var boat=vehicle.pose,helm=vehicle.helm,rider=vehicle.passenger;
    var stance=cabPoint(boat,[helm.x,0,helm.z]),steering=!rider;
    if(!rider)rider={x:stance[0],y:stance[1],z:stance[2],bodyYaw:Math.PI-helm.yaw-(boat.yaw||0),
      mode:"helm",speed:vehicle.speed};
    var yaw=rider.bodyYaw+yawOffset,pitch=pitchOffset,showBody=false,eye=[rider.x,rider.y+1.60,rider.z];
    if(first&&steering){eye=cabPoint(boat,[helm.x,1.63,helm.z-vehicle.direction*.18]);pitch-=.22;}
    if(!first){
      var follow=steering?15.1:Math.abs(rider.z-boat.z)>6.35?3.95:2.75;
      var side=steering?5.8:.63,center=[rider.x,rider.y+(steering?1.75:1.12),rider.z];
      var target=[rider.x-Math.sin(yaw)*follow+Math.cos(yaw)*side,
        rider.y+(steering?6.30:2.10)+pitchOffset*(steering?3.3:.22),rider.z+Math.cos(yaw)*follow+Math.sin(yaw)*side];
      if(!steering&&Math.abs(rider.z-boat.z)<6.1){
        target[0]=clamp(target[0],boat.x-1.04,boat.x+1.04);
        target[2]=clamp(target[2],boat.z-5.93,boat.z+5.93);
      }
      var room=clear(center,target);
      if(room>.25){
        eye=center.map(function(value,i){return value+(target[i]-value)*room;});
        yaw=Math.atan2(center[0]-eye[0],eye[2]-center[2]);
        pitch=Math.atan2(center[1]-eye[1],Math.hypot(center[0]-eye[0],center[2]-eye[2]));
        showBody=!steering;
      }
    }
    return {state:[...eye,yaw,pitch,0,vehicle.speed||0,0],player:{...rider,yaw:rider.bodyYaw,transport:vehicle.kind,showBody:showBody}};
  }
  function waterBusView(vehicle,first,yawOffset,pitchOffset,clear){
    var boat=vehicle.pose,helm=vehicle.helm,rider=vehicle.passenger,steering=!rider;
    var stance=cabPoint(boat,[helm.x,helm.y,helm.z]),direction=helm.direction;
    if(!rider)rider={x:stance[0],y:stance[1],z:stance[2],
      bodyYaw:(direction>0?Math.PI:0)-boat.yaw,mode:"helm",speed:vehicle.speed};
    var yaw=rider.bodyYaw+yawOffset,pitch=pitchOffset,showBody=false;
    var eye=steering?cabPoint(boat,[helm.x,helm.y+1.65,helm.z-direction*.26]):[rider.x,rider.y+1.62,rider.z];
    if(steering)pitch-=.27;
    if(!first){
      var [x,y,z]=[rider.x,rider.y,rider.z],s=Math.sin(yaw),c=Math.cos(yaw);
      var follow=steering?30.6:2.38,side=steering?13.65:.38;
      var centre=[x,y+(steering?1.1:1.15),z];
      var target=[x-s*follow+c*side,y+(steering?10.0:1.90)+pitchOffset*(steering?7:.29),z+c*follow+s*side];
      var room=clear(centre,target);
      if(room>.25){
        eye=centre.map(function(v,i){return v+(target[i]-v)*room;});
        yaw=Math.atan2(centre[0]-eye[0],eye[2]-centre[2]);
        pitch=Math.atan2(centre[1]-eye[1],Math.hypot(eye[0]-centre[0],eye[2]-centre[2]));
        showBody=!steering;
      }
    }
    return {state:[...eye,yaw,pitch,0,vehicle.speed||0,0],
      player:{...rider,yaw:rider.bodyYaw,transport:vehicle.kind,showBody:showBody}};
  }
  function busPassengerView(vehicle,first,yawOffset,pitchOffset,clear){
    var rider=vehicle.passenger,bus=vehicle.pose,seated=rider.seatBlend||0;
    var eye=[rider.x,rider.y+1.64-.32*seated,rider.z];
    var yaw=rider.bodyYaw+yawOffset,pitch=pitchOffset,showBody=false;
    if(!first){
      var heading=Math.PI-bus.yaw+yawOffset,distance=10.3;
      var center=cabPoint(bus,[0,1.6,0]);
      var target=[center[0]-Math.sin(heading)*distance,center[1]+3.6+pitchOffset*4.1,center[2]+Math.cos(heading)*distance];
      var room=clear(center,target);
      if(room>.63){
        eye=center.map(function(value,i){return value+(target[i]-value)*room;});
        yaw=heading;pitch=Math.atan2(center[1]-target[1],distance);
        showBody=true;
      }
    }
    return {state:[...eye,yaw,pitch,0,vehicle.speed||0,0],player:{...rider,yaw:rider.bodyYaw,transport:vehicle.kind,showBody:showBody}};
  }
  function busCrewView(vehicle,first,yawOffset,pitchOffset,clear){
    if(first)return busPassengerView(vehicle,true,yawOffset,pitchOffset,clear);
    var rider=vehicle.passenger,bus=vehicle.pose;
    var focus=[rider.x,rider.y+1.12,rider.z];
    var view=cabPoint({x:rider.x,y:rider.y,z:rider.z,yaw:bus.yaw-yawOffset*.35},[3.15,2.20+pitchOffset,1.83]);
    var room=clear(focus,view);
    if(room<.34)return busPassengerView(vehicle,true,yawOffset,pitchOffset,clear);
    var eye=focus.map(function(n,i){return n+(view[i]-n)*room;});
    var yaw=Math.atan2(focus[0]-eye[0],eye[2]-focus[2]);
    var pitch=Math.atan2(focus[1]-eye[1],Math.hypot(eye[0]-focus[0],eye[2]-focus[2]));
    return {state:[...eye,yaw,pitch,0,0,0],player:{...rider,yaw:rider.bodyYaw,transport:vehicle.kind,showBody:true}};
  }
  function loopCabinView(vehicle,first,yawOffset,pitchOffset,clear){
    var p=vehicle.passenger,coach=vehicle.camera.car,sitting=p.seatBlend||0;
    var yaw=p.bodyYaw+yawOffset,pitch=pitchOffset,showBody=false;
    var eye=[p.x,p.y+1.64-.32*sitting,p.z];
    if(!first&&vehicle.phase==="seated"){
      // Ride the actual curved coach, not the tangent at the train centre.
      var focus=[p.x,p.y+1.04,p.z],seat=vehicle.camera.seat;
      var target=cabPoint(coach,[.09+.58*Math.sin(yawOffset),2.87+pitchOffset*.42,seat+Math.sign(seat)*2.38]);
      var room=clear(focus,target);
      if(room>.30){
        eye=focus.map((x,i)=>x+(target[i]-x)*room);
        yaw=Math.atan2(focus[0]-eye[0],eye[2]-focus[2]);
        pitch=Math.atan2(focus[1]-eye[1],Math.hypot(focus[0]-eye[0],focus[2]-eye[2]));
        showBody=true;
      }
    }
    return {state:[...eye,yaw,pitch,0,vehicle.speed||0,0],player:{...p,yaw:p.bodyYaw,transport:vehicle.kind,showBody}};
  }
  function loopFields(v){
    if(!v.aboard)return {};
    return {aboard:true,lineId:v.lineId,direction:v.direction,transferLineId:v.transferLineId,
      stationId:v.stationId,nextStationId:v.nextStationId,rideId:v.rideId,position:v.position,
      pose:v.pose,secondsToDeparture:v.secondsToDeparture};
  }
  function railPassengerView(vehicle,first,yawOffset,pitchOffset,clear){
    if(vehicle.aboard)return loopCabinView(vehicle,first,yawOffset,pitchOffset,clear);
    var rider=vehicle.passenger,train=vehicle.pose,seated=rider.seatBlend||0,coach=vehicle.camera;
    var eye=[rider.x,rider.y+1.64-.32*seated,rider.z];
    var yaw=rider.bodyYaw+yawOffset,pitch=pitchOffset,showBody=false;
    var width=coach.halfWidth,fromCentre=Math.abs(rider.z-train.z),inside=fromCentre<width-.12;
    if(!first&&(inside||fromCentre>width+.06)){
      var focus=[rider.x,rider.y+1.24-.28*seated,rider.z];
      var side=Math.sign(coach.doorX-coach.carX),look=Math.sin(yawOffset);
      var away=inside?train.z:coach.platformZ+train.doorSide*.65;
      var target=[rider.x+side*2.48+look*.64,rider.y+1.99+pitchOffset*.48,away+.68*look];
      if(inside)target[0]=clamp(target[0],coach.carX-8.8,coach.carX+8.8);
      var room=clear(focus,target);
      if(room>.32){
        eye=focus.map(function(value,i){return value+(target[i]-value)*room;});
        yaw=Math.atan2(focus[0]-eye[0],eye[2]-focus[2]);
        pitch=Math.atan2(focus[1]-eye[1],Math.hypot(eye[0]-focus[0],eye[2]-focus[2]));
        showBody=true;
      }
    }
    return {state:[...eye,yaw,pitch,0,vehicle.speed||0,0],player:{...rider,yaw:rider.bodyYaw,transport:vehicle.kind,showBody:showBody}};
  }
  function planePassengerView(vehicle,first,yawOffset,pitchOffset,clear){
    var rider=vehicle.passenger,plane=vehicle.pose,seat=Airport.SEAT,seated=vehicle.phase==="seated";
    var eye=[rider.x,rider.y+1.64-.32*rider.seatBlend,rider.z],yaw=rider.bodyYaw+yawOffset,pitch=pitchOffset,showBody=false;
    if(seated){
      eye=cabPoint(plane,[seat.x,seat.y+1.32,seat.z+.035]);
      yaw-=1.14;
      pitch-=plane.pitch*.44+.21;
      if(!first){
        var look=Math.sin(yawOffset),focus=cabPoint(plane,[seat.x,seat.y+1.04,seat.z]);
        var target=cabPoint(plane,[.11+look*.61,seat.y+1.91+pitchOffset*.24,seat.z+2.55]);
        var room=clear(focus,target);
        if(room>.30){
          eye=focus.map(function(value,i){return value+(target[i]-value)*room;});
          yaw=Math.atan2(focus[0]-eye[0],eye[2]-focus[2]);
          pitch=Math.atan2(focus[1]-eye[1],Math.hypot(focus[0]-eye[0],focus[2]-eye[2]));
          showBody=true;
        }
      }
    }
    return {state:[...eye,yaw,pitch,0,vehicle.speed||0,0],player:{...rider,yaw:rider.bodyYaw,transport:vehicle.kind,showBody:showBody}};
  }
  var passengerViews={ferry:passengerView,"ferry-drive":ferryCrewView,"water-bus-drive":waterBusView,"bus-ride":busPassengerView,"bus-drive":busCrewView,
    "train-ride":railPassengerView,"plane-ride":planePassengerView};
  function create(controllers,hooks) {
    var active=null,leaving=false,yawOffset=0,pitchOffset=0,clearZoom=null;
    var drivers=Object.values(controllers).filter(Boolean);
    var render=Object.assign({firstPerson:false},controllers);
    const clerk=hooks.riverClerk?.create(hooks);
    function resetCamera(){yawOffset=0;pitchOffset=0;clearZoom=null;}
    function find(player) {
      var best=null;
      for(var driver of drivers){
        var item=driver.candidate(player,hooks);
        if(item&&(!best||item.distance<best.item.distance))best={item:item,driver:driver};
      }
      return best;
    }
    function nearby(player){return active?null:find(player)?.item||null;}
    function status(player){return active?null:controllers.ferryDrive?.status(player,hooks)||controllers.ferry?.status(player,hooks)||
      controllers.waterBus?.status(player,hooks)||null;}
    function busStatus(player){return active?null:controllers.busDrive?.status(player)||controllers.busRide?.status(player,hooks)||null;}
    function railStatus(player){return active?null:controllers.trainRide?.status(player,hooks)||null;}
    function planeStatus(player){return active?null:controllers.planeRide?.status(player,hooks)||null;}
    function board(id,player){
      if(active)return false;
      var target=find(player);
      if(!target||target.item.id!==id||!target.driver.board(id,player,hooks))return false;
      active=target.driver;
      resetCamera();
      return true;
    }
    function leave(){
      if(!active)return false;
      var pose=active.leave(hooks);
      if(!pose)return false;
      if(pose==="pending"){
        leaving=true;
        return true;
      }
      active=null;
      resetCamera();
      return true;
    }
    function reset(){
      if(active)active.reset?.(hooks);
      clerk?.reset();
      render.riverClerk=null;
      active=null;
      leaving=false;
      resetCamera();
    }
    function current(){return active?.vehicle()||null;}
    function railAction(name){
      if(leaving||!active?.vehicle()?.aboard||!active.action?.(name))return false;
      resetCamera();return true;
    }
    function update(dt,flags){
      controllers.ferryDrive?.background(dt,hooks);
      controllers.waterBus?.background(dt,hooks);
      if(active)active.update(dt,flags,hooks,!!clerk);
      if(leaving&&!current())reset();
    }
    function frame(first,dt,turnX,turnY,screen){
      var vehicle=current();
      render.firstPerson=false;
      render.riverClerk=null;
      if(!vehicle)return null;
      var p=vehicle.pose,baseline=OVERVIEW[vehicle.kind]||OVERVIEW.car;
      var options=Object.assign({},baseline,vehicle.camera);
      var bodyYaw=Math.PI-(vehicle.cabPose||p).yaw;
      yawOffset=clamp(yawOffset+(turnX||0)*dt*1.45,-2.2,2.2);
      pitchOffset=clamp(pitchOffset+(turnY||0)*dt*1.15,-.58,.64);
      if(vehicle.passenger||vehicle.kind==="ferry-drive"||vehicle.kind==="water-bus-drive"){
        render.firstPerson=Boolean(first);
        var viewPassenger=passengerViews[vehicle.kind]||passengerView;
        var rider=viewPassenger(vehicle,first,yawOffset,pitchOffset,hooks.cameraClear);
        rider.vehicle={...loopFields(vehicle),id:vehicle.id,kind:vehicle.kind,label:vehicle.label,speed:vehicle.speed||0,
          detail:vehicle.detail,notice:vehicle.notice,canLeave:vehicle.canLeave,phase:vehicle.phase,
          stationName:vehicle.stationName,nextStation:vehicle.nextStation,secondsToDeparture:vehicle.secondsToDeparture,doors:vehicle.doors,
          flightPhase:vehicle.flightPhase,distanceToNext:vehicle.distanceToNext,blocked:vehicle.blocked};
        return rider;
      }
      var eye=cabPoint(vehicle.cabPose||p,options.eye),speed=vehicle.speed||0;
      var viewYaw=bodyYaw+clamp(yawOffset,-1,1);
      var view=[...eye,viewYaw,clamp(-((vehicle.cabPose||p).pitch||0)+pitchOffset+(options.look||0),-1,1),(p.roll||0)*(options.roll||0),speed,0];
      render.firstPerson=Boolean(first);
      if(first)clearZoom=null;
      else{
        viewYaw=bodyYaw+yawOffset;
        var anchor=options.followPoint?cabPoint(p,options.followPoint):[p.x,p.y+options.height*.43,p.z];
        var side=options.followSide||0,sin=Math.sin(viewYaw),cos=Math.cos(viewYaw);
        var follow=[anchor[0]-sin*options.distance+cos*side,
          anchor[1]+options.height+pitchOffset*options.distance*.78,anchor[2]+cos*options.distance+sin*side];
        var room=hooks.cameraClear(anchor,follow);
        clearZoom=clearZoom==null||room<clearZoom?room:clearZoom+(room-clearZoom)*(1-Math.exp(-dt*10));
        if(clearZoom>.28){
          var pitch=Math.atan2(anchor[1]-follow[1],Math.hypot(options.distance,side));
          if(side)viewYaw=Math.atan2(anchor[0]-follow[0],follow[2]-anchor[2]);
          view=anchor.map(function(value,i){return value+(follow[i]-value)*clearZoom;}).concat(viewYaw,pitch,0,speed,0);
        }else render.firstPerson=true;
      }
      const visit=vehicle.boundary&&clerk?.frame(vehicle,screen||{seconds:dt});
      if(visit){
        render.firstPerson=false;
        render.riverClerk=visit.draw;
        view=visit.state;
      }
      return {state:view,player:{x:p.x,y:p.y,z:p.z,yaw:bodyYaw,speed:speed,mode:vehicle.kind==="cycle"?"cycle":"drive",transport:vehicle.kind},
        vehicle:{...loopFields(vehicle),id:vehicle.id,kind:vehicle.kind,label:vehicle.label,speed:speed,
          ...(visit?{riverClerk:visit.cue}:{}),
          detail:vehicle.detail||"",notice:vehicle.notice||"",canLeave:vehicle.canLeave,boundary:vehicle.boundary===true,
          phase:vehicle.phase,station:vehicle.station,stationName:vehicle.stationName,nextStation:vehicle.nextStation,doors:vehicle.doors,
          distanceToNext:vehicle.distanceToNext,canReverse:vehicle.canReverse,blocked:vehicle.blocked||false}};
    }
    return Object.freeze({nearby:nearby,status:status,busStatus:busStatus,railStatus:railStatus,planeStatus:planeStatus,
      board:board,leave:leave,reset:reset,update:update,current:current,frame:frame,render:render,railAction:railAction});
  }
  return Object.freeze({create:create});
});
