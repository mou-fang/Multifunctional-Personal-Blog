/* Fire response at each landing site, driven by the same clock as the impact. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-events.js"):root.CityShuttleEvents);
  if(node)module.exports=api;
  if(root)root.CityShuttleMeteorFire=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Events){
  "use strict";
  var ID="meteor-fire-engine",SUPPORT_ID="meteor-rescue-van",PI=Math.PI,SUPPORT_GAP=13.8;
  // The vehicle stays on the shoulder. Crews cross the curb on foot and approach from the side.
  var RESPONSE={
    building:{
      road:[2045,2010,-1183.1],side:1,ground:.41,
      crew:[[[2006.8,-1179.5],[2005,-1176.8],[2004.8,-1173.3]],[[2007.6,-1179.85],[2006.6,-1176.65],[2005.95,-1173.65]]],
      fires:[[2003.55,-1171.90,1,0,0,0],[2004.73,-1170.27,.76,1,.35,0],
        [2003.27,-1170.22,.73,0,1.35,.27],[2005.62,-1170.67,.77,1,2.8,.43],
        [2006.26,-1170.79,.70,1,4.3,.69]]
    },
    road:{
      road:[-579,-536,-1056.2],side:-1,ground:.27,
      crew:[[[-530.5,-1050.1],[-526.9,-1050.1]],[[-531.55,-1050.45],[-527.20,-1050.60],[-526.92,-1049.14]]],
      fires:[[-524.61,-1049.05,1,0,0,0],[-524.87,-1047.18,.72,1,.44,0],
        [-526.27,-1048.85,.63,0,1.6,.21],[-525.45,-1046.03,.72,1,2.5,.41],
        [-527.02,-1046.82,.61,1,4.6,.71]]
    },
    wild:{
      road:[-2319,-2276,-623.5],side:-1,ground:.09,
      crew:[[[-2274.96,-609.3],[-2275.01,-598.6],[-2276.83,-596.12]],[[-2274.22,-609.3],[-2274.35,-598.0],[-2276.09,-595.52]]],
      fires:[[-2279.24,-593.65,1,0,0,0],[-2280.62,-592.38,.86,1,.59,0],
        [-2279.96,-594.62,.68,0,1.6,.16],[-2281.18,-593.57,.85,1,2.5,.34],
        [-2282.57,-594.25,.79,1,4.05,.62]]
    }
  };
  var UNIFORM=Events.RESPONDER;
  var CREW=[UNIFORM,{...UNIFORM,id:"meteor-fire-backup",height:1.72,helmet:[.73,.59,.23]},
    {...UNIFORM,id:"meteor-pump-operator",height:1.79,helmet:[.74,.73,.66]}];
  var RESCUE={...UNIFORM,id:"meteor-fire-lookout",height:1.76,helmet:[.80,.78,.65]};
  var HOSE={material:13,solid:false},FLAME={material:33,wx:129,solid:false},SMOKE={material:32,solid:false};
  var WATER={material:34,detail:.56,solid:false},WET={material:35,detail:.49,solid:false};
  var HOSE_COLORS=[[.70,.49,.26],[.59,.53,.39]];
  var LABELS={arrival:"消防车正在赶来",deploy:"消防员正在铺设水带",suppress:"消防员正在压制火势",
    cool:"火势已控制，正在冷却现场",leave:"消防员正在收队",complete:"消防处置完成"};

  function clamp(t){return Math.min(1,Math.max(0,t));}
  function ease(t){t=clamp(t);return t*t*(3-2*t);}
  function blend(a,b,t){return a+(b-a)*t;}
  function radius(point,camera){return Math.hypot(point[0]-camera[0],point[2]-camera[2]);}
  function add(a,b,t){return a.map(function(v,i){return blend(v,b[i],t);});}
  function offset(pose,x,y,z){
    var sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw);
    return [pose.x+x*cos+z*sin,pose.y+y,pose.z-x*sin+z*cos];
  }
  function groundAt(hooks,x,z,y){
    var y2=hooks?.ground?.(x,z,y+.97);
    return Number.isFinite(y2)&&Math.abs(y2-y)<1.2?y2:y;
  }
  function crewGround(hooks,x,z,y){
    var base=groundAt(hooks,x,z,y),height=base;
    // The access roads run east–west. Probe the narrow curb top as well as the wider sidewalk.
    for(var step=-.30;step<=.31;step+=.06)
      height=Math.max(height,groundAt(hooks,x,z+step,base));
    return height;
  }
  function makePath(points){
    var at=0,lanes=[];
    for(var i=1;i<points.length;i++){
      var a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
      if(length<.007)continue;
      lanes.push({a:a,b:b,start:at,length:length,yaw:Math.atan2(dx,dz)});
      at+=length;
    }
    return {pieces:lanes,length:at};
  }
  function walkPoint(path,travel){
    var lane=path.pieces.find(function(p){return travel<p.start+p.length;})||path.pieces.at(-1);
    return {point:add(lane.a,lane.b,clamp((travel-lane.start)/lane.length)),yaw:lane.yaw};
  }
  function sound(id,kind,where,radius,gain,pitch,extra){
    return {id:ID+"-"+id,kind:kind,x:where[0],y:where[1],z:where[2],radius:radius,gain:gain,pitch:pitch,...extra};
  }
  function hoseJoin(b,id,a,z,width,color,options){
    if(Math.hypot(a[0]-z[0],a[1]-z[1],a[2]-z[2])>.004)b.beam(id,a,z,width,color,options);
  }

  function drawRescue(b,pose,time,distance,staged,reducedMotion){
    b.site(SUPPORT_ID,"消防救援器材车",pose.x,pose.z,"携带救援器材的道路保障车",function(){
      var e=new Actors.Emitter(b,pose,""),red=[.55,.14,.102],gray=[.44,.49,.48],dark=[.105,.126,.128];
      if(distance>650){e.part("body",[0,1.43,0],[2.05,2.04,5.14],red);return;}
      var panel={material:21,solid:true},trim={material:21},lamp={material:6};
      e.part("cab",[0,1.38,1.63],[2.01,1.52,1.57],red,panel);
      e.part("equipment-body",[0,1.46,-.74],[2.05,1.91,3.10],red,panel);
      e.part("engine-cover",[0,.97,2.30],[2.02,.63,.68],red,{...panel,pitch:-.13});
      e.part("windshield",[0,1.75,2.432],[1.76,.56,.028],[.23,.34,.36],{material:16,pitch:-.09});
      e.part("front-step",[0,.44,2.62],[2.04,.17,.26],gray,trim);
      e.part("rear-step",[0,.46,-2.39],[2.04,.17,.25],gray,trim);
      e.part("shutter-back",[0,1.43,-2.31],[1.61,1.11,.043],gray,{material:22,wy:.098});
      e.part("work-light",[0,2.24,-2.32],[.62,.08,.055],[.88,.83,.65],{...lamp,emission:staged?1.36:.20});
      for(var side of [-1,1]){
        var alive=reducedMotion||Math.sin(time*12+side*.6+(staged?1.1:0))>0;
        e.part("headlamp-"+side,[side*.73,.96,2.656],[.33,.147,.043],[.84,.85,.70],{...lamp,emission:1.21});
        e.part("safety-beacon-"+side,[side*.51,2.53,.89],[.43,.118,.26],[.94,.51,.13],{...lamp,emission:alive?2.15:.17,parameter:13});
        e.part("side-window-"+side,[side*1.01,1.745,1.69],[.026,.50,.94],[.25,.36,.36],{material:16});
        e.part("locker-"+side,[side*1.046,1.47,-.8],[.022,.9,2.16],gray,{material:22,wy:.121});
        e.part("stripe-"+side,[side*1.05,.80,-.68],[.03,.122,3.10],[.81,.65,.35],trim);
        e.part("rear-light-"+side,[side*.87,.64,-2.365],[.19,.17,.04],[.9,.21,.12],{...lamp,emission:staged?1.23:.44});
        for(var wheelZ of [-1.61,1.67]){
          e.part("wheel-"+side+"-"+wheelZ,[side*.95,.386,wheelZ],[.78,.23,.78],dark,{shape:2,roll:PI/2,material:13});
          e.part("hub-"+side+"-"+wheelZ,[side*1.073,.386,wheelZ],[.41,.036,.41],gray,{shape:2,roll:PI/2,material:21});
        }
        if(distance<120)for(var i=0;i<3;i++){
          var x=side*(.782+i*.065),y=.91+i*.22;
          e.beam("rear-chevron-"+side+"-"+i,[x-.074,y-.07,-2.346],[x+.071,y+.082,-2.346],.061,
            i%2?[.82,.68,.44]:[.72,.22,.12],{material:6,emission:.42});
        }
      }
    });
  }

  function create(){
    var config=null,phase="idle",elapsed=0,started=0,crew=[],truck=null,speed=0,travel=0;
    var fires=[],exitSlots=[],pressure=0,thermal=0,groundHooks=null,prepared=false;
    var doors=0,boarded=[0,0,0],roadLength=1,support=null;
    function reset(){
      config=null;phase="idle";elapsed=0;crew=[];truck=null;fires=[];exitSlots=[];groundHooks=null;
      speed=0;travel=0;pressure=0;thermal=0;doors=0;boarded=[0,0,0];prepared=false;support=null;
    }
    function enter(next){phase=next;elapsed=0;}
    function start(site,size,sequence){
      var route=RESPONSE[site?.kind];
      reset();
      if(!route)return false;
      config=route;
      thermal=clamp((size-5.31)/12.39);
      var [a,z,xz]=config.road;
      roadLength=Math.abs(a-z);
      truck={x:a,y:.27,z:xz,yaw:Math.sign(z-a)*PI/2,pitch:0,roll:0};
      exitSlots=[[config.side*1.86,0,2.38],[config.side*1.88,0,1.37],[-1.86,0,2.38]];
      fires=config.fires.filter(function(p){return thermal+1e-6>=p[5];}).map(function(p){
        return {point:[p[0],config.ground,p[1]],heat:0,max:p[2]*(.57+thermal*.43),line:p[3],
          ignition:p[4]+(p[5]?(sequence??0)%3*.13:0),lit:false,coolAge:0,water:0};
      });
      if(thermal>=.52)support={stage:"waiting",pose:null,travel:0,speed:0,age:0};
      started=null;
      enter("arrival");
      return true;
    }
    function dockPose(distance,hooks){
      var x=blend(config.road[0],config.road[1],clamp(distance/roadLength)),z=config.road[2];
      var y=groundAt(hooks,x,z,truck.y),front=Math.sin(truck.yaw)*3.15;
      var tailY=groundAt(hooks,x-front,z,y),noseY=groundAt(hooks,x+front,z,y);
      return {...truck,x:x,y:y,pitch:Math.atan2(tailY-noseY,6.30)};
    }
    function drive(dt,returning,hooks){
      var remain=returning?travel:roadLength-travel,direction=returning?-1:1;
      var peek=dockPose(travel+direction*Math.min(remain,Math.max(3.8,speed*.68)),hooks);
      var limit=returning?5.6:9.25,target=Math.min(limit,Math.sqrt(2*3.8*remain));
      if(remain>1.4&&hooks?.blocked?.(peek,ID))target=0;
      speed+=Math.max(-dt*5.8,Math.min(dt*3.05,target-speed));
      var moved=Math.min(remain,speed*dt);
      travel+=direction*moved;
      truck=dockPose(travel,hooks);
      if(remain-moved>.053)return false;
      travel=returning?0:roadLength;
      truck=dockPose(travel,hooks);
      speed=0;
      return true;
    }
    function supportDrive(dt,hooks){
      if(!support||support.stage==="gone")return;
      var leaving=phase==="leave";
      if(support.stage==="waiting"){
        if(leaving){support.stage="gone";return;}
        if(travel<SUPPORT_GAP+4)return;
        support.stage="approach";
      }
      if(support.stage==="staged"&&!leaving){support.age+=dt;return;}
      var goal=leaving?0:Math.max(0,travel-SUPPORT_GAP),remaining=Math.abs(goal-support.travel),dir=leaving?-1:1;
      var peek=dockPose(support.travel+dir*Math.min(remaining,Math.max(2.3,support.speed*.63)),hooks);
      var target=Math.min(8.3,Math.sqrt(5.2*remaining));
      if(hooks?.blocked?.(peek,SUPPORT_ID))target=0;
      support.speed+=Math.max(-4.8*dt,Math.min(3.3*dt,target-support.speed));
      support.travel+=dir*Math.min(remaining,support.speed*dt);
      if(leaving||support.travel>=.04)support.pose=dockPose(support.travel,hooks);
      if(remaining>.045)return;
      if(leaving){support.stage="gone";support.pose=null;}
      else if(phase!=="arrival"){support.stage="staged";support.age=0;}
    }
    function beginCrew(hooks){
      var side=config.side;
      crew=CREW.map(function(profile,i){
        var from=offset(truck,...exitSlots[i]);
        var markers=i<2?config.crew[i]:[
          [offset(truck,-1.92,0,-.4)[0],offset(truck,-1.92,0,-.4)[2]],
          [offset(truck,-1.92,0,-2.6)[0],offset(truck,-1.92,0,-2.6)[2]]
        ];
        var points=[[from[0],groundAt(hooks,from[0],from[2],truck.y),from[2]],...markers.map(function(p){
          return [p[0],groundAt(hooks,p[0],p[1],config.ground),p[1]];
        })];
        var path=makePath(points);
        return {path:path,progress:0,profile:profile,walked:0,direction:truck.yaw,pose:null,
          hot:fires.find(function(spot){return spot.line===i;})};
      });
      enter("deploy");
    }
    function crewPos(agent,index,hooks,reverse,dt){
      var on=walkPoint(agent.path,agent.progress),p=on.point;
      var end=agent.progress>=agent.path.length-.08;
      var target=agent.hot?.point;
      var pointing=end&&target&&!reverse;
      var yaw=pointing?Math.atan2(target[0]-p[0],target[2]-p[2]):on.yaw+(reverse?PI:0);
      if(end&&index===2&&!reverse)yaw=truck.yaw+PI/2;
      var diff=Math.atan2(Math.sin(yaw-agent.direction),Math.cos(yaw-agent.direction));
      agent.direction+=Math.sign(diff)*Math.min(Math.abs(diff),dt*(pointing?3.2:6));
      agent.onTarget=pointing&&Math.abs(diff)<.17;
      var y=crewGround(hooks,p[0],p[2],p[1]),rise=(agent.profile.height/1.77)*1.15;
      var hosePitch=pointing?Math.atan2(target[1]+.42-y-rise,Math.hypot(target[0]-p[0],target[2]-p[2])):0;
      return {x:p[0],y:y,z:p[2],yaw:agent.direction,hosePitch:hosePitch};
    }
    function moveCrew(dt,hooks,reverse){
      var done=true;
      crew.forEach(function(agent,i){
        var pause=(reverse?2-i:i)*.56;
        var pace=i===0?3.86:i===1?3.56:2.2;
        var dockAge=elapsed-pause;
        if(!reverse){
          boarded[i]=ease(dockAge/.9);
          if(dockAge<.91){done=false;return;}
        }
        var old=agent.progress,goal=reverse?0:agent.path.length;
        if(dockAge>0)agent.progress+=Math.sign(goal-old)*Math.min(Math.abs(goal-old),pace*dt);
        agent.walked+=Math.abs(agent.progress-old);
        var at=agent.progress===goal;
        if(reverse&&at){agent.boardAge=(agent.boardAge||0)+dt;boarded[i]=1-ease(agent.boardAge/.88);}
        agent.pose=boarded[i]>=1?crewPos(agent,i,hooks,reverse,dt):null;
        done=done&&at&&(!reverse||boarded[i]<=.001);
      });
      doors=reverse?crew.some(function(a){return a.progress<.9;})?1:0:
        ease(elapsed/.45)*(1-ease((elapsed-1.95)/.55));
      return done;
    }
    function grow(dt,age){
      fires.forEach(function(hot){
        if(age<hot.ignition)return;
        if(!hot.lit){hot.lit=true;hot.heat=hot.max*(hot.ignition<.75?.68:.19);}
        hot.heat=Math.min(hot.max,hot.heat+dt*(.039+thermal*.034));
      });
    }
    function coolWithHoses(dt,hooks){
      pressure=Math.min(1,elapsed/.82);
      crew.slice(0,2).forEach(function(agent,index){
        if(!agent.hot||agent.hot.heat<.005){
          // Hold a short sweep so the water jet follows the nozzle between separate fuel beds.
          if(agent.hot&&agent.hot.coolAge<.24)return;
          var next=fires.find(function(spot){return spot.line===index&&spot.heat>=.005;});
          if(!next)return;
          agent.hot=next;
        }
        agent.pose=crewPos(agent,index,hooks,false,dt);
        if(!agent.onTarget)return;
        agent.hot.heat=Math.max(0,agent.hot.heat-dt*pressure*(.32-index*.025-thermal*.023));
        agent.hot.water=Math.min(1,agent.hot.water+dt*pressure*.46);
      });
    }
    function update(dt,time,hooks){
      if(!config||dt<=0)return;
      if(started===null)started=time;
      groundHooks=hooks;elapsed+=dt;
      if(!prepared){
        for(var hot of fires)hot.point[1]=groundAt(hooks,hot.point[0],hot.point[2],hot.point[1]);
        prepared=true;
      }
      if(phase==="arrival"||phase==="deploy")grow(dt,time-started);
      for(var hot of fires)if(hot.lit&&hot.heat<.005)hot.coolAge+=dt;
      if(phase==="arrival"){
        if(drive(dt,false,hooks))beginCrew(hooks);
      }else if(phase==="deploy"){
        if(moveCrew(dt,hooks,false)){doors=0;enter("suppress");}
      }else if(phase==="suppress"){
        coolWithHoses(dt,hooks);
        if(fires.every(function(hot){return hot.heat<.005;})){pressure=0;enter("cool");}
      }else if(phase==="cool"){
        if(elapsed>=2.1)enter("pack");
      }else if(phase==="pack"){
        if(moveCrew(dt,hooks,true)){doors=0;enter("leave");}
      }else if(phase==="leave"){
        if(drive(dt,true,hooks)&&(!support||support.stage==="gone"))enter("complete");
      }
      supportDrive(dt,hooks);
    }
    function status(){
      var heat=fires.reduce(function(max,hot){return Math.max(max,hot.heat);},0);
      return {phase:phase,heat:heat,secured:["idle","cool","pack","leave","complete"].includes(phase),
        label:phase==="pack"?LABELS.leave:LABELS[phase]};
    }
    function hazards(){
      var response=truck&&phase!=="complete"?[{id:ID,pose:truck,halfWidth:1.34,halfLength:4.48}]:[];
      if(support?.pose)response.push({id:SUPPORT_ID,pose:support.pose,halfWidth:1.1,halfLength:2.78});
      return response;
    }

    function drawHotspot(b,hot,index,time,distance){
      if(!hot.lit)return;
      var heat=hot.heat,steam=Math.max(0,1-hot.coolAge/8)*hot.water;
      var smoke=heat*.77,small=distance<110;
      b.site("meteor-hotspot-"+index,"陨石现场周边起火处",0,0,"受撞击影响的近地火苗、烟羽与降温后的水迹",function(){
        var [x,y,z]=hot.point,fireWidth=(.68+hot.max*.60)*(1+thermal*.34);
        if(heat>.005){
          var count=small?heat>.48?9:5:3;
          for(var i=0;i<count;i++){
            var spin=i*2.4+index*1.82,band=i%3,lean=.28+.13*Math.sin(i+time*4);
            var height=(.17+heat*(1.68+thermal*1.15))*(.69+.35*Math.sin(time*5+i*3.1+index));
            var dx=Math.cos(spin)*fireWidth*(.18+.19*band),dz=Math.sin(spin)*fireWidth*(.15+.19*band),width=(.08+heat*.33)*(1+(band===1?.19:0));
            b.ball("flame-"+i,x+dx+lean*.39,y+height*.27,z+dz,width*1.28,height*.63,width*.92,
              [.915,.30+(i%2)*.19,.055],{...FLAME,roll:Math.sin(i+time*2.8)*.27,pitch:.11+i*.014});
            if(small&&i%3===0)
              b.ball("tongue-"+i,x+dx+lean*.64,y+height*.81,z+dz-.07,width*.58,height*.41,width*.48,
                [.82,.23,.061],{...FLAME,roll:Math.sin(i+time*3.2)*.29,pitch:.27});
          }
          b.ball("warm-pavement",x,y+.67,z,.034,.042,.034,[1,.43,.11],
            {material:6,emission:1.65+heat*.85,parameter:11+heat*8,solid:false});
          if(small&&heat>.20)for(var i=0;i<5;i++){
            var p=(time*.66+i*.287)%1,angle=i*2.39,reach=.3+p*(1.15+heat*.32);
            b.ball("sparks-"+i,x+Math.sin(angle)*reach+p*.51,y+.27+p*(2.5+heat*1.9),z+Math.cos(angle)*reach,
              .022,.047,.025,[1,.51,.12],{material:6,emission:(1-p)*1.7,solid:false});
          }
        }
        if(smoke>.01){
          for(var i=0;i<(small?9:5);i++){
            var part=(time*.225+i*.139+index*.33)%1;
            var drift=part*part*(3.7+thermal*2.4),lift=part*(5.1+thermal*4.2)+.37;
            var color=config===RESPONSE.building?[.205,.189,.172]:config===RESPONSE.road?[.24,.228,.217]:[.313,.293,.244];
            var size=(.38+part*1.41)*(1+thermal*.53);
            b.ball("plume-"+i,x+drift+Math.sin(i*1.7+time*.73)*part*.39,y+lift,
              z-part*1.11+Math.cos(i*2.16+time*.42)*part*.33,size,size*.97,size*.86,color,
              {...SMOKE,detail:smoke*(1-part)*.85,phase:i+time*.05});
          }
        }
        if(steam>.035&&distance<270){
          for(var j=0;j<(small?7:4);j++){
            var life=(time*.67+j*.214+index*.32)%1,loft=.32+life*(2.8+hot.max*1.35),span=.29+life*.84;
            b.ball("steam-"+j,x+life*1.2+Math.cos(j*2.4)*span*.4,y+loft,z-life*.62+Math.sin(j*2.4)*span*.35,
              span,span*.66,span*.77,[.72,.75,.72],{...SMOKE,detail:steam*(1-life)*.52});
          }
        }
        if(hot.water>.04&&distance<175){
          var runoff=config===RESPONSE.wild?.65:1;
          for(var n=0;n<4;n++){
            var length=(.41+n*.24)*runoff*(.62+hot.water*.53);
            b.ball("runoff-"+n,x-.35*n,y+.029+n*.011,z-.43*n,
              length,.022,length*.51,[.21,.24,.24],{...WET,detail:.18+hot.water*.49,yaw:index*1.6});
          }
        }
      });
    }
    function drawLine(b,agent,index,time){
      var coupling=offset(truck,-1.31,.82,-2.5),under=offset(truck,-1.82,.092,-2.665),
        aft=offset(truck,config.side*1.89,.089,-4.54),clearance=offset(truck,-1.91,.084,-4.54);
      var pins=[coupling,under,clearance,aft];
      if(config.side<0)pins.splice(2,2);
      var traversed=agent.progress;
      for(var at=0;at<traversed;at+=1.24){
        var pin=walkPoint(agent.path,at).point;
        pin[1]=groundAt(groundHooks,pin[0],pin[2],pin[1])+.062;
        pins.push(pin);
      }
      var p=agent.pose,usingHose=phase==="suppress"||phase==="cool";
      pins.push([p.x,p.y+.065,p.z]);
      if(usingHose)pins.push(Actors.hoseInlet(p,agent.profile));
      b.site("meteor-fire-hose-"+index,"水罐车到喷嘴的水带",0,0,"水带经过路肩并跟随消防员的位置放出",function(){
        for(var segment=1;segment<pins.length;segment++){
          hoseJoin(b,"webbing-"+segment,pins[segment-1],pins[segment],index?.082:.099,HOSE_COLORS[index],HOSE);
          if(segment>2&&segment%5===0)b.cylinder("hose-joint-"+segment,...pins[segment],.068,.11,.068,[.58,.57,.51],
            {material:21,pitch:PI/2,yaw:p.yaw,solid:false});
        }
        if(!usingHose||pressure<.06||!agent.onTarget||agent.hot.heat<.005)return;
        var from=Actors.hoseOutlet(p,agent.profile),point=agent.hot.point,to=[point[0],point[1]+.42,point[2]];
        var previous=from;
        for(var j=1;j<=13;j++){
          var t=j/13,center=add(from,to,t);
          center[1]+=Math.sin(t*PI)*.10;
          hoseJoin(b,"jet-core-"+j,previous,center,.039+pressure*.040,[.73,.82,.82],{...WATER,detail:.71});
          previous=center;
        }
        for(var i=0;i<18;i++){
          var angle=i*2.4,t=(time*2.52+i*.191)%1,spread=t*t*(.071+(i%4)*.048);
          var drop=add(from,to,t),ripple=Math.sin(t*PI)*.10;
          b.ball("jet-droplet-"+i,drop[0]+Math.cos(angle)*spread,drop[1]+ripple+Math.sin(angle)*spread*.51,
            drop[2]+Math.sin(angle)*spread,.036+.014*t,.028+.016*t,.041+.012*t,[.72,.81,.81],WATER);
          var life=(time*1.78+i*.381)%1,r=life*(.47+(i%4)*.153);
          b.ball("impact-droplet-"+i,to[0]+Math.cos(angle)*r,to[1]-.20+Math.sin(life*PI)*.73,to[2]+Math.sin(angle)*r,
            .042+life*.025,.030+life*.014,.044,[.69,.76,.77],WATER);
        }
      });
    }
    function drawSupport(b,camera,time,audio){
      if(!support?.pose)return 0;
      var pose=support.pose,point=[pose.x,pose.y,pose.z],distance=radius(point,camera),shots=groundHooks?.reducedMotion;
      if(distance>1150)return 0;
      var staged=support.stage==="staged"&&phase!=="leave";
      drawRescue(b,pose,time,distance,staged,shots);
      if(distance<115)audio.push(sound("rescue-diesel","truck",offset(pose,0,1.0,2.38),115,
        staged?.13:.33,.92+support.speed*.025));
      if(!staged||support.age<.61||distance>115)return 0;
      var side=config.side,step=ease((support.age-.61)/1.03);
      var lookout=offset(pose,side*(1.48+step*.76),0,.97+step*.45);
      var y=crewGround(groundHooks,lookout[0],lookout[2],lookout[1]);
      var look={x:lookout[0],y:y,z:lookout[2],yaw:pose.yaw+(1-step)*(PI/2)*side};
      Actors.drawPerson(b,"meteor-support-lookout",look,RESCUE,step<1?"walk":"phone",time,step<1?1.4:0,distance,step*.88);
      if(support.age>1.9&&distance<108)b.site("meteor-support-cones","救援器材车旁的警示锥",0,0,"消防支援人员守住后方车道",function(){
        for(var i=0;i<2;i++){
          var base=offset(pose,side*(1.03+i*.43),0,-3.36-i*1.41);
          base[1]=groundAt(groundHooks,base[0],base[2],base[1]);
          b.part("base-"+i,base[0],base[1]+.034,base[2],.39,.067,.35,[.22,.19,.17],HOSE);
          b.ball("cone-"+i,base[0],base[1]+.28,base[2],.136,.272,.128,[.84,.35,.123],HOSE);
          b.cylinder("tape-"+i,base[0],base[1]+.36,base[2],.106,.059,.098,[.84,.80,.65],HOSE);
        }
      });
      return 1;
    }
    function draw(b,camera,time){
      var audio=[],visiblePeople=0,visibleVehicles=0;
      var active=Boolean(config&&phase!=="complete");
      if(!config)return {audio:audio,visiblePeople:0,visibleVehicles:0,people:0,vehicles:0};
      var truckPoint=[truck.x,truck.y,truck.z],nearTruck=radius(truckPoint,camera);
      if(active&&nearTruck<1500){
        visibleVehicles++;
        var spec={siteId:"meteor-engine",exits:exitSlots,speed:speed,alert:phase==="arrival"&&!groundHooks?.reducedMotion,
          parked:speed<.1,crew:UNIFORM,crewProgress:boarded,doors:doors};
        Events.drawEngine(b,truck,spec,time,nearTruck);
        if(nearTruck<400&&phase==="arrival")audio.push(sound("siren","siren",offset(truck,0,3.2,2.55),400,.55,1.06));
        if(nearTruck<160)audio.push(sound("diesel","truck",offset(truck,0,1.35,1.55),160,speed>.1?.52:.24,.69+speed*.029));
        if(nearTruck<95&&(phase==="suppress"||phase==="deploy"))
          audio.push(sound("pump","hose",offset(truck,-1.33,1.04,-2.5),95,phase==="suppress"?.25:.09,.72));
      }
      if(active&&nearTruck<210)crew.forEach(function(agent,index){
        var at=agent.pose;
        if(!at)return;
        var measure=Math.hypot(at.x-camera[0],at.z-camera[2]);
        if(measure>180)return;
        var enRoute=phase==="deploy"&&agent.progress<agent.path.length-.045||phase==="pack";
        var mode=enRoute?(index===2?"walk":"run"):index===2?"collect":"hose";
        Actors.drawPerson(b,"meteor-firefighter-"+index,at,agent.profile,mode,time,enRoute?(index===2?2.2:3.5):0,measure,agent.walked);
        visiblePeople++;
        if(index<2&&measure<135)drawLine(b,agent,index,time);
        if(index<2&&pressure>.06&&agent.onTarget&&agent.hot.heat>.005&&measure<100)
          audio.push(sound("nozzle-"+index,"hose",Actors.hoseOutlet(at,agent.profile),100,.39+pressure*.14,1.02+index*.07));
      });
      if(support?.pose&&radius([support.pose.x,support.pose.y,support.pose.z],camera)<1150){
        visibleVehicles++;
        visiblePeople+=drawSupport(b,camera,time,audio);
      }
      fires.forEach(function(hot,index){
        var near=radius(hot.point,camera);
        if(near<700)drawHotspot(b,hot,index,time,near);
      });
      for(var line=0;line<2;line++){
        var hottest=fires.reduce(function(best,hot){return hot.line===line&&(!best||hot.heat>best.heat)?hot:best;},null);
        if(hottest&&hottest.heat>.005&&radius(hottest.point,camera)<170)
          audio.push(sound("burning-"+line,"fire",hottest.point,170,.23+hottest.heat*.35,.93+line*.12));
      }
      return {audio:audio,visiblePeople:visiblePeople,visibleVehicles:visibleVehicles,
        people:(active?CREW.length:0)+(support?.stage==="staged"&&phase!=="leave"?1:0),vehicles:(active?1:0)+(support?.pose?1:0)};
    }
    return Object.freeze({start:start,update:update,draw:draw,hazards:hazards,status:status,reset:reset});
  }
  return Object.freeze({create:create});
});
