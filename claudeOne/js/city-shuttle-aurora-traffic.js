/* A sedan pulls off River Lane; its driver joins the people watching the sky. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleAuroraTraffic=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var ID="river-lane-aurora-car",DRIVER=19,STREET=.27;
  var BAY=[301.85,STREET,1084.57],DOOR=[302.11,.44,1083.13],PHOTO=[303.1,.37,1047.10];
  // The connector caps the existing transverse curbs at both ends.
  var GRADE=[[1054.82,.37],[1057.32,.69],[1077.70,.69],[1080.42,.41],[1082.28,.41]];
  var WALK=[DOOR,[302.15,.41,1081.42],[303.1,.41,1081.42],
    ...GRADE.slice(0,4).reverse().map(function(row){return [303.1,row[1],row[0]];}),PHOTO];
  var PAINT=[.271,.395,.477],PAVING=[.461,.467,.434],EDGE=[.386,.418,.382],MARK=[.725,.715,.622];
  var clamp=function(v){return Math.max(0,Math.min(1,v));};
  function smooth(t){t=clamp(t);return t*t*(3-2*t);}
  function lerp(a,b,t){return a+(b-a)*t;}
  function heading(dx,dz){return Math.atan2(dx,dz);}
  function angle(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
  function carPoint(x,z){return [x,STREET,z];}
  function drift(x0,x1,z0,z1){
    return Array.from({length:10},function(_,i){
      var t=(i+1)/10;
      return carPoint(lerp(x0,x1,t),lerp(z0,z1,smooth(t)));
    });
  }
  var INBOUND=[carPoint(196,1087.14),carPoint(276.7,1087.14),...drift(276.7,BAY[0],1087.14,BAY[2])];
  var TURN=Array.from({length:10},function(_,i){
    var t=(i+1)/10,a=t*Math.PI/2;
    return carPoint(338.8+14.1*Math.sin(a),1087.14+14.1*(1-Math.cos(a)));
  });
  var OUTBOUND=[BAY,...drift(BAY[0],326.5,BAY[2],1087.14),carPoint(338.8,1087.14),...TURN,carPoint(352.9,1345)];
  function measure(points){
    var lengths=[0],total=0;
    for(var i=1;i<points.length;i++){
      total+=Math.hypot(points[i][0]-points[i-1][0],points[i][2]-points[i-1][2]);lengths.push(total);
    }
    return {points:points,length:total,ends:lengths};
  }
  var ROUTE_IN=measure(INBOUND),ROUTE_OUT=measure(OUTBOUND),FOOTWAY=measure(WALK);
  function at(path,d){
    var i=path.ends.findIndex(function(end,j){return j>0&&d<=end;});
    if(i<0)i=path.points.length-1;
    var a=path.points[i-1],b=path.points[i],t=clamp((d-path.ends[i-1])/(path.ends[i]-path.ends[i-1]));
    return {x:lerp(a[0],b[0],t),y:lerp(a[1],b[1],t),z:lerp(a[2],b[2],t),yaw:heading(b[0]-a[0],b[2]-a[2])};
  }
  function floorAt(pose,hooks){
    var height=hooks?.ground?.(pose.x,pose.z,pose.y+.57);
    if(Number.isFinite(height)&&Math.abs(height-pose.y)<.42)pose.y=height;
    return pose;
  }
  function author(b){
    b.site("aurora-river-layby","滨江生活街 · 观景临停位",0,0,"临停车位与滨江绿道之间的硬质接路",function(){
      var x=303.1,half=1.16;
      for(var i=1;i<GRADE.length;i++){
        var [a,y0]=GRADE[i-1],[c,y1]=GRADE[i],points=[[x-half,y0,a],[x+half,y0,a],[x+half,y1,c],[x-half,y1,c]];
        b.triangle("footway-"+i+"-a",[points[0],points[2],points[1]],PAVING,{material:24,wx:.86,wy:.64});
        b.triangle("footway-"+i+"-b",[points[0],points[3],points[2]],PAVING,{material:24,wx:.86,wy:.64});
        for(var side of [-1,1]){
          var edge=x+half*side,top0=[edge,y0-.024,a],top1=[edge,y1-.024,c],low0=[edge,-.11,a],low1=[edge,-.11,c];
          b.triangle("retaining-face-"+i+"-"+side+"-a",[top0,top1,low0],EDGE,{material:24,wx:.71,wy:.38});
          b.triangle("retaining-face-"+i+"-"+side+"-b",[low0,top1,low1],EDGE,{material:24,wx:.71,wy:.38});
          b.beam("footway-edge-"+i+"-"+side,[edge,y0-.074,a],[edge,y1-.074,c],.135,EDGE,{material:24});
        }
        if(i===2)b.part("walk-foundation",x,.277,(a+c)/2,2.30,.811,c-a,PAVING,{material:24});
      }
      for(var end of [-1,1]){
        var atX=BAY[0]+end*2.96;
        b.part("parking-end-"+end,atX,STREET+.006,BAY[2],.094,.008,2.31,MARK,{material:23,solid:false});
      }
      for(var i=0;i<5;i++)b.part("parking-lane-mark-"+i,BAY[0]-2.42+i*1.21,STREET+.006,BAY[2]+1.16,.78,.008,.091,MARK,{material:23,solid:false});
      for(var z of [1057.82,1077.23]){
        b.part("edge-post-"+z,x+half+.21,.99,z,.102,.63,.102,EDGE,{material:21});
        b.part("edge-reflector-"+z,x+half+.21,1.20,z,.113,.065,.113,[.814,.691,.364],{material:6,emission:.31,solid:false});
      }
    });
  }
  function create(){
    var state="idle",age=0,travel=0,wheels=0,foot=0,car=at(ROUTE_IN,0),speed=0,steer=0,walked=0;
    var driver=at(FOOTWAY,0),weatherOn=false,serial=0;
    function enter(phase){state=phase;age=0;}
    function drive(dt,route,hooks){
      var remain=route.length-travel,limit=state==="arrival"?9.9:travel<42?7.5:12;
      var goal=Math.min(limit,Math.sqrt(5.7*remain));
      var step=Math.min(remain,(speed+Math.max(-3.2*dt,Math.min(2.1*dt,goal-speed)))*dt);
      var next=floorAt(at(route,travel+step),hooks);
      var blocked=hooks?.blocked?.(next,ID);
      if(blocked){speed=0;return false;}
      travel+=step;wheels+=step;speed=dt?step/dt:0;
      steer=angle(next.yaw,at(route,Math.min(route.length,travel+2.25)).yaw);
      car={...next,y:next.y-.01};
      return remain<.004||travel===route.length;
    }
    function onFoot(dt,back,hooks){
      var was=foot;
      foot=back?Math.max(0,foot-dt*1.68):Math.min(FOOTWAY.length,foot+dt*1.55);
      walked+=Math.abs(foot-was);
      var next=floorAt(at(FOOTWAY,foot),hooks);
      var goal=back?next.yaw+Math.PI:next.yaw;
      next.yaw=driver.yaw+angle(driver.yaw,goal)*Math.min(1,dt*9);
      driver=next;
    }
    function update(dt,weather,observer,hooks){
      weatherOn=(weather?.aurora||0)>(weatherOn?.12:.24);
      if(state==="spent"&&!weatherOn)enter("idle");
      // The door opens over asphalt, not the top of the kerb. Use the same
      // physical foot elevation for stepping out and the first walking tick.
      if(state==="idle"&&weatherOn&&observer&&Math.hypot(observer[0]-PHOTO[0],observer[2]-PHOTO[2])<165){
        car=at(ROUTE_IN,0);travel=0;wheels=0;speed=7.8;steer=0;foot=0;walked=0;driver=floorAt(at(FOOTWAY,0),hooks);serial++;enter("arrival");
      }
      if(!(dt>0))return;
      age+=dt;
      if(state==="arrival"&&drive(dt,ROUTE_IN,hooks)){speed=0;enter("settle");}
      else if(state==="settle"&&age>.64)enter(weatherOn?"exit":"leave");
      else if(state==="exit"&&age>2.2)enter("walking");
      else if(state==="walking"||state==="returning"){
        onFoot(dt,state==="returning",hooks);
        if(state==="returning"&&foot<=0)enter("board");
        else if(state==="walking"&&foot>=FOOTWAY.length){enter("photo");}
        else if(state==="walking"&&!weatherOn)enter("returning");
      }else if(state==="photo"){
        driver.yaw+=angle(driver.yaw,Math.PI-.18)*Math.min(1,dt*4);
        if(!weatherOn&&age>2)enter("returning");
      }else if(state==="board"&&age>2.2)enter("leave");
      else if(state==="leave"&&drive(dt,ROUTE_OUT,hooks)){speed=0;enter("spent");}
      if(state==="leave"&&age===0)travel=0;
    }
    function hazards(){
      return state==="idle"||state==="spent"?[]:[{id:ID,pose:car,halfWidth:1.0,halfLength:2.4}];
    }
    function draw(b,{camera,inView,time}){
      var audio=[],events=[],visiblePeople=0,visibleVehicles=0;
      var present=state!=="idle"&&state!=="spent";
      if(!present)return {events:events,audio:audio,visiblePeople:0,visibleVehicles:0,people:0,vehicles:0};
      var moving=state==="arrival"||state==="leave",boarding=state==="board",stepping=state==="exit"||boarding;
      var door=stepping?.94*smooth(age/.52)*(1-smooth((age-1.52)/.57)):0;
      var move=stepping?smooth((age-.55)/.93):0,outward=boarding?1-move:move;
      var inside=moving||state==="settle"||stepping&&outward<.10;
      var distance=Math.hypot(car.x-camera[0],car.y-camera[1],car.z-camera[2]);
      if(inView(car,4,206)){
        Actors.drawVehicle(b,ID,car,{type:"car",paint:PAINT,driver:DRIVER,rightHandDrive:true,doorAngle:door,
          hideDriver:!inside,parked:!moving,speed:speed,wheelTravel:wheels,braking:!moving||state==="arrival"&&travel>ROUTE_IN.length-11,
          steering:steer*2.8,turning:Math.abs(steer)>.024||state==="arrival"&&travel>ROUTE_IN.length-20,
          indicatorSide:state==="arrival"?1:-1},time,distance);
        visibleVehicles=1;
      }
      if(distance<95&&(moving||stepping))audio.push({id:ID,kind:"car",x:car.x,y:car.y+.81,z:car.z,
        gain:moving?.45:.075,pitch:.74+speed*.047,speed:speed,doors:door>.12});
      var pose=driver;
      if(stepping){
        pose={x:lerp(BAY[0]+.13,DOOR[0],outward),y:lerp(car.y+.24,driver.y,outward),
          z:lerp(BAY[2]-.51,DOOR[2],outward),yaw:boarding?.23:Math.PI+.10,crouch:(1-outward)*.46};
      }
      var walking=state==="walking"||state==="returning",beat=(age+1.1)%9.4;
      var shooting=state==="photo"&&beat>1.0&&beat<6.94;
      if(!inside&&inView(pose,2.05,105)){
        var p={...pose,name:"周宛晴",lookPitch:shooting?-.20:state==="photo"?-.065:0,lookYaw:shooting?Math.sin(age*.7)*.16:0};
        Actors.drawPerson(b,ID+"-driver",p,Actors.PROFILES[DRIVER],shooting?"photograph":walking||stepping?"walk":"wait",
          time,walking?1.56:stepping?.7:0,Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]),walked+(stepping?outward:0));
        visiblePeople=1;
      }
      if(shooting&&beat>2.76&&beat<2.98)audio.push({id:ID+"-shutter",kind:"vote-tap",x:pose.x,y:pose.y+1.4,z:pose.z,
        radius:7,gain:.12,oneShot:true,event:serial*1000+Math.floor(age/9.4)});
      if(walking&&Math.hypot(camera[0]-pose.x,camera[2]-pose.z)<12)
        audio.push({id:ID+"-steps",kind:"footsteps",x:pose.x,y:pose.y+.35,z:pose.z,radius:12,gain:.23,
          oneShot:true,event:Math.floor(Actors.gaitPhase("walk",Actors.PROFILES[DRIVER],walked,time)/Math.PI)});
      if(Math.hypot(camera[0]-PHOTO[0],camera[2]-PHOTO[2])<65){
        var label={arrival:"滨江生活街 · 有司机打灯靠边",settle:"滨江生活街 · 车辆停进临停位",
          exit:"司机开门往江边走",walking:"司机沿接路去看极光",photo:"周宛晴也在给极光拍照",
          returning:"周宛晴收起手机去取车",board:"周宛晴回到车内",leave:"车辆驶离临停位"}[state];
        events.push({id:ID,kind:"street-life",phase:state,label:label,x:pose.x,y:pose.y,z:pose.z,range:15});
      }
      return {events:events,audio:audio,visiblePeople:visiblePeople,visibleVehicles:visibleVehicles,people:1,vehicles:1};
    }
    return Object.freeze({update:update,draw:draw,hazards:hazards});
  }
  return Object.freeze({ID:ID,author:author,create:create});
});
