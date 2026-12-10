/* Two usable bicycles, with the same floor, traffic and player rig as the surrounding city. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleCycle=api;
})(typeof self!=="undefined"?self:globalThis,function(Actors){
  "use strict";

  var AXLE=.69,WHEEL=.341,STOP=.045,REACH=1.52;
  var PARKED=Object.freeze([
    Object.freeze({id:"riverwalk-cycle",label:"滨江轻便单车",name:"南岸滨江绿道 · 借还单车",x:735.30,y:.37,z:1050.76,yaw:Math.PI/2,
      paint:[.19,.41,.44],panel:[.79,.73,.47],basket:false,limit:10.6}),
    Object.freeze({id:"loom-workshop-cycle",label:"棉织巷修理铺试车",name:"棉织巷 · 单车修理间试车",x:-1121.72,y:.395,z:2018.82,yaw:0,
      paint:[.28,.36,.23],panel:[.62,.45,.30],basket:true,limit:8.7})
  ]);
  var SPAWNS=Object.freeze(PARKED.map(function(record){
    var [x,z]=at(record,-1.44,-.21);
    return Object.freeze({id:record.id,name:record.name,x:x,y:record.y,z:z,yaw:Math.PI/2-record.yaw,pitch:-.23});
  }));
  var MARKS=Object.freeze(PARKED.map(function(record){
    return Object.freeze({id:record.id,name:record.name,x:record.x,z:record.z});
  }));
  var METAL={material:21},RUBBER=[.061,.067,.062],SILVER=[.58,.60,.56],INK=[.108,.119,.105];
  var CAMERA={eye:[0,1.65,-.185],followPoint:[0,.99,-.08],distance:4.35,height:1.62,followSide:.62,look:-.29,roll:.65};
  var STAND_HEIGHTS=[.32,.75,1.17,1.58];

  function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
  function toward(n,target,step){return n+clamp(target-n,-step,step);}
  function ease(t){var f=clamp(t,0,1);return f*f*(3-2*f);}
  function at(p,x,z){
    var s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    return [p.x+x*c+z*s,p.z-x*s+z*c];
  }
  function local(p,q){
    var s=Math.sin(p.yaw),c=Math.cos(p.yaw),x=q.x-p.x,z=q.z-p.z;
    return [x*c-z*s,q.y-p.y,x*s+z*c];
  }
  function floor(hooks,x,z,base,up,down){
    var y=hooks.ground(x,z,base+up,up+down);
    if(!Number.isFinite(y)||y<base-down-.002||y>base+up+.002)return null;
    return hooks.floorMaterial?.(x,z,base+up,up+down)===3?null:y;
  }
  function supported(p,old,hooks){
    var y=floor(hooks,p.x,p.z,old.y,.18,.24);
    if(y===null)return false;
    var [rx,rz]=at(p,0,-AXLE),[fx,fz]=at(p,0,AXLE);
    var back=floor(hooks,rx,rz,y,.24,.29),front=floor(hooks,fx,fz,y,.24,.29);
    if(back===null||front===null||Math.abs(back-front)>.37||Math.abs(y-(back+front)*.5)>.14)return false;
    p.y=(back+front)*.5;
    p.pitch=Math.atan2(back-front,AXLE*2);
    return true;
  }
  function clearance(p,hooks,rider){
    var caster=new Actors.Emitter(null,p);
    for(var [side,height,fore,radius] of [[0,.30,-.84,.22],[0,.30,.84,.22],[0,.66,0,.23],
      [-.263,1.10,.47,.135],[.263,1.10,.47,.135]]){
      if(!clearPoint(side,height,fore,radius))return false;
    }
    return !rider||(clearPoint(0,1.38,-.19,.29)&&clearPoint(0,1.75,-.09,.19));
    function clearPoint(x,y,z,radius){
      var [dx,dY,dz]=caster.point([x,y,z]);
      return hooks.clear(p.x+dx,dY,p.z+dz,radius);
    }
  }
  function unoccupied(p,hooks,id,withPeople){
    for(var fore of [-.70,0,.78]){
      var [x,z]=at(p,0,fore);
      if(hooks.traffic?.(x,z,p.y+.62,.37,id)||withPeople&&hooks.people?.(x,z,p.y,.33))return false;
    }
    return true;
  }
  function stand(p,side,shift,hooks,id){
    var [x,z]=at(p,side*.84,-.22+shift);
    var y=floor(hooks,x,z,p.y,.25,.31);
    if(y===null||!STAND_HEIGHTS.every(function(h){return hooks.clear(x,y+h,z,.268);})||
       hooks.traffic?.(x,z,y+.75,.31,id)||hooks.people?.(x,z,y,.32))return null;
    for(var t of [.3,.69]){
      var [ax,az]=at(p,side*(.36+t*.48),-.22+shift);
      if(!hooks.clear(ax,y+.87,az,.20)||!hooks.clear(ax,y+1.51,az,.22))return null;
    }
    return {x:x,y:y,z:z,yaw:Math.atan2(x-p.x,p.z-z),pitch:-.10};
  }

  function create(){
    var locations=new Map(),current=null;
    function poseFor(record){
      return locations.get(record.id)?.pose||{x:record.x,y:record.y,z:record.z,yaw:record.yaw,pitch:0,roll:0};
    }
    function select(player,hooks){
      if(current||!player)return null;
      var best=null;
      for(var record of PARKED){
        var pose={...poseFor(record)};
        if(Math.abs(player.y-pose.y)>.55||Math.hypot(player.x-pose.x,player.z-pose.z)>2.8)continue;
        var offset=local(pose,player);
        if(Math.abs(offset[0])<.33)continue;
        var side=Math.sign(offset[0]),entry=stand(pose,side,0,hooks,record.id);
        if(!entry||Math.abs(entry.y-player.y)>.32)continue;
        var distance=Math.hypot(entry.x-player.x,entry.z-player.z);
        if(distance>REACH||best&&best.distance<=distance||!supported(pose,pose,hooks)||
           !clearance(pose,hooks,true)||!unoccupied(pose,hooks,record.id,true))continue;
        if(!hooks.clear((entry.x+player.x)*.5,(entry.y+player.y)*.5+.89,(entry.z+player.z)*.5,.24))continue;
        best={record:record,pose:pose,distance:distance,entry:entry,side:side,offset:offset};
      }
      return best;
    }
    function candidate(player,hooks){
      var match=select(player,hooks);
      return match?{id:match.record.id,kind:"cycle",label:match.record.label,distance:match.distance,position:match.entry}:null;
    }
    function board(id,player,hooks){
      var match=select(player,hooks);
      if(!match||id!==match.record.id)return false;
      var saved=locations.get(id);
      current={record:match.record,pose:match.pose,side:match.side,offset:match.offset,transition:0,phase:"mounting",
        speed:0,travel:0,wheel:saved?.wheel||0,crank:saved?.crank||0,steering:saved?.steering||0,
        braking:false,blocked:false,notice:""};
      return true;
    }
    function save(){
      locations.set(current.record.id,{pose:{...current.pose,roll:0},wheel:current.wheel,crank:current.crank,steering:current.steering});
      current=null;
    }
    function vehicle(){
      if(!current)return null;
      var p=current,blend=p.phase==="mounting"?ease(p.transition/.59):
        p.phase==="dismounting"?1-ease(p.transition/.55):1;
      var shift=p.offset.map(function(value){return value*(1-blend);});
      var camera={...CAMERA,eye:CAMERA.eye.map(function(value,i){return value+shift[i];})};
      return {id:p.record.id,label:p.record.label,kind:"cycle",pose:{...p.pose},camera:camera,record:p.record,
        speed:p.speed,steering:p.steering,travel:p.travel,wheel:p.wheel,crank:p.crank,side:p.side,
        phase:p.phase,blend:blend,offset:p.offset,braking:p.braking,blocked:p.blocked,notice:p.notice,
        canLeave:p.phase==="riding"&&Math.abs(p.speed)<=STOP,
        detail:p.phase==="mounting"?"正在上车":p.phase==="dismounting"?"正在下车":p.speed< -STOP?"后推单车":""};
    }
    function update(dt,flags,hooks){
      if(!current||dt<=0)return;
      var p=current;
      if(p.phase!=="riding"){
        p.transition+=dt;
        if(p.phase==="mounting"&&p.transition>=.59)p.phase="riding";
        if(p.phase==="dismounting"&&p.transition>=.55){
          var spawn=stand(p.pose,p.side,p.exitShift,hooks,p.record.id);
          if(spawn&&hooks.placePlayer(spawn)){save();return;}
          p.phase="riding";p.notice="下车点被占用";
        }
        return;
      }
      var time=clamp(dt,0,.10);
      while(time>1e-6){
        var slice=Math.min(time,1/100);
        step(p,slice,flags,hooks);
        time-=slice;
      }
    }
    function leave(hooks){
      var p=current;
      if(!p||p.phase!=="riding")return null;
      if(Math.abs(p.speed)>STOP){p.notice="停稳单车后再下车";return null;}
      for(var side of [p.side,-p.side]){
        for(var shift of [0,.50,-.50]){
          var spawn=stand(p.pose,side,shift,hooks,p.record.id);
          if(!spawn)continue;
          p.side=side;p.exitShift=shift;p.offset=local(p.pose,spawn);
          p.speed=0;p.pose.roll=0;p.notice="";p.blocked=false;p.phase="dismounting";p.transition=0;
          return "pending";
        }
      }
      p.notice="单车两侧没有可站立的位置";
      return null;
    }
    function parked(){
      return PARKED.filter(function(record){return record.id!==current?.record.id;}).map(function(record){
        return {id:record.id,record:record,...locations.get(record.id),pose:poseFor(record)};
      });
    }
    function hazards(){
      return PARKED.filter(function(record){return record.id===current?.record.id||locations.has(record.id);}).map(function(record){
        return {pose:record.id===current?.record.id?current.pose:locations.get(record.id).pose,halfLength:1.05};
      });
    }
    function blocks(x,z,y,r,id){
      return PARKED.some(function(record){
        if(record.id===id)return false;
        var p=current?.record.id===record.id?current.pose:locations.get(record.id)?.pose||record;
        if(Math.abs(p.y-y)>.95||Math.abs(p.x-x)>2+r||Math.abs(p.z-z)>2+r)return false;
        var [side,,along]=local(p,{x:x,y:y,z:z});
        return Math.abs(side)<.30+r&&Math.abs(along)<1.03+r;
      });
    }
    return Object.freeze({candidate:candidate,board:board,vehicle:vehicle,update:update,leave:leave,parked:parked,
      hazards:hazards,blocks:blocks,reset:function(){if(current)save();}});
  }

  function step(p,dt,flags,hooks){
    var pedal=Boolean(flags&1),back=Boolean(flags&2),slow=Boolean(flags&16),hard=Boolean(flags&32)||pedal&&back;
    var pushingBack=back&&!pedal&&slow&&p.speed<=STOP;
    var turn=Boolean(flags&4)-Boolean(flags&8),speed=p.speed;
    var target=hard||back&&!pushingBack||pedal&&speed< -STOP?0:pedal?(slow?2.35:p.record.limit):pushingBack?-1.2:0;
    var force=hard?8.3:back&&!pushingBack?4.9:pedal?2.75:pushingBack?1.46:.76;
    if(slow&&speed>target&&target>0)force=4.1;
    p.braking=hard||back&&!pushingBack;
    p.speed=toward(speed,target,force*dt);
    p.steering=toward(p.steering,turn*.62/(1+Math.abs(speed)*.135),dt*3.8);
    if(Math.abs(p.speed)<.004){p.speed=0;p.pose.roll=toward(p.pose.roll,0,dt*2);return;}
    var distance=(speed+p.speed)*.5*dt,angle=distance*Math.tan(p.steering)/(2*AXLE),mid=p.pose.yaw+angle*.5;
    var lean=clamp(-Math.atan(p.speed*p.speed*Math.tan(p.steering)/(2*AXLE*9.81)),-.34,.34);
    var next={x:p.pose.x+Math.sin(mid)*distance,y:p.pose.y,z:p.pose.z+Math.cos(mid)*distance,pitch:p.pose.pitch,
      yaw:Math.atan2(Math.sin(p.pose.yaw+angle),Math.cos(p.pose.yaw+angle)),roll:toward(p.pose.roll,lean,dt*1.85)};
    var physical=supported(next,p.pose,hooks)&&clearance(next,hooks,true);
    if(!physical||!unoccupied(next,hooks,p.record.id,true)){
      p.speed=0;p.blocked=true;p.braking=true;p.notice=physical?"前方有人或车辆":"前方净空或路面不足";
      p.pose.roll=toward(p.pose.roll,0,dt*2);
      return;
    }
    p.pose=next;p.wheel+=distance;p.travel+=Math.abs(distance);
    if(pedal&&distance>0)p.crank+=distance;
    p.blocked=false;p.notice="";
  }

  function author(b){
    for(var record of PARKED){
      b.site(record.id+"-bay",record.name,record.x,record.z,"同一辆单车可骑离这一处停车框，也可在沿途合适的地方停放。",function(b){
        var turn=record.yaw===0?0:Math.PI/2;
        for(var side of [-1,1]){
          var x=turn?0:side*.55,z=turn?-side*.55:0;
          b.part("bay-stripe-"+side,x,record.y+.008,z,.049,.013,2.46,record.panel,{yaw:turn,solid:false,material:22,wx:.18});
        }
        if(record.basket)return;
        b.part("stand-foot",-2.65,record.y+.065,1.68,.54,.13,.44,INK,METAL);
        b.beam("stand-post",[-2.65,record.y+.11,1.68],[-2.65,record.y+1.34,1.68],.052,record.paint,METAL);
        b.part("stand-sign",-2.65,record.y+1.43,1.68,.72,.34,.076,record.paint,METAL);
        for(var side of [-1,1]){
          for(var i=0;i<5;i++){
            b.part("stand-label-"+side+"-"+i,-2.65+side*(i-2)*.122,record.y+1.44,1.68+side*.046,
              .101,.184,.012,[.88,.89,.78],{material:8,glyph:"CYCLE"[i],yaw:side<0?Math.PI:0,solid:false});
          }
        }
      },{kind:"walk"});
    }
  }

  function draw(b,bike,time,profile,first,distance){
    var pose=bike.pose,record=bike.record,active=Boolean(profile),detail=distance<32;
    b.site("vehicle-"+record.id,record.label,pose.x,pose.z,"车叉、钢丝轮、曲柄、脚踏、刹车与实际骑行动作共用同一辆单车。",function(b){
      var e=new Actors.Emitter(b,pose,""),steering=bike.steering||0;
      var front=function(p){
        var z=p[2]-.50,s=Math.sin(steering),c=Math.cos(steering);
        return [p[0]*c+z*s,p[1],.50-p[0]*s+z*c];
      };
      var spin=(bike.wheel||0)/WHEEL;
      for(var axle of [-AXLE,AXLE]){
        var poseWheel=axle>0?front:function(p){return p;};
        var hub=poseWheel([0,WHEEL,axle]),rim=[],count=detail?24:12;
        for(var i=0;i<count;i++){
          var a=Math.PI*2*i/count;
          rim.push(poseWheel([0,WHEEL+Math.cos(a)*(WHEEL-.023),axle+Math.sin(a)*(WHEEL-.023)]));
        }
        for(var i=0;i<count;i++){
          var next=rim[(i+1)%count];
          e.beam("tyre-"+axle+"-"+i,rim[i],next,.046,RUBBER,{material:13,solid:!active});
          if(detail)e.beam("rim-"+axle+"-"+i,rim[i],next,.018,SILVER,METAL);
        }
        e.part("hub-"+axle,hub,[.073,.064,.074],SILVER,{shape:2,roll:Math.PI/2,yaw:axle>0?steering:0,material:21});
        if(detail)for(var j=0;j<8;j++){
          var a=spin+j*Math.PI/4;
          e.beam("spoke-"+axle+"-"+j,hub,poseWheel([0,WHEEL+Math.cos(a)*.306,axle+Math.sin(a)*.306]),.008,SILVER,METAL);
        }
      }
      var rear=[0,WHEEL,-AXLE],centre=[0,.438,.025],seat=[0,.855,-.285],head=[0,.881,.442];
      for(var [name,a,c,w] of [["seat-tube",centre,seat,.047],["seat-stay",rear,seat,.030],
        ["chain-stay",rear,centre,.039],["down-tube",centre,head,.049],["top-tube",seat,head,.041]]){
        e.beam(name,a,c,w,record.paint,{...METAL,solid:!active});
      }
      for(var side of [-1,1]){
        e.beam("front-fork-"+side,front([side*.041,.88,.48]),front([side*.051,WHEEL,AXLE]),.036,record.paint,METAL);
        e.beam("cable-"+side,front([side*.216,1.116,.48]),front([side*.091,.943,.604]),.012,RUBBER);
      }
      e.beam("seat-post",seat,[0,.965,-.30],.041,SILVER,METAL);
      e.part("saddle",[0,.97,-.306],[.181,.057,.301],RUBBER,{material:13});
      e.beam("stem",front([0,.881,.472]),front([0,1.127,.456]),.040,SILVER,METAL);
      var grips=[front([-.248,1.129,.454]),front([.248,1.129,.454])];
      e.beam("handlebar",grips[0],grips[1],.026,SILVER,{...METAL,solid:!active});
      for(var k=0;k<grips.length;k++){
        e.part("grip-"+k,grips[k],[.126,.041,.046],RUBBER,{yaw:steering,material:13});
        e.beam("brake-lever-"+k,grips[k],front([(k===0?-1:1)*.233,1.119,.531]),.015,SILVER,METAL);
      }
      e.part("front-light",front([0,1.072,.573]),[.086,.072,.110],INK,METAL);
      e.part("front-light-lens",front([0,1.073,.633]),[.069,.054,.018],[.80,.87,.75],{material:6,emission:active?1.10:.1,yaw:steering});
      e.part("rear-light",[0,.721,-.985],[.102,.056,.028],[.73,.16,.104],{material:6,emission:bike.braking?1.65:.36});
      if(record.basket){
        for(var i=-2;i<=2;i++){
          e.beam("rack-bed-"+i,[-.176,.81,-.69+i*.075],[.176,.81,-.69+i*.075],.021,INK,METAL);
          e.beam("basket-wicker-left-"+i,[-.166,.92+i*.037,-.47],[-.166,.92+i*.037,-.91],.038,record.panel,{material:26});
          e.beam("basket-wicker-right-"+i,[.166,.92+i*.037,-.47],[.166,.92+i*.037,-.91],.038,record.panel,{material:26});
        }
        e.part("basket-end",[0,.933,-.917],[.346,.225,.032],record.panel,{material:26,wy:.035});
        e.part("basket-front",[0,.933,-.467],[.346,.225,.032],record.panel,{material:26,wy:.035});
        e.part("basket-floor",[0,.835,-.69],[.338,.029,.43],record.panel,{material:26,wy:.035});
      }
      e.part("chain-ring",[-.059,centre[1],centre[2]],[.172,.023,.172],SILVER,{shape:2,roll:Math.PI/2,material:21});
      e.beam("chain-out",[-.061,.500,.033],[-.061,.373,-AXLE],.017,INK,METAL);
      e.beam("chain-return",[-.061,.370,.036],[-.061,.316,-AXLE],.014,INK,METAL);
      var phase=(bike.crank||0)*.98;
      var pedals=[-1,1].map(function(side){
        var a=phase+(side>0?0:Math.PI),p=[side*.178,centre[1]+Math.sin(a)*.129,centre[2]+Math.cos(a)*.129];
        e.beam("crank-"+side,[side*.065,centre[1],centre[2]],p,.024,SILVER,METAL);
        e.part("pedal-"+side,p,[.119,.036,.103],RUBBER,{material:21});
        return [p[0],p[1]+.085,p[2]-.064];
      });
      if(!active){
        e.beam("kickstand",[-.085,.424,-.24],[-.248,.038,-.42],.027,INK,METAL);
      }else if(first){
        if(bike.blend<=.48)return;
        for(var i=0;i<grips.length;i++){
          var side=i===0?-1:1,hand=grips[i];
          e.beam("rider-sleeve-"+side,[side*.205,1.41,-.06],[side*.273,1.18,.24],.104,profile.top,{material:13});
          e.beam("rider-forearm-"+side,[side*.273,1.18,.24],hand,.070,profile.skin,{material:28});
          e.ball("rider-hand-"+side,hand,[.041,.033,.054],profile.skin,{material:28});
        }
      }else{
        rider(e,bike,profile,grips,pedals,time);
      }
    },{kind:"vehicle"});
  }
  function rider(e,bike,profile,hands,pedals,time){
    var blend=bike.blend,offset=bike.offset,move=1-blend,side=bike.side;
    var feet=pedals.map(function(foot,i){
      var sign=i===0?-1:1,off=.085,rest=sign===side?1-clamp(bike.speed/.79,0,1):0;
      var planted=[sign*.405,off,-.28+Math.min(0,bike.speed)*Math.sin(time*7+sign)*.14];
      var seatFoot=foot.map(function(v,j){return v+(planted[j]-v)*rest;});
      var start=[offset[0]+sign*.115,offset[1]+off,offset[2]];
      var lift=sign===side?0:Math.sin(Math.PI*blend)*.92;
      return start.map(function(v,j){return v+(seatFoot[j]-v)*blend+(j===1?lift:0);});
    });
    var grasp=hands.map(function(hand,i){
      var side=i===0?-1:1,start=[offset[0]+side*.22,offset[1]+.92,offset[2]+.10];
      return start.map(function(value,j){return value+(hand[j]-value)*blend;});
    });
    var pose={...e.pose,seatBlend:blend,handTargets:grasp,pedalFeet:feet};
    Actors.person(new Actors.Emitter(e.b,pose,e.prefix),"rider-",profile,"cycle",time,Math.abs(bike.speed),true,
      [offset[0]*move,(offset[1]*move+.414*blend),offset[2]*move-.282*blend],false,bike.travel);
  }
  return Object.freeze({PARKED:PARKED,SPAWNS:SPAWNS,MARKS:MARKS,create:create,author:author,draw:draw});
});
