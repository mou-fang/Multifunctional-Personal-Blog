/* Player-operated street vehicles share the authored traffic models and road surfaces. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(function(){return node?require("./city-shuttle-life.js"):root.CityShuttleLife;});
  if(node)module.exports=api;
  if(root)root.CityShuttleRoadDrive=api;
})(typeof self!=="undefined"?self:globalThis,function(life){
  "use strict";
  var TYPES={
    car:{width:1.94,length:4.60,height:1.82,axle:1.46,door:.35,drop:.01,limit:22,reverse:5.1,force:4.6,turn:.61,
      label:"轿车",camera:{eye:[-.44,1.36,.06],distance:6.9,height:2.65,look:-.15}},
    van:{width:2.12,length:5.20,height:2.32,axle:1.46,door:.35,drop:.01,limit:17,reverse:4.1,force:3.35,turn:.54,
      label:"面包车",camera:{eye:[-.44,1.40,.06],distance:7.5,height:3.18,look:-.16}},
    bus:{width:2.68,length:10.80,height:3.19,axle:3.32,door:4.4,drop:0,limit:15,reverse:3.15,force:2.35,turn:.50,
      label:"公交车",camera:{eye:[-.61,1.91,4.46],distance:12.6,height:4.2,look:-.16}},
    truck:{width:2.55,length:8.82,height:3.95,axle:2.55,door:2.60,drop:0,limit:14,reverse:3.35,force:2.65,turn:.50,
      label:"卡车",camera:{eye:[-.62,2.11,3.23],distance:10.7,height:4.45,look:-.18}}
  };
  var PAVEMENT=new Set([0,2,11,24]),DOOR_REACH=1.54,STOPPED=.035;
  var NAMES={"rain-taxi":"街边出租车","rain-bus":"雨巷停靠公交","market-delivery":"市场送货面包车",
    "hospital-ambulance":"停靠急救车","fire-tender":"消防水罐车","airport-tug":"机场保障车"};
  var EXIT_STEPS=[0,.67,-.67,1.26,-1.26];

  function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
  function approach(from,to,amount){return from+clamp(to-from,-amount,amount);}
  function position(p){
    if(Array.isArray(p)||ArrayBuffer.isView(p))p={x:p[0],y:p[1],z:p[2],yaw:p[3]};
    return p&&[p.x,p.y,p.z].every(Number.isFinite)?p:null;
  }
  function at(p,side,along){
    var s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    return [p.x+side*c+along*s,p.z-side*s+along*c];
  }
  function label(record){return record.label||NAMES[record.id]||"停靠"+TYPES[record.type].label;}
  function staticPose(p,ground){
    var y=ground?.(p.x,p.z,p.y+.8,2),drop=TYPES[p.type]?.drop||0;
    return {x:p.x,y:Number.isFinite(y)?y-drop:p.y,z:p.z,yaw:p.yaw,pitch:0};
  }
  function spec(record,active){
    return {type:record.type,paint:record.paint,driver:active?12:record.driver??false,passengers:[],
      taxi:!!record.taxi,emergency:record.emergency,parked:!active,
      speed:active?.speed||0,braking:!!active?.braking,turning:Math.abs(active?.steering||0)>.13,
      steering:active?.steering,wheelTravel:active?.wheelTravel};
  }
  function surface(hooks,x,z,reference,toleranceUp,toleranceDown,driving){
    var above=reference+toleranceUp,depth=toleranceUp+toleranceDown;
    var y=hooks.ground?.(x,z,above,depth);
    var material=hooks.floorMaterial?.(x,z,above,depth);
    if(!Number.isFinite(y)||y>above+.001||y<above-depth-.001||material===3||
        driving&&material!==undefined&&!PAVEMENT.has(material))return null;
    return y;
  }
  function personClear(hooks,x,y,z,id){
    return [.32,.73,1.14,1.55].every(function(h){return hooks.clear?.(x,y+h,z,.265)!==false;})&&
      !hooks.traffic?.(x,z,y+.75,.33,id);
  }
  function doorAt(p,model,side,extra,along){
    return at(p,side*(model.width*.5+extra),model.door+along);
  }
  function nearbyDoor(p,pose,model,record,hooks){
    var c=Math.cos(pose.yaw),s=Math.sin(pose.yaw),sideOffset=(p.x-pose.x)*c-(p.z-pose.z)*s;
    if(Math.abs(sideOffset)<model.width*.5-.05)return null;
    var side=sideOffset<0?-1:1;
    var [x,z]=doorAt(pose,model,side,.58,0),distance=Math.hypot(p.x-x,p.z-z);
    if(distance>DOOR_REACH)return null;
    var y=surface(hooks,x,z,p.y,.30,.30,false);
    if(y===null||!personClear(hooks,x,y,z,record.id))return null;
    for(var t of [.33,.67]){
      if(hooks.clear?.(p.x+(x-p.x)*t,p.y+(y-p.y)*t+.87,p.z+(z-p.z)*t,.23)===false)return null;
    }
    return {side:side,distance:distance,position:{x:x,y:y,z:z}};
  }

  // Cover the body with overlapping probes; separately sample the four wheel supports.
  function collisionCoordinates(model){
    var points=[],radius=.46,height=Math.ceil((model.height-.90)/.72),length=Math.ceil((model.length-.68)/.79);
    for(var row=0;row<=height;row++){
      var y=.49+(model.height-.80)*row/height;
      for(var j=0;j<=length;j++){
        var z=(model.length-.68)*(j/length-.5),w=model.width*.5-.32;
        for(var x of [-w,0,w])points.push([x,y,z,radius]);
      }
    }
    return points;
  }
  for(var model of Object.values(TYPES))model.probes=collisionCoordinates(model);
  // On the low-entry coach, the four tyre supports and the raised chassis
  // are separate. The chassis can clear a kerb that is below its underside.
  var SERVICE_BUS={...TYPES.bus,probes:[]};
  for(var y of [.51,1.05,1.60,2.16,2.72,2.83]){
    for(var j=0;j<=17;j++){
      var z=(j/17-.5)*10.12;
      for(var x of [-.99,-.495,0,.495,.99])SERVICE_BUS.probes.push([x,y,z,.34]);
    }
  }
  function motionModel(record){return record.boardable?SERVICE_BUS:TYPES[record.type];}
  function alignWithRoad(previous,next,model,hooks){
    var [x,z]=[next.x,next.z];
    var centre=surface(hooks,x,z,previous.y,.24,.30,true);
    if(centre===null)return false;
    var levels=[];
    for(var depth of [-model.axle,model.axle]){
      for(var width of [-model.width*.43,model.width*.43]){
        var [wheelX,wheelZ]=at(next,width,depth);
        var y=surface(hooks,wheelX,wheelZ,centre-Math.sin(previous.pitch)*depth,.26,.32,true);
        if(y===null)return false;
        levels.push(y);
      }
    }
    if(Math.abs(levels[0]-levels[1])>.19||Math.abs(levels[2]-levels[3])>.19)return false;
    next.y=centre;
    next.pitch=Math.atan2((levels[0]+levels[1]-levels[2]-levels[3])*.5,2*model.axle);
    return Math.abs(next.pitch)<.20;
  }
  function occupied(pose,model,id,hooks){
    var a=Math.sin(pose.yaw),b=Math.cos(pose.yaw),c=Math.cos(pose.pitch),s=Math.sin(pose.pitch);
    for(var [x,y,z,r] of model.probes){
      var depth=y*s+z*c;
      if(hooks.clear?.(pose.x+x*b+depth*a,pose.y+y*c-z*s,pose.z-x*a+depth*b,r)===false)return true;
    }
    for(var fore of [-model.length*.36,0,model.length*.36]){
      var [x,z]=at(pose,0,fore);
      if(hooks.traffic?.(x,z,pose.y+.74,model.width*.51,id))return true;
    }
    return false;
  }
  function motion(record,pose){
    return {record:record,pose:pose,speed:0,steering:0,travel:0,wheelTravel:0,blocked:false,braking:true,notice:""};
  }
  function validateMove(current,next,hooks){
    var model=motionModel(current.record);
    return alignWithRoad(current.pose,next,model,hooks)&&!occupied(next,model,current.record.id,hooks);
  }
  function step(current,dt,flags,hooks){
    var old=current.pose,model=motionModel(current.record);
    var throttle=(flags&1?1:0)-(flags&2?1:0),turn=(flags&4?1:0)-(flags&8?1:0);
    var brake=!!(flags&32)||((flags&3)===3),precision=!!(flags&128);
    var speed=current.speed,max=precision?3.0:model.limit,reverse=precision?1.75:model.reverse;
    var opposite=throttle*speed<-.025;
    var target=brake||opposite?0:throttle>0?max:throttle<0?-reverse:0;
    var force=brake?12.6:opposite?8.9:throttle?(throttle<0?model.force*.69:model.force):2.15;
    current.braking=brake||opposite||Math.abs(speed)>.16&&Math.abs(target)<Math.abs(speed);
    current.speed=approach(speed,target,force*dt);
    current.steering=approach(current.steering,turn*model.turn/(1+Math.abs(speed)*.068),dt*2.9);
    if(Math.abs(current.speed)<.004){current.speed=0;return;}
    var distance=(speed+current.speed)*.5*dt;
    var angle=distance*Math.tan(current.steering)/(model.axle*1.94);
    var mid=old.yaw+angle*.5;
    var next={x:old.x+Math.sin(mid)*distance,y:old.y,z:old.z+Math.cos(mid)*distance,
      yaw:Math.atan2(Math.sin(old.yaw+angle),Math.cos(old.yaw+angle)),pitch:old.pitch};
    if(!validateMove(current,next,hooks)){
      current.speed=0;current.blocked=true;current.braking=true;
      return;
    }
    current.pose=next;current.travel+=Math.abs(distance);current.wheelTravel+=distance;current.blocked=false;
  }
  function advanceMotion(current,dt,flags,hooks){
    var time=clamp(dt,0,.12);
    while(time>.000001){
      var slice=Math.min(time,1/90);
      step(current,slice,flags,hooks);
      time-=slice;
    }
  }

  function create(world,parkedRecords){
    var records=parkedRecords||(Array.isArray(world)?world:world?.PARKED||life().PARKED);
    var parkedIds=new Set(records.map(function(record){return record.id;}));
    var stored=new Map(),leased=new Map(),current=null;
    function groundPose(record,ground){
      var saved=stored.get(record.id);
      if(saved)return {...saved};
      var p=staticPose(record,ground);
      p.y+=TYPES[record.type].drop;
      return p;
    }
    function select(player,hooks){
      if(current)return null;
      var p=position(player);
      if(!p)return null;
      var service=world?.claimRoadVehicle?world.liveRoadVehicles?.(p,hooks.ground)||[]:[];
      var available=records.concat(Array.from(leased.values()),service.filter(function(record){
        return typeof record.id==="string"&&!parkedIds.has(record.id)&&!leased.has(record.id)&&
          position(record)&&Number.isFinite(record.yaw)&&Number.isFinite(record.speed)&&
          Math.abs(record.speed)<=STOPPED&&!record.emergency&&!record.passengers?.length;
      }));
      var best=null;
      for(var record of available){
        var model=TYPES[record.type],saved=stored.get(record.id)||record;
        if(!model||Math.abs(p.y-saved.y)>.90||Math.hypot(p.x-saved.x,p.z-saved.z)>model.length*.5+3.3)continue;
        var pose=groundPose(record,hooks.ground);
        var entry=nearbyDoor(p,pose,model,record,hooks);
        if(entry&&(!best||entry.distance<best.entry.distance)&&!occupied(pose,model,record.id,hooks)){
          best={record:record,pose:pose,entry:entry,fromService:!parkedIds.has(record.id)&&!leased.has(record.id)};
        }
      }
      return best;
    }
    function candidate(player,hooks){
      var match=select(player,hooks);
      if(!match)return null;
      var record=match.record;
      return {id:record.id,kind:record.type,label:label(record),distance:match.entry.distance,
        position:match.entry.position,side:match.entry.side};
    }
    function board(id,player,hooks){
      var match=select(player,hooks);
      if(!match||match.record.id!==id)return false;
      var record=match.record;
      if(match.fromService){
        if(!world.claimRoadVehicle(id))return false;
        record={...record,driver:false};
        leased.set(id,record);
      }
      current=motion(record,match.pose);
      current.side=match.entry.side;
      return true;
    }
    function update(dt,flags,hooks){
      if(!current)return null;
      if(dt>0&&(flags&3)!==0)current.notice="";
      advanceMotion(current,dt,flags,hooks);
      return vehicle();
    }
    function vehicle(){
      if(!current)return null;
      var record=current.record,model=TYPES[record.type],pose={...current.pose,y:current.pose.y-model.drop};
      return {id:record.id,kind:record.type,label:label(record),pose:pose,speed:current.speed,
        steering:current.steering,travel:current.travel,blocked:current.blocked,braking:current.braking,
        notice:current.notice,camera:model.camera,width:model.width,length:model.length,spec:spec(record,current)};
    }
    function leave(hooks){
      if(!current)return null;
      if(Math.abs(current.speed)>STOPPED){current.notice="停稳车辆后再下车";return null;}
      var id=current.record.id,p=current.pose,model=TYPES[current.record.type];
      for(var side of [current.side,-current.side]){
        for(var fore of EXIT_STEPS){
          var along=clamp(fore,-model.length*.40,model.length*.40);
          var [x,z]=doorAt(p,model,side,.65,along),y=surface(hooks,x,z,p.y,.31,.37,false);
          if(y===null||!personClear(hooks,x,y,z,id))continue;
          var yaw=Math.atan2(x-p.x,-(z-p.z)),spawn={x:x,y:y,z:z,yaw:yaw,pitch:-.11};
          if(hooks.placePlayer&&!hooks.placePlayer(spawn))continue;
          stored.set(id,{...p});
          current=null;
          return spawn;
        }
      }
      current.notice="车门两侧暂无可下车的位置";
      return null;
    }
    function parked(p,ground){
      if(p.id===current?.record.id)return null;
      var saved=stored.get(p.id),pose=saved?{...saved,y:saved.y-TYPES[p.type].drop}:staticPose(p,ground);
      return {pose:pose,spec:spec(p)};
    }
    function stowed(){
      return Array.from(leased.values()).filter(function(p){return p.id!==current?.record.id;});
    }
    function lookup(id,ground){
      if(current?.record.id===id){
        var active=vehicle();
        return {id:id,kind:active.kind,pose:active.pose,speed:active.speed};
      }
      var record=leased.get(id)||records.find(function(p){return p.id===id;});
      return record?{id:id,kind:record.type,pose:parked(record,ground).pose,speed:0}:null;
    }
    function movedVehicles(){
      return records.concat(stowed()).filter(function(p){return p.id!==current?.record.id&&stored.has(p.id);}).map(function(p){
        var model=TYPES[p.type],pose=stored.get(p.id);
        return {id:p.id,pose:{...pose},width:model.width,length:model.length,height:model.height};
      });
    }
    function reset(restoreOriginal){
      if(current)stored.set(current.record.id,{...current.pose});
      current=null;
      if(restoreOriginal===true){
        // Captured vehicles already left the traffic loop. Keep their last real pose.
        for(var id of stored.keys())if(!leased.has(id))stored.delete(id);
      }
    }
    return Object.freeze({candidate:candidate,board:board,update:update,vehicle:vehicle,leave:leave,parked:parked,stowed:stowed,lookup:lookup,
      movedVehicles:movedVehicles,reset:reset});
  }
  return Object.freeze({create:create,motion:motion,advanceMotion:advanceMotion,validateMove:validateMove});
});
