/* Walk through a platform door, then ride the same train as the city timetable. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-transit"):root.CityShuttleTransit);
  if(node)module.exports=api;
  if(root)root.CityShuttleTrainRide=api;
})(typeof window!=="undefined"?window:globalThis,function(Transit){
  "use strict";
  var RAIL=Transit.RAIL,STATIONS=Transit.STATIONS,TRACKS=[0,1];
  var KIND="train-ride",LABEL="搭乘北城地铁",WALK=1.55,SIT=.72,RISE=.64;
  var SEAT_FRONT=.47,SEAT_CENTRE=.80,REACH=1.64;

  function stationById(id){return STATIONS.find(function(station){return station.id===id;})||null;}
  function platformSide(track){return track===0?"北侧 1 站台":"南侧 2 站台";}
  function open(train){return train.station&&train.speed<.02&&train.open===1&&train.fullyOpenFor>=.20;}
  function smooth(value){var t=Math.min(1,Math.max(0,value));return t*t*(3-2*t);}
  function platformY(x,z,hooks){
    var y=hooks.ground(x,z,RAIL.platformY+.31,.60);
    if(!Number.isFinite(y)||Math.abs(y-RAIL.platformY)>.08)return null;
    if([.49,1.01,1.52].some(function(height){return !hooks.clear(x,y+height,z,.26);}))return null;
    return y;
  }
  function platformPath(start,end,hooks){
    var steps=Math.ceil(Math.hypot(start[0]-end[0],start[1]-end[1])/.24);
    for(var i=0;i<=steps;i++){
      var s=steps?i/steps:0;
      if(platformY(start[0]+(end[0]-start[0])*s,start[1]+(end[1]-start[1])*s,hooks)===null)return false;
    }
    return true;
  }
  function doorway(train,bay){
    var side=train.doorSide,x=train.x+bay.door;
    var steps=[
      [x,RAIL.z+side*(RAIL.platformHalf-.83)],
      [x,train.z-side*(RAIL.carHalfWidth+.03)],
      [x,train.z],
      [train.x+bay.centre+bay.seat,train.z],
      [train.x+bay.centre+bay.seat,train.z+side*SEAT_FRONT]
    ];
    return steps;
  }
  function walkingPath(points){
    var legs=[],length=0;
    for(var i=1;i<points.length;i++){
      var from=points[i-1],to=points[i],dx=to[0]-from[0],dz=to[1]-from[1],distance=Math.hypot(dx,dz);
      if(distance<.001)continue;
      legs.push({from:from,dx:dx,dz:dz,distance:distance,start:length});
      length+=distance;
    }
    return {length:length,legs:legs};
  }
  function stepOn(ride,distance,dt){
    var legs=ride.path.legs,leg=legs.find(function(item){return distance<item.start+item.distance;})||legs[legs.length-1];
    var s=Math.min(1,(distance-leg.start)/leg.distance);
    ride.feet[0]=leg.from[0]+s*leg.dx;
    ride.feet[1]=leg.from[1]+s*leg.dz;
    face(ride,Math.atan2(leg.dx,-leg.dz),dt);
  }
  function face(ride,target,dt){
    var delta=target-ride.bodyYaw;
    ride.bodyYaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-14*dt));
  }
  function seatYaw(train){return train.doorSide<0?Math.PI:0;}
  function sitAt(train,bay,blend){return [train.x+bay.centre+bay.seat,train.z+train.doorSide*(SEAT_FRONT+(SEAT_CENTRE-SEAT_FRONT)*blend)];}

  function create(rail){
    if(rail.passengers)return rail.passengers({walkingPath,stepOn,smooth});
    var ride=null;
    function entry(player,hooks){
      if(ride||!player||![player.x,player.y,player.z].every(Number.isFinite)||
        Math.abs(player.y-RAIL.platformY)>.22||Math.abs(player.z-RAIL.z)>RAIL.platformHalf-.29)return null;
      var now=hooks.time(),start=[player.x,player.z],best=null;
      for(var track of TRACKS){
        var train=rail.pose(track,now);
        if(!open(train))continue;
        for(var bay of RAIL.passengerBays){
          var points=doorway(train,bay),landing=points[0],distance=Math.hypot(start[0]-landing[0],start[1]-landing[1]);
          if(distance>REACH||best&&distance>=best.distance||!platformPath(start,landing,hooks))continue;
          best={track:track,bay:bay,distance:distance,station:stationById(train.station),points:points,landing:landing};
        }
      }
      return best;
    }
    function passengerId(track){return "metro-"+track;}
    function candidate(player,hooks){
      var found=entry(player,hooks);
      if(!found)return null;
      return {id:passengerId(found.track),kind:KIND,label:LABEL+" · "+found.station.name,distance:found.distance,
        position:{x:found.landing[0],y:RAIL.platformY,z:found.landing[1]}};
    }
    function startMotion(phase,points){
      ride.phase=phase;
      ride.points=points;
      ride.path=walkingPath(points);
      ride.elapsed=0;
      ride.distance=0;
      ride.speed=0;
    }
    function board(id,player,hooks){
      var found=entry(player,hooks);
      if(!found||id!==passengerId(found.track)||!rail.holdDoors(found.track,hooks.time()))return false;
      ride={track:found.track,bay:found.bay,feet:[player.x,player.z],bodyYaw:player.yaw||0,travel:0,blend:0,
        notice:"",hooks:hooks};
      startMotion("boarding",[[player.x,player.z],...found.points]);
      return true;
    }
    function landingFor(train,hooks){
      if(!open(train))return null;
      var point=doorway(train,ride.bay)[0];
      return platformY(point[0],point[1],hooks)===null?null:point;
    }
    function leave(hooks){
      if(ride?.phase!=="seated")return null;
      var time=hooks.time(),train=rail.pose(ride.track,time);
      if(!landingFor(train,hooks)||!rail.holdDoors(ride.track,time))return null;
      ride.notice="";
      ride.feet=sitAt(train,ride.bay,1);
      startMotion("leaving",doorway(train,ride.bay).reverse());
      return "pending";
    }
    function reset(){
      if(!ride)return false;
      rail.releaseDoors(ride.track,ride.hooks.time());
      ride=null;
      return true;
    }
    function update(dt,flags,hooks){
      if(!ride||!(dt>0))return;
      var time=hooks.time(),train=rail.pose(ride.track,time);
      if(ride.phase==="seated"){
        if(open(train))ride.notice="";
        return;
      }
      ride.elapsed+=dt;
      var leaving=ride.phase==="leaving";
      if(leaving&&ride.elapsed<RISE){
        ride.blend=1-smooth(ride.elapsed/RISE);
        ride.feet=sitAt(train,ride.bay,ride.blend);
        return;
      }
      ride.blend=0;
      var walking=Math.max(0,ride.elapsed-(leaving?RISE:0));
      var distance=Math.min(ride.path.length,walking*WALK),moved=distance-ride.distance;
      ride.distance=distance;
      ride.travel+=moved;
      ride.speed=moved/dt;
      if(moved>0)stepOn(ride,distance,dt);
      if(distance<ride.path.length)return;
      if(leaving){
        var [x,z]=ride.feet,y=platformY(x,z,hooks),yaw=ride.track===0?Math.PI:0;
        if(y!==null&&hooks.placePlayer({x:x,y:y,z:z,yaw:yaw,pitch:-.07})){reset();return;}
        ride.notice="站台落脚处被挡住，正在返回座位";
        startMotion("boarding",ride.points.slice().reverse());
        return;
      }
      ride.blend=smooth((walking-ride.path.length/WALK)/SIT);
      ride.feet=sitAt(train,ride.bay,ride.blend);
      face(ride,seatYaw(train),dt);
      if(ride.blend<1)return;
      ride.phase="seated";
      ride.bodyYaw=seatYaw(train);
      ride.notice="";
      rail.releaseDoors(ride.track,time);
    }
    function vehicle(){
      if(!ride)return null;
      var train=rail.pose(ride.track,ride.hooks.time()),station=stationById(train.station);
      var next=Transit.railNextStation(train.x,train.serviceDirection??train.direction);
      var seated=ride.phase==="seated",feet=seated?sitAt(train,ride.bay,1):ride.feet;
      var canLeave=seated&&!!landingFor(train,ride.hooks);
      var doorStatus=train.open===1?(open(train)?"车门已开":"即将关门"):train.open>0?"车门正在开关":"停站等候";
      var detail=ride.phase==="boarding"?"正在进车厢入座":ride.phase==="leaving"?"正在从同一扇门下车":
        station?doorStatus:"列车行驶中";
      return {id:passengerId(ride.track),kind:KIND,label:LABEL,pose:train,speed:train.speed,
        phase:ride.phase,detail:detail,notice:ride.notice,doors:train.open===1,canLeave:canLeave,
        stationName:station?.name,nextStation:next?.name,secondsToDeparture:train.secondsToDeparture,
        passenger:{x:feet[0],y:RAIL.platformY,z:feet[1],bodyYaw:ride.bodyYaw,mode:seated?"ride":ride.speed>.05?"walk":"wait",
          speed:seated?0:ride.speed,travel:ride.travel,seatBlend:ride.blend},
        camera:{carX:train.x+ride.bay.centre,doorX:train.x+ride.bay.door,platformZ:RAIL.z,halfWidth:RAIL.carHalfWidth}};
    }
    function status(player,hooks){
      if(!player||Math.abs(player.y-RAIL.platformY)>.21||Math.abs(player.z-RAIL.z)>RAIL.platformHalf)return null;
      var station=STATIONS.find(function(stop){return player.x>=stop.x-82&&player.x<=stop.x+82;});
      if(!station)return null;
      if(player.x>station.x+55)return {label:station.name,detail:"沿楼梯口侧廊走到中间车厢候车区"};
      var now=hooks.time(),soon=null;
      for(var track of TRACKS){
        var train=rail.pose(track,now),side=platformSide(track);
        if(train.station===station.id&&!train.manual){
          var detail=open(train)?"车门已开":"列车停靠";
          var toward=Transit.railNextStation(train.x,train.serviceDirection??train.direction);
          return {label:station.name,detail:side+" · "+detail+(toward?" · 下一站 "+toward.name:"")};
        }
        var seconds=rail.arrival(track,now,station.id);
        if(seconds!==null&&(!soon||seconds<soon.seconds))soon={seconds:seconds,side:side};
      }
      return {label:station.name,detail:soon?soon.side+" · 下一班约 "+Math.ceil(soon.seconds)+" 秒到站":"请在中间车厢候车区等候"};
    }
    return Object.freeze({candidate:candidate,board:board,leave:leave,update:update,vehicle:vehicle,reset:reset,status:status});
  }
  return Object.freeze({create:create});
});
