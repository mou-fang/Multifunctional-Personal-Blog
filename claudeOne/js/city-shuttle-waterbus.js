/* The same double-ended waterbus serves both quays under its crew or the player. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-waterbus-sites"):root.CityShuttleWaterBusSites,
    node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-ferry-ride"):root.CityShuttleFerryRide);
  if(node)module.exports=api;
  if(root)root.CityShuttleWaterBus=api;
})(typeof window!=="undefined"?window:globalThis,function(S,A,Walk){
  "use strict";

  var [WEST,EAST]=S.PORTS,WIDTH=S.WIDTH,LENGTH=S.LENGTH,MAIN=S.MAIN,UPPER=S.UPPER,WATER=S.WATER;
  var ID=S.ID,KIND="water-bus-drive",FLAGS=Object.freeze({forward:1,reverse:2,left:4,right:8,brake:32,operate:64});
  var HINGE=-4.30,BROW=2.09,BOARD_Z=-.68,CLOSE=S.CLOSE,OPEN=S.OPEN,DOCK_RADIUS=69;
  var TOP_SPEED=18.7,ASTERN=5.2,MAX_STEER=.44;
  var SHELL=[.75,.775,.695],RAIL=[.326,.414,.392],GREEN=[.167,.445,.439],SHADOW=[.11,.218,.25];
  var TEAL=[.308,.546,.516],BRASS=[.755,.593,.292],BLACK=[.14,.197,.221],OFFWHITE=[.83,.833,.74];
  var METAL={material:21},PAINT={material:21,solid:false},GLASS={material:16,solid:false};
  var TREAD={material:22,wx:.225,wy:.217,solid:true},EMIT={material:6,emission:.74,solid:false};
  var CONTACTS=[[0,LENGTH],[0,-LENGTH],[-4.42,8.6],[4.42,8.6],[-4.42,-8.6],[4.42,-8.6],[-4.54,0],[4.54,0]];
  var OUTLINE=[[-1.26,-13.25],[1.26,-13.25],[3.32,-11.54],[4.33,-9.20],[4.55,-6.7],[4.55,6.7],
    [4.33,9.20],[3.32,11.54],[1.26,13.25],[-1.26,13.25],[-3.32,11.54],[-4.33,9.20],[-4.55,6.7],[-4.55,-6.7],[-4.33,-9.20],[-3.32,-11.54]];
  var TOUR=[{profile:8,x:-2.62,z:5.08},{profile:17,x:2.57,z:7.71}];
  var COMMUTERS=[
    {profile:14,seat:[-2.57,3.15],outside:2.25},
    {profile:6,seat:[2.57,3.15],outside:2.89}
  ];
  var CAPTAIN={...A.PROFILES[12],top:[.329,.492,.447],bottom:[.185,.275,.301],bag:false};
  function limit(v,a,b){return Math.max(a,Math.min(b,v));}
  function mix(a,b,t){return a+(b-a)*t;}
  function ease(t){var u=limit(t,0,1);return u*u*(3-2*u);}
  function approach(from,to,step){return from+limit(to-from,-step,step);}
  function berthPosition(boat,i){
    var p=S.PORTS[i];
    return Math.hypot(boat.x-p.x,boat.z-p.z);
  }
  function dockAt(pose){return pose.berth==null?null:S.PORTS[pose.berth];}
  function speed(m){return Math.abs(m.v);}
  function routeDirection(i){return i===0?1:-1;}

  function walkTransfer(boat,from,reverse){
    var helm=S.HELMS[boat.direction],stair=S.STAIR,local=function(x,y,z){return S.local(boat,x,y,z);};
    var steps=[
      from,[boat.x+BOARD_Z,from[1],from[2]],local(HINGE-BROW,MAIN,BOARD_Z),
      local(HINGE,MAIN,BOARD_Z),local(.12,MAIN,BOARD_Z),local(.12,MAIN,stair.from-.64),
      local(stair.x,MAIN,stair.from-.64),local(stair.x,MAIN,stair.from)
    ];
    for(var i=1;i<=stair.steps;i++){
      var z=mix(stair.from,stair.to,(i-.5)/stair.steps);
      steps.push(local(stair.x,mix(MAIN,UPPER,i/stair.steps),z));
    }
    steps.push(local(stair.x,UPPER,.71),local(-.05,UPPER,.71),local(-.05,UPPER,helm.z),local(helm.x,UPPER,helm.z));
    return Walk.walkLine(reverse?steps.reverse():steps);
  }

  function walkPassenger(boat,resident,leaving){
    var side=-.84,door=.64,main=MAIN,seat=resident.seat;
    var quay=S.local(boat,HINGE-BROW-4.88,main,door+resident.outside);
    var steps=[quay,S.local(boat,HINGE-BROW-3,main,door),S.local(boat,HINGE-BROW,main,door),
      S.local(boat,HINGE,main,door),S.local(boat,side,main,door),S.local(boat,side,main,seat[1]),
      S.local(boat,seat[0]*.65,main,seat[1]),S.local(boat,seat[0],main,seat[1])];
    return Walk.walkLine(leaving?steps.reverse():steps);
  }
  function passengerSeat(boat,x,z){
    var pos=S.local(boat,x,MAIN,z);
    return {x:pos[0],y:pos[1],z:pos[2],yaw:boat.yaw,speed:0,travel:0,mode:"sit",seatBlend:1};
  }
  function passengers(boat){
    var people=TOUR.map(function(p,index){return {id:"tour-"+index,profile:p.profile,pose:passengerSeat(boat,p.x,p.z)};});
    for(var i=0;i<COMMUTERS.length;i++){
      var rider=COMMUTERS[i],seat=rider.seat,pose=null;
      if(boat.berth==null){
        if(routeDirection(i)===boat.direction)pose=passengerSeat(boat,...seat);
      }else{
        var leaves=i!==boat.berth,age=boat.dockAge-(leaves?2.20:9.65);
        var line=walkPassenger(boat,rider,leaves);
        if(leaves&&age<=0||!leaves&&age>=line.seconds)pose=passengerSeat(boat,...seat);
        else if(leaves&&age<line.seconds||!leaves&&age> -2.6){
          var walker=Walk.walkPose(line,age,leaves?Math.PI/2:-Math.PI/2,0);
          pose={...walker,yaw:Math.PI-walker.bodyYaw};
        }
      }
      if(pose)people.push({id:"commuter-"+i,profile:rider.profile,pose:pose});
    }
    return people;
  }

  function create(river){
    var m=null,bias=S.INITIAL_DOCK_AGE;
    function display(now){return m?.published||S.schedule(now+bias);}
    river.setWaterBus(display);
    function groundPoint(target,hooks){
      var [x,y,z]=target,foot=hooks.ground(x,z,y+.20,.55);
      if(!Number.isFinite(foot)||Math.abs(foot-S.FLOOR)>.11)return null;
      for(var h of [.34,.87,1.53])if(!hooks.clear(x,foot+h,z,.23))return null;
      return [x,foot,z];
    }
    function landingPlace(p){return [p.spawn.x,p.spawn.y,p.spawn.z];}
    function entry(player,hooks){
      if(!player||m||Math.abs(player.y-S.FLOOR)>.22)return null;
      var boat=display(hooks.time()),port=dockAt(boat);
      if(!port||boat.phase!=="docked"||boat.doors<.999)return null;
      var distance=Math.hypot(player.x-port.spawn.x,player.z-port.spawn.z);
      if(distance>1.30)return null;
      var foot=groundPoint([player.x,player.y,player.z],hooks);
      return foot?{distance:distance,port:port,foot:foot,boat:boat}:null;
    }
    function candidate(player,hooks){
      var landing=entry(player,hooks);
      return landing?{id:ID,kind:KIND,label:"接班驾驶水巴",distance:landing.distance,position:landing.port.spawn}:null;
    }
    function status(player,hooks){
      if(!player||m||Math.abs(player.y-S.FLOOR)>.31)return null;
      var port=S.PORTS.find(function(p){return Math.hypot(player.x-p.spawn.x,player.z-p.spawn.z)<2.75;});
      if(!port)return null;
      var boat=display(hooks.time());
      return {label:S.LABEL,detail:candidate(player,hooks)?"登船桥已打开 · 按 E 接班":
        dockAt(boat)===port?"等待登船桥放稳":"等水巴停靠"+port.name};
    }
    function publish(now){
      var underway=m.dock==null,leaving=m.phase==="leaving";
      m.published={x:m.x,y:WATER+(underway?Math.sin(now*1.7)*.065*limit(speed(m)/5,0,1):0),
        z:m.z,yaw:m.yaw,speed:speed(m),direction:m.direction,astern:m.v<0,berth:m.dock,next:m.target,
        doors:m.doors,dockAge:underway?0:now-m.dockAt,phase:m.phase,manual:true,recovering:m.recovering,
        rudder:m.rudder,propulsion:m.throttle,
        crewAway:m.recovering?0:leaving?1-ease((now-m.walk.start)/4.5):ease((now-m.boardAt)/3),
        crewDirection:leaving?routeDirection(m.dock):m.direction};
    }
    function transfer(phase,line,now,yaw){
      m.phase=phase;
      m.walk={line:line,start:now,yaw:yaw};
      m.avatar=Walk.walkPose(line,0,yaw,0);
      m.request=false;
    }
    function board(id,player,hooks){
      if(id!==ID)return false;
      var berth=entry(player,hooks);
      if(!berth)return false;
      var now=hooks.time(),boat=berth.boat;
      m={x:boat.x,z:boat.z,yaw:boat.yaw,v:0,rudder:0,throttle:0,direction:boat.direction,dock:boat.berth,
        origin:boat.berth,target:boat.next,dockAt:now-boat.dockAge,boardAt:now,doors:1,held:0,notice:"",blocked:false,
        travel:0,recovering:false,request:false};
      transfer("boarding",walkTransfer(boat,berth.foot,false),now,player.yaw||0);
      publish(now);
      return true;
    }
    function handBack(now){
      var age=limit(now-m.dockAt,18,S.DWELL-CLOSE-4);
      bias=m.dock*(S.DWELL+S.SAIL)+age-now;
      m=null;
    }
    function leave(hooks){
      if(!m||m.recovering||m.phase!=="docked"||m.doors<.999)return null;
      var land=groundPoint(landingPlace(S.PORTS[m.dock]),hooks);
      if(!land)return null;
      var now=hooks.time(),boat=m.published;
      m.exit={x:land[0],y:land[1],z:land[2],yaw:Math.PI,pitch:-.07};
      transfer("leaving",walkTransfer(boat,land,true),now,Math.PI/2*m.direction);
      publish(now);
      return "pending";
    }
    function closest(p){
      return berthPosition(p,0)<berthPosition(p,1)?0:1;
    }
    function navigate(p,hooks){
      if(p.x<WEST.x-92||p.x>EAST.x+89||p.z<S.LANE-29||p.z>Math.max(WEST.z,EAST.z)+.23)
        return "到了沿江航道边缘 · 转舵或倒车";
      var boat={x:p.x,y:WATER,z:p.z,yaw:p.yaw};
      for(var [x,z] of CONTACTS){
        var t=S.local(boat,x,0,z);
        if(!hooks.clear(t[0],-.38,t[2],.30)||!hooks.clear(t[0],.30,t[2],.37))
          return "船边靠近浮台 · 转舵退出";
      }
      return "";
    }
    function tryPose(p,hooks){
      m.notice=navigate(p,hooks);
      m.blocked=!!m.notice;
      if(m.blocked)return false;
      m.travel+=Math.hypot(m.x-p.x,m.z-p.z);
      m.x=p.x;m.z=p.z;m.yaw=p.yaw;
      return true;
    }
    function throttle(dt,flags,hooks){
      var thrust=Number(!!(flags&FLAGS.forward))-Number(!!(flags&FLAGS.reverse));
      var steer=Number(!!(flags&FLAGS.right))-Number(!!(flags&FLAGS.left));
      var braking=!!(flags&FLAGS.brake)||!!(flags&FLAGS.forward)&&!!(flags&FLAGS.reverse);
      m.rudder=approach(m.rudder,steer,dt*2.12);
      m.throttle=approach(m.throttle,braking?0:thrust,dt*1.75);
      m.v=approach(m.v,braking?0:thrust>0?TOP_SPEED:thrust<0?-ASTERN:0,dt*(braking?4.05:thrust?2.18:.58));
      if(speed(m)<.007){m.v=0;return;}
      var heading=limit(m.yaw-m.rudder*Math.sign(m.v)*.21*limit(speed(m)/4.8,0,1)*dt,
        Math.PI/2-MAX_STEER,Math.PI/2+MAX_STEER);
      var step=m.v*dt*m.direction,p={x:m.x+Math.sin(heading)*step,z:m.z+Math.cos(heading)*step,yaw:heading};
      if(!tryPose(p,hooks)){m.v=0;m.throttle=0;}
    }
    function guideTo(index){
      var port=S.PORTS[index];
      m.guide={index:index,x:m.x,z:m.z,yaw:m.yaw,distance:Math.max(.07,berthPosition(m,index)),progress:0,
        velocity:speed(m),against:(port.x-m.x)*m.direction<0};
      m.phase="aligning";
      m.notice="";
    }
    function align(dt,flags,now,hooks){
      if(!m.recovering&&(flags&FLAGS.brake)){
        m.phase="sailing";m.guide=null;m.v=0;m.throttle=0;m.notice="已取消靠泊辅助";return;
      }
      var g=m.guide,port=S.PORTS[g.index],remain=g.distance-g.progress;
      var max=m.recovering&&remain>64?13.4:4.44;
      var velocity=Math.min(max,Math.max(.43,Math.sqrt(remain*3.65)));
      g.velocity=approach(g.velocity,velocity,dt*1.67);
      var span=Math.min(g.distance,g.progress+g.velocity*dt),t=span/g.distance;
      var p={x:mix(g.x,port.x,t),z:mix(g.z,port.z,ease(t)),yaw:mix(g.yaw,Math.PI/2,ease(t))};
      if(!tryPose(p,hooks)){m.v=0;g.velocity=0;return;}
      g.progress=span;m.v=g.against?-g.velocity:g.velocity;m.rudder=approach(m.rudder,0,dt*1.5);m.throttle=m.v/18;
      if(span<g.distance-1e-6)return;
      m.x=port.x;m.z=port.z;m.yaw=Math.PI/2;m.dock=g.index;m.dockAt=now;m.guide=null;
      m.v=0;m.rudder=0;m.throttle=0;m.phase="berthing";
    }
    function update(dt,flags,hooks){
      if(!m||dt<=0)return;
      var now=hooks.time(),pressed=flags&~m.held;m.held=flags;
      if(m.phase==="boarding"||m.phase==="leaving"){
        var time=now-m.walk.start;
        m.avatar=Walk.walkPose(m.walk.line,time,m.walk.yaw,0);
        if(time>=m.walk.line.seconds){
          if(m.phase==="boarding"){m.phase="docked";m.avatar=null;m.walk=null;}
          else if(hooks.placePlayer(m.exit)){handBack(now);return;}
        }
      }else if(m.phase==="docked"){
        if(pressed&FLAGS.operate){
          if(m.dock!==m.origin)m.notice="已经到站 · 按 E 交班";
          else{m.request=!m.request;m.notice="";}
        }
        if(m.request&&now-m.dockAt>=18.5){m.phase="casting";m.castAt=now;m.notice="";}
      }else if(m.phase==="casting"){
        m.doors=1-ease((now-m.castAt)/CLOSE);
        if(m.doors<=0){m.phase="sailing";m.dock=null;m.request=false;}
      }else if(m.phase==="sailing"){
        if(m.recovering)guideTo(closest(m));
        else if(pressed&FLAGS.operate){
          var nearest=closest(m);
          if(berthPosition(m,nearest)>DOCK_RADIUS)m.notice="距码头 69 米内可申请靠泊";
          else if(speed(m)>4.5)m.notice="降到 16 公里每小时以下再靠泊";
          else guideTo(nearest);
        }
        if(m.phase==="sailing")throttle(dt,flags,hooks);
      }else if(m.phase==="aligning")align(dt,flags,now,hooks);
      else if(m.phase==="berthing"){
        m.doors=ease((now-m.dockAt)/OPEN);
        if(m.doors>=1){
          m.phase="docked";
          if(m.recovering){handBack(now);return;}
        }
      }
      if(m)publish(now);
    }
    function reset(hooks){
      if(!m)return;
      var now=hooks.time();
      if(m.dock!=null&&m.doors>=.999){handBack(now);return;}
      m.recovering=true;
      publish(now);
    }
    function background(dt,hooks){if(m?.recovering)update(dt,0,hooks);}
    function vehicle(){
      if(!m||m.recovering)return null;
      var text={
        boarding:"穿过客舱 · 上驾驶台",
        docked:m.dock!==m.origin?"停妥 · E 下船交班":m.request?"等乘客过登船桥":"停靠中 · Q 收登船桥",
        casting:"收登船桥 · 推进锁定",sailing:"沿江行驶 · 靠近码头后按 Q",
        aligning:"低速对正浮台",berthing:"停稳 · 正在放登船桥",leaving:"下楼走回码头"
      };
      return {id:ID,kind:KIND,label:S.LABEL,phase:m.phase,pose:m.published,passenger:m.avatar,
        helm:S.HELMS[m.direction],speed:speed(m),travel:m.travel,detail:text[m.phase],notice:m.notice,
        canLeave:m.phase==="docked",doors:m.doors,stationName:S.PORTS[m.dock]?.name,nextStation:S.PORTS[m.target].name,
        distanceToNext:berthPosition(m,m.target),blocked:m.blocked};
    }
    return Object.freeze({board:board,candidate:candidate,status:status,leave:leave,update:update,
      reset:reset,background:background,vehicle:vehicle,display:display});
  }

  function section(e,scale,y){
    return OUTLINE.map(function(p){var t=e.point([p[0]*scale,y,p[1]*((1+scale)/2)]);return [t[0],t[2]];});
  }
  function hull(b,e,boat){
    var pieces=[[-1.66,.68],[-.82,.89],[.02,.962],[.24,1],[1.285,1]];
    b.loft("folded-swim-hull",pieces.map(function(p){return {y:boat.y+p[0],points:section(e,p[1],p[0])};}),
      SHELL,{material:21,solid:false});
    b.loft("green-hull-strake",[.12,.39].map(function(y){return {y:boat.y+y,points:section(e,1.006,y)};}),
      GREEN,{material:21,solid:false,caps:false});
    b.loft("sheer-guard",[1.233,1.314].map(function(y){return {y:boat.y+y,points:section(e,1.016,y)};}),
      SHADOW,{material:21,solid:false,caps:false});
    e.part("main-walk-floor",[0,MAIN-.077,0],[WIDTH*2,.154,17.46],RAIL,TREAD);
    for(var side of [-1,1]){
      for(var [i,[near,far,width]] of [[8.68,9.62,8.08],[9.61,11.31,6.55],[11.30,12.32,4.56],[12.31,13.18,2.55]].entries()){
        e.part("foredeck-tread-"+side+"-"+i,[0,MAIN-.077,side*(near+far)/2],[width,.154,far-near],RAIL,TREAD);
      }
      for(var z of [-10.03,-7.51,-5.52,5.52,7.51,10.03]){
        e.ball("side-rubber-"+side+"-"+z,[side*(Math.abs(z)>9?3.96:4.58),.52,z],[.141,.246,.42],BLACK,PAINT);
      }
      e.beam("foredeck-rail-"+side,[-2.91,MAIN+.97,side*10.83],[-1.26,MAIN+.97,side*13.01],.080,GREEN);
      e.beam("foredeck-rail-b-"+side,[2.91,MAIN+.97,side*10.83],[1.26,MAIN+.97,side*13.01],.080,GREEN);
      e.beam("foredeck-rail-c-"+side,[-1.26,MAIN+.97,side*13.01],[1.26,MAIN+.97,side*13.01],.080,GREEN);
      for(var end of [-1,1]){
        for(var [i,[x,z]] of [[2.91,10.83],[2.085,11.92],[1.26,13.01]].entries()){
          e.part("foredeck-stanchion-"+side+"-"+end+"-"+i,[end*x,MAIN+.478,side*z],[.083,.956,.086],GREEN);
        }
      }
      e.part("deck-capstan-"+side,[.97,MAIN+.36,side*11.66],[.42,.72,.42],BRASS,{shape:2});
      e.part("deck-capstan-head-"+side,[.97,MAIN+.745,side*11.66],[.63,.11,.63],SHADOW,{shape:2});
    }
  }
  function bridge(e,boat){
    var open=boat.doors,angle=(1-open)*1.20,c=Math.cos(angle),s=Math.sin(angle);
    var tip=[HINGE-BROW*c,MAIN+BROW*s],x=(tip[0]+HINGE)/2,y=(tip[1]+MAIN)/2;
    e.part("running-boarding-bridge",[x+.05*s,y-.059*c,0],[BROW,.124,2.67],TEAL,{...TREAD,roll:-angle});
    for(var side of [-1,1]){
      e.beam("bridge-guide-edge-"+side,[HINGE,MAIN+.048,side*1.291],[tip[0],tip[1]+.048,side*1.291],.068,BRASS);
      var slide=side*(.677+1.16*open);
      e.part("sliding-door-"+side,[-4.346,MAIN+1.145,slide],[.106,2.28,1.34],GREEN,{solid:true,material:21});
      e.part("door-glass-"+side,[-4.405,MAIN+1.72,slide],[.022,.66,.878],TEAL,GLASS);
      e.part("door-handle-"+side,[-4.437,MAIN+1.09,slide-side*.446],[.066,.174,.043],BRASS,PAINT);
    }
    for(var i=1;i<8;i++){
      var f=i/8;
      e.part("gangway-slats-"+i,[mix(HINGE,tip[0],f),mix(MAIN,tip[1],f)+.013,0],[.071,.026,2.59],
        i%4===0?BRASS:RAIL,{...PAINT,roll:-angle});
    }
    if(open>.985&&dockAt(boat))
      for(var end of [-1,1])e.beam("mooring-line-"+end,[-4.56,MAIN+.165,end*6.92],[-6.70,MAIN+.36,end*6.60],.033,BRASS);
  }
  function saloon(e){
    for(var side of [-1,1]){
      var sections=side===-1?[[-10.75,-2.45],[2.45,10.75]]:[[-10.75,10.75]];
      for(var [i,[a,b]] of sections.entries()){
        var k=side+"-"+i,length=b-a,mid=(a+b)/2;
        e.part("saloon-wall-"+k,[side*4.31,MAIN+.437,mid],[.122,.874,length],GREEN,{solid:true,material:21});
        e.part("saloon-glass-"+k,[side*4.307,MAIN+1.763,mid],[.064,1.68,length],TEAL,GLASS);
        e.part("aluminium-sill-"+k,[side*4.317,MAIN+.923,mid],[.155,.063,length],SHELL);
        e.part("summer-brow-"+k,[side*4.33,3.72,mid],[.28,.188,length],SHELL);
        for(var j=0;j<=Math.round(length/2.37);j++){
          var along=mix(a,b,j/Math.round(length/2.37));
          e.part("saloon-mullion-"+k+"-"+j,[side*4.314,MAIN+1.80,along],[.132,1.784,.096],TEAL);
        }
      }
      e.part("stern-glass-"+side,[0,MAIN+1.77,side*10.53],[5.83,1.73,.059],TEAL,GLASS);
      e.part("stern-skirt-"+side,[0,MAIN+.445,side*10.53],[5.82,.89,.101],GREEN);
      e.beam("bow-window-frame-"+side,[-2.93,MAIN+2.65,side*10.56],[2.93,MAIN+2.65,side*10.56],.13,SHELL);
      e.part("nameplate-"+side,[side*4.49,3.54,0],[.058,.52,3.77],SHADOW);
      for(var i=0;i<3;i++){
        var z=3.14+i*2.35;
        e.part("bench-seat-"+side+"-"+i,[side*2.57,MAIN+.44,z],[1.32,.17,.673],TEAL,{solid:true,material:13});
        e.part("bench-back-"+side+"-"+i,[side*2.57,MAIN+.743,z-.342],[1.32,.544,.124],GREEN,{solid:true,material:13});
        e.part("seat-frame-"+side+"-"+i,[side*2.57,MAIN+.193,z],[1.04,.386,.24],BLACK);
      }
      e.part("ceiling-light-strip-"+side,[side*1.03,4.035,1.96],[.047,.036,16.34],OFFWHITE,EMIT);
    }
  }
  function stairs(e){
    var stair=S.STAIR,step=(stair.to-stair.from)/stair.steps,rise=(UPPER-MAIN)/stair.steps;
    e.part("upper-left-deck",[-1.244,UPPER-.099,0],[5.812,.198,20.46],SHELL,TREAD);
    e.part("upper-outside-walk",[3.68,UPPER-.099,0],[.88,.198,20.46],SHELL,TREAD);
    e.part("upper-stair-head-fill",[stair.x,UPPER-.099,(stair.to+10.23)/2],[1.67,.198,10.23-stair.to],SHELL,TREAD);
    e.part("upper-stair-foot-fill",[stair.x,UPPER-.099,-9.96],[1.67,.198,.54],SHELL,TREAD);
    for(var i=0;i<stair.steps;i++){
      var z=stair.from+(i+.5)*step,y=MAIN+(i+1)*rise;
      e.part("stair-tread-"+i,[stair.x,y-.059,z],[stair.width,.118,step+.013],TEAL,TREAD);
      e.part("stair-nose-"+i,[stair.x,y+.005,z-step*.5+.023],[stair.width,.019,.045],BRASS,PAINT);
    }
    for(var side of [-1,1]){
      var x=stair.x+side*(stair.width*.5+.036);
      e.beam("stair-stringer-"+side,[x,MAIN-.088,stair.from],[x,UPPER-.127,stair.to],.112,SHADOW);
      e.beam("stair-handrail-"+side,[x,MAIN+.955,stair.from],[x,UPPER+.955,stair.to],.067,GREEN);
      for(var i=0;i<=4;i++){
        var z=mix(stair.from,stair.to,i/4),y=S.stairY(z);
        e.part("stair-baluster-"+side+"-"+i,[x,y+.447,z],[.077,.949,.077],GREEN);
      }
      for(var i=0;i<9;i++){
        var z=i*2.265-9.06;
        e.part("upper-deck-baluster-"+side+"-"+i,[side*3.987,UPPER+.52,z],[.095,1.04,.091],GREEN);
      }
      e.beam("upper-deck-handrail-"+side,[side*3.987,UPPER+1.035,-10.22],[side*3.987,UPPER+1.035,10.22],.074,TEAL);
      e.beam("upper-deck-midrail-"+side,[side*3.987,UPPER+.518,-10.22],[side*3.987,UPPER+.518,10.22],.071,TEAL);
      e.beam("upper-deck-endrail-"+side,[-3.99,UPPER+1.035,side*10.21],[3.99,UPPER+1.035,side*10.21],.074,TEAL);
      for(var x of [-3.99,-1.75,.57,2.61,3.99]){
        e.part("endrail-upright-"+side+"-"+x,[x,UPPER+.52,side*10.21],[.082,1.04,.086],GREEN);
      }
    }
  }
  function wheel(rudder,direction,i){
    var h=S.HELMS[direction],a=Math.PI/6*i+rudder*.74;
    return [h.x+Math.cos(a)*.265,UPPER+1.146+Math.sin(a)*.223,h.z+direction*(.59+Math.sin(a)*.068)];
  }
  function consoleModel(e,boat,dir){
    var h=S.HELMS[dir],z=h.z+dir*.92,using=dir===boat.direction,rudder=using?boat.rudder||0:0;
    var hub=[h.x,UPPER+1.146,h.z+dir*.59],prefix="bridge-"+dir+"-";
    e.part(prefix+"plinth",[h.x,UPPER+.409,z],[1.48,.82,.51],GREEN);
    e.part(prefix+"deck",[h.x,UPPER+.91,z],[1.68,.214,.69],BLACK);
    e.part(prefix+"radar",[h.x-.41,UPPER+1.116,z+dir*.104],[.485,.16,.09],TEAL,{yaw:dir>0?Math.PI:0,material:6,emission:.41});
    e.beam(prefix+"wheel-shaft",hub,[h.x,UPPER+1.107,z],.068,BRASS);
    for(var i=0;i<12;i++){
      var a=wheel(rudder,dir,i);
      e.beam(prefix+"wheel-rim-"+i,a,wheel(rudder,dir,i+1),.045,BLACK);
      if(i%4===0)e.beam(prefix+"wheel-spoke-"+i,hub,a,.03,RAIL);
    }
    e.ball(prefix+"wheel-hub",hub,[.081,.064,.075],BRASS,PAINT);
    e.beam(prefix+"throttle",[h.x+.54,UPPER+1.006,z],[h.x+.54,UPPER+1.223,z+dir*(boat.propulsion||0)*.12],.048,BRASS);
    e.ball(prefix+"throttle-grip",[h.x+.54,UPPER+1.223,z+dir*(boat.propulsion||0)*.12],[.061,.052,.054],BLACK,PAINT);
    for(var i=0;i<3;i++){
      e.part(prefix+"indicator-"+i,[h.x+.13+i*.145,UPPER+1.032,z-dir*.137],[.086,.027,.091],
        [TEAL,BRASS,[.665,.214,.148]][i],{...EMIT,emission:using&&i===(boat.doors>.98?0:boat.phase==="casting"?1:2)?1.59:.22});
    }
  }
  function wheelhouse(e,boat){
    e.part("wheelhouse-gutter",[0,6.90,.02],[5.58,.24,10.08],SHELL);
    e.part("wheelhouse-raised-roof",[-.21,7.047,.02],[4.98,.102,9.85],GREEN);
    for(var end of [-1,1]){
      e.part("wheelhouse-glazing-"+end,[-.31,5.865,end*4.68],[4.65,1.73,.07],TEAL,GLASS);
      e.part("wheelhouse-apron-"+end,[-.31,UPPER+.338,end*4.68],[4.65,.676,.113],GREEN);
      e.part("wheelhouse-header-"+end,[-.31,6.761,end*4.68],[4.65,.141,.113],GREEN);
      for(var x of [-2.60,-.18,2.02])e.part("wheelhouse-post-"+end+"-"+x,[x,5.91,end*4.68],[.109,2.10,.108],RAIL);
      e.part("wheelhouse-side-glazing-"+end,[-2.65,5.84,end*2.40],[.064,1.73,4.49],TEAL,GLASS);
      e.part("wheelhouse-side-stem-"+end,[-2.65,UPPER+.337,end*2.38],[.11,.673,4.56],GREEN);
      e.part("wheelhouse-open-glass-"+end,[2.099,5.85,end*2.13-(end>0?-.25:.21)],[.070,1.73,3.59],TEAL,GLASS);
      consoleModel(e,boat,end);
      e.beam("navigation-aerial-"+end,[0,7.08,end*2.76],[0,8.61,end*2.76],.083,BLACK);
      e.part("navigation-beacon-"+end,[end*2.46,7.097,1.51],[.23,.20,.33],
        end<0?[.69,.19,.14]:[.236,.68,.36],{...EMIT,emission:1.37});
    }
    e.part("mast-heel",[.45,7.15,0],[.48,.32,.48],SHADOW);
    e.beam("painted-radar-mast",[.45,7.26,0],[.45,9.61,.17],.151,RAIL);
    e.part("radar-crossbar",[.45,9.37,.17],[1.95,.123,.195],OFFWHITE);
    e.part("radar-drive",[.45,9.23,.176],[.47,.27,.39],GREEN);
    for(var side of [-1,1]){
      var x=side*4.31;
      e.part("rescue-ring-box-"+side,[x,3.45,-5.31],[.155,.88,.917],SHADOW);
      var shape=Array.from({length:14},function(_,i){var a=i*2*Math.PI/14;return [x+side*.108,3.48+Math.sin(a)*.329,-5.31+Math.cos(a)*.329];});
      for(var i=0;i<shape.length;i++)e.beam("rescue-hoop-"+side+"-"+i,shape[i],shape[(i+1)%shape.length],.108,i%4===0?OFFWHITE:[.78,.316,.154]);
    }
  }
  function wake(b,e,boat,time){
    if(boat.speed<.45)return;
    var direction=boat.astern?-boat.direction:boat.direction,force=limit(boat.speed/16,.08,1);
    for(var side of [-1,1])for(var i=0;i<13;i++){
      var f=(i+(time*.54)%1)/13,z=-direction*(11.58+f*(19+21*force));
      var x=side*(1.2+f*(8+9*force)),y=-.559-boat.y;
      b.triangle("wake-"+side+"-"+i,[e.point([x,y,z]),e.point([x+.70*side,y,z-direction*1.24]),e.point([x-.46*side,y,z+direction*.87])],
        [.45+(.11*(1-f)),.63+(.09*(1-f)),.66+(.062*(1-f))],PAINT);
    }
  }
  function hands(boat,helm,indices){
    return indices.map(function(i){
      var p=wheel(boat.rudder||0,helm.direction,i),sign=helm.direction;
      return [(p[0]-helm.x)*sign,p[1]-UPPER,(p[2]-helm.z)*sign];
    });
  }
  function drawDriver(b,boat,piloting,profile,first,time){
    var direction=piloting?boat.direction:boat.crewDirection||boat.direction,helm=S.HELMS[direction];
    var away=piloting?0:boat.crewAway||0,yaw=boat.yaw+(direction>0?0:Math.PI);
    var place=S.local(boat,mix(helm.x,1.24,away),UPPER,mix(helm.z,.03,away));
    if(piloting&&first){
      b.site(ID+"-helm-hands","水巴舵轮操作",place[0],place[2],"手部、舵轮和驾驶台使用同一个船身坐标。",function(){
        var e=new A.Emitter(b,{y:place[1],yaw:yaw},"");
        hands(boat,helm,[6,0]).forEach(function(hand,i){
          e.beam("sleeve-"+i,[hand[0]*1.29,hand[1]-.17,hand[2]-.27],hand,.091,profile.top,{material:13});
          e.ball("hand-"+i,hand,[.043,.041,.048],profile.skin,{material:28});
        });
      });
    }else{
      var moving=away>.02&&away<.98,pose={x:place[0],y:place[1],z:place[2],yaw:moving?boat.yaw+1.09:yaw};
      if(away<=.02)pose.handTargets=hands(boat,helm,[6,0]);
      A.drawPerson(b,piloting?"water-bus-player":ID+"-captain",pose,profile,moving?"walk":"wait",time,moving?.86:0,14,away*3.8);
    }
  }
  function draw(b,time,camera,boat,driverProfile,player,firstPerson){
    var d=Math.hypot(boat.x-camera[0],boat.y-camera[1],boat.z-camera[2]);
    if(d>5000)return null;
    b.site("ferry-"+ID,S.LABEL,boat.x,boat.z,"双向驾驶台、带楼梯的双层客舱和两站共用的实物登船桥。",function(){
      var e=new A.Emitter(b,{y:boat.y,yaw:boat.yaw},"");
      hull(b,e,boat);
      if(d<520){
        bridge(e,boat);saloon(e);stairs(e);wheelhouse(e,boat);
        for(var side of [-1,1]){
          var position=e.point([side*4.532,3.54,0]);
          b.text("river-name-"+side,"RIVER 03",...position,SHELL,.245,{yaw:boat.yaw+side*Math.PI/2});
        }
      }else{
        e.part("glazed-saloon",[0,2.72,0],[8.54,2.78,20.62],TEAL,GLASS);
        e.part("continuous-brow",[0,4.21,0],[8.58,.29,20.64],SHELL);
        e.part("bridge-roof",[0,6.92,0],[5.6,.28,9.65],SHELL);
        e.part("bridge-glazing",[0,5.64,0],[5.20,2.26,9.32],TEAL,GLASS);
        e.beam("mast",[.45,7.26,0],[.45,9.61,.17],.151,RAIL);
      }
      wake(b,e,boat,time);
    });
    if(d<147){
      var piloting=player?.mode==="helm"&&player.transport===KIND;
      drawDriver(b,boat,false,CAPTAIN,false,time);
      if(piloting)drawDriver(b,boat,true,driverProfile||CAPTAIN,firstPerson,time);
      for(var rider of passengers(boat))
        A.drawPerson(b,ID+"-"+rider.id,rider.pose,A.PROFILES[rider.profile],rider.pose.mode,time,rider.pose.speed,d,rider.pose.travel);
    }
    return {id:ID,kind:"boat",x:boat.x,y:boat.y+1.2,z:boat.z,radius:340,gain:.24+boat.speed*.021,
      pitch:.62+boat.speed*.036,speed:boat.speed};
  }
  return Object.freeze({create:create,draw:draw,ID:ID,KIND:KIND,FLAGS:FLAGS});
});
