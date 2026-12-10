/* Gate A2 owns the timetable of the same aircraft that riders board. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-airport"):root.CityShuttleAirport,
    node?require("./city-shuttle-transit"):root.CityShuttleTransit);
  if(node)module.exports=api;
  if(root)root.CityShuttlePlaneRide=api;
})(typeof window!=="undefined"?window:globalThis,function(Airport,Transit){
  "use strict";
  var GATE=Airport.GATE,STAND=Airport.STAND,SEAT=Airport.SEAT,LANDING=Airport.LANDING;
  var ID="west-bay-wb27",KIND="plane-ride",LABEL="WB27 西湾观景航班",PARK=88,PACE=1.56,RISING=.67,SITTING=.68;
  var STAGES=Object.freeze({closing:"关门并收回登机桥",pushback:"推出机位","taxi-out":"滑向跑道","line-up":"等待起飞",
    takeoff:"起飞滑跑",climb:"离地爬升",scenic:"绕西湾巡航",approach:"返航进近",rollout:"落地滑跑",
    "taxi-in":"滑回航站楼","turn-in":"转入 A2 机位",docking:"对接登机桥"});

  function ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
  function look(ride,target,dt){
    var error=target-ride.yaw;
    ride.yaw+=Math.atan2(Math.sin(error),Math.cos(error))*(1-Math.exp(-13*dt));
  }
  function standPoint(x,z,hooks){
    var y=hooks.ground(x,z,GATE.deck+.46,.82);
    if(!Number.isFinite(y)||Math.abs(y-GATE.deck)>.25)return null;
    if([.48,1.05,1.53].some(function(sample){return !hooks.clear(x,y+sample,z,.26);}))return null;
    return [x,y,z];
  }
  function cabinDoor(landing){
    var atDoor=[STAND.x+GATE.doorX,STAND.y+SEAT.y,GATE.z];
    return [landing,[GATE.fixedEnd,GATE.deck,GATE.z],atDoor,
      Airport.point(STAND,[.10,SEAT.y,GATE.doorZ]),
      Airport.point(STAND,[.10,SEAT.y,SEAT.z+SEAT.front]),
      Airport.point(STAND,[SEAT.x,SEAT.y,SEAT.z+SEAT.front])];
  }
  function seatPoint(pose,blend){return Airport.point(pose,[SEAT.x,SEAT.y,SEAT.z+SEAT.front*(1-blend)]);}
  function move(ride,dt){
    var budget=PACE*dt,spent=0,heading=ride.yaw;
    for(;budget>1e-7&&ride.motion.index<ride.motion.points.length;){
      var to=ride.motion.points[ride.motion.index];
      var dx=to[0]-ride.feet[0],dy=to[1]-ride.feet[1],dz=to[2]-ride.feet[2],length=Math.hypot(dx,dy,dz);
      if(length<1e-6){ride.motion.index++;continue;}
      var distance=Math.min(budget,length),fraction=distance/length;
      ride.feet=[ride.feet[0]+dx*fraction,ride.feet[1]+dy*fraction,ride.feet[2]+dz*fraction];
      if(Math.hypot(dx,dz)>.01)heading=Math.atan2(dx,-dz);
      budget-=distance;spent+=distance;
      if(fraction>=1)ride.motion.index++;
    }
    ride.speed=spent/dt;ride.travel+=spent;
    look(ride,heading,dt);
    return ride.motion.index===ride.motion.points.length;
  }

  function create(trainer){
    var departAt=PARK,start=null,ride=null;
    function display(time){
      if(start!==null&&time-start>=Transit.SCENIC_DURATION){
        start=null;departAt=time+PARK;
        if(ride)ride.arrived=true;
      }
      var canDepart=(!ride||ride.phase==="seated"&&!ride.arrived)&&!trainer?.display().occupied;
      if(start===null&&time>=departAt&&canDepart)start=time;
      var flight=start!==null?Transit.scenicFlight(time-start):{pose:STAND,phase:"parked",door:1,bridge:1};
      return {...flight,id:ID,riding:!!ride,seconds:start===null?Math.max(0,departAt-time):null,
        returnIn:start===null?null:Math.max(0,Transit.SCENIC_DURATION-(time-start))};
    }
    function runwayAvailable(time){return display(time).phase==="parked";}
    function entry(player,hooks){
      if(!player||ride||![player.x,player.y,player.z].every(Number.isFinite))return null;
      var range=Math.hypot(player.x-LANDING.x,player.z-LANDING.z);
      if(range>1.52||player.x<GATE.fixedEnd+.31||Math.abs(player.y-GATE.deck)>.27)return null;
      if(display(hooks.time()).phase!=="parked")return null;
      var first=standPoint(player.x,player.z,hooks),landing=standPoint(LANDING.x,LANDING.z,hooks);
      if(!first||!landing)return null;
      for(var step=1;step<5;step++)if(!standPoint(first[0]+(landing[0]-first[0])*step/5,first[2]+(landing[2]-first[2])*step/5,hooks))return null;
      return {first:first,landing:landing,range:range};
    }
    function candidate(player,hooks){
      var target=entry(player,hooks);
      if(!target)return null;
      return {id:ID,kind:KIND,label:"搭乘 "+LABEL,distance:target.range,
        position:{x:target.landing[0],y:target.landing[1],z:target.landing[2]}};
    }
    function startWalk(phase,points){
      ride.phase=phase;ride.speed=0;ride.rise=0;ride.sit=0;
      ride.motion={points:points,index:0};
    }
    function board(id,player,hooks){
      if(id!==ID)return false;
      var target=entry(player,hooks);
      if(!target)return false;
      ride={hooks:hooks,feet:target.first,yaw:player.yaw||0,travel:0,blend:0,arrived:false,notice:""};
      startWalk("boarding",cabinDoor(target.landing));
      return true;
    }
    function leave(hooks){
      if(ride?.phase!=="seated"||!ride.arrived||display(hooks.time()).door!==1)return null;
      var landing=standPoint(LANDING.x,LANDING.z,hooks);
      if(!landing)return null;
      ride.feet=seatPoint(STAND,1);
      startWalk("leaving",cabinDoor(landing).reverse());
      return "pending";
    }
    function reset(){
      if(!ride)return false;
      if(start===null)departAt=ride.hooks.time()+PARK;
      ride=null;
      return true;
    }
    function update(dt,flags,hooks){
      if(!ride||!(dt>0))return;
      var now=hooks.time();
      display(now);
      if(ride.phase==="seated")return;
      if(ride.phase==="leaving"&&ride.rise<RISING){
        ride.rise+=dt;ride.blend=1-ease(ride.rise/RISING);
        ride.feet=seatPoint(STAND,ride.blend);
        return;
      }
      if(ride.motion){
        if(!move(ride,dt))return;
        ride.motion=null;
        if(ride.phase==="leaving"){
          var at=standPoint(ride.feet[0],ride.feet[2],hooks);
          if(at&&hooks.placePlayer({x:at[0],y:at[1],z:at[2],yaw:Math.PI/2,pitch:-.06})){reset();return;}
          ride.notice="通道落脚处被挡住，正在返回座位";
          startWalk("boarding",cabinDoor(ride.feet));
          return;
        }
      }
      ride.sit+=dt;ride.blend=ease(ride.sit/SITTING);ride.feet=seatPoint(STAND,ride.blend);
      look(ride,Math.PI,dt);
      if(ride.blend<1)return;
      ride.phase="seated";ride.speed=0;ride.notice="";
      if(!ride.arrived)departAt=now+5.5;
    }
    function vehicle(){
      if(!ride)return null;
      var flight=display(ride.hooks.time()),pose=flight.pose,seated=ride.phase==="seated";
      var feet=seated?seatPoint(pose,1):ride.feet;
      var canLeave=seated&&ride.arrived&&flight.door===1&&!!standPoint(LANDING.x,LANDING.z,ride.hooks);
      var status=ride.phase==="boarding"?"正在登机入座":ride.phase==="leaving"?"正沿登机桥下机":ride.arrived?
        "A2 机位 · 可下机":STAGES[flight.phase]||(flight.seconds>0?"预计 "+Math.ceil(flight.seconds)+" 秒后关门":"等待跑道");
      return {id:ID,kind:KIND,label:LABEL,pose:pose,speed:pose.speed,phase:ride.phase,doors:flight.door===1,
        detail:status,notice:ride.notice,canLeave:canLeave,flightPhase:flight.phase,stationName:canLeave?"西湾空港 A2":null,
        passenger:{x:feet[0],y:feet[1],z:feet[2],pitch:seated?pose.pitch:0,bodyYaw:seated?Math.PI-pose.yaw:ride.yaw,
          mode:seated?"ride":ride.speed>.05?"walk":"wait",speed:ride.speed,travel:ride.travel,seatBlend:ride.blend}};
    }
    function status(player,hooks){
      if(!player||player.y>12||Math.abs(player.z-GATE.z)>7||player.x<GATE.fixedEnd-1||player.x>Airport.SPAWN.x+6)return null;
      var flight=display(hooks.time());
      if(flight.phase==="parked")return {label:"登机口 A2 · "+LABEL,detail:"沿登机廊桥到机舱入口"};
      var eta=Math.ceil(flight.returnIn);
      return {label:"登机口 A2 · "+LABEL,detail:"约 "+eta+" 秒后回到登机口"};
    }

    return Object.freeze({candidate:candidate,board:board,leave:leave,update:update,reset:reset,vehicle:vehicle,
      display:display,runwayAvailable:runwayAvailable,status:status});
  }
  return Object.freeze({create:create,ID:ID});
});
