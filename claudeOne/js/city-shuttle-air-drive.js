/* Assisted flying lessons around the authored West Bay Airport runway. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CityShuttleAirDrive = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var ID = "west-bay-trainer", LABEL = "西湾空港双座教练机";
  var RUNWAY_X = -2305, RUNWAY_TOP = .24, RUNWAY_MID_Z = 1911;
  var HOLD = Object.freeze({x:-2205, y:.234, z:1498, yaw:-Math.PI/2, pitch:0, roll:0});
  var SPAWN = Object.freeze({id:"airport-training-apron", name:"西湾空港 · 教练机坪",
    x:-2205, y:.234, z:1503, yaw:0, pitch:-.1});
  var KEYS = Object.freeze({w:1, s:2, a:4, d:8, brake:32, climb:256, descend:512});
  var CAMERA = Object.freeze({eye:Object.freeze([-.35,1.68,.14]), distance:12, height:4.2, look:-.035});
  var STATUS = Object.freeze({parked:"停稳",taxi:"机坪滑行",takeoff:"跑道滑跑",climb:"离地爬升",circuit:"机场航线",approach:"进近降落",rollout:"落地滑跑",return:"驶离跑道",recovery:"航线受阻"});
  // The curved pavement is deliberately inset from the edges of both connector pads.
  var OUT = [[-2205,1498],[-2244,1498],[-2279,1498],[-2297,1506],[-2305,1524],[-2305,1546]];
  var IN = [[-2305,2256],[-2305,2282],[-2296,2298],[-2272,2303],[-2214,2303],
    [-2195,2304],[-2186,2311],[-2190,2321],[-2205,2324]];
  var BASE_Z = 1270, TURN_Z = 2700, RADIUS = 265, TURN_LENGTH = Math.PI*RADIUS;
  var CRUISE = 141, TOUCHDOWN_Z = 1896;
  var DOWNWIND_END = TURN_LENGTH+TURN_Z-BASE_Z, FINAL_START = DOWNWIND_END+TURN_LENGTH;
  var CIRCUIT_LENGTH = FINAL_START+TURN_Z-BASE_Z;

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function ease(n) { n = clamp(n,0,1); return n*n*(3-2*n); }
  function approach(value, target, amount) { return value+clamp(target-value,-amount,amount); }
  function wrap(yaw) { return Math.atan2(Math.sin(yaw),Math.cos(yaw)); }

  function taxiRoute(points) {
    var nodes = [];
    for (var i=0; i<points.length-1; i++) {
      var a = points[i], b = points[i+1], before = points[Math.max(0,i-1)], after = points[Math.min(i+2,points.length-1)];
      for (var step=0; step<20; step++) {
        var t=step/20, t2=t*t, t3=t2*t;
        nodes.push(a.map(function(value, axis) {
          return .5*(2*value+(-before[axis]+b[axis])*t+(2*before[axis]-5*value+4*b[axis]-after[axis])*t2+
            (-before[axis]+3*value-3*b[axis]+after[axis])*t3);
        }));
      }
    }
    nodes.push(points[points.length-1]);
    var lengths=[0];
    for (var j=1;j<nodes.length;j++) lengths.push(lengths[j-1]+Math.hypot(nodes[j][0]-nodes[j-1][0],nodes[j][1]-nodes[j-1][1]));
    return {nodes:nodes, lengths:lengths, end:lengths[lengths.length-1]};
  }
  var DEPARTURE = taxiRoute(OUT), ARRIVAL = taxiRoute(IN);

  function taxiAt(track, metres) {
    var along=clamp(metres, 0, track.end), i=1;
    while (track.lengths[i]<along) i++;
    var a=track.nodes[i-1], b=track.nodes[i], dx=b[0]-a[0], dz=b[1]-a[1];
    var fraction=(along-track.lengths[i-1])/(track.lengths[i]-track.lengths[i-1]);
    return {x:a[0]+dx*fraction,z:a[1]+dz*fraction,yaw:Math.atan2(dx,dz)};
  }

  function circuitAt(metres) {
    if (metres<0) return {x:RUNWAY_X,z:TURN_Z+metres,yaw:0,bank:0};
    if (metres<TURN_LENGTH) {
      var a=metres/RADIUS;
      return {x:RUNWAY_X-RADIUS+RADIUS*Math.cos(a),z:TURN_Z+RADIUS*Math.sin(a),yaw:-a,bank:.16*Math.sin(a)};
    }
    if (metres<DOWNWIND_END) return {x:RUNWAY_X-2*RADIUS,z:TURN_Z-(metres-TURN_LENGTH),yaw:-Math.PI,bank:0};
    if (metres<FINAL_START) {
      var b=Math.PI+(metres-DOWNWIND_END)/RADIUS;
      return {x:RUNWAY_X-RADIUS+RADIUS*Math.cos(b),z:BASE_Z+RADIUS*Math.sin(b),yaw:-b,bank:-.16*Math.sin(b)};
    }
    return {x:RUNWAY_X,z:BASE_Z+(metres-FINAL_START),yaw:0,bank:0};
  }

  function groundAt(hooks,x,z) {
    return hooks.ground ? hooks.ground(x,z,1.25) : RUNWAY_TOP;
  }

  function clearAircraft(hooks,point,onGround) {
    if (onGround && !Number.isFinite(point.y)) return false;
    if (!hooks.clear || point.y>235) return true;
    var cos=Math.cos(point.yaw), sin=Math.sin(point.yaw);
    var checks=[[0,1.17,0,.57],[0,1.19,2.75,.57],[-4.5,2.05,-.12,.51],[4.5,2.05,-.12,.51],[0,1.52,-3.32,.51]];
    return checks.every(function(p){return hooks.clear(point.x+p[0]*cos+p[2]*sin,point.y+p[1],point.z-p[0]*sin+p[2]*cos,p[3]);});
  }

  function create(world) {
    var pose=Object.assign({},HOLD), state="parked", occupied=false, started=false, speed=0;
    var along=0, liftZ=0, trim=0, offset=0, signedBank=0, direction=1, landingRequested=false, blocked=false;

    function fieldZ(z) { return RUNWAY_MID_Z+(z-RUNWAY_MID_Z)*direction; }

    function fieldPoint(point) {
      point.z=fieldZ(point.z);
      if (direction<0) {point.yaw=wrap(Math.PI-point.yaw);point.roll=-point.roll;}
      return point;
    }

    function localAlighting(hooks, player) {
      if (state==="parked" && !started) {
        var y=groundAt(hooks,SPAWN.x,SPAWN.z);
        return Number.isFinite(y)&&(!hooks.clear||hooks.clear(SPAWN.x,y+.9,SPAWN.z,.43))?Object.assign({},SPAWN,{y:y}):null;
      }
      var side=player && (player.x-pose.x)*Math.cos(pose.yaw)-(player.z-pose.z)*Math.sin(pose.yaw)>0 ? 1 : -1;
      for (var sign of [side,-side]) {
        var x=pose.x+sign*4.15*Math.cos(pose.yaw)-1.4*Math.sin(pose.yaw);
        var z=pose.z-sign*4.15*Math.sin(pose.yaw)-1.4*Math.cos(pose.yaw);
        var y=groundAt(hooks,x,z), yaw=wrap(pose.yaw+sign*Math.PI/2+Math.PI);
        if (Number.isFinite(y) && Math.abs(y-pose.y)<.32 && (!hooks.clear||hooks.clear(x,y+.9,z,.43))) {
          return {x:x,y:y,z:z,yaw:yaw,pitch:-.1};
        }
      }
      return null;
    }

    function canPark() { return state==="parked" || (state==="taxi" && along<42); }

    function candidate(player,hooks) {
      if (occupied || !player || speed>.1 || !canPark()) return null;
      var entry=localAlighting(hooks,player);
      if (!entry || Math.abs(player.y-entry.y)>1.6 || Math.hypot(player.x-entry.x,player.z-entry.z)>3.6) return null;
      if(hooks.runwayAvailable?.()===false)return null;
      return {id:ID, kind:"plane", label:LABEL, x:entry.x, y:entry.y, z:entry.z, distance:Math.hypot(player.x-entry.x,player.z-entry.z)};
    }

    function board(id,player,hooks) {
      if (id!==ID || !candidate(player,hooks)) return false;
      occupied=true;
      if (state==="parked") {
        pose.y=groundAt(hooks,pose.x,pose.z);state="taxi";along=0;started=true;landingRequested=false;
      }
      return true;
    }

    function leave(hooks) {
      if (!occupied || speed>.10 || !canPark()) return null;
      var exit=localAlighting(hooks);
      if (!exit || (hooks.placePlayer && !hooks.placePlayer(exit))) return null;
      occupied=false;
      return exit;
    }

    function reset(hooks) {
      pose=Object.assign({},HOLD);
      var ground=groundAt(hooks,pose.x,pose.z);
      if (Number.isFinite(ground)) pose.y=ground;
      state="parked";occupied=false;started=false;speed=0;along=0;liftZ=0;trim=0;offset=0;
      signedBank=0;direction=1;landingRequested=false;blocked=false;
    }

    function place(point,hooks,onGround) {
      if (onGround) point.y=groundAt(hooks,point.x,point.z);
      if (!clearAircraft(hooks,point,onGround)) {blocked=true;speed=0;return false;}
      blocked=false;
      pose=point;
      return true;
    }

    function moveTaxi(dt,flags,hooks,track,arrival) {
      var braking=flags&KEYS.brake, throttle=flags&KEYS.w, slowing=flags&KEYS.s;
      var target=braking||slowing?0:throttle||arrival?12:0;
      if (arrival) target=Math.min(target,3.8+Math.max(0,track.end-along-28)*.44);
      speed=approach(speed,target,(braking?14:target<speed?5:3.6)*dt);
      var next=clamp(along+speed*dt,0,track.end), point=taxiAt(track,next);
      var steering=(flags&KEYS.d?1:0)-(flags&KEYS.a?1:0);
      var trimTarget=!arrival&&speed>.5?steering*2.8*direction:0;
      offset=approach(offset,trimTarget,1.25*dt);
      var lateral=offset*ease((track.end-next)/17);
      point.x+=Math.cos(point.yaw)*lateral;
      point.z-=Math.sin(point.yaw)*lateral;
      point.pitch=0;point.roll=0;
      if (!place(fieldPoint(point),hooks,true)) return;
      along=next;
      if (next>=track.end) {
        state=arrival?"parked":"takeoff";offset=0;
        if (arrival) {direction=-direction;speed=0;}
      }
    }

    function takeOff(dt,flags,hooks) {
      var runwayZ=fieldZ(pose.z), canRotate=runwayZ<2085 && speed>=24;
      if (canRotate && flags&KEYS.climb) {state="climb";liftZ=runwayZ;along=liftZ-TURN_Z;return;}
      if (runwayZ>=2125) {state="rollout";return;}
      var stopping=flags&(KEYS.brake|KEYS.s);
      speed=stopping?Math.max(0,speed-10*dt):flags&KEYS.w?Math.min(43,speed+5.2*dt):Math.max(0,speed-.7*dt);
      var point={x:RUNWAY_X,z:runwayZ+speed*dt,yaw:0,pitch:0,roll:0};
      place(fieldPoint(point),hooks,true);
    }

    function fly(dt,flags,hooks) {
      var up=flags&KEYS.climb, down=flags&KEYS.descend;
      if (down && state!=="approach") landingRequested=true;
      var power=(flags&KEYS.w?1:0)-(flags&KEYS.s?1:0);
      var desired=state==="approach"?29:clamp(speed+power*5*dt,32,58);
      speed=approach(speed,desired,(state==="approach"?5:7)*dt);
      var next=along+speed*dt;
      if (next>=CIRCUIT_LENGTH) next-=CIRCUIT_LENGTH;
      var path=circuitAt(next), altitude=CRUISE;
      if (state==="climb") {
        altitude=RUNWAY_TOP+CRUISE*ease((path.z-liftZ)/Math.min(530,TURN_Z-liftZ-42));
        if (altitude>=CRUISE) state="circuit";
      }
      if (state==="circuit" && landingRequested && next>=FINAL_START-120 && next<FINAL_START+145) state="approach";
      if (state==="approach") {
        if (up && path.z<TOUCHDOWN_Z-185) {landingRequested=false;state="circuit";}
        if (state==="approach" && next>=FINAL_START) altitude=RUNWAY_TOP+(CRUISE-RUNWAY_TOP)*(1-ease((path.z-BASE_Z)/(TOUCHDOWN_Z-BASE_Z)));
      }
      var steering=((flags&KEYS.d?1:0)-(flags&KEYS.a?1:0))*direction, adjustable=state==="circuit";
      trim=approach(trim,adjustable?clamp(trim+((up?1:0)-(down?1:0))*15*dt,-41,77):0,14*dt);
      var previousOffset=offset;
      offset=approach(offset,adjustable?clamp(offset+steering*21*dt,-60,60):0,17*dt);
      signedBank=approach(signedBank,adjustable?-.29*steering:0,1.1*dt);
      var height=Math.max(RUNWAY_TOP,altitude+trim), settled=state==="approach" && path.z>=TOUCHDOWN_Z && next>=FINAL_START;
      var x=path.x+Math.cos(path.yaw)*offset, z=path.z-Math.sin(path.yaw)*offset;
      var airPitch=clamp(-Math.atan2(height-pose.y,Math.max(.1,speed*dt)),-.22,.18);
      var point={x:x,y:height,z:z,yaw:wrap(path.yaw+Math.atan2(offset-previousOffset,Math.max(.1,speed*dt))),pitch:settled?0:airPitch,roll:settled?0:path.bank+signedBank};
      if (!place(fieldPoint(point),hooks,settled)) {state="recovery";return;}
      along=next;
      if (settled) {state="rollout";offset=0;trim=0;}
    }

    function rollout(dt,flags,hooks) {
      var braking=flags&(KEYS.brake|KEYS.s), starting=flags&KEYS.w;
      speed=approach(speed,braking?0:(speed>.08||starting?16:0),(braking?12:3.5)*dt);
      var z=Math.min(2256,fieldZ(pose.z)+speed*dt), point={x:RUNWAY_X,z:z,yaw:0,pitch:0,roll:0};
      if (place(fieldPoint(point),hooks,true) && z>=2256) {state="return";along=0;}
    }

    function update(dt,flags,hooks) {
      if (!occupied) return;
      for (var left=clamp(dt,0,.25); left>1e-6;) {
        var step=Math.min(left,.05);left-=step;
        if (state==="taxi") moveTaxi(step,flags,hooks,DEPARTURE,false);
        else if (state==="takeoff") takeOff(step,flags,hooks);
        else if (state==="climb"||state==="circuit"||state==="approach") fly(step,flags,hooks);
        else if (state==="rollout") rollout(step,flags,hooks);
        else if (state==="return") moveTaxi(step,flags,hooks,ARRIVAL,true);
        else if (state==="recovery" && flags&KEYS.brake) {
          var safe=Object.assign({},HOLD);
          if (place(safe,hooks,true)) {state="taxi";direction=1;speed=0;along=0;offset=0;trim=0;signedBank=0;landingRequested=false;}
        }
      }
    }

    function hint() {
      if (state==="recovery") return "航线受阻 · Space 返回机坪";
      if (blocked) return "前方受阻 · 保持刹车";
      if (state==="taxi") return "W 沿引导线滑行 · Space 刹车";
      if (state==="takeoff") return speed<24?"W 在跑道上加速":"R 抬头起飞";
      if (state==="climb") return "正在离地爬升";
      if (state==="circuit") return landingRequested?"已申请落地 · 等待对正跑道":"W / S 调速 · A / D 转向 · R 爬升 · C 申请降落";
      if (state==="approach") return "正在对正跑道并降落 · R 复飞";
      if (state==="rollout"||state==="return") return "已落地 · 正在驶离跑道 · Space 刹车";
      return "飞机已停稳 · E 下机";
    }

    function display() {
      return {id:ID,kind:"plane",label:LABEL,pose:Object.assign({},pose),speed:speed,phase:state,occupied:occupied,
        canLeave:canPark()&&speed<=.1,detail:STATUS[state],notice:hint(),blocked:blocked,camera:CAMERA};
    }

    return Object.freeze({candidate:candidate,board:board,update:update,leave:leave,reset:reset,display:display,vehicle:function(){return occupied?display():null;}});
  }

  return Object.freeze({create:create,ID:ID,SPAWN:SPAWN,KEYS:KEYS});
});
