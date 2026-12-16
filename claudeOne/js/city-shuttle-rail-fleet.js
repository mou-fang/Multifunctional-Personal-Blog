/* City Shuttle, two bidirectional loop services. Unit identity and headways
 * persist through ordinary travel, held doors, handoff and fast-forward.
 * All times are in active game seconds; no timers run behind a paused game. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-rail-loops.js"):root.CityShuttleRailLoops);
  if(node)module.exports=api;
  if(root)root.CityShuttleRailFleet=api;
})(typeof window!=="undefined"?window:globalThis,function(Loops){
  "use strict";
  const {LINES,wrap,track,OFFSET,FLOOR}=Loops;
  const DWELL=4.2,DOOR=.45,BOARD_END=DWELL-DOOR-.2,CRUISE=70,RAMP=2.25;
  // A minimum time separation of 8 s includes the dwell. Even when two
  // consists straddle a stop, their nearest centres are over 110 m apart.
  const MIN_GAP=8,MAX_HEADWAY=8.72,MAX_FRAME=30;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  // Explicit zero or invalid values must not fall back to an advancing
  // physics clock. Legacy posts without a wall-time field keep their dt.
  function frameClock(dt,active){
    const physics=Number.isFinite(dt)?clamp(dt,0,.1):0;
    const seconds=!physics?0:active===undefined?physics:Number.isFinite(active)?clamp(active,0,MAX_FRAME):0;
    return {physics,seconds};
  }
  const trackName=index=>"metro-"+index;
  const atStop=(s,sign,long,side)=>[s.x+sign*(s.dx*long+s.dz*side),s.z+sign*(s.dz*long-s.dx*side)];
  const boarding=train=>!!train.station&&train.open===1&&train.fullyOpenFor>=.19999;

  function timetable(line,direction){
    const route=direction>0?line.stations:line.stations.slice().reverse(),legs=[];
    let period=0;
    for(const [i,s] of route.entries()){
      const next=route[(i+1)%route.length],length=wrap((next.at-s.at)*direction,line.length);
      const duration=length/CRUISE+RAMP;
      if(duration<2*RAMP)throw new Error("Short metro leg: "+s.id);
      legs.push({start:period,station:s,next,length,duration});
      period+=DWELL+duration;
    }
    const size=Math.ceil(period/MAX_HEADWAY),headway=period/size;
    if(headway<MIN_GAP+.2)throw new Error("Cannot fit all trains on "+line.id);
    function legAt(phase){
      const time=wrap(phase,period);
      let index=legs.length-1;
      while(index>0&&legs[index].start>time)index--;
      return {leg:legs[index],time:time-legs[index].start};
    }
    function sample(phase){
      const {leg,time}=legAt(phase),t=time-DWELL,T=leg.duration;
      const moving=t>=0,accelerating=t<RAMP,braking=t>T-RAMP;
      const speed=!moving?0:CRUISE*Math.min(1,t/RAMP,(T-t)/RAMP);
      const distance=!moving?0:accelerating?speed*t/2:braking?leg.length-speed*(T-t)/2:CRUISE*(t-RAMP/2);
      const station=moving?null:leg.station.id;
      const edge=Math.min(time,-t);
      // The modular station phase and the door animation must agree at
      // exactly 450 ms; one rounding ulp cannot suppress an entire stop.
      const open=moving?0:edge>=DOOR-1e-7?1:clamp(edge/DOOR,0,1);
      return {station,open,speed,braking,fullyOpenFor:open===1?Math.max(0,DWELL-DOOR-time):0,
        secondsToDeparture:moving?null:-t,next:leg.next,remaining:leg.length-distance,
        meters:wrap(leg.station.at+direction*distance,line.length),untilNext:T-t};
    }
    return Object.freeze({line,direction,period,legs,legAt,sample,size,headway});
  }

  // The old west-bay driving entrance is already at the open north door
  // when a game starts. The other three streams have independent phases.
  const SCHEDULES=Object.freeze([timetable(LINES[0],-1),timetable(LINES[0],1),
    timetable(LINES[1],1),timetable(LINES[1],-1)]);

  function createStream(index){
    const schedule=SCHEDULES[index],{size,headway,legs,period,line,direction}=schedule;
    const origin=legs.find(l=>l.station.id===["west","cbd","icey","wild"][index]).start+DOOR+.03;
    const units=Array.from({length:size},(_,i)=>({id:trackName(index)+"-"+i,index:i,phase:origin+i*headway,rate:1}));
    let express=1,request=null,remaining=0;
    const target=s=>legs.find(l=>l.station===s)?.start;
    function eta(station){
      const at=target(station);
      if(at===undefined)return null;
      let best=Infinity,unit=null;
      for(const u of units){
        const t=wrap(u.phase-at,period);
        const seconds=t>=DOOR-1e-7&&t<=BOARD_END?0:wrap(DOOR-t,period);
        if(seconds<best){best=seconds;unit=u;}
      }
      return {seconds:best,unit};
    }
    function pose(u){
      const progress=schedule.sample(u.phase),base=track(line,progress.meters,direction);
      return Object.assign(base,progress,{direction:1,routeDirection:direction,unit:u.id,service:index,
        speed:progress.speed*u.rate});
    }
    function moveAll(seconds){
      const shift=seconds-Math.floor((units[0].phase+seconds)/period)*period;
      for(const u of units)u.phase+=shift;
      express=1;request=null;
    }
    function advance(dt,platform,lease,flags,approach,reservation){
      const frameSeconds=dt;
      const stop=platform?.line===line?platform.station:null;
      const waiting=stop?eta(stop):null;
      // Arm on the first *incoming* train in this post. A train already
      // visible may leave; if a long stall spans the following service,
      // that next train must still be boardable when the display recovers.
      if(reservation&&!reservation.unit&&waiting?.seconds>0){
        reservation.unit=waiting.unit;
        reservation.remaining=waiting.seconds+BOARD_END-DOOR-.85;
        // Do not rely on another redraw to finish a multi-second approach.
        reservation.boost=reservation.left>=2.5?waiting.seconds/(reservation.left*.82):1;
      }
      if(!waiting||!waiting.seconds){request=null;express=1;}
      else if(request!==stop){
        request=stop;
        // Speed up the incoming stream only while there is a rider waiting.
        // No teleport or clone is necessary, including after extended dwell.
        express=Math.max(1,waiting.seconds/4.6);remaining=waiting.seconds+.025;
      }
      let pace=1;
      const driver=lease?.mode==="driving";
      if(driver){
        const held=(flags&1)&&!lease.latch;
        if(!(flags&1))lease.latch=false;
        const wanted=flags&34?0:held?1.42:1;
        lease.power=approach(lease.power,wanted,dt*(flags&32?2.3:1.35));
        pace=clamp(lease.power,.72,1.42);
      }
      if(!lease&&waiting&&waiting.seconds>0){
        // If a rendering hitch covers an opening edge, show the first
        // boardable instant rather than skipping the whole stop.
        dt=Math.min(dt*Math.max(express,reservation?.boost||1),waiting.seconds+.025);
        remaining-=dt;
        if(remaining<=0)express=1;
      }
      const quantum=dt*pace;
      for(let i=0;i<size;i++){
        const u=units[i],next=units[(i+1)%size];
        const gap=next.phase-u.phase+(i===size-1?period:0);
        const owned=lease&&lease.unit===u;
        const held=owned&&(lease.mode==="boarding"||lease.mode==="leaving");
        const travel=held?0:owned&&driver?dt*lease.power:
          quantum*clamp(1+(gap-headway)*.2,.86,1.55);
        u.delta=reservation?.unit===u?Math.min(reservation.remaining,travel):travel;
      }
      // Relax backwards across the wrap as well. A held train can grow
      // a queue, but a departing queue moves together, never on top of itself.
      for(let pass=0;pass<2;pass++)for(let i=size-1;i>=0;i--){
        const u=units[i],next=units[(i+1)%size];
        const room=next.phase+next.delta+(i===size-1?period:0)-u.phase-MIN_GAP;
        u.delta=Math.max(0,Math.min(u.delta,room));
      }
      for(const u of units){u.phase+=u.delta;u.rate=frameSeconds>0?u.delta/frameSeconds:1;}
      if(reservation?.unit)reservation.remaining=Math.max(0,reservation.remaining-reservation.unit.delta);
      else if(reservation)reservation.left-=frameSeconds;
      if(units[0].phase>=period)for(const u of units)u.phase-=period;
    }
    function nearest(s){return eta(s)?.unit;}
    function estimate(station){
      const wait=eta(station).seconds;
      if(!wait)return 0;
      const boost=request===station?express:Math.max(1,wait/4.6);
      return Math.ceil(wait/(boost*.86));
    }
    return {index,line,direction,schedule,units,advance,pose,nearest,eta,estimate,moveAll};
  }

  // Pose each carriage on its own bogie chord, including pitch. The vehicle,
  // seats and cameras all use this exact transform on tight curves.
  function carPose(train,centre){
    const {line,direction}=SCHEDULES[train.service],at=train.meters+direction*centre;
    const a=track(line,at-direction*6.7,direction),c=track(line,at+direction*6.7,direction);
    const dx=c.x-a.x,dz=c.z-a.z;
    return {x:(a.x+c.x)/2,y:(a.y+c.y)/2,z:(a.z+c.z)/2,yaw:Math.atan2(dx,dz),
      pitch:-Math.atan2(c.y-a.y,Math.hypot(dx,dz))};
  }
  function local(coach,x,y,z){
    const f=z*Math.cos(coach.pitch)+y*Math.sin(coach.pitch);
    return [coach.x+f*Math.sin(coach.yaw)+x*Math.cos(coach.yaw),
      coach.y+y*Math.cos(coach.pitch)-z*Math.sin(coach.pitch),
      coach.z+f*Math.cos(coach.yaw)-x*Math.sin(coach.yaw)];
  }

  function platformAt(player){
    if(!player||![player.x,player.y,player.z].every(Number.isFinite))return null;
    for(const line of LINES)for(const s of line.stations){
      if(Math.abs(s.y-player.y)>.24)continue;
      const deltaX=player.x-s.x,deltaZ=player.z-s.z;
      const along=s.dx*deltaX+s.dz*deltaZ,across=s.dz*deltaX-s.dx*deltaZ;
      if(Math.abs(along)<=(s.legacy?82:56)&&Math.abs(across)<=3.08)return {station:s,line,along,across};
    }
    return null;
  }

  function create(rail,approach){
    const streams=SCHEDULES.map((_,i)=>createStream(i));
    let lease=null,serial=0,passengerTools;
    function landing(s,[x,z],hooks){
      const y=hooks.ground(x,z,s.y+.34,.72);
      if(!Number.isFinite(y)||Math.abs(y-s.y)>.09)return null;
      if([.48,1.02,1.55].some(h=>!hooks.clear(x,y+h,z,.27)))return null;
      return {x,y,z};
    }
    function accessible(s,start,end,hooks){
      const n=Math.max(1,Math.ceil(Math.hypot(start[0]-end[0],start[1]-end[1])/.24));
      for(let i=0;i<=n;i++){
        const p=start.map((v,j)=>v+(end[j]-v)*i/n);
        if(!landing(s,p,hooks))return false;
      }
      return true;
    }
    function present(unit,stream){
      const train=stream.pose(unit);
      if(unit===lease?.unit){
        train.manual=lease.mode==="driving";
        if(!train.manual)train.playerCar=lease.bay.car;
      }
      return train;
    }
    function boardingPoint(player,hooks,crew){
      if(lease)return null;
      const location=platformAt(player);
      if(!location||Math.abs(location.across)>rail.platformHalf-.23)return null;
      const {line,station:s}=location;
      let choice=null;
      const doors=crew?rail.crewDoors.map(door=>({door})):rail.passengerBays;
      for(const stream of streams){
        if(stream.line!==line)continue;
        const unit=stream.nearest(s),t=stream.pose(unit);
        if(!boarding(t)||t.station!==s.id)continue;
        for(const bay of doors){
          const foot=atStop(s,stream.direction,bay.door,rail.platformHalf-(crew?.92:.83));
          const distance=Math.hypot(player.x-foot[0],player.z-foot[1]);
          if(distance>1.64||choice&&choice.distance<=distance)continue;
          if(!accessible(s,[player.x,player.z],foot,hooks))continue;
          choice={station:s,unit,stream,bay,foot,distance};
        }
      }
      return choice;
    }
    function candidate(player,hooks,crew){
      const found=boardingPoint(player,hooks,crew);
      if(!found)return null;
      const {stream,station,distance,foot}=found;
      const name=stream.line.id==="L1"?"1 号线":"2 号线";
      return {id:trackName(stream.index),kind:crew?"train":"train-ride",lineId:stream.line.id,
        label:(crew?"调度员见习 · ":"搭乘 ")+name+" · "+station.name,distance,
        position:{x:foot[0],y:station.y,z:foot[1]}};
    }
    function pathAt(s){
      const {stream,bay}=lease;
      const p=(along,side)=>atStop(s,stream.direction,along,side);
      return [p(bay.door,rail.platformHalf-.83),p(bay.door,OFFSET-rail.carHalfWidth-.03),
        p(bay.door,OFFSET),p(bay.centre+bay.seat,OFFSET),p(bay.centre+bay.seat,OFFSET+.47)];
    }
    function motion(mode,points){
      lease.mode=mode;lease.points=points;lease.path=passengerTools.walkingPath(points);
      lease.elapsed=0;lease.distance=0;lease.speed=0;
    }
    function board(id,player,hooks,crew){
      const found=boardingPoint(player,hooks,crew);
      if(!found||id!==trackName(found.stream.index))return false;
      lease={...found,id,rideId:found.unit.id+"#"+(++serial),owner:crew?"driver":"passenger",hooks,
        mode:crew?"driving":"boarding",feet:[player.x,player.z],bodyYaw:player.yaw||0,
        travel:0,blend:0,notice:"",power:1,latch:true};
      if(crew)lease.bay=rail.passengerBays[0];
      else motion("boarding",[lease.feet.slice(),...pathAt(found.station)]);
      return true;
    }
    function reset(){if(!lease)return false;lease=null;return true;}
    function stopAt(train){return lease.stream.line.stations.find(s=>s.id===train.station);}
    function seat(train,blend){
      const bay=lease.bay;
      return local(carPose(train,bay.centre),.47+.33*blend,FLOOR,bay.seat);
    }
    function leave(hooks){
      if(!lease||!["driving","seated"].includes(lease.mode))return null;
      const train=present(lease.unit,lease.stream);
      if(!boarding(train))return null;
      const s=stopAt(train),sign=lease.stream.direction;
      if(lease.mode==="driving"){
        for(const longitudinal of [...rail.crewDoors].sort((a,b)=>b-a)){
          const p=landing(s,atStop(s,sign,longitudinal,rail.platformHalf-.92),hooks);
          if(!p)continue;
          const spawn={...p,yaw:Math.atan2(-sign*s.dz,-sign*s.dx),pitch:-.07};
          if(!hooks.placePlayer(spawn))continue;
          reset();return spawn;
        }
        return null;
      }
      const exit=pathAt(s);
      if(!landing(s,exit[0],hooks))return null;
      lease.station=s;lease.notice="";
      const feet=seat(train,1);
      lease.feet=[feet[0],feet[2]];
      motion("leaving",exit.reverse());
      return "pending";
    }
    function walk(dt){
      const t=present(lease.unit,lease.stream);
      const leaving=lease.mode==="leaving";
      const {stepOn,smooth}=passengerTools;
      lease.elapsed+=dt;
      if(leaving&&lease.elapsed<.46){
        lease.blend=1-smooth(lease.elapsed/.46);
        const feet=seat(t,lease.blend);
        lease.feet=[feet[0],feet[2]];
        return;
      }
      const walkTime=Math.max(0,lease.elapsed-(leaving?.46:0));
      const distance=Math.min(lease.path.length,walkTime*2.22),moved=distance-lease.distance;
      lease.distance=distance;lease.travel+=moved;lease.speed=moved/dt;
      if(moved>0)stepOn(lease,distance,dt);
      lease.blend=0;
      if(distance<lease.path.length)return;
      if(leaving){
        const {hooks,station:s,stream}=lease,sign=stream.direction;
        const p=landing(s,lease.feet,hooks);
        if(p&&hooks.placePlayer({...p,yaw:Math.atan2(-sign*s.dz,-sign*s.dx),pitch:-.07})){reset();return;}
        lease.notice="站台暂时受阻，已退回原座";
        motion("boarding",lease.points.slice().reverse());return;
      }
      lease.blend=smooth((walkTime-lease.path.length/2.22)/.53);
      const at=seat(t,lease.blend);
      lease.feet=[at[0],at[2]];lease.bodyYaw=-Math.PI/2-t.yaw;
      if(lease.blend===1){lease.mode="seated";lease.notice="";}
    }
    function vehicle(){
      if(!lease)return null;
      const {unit,stream,mode,bay,rideId,notice,id}=lease;
      const train=present(unit,stream),station=stopAt(train),toward=train.next;
      const driver=mode==="driving",seated=mode==="seated";
      const canLeave=(seated||driver)&&boarding(train)&&(driver?
        rail.crewDoors.some(door=>landing(station,atStop(station,stream.direction,door,rail.platformHalf-.92),lease.hooks)):
        !!landing(station,pathAt(station)[0],lease.hooks));
      const interchange=station?.id==="icey-jct"||station?.id==="icey"||toward.id==="icey"||toward.id==="icey-jct";
      const detail=mode==="boarding"?"穿过车门，正在入座":mode==="leaving"?"正在下车":
        canLeave?"车门已开":station?"停站调整":driver?"调度员见习 · W 提速 / S 放缓":"列车运行中";
      const common={id,kind:driver?"train":"train-ride",aboard:true,lineId:stream.line.id,rideId,
        label:(driver?"调度员见习 · ":"搭乘 ")+stream.line.name,detail,notice,phase:mode,
        pose:train,position:{x:train.x,y:train.y+FLOOR,z:train.z},direction:stream.direction,
        station:train.station,stationId:train.station,stationName:station?.name||null,
        nextStationId:toward.id,nextStation:toward.name,distanceToNext:train.remaining,
        transferLineId:interchange?(stream.line===LINES[0]?"L2":"L1"):null,
        speed:train.speed,braking:train.braking,secondsToDeparture:train.secondsToDeparture,
        canLeave,doors:train.open===1,doorOpen:train.open,canReverse:false};
      if(driver){
        common.cabPose=carPose(train,30.75);
        common.camera={eye:[-.50,2.23,7.99],followPoint:[0,1.7,29],distance:22,height:6,look:-.09};
      }else{
        const car=carPose(train,bay.centre),feet=seated?seat(train,1):[lease.feet[0],lease.station.y,lease.feet[1]];
        common.passenger={x:feet[0],y:feet[1],z:feet[2],bodyYaw:seated?-Math.PI/2-car.yaw:lease.bodyYaw,
          mode:seated?"ride":lease.speed>.05?"walk":"wait",speed:seated?0:lease.speed,travel:lease.travel,seatBlend:lease.blend};
        common.camera={car,seat:bay.seat,door:bay.door-bay.centre,halfWidth:rail.carHalfWidth};
      }
      return common;
    }

    function dispatch(seconds,flags,feet){
      if(!Number.isFinite(seconds)||!(seconds>0))return;
      const platform=!lease?platformAt(feet):null;
      // A render hitch is not an excuse for a longer station wait. Use the
      // active wall-clock delta sent by the page, but bounded substeps.
      // A long post can cover an entire door cycle. Reserve only the
      // incoming consist for this one returned frame, with a usable
      // reaction margin. Followers still obey the normal separation pass.
      // Already visible doors are not re-reserved on every subsequent post.
      let left=Math.min(seconds,MAX_FRAME);
      const windows=platform&&left>1?streams.map(stream=>stream.line===platform.line?{left}:null):null;
      while(left>1e-7){
        const dt=Math.min(left,.08);
        for(const stream of streams)stream.advance(dt,platform,lease?.stream===stream?lease:null,
          flags,approach,windows?.[stream.index]);
        if(lease&&(lease.mode==="boarding"||lease.mode==="leaving"))walk(dt);
        left-=dt;
      }
    }
    function action(name){
      if(!lease||!["seated","driving"].includes(lease.mode))return false;
      const train=present(lease.unit,lease.stream);
      if(name==="skip"){
        lease.stream.moveAll(train.untilNext+DOOR+.03);
        lease.power=1;lease.latch=true;
        lease.station=train.next;
        return true;
      }
      if(name==="train"&&!boarding(train)){
        lease.mode=lease.mode==="seated"?"driving":"seated";
        lease.power=1;lease.latch=true;lease.blend=1;
        return true;
      }
      return false;
    }
    function status(player){
      if(lease)return null;
      const location=platformAt(player);
      if(!location)return null;
      const {line,station:s,across}=location;
      const stream=streams.find(t=>t.line===line&&t.direction===(across<0?-1:1));
      const seconds=stream.estimate(s);
      const leg=stream.schedule.legs.find(l=>l.station===s);
      const acrossChange=s.id==="icey"?"上楼换 1 号线":s.id==="icey-jct"?"下楼换 2 号线":"";
      const opening=seconds?seconds+" 秒内进站":"车门已开";
      return {label:s.name,lineId:line.id,stationId:s.id,nextStationId:leg.next.id,
        detail:[line.name,"往 "+(leg.next.id==="ghost404"?"4?4":leg.next.name),opening,acrossChange].filter(Boolean).join(" · ")};
    }

    function nearby(camera,draw){
      for(const stream of streams)for(const unit of stream.units){
        const t=present(unit,stream);
        const distance=Math.hypot(t.x-camera[0],t.y-camera[1],t.z-camera[2]);
        if(distance>1450||Math.abs(t.y-camera[1])>300)continue;
        draw(t,distance);
      }
    }
    function controls(crew){
      const owner=crew?"driver":"passenger";
      return {candidate:(p,h)=>candidate(p,h,crew),board:(id,p,h)=>board(id,p,h,crew),
        update:()=>vehicle(),vehicle:()=>lease?.owner===owner?vehicle():null,leave,reset,action,status};
    }
    return Object.freeze({...controls(true),dispatch,nearby,carPose,
      passengers(tools){passengerTools=tools;return Object.freeze(controls(false));},
      pose:(index,unit)=>present(streams[index].units[unit],streams[index]),
      arrival:(index,stationId)=>{
        const stream=streams[index],s=stream.line.stations.find(station=>station.id===stationId);
        return s?stream.eta(s).seconds:null;
      }});
  }
  return Object.freeze({create,SCHEDULES,carPose,platformAt,frameClock,MIN_GAP,MAX_HEADWAY,DWELL,DOOR,BOARD_END});
});
