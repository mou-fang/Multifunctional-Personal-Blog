/* Helm and gangway controls for the live River 07 crossing. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-ferry-sites"):root.CityShuttleFerrySites,
    node?require("./city-shuttle-ferry"):root.CityShuttleFerry,
    node?require("./city-shuttle-ferry-ride"):root.CityShuttleFerryRide,
    node?require("./city-shuttle-transit"):root.CityShuttleTransit);
  if(node)module.exports=api;
  if(root)root.CityShuttleFerryDrive=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Ferry,Ride,Transit){
  "use strict";

  var ID=Sites.ID+"-drive",LABEL="榕桥过江小轮",X=Sites.X,DECK=Sites.DECK;
  var NORTH=Sites.NORTH,SOUTH=Sites.SOUTH,HALF=Ferry.HALF;
  var FLAGS={forward:1,reverse:2,left:4,right:8,brake:32,operate:64};
  var MAX_DOCK=37,DISTANCE_ACROSS=SOUTH.berth-NORTH.berth;
  var BOW=5.9,SHIP=[[0,HALF-.13],[0,.66-HALF],[-2.54,BOW],[2.54,BOW],
    [-2.54,-BOW],[2.54,-BOW],[-2.62,0],[2.62,0]];
  var WATERBUS_LIMIT=20.3,WATERBUS_OVERLAP=14.35;

  function limit(n,min,max){return Math.max(min,Math.min(max,n));}
  function lerp(a,b,t){return a+(b-a)*t;}
  function ease(t){var u=limit(t,0,1);return u*u*(3-2*u);}
  function stepTo(a,b,amount){return a+limit(b-a,-amount,amount);}
  function speedOf(m){return Math.abs(m.speed);}
  function portAt(bank){return Sites.PASSENGER_PORTS.find(function(port){return port.bank===bank;});}

  function crewLine(service,port,land,dir){
    var ramp=Ride.berth(service,port);
    if(!ramp)return null;
    var boat=service.boat,station=Ferry.HELMS[dir],x=boat.x+Math.sign(station.x)*.64;
    var way=[land,[x,land[1],land[2]]];
    if((land[2]-ramp.tip)*ramp.side>0)way.push([x,ramp.tipY,ramp.tip]);
    way.push([x,boat.y,ramp.hinge],[x,boat.y,boat.z+station.z],Ferry.deckPoint(boat,station.x,0,station.z));
    return way;
  }
  function clearWalk(ferry,plan,boat){
    var n=Math.ceil(plan.line.seconds/.079);
    for(var i=0;i<=n;i++){
      var elapsed=plan.line.seconds*i/n,people=ferry.peopleAt(plan.start+elapsed,boat);
      if(!people.length)break;
      var p=Ride.walkPose(plan.line,elapsed,plan.yaw,0);
      if(people.some(function(q){return Math.abs(p.y-q[1])<1&&Math.hypot(p.x-q[0],p.z-q[2])<.64;}))return false;
    }
    return true;
  }
  function collar(target,bank){return {x:target[0],y:target[1],z:target[2],yaw:bank===SOUTH?Math.PI:0,pitch:-.08};}
  function nextBank(m){return m.lease.destination;}
  function nearBank(m){
    var bank=Math.abs(m.z-NORTH.berth)<Math.abs(m.z-SOUTH.berth)?NORTH:SOUTH;
    return Math.hypot(m.x-X,m.z-bank.berth)<=MAX_DOCK?bank:null;
  }
  function materialBlock(p,hooks){
    for(var [side,fore] of SHIP){
      var [x,,z]=Ferry.deckPoint(p,side,0,fore);
      if(Math.abs(x-X)>Sites.CHANNEL_HALF-.68||z<NORTH.edge+.37||z>SOUTH.edge-.37)return "已到航道边缘 · 减速调整航向";
      if(!hooks.clear(x,-.29,z,.24)||!hooks.clear(x,.46,z,.27))return "船身靠近码头设施 · 减速调整";
    }
    return "";
  }
  function trafficBlock(ferry,m,p,now,hooks){
    for(var index=0;index<Transit.FERRY_SERVICES.length;index++){
      var bus=ferry.river.pose(now,index),side=Math.abs(p.z-bus.z),before=Math.abs(m.z-bus.z);
      if(Math.abs(p.x-bus.x)<WATERBUS_LIMIT+Math.abs(p.yaw)*5 && side<WATERBUS_OVERLAP &&
        !(before<WATERBUS_OVERLAP&&side>before+.002))return "沿江水巴正在通过";
    }
    var launch=hooks.launch?.();
    if(launch&&Math.abs(p.x-launch.x)<6&&Math.abs(p.z-launch.z)<12.2&&
       Math.hypot(p.x-launch.x,p.z-launch.z)<=Math.hypot(m.x-launch.x,m.z-launch.z))return "前方有滨江小艇";
    return "";
  }
  function canMove(ferry,m,p,now,hooks){
    return materialBlock(p,hooks)||trafficBlock(ferry,m,p,now,hooks);
  }

  function create(ferry){
    var m=null;
    function entry(player,hooks){
      if(!player||m||Math.abs(player.y-DECK)>.28||Math.abs(player.x-X)>4.1)return null;
      var now=hooks.time(),service=ferry.serviceAt(now),port=portAt(service.atBank);
      if(!port||service.manual)return null;
      var reach=Math.hypot(player.x-port.crew.x,player.z-port.crew.z);
      if(reach>1.27)return null;
      var land=Ride.supported([player.x,player.y,player.z],hooks),path=land&&crewLine(service,port,land,service.direction);
      if(!path||!Ride.supported(path[1],hooks))return null;
      var plan={start:now,yaw:player.yaw||0,line:Ride.walkLine(path)};
      return {plan:plan,port:port,reach:reach,service:service,clear:clearWalk(ferry,plan,service.boat)};
    }
    function candidate(player,hooks){
      var match=entry(player,hooks);
      return match?.clear?{id:ID,kind:"ferry-drive",label:"接班驾驶小轮",distance:match.reach,position:match.port.crew}:null;
    }
    function status(player,hooks){
      if(m||!player||Math.abs(player.y-DECK)>.3)return null;
      var port=Sites.PASSENGER_PORTS.find(function(p){return Math.hypot(player.x-p.crew.x,player.z-p.crew.z)<2.15;});
      if(!port)return null;
      var service=ferry.serviceAt(hooks.time()),match=entry(player,hooks);
      return {label:"过江小轮 · 驾驶交班",detail:match?.clear?"跳板已放稳 · 按 E 接班":
        match?"等乘客先通过跳板":service.atBank===port.bank?"等跳板放稳":"请等小轮靠岸"};
    }
    function publish(now){
      var inPort=!!m.dock,phase=m.phase;
      var servicePhase=phase==="casting"?"casting":phase==="berthing"?"docking":inPort?"docked":"crossing";
      var boat=Ferry.crewBoat(m.x,m.z,m.yaw,speedOf(m),now,m.dock,m.down,m.speed<0);
      m.lease.service={boat:boat,atBank:m.dock,destination:m.dock===nextBank(m)?m.lease.origin:nextBank(m),
        departure:Infinity,arrival:m.lease.arrival,openFrom:m.openFrom,openUntil:Infinity,open:servicePhase==="docked",
        direction:m.lease.direction,index:m.lease.index,manual:true,phase:servicePhase,
        crew:{direction:m.lease.direction,boardTime:now-m.boardAt,returnTime:m.phase==="leaving"?now-m.transfer.start:0,
          turnaround:m.dock===nextBank(m),leaving:m.phase==="leaving",recovering:m.recovering,
          rudder:m.rudder,throttle:m.throttle,waiting:!!m.notice,blocked:m.blocked,gangwayOpen:m.down>.998}};
    }
    function board(id,player,hooks){
      if(id!==ID)return false;
      var match=entry(player,hooks);
      if(!match?.clear)return false;
      var now=hooks.time(),lease=ferry.claim(now);
      if(!lease)return false;
      var boat=match.service.boat;
      m={lease:lease,x:boat.x,z:boat.z,yaw:0,speed:0,rudder:0,throttle:0,travel:0,boardAt:now,
        phase:"boarding",transfer:match.plan,avatar:Ride.walkPose(match.plan.line,0,match.plan.yaw,0),
        dock:match.port.bank,down:1,openFrom:now,asked:false,held:0,notice:"",blocked:false,recovering:false};
      publish(now);
      return true;
    }
    function leave(hooks){
      if(!m||m.recovering||m.phase!=="docked"||m.down<.999)return null;
      var now=hooks.time(),service=m.lease.service,port=portAt(m.dock);
      var s=port.crew,land=Ride.supported([s.x,s.y,s.z],hooks),path=land&&crewLine(service,port,land,m.lease.direction);
      if(!path)return null;
      var helm=Ferry.HELMS[m.lease.direction],span=Ride.walkLine(path.reverse()),yaw=Math.PI-helm.yaw;
      var plan={line:span,start:now,yaw:yaw,destination:collar(land,m.dock)};
      if(!clearWalk(ferry,plan,service.boat)){
        m.notice="等乘客通过跳板后再交班";
        return null;
      }
      m.phase="leaving";m.transfer=plan;m.avatar=Ride.walkPose(span,0,yaw,0);m.asked=false;m.notice="";
      publish(now);
      return "pending";
    }

    function newGuide(bank){
      var length=Math.hypot(X-m.x,bank.berth-m.z);
      m.guide={bank:bank,x:m.x,z:m.z,yaw:m.yaw,length:Math.max(.08,length),along:0,velocity:speedOf(m),
        sign:(bank.berth-m.z)*m.lease.direction>=0?1:-1};
      m.phase="aligning";m.notice="";m.dock=null;
    }
    function finishGuide(now){
      var bank=m.guide.bank;
      m.x=X;m.z=bank.berth;m.yaw=0;m.speed=0;m.rudder=0;m.throttle=0;
      m.dock=bank;m.phase="berthing";m.openFrom=now+Ferry.OPEN_DELAY+Ferry.OPEN_DURATION;m.dockAt=now;
      if(bank===nextBank(m))m.lease.arrival=now;
      m.guide=null;
    }
    function guided(dt,braking,now,hooks){
      if(braking&&!m.recovering){
        m.phase="sailing";m.guide=null;m.speed=0;m.throttle=0;m.notice="已取消靠岸辅助";return;
      }
      var g=m.guide,remain=g.length-g.along,max=m.recovering&&remain>MAX_DOCK?10.6:3.15;
      var target=Math.min(max,Math.max(.45,Math.sqrt(remain*3.2)));
      g.velocity=stepTo(g.velocity,target,dt*1.6);
      var distance=Math.min(g.length,g.along+g.velocity*dt),f=distance/g.length;
      var p={x:lerp(g.x,X,ease(f)),z:lerp(g.z,g.bank.berth,f),yaw:g.yaw*(1-ease(f))};
      var block=canMove(ferry,m,p,now,hooks);
      if(block){g.velocity=0;m.speed=0;m.throttle=0;m.blocked=true;m.notice=block;return;}
      m.blocked=false;m.notice="";m.travel+=Math.hypot(p.x-m.x,p.z-m.z);
      m.x=p.x;m.z=p.z;m.yaw=p.yaw;g.along=distance;m.speed=g.sign*g.velocity;m.throttle=g.sign*target/max*.48;
      if(distance>=g.length-1e-5)finishGuide(now);
    }
    function sail(dt,flags,now,hooks){
      var reverse=!!(flags&FLAGS.reverse),forward=!!(flags&FLAGS.forward),braking=!!(flags&FLAGS.brake)||forward&&reverse;
      var steer=(flags&FLAGS.right?1:0)-(flags&FLAGS.left?1:0),thrust=Number(forward)-Number(reverse);
      m.rudder=stepTo(m.rudder,steer,dt*2.45);
      m.throttle=stepTo(m.throttle,braking?0:thrust,dt*2.15);
      if(braking||thrust)m.notice="";
      var front=m.lease.direction*(m.speed<-.06||m.speed<=.06&&reverse?-1:1);
      var bank=front<0?NORTH:SOUTH,remain=Math.max(0,(bank.berth-m.z)*front);
      var limitAtBank=Math.min(front===m.lease.direction?11.8:4.1,Math.max(.64,Math.sqrt(remain*2.65)));
      var acceleration=braking?0:thrust;
      m.speed=acceleration?stepTo(m.speed,thrust*limitAtBank,dt*(Math.sign(m.speed)===thrust?1.72:2.15)):
        stepTo(m.speed,0,dt*(braking?4.35:.52));
      var yaw=limit(m.yaw-m.rudder*Math.sign(m.speed)*.34*limit(speedOf(m)/3.1,0,1)*dt,-.49,.49);
      var step=m.speed*dt*m.lease.direction,s=Math.sin(yaw),c=Math.cos(yaw),p={x:m.x+s*step,z:m.z+c*step,yaw:yaw};
      var block=speedOf(m)>.015&&canMove(ferry,m,p,now,hooks);
      if(block){m.speed=0;m.throttle=0;m.blocked=true;m.notice=block;return;}
      m.blocked=false;m.travel+=Math.hypot(p.x-m.x,p.z-m.z);m.x=p.x;m.z=p.z;m.yaw=yaw;
    }

    function transfer(now,hooks){
      var plan=m.transfer,time=now-plan.start;
      m.avatar=Ride.walkPose(plan.line,time,plan.yaw,0);
      if(time+1e-6<plan.line.seconds)return;
      if(m.phase==="boarding"){m.phase="docked";m.transfer=null;m.avatar=null;return;}
      // The officer crosses the saloon while the player walks out onto the quay.
      if(m.dock===nextBank(m)&&time<7.3)return;
      if(hooks.placePlayer(plan.destination)){ferry.release(m.lease,m.dock,now);m=null;}
      else m.notice="码头暂时无法落脚";
    }
    function update(dt,flags,hooks){
      if(!m||!(dt>0))return;
      var now=hooks.time(),pressed=flags&~m.held;m.held=flags;
      ferry.river.update(now,m.lease.service.boat);
      if(m.phase==="boarding"||m.phase==="leaving")transfer(now,hooks);
      else if(m.phase==="docked"){
        if(pressed&FLAGS.operate){
          if(m.dock===nextBank(m))m.notice="已到对岸 · 按 E 交班";
          else {m.asked=!m.asked;m.notice="";}
        }
        if(m.asked&&ferry.canCast(now)){
          m.phase="casting";m.castAt=now;m.notice="";
        }
      }else if(m.phase==="casting"){
        m.down=1-ease((now-m.castAt)/Ferry.CLOSE_DURATION);
        if(m.down<=0){m.phase="sailing";m.dock=null;m.lease.departure=now;m.asked=false;}
      }else if(m.phase==="sailing"){
        if(m.recovering)newGuide(nextBank(m));
        else if(pressed&FLAGS.operate){
          var bank=nearBank(m);
          if(!bank)m.notice="靠近码头约 37 米后可用靠岸辅助";
          else if(speedOf(m)>4.25)m.notice="减速到 15 公里每小时以下再靠岸";
          else newGuide(bank);
        }
        if(m.phase==="sailing")sail(dt,flags,now,hooks);
      }else if(m.phase==="aligning")guided(dt,flags&FLAGS.brake,now,hooks);
      else if(m.phase==="berthing"){
        m.down=ease((now-m.dockAt-Ferry.OPEN_DELAY)/Ferry.OPEN_DURATION);
        if(m.down>=1){
          m.phase="docked";
          if(m.recovering){ferry.release(m.lease,m.dock,now);m=null;}
        }
      }
      if(m)publish(now);
    }

    function reset(hooks){
      if(!m)return;
      var now=hooks.time();
      if(m.dock&&m.down>=.999){ferry.release(m.lease,m.dock,now);m=null;}
      else{m.recovering=true;publish(now);}
    }
    function background(dt,hooks){if(m?.recovering)update(dt,0,hooks);}
    function vehicle(){
      if(!m||m.recovering)return null;
      var service=m.lease.service,helm=Ferry.HELMS[m.lease.direction],boat=service.boat;
      var detail={
        boarding:"沿跳板走进驾驶台",docked:m.dock===nextBank(m)?"已靠岸 · E 下船交班":
          m.asked?"等乘客就座、货篮装好":"停靠渡口 · Q 收跳板",
        casting:"跳板正在收起 · 推进锁定",sailing:"过江航行 · 靠近码头后按 Q",
        aligning:"靠岸辅助 · 低速对正码头",berthing:"靠妥 · 正在放跳板",leaving:"沿跳板走回码头"
      };
      return {id:ID,kind:"ferry-drive",label:LABEL,phase:m.phase,pose:boat,speed:speedOf(m),travel:m.travel,
        helm:helm,direction:m.lease.direction,passenger:m.avatar,doors:m.down,stationName:m.dock?.name,
        nextStation:nextBank(m).name,distanceToNext:limit(Math.abs(m.z-nextBank(m).berth),0,DISTANCE_ACROSS),
        detail:detail[m.phase],notice:m.notice,blocked:m.blocked,canLeave:m.phase==="docked"&&m.down>=.999};
    }
    return Object.freeze({candidate:candidate,status:status,board:board,leave:leave,update:update,vehicle:vehicle,reset:reset,background:background});
  }
  return Object.freeze({create:create,ID:ID,FLAGS:FLAGS});
});
