/* A real passenger service on the wetland road circuit. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-flower-bus.js"):root.CityShuttleFlowerBus,
    node?require("./city-shuttle-waterfront-bus-sites.js"):root.CityShuttleWaterfrontBusSites,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleWaterfrontBus=api;
})(typeof window!=="undefined"?window:globalThis,function(Bus,Sites,Actors){
  "use strict";
  var profiles=[Actors.PROFILES[8],Actors.PROFILES[16]];
  var DWELL=8.5;
  function waitingPoint(stop){return Bus.platformPoint(stop,3.28,stop.frontage);}
  function position(p){return {x:p[0],y:p[1],z:p[2],yaw:Math.PI};}
  function progress(time,duration){var t=Math.min(time/duration,1);return t*t*(3-2*t);}
  function Controller(vehicles){
    this.vehicles=vehicles.filter(function(v){return v.spec.boardable&&v.route.id===Sites.ROUTE;});
    this.riders=Sites.STOPS.map(function(stop,index){
      return {id:Sites.ID+"-regular-"+index,stop:stop,next:Sites.STOPS[(index+1)%Sites.STOPS.length],
        pose:position(waitingPoint(stop)),state:"queue",bus:null,seat:0,speed:0,travel:0,elapsed:0,profile:profiles[index]};
    });
  }
  function stepRider(rider,dt,ground,poses){
    rider.speed=0;
    rider.elapsed+=dt;
    if(rider.plan){
      if(!Bus.advanceRider(rider,dt,ground))return;
      rider.plan=null;rider.elapsed=0;
      if(rider.state==="board")rider.state="sit";
      else if(rider.state==="exit"){
        rider.bus=null;rider.stop=rider.next;
        rider.next=Sites.STOPS[(Sites.STOPS.indexOf(rider.stop)+1)%Sites.STOPS.length];
        delete rider.pose.pitch;
        Bus.startMotion(rider,"leave",[waitingPoint(rider.stop)],1.02);
      }else rider.state="rest";
      return;
    }
    var pose=poses.get(rider.bus);
    if(rider.state==="sit"){
      var seated=progress(rider.elapsed,.62);
      Bus.mergeState(rider,seated,pose,dt);
      if(seated===1)rider.state="ride";
    }else if(rider.state==="ride")Bus.mergeState(rider,1,pose,dt);
    else if(rider.state==="rise"){
      var standing=progress(rider.elapsed,.64);
      Bus.mergeState(rider,1-standing,pose,dt);
      if(standing===1){
        delete rider.pose.seatBlend;
        Bus.startMotion(rider,"exit",Bus.doorPath(rider.next,pose,rider.seat).reverse(),1.17);
      }
    }else if(rider.state==="rest"&&rider.elapsed>24)rider.state="queue";
  }
  Controller.prototype.update=function(dt,ground){
    var poses=new Map();
    for(var rider of this.riders){
      if(rider.bus&&!poses.has(rider.bus))poses.set(rider.bus,Bus.vehiclePose(rider.bus,ground));
      stepRider(rider,dt,ground,poses);
    }
    for(var bus of this.vehicles){
      if(!Bus.advanceEntrance(bus,dt)||bus.service.playerCrossing)continue;
      var stop=bus.service.stop,aboard=this.riders.find(function(person){return person.bus===bus;});
      if(aboard&&aboard.state!=="ride")continue;
      if(aboard?.next.id===stop.id){
        aboard.state="rise";aboard.elapsed=0;
        continue;
      }
      var waiting=this.riders.find(function(person){return !person.bus&&person.state==="queue"&&person.stop.id===stop.id;});
      if(!aboard&&waiting){
        var pose=Bus.vehiclePose(bus,ground),path=Bus.doorPath(stop,pose,waiting.seat);
        path.push(Bus.seatPoint(pose,waiting.seat,.38));
        waiting.bus=bus;
        Bus.startMotion(waiting,"board",path,1.17);
      }else if(bus.service.elapsed>=DWELL)bus.service.closing=dt;
    }
  };
  Controller.prototype.draw=function(b,camera,inView,time){
    var visible=0;
    for(var rider of this.riders){
      var p=rider.pose,range=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
      if(range>95||!inView(p,2,95))continue;
      var mode=rider.speed>.035?"walk":rider.state==="ride"?"sit":rider.pose.seatBlend?"exit":"wait";
      Actors.drawPerson(b,rider.id,p,rider.profile,mode,time,rider.speed,range,rider.travel);
      visible++;
    }
    return visible;
  };
  return Object.freeze({Controller:Controller});
});
