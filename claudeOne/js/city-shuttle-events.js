/* Shared world-clock incidents. Rendering never advances an event or teleports its actors. */
(function(root,factory){var node=typeof module==="object"&&module.exports,api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,node?require("./city-shuttle-actors.js"):root.CityShuttleActors,node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);if(node)module.exports=api;if(root)root.CityShuttleEvents=api;})(typeof window!=="undefined"?window:globalThis,function(Road,Actors,Alley){
  "use strict";
  var clamp=function(x,a,b){return Math.max(a,Math.min(b,x));};
  var TARGET=Object.freeze({x:1975.2,y:2.10,z:-954.2});
  var LABELS=Object.freeze({smoulder:"厨房冒烟",alarm:"厨房报警 · 街坊正在离开",dispatch:"消防车正在赶来",deploy:"消防员正在铺设水带",
    suppress:"消防员正在灭火",cool:"火势已控制 · 正在检查",pack:"消防员正在收整器材",return:"消防车正在返库",recover:"小厨正在清理",complete:"小厨已恢复"});
  var BAY=Object.freeze({x:1584,y:.36,z:-1778,gateZ:-1763.67});
  var PARK=Object.freeze({x:1965,y:.36,z:-1033});
  var CREW_EXITS=[[1.86,0,2.38],[-1.86,0,2.38],[-1.86,0,1.53]];
  var SPAWNS=Object.freeze([
    {id:"port-kitchen-fire",name:"东港 · 小厨与消防响应",x:1956.4,y:2.6,z:-952.45,yaw:.87,pitch:-.18},
    {id:"port-fire-arrival",name:"东港 · 消防车到场",x:1977,y:7.5,z:-1060,yaw:-2.72,pitch:-.16},
    {id:"fire-station-bay",name:"消防站 · 出车车库",x:1584,y:3.0,z:-1752,yaw:0,pitch:-.02}
  ]);
  var RESPONDER=Object.freeze(Object.assign({},Actors.PROFILES[6],{id:"fire-responder",hat:null,bag:false,reflective:true,firefighter:true,
    top:[.22,.25,.23],bottom:[.19,.22,.22],helmet:[.78,.62,.22]}));
  function smooth(points,radius){
    var out=[points[0]];
    for(var i=1;i<points.length-1;i++){
      var a=points[i-1],p=points[i],c=points[i+1],la=Math.hypot(p[0]-a[0],p[2]-a[2]),lc=Math.hypot(c[0]-p[0],c[2]-p[2]);
      var r=Math.min(radius,la*.28,lc*.28),start=p.map(function(v,j){return v+(a[j]-v)*r/la;}),end=p.map(function(v,j){return v+(c[j]-v)*r/lc;});
      out.push(start);
      for(var step=1;step<=10;step++){var t=step/10,s=1-t;out.push(p.map(function(v,j){return s*s*start[j]+2*s*t*v+t*t*end[j];}));}
    }
    out.push(points[points.length-1]);return {points:out};
  }
  var dockResponse=Road.dockSpan(-1730,-1190).map(function(p){return [p[0],.27,p[2]];});
  var OUT=smooth([[1584,.36,-1778],[1584,.36,-1730],[1740,.27,-1730],...dockResponse,[1740,.27,-1190],[1965,.27,-1190],[1965,.36,-1033]],11);
  var HOME=smooth([[1965,.36,-1033],[1965,.36,-1018],[1974,.36,-1018],[1974,.36,-1050],[1965,.36,-1050],
    [1965,.27,-1190],[1740,.27,-1190],...dockResponse.slice().reverse(),[1740,.27,-1730],[1584,.36,-1730],[1584,.36,-1778]],11);
  OUT._path=Road.segments(OUT);HOME._path=Road.segments(HOME);
  function person(id,profile,x,y,z,yaw,mode,hidden){return {id:id,profile:profile,pose:{x:x,y:y,z:z,yaw:yaw},mode:mode||"wait",hidden:!!hidden,
    speed:0,direction:0,movingSpeed:0,travel:0,eventOwned:true};}
  function pathFor(p,points,mode,speed){
    var route={points:points,closed:false,corridor:.43,stops:[],visit:{mode:mode,seconds:3600}};route._path=Road.segments(route);
    p.path=route;p.distance=.00001;p.direction=1;p.side=0;p.baseSide=0;p.speed=speed||1.35;p.waiting=0;p.activity=null;
    p.yaw=Number.isFinite(p.pose.yaw)?p.pose.yaw:Road.sample(route,0,0).yaw;
    p.detourSide=null;p.stuck=0;p.mode="walk";p.hidden=false;
  }
  function floor(hooks,x,z,y){var v=hooks&&hooks.ground?hooks.ground(x,z,y+.9):NaN;return Number.isFinite(v)?v:y;}
  function exitPose(index,truck){
    var local=CREW_EXITS[index],s=Math.sin(truck.yaw),c=Math.cos(truck.yaw);
    return {x:truck.x+local[0]*c+local[2]*s,y:truck.y,z:truck.z-local[0]*s+local[2]*c,yaw:truck.yaw};
  }
  function Controller(){
    this.id="port-kitchen-01";this.phase="idle";this.elapsed=0;this.clock=0;this.started=null;this.heat=0;this.wet=0;this.gate=0;
    this.path=OUT;this.distance=0;this.speed=0;this.truck={x:BAY.x,y:BAY.y,z:BAY.z,yaw:0,pitch:0,roll:0};
    this.crewProgress=[0,0,0];this.crewBoard=[0,0,0];this.water=false;this.pressure=0;this.stream=null;this.history=[];
    this.staff=[person("incident-cook-a",Actors.PROFILES[11],1964.2,.41,-957.4,1.2,"vendor"),
      person("incident-cook-b",Actors.PROFILES[21],1968.4,.41,-950.1,-1.0,"vendor"),
      person("incident-customer",Actors.PROFILES[18],1956.4,.36,-948.5,Math.PI/2,"buy")];
    this.crew=[0,1,2].map(function(i){return person("incident-firefighter-"+i,RESPONDER,BAY.x,BAY.y,BAY.z,0,"wait",true);});
    this.people=this.staff.concat(this.crew);
  }
  Controller.prototype.enter=function(phase){this.phase=phase;this.elapsed=0;this.history.push({phase:phase,time:this.clock});};
  Controller.prototype.evacuate=function(){
    this.staff.forEach(function(p,i){
      var exit=p.pose.x>1959?[[p.pose.x,p.pose.y,p.pose.z],[1961.0,.41,-954],[1958.3,.36,-954]]:[[p.pose.x,p.pose.y,p.pose.z]];
      var safe=[[1956.2,.36,-954],[1956.2,.36,-1012.5],[1945,.36,-1024+i*4]];
      pathFor(p,exit.concat(safe),i===2?"phone":"wait",1.55+i*.09);
    });
  };
  Controller.prototype.startCrew=function(index){
    var p=this.crew[index],at=exitPose(index,this.truck);p.pose=at;
    var points=index===2?[[at.x,at.y,at.z],[1962.8,.36,-1030.2],[1963.15,.36,-1035.3]]:
      [[at.x,at.y,at.z],[index===0?1967.6:1962.3,.36,-1017.3],[index===0?1957:1955.5,.36,-1014.3],
        [index===0?1957:1955.5,.36,index===0?-958.5:-961.7],[index===0?1957:1955.5,.36,index===0?-954.2:-956.4]];
    p.responsePath=points;pathFor(p,points,index===2?"collect":"hose",1.66-index*.07);
  };
  Controller.prototype.packCrew=function(){this.crew.forEach(function(p,index){
    var points=p.responsePath.slice().reverse();points[0]=[p.pose.x,p.pose.y,p.pose.z];pathFor(p,points,"board",1.47);this.crewBoard[index]=0;
  },this);};
  Controller.prototype.drive=function(dt,world,hooks){
    var length=this.path._path.length,remaining=length-this.distance,target=Math.min(18,Math.sqrt(Math.max(0,remaining*4.6)));
    var look=Road.sample(this.path,Math.min(length-.0001,this.distance+Math.max(7,this.speed*.8)),0);
    var occupied=(world.vehicles||[]).some(function(v){
      var p=Road.sample(v.route,(v.distance+v.speed*.3)%v.route._path.length,v.route.lane+(v.pullOver||0));
      return Math.hypot(p.x-look.x,p.z-look.z)<(v.length/2+3.6);
    });
    if(occupied)target=0;
    if(this.phase==="return"&&remaining<65&&this.gate<.96)target=Math.min(target,Math.sqrt(Math.max(0,(remaining-26)*6)));
    this.speed=Math.max(0,this.speed+clamp(target-this.speed,-3.5*dt,2.3*dt));
    this.distance=Math.min(length,this.distance+this.speed*dt);
    if(remaining<.07){this.distance=length;this.speed=0;}
    var at=Road.sample(this.path,Math.min(length-.00001,this.distance),0),before=Road.sample(this.path,Math.max(0,this.distance-2.7),0),after=Road.sample(this.path,Math.min(length-.00001,this.distance+2.7),0);
    at.y=floor(hooks,at.x,at.z,at.y);var back=floor(hooks,before.x,before.z,at.y),front=floor(hooks,after.x,after.z,at.y);
    at.pitch=clamp(-Math.atan2(front-back,5.4),-.11,.11);at.roll=0;this.truck=at;
    return this.distance>=length-.01&&this.speed<.12;
  };
  // Only the original 9 m half-corridor is reserved. Its centre is the
  // nearest point on the built road, not a widened box around the old axis.
  var westSpans=Road.segments(Road.ROADS.find(function(r){return r.id==="port-west";})).segments;
  function inWestClearway(p){
    if(p.z<=-1900||p.z>=-1100)return false;
    var lo=0,hi=westSpans.length;
    while(lo<hi){
      var mid=(lo+hi)>>>1;
      if(westSpans[mid].b[2]<p.z-9)lo=mid+1;else hi=mid;
    }
    for(var i=lo;i<westSpans.length&&westSpans[i].a[2]<p.z+9;i++){
      var s=westSpans[i],x=p.x-s.a[0],z=p.z-s.a[2],dx=s.delta[0],dz=s.delta[2];
      var t=clamp((x*dx+z*dz)/(dx*dx+dz*dz),0,1);
      if((x-t*dx)**2+(z-t*dz)**2<81)return true;
    }
    return false;
  }
  Controller.prototype.traffic=function(v,dt){
    var onCall=this.phase==="dispatch"||this.phase==="return",p=Road.sample(v.route,v.distance,v.route.lane),d=Math.hypot(p.x-this.truck.x,p.z-this.truck.z);
    var broad=onCall&&d<100&&(inWestClearway(p)||(Math.abs(p.z+1190)<9&&p.x>1730&&p.x<2040));
    var desired=broad?3.2:0;
    v.pullOver=(v.pullOver||0)+clamp(desired-(v.pullOver||0),-dt*1.5,dt*1.5);
    return desired?Math.max(2,v.maxSpeed*.43):v.maxSpeed;
  };
  Controller.prototype.avoid=function(world){
    var active=!['idle','return','complete','recover'].includes(this.phase);
    world.people.forEach(function(p){if(p.eventOwned||p.hidden||!p.path)return;
      var d=Math.hypot(p.pose.x-1968,p.pose.z+954);
      if(active&&d<34){
        var next=Road.sample(p.path,clamp(p.distance+p.direction*1.3,.0001,p.path._path.length-.0001),p.side);
        if(Math.hypot(next.x-1968,next.z+954)<d){p.direction*=-1;p.waiting=.25;p.detourSide=null;}
        if(!p.beforeIncident)p.beforeIncident={mode:p.mode,speed:p.speed};p.mode="run";p.speed=Math.max(p.speed,1.8);
      }else if(p.beforeIncident){p.mode=p.beforeIncident.mode;p.speed=p.beforeIncident.speed;p.beforeIncident=null;}
    });
  };
  Controller.prototype.update=function(dt,time,world,hooks){
    if(dt<=0)return;this.clock=time;this.elapsed+=dt;
    var wanted=(this.phase==="dispatch"&&this.distance<45)||(this.phase==="return"&&this.path._path.length-this.distance<48);
    this.gate=clamp(this.gate+(wanted?1:-1)*dt/3.2,0,1);
    if(this.phase==="idle"){
      if(time>=18){this.started=time;this.heat=.15;this.enter("smoulder");}
    }else if(this.phase==="smoulder"){
      this.heat=Math.min(.33,this.heat+dt*.026);
      if(this.elapsed>=6){this.evacuate();this.enter("alarm");}
    }else if(this.phase==="alarm"){
      this.heat=Math.min(.55,this.heat+dt*.025);if(this.elapsed>=5)this.enter("dispatch");
    }else if(this.phase==="dispatch"){
      this.heat=Math.min(1,this.heat+dt*.006);
      if(this.gate>.98||this.distance>25)if(this.drive(dt,world,hooks))this.enter("deploy");
    }else if(this.phase==="deploy"){
      this.heat=Math.min(1,this.heat+dt*.004);
      this.crew.forEach(function(p,i){var progress=clamp((this.elapsed-2-i*1.35)/2.4,0,1);this.crewProgress[i]=progress;
        if(progress>=1&&p.hidden)this.startCrew(i);
      },this);
      if(this.crew.every(function(p){return p.activity=== (p===this.crew[2]?"collect":"hose");},this))this.enter("suppress");
    }else if(this.phase==="suppress"){
      this.pressure=clamp(this.pressure+dt*.45,0,1);
      var p=this.crew[0];p.yaw=p.pose.yaw=Math.atan2(TARGET.x-p.pose.x,TARGET.z-p.pose.z);
      p.pose.hosePitch=Math.atan2(TARGET.y-p.pose.y-1.15*p.profile.height/1.77,Math.hypot(TARGET.x-p.pose.x,TARGET.z-p.pose.z));
      var start=Actors.hoseOutlet(p.pose,p.profile),delta=[TARGET.x-start[0],TARGET.y-start[1],TARGET.z-start[2]],span=Math.hypot.apply(Math,delta),clear=true;
      if(hooks&&hooks.clear)for(var along=.05;along<span-.25;along+=.23){var t=along/span;
        if(!hooks.clear(start[0]+delta[0]*t,start[1]+delta[1]*t+Math.sin(Math.PI*t)*.07,start[2]+delta[2]*t,.025)){clear=false;break;}
      }
      this.stream={start:start,end:[TARGET.x,TARGET.y,TARGET.z]};this.water=clear&&this.pressure>.25;
      if(this.water){this.heat=Math.max(0,this.heat-dt*.023*this.pressure);this.wet=Math.min(1,this.wet+dt*.012);}
      if(this.heat<=.001){this.heat=0;this.water=false;this.enter("cool");}
    }else if(this.phase==="cool"){
      this.pressure=Math.max(0,this.pressure-dt*.16);if(this.elapsed>=12){this.packCrew();this.enter("pack");}
    }else if(this.phase==="pack"){
      this.crew.forEach(function(p,i){if(p.activity!=="board")return;p.hidden=true;this.crewBoard[i]=Math.min(1,this.crewBoard[i]+dt/2.4);this.crewProgress[i]=1-this.crewBoard[i];},this);
      if(this.crewBoard.every(function(p){return p>=1;})){this.path=HOME;this.distance=0;this.speed=0;this.enter("return");}
    }else if(this.phase==="return"){
      if(this.drive(dt,world,hooks)){
        this.staff.forEach(function(p,i){var end=i===0?[1966.4,.41,-958.9]:i===1?[1968.4,.41,-947.86]:[1956.4,.36,-948.5];
          var points=[[p.pose.x,p.pose.y,p.pose.z],[1956.2,.36,-1011.7],[1956.2,.36,-954]];
          if(i!==2){points.push([1961,.41,-954]);points.push(i===0?[1966.4,.41,-956.9]:[1968.4,.41,-951]);}
          points.push(end);pathFor(p,points,i===2?"wait":"wash",1.16+i*.07);
          if(i===1)p.path.visit.tap=[1968.4,1.82,-947.18,1.30];
        });this.enter("recover");
      }
    }else if(this.phase==="recover"){
      if(this.staff.every(function(p){return !!p.activity;})&&this.elapsed>30){
        this.staff.forEach(function(p,i){p.path=null;p.activity=null;p.waiting=0;p.mode=i===2?"buy":"vendor";p.speed=0;p.movingSpeed=0;p.pose.yaw=p.yaw;});
        this.enter("complete");
      }
    }
    if(this.phase!=="suppress")this.water=false;
    this.crew.forEach(function(p){if(p.activity==="hose"){p.yaw=p.pose.yaw=Math.atan2(TARGET.x-p.pose.x,TARGET.z-p.pose.z);
      p.pose.hosePitch=Math.atan2(TARGET.y-p.pose.y-1.15*p.profile.height/1.77,Math.hypot(TARGET.x-p.pose.x,TARGET.z-p.pose.z));}
      if(p.activity==="collect")p.yaw=p.pose.yaw=Math.atan2(1963.75-p.pose.x,-1035.5-p.pose.z);
    });
    this.avoid(world);
  };
  Controller.prototype.snapshot=function(){return {id:this.id,type:"fire",phase:this.phase,elapsed:this.elapsed,started:this.started,heat:this.heat,water:this.water,
    truck:{x:this.truck.x,y:this.truck.y,z:this.truck.z,yaw:this.truck.yaw,speed:this.speed},distance:this.distance,pathLength:this.path._path.length,
    gate:this.gate,crewProgress:this.crewProgress.slice(),wet:this.wet};};
  function author(b){
    b.site("port-kitchen","东港 · 轮班小厨",1969,-954,"菜市侧巷内有实际门洞、灶台、排烟管和出入口的轮班厨房，消防响应使用相同的道路与地面",function(){
      var wall=[.48,.48,.40],metal=[.40,.43,.40],tile=[.58,.62,.54];
      b.part("floor",0,.34,0,20,.14,24,tile,{material:24,wx:.43,wy:.44});
      b.part("roof",0,5.74,0,20.6,.25,24.6,metal,{material:22,wy:.16});
      b.cylinder("smoke-detector",2,5.57,0,.13,.066,.13,[.76,.77,.68],{material:27});
      b.part("back-wall",9.8,2.99,0,.40,5.16,24,wall,{material:23,wx:.24,wy:.14});
      for(var side of [-1,1]){
        b.part("end-wall-"+side,0,2.99,side*11.8,20,5.16,.40,wall,{material:23});
        b.part("front-pier-"+side,-9.8,2.99,side*6.85,.40,5.16,9.9,wall,{material:23});
      }
      b.part("door-head",-9.8,4.57,0,.40,2.0,3.8,wall,{material:23});
      b.part("door-threshold",-9.7,.40,0,.70,.06,3.8,tile,{material:24,wx:.27,wy:.27});
      b.part("door-leaf",-8.34,1.9,-1.96,2.66,3.0,.08,[.29,.38,.34],{material:22,wy:.17});
      b.part("door-handle",-8.2,1.75,-1.88,.16,.34,.05,"silver",{material:21});
      b.part("stove-body",6.2,1.02,-.2,3.6,1.22,1.70,metal,{material:21});
      b.part("stove-top",6.2,1.68,-.2,3.75,.10,1.82,[.30,.34,.31],{material:21});
      for(var x of [-.9,.9])for(var z of [-.42,.42])b.cylinder("burner-"+x+"-"+z,6.2+x,1.75,-.2+z,.27,.065,.27,[.16,.19,.17],{material:21});
      b.cylinder("stock-pot",5.3,2.0,-.62,.37,.46,.37,"silver",{material:21});
      b.part("extractor-hood",6.1,3.42,-.2,4.15,.55,2.22,metal,{material:21,pitch:.07});
      b.part("flue",7.1,5.66,-.2,.73,4.28,.70,metal,{material:21});
      b.part("flue-rain-cap",7.1,7.89,-.2,1.1,.16,1.05,metal,{material:21});
      b.part("prep-counter",-1.6,1.25,-6.1,7.9,.14,1.23,tile,{material:27});
      for(var leg of [-1,1])b.part("counter-foot-"+leg,-1.6+leg*3.15,.80,-6.1,.13,.82,1.12,metal,{material:21});
      b.part("cutting-board",-2.6,1.35,-6.1,.73,.045,.47,[.53,.40,.25],{material:26});
      b.part("sink-back",-.6,1.30,7.2,4.3,.13,1.16,tile,{material:27});
      b.part("sink-bowl",-.6,1.32,7.2,1.5,.17,.82,metal,{material:21});
      b.beam("faucet-rise",[-.6,1.32,7.58],[-.6,1.82,7.58],.06,metal,{material:21});
      b.beam("faucet-outlet",[-.6,1.82,7.58],[-.6,1.82,6.82],.06,metal,{material:21});
      b.cylinder("extinguisher",-8.66,1.2,3.6,.14,.75,.14,[.61,.16,.11],{material:21});
      b.part("wall-lamp",-9.17,4.13,0,.46,.10,1.2,[.86,.78,.57],{material:6,emission:1.8,parameter:9});
      Alley.chineseSign(b,"kitchen-name",-10.05,4.5,0,3.06,.68,-Math.PI/2,2,[.47,.44,.32]);
    },{kind:"incident-site"});
    b.site("fire-service-access","消防出入口与厨房侧弄",0,0,"消防站和厨房服务路以实体坡道接回现有道路，人车都读取相同的地面",function(){
      Alley.approach(b,{id:"station-apron-link",axis:"x",start:1694,end:1722.10,cross:-1730,low:.36,high:.41,width:8.4});
      Alley.approach(b,{id:"kitchen-drive-link",axis:"z",start:-1176.05,end:-1155.3,cross:1965,low:.41,high:.36,width:8.4});
      Alley.approach(b,{id:"kitchen-door-ramp",axis:"x",start:1957.5,end:1959.7,cross:-954,low:.36,high:.43,width:3.8});
    },{kind:"street-furniture"});
  }
  Controller.prototype.draw=function(b,camera,time){
    var audio=[],nearKitchen=Math.hypot(camera[0]-1969,camera[2]+954),nearTruck=Math.hypot(camera[0]-this.truck.x,camera[2]-this.truck.z);
    if(Math.hypot(camera[0]-BAY.x,camera[2]-BAY.gateZ)<1100)b.site("fire-gate","消防库门",BAY.x,BAY.gateZ,"卷帘在出车前开启，车辆离开及返库后关闭",function(){
      var h=5.6*(1-this.gate);
      if(h>.015)b.part("shutter",0,5.96-h/2,0,9.4,h,.16,[.59,.18,.13],{material:22,wy:.17});
      b.cylinder("roller",0,6.17,0, .22+this.gate*.17,9.7,.22+this.gate*.17,[.39,.40,.35],{roll:Math.PI/2,material:21});
    }.bind(this));
    if(nearTruck<3000)drawEngine(b,this.truck,{speed:this.speed,alert:this.phase==="dispatch",parked:this.speed<.1,
      crew:RESPONDER,crewProgress:this.crewProgress,doors:this.phase==="deploy"||this.phase==="pack"?clamp(this.elapsed/2,0,1):0},time,nearTruck);
    if(nearTruck<220&&this.speed>.1)audio.push({id:this.id+"-engine",kind:"truck",x:this.truck.x,y:this.truck.y+1,z:this.truck.z,gain:.58,radius:220,pitch:.72+this.speed*.027});
    if(nearTruck<500&&this.phase==="dispatch")audio.push({id:this.id+"-siren",kind:"siren",x:this.truck.x,y:this.truck.y+3,z:this.truck.z,gain:.52,radius:500});
    if(nearKitchen<170&&this.heat>0)audio.push({id:this.id+"-fire",kind:"fire",x:TARGET.x,y:TARGET.y,z:TARGET.z,gain:.36+this.heat*.43,radius:170});
    if(nearKitchen<100&&this.water)audio.push({id:this.id+"-hose",kind:"hose",x:this.stream.start[0],y:this.stream.start[1],z:this.stream.start[2],gain:.58,radius:100});
    if(nearTruck<100&&['alarm','deploy'].includes(this.phase))audio.push({id:this.id+"-radio",kind:"radio",x:this.truck.x,y:this.truck.y+1.6,z:this.truck.z,gain:.20,radius:100});
    if(nearKitchen<850&&this.phase!=="idle")this.drawFire(b,time,nearKitchen);
    if(nearKitchen<200&&this.water)this.drawWater(b,time);
    if(nearKitchen<250&&['deploy','suppress','cool','pack'].includes(this.phase)&&!this.crew[0].hidden)this.drawHose(b);
    if(nearKitchen<350&&!['idle','smoulder','alarm','dispatch','complete'].includes(this.phase))b.site("fire-perimeter","消防作业边界",1965,-1019,"现场水带、警示锥与作业位置保持可见且不瞬移",function(){
      for(var side of [-1,1])b.cylinder("cone-"+side,side*4,.74,0,.28,.76,.28,[.78,.39,.14],{parameter:.1,material:13});
    });
    return {audio:audio,event:this.snapshot()};
  };
  Controller.prototype.drawFire=function(b,time,distance){
    var heat=this.heat,smoke=heat>0?heat:this.phase==="cool"?Math.max(0,1-this.elapsed/12)*.32:0;
    b.site("kitchen-fire","东港厨房火情",TARGET.x,TARGET.z,"灶台火焰、排烟、冷却水迹和处置后的烟熏痕迹来自同一事件状态",function(){
      if(heat>0){
        b.ball("alarm-led",-4.2,5.52,.2,.025,.025,.025,Math.sin(time*8)>0?[.88,.15,.07]:[.18,.13,.10],{material:6,emission:.7,solid:false});
        for(var i=0;i<(distance<150?9:4);i++){
          var flicker=.72+.28*Math.sin(time*5.1+i*2.8),width=.15+heat*.19,height=.40+heat*.98*flicker;
          b.cylinder("flame-"+i,Math.sin(i*2.2)*.83,1.73+height/2,Math.cos(i*2.4)*.57,
            width,height,width*.74,[.96,.29+i%3*.11,.045],{parameter:.06,pitch:Math.sin(time*3+i)*.12,roll:Math.cos(time*4+i)*.16,
              material:33,emission:1.4,glyph:"*",phase:time+i,solid:false});
        }
        b.ball("fire-light",0,2.15,0,.03,.03,.03,[1,.33,.08],{material:6,emission:1.8+heat,parameter:19,solid:false});
      }
      if(smoke>0)for(var i=0;i<(distance<220?18:8);i++){
        var age=time-this.started-i*.42;if(age<0)continue;
        var rise=(age%6.5)/6.5,radius=(.35+rise*2.3)*(.55+smoke*.67),y=7.86+rise*(8+smoke*12);
        b.ball("smoke-"+i,.9+rise*4.4+Math.sin(i*3.1+time*.3)*rise,y,Math.sin(i*1.7)*radius*.7,
          radius,radius*1.22,radius*.87,[.23+rise*.16,.25+rise*.15,.24+rise*.17],{material:32,detail:clamp(smoke*(1-rise)*.62,.06,.62),phase:i+time*.1,glyph:"~",solid:false});
      }
      if(this.wet>0){
        var spread=Math.min(1,.35+.92*Math.sqrt(this.wet));
        [[-1.65,.01,1.9,.76],[-3.28,-.74,1.76,1.04],[-5.15,-.39,.88,.46]].forEach(function(p,i){
          b.ball("wet-floor-"+i,p[0],.418,p[1],p[2]*spread,.008,p[3]*spread,[.16,.20,.18],{material:35,detail:.24+spread*.26,solid:false});
        });
        b.part("soot-on-hood",-.05,3.42,1.13,2.6,.34,.016,[.14,.17,.15],{material:23,solid:false});
      }
    }.bind(this));
  };
  Controller.prototype.drawWater=function(b,time){
    var start=this.stream.start,end=this.stream.end,pressure=this.pressure;
    b.site("fire-water","消防水带与水流",0,0,"水流从消防员手中喷嘴连续进入真实门洞，落点与灭火判定一致",function(){
      var last=start;
      for(var i=1;i<=16;i++){
        var t=i/16,p=start.map(function(v,j){return v+(end[j]-v)*t;});p[1]+=Math.sin(Math.PI*t)*.07;
        b.beam("jet-"+i,last,p,.045+pressure*.025,[.64,.73,.72],{material:34,detail:.68,solid:false,glyph:":"});last=p;
      }
      for(var i=0;i<12;i++){
        var a=i*2.4+time*3.0,r=.16+(i%4)*.1;
        b.ball("impact-"+i,end[0]+Math.cos(a)*r,end[1]+Math.sin(a*1.3)*r,end[2]+Math.sin(a)*r,.055,.07,.04,[.70,.77,.73],{material:34,detail:.41,solid:false});
      }
    });
  };
  Controller.prototype.drawHose=function(b){
    var lead=this.crew[0],original={points:lead.responsePath},length=Road.segments(original).length;
    var laid=this.phase==="deploy"?lead.distance:this.phase==="pack"?Math.max(0,length-lead.distance):length;
    var trail=[[this.truck.x-1.31,this.truck.y+.82,this.truck.z-2.5],[1962.8,.43,-1035.3],[1962.8,.43,-1028.6],[1967.6,.43,-1028.6]];
    for(var d=0;d<laid;d+=2.4){var p=Road.sample(original,d,0);trail.push([p.x,p.y+.07,p.z]);}
    trail.push([lead.pose.x,lead.pose.y+.12,lead.pose.z],Actors.hoseInlet(lead.pose,lead.profile));
    b.site("fire-hose","消防水带",0,0,"从泵接口沿侧巷铺到喷嘴后方的连续水带",function(){
      for(var i=1;i<trail.length;i++)b.beam("line-"+i,trail[i-1],trail[i],.097,[.62,.56,.40],{material:13,solid:false,glyph:"-"});
    });
  };
  function drawEngine(b,pose,spec,time,distance){
    b.site(spec.siteId||"fire-engine","水罐消防车",pose.x,pose.z,"有开放乘员舱、转动驾驶室门、泵表、卷管、器材舱、随车梯与随地面变化姿态的消防车",function(){
      var e=new Actors.Emitter(b,pose,""),paint=[.65,.17,.12],metal=[.53,.57,.53],dark=[.15,.18,.17],detail=distance<100;
      if(distance>650){e.part("distant-chassis",[0,1.5,0],[2.5,2.7,8.6],paint);e.part("distant-ladder",[0,3.02,-1.0],[1.3,.13,5.2],metal);return;}
      e.part("frame",[0,.42,-.08],[2.48,.22,8.35],dark,{material:21,solid:true});
      e.part("cab-floor",[0,.77,2.35],[2.43,.16,3.64],dark,{material:21,solid:true});
      e.part("cab-nose",[0,1.21,4.05],[2.47,.94,.21],paint,{pitch:-.06,material:21,solid:true});
      e.part("cab-roof",[0,3.12,2.32],[2.48,.17,3.64],paint,{material:21,solid:true});
      e.part("cab-back",[0,1.51,.55],[2.47,1.34,.15],paint,{material:21,solid:true});
      e.part("windscreen",[0,2.28,4.12],[2.24,1.19,.037],[.25,.37,.39],{material:16});
      e.part("windscreen-center",[0,2.28,4.15],[.045,1.27,.06],metal,{material:21});
      e.part("front-bumper",[0,.77,4.25],[2.57,.20,.26],metal,{material:21,solid:true});
      for(var letter=0;letter<4;letter++)e.part("front-title-"+letter,[(letter-1.5)*.22,1.57,4.185],[.18,.22,.018],[.80,.80,.67],{material:8,glyph:"FIRE"[letter]});
      for(var row=0;row<4;row++)e.part("grille-"+row,[0,1.12+row*.09,4.18],[1.09,.036,.035],dark,{material:21});
      for(var side of [-1,1]){
        e.beam("pillar-front-"+side,[side*1.16,1.65,4.09],[side*1.16,3.06,4.09],.075,paint,{material:21});
        e.beam("pillar-rear-"+side,[side*1.16,1.65,.65],[side*1.16,3.06,.65],.075,paint,{material:21});
        e.part("rear-cab-window-"+side,[side*1.21,2.30,1.0],[.03,1.05,.56],[.25,.37,.39],{material:16});
        var angle=-side*(spec.doors||0)*1.12,x=side*1.22-Math.sin(angle)*.92,z=3.65-Math.cos(angle)*.92;
        e.part("door-panel-"+side,[x,1.27,z],[.075,1.03,1.85],paint,{yaw:angle,material:21,solid:true});
        e.part("door-window-"+side,[x,2.30,z],[.032,1.05,1.85],[.25,.37,.39],{yaw:angle,material:16});
        e.part("door-top-"+side,[x,2.87,z],[.065,.09,1.89],paint,{yaw:angle,material:21});
        e.part("step-"+side,[side*1.40,.56,2.56],[.38,.11,1.8],metal,{material:21});
        e.part("door-handle-"+side,[x+side*.048,1.75,z-.43],[.07,.05,.27],metal,{yaw:angle,material:21});
        e.beam("mirror-arm-"+side,[side*1.20,2.61,3.66],[side*1.56,2.63,3.84],.045,metal,{material:21});
        e.part("mirror-"+side,[side*1.56,2.54,3.86],[.10,.32,.17],dark,{material:21});
        for(var wheelZ of [2.62,-2.78]){
          e.part("tyre-"+side+"-"+wheelZ,[side*1.24,.50,wheelZ],[.98,.22,.98],dark,{shape:2,roll:Math.PI/2,material:13});
          e.part("hub-"+side+"-"+wheelZ,[side*1.37,.50,wheelZ],[.65,.035,.65],metal,{shape:2,roll:Math.PI/2,material:21});
          if(detail)for(var spoke=0;spoke<5;spoke++){
            var a=time*spec.speed/.49+spoke*Math.PI/2.5;
            e.beam("spoke-"+side+"-"+wheelZ+"-"+spoke,[side*1.395,.5,wheelZ],[side*1.395,.5+Math.cos(a)*.25,wheelZ+Math.sin(a)*.25],.025,dark,{material:21});
          }
          e.part("wheel-arch-"+side+"-"+wheelZ,[side*1.26,1.08,wheelZ],[.18,.14,1.19],paint,{material:21});
        }
        e.part("headlamp-"+side,[side*.85,1.19,4.18],[.37,.22,.055],[.82,.85,.73],{material:6,emission:1.5});
        e.part("warning-"+side,[side*.72,3.31,2.59],[.48,.15,.34],side>0?[.17,.35,.68]:[.75,.16,.10],{material:6,emission:spec.alert&&Math.sin(time*11+side)>0?2.5:.12,parameter:19});
      }
      e.part("water-tank",[0,1.81,-1.67],[2.42,2.29,4.26],paint,{material:21,solid:true});
      e.part("rear-bumper",[0,.77,-4.23],[2.58,.19,.25],metal,{material:21});
      e.part("roof-walk",[0,3.02,-1.67],[2.40,.11,4.3],metal,{material:21});
      for(var side of [-1,1]){
        e.part("reflective-side-"+side,[side*1.227,1.30,-1.70],[.022,.17,4.18],[.79,.77,.48],{material:21});
        for(var digit=0;digit<3;digit++)e.part("side-number-"+side+"-"+digit,[side*1.252,2.72,-1.23+(digit-1)*.24],[.19,.24,.015],[.83,.81,.66],{material:8,glyph:"119"[digit],yaw:side*Math.PI/2});
        for(var locker=0;locker<3;locker++){
          e.part("locker-"+side+"-"+locker,[side*1.23,2.12,-.43-locker*1.08],[.024,1.32,.96],metal,{material:22,wy:.10});
          e.part("locker-handle-"+side+"-"+locker,[side*1.25,1.65,-.43-locker*1.08],[.055,.064,.42],dark,{material:21});
        }
        e.beam("ladder-rail-"+side,[side*.49,3.25,.61],[side*.49,3.25,-3.81],.065,metal,{material:21});
      }
      for(var rung=0;rung<15;rung++)e.beam("ladder-rung-"+rung,[-.49,3.25,.48-rung*.30],[.49,3.25,.48-rung*.30],.041,metal,{material:21});
      e.part("pump-panel",[-1.253,1.38,-2.47],[.045,1.39,1.07],dark,{material:21});
      for(var gauge=0;gauge<3;gauge++){
        e.part("pump-gauge-"+gauge,[-1.287,1.69,-2.83+gauge*.33],[.18,.034,.18],[.78,.79,.69],{shape:2,roll:Math.PI/2,material:21});
        e.beam("gauge-needle-"+gauge,[-1.311,1.69,-2.83+gauge*.33],[-1.311,1.74,-2.78+gauge*.33],.009,[.53,.18,.12],{material:21});
      }
      e.part("pump-coupling",[-1.31,.82,-2.5],[.19,.15,.17],metal,{shape:2,roll:Math.PI/2,material:21});
      if(detail){
        for(var side of [-1,1]){
          for(var coil=0;coil<3;coil++){
            var points=[],radius=.24-coil*.06;
            for(var step=0;step<16;step++){var a=step*Math.PI/8;points.push(e.point([side*.84+Math.cos(a)*radius,3.16,-2.78+Math.sin(a)*radius]));}
            b.ring("rolled-hose-"+side+"-"+coil,points,.042,[.62,.57,.42],{material:13,solid:false});
          }
          e.part("coil-strap-"+side,[side*.84,3.19,-2.78],[.065,.057,.57],dark,{material:13});
        }
        for(var i=0;i<3;i++){
          var t=spec.crewProgress[i],from=[i===0?.61:-.61,.68,i===2?3.1:i===1?1.28:2.6],to=spec.exits?.[i]||CREW_EXITS[i];
          if(t>=1)continue;
          var offset=from.map(function(v,j){return v+(to[j]-v)*t;}),personPose=Object.assign({},pose,{seatBlend:1-clamp(t/.38,0,1)}),personEmitter=new Actors.Emitter(b,personPose,"");
          Actors.person(personEmitter,"crew-"+i+"-",spec.crew,t>0?"exit":i===2?"drive":"ride",time,0,true,offset);
        }
      }
    });
  }
  return Object.freeze({Controller:Controller,author:author,drawEngine:drawEngine,SPAWNS:SPAWNS,OUT:OUT,HOME:HOME,TARGET:TARGET,BAY:BAY,PARK:PARK,RESPONDER:RESPONDER,LABELS:LABELS});
});
