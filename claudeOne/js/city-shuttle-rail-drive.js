/* Lease the existing rail service between boarding and a station handoff. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-transit.js"):root.CityShuttleTransit);
  if(node)module.exports=api;
  if(root)root.CityShuttleRailDrive=api;
})(typeof window!=="undefined"?window:globalThis,function(Transit){
  "use strict";

  var RAIL=Transit.RAIL,STATIONS=Transit.STATIONS,TRACKS=[0,1];
  var THROTTLE=1,BRAKE=2,HARD_BRAKE=32,DOOR=64,REVERSE=256;
  var POWER=1.23,GUIDED_BRAKE=1.62,COAST=.32,DOOR_SPEED=.92;
  var DOOR_REACH=1.62,BERTH_EPSILON=.001;

  function stationById(id){return STATIONS.find(function(station){return station.id===id;})||null;}
  function isTerminal(station){return station===STATIONS[0]||station===STATIONS[STATIONS.length-1];}
  var nextStop=Transit.railNextStation;
  function trackId(track){return "metro-"+track;}
  function platformZ(track){return RAIL.z+(track===0?-1:1)*(RAIL.platformHalf-.92);}
  function approach(value,target,change){return value<target?Math.min(target,value+change):Math.max(target,value-change);}

  function support(x,z,hooks){
    if(hooks?.ground){
      var y=hooks.ground(x,z,RAIL.platformY+.40,1);
      if(!Number.isFinite(y)||Math.abs(y-RAIL.platformY)>.085)return null;
    }
    if(hooks?.clear&&(!hooks.clear(x,RAIL.platformY+.88,z,.40)||!hooks.clear(x,RAIL.platformY+1.53,z,.36)))return null;
    return {x:x,y:RAIL.platformY+1.64,z:z};
  }

  function drivePose(train,manual){
    return {x:train.x,y:train.y,z:train.z,yaw:Math.PI/2,doorSide:train.doorSide,
      speed:train.speed,direction:train.direction,station:train.station?.id||null,open:train.open,
      braking:train.braking,manual:manual};
  }

  function advance(train,dt,flags,automatic){
    var wantsPower=automatic?!train.station:!!(flags&THROTTLE)&&!(flags&(BRAKE|HARD_BRAKE));
    var pressed=flags&~train.flags;
    train.flags=flags;
    if(!automatic){
      if(!(flags&THROTTLE))train.departLatch=false;
      if(train.station&&isTerminal(train.station)&&pressed&REVERSE){
        train.direction*=-1;
        train.departLatch=!!(flags&THROTTLE);
      }
      if(train.station&&pressed&DOOR){
        train.wantedOpen=!train.wantedOpen;
        if(flags&THROTTLE)train.departLatch=true;
      }
      wantsPower=wantsPower&&!train.departLatch;
    }
    var stop=nextStop(train.x,train.direction);
    if(train.station){
      if(automatic)train.wantedOpen=true;
      else if(wantsPower&&stop)train.wantedOpen=false;
      train.open=approach(train.open,train.wantedOpen?1:0,dt*DOOR_SPEED);
    }
    if(!stop||train.open>0){train.braking=false;return;}

    var remaining=(stop.x-train.x)*train.direction;
    var permitted=Math.min(RAIL.maxSpeed,Math.sqrt(2*GUIDED_BRAKE*remaining));
    var speed=train.speed;
    var command=wantsPower?permitted:0;
    var slow=flags&HARD_BRAKE?2.62:flags&BRAKE?1.73:wantsPower?GUIDED_BRAKE:COAST;
    var rate=command>speed?POWER:slow;
    train.speed=approach(speed,command,dt*rate);
    train.braking=train.speed<speed-.00001;
    var distance=(speed+train.speed)*.5*dt;
    if(distance<.000001)return;
    if(distance>=remaining-BERTH_EPSILON){
      train.x=stop.x;
      train.speed=0;
      train.station=stop;
      train.open=0;
      train.wantedOpen=true;
      train.departLatch=true;
      return;
    }
    train.x+=distance*train.direction;
    train.station=null;
  }

  function create(world,fleet){
    // Playable scenes use the connected network. The authored trailer and
    // existing isolated cab lessons still have their historical timetable.
    if(fleet)return fleet.create(RAIL,approach);
    var active=null,offsets=[0,0],returning=[null,null],boardingHold=[null,null];

    function timeOf(hooks){
      var time=hooks?.time?.()??world?.time??0;
      return Number.isFinite(time)?time:0;
    }

    function resume(train,time){
      var scheduled=Transit.railResumeTime(train.track,train.station.id,train.direction);
      offsets[train.track]=scheduled-time;
      returning[train.track]=null;
    }

    function pose(track,time){
      if(active?.track===track)return drivePose(active,true);
      var transfer=returning[track];
      if(transfer){
        var train=transfer.train,delta=time-transfer.time;
        // Normally this is one render step. A world-clock skip still runs the same approach.
        while(delta>1e-6){
          var dt=Math.min(delta,.10);
          advance(train,dt,0,true);
          transfer.time+=dt;
          delta-=dt;
          if(train.station&&train.open===1){resume(train,transfer.time);break;}
        }
        if(returning[track])return drivePose(train,false);
      }
      return Transit.railPose((boardingHold[track]??time)+offsets[track],track);
    }

    function arrival(track,time,station){
      if(active?.track===track||returning[track]||boardingHold[track]!==null)return null;
      return Transit.railArrival(time+offsets[track],track,station);
    }

    function holdDoors(track,time){
      if(active?.track===track||returning[track]||boardingHold[track]!==null)return false;
      var train=pose(track,time);
      if(!train.station||train.open<1||train.fullyOpenFor<.20)return false;
      boardingHold[track]=time;
      return true;
    }

    function releaseDoors(track,time){
      var started=boardingHold[track];
      if(started===null)return;
      offsets[track]-=Math.max(0,time-started);
      boardingHold[track]=null;
    }

    function findBoarding(player,hooks){
      if(active||!player||![player.x,player.y,player.z].every(Number.isFinite)||
        Math.abs(player.y-RAIL.platformY)>.23||Math.abs(player.z-RAIL.z)>RAIL.platformHalf-.25)return null;
      if(!support(player.x,player.z,hooks))return null;
      var time=timeOf(hooks),best=null;
      for(var track of TRACKS){
        if(boardingHold[track]!==null)continue;
        var train=pose(track,time),station=stationById(train.station);
        if(!station||train.speed>.02||train.open<.94)continue;
        var z=platformZ(track);
        for(var offset of RAIL.crewDoors){
          var distance=Math.hypot(player.x-train.x-offset,player.z-z);
          if(distance<=DOOR_REACH&&(!best||distance<best.distance))best={track:track,train:train,station:station,distance:distance};
        }
      }
      return best;
    }

    function candidate(player,hooks){
      var found=findBoarding(player,hooks);
      return found?{id:trackId(found.track),label:"驾驶地铁 · "+found.station.name,distance:found.distance}:null;
    }

    function vehicle(){
      if(!active)return null;
      var train=active,stop=train.station,next=nextStop(train.x,train.direction);
      var yaw=train.direction*Math.PI/2;
      return {id:trackId(train.track),kind:"train",label:"北城地铁",pose:{x:train.x,y:train.y,z:train.z,yaw:yaw},
        speed:train.speed,braking:train.braking,direction:train.direction,doors:train.open===1,doorOpen:train.open,
        station:stop?.id||null,stationName:stop?.name||null,nextStation:next?.name||null,
        distanceToNext:next?Math.abs(next.x-train.x):null,canLeave:!!stop&&train.open===1,
        canReverse:!!stop&&isTerminal(stop),maxSpeed:RAIL.maxSpeed,
        camera:{eye:[-.50,2.23,RAIL.end-1.76],followPoint:[0,1.7,29],distance:22,height:6,look:-.09}};
    }

    function board(id,player,hooks){
      var found=findBoarding(player,hooks);
      if(!found||id!==trackId(found.track))return null;
      active=Object.assign({},found.train,{track:found.track,station:found.station,wantedOpen:true,departLatch:true,flags:0});
      returning[found.track]=null;
      return vehicle();
    }

    function update(dt,flags){
      if(active&&Number.isFinite(dt)&&dt>0)advance(active,Math.min(.12,dt),flags|0,false);
      return vehicle();
    }

    function leave(hooks){
      if(!active?.station||active.speed>.02||active.open<1)return null;
      var z=platformZ(active.track),front=active.direction*(RAIL.end-2);
      var doors=RAIL.doors.slice().sort(function(a,b){return Math.abs(a-front)-Math.abs(b-front);});
      for(var offset of doors){
        var spawn=support(active.x+offset,z,hooks);
        if(!spawn)continue;
        spawn.yaw=active.track===0?Math.PI:0;
        spawn.pitch=0;
        if(hooks?.placePlayer&&!hooks.placePlayer(spawn))return null;
        resume(active,timeOf(hooks));
        active=null;
        return spawn;
      }
      return null;
    }

    function reset(hooks){
      if(!active)return false;
      var time=timeOf(hooks);
      if(active.station&&active.open===1)resume(active,time);
      else returning[active.track]={train:active,time:time};
      active=null;
      return true;
    }

    return Object.freeze({candidate:candidate,board:board,update:update,vehicle:vehicle,
      leave:leave,reset:reset,pose:pose,arrival:arrival,holdDoors:holdDoors,releaseDoors:releaseDoors});
  }

  return Object.freeze({create:create});
});
