/* Lift, hover, flight and touchdown against the same city that the player walks. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-helipads"):root.CityShuttleHelipads,
    node?require("./city-shuttle-rotorcraft"):root.CityShuttleRotorcraft,
    node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleHelicopterDrive=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Model,Actors){
  "use strict";

  var ID="training-helicopter",LABEL="海雀教练直升机",MAX_HEIGHT=1050,MAX_FORWARD=58;
  var FLAG={forward:1,back:2,left:4,right:8,brake:32,assist:64,up:256,down:512};
  var MANUAL=FLAG.forward|FLAG.back|FLAG.left|FLAG.right|FLAG.up|FLAG.down;
  var BODY=[[0,1.27,2.75,1.19],[0,1.47,.3,1.37],[0,1.60,-2.23,1.33],
    [0,1.36,3.79,.69],[0,2.27,-5.28,.62],[0,2.8,-8.58,.49],[.22,3.42,-9.30,.49],
    [-1.49,.36,-2.72,.24],[1.49,.36,-2.72,.24],[-1.49,.36,2.70,.24],[1.49,.36,2.70,.24]];
  var SKIDS=[[-1.49,0,-3.08],[1.49,0,-3.08],[-1.49,0,2.77],[1.49,0,2.77]];
  var ROTOR_RAYS=Array.from({length:12},function(_,i){
    var a=i*Math.PI/6;
    return [Math.sin(a)*Model.ROTOR_RADIUS,Model.HUB[1],Model.HUB[2]+Math.cos(a)*Model.ROTOR_RADIUS];
  });

  var SEA_X=5200,SEA_NORTH=-4620,SEA_SOUTH=4500;
  function waterEdge(p,margin){
    return Math.abs(p.x)>SEA_X-margin?(p.x<0?"西":"东"):p.z<SEA_NORTH+margin?"北":p.z>SEA_SOUTH-margin?"南":null;
  }
  function clamp(x,lo,hi){return Math.min(hi,Math.max(lo,x));}
  function approach(x,target,delta){return x+clamp(target-x,-delta,delta);}
  function wrap(x){return Math.atan2(Math.sin(x),Math.cos(x));}
  function localFrame(pose){
    var e=new Actors.Emitter(null,pose);
    return function(p){var q=e.point(p);return [pose.x+q[0],q[1],pose.z+q[2]];};
  }
  function distanceTo(pose,pad){return Math.hypot(pose.x-pad.x,pose.z-pad.z);}
  function nearest(pose){
    return Sites.PADS.reduce(function(a,b){return distanceTo(pose,a)<distanceTo(pose,b)?a:b;});
  }

  function clearFlight(pose,hooks){
    var point=localFrame(pose),hub=point(Model.HUB);
    if(!BODY.every(function(p){return hooks.clear(...point(p),p[3]);}))return false;
    return ROTOR_RAYS.every(function(p){
      var tip=point(p);
      return hooks.clear(...tip,.28)&&(!hooks.cameraClear||hooks.cameraClear(hub,tip)>.995);
    });
  }
  function groundBelow(hooks,pose,depth){
    return hooks.ground(pose.x,pose.z,pose.y+Model.SKID_Y+.55,depth);
  }
  function landingSurface(pose,hooks){
    var point=localFrame({...pose,pitch:0,roll:0});
    var floors=SKIDS.map(function(p){var q=point(p);return hooks.ground(q[0],q[2],pose.y+.66,1.24);});
    if(floors.some(function(h){return !Number.isFinite(h);}))return null;
    var high=Math.max(...floors);
    return high-Math.min(...floors)<.135?high:null;
  }
  function exitPoint(pose,hooks){
    var point=localFrame(pose),line=point([-3.19,0,Model.ENTRY[2]]);
    var y=hooks.ground(line[0],line[2],pose.y+.65,1.28);
    if(!Number.isFinite(y)||Math.abs(y-(pose.y+Model.SKID_Y))>.43)return null;
    if([.31,.74,1.17,1.55].some(function(h){return !hooks.clear(line[0],y+h,line[2],.265);}))return null;
    if(hooks.traffic?.(line[0],line[2],y+.84,.34,ID))return null;
    // Keep a third-person camera alongside the cabin as the pilot steps out.
    return {x:line[0],y:y,z:line[2],yaw:wrap(Math.PI-pose.yaw),pitch:0};
  }

  function create(){
    var initial=Sites.EAST;
    var pose={x:initial.x,y:initial.y-Model.SKID_Y,z:initial.z,yaw:initial.yaw,pitch:0,roll:0,
      vx:0,vy:0,vz:0,rotor:.45,spool:0,door:1};
    var occupied=false,landed=true,starting=false,auto=null,approachHeight=0,descending=false;
    var time=0,travel=0,notice="",blocked=false,assistHeld=false,stoppedAt=null,spoolAtStop=0;

    function candidate(player,hooks){
      if(occupied||!player||!landed)return null;
      var step=localFrame(pose)(Model.ENTRY),vertical=Math.abs(player.y-(pose.y+Model.SKID_Y));
      var distance=Math.hypot(player.x-step[0],player.z-step[2]);
      if(distance>1.88||vertical>.47)return null;
      var from=[player.x,player.y+1.14,player.z],to=[step[0],pose.y+1.14,step[2]];
      if(hooks.cameraClear&&hooks.cameraClear(from,to)<.98)return null;
      if(!exitPoint(pose,hooks))return null;
      return {id:ID,kind:"helicopter",label:LABEL,distance:distance};
    }
    function board(id,player,hooks){
      if(id!==ID||!candidate(player,hooks))return false;
      time=hooks.time?.()??time;
      pose=display(time).pose;
      occupied=true;starting=pose.spool<.94;auto=null;notice="";blocked=false;assistHeld=false;stoppedAt=null;
      return true;
    }
    function release(hooks){
      time=hooks.time?.()??time;
      stoppedAt=time;spoolAtStop=pose.spool;
      occupied=false;starting=false;auto=null;notice="";blocked=false;assistHeld=false;
    }
    function leave(hooks){
      if(!occupied||!landed||starting||pose.door<.94)return null;
      var point=exitPoint(pose,hooks);
      if(!point||hooks.placePlayer(point)===false)return null;
      release(hooks);
      return point;
    }
    function reset(hooks){
      if(!landed){
        // Resetting the player uses the last supported pad, never an empty airborne cockpit.
        pose={x:initial.x,y:initial.y-Model.SKID_Y,z:initial.z,yaw:initial.yaw,pitch:0,roll:0,
          vx:0,vy:0,vz:0,rotor:.45,spool:0,door:1};
        landed=true;
      }
      release(hooks);
    }

    function startApproach(){
      var pad=nearest(pose),distance=distanceTo(pose,pad);
      if(distance>205||pose.y>pad.y+190){notice="进入机坪上方 205 米范围后可启动进近";return;}
      auto=pad;descending=false;notice="";
      approachHeight=Math.max(pad.y+22,Math.min(pose.y,pad.y+135));
    }
    function assistVelocity(speed){
      var dx=auto.x-pose.x,dz=auto.z-pose.z,distance=Math.hypot(dx,dz);
      if(!descending&&distance<.60&&speed<.66&&Math.abs(pose.y-approachHeight)<1.2)descending=true;
      var highEnough=pose.y>approachHeight-2.2;
      var horizontal=highEnough||descending?Math.min(20,distance*.92,Math.sqrt(distance*7)):0;
      var targetY=descending?auto.y-Model.SKID_Y:approachHeight;
      return {x:distance>0?dx/distance*horizontal:0,z:distance>0?dz/distance*horizontal:0,y:clamp((targetY-pose.y)*.72,-6.8,9.5)};
    }
    function update(dt,flags,hooks,holdAtWaterline){
      if(!occupied||dt<=0)return;
      time=hooks.time?.()??time+dt;
      var q=Boolean(flags&FLAG.assist), lift=Boolean(flags&FLAG.up);
      if(q&&!assistHeld&&!landed){if(auto){auto=null;notice="已接回手动";}else startApproach();}
      if(auto&&!q&&flags&MANUAL){auto=null;notice="已接回手动";}
      assistHeld=q;
      pose.spool=approach(pose.spool,1,dt*.48);
      pose.rotor=(pose.rotor+pose.spool*24.2*dt)%(Math.PI*2);
      if(holdAtWaterline&&!landed&&waterEdge(pose,36)){pose.vx=pose.vy=pose.vz=0;return;}
      if(pose.spool>.96)starting=false;
      pose.door=approach(pose.door,landed&&!starting&&!lift?1:0,dt*1.12);
      if(landed&&(!lift||starting||pose.door>.025)){blocked=false;return;}

      var previous=pose,speed=Math.hypot(pose.vx,pose.vz),steer=(flags&FLAG.left?1:0)-(flags&FLAG.right?1:0);
      var forward=(flags&FLAG.forward?1:0)-(flags&FLAG.back?1:0),brake=Boolean(flags&FLAG.brake);
      var floor=groundBelow(hooks,pose,19),above=Number.isFinite(floor)?Math.max(0,pose.y+Model.SKID_Y-floor):Infinity;
      var yaw=wrap(pose.yaw+(auto?0:steer)*(.87-.43*Math.min(1,speed/52))*dt);
      var targetSpeed=brake||above<1.9?0:forward>0?MAX_FORWARD:forward<0?-13.5:0;
      var target=auto?assistVelocity(speed):{x:Math.sin(yaw)*targetSpeed,z:Math.cos(yaw)*targetSpeed,
        y:lift?11.8:flags&FLAG.down?-7.2:0};
      if(target.y<0&&above<9)target.y=Math.max(target.y,-Math.max(.31,above*.76));
      if(pose.y>MAX_HEIGHT-7&&target.y>0)target.y=Math.min(target.y,Math.max(0,(MAX_HEIGHT-pose.y)*1.2));
      var acceleration=(auto?7.6:brake?9.9:forward?5.7:2.45)*dt;
      var next={...pose,yaw:yaw};
      next.vx=approach(pose.vx,target.x,acceleration);
      next.vz=approach(pose.vz,target.z,acceleration);
      next.vy=approach(pose.vy,target.y,dt*(target.y===0?8.7:5.5));
      var pitch=auto||above<2.1?0:forward*.131;
      next.pitch=approach(pose.pitch,pitch,dt*.57);
      next.roll=approach(pose.roll,auto||above<2.1?0:-steer*Math.min(1,speed/37)*.21,dt*.65);
      next.x+=next.vx*dt;next.y+=next.vy*dt;next.z+=next.vz*dt;
      var touching=false;
      if(next.vy<=0&&above<.46){
        var surface=landingSurface(next,hooks);
        if(surface!==null&&next.y+Model.SKID_Y<=surface+.048){
          if(speed>1.35||Math.abs(next.pitch)>.039||Math.abs(next.roll)>.039){
            pose={...pose,vx:0,vy:0,vz:0,pitch:0,roll:0};blocked=true;notice="平稳悬停后再落地";return;
          }
          next={...next,y:surface-Model.SKID_Y,vx:0,vy:0,vz:0,pitch:0,roll:0};
          touching=true;
        }
      }
      if(next.y<-1.30||waterEdge(next,0)||!clearFlight(next,hooks)){
        pose={...pose,vx:0,vy:0,vz:0};
        if(auto)auto=null;
        blocked=true;notice="旋翼或机身净空不足 · 已刹停";return;
      }
      blocked=false;
      if(notice==="旋翼或机身净空不足 · 已刹停"||notice==="平稳悬停后再落地")notice="";
      travel+=Math.hypot(next.x-previous.x,next.y-previous.y,next.z-previous.z);
      pose=next;
      landed=touching;
      if(touching){
        var pad=nearest(pose);
        if(distanceTo(pose,pad)<9)initial=pad;
        if(auto){notice=auto.name+" · 落地";auto=null;}
      }
    }

    function display(now){
      var local=pose;
      if(!occupied&&stoppedAt!==null){
        var dt=clamp((now??time)-stoppedAt,0,2.6),spool=spoolAtStop*(1-dt/2.6);
        local={...local,door:1,spool:spool,rotor:pose.rotor+24.2*spoolAtStop*(dt-dt*dt/5.2)};
      }
      var speed=Math.hypot(local.vx,local.vz),pad=nearest(local),distance=distanceTo(local,pad);
      var phase=starting?"starting":landed?"parked":auto?(descending?"descent":"approach"):speed<1.05?"hover":"flight";
      var detail=starting?"主旋翼启动中":landed?local.door<.94?"滑橇接地 · 门正在开启":"停稳 · R 垂直起飞":
        auto? (descending?"对准机坪 · 垂直下降":"正在飞向 "+auto.name):speed<1.05?"悬停":"手动飞行";
      const edge=occupied&&!landed?waterEdge(local,36):null;
      return {id:ID,kind:"helicopter",label:LABEL,pose:{...local,speed:speed,vertical:local.vy},speed:speed,travel:travel,
        phase:phase,detail:detail,notice:notice,blocked:blocked,boundary:!!edge,waterEdge:edge,canLeave:occupied&&landed&&!starting&&local.door>.94,
        nextStation:pad.name,distanceToNext:distance,camera:{eye:Model.EYE,look:-.075,distance:17,height:5.6,roll:.88,followPoint:[0,2.2,-.64]}};
    }
    return Object.freeze({candidate:candidate,board:board,update:update,leave:leave,reset:reset,display:display,
      vehicle:function(){return occupied?display():null;}});
  }

  return Object.freeze({create:create,ID:ID,clearFlight:clearFlight});
});
